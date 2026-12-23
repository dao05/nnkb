const OrderModel = require('../models/order.model');

class OrderController {
  /**
   * Tạo đơn hàng mới & xuất hóa đơn điện tử
   */
  static async createOrder(req, res) {
    try {
      const {
        customerName,
        customerPhone,
        customerEmail,
        shippingAddress,
        paymentMethod,
        notes,
        items,
      } = req.body;

      if (!customerName || customerName.trim() === '') {
        return res.status(400).json({ success: false, message: 'Vui lòng cung cấp Họ và tên người nhận.' });
      }
      if (!customerPhone || customerPhone.trim() === '') {
        return res.status(400).json({ success: false, message: 'Vui lòng cung cấp Số điện thoại người nhận.' });
      }
      if (!shippingAddress || shippingAddress.trim() === '') {
        return res.status(400).json({ success: false, message: 'Vui lòng cung cấp Địa chỉ nhận hàng.' });
      }
      if (!items || !Array.isArray(items) || items.length === 0) {
        return res.status(400).json({ success: false, message: 'Giỏ hàng của bạn đang trống.' });
      }

      const newOrder = await OrderModel.createOrder({
        customerName: customerName.trim(),
        customerPhone: customerPhone.trim(),
        customerEmail: customerEmail ? customerEmail.trim() : '',
        shippingAddress: shippingAddress.trim(),
        paymentMethod: paymentMethod || 'COD',
        notes: notes || '',
        items,
      });

      return res.status(201).json({
        success: true,
        message: 'Đặt hàng và xuất hóa đơn thành công!',
        data: newOrder,
      });
    } catch (err) {
      console.error('[OrderController createOrder Error]:', err);
      return res.status(500).json({ success: false, message: 'Lỗi khi tạo hóa đơn.', error: err.message });
    }
  }

  /**
   * Lấy danh sách tất cả hóa đơn
   */
  static async getAllOrders(req, res) {
    try {
      const orders = await OrderModel.getAllOrders();
      return res.status(200).json({ success: true, data: orders });
    } catch (err) {
      console.error('[OrderController getAllOrders Error]:', err);
      return res.status(500).json({ success: false, message: 'Lỗi khi lấy danh sách hóa đơn.', error: err.message });
    }
  }

  /**
   * Xem chi tiết hóa đơn theo mã
   */
  static async getOrderById(req, res) {
    try {
      const { id } = req.params;
      const order = await OrderModel.getOrderById(id);
      if (!order) {
        return res.status(404).json({ success: false, message: `Không tìm thấy đơn hàng ${id}` });
      }
      return res.status(200).json({ success: true, data: order });
    } catch (err) {
      console.error('[OrderController getOrderById Error]:', err);
      return res.status(500).json({ success: false, message: 'Lỗi khi lấy chi tiết hóa đơn.', error: err.message });
    }
  }

  /**
   * Cập nhật trạng thái hóa đơn
   */
  static async updateOrderStatus(req, res) {
    try {
      const { id } = req.params;
      const { status } = req.body;
      const updated = await OrderModel.updateStatus(id, status);
      if (!updated) {
        return res.status(404).json({ success: false, message: `Không tìm thấy hóa đơn ${id}` });
      }
      return res.status(200).json({ success: true, message: 'Cập nhật trạng thái thành công!', data: updated });
    } catch (err) {
      return res.status(500).json({ success: false, message: 'Lỗi khi cập nhật trạng thái hóa đơn.', error: err.message });
    }
  }
}

module.exports = OrderController;
