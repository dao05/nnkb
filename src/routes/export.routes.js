const express = require('express');
const router = express.Router();
const multer = require('multer');
const ExportController = require('../controllers/export.controller');

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 20 * 1024 * 1024 }, // Tối đa 20MB
});

// Xuất file Excel (.xlsx)
router.get('/excel', ExportController.exportExcel);

// Xuất file JSON
router.get('/json', ExportController.exportJson);

// Xuất file XML
router.get('/xml', ExportController.exportXml);

// Nhập dữ liệu từ file (.xlsx, .json, .xml)
router.post('/import', upload.single('file'), ExportController.importData);

module.exports = router;
