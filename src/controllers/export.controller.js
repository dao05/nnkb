const xlsx = require('xlsx');
const xml2js = require('xml2js');
const ProductModel = require('../models/product.model');
const MeiliSyncService = require('../services/meili-sync.service');

class ExportController {
  /**
   * [Chức năng 9a] Xuất dữ liệu ra file Excel (.xlsx) qua thư viện xlsx
   */
  static async exportExcel(req, res) {
    try {
      const products = await ProductModel.getAllForExport();
      
      const rows = products.map(p => ({
        'Mã sách (ProductID)': p.ProductID,
        'Tên sách (ProductName)': p.ProductName,
        'Ảnh bìa (PathImage)': p.PathImage,
        'Thể loại (ProductType)': p.ProductType,
        'Số lượng (Quantity)': p.Quantity,
        'Đơn vị (Unit)': p.Unit,
        'Giá bán (Price)': p.Price,
        'Tác giả (Author)': p.Author || '',
        'Mô tả (Description)': p.Description || '',
        'Ngày tạo (CreateDate)': p.CreateDate,
        'Ngày cập nhật (UpdateDate)': p.UpdateDate,
      }));

      const worksheet = xlsx.utils.json_to_sheet(rows);
      const workbook = xlsx.utils.book_new();
      xlsx.utils.book_append_sheet(workbook, worksheet, 'Danh sách sách');

      // Tạo Buffer
      const buffer = xlsx.write(workbook, { type: 'buffer', bookType: 'xlsx' });

      res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
      res.setHeader('Content-Disposition', `attachment; filename="BookVerse_Products_Export_${Date.now()}.xlsx"`);
      return res.send(buffer);
    } catch (err) {
      console.error('[Export Excel Error]:', err);
      return res.status(500).json({ success: false, message: 'Lỗi xuất file Excel.', error: err.message });
    }
  }

  /**
   * [Chức năng 9b] Xuất dữ liệu ra file JSON
   */
  static async exportJson(req, res) {
    try {
      const products = await ProductModel.getAllForExport();
      const jsonContent = JSON.stringify(products, null, 2);

      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.setHeader('Content-Disposition', `attachment; filename="BookVerse_Products_Export_${Date.now()}.json"`);
      return res.send(jsonContent);
    } catch (err) {
      console.error('[Export JSON Error]:', err);
      return res.status(500).json({ success: false, message: 'Lỗi xuất file JSON.', error: err.message });
    }
  }

  /**
   * [Chức năng 9c] Xuất dữ liệu ra file XML qua thư viện xml2js
   */
  static async exportXml(req, res) {
    try {
      const products = await ProductModel.getAllForExport();

      const xmlObject = {
        catalog: {
          book: products.map(p => ({
            $: { id: p.ProductID },
            ProductID: p.ProductID,
            ProductName: p.ProductName,
            PathImage: p.PathImage,
            ProductType: p.ProductType,
            Quantity: p.Quantity,
            Unit: p.Unit,
            Price: p.Price,
            Author: p.Author || '',
            Description: p.Description || '',
            CreateDate: p.CreateDate,
            UpdateDate: p.UpdateDate,
          })),
        },
      };

      const builder = new xml2js.Builder({ rootName: 'bookverse_catalog', xmldec: { version: '1.0', encoding: 'UTF-8' } });
      const xml = builder.buildObject(xmlObject);

      res.setHeader('Content-Type', 'application/xml; charset=utf-8');
      res.setHeader('Content-Disposition', `attachment; filename="BookVerse_Products_Export_${Date.now()}.xml"`);
      return res.send(xml);
    } catch (err) {
      console.error('[Export XML Error]:', err);
      return res.status(500).json({ success: false, message: 'Lỗi xuất file XML.', error: err.message });
    }
  }

  /**
   * [Chức năng 9d] Nhập dữ liệu (Import): Đọc file Excel, JSON, XML tải lên và insert vào PostgreSQL
   */
  static async importData(req, res) {
    try {
      if (!req.file) {
        return res.status(400).json({ success: false, message: 'Vui lòng chọn file Excel (.xlsx, .xls), JSON (.json) hoặc XML (.xml) để nhập.' });
      }

      const fileBuffer = req.file.buffer;
      const fileName = req.file.originalname.toLowerCase();
      let importedProducts = [];

      // 1. Nếu là file JSON
      if (fileName.endsWith('.json')) {
        const jsonStr = fileBuffer.toString('utf-8');
        const parsed = JSON.parse(jsonStr);
        importedProducts = Array.isArray(parsed) ? parsed : (parsed.data || parsed.books || [parsed]);
      } 
      // 2. Nếu là file XML (qua xml2js)
      else if (fileName.endsWith('.xml')) {
        const xmlStr = fileBuffer.toString('utf-8');
        const parser = new xml2js.Parser({ explicitArray: false, mergeAttrs: true });
        const parsedXml = await parser.parseStringPromise(xmlStr);
        
        let booksNode = null;
        if (parsedXml.bookverse_catalog && parsedXml.bookverse_catalog.catalog) {
          booksNode = parsedXml.bookverse_catalog.catalog.book;
        } else if (parsedXml.catalog && parsedXml.catalog.book) {
          booksNode = parsedXml.catalog.book;
        } else if (parsedXml.books && parsedXml.books.book) {
          booksNode = parsedXml.books.book;
        }

        if (booksNode) {
          importedProducts = Array.isArray(booksNode) ? booksNode : [booksNode];
        }
      } 
      // 3. Nếu là file Excel (.xlsx, .xls)
      else if (fileName.endsWith('.xlsx') || fileName.endsWith('.xls')) {
        const workbook = xlsx.read(fileBuffer, { type: 'buffer' });
        const firstSheetName = workbook.SheetNames[0];
        const sheet = workbook.Sheets[firstSheetName];
        const rows = xlsx.utils.sheet_to_json(sheet);

        importedProducts = rows.map(r => ({
          ProductID: r['Mã sách (ProductID)'] || r['ProductID'] || r['Mã sách'] || r['id'],
          ProductName: r['Tên sách (ProductName)'] || r['ProductName'] || r['Tên sách'] || r['name'],
          PathImage: r['Ảnh bìa (PathImage)'] || r['PathImage'] || r['Ảnh bìa'] || r['cover'],
          ProductType: r['Thể loại (ProductType)'] || r['ProductType'] || r['Thể loại'] || r['category'],
          Quantity: r['Số lượng (Quantity)'] || r['Quantity'] || r['Số lượng'] || r['quantity'],
          Unit: r['Đơn vị (Unit)'] || r['Unit'] || r['Đơn vị'] || r['unit'],
          Price: r['Giá bán (Price)'] || r['Price'] || r['Giá bán'] || r['price'],
          Author: r['Tác giả (Author)'] || r['Author'] || r['Tác giả'] || r['author'],
          Description: r['Mô tả (Description)'] || r['Description'] || r['Mô tả'] || r['description'],
        }));
      } else {
        return res.status(400).json({ success: false, message: 'Định dạng tệp không được hỗ trợ. Vui lòng tải lên file .xlsx, .json hoặc .xml.' });
      }

      if (importedProducts.length === 0) {
        return res.status(400).json({ success: false, message: 'Không tìm thấy dữ liệu hợp lệ trong file đã tải lên.' });
      }

      // Lưu vào PostgreSQL
      const insertedCount = await ProductModel.bulkInsert(importedProducts);

      // Tự động đồng bộ sang Meilisearch
      await MeiliSyncService.syncAllProducts();

      return res.status(200).json({
        success: true,
        message: `Đã nhập thành công ${insertedCount} sản phẩm vào cơ sở dữ liệu PostgreSQL và đồng bộ Meilisearch!`,
        count: insertedCount,
      });
    } catch (err) {
      console.error('[Import Data Error]:', err);
      return res.status(500).json({ success: false, message: 'Lỗi khi nhập dữ liệu từ file.', error: err.message });
    }
  }
}

module.exports = ExportController;
