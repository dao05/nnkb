const db = require('../config/db');

class OcrModel {
  /**
   * Lưu nhật ký phiên nhận diện OCR AI
   */
  static async createLog({
    fileName,
    language = 'vie+eng',
    extractedText = '',
    confidenceScore = 0,
    processingTimeMs = 0,
    status = 'Thành công',
  }) {
    const query = `
      INSERT INTO "OcrLogs" (
        "FileName", "Language", "ExtractedText", "ConfidenceScore", "ProcessingTimeMs", "Status"
      ) VALUES ($1, $2, $3, $4, $5, $6)
      RETURNING *
    `;
    const params = [
      fileName || 'anh_chup_trang_sach.png',
      language,
      extractedText,
      parseFloat(confidenceScore) || 0,
      parseInt(processingTimeMs, 10) || 0,
      status,
    ];
    const res = await db.query(query, params);
    return res.rows[0];
  }

  /**
   * Lấy lịch sử nhận diện OCR gần nhất
   */
  static async getRecentLogs(limit = 20) {
    const query = `
      SELECT * FROM "OcrLogs"
      ORDER BY "CreatedAt" DESC
      LIMIT $1
    `;
    const res = await db.query(query, [limit]);
    return res.rows;
  }

  /**
   * Xóa 1 bản ghi nhật ký OCR
   */
  static async deleteLog(logId) {
    const query = `DELETE FROM "OcrLogs" WHERE "LogID" = $1 RETURNING "LogID"`;
    const res = await db.query(query, [logId]);
    return res.rowCount > 0;
  }

  /**
   * Thống kê OCR phục vụ dashboard biểu đồ
   */
  static async getStats() {
    const query = `
      SELECT 
        COUNT(*) AS total_jobs,
        ROUND(AVG("ConfidenceScore"), 1) AS avg_confidence,
        ROUND(AVG("ProcessingTimeMs"), 0) AS avg_time
      FROM "OcrLogs"
    `;
    const res = await db.query(query);
    return res.rows[0];
  }
}

module.exports = OcrModel;
