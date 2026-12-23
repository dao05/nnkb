const ProductModel = require('../models/product.model');
const { catalogCategories } = require('../config/categories');
const reviewGuard = require('../services/review-guard');
const MeiliSyncService = require('../services/meili-sync.service');

class ProductController {
  /**
   * [Chức năng 1] Lấy danh sách sản phẩm phân trang (10-15 item/page)
   */
  static async getProducts(req, res) {
    try {
      const page = parseInt(req.query.page, 10) || 1;
      const limit = parseInt(req.query.limit, 10) || 10;
      const search = req.query.search || '';
      const category = req.query.category || 'all';
      const sortBy = req.query.sortBy || 'ProductID';
      const sortOrder = req.query.sortOrder || 'ASC';

      const result = await ProductModel.getAll({ page, limit, search, category, sortBy, sortOrder });
      
      // Map thêm các trường tiện ích tương thích với frontend UI
      const formattedData = result.data.map(p => ({
        ...p,
        id: p.ProductID,
        name: p.ProductName,
        cover: p.PathImage,
        category: p.ProductType,
        quantity: p.Quantity,
        unit: p.Unit,
        price: p.Price,
        description: p.Description,
        createdDate: p.CreateDate,
        updatedDate: p.UpdateDate,
        author: p.Author || 'Tác giả BookVerse',
        pages: p.Pages || 200,
        rating: p.Rating || 4.8,
        reads: p.Reads || 0,
        aiSummary: p.AiSummary || p.Description,
        chapters: p.Chapters || [],
        composeYear: p.ComposeYear || '',
        publishYear: p.PublishYear || '',
        publisher: p.Publisher || 'Nhà xuất bản Văn Học',
      }));

      return res.status(200).json({
        success: true,
        data: formattedData,
        pagination: {
          total: result.total,
          page: result.page,
          limit: result.limit,
          totalPages: result.totalPages,
        },
      });
    } catch (err) {
      console.error('[ProductController getProducts Error]:', err);
      return res.status(500).json({ success: false, message: 'Lỗi máy chủ khi lấy danh sách sản phẩm.', error: err.message });
    }
  }

  /**
   * Lấy toàn bộ sản phẩm (cho HomePage, Catalog, Reader)
   */
  static async getAll(req, res) {
    try {
      const rawProducts = await ProductModel.getAllForExport();
      const formatted = rawProducts.map(p => ({
        ...p,
        id: p.ProductID,
        name: p.ProductName,
        cover: p.PathImage,
        category: p.ProductType,
        quantity: p.Quantity,
        unit: p.Unit,
        price: p.Price,
        description: p.Description,
        createdDate: p.CreateDate,
        updatedDate: p.UpdateDate,
        author: p.Author || 'Tác giả BookVerse',
        pages: p.Pages || 200,
        rating: p.Rating || 4.8,
        reads: p.Reads || 0,
        aiSummary: p.AiSummary || p.Description,
        chapters: p.Chapters || [],
        composeYear: p.ComposeYear || '',
        publishYear: p.PublishYear || '',
        publisher: p.Publisher || 'Nhà xuất bản Văn Học',
      }));
      return res.status(200).json({ success: true, data: formatted, categories: catalogCategories(rawProducts) });
    } catch (err) {
      console.error('[ProductController getAll Error]:', err);
      return res.status(500).json({ success: false, message: 'Lỗi khi lấy toàn bộ sách.', error: err.message });
    }
  }

  /**
   * [Chức năng 4] Xem chi tiết 1 sản phẩm
   */
  static async getProductById(req, res) {
    try {
      const { id } = req.params;
      const product = await ProductModel.getById(id);
      if (!product) {
        return res.status(404).json({ success: false, message: `Không tìm thấy sản phẩm với mã: ${id}` });
      }

      const formatted = {
        ...product,
        id: product.ProductID,
        name: product.ProductName,
        cover: product.PathImage,
        category: product.ProductType,
        quantity: product.Quantity,
        unit: product.Unit,
        price: product.Price,
        description: product.Description,
        createdDate: product.CreateDate,
        updatedDate: product.UpdateDate,
        author: product.Author,
        pages: product.Pages,
        rating: product.Rating,
        reads: product.Reads,
        aiSummary: product.AiSummary,
        chapters: product.Chapters,
        composeYear: product.ComposeYear || '',
        publishYear: product.PublishYear || '',
        publisher: product.Publisher || 'Nhà xuất bản Văn Học',
      };

      return res.status(200).json({ success: true, data: formatted });
    } catch (err) {
      console.error('[ProductController getProductById Error]:', err);
      return res.status(500).json({ success: false, message: 'Lỗi khi lấy chi tiết sản phẩm.', error: err.message });
    }
  }

  /**
   * [Chức năng 2] Thêm mới sản phẩm
   */
  static async createProduct(req, res) {
    try {
      const body = req.body;
      const productName = body.ProductName || body.name;
      if (!productName || productName.trim() === '') {
        return res.status(400).json({ success: false, message: 'Tên sản phẩm không được để trống.' });
      }

      const productData = {
        ProductID: body.ProductID || body.id || null,
        ProductName: productName.trim(),
        PathImage: body.PathImage || body.cover,
        ProductType: body.ProductType || body.category,
        Quantity: body.Quantity !== undefined ? body.Quantity : body.quantity,
        Unit: body.Unit || body.unit,
        Price: body.Price !== undefined ? body.Price : body.price,
        Description: body.Description ?? body.description,
        Author: body.Author || body.author,
        Pages: body.Pages || body.pages,
        AiSummary: body.AiSummary || body.aiSummary,
        Chapters: body.Chapters || body.chapters,
        ComposeYear: body.ComposeYear || body.composeYear,
        PublishYear: body.PublishYear || body.publishYear,
        Publisher: body.Publisher || body.publisher,
      };

      const newProduct = await ProductModel.create(productData);

      // Tự động đồng bộ sang Meilisearch
      await MeiliSyncService.syncOneProduct(newProduct);

      return res.status(201).json({
        success: true,
        message: 'Thêm mới sản phẩm thành công!',
        data: {
          ...newProduct,
          id: newProduct.ProductID,
          name: newProduct.ProductName,
          cover: newProduct.PathImage,
          category: newProduct.ProductType,
          quantity: newProduct.Quantity,
          unit: newProduct.Unit,
          price: newProduct.Price,
          description: newProduct.Description,
        },
      });
    } catch (err) {
      console.error('[ProductController createProduct Error]:', err);
      return res.status(500).json({ success: false, message: 'Lỗi khi tạo sản phẩm mới.', error: err.message });
    }
  }

  /**
   * [Chức năng 3] Cập nhật sản phẩm
   */
  static async updateProduct(req, res) {
    try {
      const { id } = req.params;
      const body = req.body;

      const productData = {
        ProductName: body.ProductName || body.name,
        PathImage: body.PathImage || body.cover,
        ProductType: body.ProductType || body.category,
        Quantity: body.Quantity !== undefined ? body.Quantity : body.quantity,
        Unit: body.Unit || body.unit,
        Price: body.Price !== undefined ? body.Price : body.price,
        Description: body.Description ?? body.description,
        Author: body.Author || body.author,
        Pages: body.Pages || body.pages,
        AiSummary: body.AiSummary ?? body.aiSummary,
        Chapters: body.Chapters || body.chapters,
        IsComic: body.IsComic !== undefined ? body.IsComic : body.isComic,
        ComposeYear: body.ComposeYear !== undefined ? body.ComposeYear : body.composeYear,
        PublishYear: body.PublishYear !== undefined ? body.PublishYear : body.publishYear,
        Publisher: body.Publisher !== undefined ? body.Publisher : body.publisher,
      };

      const updated = await ProductModel.update(id, productData);
      if (!updated) {
        return res.status(404).json({ success: false, message: `Không tìm thấy sản phẩm ${id} để cập nhật.` });
      }

      // Đồng bộ sang Meilisearch
      await MeiliSyncService.syncOneProduct(updated);

      return res.status(200).json({
        success: true,
        message: 'Cập nhật thông tin sản phẩm thành công!',
        data: {
          ...updated,
          id: updated.ProductID,
          name: updated.ProductName,
          cover: updated.PathImage,
          category: updated.ProductType,
          quantity: updated.Quantity,
          unit: updated.Unit,
          price: updated.Price,
          description: updated.Description,
        },
      });
    } catch (err) {
      console.error('[ProductController updateProduct Error]:', err);
      return res.status(500).json({ success: false, message: 'Lỗi khi cập nhật sản phẩm.', error: err.message });
    }
  }

  /**
   * [Chức năng 5a] Xóa 1 bản ghi
   */
  static async deleteProduct(req, res) {
    try {
      const { id } = req.params;
      const success = await ProductModel.delete(id);
      if (!success) {
        return res.status(404).json({ success: false, message: `Không tìm thấy sản phẩm ${id} để xóa.` });
      }

      // Xóa khỏi Meilisearch
      await MeiliSyncService.deleteFromMeili(id);

      return res.status(200).json({ success: true, message: `Đã xóa thành công sản phẩm: ${id}` });
    } catch (err) {
      console.error('[ProductController deleteProduct Error]:', err);
      return res.status(500).json({ success: false, message: 'Lỗi khi xóa sản phẩm.', error: err.message });
    }
  }

  /**
   * [Chức năng 5b] Xóa nhiều bản ghi được chọn từ ô checkbox
   */
  static async bulkDeleteProducts(req, res) {
    try {
      const { ids } = req.body;
      if (!ids || !Array.isArray(ids) || ids.length === 0) {
        return res.status(400).json({ success: false, message: 'Danh sách ID cần xóa không hợp lệ.' });
      }

      const deletedCount = await ProductModel.bulkDelete(ids);

      // Xóa khỏi Meilisearch
      await MeiliSyncService.deleteMultipleFromMeili(ids);

      return res.status(200).json({
        success: true,
        message: `Đã xóa thành công ${deletedCount} sản phẩm đã chọn!`,
        count: deletedCount,
      });
    } catch (err) {
      console.error('[ProductController bulkDeleteProducts Error]:', err);
      return res.status(500).json({ success: false, message: 'Lỗi khi xóa nhiều sản phẩm.', error: err.message });
    }
  }

  /**
   * [Chức năng 7] Sao chép (Duplicate) 1 bản ghi
   */
  static async duplicateProduct(req, res) {
    try {
      const { id } = req.params;
      const copy = await ProductModel.duplicate(id);
      if (!copy) {
        return res.status(404).json({ success: false, message: `Không tìm thấy sản phẩm ${id} để nhân bản.` });
      }

      // Đồng bộ sang Meilisearch
      await MeiliSyncService.syncOneProduct(copy);

      return res.status(201).json({
        success: true,
        message: `Đã nhân bản sản phẩm thành công với mã mới: ${copy.ProductID}`,
        data: {
          ...copy,
          id: copy.ProductID,
          name: copy.ProductName,
          cover: copy.PathImage,
          category: copy.ProductType,
          quantity: copy.Quantity,
          unit: copy.Unit,
          price: copy.Price,
          description: copy.Description,
        },
      });
    } catch (err) {
      console.error('[ProductController duplicateProduct Error]:', err);
      return res.status(500).json({ success: false, message: 'Lỗi khi nhân bản sản phẩm.', error: err.message });
    }
  }

  /**
   * [Chức năng 8] Sao chép (Duplicate) nhiều bản ghi được chọn qua checkbox
   */
  static async bulkDuplicateProducts(req, res) {
    try {
      const { ids } = req.body;
      if (!ids || !Array.isArray(ids) || ids.length === 0) {
        return res.status(400).json({ success: false, message: 'Danh sách ID cần nhân bản không hợp lệ.' });
      }

      const duplicated = await ProductModel.bulkDuplicate(ids);

      // Đồng bộ tất cả sản phẩm mới sang Meilisearch
      for (const item of duplicated) {
        await MeiliSyncService.syncOneProduct(item);
      }

      return res.status(201).json({
        success: true,
        message: `Đã nhân bản thành công ${duplicated.length} sản phẩm!`,
        data: duplicated,
      });
    } catch (err) {
      console.error('[ProductController bulkDuplicateProducts Error]:', err);
      return res.status(500).json({ success: false, message: 'Lỗi khi nhân bản nhiều sản phẩm.', error: err.message });
    }
  }

  /**
   * Lấy danh mục thể loại
   */
  static async getCategories(req, res) {
    try {
      const categories = await ProductModel.getCategories();
      return res.status(200).json({ success: true, data: categories });
    } catch (err) {
      return res.status(500).json({ success: false, message: 'Lỗi lấy thể loại.', error: err.message });
    }
  }

  /**
   * Lấy danh sách đánh giá của 1 tác phẩm
   */
  static async getReviews(req, res) {
    try {
      const { id } = req.params;
      const reviews = await ProductModel.getReviews(id);
      return res.status(200).json({ success: true, data: reviews });
    } catch (err) {
      console.error('[ProductController getReviews Error]:', err);
      return res.status(500).json({ success: false, message: 'Lỗi khi lấy đánh giá.', error: err.message });
    }
  }

  /**
   * Gửi đánh giá cho tác phẩm (Tên, SĐT, Đánh giá)
   */
  static async listReviews(req, res) {
    const page = Number(req.query.page ?? 1);
    if (!Number.isSafeInteger(page) || page < 1 || page > 1e8) {
      return res.status(400).json({ success: false, message: 'Số trang không hợp lệ.' });
    }
    try {
      const rows = await ProductModel.listReviews((page - 1) * 20);
      res.json({ success: true, data: rows.slice(0, 20), hasNext: rows.length > 20 });
    } catch {
      res.status(500).json({ success: false, message: 'Không tải được đánh giá.' });
    }
  }

  static async deleteReview(req, res) {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id < 1 || id > 2147483647) {
      return res.status(400).json({ success: false, message: 'Mã đánh giá không hợp lệ.' });
    }
    try {
      if (!await ProductModel.deleteReview(id)) {
        return res.status(404).json({ success: false, message: 'Đánh giá không còn tồn tại.' });
      }
      res.json({ success: true });
    } catch {
      res.status(500).json({ success: false, message: 'Không xóa được đánh giá.' });
    }
  }

  static async approveReview(req, res) {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id < 1 || id > 2147483647) return res.sendStatus(400);
    try {
      if (!await ProductModel.approveReview(id)) {
        return res.status(404).json({ success: false, message: 'Đánh giá không còn chờ duyệt.' });
      }
      res.json({ success: true });
    } catch {
      res.status(500).json({ success: false, message: 'Không duyệt được đánh giá.' });
    }
  }

  static async addReview(req, res) {
    try {
      const { id } = req.params;
      const fullName = (req.body.fullName || req.body.reviewerName || req.body.name || '').trim();
      const phone = (req.body.phone || req.body.reviewerPhone || req.body.tel || '').trim();
      const rating = Number(req.body.rating ?? 5);
      const comment = (req.body.comment || req.body.content || req.body.message || '').trim();

      if (!Number.isInteger(rating) || rating < 1 || rating > 5 || fullName.length > 255 || phone.length > 50) {
        return res.status(400).json({ success: false, message: 'Thông tin hoặc số sao không hợp lệ.' });
      }
      if (!fullName || !phone || !comment) {
        return res.status(400).json({ success: false, message: 'Vui lòng nhập đầy đủ Tên, Số điện thoại và Đánh giá.' });
      }

      if (comment.length > 2000) return res.status(400).json({ success: false, message: 'Đánh giá tối đa 2.000 ký tự.' });
      const result = await reviewGuard.submit(req.user.UserID, id, { fullName, phone, rating, comment });
      if (result.status) {
        if (result.retry) res.set('Retry-After', String(result.retry));
        return res.status(result.status).json({ success: false, message: result.message });
      }
      return res.status(201).json({
        success: true,
        pending: result.pending,
        message: result.pending ? 'Đã nhận đánh giá. Nội dung đang chờ quản trị viên duyệt.' : 'Đã đăng đánh giá. Cảm ơn bạn!',
        data: result.data
      });
    } catch (err) {
      console.error('[ProductController addReview Error]:', err);
      return res.status(500).json({ success: false, message: 'Lỗi khi gửi đánh giá.', error: err.message });
    }
  }
}

module.exports = ProductController;
