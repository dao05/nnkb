const express = require('express');
const router = express.Router();
const multer = require('multer');
const OcrController = require('../controllers/ocr.controller');

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 15 * 1024 * 1024 }, // Tối đa 15MB
});

// Nhận diện OCR qua file upload hoặc JSON base64
router.post('/scan', upload.single('image'), OcrController.scanImage);
router.post('/', upload.single('image'), OcrController.scanImage);

// Dịch văn bản trích xuất sang Tiếng Việt
router.post('/translate', OcrController.translateText);

// Lịch sử OCR
router.get('/logs', OcrController.getLogs);

// Xóa 1 log OCR
router.delete('/logs/:id', OcrController.deleteLog);

// Thống kê OCR
router.get('/stats', OcrController.getStats);

module.exports = router;
