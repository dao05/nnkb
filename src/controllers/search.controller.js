const { meiliClient, INDEX_NAME } = require('../config/meili');
const ProductModel = require('../models/product.model');
const MeiliSyncService = require('../services/meili-sync.service');

class SearchController {
  /**
   * [Chức năng 6] Tìm kiếm Full-text thời gian thực với Meilisearch
   */
  static async search(req, res) {
    const startTime = Date.now();
    const query = String(req.query.q || req.query.query || '').trim();
    const limit = Math.max(1, Math.min(100, parseInt(req.query.limit, 10) || 10));
    const category = req.query.category || 'all';

    try {
      if (!query || query.trim() === '') {
        return res.status(200).json({
          success: true,
          hits: [],
          query: '',
          processingTimeMs: 1,
          totalHits: 0,
          engine: 'meilisearch',
        });
      }

      // Thử tìm kiếm qua Meilisearch trước
      try {
        const index = meiliClient.index(INDEX_NAME);
        const searchOptions = {
          limit,
          matchingStrategy: 'all',
        };

        if (category && category !== 'all') {
          searchOptions.filter = `ProductType = ${JSON.stringify(String(category))}`;
        }

        const searchRes = await index.search(query, searchOptions);
        const latency = Date.now() - startTime;

        const hits = searchRes.hits.map(h => ({
          id: h.ProductID || h.id,
          ProductID: h.ProductID || h.id,
          name: h.ProductName || h.name,
          ProductName: h.ProductName || h.name,
          cover: h.PathImage || h.cover,
          PathImage: h.PathImage || h.cover,
          category: h.ProductType || h.category,
          ProductType: h.ProductType || h.category,
          price: h.Price || h.price,
          description: h.Description || h.description,
          author: h.Author || h.author,
          rating: h.Rating || h.rating || 4.8,
          reads: h.Reads || h.reads || 0,
        }));

        return res.status(200).json({
          success: true,
          hits,
          query,
          processingTimeMs: searchRes.processingTimeMs ?? latency,
          totalHits: searchRes.estimatedTotalHits || hits.length,
          engine: 'meilisearch',
        });
      } catch (meiliErr) {
        console.warn('[Meilisearch Fallback] Tìm kiếm chuyển sang SQL thuần do Meilisearch chưa sẵn sàng:', meiliErr.message);
        
        // Fallback sang PostgreSQL SQL ILIKE
        const fallbackRes = await ProductModel.getAll({ page: 1, limit, search: query, category });
        const latency = Date.now() - startTime;

        const hits = fallbackRes.data.map(p => ({
          id: p.ProductID,
          ProductID: p.ProductID,
          name: p.ProductName,
          ProductName: p.ProductName,
          cover: p.PathImage,
          PathImage: p.PathImage,
          category: p.ProductType,
          ProductType: p.ProductType,
          price: p.Price,
          description: p.Description,
          author: p.Author,
          rating: p.Rating,
          reads: p.Reads,
        }));

        return res.status(200).json({
          success: true,
          hits,
          query,
          processingTimeMs: latency,
          totalHits: fallbackRes.total,
          engine: 'postgresql_fallback',
        });
      }
    } catch (err) {
      console.error('[SearchController Error]:', err);
      return res.status(500).json({ success: false, message: 'Lỗi tìm kiếm dữ liệu.', error: err.message });
    }
  }

  /**
   * Kích hoạt đồng bộ lại chỉ mục Meilisearch từ Admin
   */
  static async reindex(req, res) {
    try {
      const ready = await MeiliSyncService.initMeiliIndex();
      const result = ready && await MeiliSyncService.syncAllProducts();
      if (!result || result.status !== 'success') {
        return res.status(503).json({ success: false, message: 'Đồng bộ thất bại. Kiểm tra dịch vụ Meilisearch rồi thử lại.' });
      }
      return res.status(200).json({
        success: true,
        message: 'Đã hoàn tất đồng bộ lại chỉ mục Meilisearch!',
        result,
      });
    } catch (err) {
      console.error('[Reindex Error]:', err);
      return res.status(500).json({ success: false, message: 'Lỗi khi đồng bộ lại chỉ mục.', error: err.message });
    }
  }
}

module.exports = SearchController;
