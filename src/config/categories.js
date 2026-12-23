const categories = [
  'Văn Học Việt Nam', 'Tiểu Thuyết Nước Ngoài', 'Truyện Thiếu Nhi',
  'Kỹ Năng & Tư Duy', 'Trinh Thám & Bí Ẩn', 'Khoa Học',
  'Giáo Khoa & Tham Khảo', 'Công Nghệ & Lập Trình', 'Ngoại Ngữ',
  'Lịch Sử', 'Địa Lý & Du Lịch', 'Văn Hóa & Nghệ Thuật',
  'Kinh Tế & Kinh Doanh', 'Tài Chính & Đầu Tư', 'Tâm Lý Học',
  'Triết Học', 'Sức Khỏe & Y Học', 'Gia Đình & Nuôi Dạy Con',
  'Tiểu Sử & Hồi Ký', 'Thơ & Tản Văn', 'Truyện Ngắn',
  'Ngôn Tình', 'Khoa Học Viễn Tưởng', 'Phiêu Lưu & Kỳ Ảo'
];

function normalizeCategory(value) {
  const name = String(value || '').trim().replace(/\s+/g, ' ');
  if (/^truyện tranh(?:\s*&.*)?$/iu.test(name)) return 'Truyện Thiếu Nhi';
  return categories.find(item => item.toLowerCase() === name.toLowerCase()) || name || categories[0];
}

function catalogCategories(products) {
  return [...new Set([...categories, ...products.map(p => normalizeCategory(p.ProductType))])];
}

module.exports = { normalizeCategory, catalogCategories };
