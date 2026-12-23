const db = require('../config/db');

class OrderModel {
  /**
   * Tạo hóa đơn / đơn hàng mới với transaction an toàn
   */
  static async createOrder({
    customerName,
    customerPhone,
    customerEmail,
    shippingAddress,
    paymentMethod = 'COD',
    notes = '',
    items = [],
  }) {
    const client = await db.pool.connect();
    try {
      await client.query('BEGIN');

      // Tạo mã đơn hàng dạng ORD-YYYYMMDD-XXXX
      const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
      const randomSuffix = Math.floor(1000 + Math.random() * 9000);
      const orderId = `ORD-${dateStr}-${randomSuffix}`;

      // Tính tổng tiền dựa trên items
      let totalAmount = 0;
      for (const item of items) {
        totalAmount += (parseFloat(item.price) || 0) * (parseInt(item.quantity, 10) || 1);
      }

      // 1. Thêm vào bảng Orders
      const orderQuery = `
        INSERT INTO "Orders" (
          "OrderID", "CustomerName", "CustomerPhone", "CustomerEmail", 
          "ShippingAddress", "PaymentMethod", "TotalAmount", "Status", "Notes"
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, 'Pending', $8)
        RETURNING *
      `;
      const orderRes = await client.query(orderQuery, [
        orderId,
        customerName,
        customerPhone,
        customerEmail || '',
        shippingAddress,
        paymentMethod,
        totalAmount,
        notes,
      ]);

      const createdOrder = orderRes.rows[0];

      // 2. Thêm vào bảng OrderDetails & Giảm tồn kho sản phẩm nếu có
      for (const item of items) {
        const productId = item.productId || item.id;
        const qty = parseInt(item.quantity, 10) || 1;
        const unitPrice = parseFloat(item.price) || 0;
        const totalPrice = qty * unitPrice;

        const detailQuery = `
          INSERT INTO "OrderDetails" ("OrderID", "ProductID", "Quantity", "UnitPrice", "TotalPrice")
          VALUES ($1, $2, $3, $4, $5)
        `;
        await client.query(detailQuery, [orderId, productId, qty, unitPrice, totalPrice]);

        // Cập nhật giảm số lượng tồn kho sản phẩm
        const updateStockQuery = `
          UPDATE "Products" 
          SET "Quantity" = GREATEST(0, "Quantity" - $1), "UpdateDate" = CURRENT_DATE 
          WHERE "ProductID" = $2
        `;
        await client.query(updateStockQuery, [qty, productId]);
      }

      await client.query('COMMIT');
      return {
        ...createdOrder,
        items,
      };
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }

  /**
   * Lấy danh sách tất cả hóa đơn
   */
  static async getAllOrders() {
    const query = `
      SELECT 
        o."OrderID", o."CustomerName", o."CustomerPhone", o."CustomerEmail",
        o."ShippingAddress", o."PaymentMethod", o."TotalAmount", o."Status",
        o."Notes", o."CreatedAt",
        COUNT(d."OrderDetailID") AS total_items
      FROM "Orders" o
      LEFT JOIN "OrderDetails" d ON o."OrderID" = d."OrderID"
      GROUP BY o."OrderID"
      ORDER BY o."CreatedAt" DESC
    `;
    const res = await db.query(query);
    return res.rows;
  }

  /**
   * Lấy chi tiết hóa đơn kèm danh sách sản phẩm đã mua
   */
  static async getOrderById(orderId) {
    const orderQuery = `SELECT * FROM "Orders" WHERE "OrderID" = $1`;
    const orderRes = await db.query(orderQuery, [orderId]);
    if (orderRes.rows.length === 0) return null;

    const detailsQuery = `
      SELECT 
        d."OrderDetailID", d."Quantity", d."UnitPrice", d."TotalPrice",
        p."ProductID", p."ProductName", p."PathImage", p."Unit"
      FROM "OrderDetails" d
      LEFT JOIN "Products" p ON d."ProductID" = p."ProductID"
      WHERE d."OrderID" = $1
    `;
    const detailsRes = await db.query(detailsQuery, [orderId]);

    return {
      ...orderRes.rows[0],
      items: detailsRes.rows,
    };
  }

  /**
   * Cập nhật trạng thái đơn hàng (Pending -> Processing -> Completed / Cancelled)
   */
  static async updateStatus(orderId, status) {
    const query = `
      UPDATE "Orders" 
      SET "Status" = $2 
      WHERE "OrderID" = $1 
      RETURNING *
    `;
    const res = await db.query(query, [orderId, status]);
    return res.rows[0] || null;
  }
}

module.exports = OrderModel;
