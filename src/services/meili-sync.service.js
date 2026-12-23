const { meiliClient, INDEX_NAME } = require('../config/meili');
const ProductModel = require('../models/product.model');

// Cùng một cấu trúc cho đồng bộ từng sách và toàn bộ kho. Không đưa nội dung chương vào chỉ mục.
function searchDocument(p) {
  return {
    ProductID: p.ProductID,
    id: p.ProductID, // Tương thích cả 2 chuẩn
    ProductName: p.ProductName,
    // Meilisearch 1.6 không tự quy đổi đ thành d khi tìm đủ từ.
    SearchText: [p.ProductName, p.Author, p.ProductType, p.Description, p.AiSummary]
      .join(' ').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[đĐ]/g, 'd'),
    name: p.ProductName,
    PathImage: p.PathImage,
    cover: p.PathImage,
    ProductType: p.ProductType,
    category: p.ProductType,
    Quantity: parseInt(p.Quantity, 10) || 0,
    quantity: parseInt(p.Quantity, 10) || 0,
    Unit: p.Unit || 'Cuốn',
    unit: p.Unit || 'Cuốn',
    Price: parseFloat(p.Price) || 0,
    price: parseFloat(p.Price) || 0,
    Description: p.Description || '',
    description: p.Description || '',
    CreateDate: p.CreateDate,
    createdDate: p.CreateDate,
    UpdateDate: p.UpdateDate,
    updatedDate: p.UpdateDate,
    Author: p.Author || '',
    author: p.Author || '',
    Pages: p.Pages || 200,
    pages: p.Pages || 200,
    Rating: p.Rating || 4.8,
    rating: p.Rating || 4.8,
    Reads: p.Reads || 0,
    reads: p.Reads || 0,
    AiSummary: p.AiSummary || '',
    isComic: p.IsComic || false,
    chaptersCount: Array.isArray(p.Chapters) ? p.Chapters.length : 0,
  };
}

async function waitForSuccess(pending) {
  const task = await pending;
  const result = await meiliClient.waitForTask(task.taskUid, { timeOutMs: 30000, intervalMs: 50 });
  if (result.status !== 'succeeded') throw new Error(result.error?.message || 'Đồng bộ không thành công.');
  return task.taskUid;
}

class MeiliSyncService {
  /**
   * Khởi tạo cấu hình Meilisearch Index và cài đặt bộ tìm kiếm thông minh
   */
  static async initMeiliIndex() {
    try {
      // Đợi meilisearch sẵn sàng nếu đang khởi động
      let ready = false;
      let retries = 5;
      while (!ready && retries > 0) {
        try {
          await meiliClient.health();
          ready = true;
        } catch {
          retries--;
          await new Promise(r => setTimeout(r, 1500));
        }
      }

      if (!ready) {
        console.warn('[Meilisearch Warning] Không thể kết nối Meilisearch, dịch vụ tìm kiếm sẽ dùng chế độ Fallback SQL.');
        return false;
      }

      // Tạo index nếu chưa tồn tại
      let index;
      try {
        index = await meiliClient.getIndex(INDEX_NAME);
      } catch {
        const task = await meiliClient.createIndex(INDEX_NAME, { primaryKey: 'ProductID' });
        await waitForSuccess(task);
        index = await meiliClient.getIndex(INDEX_NAME);
      }

      await waitForSuccess(index.updateSettings({
        searchableAttributes: ['ProductName', 'Author', 'ProductType', 'ProductID', 'Description', 'AiSummary', 'SearchText'],
        filterableAttributes: ['ProductType', 'Quantity', 'Price', 'Rating'],
        sortableAttributes: ['Price', 'Quantity', 'CreateDate', 'Rating', 'Reads'],
      }));

      console.log('[Meilisearch] Index và cài đặt tìm kiếm đã khởi tạo thành công.');
      return true;
    } catch (err) {
      console.warn('[Meilisearch Init Error]:', err.message);
      return false;
    }
  }

  /**
   * Đồng bộ toàn bộ dữ liệu từ PostgreSQL sang Meilisearch
   */
  static async syncAllProducts() {
    try {
      const index = meiliClient.index(INDEX_NAME);
      // Giữ kết quả hiện tại trong lúc cập nhật. Chỉ xóa mã không còn trong PostgreSQL.
      const stale = new Set();
      let offset = 0;
      while (true) {
        const page = await index.getDocuments({ fields: ['ProductID'], offset, limit: 500 });
        for (const doc of page.results) stale.add(doc.ProductID);
        offset += page.results.length;
        if (!page.results.length || offset >= page.total) break;
      }
      const products = await ProductModel.getAllForExport();
      const docs = products.map(searchDocument);
      for (const doc of docs) stale.delete(doc.ProductID);
      if (docs.length) await waitForSuccess(index.addDocuments(docs, { primaryKey: 'ProductID' }));
      if (stale.size) await waitForSuccess(index.deleteDocuments([...stale]));
      console.log('[Meilisearch] Đã đồng bộ', docs.length, 'sách.');
      return { count: docs.length, removed: stale.size, status: 'success' };
    } catch (err) {
      console.warn('[Meilisearch Sync Error]:', err.message);
      return { count: 0, error: err.message, status: 'failed' };
    }
  }

  /**
   * Đồng bộ 1 sản phẩm thêm mới hoặc cập nhật
   */
  static async syncOneProduct(product) {
    try {
      const index = meiliClient.index(INDEX_NAME);
      await waitForSuccess(index.addDocuments([searchDocument(product)], { primaryKey: 'ProductID' }));
    } catch (err) {
      console.warn('[Meilisearch SyncOne Error]:', err.message);
    }
  }

  /**
   * Xóa 1 sản phẩm khỏi Meilisearch
   */
  static async deleteFromMeili(productId) {
    try {
      const index = meiliClient.index(INDEX_NAME);
      await waitForSuccess(index.deleteDocument(productId));
    } catch (err) {
      console.warn('[Meilisearch Delete Error]:', err.message);
    }
  }

  /**
   * Xóa nhiều sản phẩm khỏi Meilisearch
   */
  static async deleteMultipleFromMeili(productIds) {
    try {
      const index = meiliClient.index(INDEX_NAME);
      await waitForSuccess(index.deleteDocuments(productIds));
    } catch (err) {
      console.warn('[Meilisearch BulkDelete Error]:', err.message);
    }
  }
}

module.exports = MeiliSyncService;
