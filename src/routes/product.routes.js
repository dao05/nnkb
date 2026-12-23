const express = require('express');
const router = express.Router();
const ProductController = require('../controllers/product.controller');
const { requireAdmin, requireUser } = require('../middleware/auth');
const { canRead, catalogMetadata } = require('../middleware/book-access');
const ProductModel = require('../models/product.model');

router.get('/:id/read', requireUser, async (req, res) => {
  try {
    const book = await ProductModel.getById(req.params.id);
    if (!book) return res.status(404).json({ success: false, message: 'Không tìm thấy sách.' });
    if (!await canRead(req.user, req.params.id)) return res.status(402).json({ success: false, message: 'Mua quyền đọc sách với giá 129.000đ.' });
    res.set('Cache-Control', 'no-store');
    res.json({ success: true, data: book });
  } catch { res.status(500).json({ success: false, message: 'Không thể tải nội dung sách.' }); }
});
router.post('/:id/reviews', requireUser, ProductController.addReview);
router.use((req, res, next) => req.method === 'GET' ? next() : requireAdmin(req, res, next));
router.use(catalogMetadata);

router.post('/cover', require('../middleware/book-cover-upload').uploadCover);

// Lấy danh sách có phân trang
router.get('/', ProductController.getProducts);

// Lấy toàn bộ sách (không phân trang cho Catalog, Reader)
router.get('/all', ProductController.getAll);

// Lấy danh sách thể loại
router.get('/categories', ProductController.getCategories);

// Chi tiết 1 sản phẩm
router.get('/:id', ProductController.getProductById);

// Thêm mới sản phẩm
router.post('/', ProductController.createProduct);

// Cập nhật sản phẩm
router.put('/:id', ProductController.updateProduct);

// Xóa 1 sản phẩm
router.delete('/:id', ProductController.deleteProduct);

// Xóa nhiều sản phẩm qua checkbox
router.post('/bulk-delete', ProductController.bulkDeleteProducts);

// Nhân bản 1 sản phẩm
router.post('/:id/duplicate', ProductController.duplicateProduct);

// Nhân bản nhiều sản phẩm qua checkbox
router.post('/bulk-duplicate', ProductController.bulkDuplicateProducts);

// Đánh giá tác phẩm
router.get('/:id/reviews', ProductController.getReviews);

module.exports = router;
