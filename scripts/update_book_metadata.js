const db = require('../src/config/db');

async function updateMetadata() {
  const books = [
    { id: 'BK-VH01', compose: '1936', publish: '1938', publisher: 'Nhà xuất bản Văn Học' },
    { id: 'BK-VH02', compose: '1937', publish: '1939', publisher: 'Nhà xuất bản Văn Học' },
    { id: 'BK-NN01', compose: '1942', publish: '1943', publisher: 'Nhà xuất bản Hội Nhà Văn' },
    { id: 'BK-NN02', compose: '1878', publish: '1878', publisher: 'Nhà xuất bản Văn Học' },
    { id: 'BK-KN01', compose: '1934', publish: '1936', publisher: 'Nhà xuất bản Tổng Hợp TP.HCM' },
    { id: 'BK-KN02', compose: '1982', publish: '1988', publisher: 'Nhà xuất bản Trẻ' },
    { id: 'BK-TT01', compose: '1941', publish: '1941', publisher: 'Nhà xuất bản Kim Đồng' },
    { id: 'BK-TT02', compose: '2002', publish: '2002', publisher: 'Nhà xuất bản Trẻ' },
    { id: 'BK-TM01', compose: '1886', publish: '1887', publisher: 'Nhà xuất bản Văn Học' },
    { id: 'BK-TM02', compose: '1933', publish: '1934', publisher: 'Nhà xuất bản Trẻ' },
  ];

  for (const b of books) {
    if (b.id === 'BK-VH01') {
      await db.query(`UPDATE "Products" SET "ProductName" = 'Số Đỏ' WHERE "ProductID" = 'BK-VH01'`);
    }
    await db.query(
      `UPDATE "Products" SET "ComposeYear" = $1, "PublishYear" = $2, "Publisher" = $3 WHERE "ProductID" = $4`,
      [b.compose, b.publish, b.publisher, b.id]
    );
  }

  // Insert initial sample reviews if empty
  const count = await db.query(`SELECT COUNT(*) FROM "Reviews"`);
  if (parseInt(count.rows[0].count, 10) === 0) {
    const reviews = [
      { product: 'BK-VH01', name: 'Nguyễn Hoàng Nam', phone: '0912345678', rating: 5, comment: 'Tác phẩm Số Đỏ phản ánh xã hội vô cùng sâu sắc, giọng văn trào phúng đỉnh cao của Vũ Trọng Phụng!' },
      { product: 'BK-VH01', name: 'Trần Thị Mai', phone: '0987654321', rating: 5, comment: 'Đọc rất cuốn, giao diện đọc 3 chương rất mượt mà.' },
      { product: 'BK-VH02', name: 'Lê Văn An', phone: '0903112233', rating: 5, comment: 'Chị Dậu là biểu tượng bất hủ của người phụ nữ nông dân kiên cường.' },
      { product: 'BK-NN01', name: 'Phạm Thu Trang', phone: '0938445566', rating: 5, comment: 'Một cuốn sách triết lý nuôi dưỡng tâm hồn qua nhiều thế hệ.' },
      { product: 'BK-KN01', name: 'Đỗ Minh Quân', phone: '0945667788', rating: 5, comment: 'Cuốn sách nghệ thuật ứng xử gối đầu giường rất bổ ích.' }
    ];
    for (const r of reviews) {
      await db.query(
        `INSERT INTO "Reviews" ("ProductID", "FullName", "Phone", "Rating", "Comment") VALUES ($1, $2, $3, $4, $5)`,
        [r.product, r.name, r.phone, r.rating, r.comment]
      );
    }
  }

  console.log('Book metadata and reviews updated successfully!');
  process.exit(0);
}

updateMetadata().catch(err => {
  console.error(err);
  process.exit(1);
});
