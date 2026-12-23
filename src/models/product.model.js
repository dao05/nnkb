const db = require('../config/db');
const { normalizeCategory, catalogCategories } = require('../config/categories');

class ProductModel {
  /**
   * Lấy danh sách sản phẩm có phân trang (10-15 item/page) và bộ lọc
   */
  static async getAll({ page = 1, limit = 10, search = '', category = 'all', sortBy = 'ProductID', sortOrder = 'ASC' } = {}) {
    const offset = (page - 1) * limit;
    const params = [];
    const conditions = [];

    if (search && search.trim() !== '') {
      params.push(`%${search.trim().toLowerCase()}%`);
      const pIdx = params.length;
      conditions.push(`(
        LOWER("ProductID") LIKE $${pIdx} OR 
        LOWER("ProductName") LIKE $${pIdx} OR 
        LOWER("Description") LIKE $${pIdx} OR 
        LOWER(COALESCE("Author", '')) LIKE $${pIdx}
      )`);
    }

    if (category && category !== 'all') {
      params.push(category);
      conditions.push(`"ProductType" = $${params.length}`);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    // Validate cột sắp xếp an toàn
    const allowedSortCols = ['ProductID', 'ProductName', 'ProductType', 'Quantity', 'Price', 'CreateDate', 'UpdateDate'];
    const safeSortBy = allowedSortCols.includes(sortBy) ? `"${sortBy}"` : '"ProductID"';
    const safeSortOrder = sortOrder.toUpperCase() === 'DESC' ? 'DESC' : 'ASC';

    const countQuery = `SELECT COUNT(*) AS total FROM "Products" ${whereClause}`;
    const countRes = await db.query(countQuery, params);
    const total = parseInt(countRes.rows[0].total, 10);

    const dataQuery = `
      SELECT 
        "ProductID", "ProductName", "PathImage", "ProductType", 
        "Quantity", "Unit", "Price", "Description", 
        "CreateDate", "UpdateDate",
        "Author", "Pages", "Rating", "Reads", "AiSummary", "Chapters",
        "ComposeYear", "PublishYear", "Publisher"
      FROM "Products"
      ${whereClause}
      ORDER BY ${safeSortBy} ${safeSortOrder}
      LIMIT $${params.length + 1} OFFSET $${params.length + 2}
    `;

    const dataParams = [...params, limit, offset];
    const dataRes = await db.query(dataQuery, dataParams);

    return {
      data: dataRes.rows,
      total,
      page: parseInt(page, 10),
      limit: parseInt(limit, 10),
      totalPages: Math.ceil(total / limit) || 1,
    };
  }

  /**
   * Lấy toàn bộ sản phẩm không phân trang (phục vụ đồng bộ Meilisearch, Catalog, Export)
   */
  static async getAllForExport() {
    const query = `
      SELECT 
        "ProductID", "ProductName", "PathImage", "ProductType", 
        "Quantity", "Unit", "Price", "Description", 
        "CreateDate", "UpdateDate",
        "Author", "Pages", "Rating", "Reads", "AiSummary", "Chapters",
        "ComposeYear", "PublishYear", "Publisher"
      FROM "Products"
      ORDER BY "ProductID" ASC
    `;
    const res = await db.query(query);
    return res.rows;
  }

  /**
   * Xem chi tiết 1 sản phẩm theo mã
   */
  static async getById(productId) {
    const query = `
      SELECT 
        "ProductID", "ProductName", "PathImage", "ProductType", 
        "Quantity", "Unit", "Price", "Description", 
        "CreateDate", "UpdateDate",
        "Author", "Pages", "Rating", "Reads", "AiSummary", "Chapters",
        "ComposeYear", "PublishYear", "Publisher"
      FROM "Products"
      WHERE "ProductID" = $1
    `;
    const res = await db.query(query, [productId]);
    return res.rows[0] || null;
  }

  /**
   * Sinh mã sản phẩm tự động kế tiếp nếu người dùng không nhập
   */
  static async generateNextId() {
    const query = `
      SELECT "ProductID" FROM "Products" 
      WHERE "ProductID" ~ '^BK[0-9]+$' 
      ORDER BY LENGTH("ProductID") DESC, "ProductID" DESC 
      LIMIT 1
    `;
    const res = await db.query(query);
    if (res.rows.length === 0) return 'BK0001';
    const lastId = res.rows[0].ProductID;
    const numPart = parseInt(lastId.replace('BK', ''), 10);
    const nextNum = isNaN(numPart) ? 1 : numPart + 1;
    return `BK${String(nextNum).padStart(4, '0')}`;
  }

  /**
   * Thêm mới 1 sản phẩm
   */
  static async create(data) {
    const productId = data.ProductID || await this.generateNextId();
    const query = `
      INSERT INTO "Products" (
        "ProductID", "ProductName", "PathImage", "ProductType", 
        "Quantity", "Unit", "Price", "Description", 
        "CreateDate", "UpdateDate",
        "Author", "Pages", "Rating", "Reads", "AiSummary", "Chapters",
        "ComposeYear", "PublishYear", "Publisher"
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, COALESCE($9, CURRENT_DATE), CURRENT_DATE, $10, $11, $12, $13, $14, $15, $16, $17, $18)
      RETURNING *
    `;
    const params = [
      productId,
      data.ProductName,
      data.PathImage || '/images/book-placeholder.svg',
      normalizeCategory(data.ProductType),
      parseInt(data.Quantity, 10) || 0,
      data.Unit || 'Cuốn',
      parseFloat(data.Price) || 0,
      data.Description || '',
      data.CreateDate || null,
      data.Author || 'Tác giả BookVerse',
      parseInt(data.Pages, 10) || 200,
      parseFloat(data.Rating) || 4.8,
      parseInt(data.Reads, 10) || 0,
      data.AiSummary || data.Description || '',
      JSON.stringify(data.Chapters || []),
      data.ComposeYear || null,
      data.PublishYear || null,
      data.Publisher || null,
    ];
    const res = await db.query(query, params);
    return res.rows[0];
  }

  /**
   * Cập nhật 1 sản phẩm
   */
  static async update(productId, data) {
    const query = `
      UPDATE "Products" SET
        "ProductName" = COALESCE($2, "ProductName"),
        "PathImage" = COALESCE($3, "PathImage"),
        "ProductType" = COALESCE($4, "ProductType"),
        "Quantity" = COALESCE($5, "Quantity"),
        "Unit" = COALESCE($6, "Unit"),
        "Price" = COALESCE($7, "Price"),
        "Description" = COALESCE($8, "Description"),
        "UpdateDate" = CURRENT_DATE,
        "Author" = COALESCE($9, "Author"),
        "Pages" = COALESCE($10, "Pages"),
        "Chapters" = COALESCE($11::jsonb, "Chapters"),
        "IsComic" = COALESCE($12, "IsComic"),
        "ComposeYear" = COALESCE($13, "ComposeYear"),
        "PublishYear" = COALESCE($14, "PublishYear"),
        "Publisher" = COALESCE($15, "Publisher"),
        "AiSummary" = COALESCE($16, "AiSummary")
      WHERE "ProductID" = $1
      RETURNING *
    `;
    const params = [
      productId,
      data.ProductName !== undefined ? data.ProductName : null,
      data.PathImage !== undefined ? data.PathImage : null,
      data.ProductType != null ? normalizeCategory(data.ProductType) : null,
      data.Quantity !== undefined ? parseInt(data.Quantity, 10) : null,
      data.Unit !== undefined ? data.Unit : null,
      data.Price !== undefined ? parseFloat(data.Price) : null,
      data.Description !== undefined ? data.Description : null,
      data.Author !== undefined ? data.Author : null,
      data.Pages !== undefined ? parseInt(data.Pages, 10) : null,
      data.Chapters !== undefined ? (typeof data.Chapters === 'string' ? data.Chapters : JSON.stringify(data.Chapters)) : null,
      data.IsComic !== undefined ? data.IsComic : null,
      data.ComposeYear !== undefined ? data.ComposeYear : null,
      data.PublishYear !== undefined ? data.PublishYear : null,
      data.Publisher !== undefined ? data.Publisher : null,
      data.AiSummary ?? null,
    ];
    const res = await db.query(query, params);
    return res.rows[0] || null;
  }

  /**
   * Lấy danh sách đánh giá của 1 tác phẩm
   */
  static async getReviews(productId) {
    const query = `
      SELECT "ReviewID", "ProductID", "FullName", "Rating", "Comment", "CreatedAt"
      FROM "Reviews"
      WHERE "ProductID" = $1 AND "ModerationReason" IS NULL
      ORDER BY "CreatedAt" DESC
    `;
    const res = await db.query(query, [productId]);
    return res.rows;
  }

  /**
   * Thêm đánh giá mới cho tác phẩm
   */
  static async listReviews(offset) {
    const result = await db.query(`
      SELECT r.*, p."ProductName" FROM "Reviews" r
      LEFT JOIN "Products" p ON p."ProductID" = r."ProductID"
      ORDER BY (r."ModerationReason" IS NOT NULL) DESC, r."CreatedAt" DESC, r."ReviewID" DESC LIMIT 21 OFFSET $1
    `, [offset]);
    return result.rows;
  }

  static async deleteReview(id) {
    return (await db.query('DELETE FROM "Reviews" WHERE "ReviewID" = $1', [id])).rowCount;
  }

  static async approveReview(id) {
    const result = await db.query('UPDATE "Reviews" SET "ModerationReason" = NULL WHERE "ReviewID" = $1 AND "ModerationReason" IS NOT NULL', [id]);
    return result.rowCount;
  }

  static async addReview(productId, { fullName, phone, rating, comment, reason, userId }, client) {
    const query = `
      INSERT INTO "Reviews" ("ProductID", "FullName", "Phone", "Rating", "Comment", "ModerationReason", "UserID")
      VALUES ($1, $2, $3, $4, $5, $6, $7)
      RETURNING "ReviewID", "ProductID", "FullName", "Rating", "Comment", "CreatedAt"
    `;
    const res = await client.query(query, [
      productId,
      fullName || 'Độc giả BookVerse',
      phone || '',
      parseInt(rating, 10) || 5,
      comment || '',
      reason,
      userId
    ]);
    return res.rows[0];
  }

  /**
   * Xóa 1 bản ghi
   */
  static async delete(productId) {
    const query = `DELETE FROM "Products" WHERE "ProductID" = $1 RETURNING "ProductID"`;
    const res = await db.query(query, [productId]);
    return res.rowCount > 0;
  }

  /**
   * Xóa nhiều bản ghi được chọn qua checkbox
   */
  static async bulkDelete(ids) {
    if (!ids || ids.length === 0) return 0;
    const query = `DELETE FROM "Products" WHERE "ProductID" = ANY($1::varchar[]) RETURNING "ProductID"`;
    const res = await db.query(query, [ids]);
    return res.rowCount;
  }

  /**
   * Sao chép (Duplicate) 1 bản ghi
   */
  static async duplicate(productId) {
    const original = await this.getById(productId);
    if (!original) return null;

    const newId = await this.generateNextId();
    const copyData = {
      ...original,
      ProductID: newId,
      ProductName: `${original.ProductName} (Bản sao)`,
      CreateDate: new Date().toISOString().split('T')[0],
      UpdateDate: new Date().toISOString().split('T')[0],
    };
    return await this.create(copyData);
  }

  /**
   * Sao chép (Duplicate) nhiều bản ghi được chọn qua checkbox
   */
  static async bulkDuplicate(ids) {
    if (!ids || ids.length === 0) return [];
    const duplicated = [];
    for (const id of ids) {
      const copy = await this.duplicate(id);
      if (copy) duplicated.push(copy);
    }
    return duplicated;
  }

  /**
   * Nhập hàng loạt bản ghi (Import)
   */
  static async bulkInsert(productsList) {
    if (!productsList || productsList.length === 0) return 0;
    let count = 0;
    for (const p of productsList) {
      const id = p.ProductID || p.id || await this.generateNextId();
      const name = p.ProductName || p.name;
      if (!name) continue;

      const query = `
        INSERT INTO "Products" (
          "ProductID", "ProductName", "PathImage", "ProductType", 
          "Quantity", "Unit", "Price", "Description", 
          "CreateDate", "UpdateDate",
          "Author", "Pages", "Rating", "Reads", "AiSummary", "Chapters"
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, CURRENT_DATE, CURRENT_DATE, $9, $10, $11, $12, $13, $14)
        ON CONFLICT ("ProductID") DO UPDATE SET
          "ProductName" = EXCLUDED."ProductName",
          "PathImage" = EXCLUDED."PathImage",
          "ProductType" = EXCLUDED."ProductType",
          "Quantity" = EXCLUDED."Quantity",
          "Unit" = EXCLUDED."Unit",
          "Price" = EXCLUDED."Price",
          "Description" = EXCLUDED."Description",
          "UpdateDate" = CURRENT_DATE
      `;
      await db.query(query, [
        id,
        name,
        p.PathImage || p.cover || '/images/book-placeholder.svg',
        normalizeCategory(p.ProductType || p.category),
        parseInt(p.Quantity || p.quantity, 10) || 0,
        p.Unit || p.unit || 'Cuốn',
        parseFloat(p.Price || p.price) || 0,
        p.Description || p.description || '',
        p.Author || p.author || 'Tác giả BookVerse',
        parseInt(p.Pages || p.pages, 10) || 200,
        parseFloat(p.Rating || p.rating) || 4.8,
        parseInt(p.Reads || p.reads, 10) || 0,
        p.AiSummary || p.aiSummary || p.Description || '',
        JSON.stringify(p.Chapters || p.chapters || []),
      ]);
      count++;
    }
    return count;
  }

  /**
   * Lấy danh sách tất cả các thể loại (ProductType)
   */
  static async getCategories() {
    const query = `SELECT DISTINCT "ProductType" FROM "Products" WHERE "ProductType" IS NOT NULL ORDER BY "ProductType" ASC`;
    const res = await db.query(query);
    return catalogCategories(res.rows);
  }
}

module.exports = ProductModel;
