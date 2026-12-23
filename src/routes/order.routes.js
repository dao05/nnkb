const express = require('express');
const router = express.Router();
const OrderController = require('../controllers/order.controller');

// Đặt hàng & Tạo hóa đơn thanh toán
router.post('/', OrderController.createOrder);

// Lấy danh sách hóa đơn
router.get('/', OrderController.getAllOrders);

// Chi tiết 1 hóa đơn
router.get('/:id', OrderController.getOrderById);

// Cập nhật trạng thái
router.patch('/:id/status', OrderController.updateOrderStatus);

module.exports = router;
