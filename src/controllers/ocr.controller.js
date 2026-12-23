try { require('dns').setDefaultResultOrder('ipv4first'); } catch (e) {}
const TesseractService = require('../services/tesseract.service');
const OcrModel = require('../models/ocr.model');

class OcrController {
  /**
   * Nhận diện văn bản quang học (OCR) từ ảnh upload hoặc chuỗi Base64
   */
  static async scanImage(req, res) {
    try {
      let imageBuffer = null;
      let fileName = 'uploaded_scan.png';
      let lang = req.body.language || 'vie+eng';
      let ocrType = req.body.ocrType || 'document';
      let rectangle = null;

      // 1. Trường hợp gửi Multipart Form Data (file upload qua multer)
      if (req.file) {
        imageBuffer = req.file.buffer;
        fileName = req.file.originalname;
        if (req.body.cropBox) {
          try {
            rectangle = typeof req.body.cropBox === 'string' ? JSON.parse(req.body.cropBox) : req.body.cropBox;
          } catch {
            rectangle = null;
          }
        }
      } 
      // 2. Trường hợp gửi Base64 qua JSON body
      else if (req.body.imageBase64) {
        const base64Data = req.body.imageBase64.replace(/^data:image\/\w+;base64,/, '');
        imageBuffer = Buffer.from(base64Data, 'base64');
        fileName = req.body.fileName || 'canvas_crop_selection.png';
        if (req.body.cropBox) {
          rectangle = req.body.cropBox;
        }
      } else {
        return res.status(400).json({
          success: false,
          message: 'Vui lòng tải lên một tệp hình ảnh hoặc gửi chuỗi dữ liệu base64.',
        });
      }

      // Xử lý với Tesseract Engine
      const ocrResult = await TesseractService.recognizeImage(imageBuffer, lang, rectangle, ocrType);

      // Lưu nhật ký vào PostgreSQL (OcrLogs)
      const logRecord = await OcrModel.createLog({
        fileName,
        language: lang,
        extractedText: ocrResult.text,
        confidenceScore: ocrResult.confidence,
        processingTimeMs: ocrResult.processingTimeMs,
        status: 'Thành công',
      });

      return res.status(200).json({
        success: true,
        message: 'Nhận diện OCR thành công!',
        data: {
          logId: logRecord.LogID,
          text: ocrResult.text,
          confidence: ocrResult.confidence,
          wordsCount: ocrResult.wordsCount,
          charsCount: ocrResult.charsCount,
          processingTimeMs: ocrResult.processingTimeMs,
          ocrType: ocrResult.ocrType,
          fileName,
          language: lang,
          words: ocrResult.words,
          createdAt: logRecord.CreatedAt,
        },
      });
    } catch (err) {
      console.error('[OcrController scanImage Error]:', err);
      return res.status(500).json({ success: false, message: 'Lỗi nhận diện OCR.', error: err.message });
    }
  }

  /**
   * Lấy lịch sử xử lý OCR
   */
  static async getLogs(req, res) {
    try {
      const limit = parseInt(req.query.limit, 10) || 20;
      const logs = await OcrModel.getRecentLogs(limit);
      return res.status(200).json({ success: true, data: logs });
    } catch (err) {
      console.error('[OcrController getLogs Error]:', err);
      return res.status(500).json({ success: false, message: 'Lỗi lấy lịch sử OCR.', error: err.message });
    }
  }

  /**
   * Xóa 1 bản ghi OCR
   */
  static async deleteLog(req, res) {
    try {
      const { id } = req.params;
      const success = await OcrModel.deleteLog(id);
      if (!success) {
        return res.status(404).json({ success: false, message: 'Không tìm thấy bản ghi OCR.' });
      }
      return res.status(200).json({ success: true, message: 'Đã xóa bản ghi OCR thành công.' });
    } catch (err) {
      return res.status(500).json({ success: false, message: 'Lỗi khi xóa bản ghi OCR.', error: err.message });
    }
  }

  /**
   * Thống kê OCR cho Dashboard
   */
  static async getStats(req, res) {
    try {
      const stats = await OcrModel.getStats();
      return res.status(200).json({ success: true, data: stats });
    } catch (err) {
      return res.status(500).json({ success: false, message: 'Lỗi lấy thống kê OCR.', error: err.message });
    }
  }

  /**
   * Dịch văn bản trích xuất OCR sang Tiếng Việt
   * Chuẩn hóa và bảo toàn chính xác cấu trúc từng dòng xuống dòng theo đúng ảnh gốc
   */
  static async translateText(req, res) {
    try {
      const { text, targetLang = 'vi' } = req.body;
      if (!text || text.trim() === '') {
        return res.status(400).json({ success: false, message: 'Vui lòng cung cấp văn bản cần dịch.' });
      }

      // Chuẩn hóa văn bản, giữ nguyên dòng xuống dòng theo đúng ảnh
      const cleanText = text
        .replace(/\r\n/g, '\n')
        .replace(/\r/g, '\n')
        .replace(/(\b\w+)[-—]\s*\n\s*(\w+\b)/g, '$1$2')
        .trim();

      let translated = '';

      // Ưu tiên 1: Google Translate NMT Client
      // Ưu tiên 1: Google Translate NMT Client (Hoạt động ổn định, bảo toàn 100% dòng xuống dòng \n)
      try {
        const url = `https://clients5.google.com/translate_a/t?client=dict-chrome-ex&sl=auto&tl=${encodeURIComponent(targetLang)}&q=${encodeURIComponent(cleanText)}`;
        const response = await fetch(url);
        const data = await response.json();
        if (Array.isArray(data) && data[0]) {
          translated = (Array.isArray(data[0]) ? data[0][0] : data[0]) || '';
        }
      } catch (e) {
        console.warn('[Translate NMT Warning]:', e.message);
        console.warn('[Translate Clients5 Warning]:', e.message, e.cause ? e.cause.message || e.cause : '');
        console.warn('[Translate Clients5 Warning]:', e.message);
      }

      // Ưu tiên 2: Fallback sang endpoint gtx
      // Ưu tiên 2: Fallback sang GTX
      if (!translated) {
        try {
          const url2 = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=${encodeURIComponent(targetLang)}&dt=t&q=${encodeURIComponent(cleanText)}`;
          const response2 = await fetch(url2);
          const json2 = await response2.json();
          if (Array.isArray(json2) && Array.isArray(json2[0])) {
            translated = json2[0].map(item => item[0]).join('');
          }
        } catch (e2) {
          console.warn('[Translate Fallback Warning]:', e2.message);
          console.warn('[Translate GTX Fallback Warning]:', e2.message);
        }
      }

      return res.status(200).json({
        success: true,
        message: 'Dịch thuật thành công!',
        original: text,
        translated: translated || cleanText,
      });
    } catch (err) {
      console.warn('[Translate Warning]:', err.message);
      return res.status(500).json({
        success: false,
        message: 'Lỗi dịch thuật: ' + err.message,
      });
    }
  }
}

module.exports = OcrController;
