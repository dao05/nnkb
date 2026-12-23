const express = require('express');
const router = express.Router();
const SearchController = require('../controllers/search.controller');

// Tìm kiếm Full-text Meilisearch
router.get('/', SearchController.search);

// Kích hoạt đồng bộ lại chỉ mục Meilisearch
router.post('/reindex', require('../middleware/auth').requireAdmin, SearchController.reindex);

module.exports = router;
