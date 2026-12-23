const multer = require('multer');
const path = require('path');
const fs = require('fs/promises');
const { randomUUID } = require('crypto');

const directory = path.join(__dirname, '../../public/uploads/book-covers');
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024, files: 1, fields: 0 } }).single('cover');

function imageExtension(buffer) {
  if (buffer.length >= 24 && buffer.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])) && buffer.toString('ascii', 12, 16) === 'IHDR') return 'png';
  if (buffer.length >= 4 && buffer[0] === 255 && buffer[1] === 216 && buffer[2] === 255) return 'jpg';
  if (buffer.length >= 16 && buffer.toString('ascii', 0, 4) === 'RIFF' && buffer.toString('ascii', 8, 12) === 'WEBP') return 'webp';
  return null;
}

function uploadCover(req, res) {
  upload(req, res, async error => {
    if (error) return res.status(400).json({ success: false, message: error.code === 'LIMIT_FILE_SIZE' ? 'Ảnh bìa tối đa 5 MB.' : 'Vui lòng chọn một ảnh bìa JPG, PNG hoặc WebP.' });
    if (!req.file) return res.status(400).json({ success: false, message: 'Vui lòng chọn ảnh bìa.' });
    const extension = imageExtension(req.file.buffer);
    if (!extension) return res.status(400).json({ success: false, message: 'Ảnh không hợp lệ. Chỉ chấp nhận JPG, PNG hoặc WebP.' });
    try {
      const filename = `${randomUUID()}.${extension}`;
      await fs.mkdir(directory, { recursive: true });
      await fs.writeFile(path.join(directory, filename), req.file.buffer, { flag: 'wx' });
      res.status(201).json({ success: true, path: `/uploads/book-covers/${filename}` });
    } catch {
      res.status(500).json({ success: false, message: 'Không thể lưu ảnh bìa. Vui lòng thử lại.' });
    }
  });
}
module.exports = { uploadCover, directory };
