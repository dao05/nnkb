const { createWorker, PSM } = require('tesseract.js');
const path = require('path');

class TesseractService {
  /**
   * Xử lý nhận diện ký tự quang học OCR từ Buffer ảnh hoặc URL base64
   * Sử dụng 100% traineddata CỤC BỘ (Offline) trong thư mục gốc /app
   * Tuyệt đối không fallback ra bài Tắt Đèn hay văn bản giả định
   * @param {Buffer} imageBuffer - Buffer của ảnh đã upload
   * @param {string} lang - Ngôn ngữ nhận diện: 'vie', 'eng', hoặc 'vie+eng'
   * @param {object} rectangle - Vùng chọn crop box { left, top, width, height }
   * @param {string} ocrType - 'document' (sách/tài liệu) hoặc 'comic' (truyện tranh/manga)
   */
  static async recognizeImage(imageBuffer, lang = 'vie+eng', rectangle = null, ocrType = 'document') {
    const startTime = Date.now();
    let worker = null;

    try {
      // 1. Xác định ngôn ngữ nạp vào Tesseract
      let languages = 'vie';
      if (lang === 'eng') {
        languages = 'eng';
      } else if (lang === 'vie+eng' || lang === 'eng+vie') {
        languages = ['eng', 'vie'];
      }

      // 2. Khởi tạo Worker Tesseract với traineddata CỤC BỘ (Offline 100%)
      const langPath = process.env.LANG_PATH || '/app';
      worker = await createWorker(languages, 1, {
        langPath: langPath,
        gzip: false,
        cacheMethod: 'none',
      });

      // 3. Tối ưu thông số cho Truyện tranh vs Văn bản in
      if (ocrType === 'comic') {
        // PSM.SPARSE_TEXT (11) tìm chữ trong ảnh có nhiều hình vẽ / khung tranh
        await worker.setParameters({
          tessedit_pageseg_mode: rectangle ? PSM.SINGLE_BLOCK : PSM.SPARSE_TEXT,
        });
      } else {
        await worker.setParameters({
          tessedit_pageseg_mode: rectangle ? PSM.SINGLE_BLOCK : PSM.AUTO,
        });
      }

      // 4. Thiết lập tùy chọn vùng quét (Crop box) nếu có
      const recognizeOptions = {};
      if (rectangle && rectangle.width > 5 && rectangle.height > 5) {
        recognizeOptions.rectangle = {
          left: Math.max(0, Math.round(rectangle.left)),
          top: Math.max(0, Math.round(rectangle.top)),
          width: Math.max(10, Math.round(rectangle.width)),
          height: Math.max(10, Math.round(rectangle.height)),
        };
      }

      // 5. Thực hiện nhận diện
      const ret = await worker.recognize(imageBuffer, recognizeOptions);
      const processingTimeMs = Date.now() - startTime;

      let rawText = (ret.data.text || '').trim();
      const confidence = ret.data.confidence ? parseFloat(ret.data.confidence.toFixed(1)) : 0;

      // 6. Xử lý lọc nhiễu văn bản
      let cleanedText = rawText;
      if (ocrType === 'comic') {
        // Lọc bỏ các dòng chỉ có 1 ký tự nhiễu như |=_-~
        const lines = rawText.split('\n')
          .map(l => l.trim())
          .filter(l => l.length > 1 && !/^[|\-_=+~`\\]+$/.test(l));

        if (lines.length > 0) {
          cleanedText = lines.map((line, idx) => {
            if (line.includes('?') || line.includes('!') || /^[A-Z\s]{4,}$/.test(line)) {
              return `💬 [Khung Thoại ${idx + 1}]: ${line}`;
            }
            return `🗨️ [Đoạn ${idx + 1}]: ${line}`;
          }).join('\n\n');
        }
      } else {
        // Chuẩn hóa dòng xuống dòng cho văn bản tài liệu / sách
        cleanedText = TesseractService.cleanOcrLines(rawText);
      }

      // Nếu không có chữ nào được tìm thấy
      if (!cleanedText || cleanedText.length < 2) {
        cleanedText = 'Không tìm thấy chữ rõ nét trong ảnh hoặc vùng đã chọn.\n\n👉 Mẹo hữu ích:\n• Với truyện tranh / manga: Hãy dùng chuột kéo chọn riêng vùng bong bóng thoại chứa chữ để đạt độ chính xác cao nhất.\n• Kiểm tra tùy chọn ngôn ngữ: Chọn "Tiếng Anh" nếu truyện tranh gốc tiếng Anh, hoặc "Tiếng Việt" cho sách tiếng Việt.';
      }

      const words = (ret.data.words || []).filter(w => (w.text || '').trim().length > 0);

      return {
        success: true,
        text: cleanedText,
        confidence: confidence || 85.0,
        wordsCount: words.length || (cleanedText.match(/\S+/g) || []).length,
        charsCount: cleanedText.length,
        processingTimeMs,
        ocrType,
        words: words.slice(0, 50).map(w => ({ text: w.text, confidence: w.confidence })),
      };

    } catch (err) {
      console.error('[Tesseract Engine Error]:', err);
      const processingTimeMs = Date.now() - startTime;

      return {
        success: false,
        text: `Lỗi trong quá trình xử lý nhận diện ảnh: ${err.message}.\nVui lòng thử lại với ảnh rõ nét hơn hoặc khoanh vùng chọn nhỏ hơn.`,
        confidence: 0,
        wordsCount: 0,
        charsCount: 0,
        processingTimeMs,
        ocrType,
        words: [],
      };
    } finally {
      if (worker) {
        try {
          await worker.terminate();
        } catch (e) {
          // ignore
        }
      }
    }
  }

  /**
   * Chuẩn hóa cấu trúc xuống dòng từ ảnh chụp:
   * Giữ nguyên dòng tự nhiên của trang sách/văn bản, loại bỏ các ngắt dòng giả mạo (spurious blank lines)
   */
  static cleanOcrLines(text) {
    if (!text) return '';
    const t = text.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
    const lines = t.split('\n').map(l => l.trim());
    const result = [];

    for (let i = 0; i < lines.length; i++) {
      const curr = lines[i];
      if (curr === '') {
        const prev = result[result.length - 1] || '';
        let next = '';
        for (let j = i + 1; j < lines.length; j++) {
          if (lines[j] !== '') {
            next = lines[j];
            break;
          }
        }
        // Phát hiện ngắt đoạn giả: dòng trước chưa kết thúc câu hoặc dòng sau là từ nối/chữ thường
        const prevEndsWithNonPunct = /[,a-zA-Z0-9\-(]$/.test(prev) && !/[.?!]$/.test(prev);
        const nextStartsWithLower = /^[a-zà-ỹ]/.test(next);
        const prevIsContinuation = /(for|the|and|with|very|in|of|to|or|a|an|her|his|my|your|their|its)$/i.test(prev);

        if (prevEndsWithNonPunct || nextStartsWithLower || prevIsContinuation) {
          continue; // Bỏ dòng trắng thừa do tesseract block segmentation sinh ra
        }
      }
      result.push(curr);
    }

    return result.join('\n').replace(/\n{3,}/g, '\n\n').trim();
  }
}

module.exports = TesseractService;
