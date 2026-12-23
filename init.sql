-- =============================================================
-- BookVerse PostgreSQL Database Initialization Script (Clean Reset)
-- Nền tảng Đọc Sách & OCR Trực Tuyến Tự Nhiên, Không Sến Súa AI
-- =============================================================

DROP TABLE IF EXISTS "ReadingHistory" CASCADE;
DROP TABLE IF EXISTS "Bookmarks" CASCADE;
DROP TABLE IF EXISTS "OcrLogs" CASCADE;
DROP TABLE IF EXISTS "Contacts" CASCADE;
DROP TABLE IF EXISTS "Users" CASCADE;
DROP TABLE IF EXISTS "OrderDetails" CASCADE;
DROP TABLE IF EXISTS "Orders" CASCADE;
DROP TABLE IF EXISTS "Products" CASCADE;

-- 1. Bảng Products (Sách trong thư viện)
CREATE TABLE "Products" (
    "ProductID" VARCHAR(50) PRIMARY KEY,
    "ProductName" VARCHAR(255) NOT NULL,
    "PathImage" TEXT NOT NULL,
    "ProductType" VARCHAR(100) NOT NULL,
    "Quantity" INT DEFAULT 1,
    "Unit" VARCHAR(50) DEFAULT 'Cuốn',
    "Price" NUMERIC(12, 2) DEFAULT 0,
    "Description" TEXT,
    "CreateDate" DATE DEFAULT CURRENT_DATE,
    "UpdateDate" DATE DEFAULT CURRENT_DATE,
    "Author" VARCHAR(255) NOT NULL,
    "Pages" INT DEFAULT 120,
    "Rating" NUMERIC(2, 1) DEFAULT 4.9,
    "Reads" INT DEFAULT 1500,
    "AiSummary" TEXT,
    "IsComic" BOOLEAN DEFAULT FALSE,
    "Chapters" JSONB DEFAULT '[]'::jsonb
);

-- 2. Bảng Users (Xác thực người dùng & Phân quyền)
CREATE TABLE "Users" (
    "UserID" SERIAL PRIMARY KEY,
    "Username" VARCHAR(100) UNIQUE NOT NULL,
    "Email" VARCHAR(255) UNIQUE NOT NULL,
    "Password" VARCHAR(255) NOT NULL,
    "FullName" VARCHAR(255) NOT NULL,
    "Role" VARCHAR(50) DEFAULT 'user', -- 'admin' hoặc 'user'
    "Avatar" TEXT DEFAULT '',
    "CreatedAt" TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 3. Bảng OcrLogs (Nhật ký nhận diện văn bản OCR)
CREATE TABLE "OcrLogs" (
    "LogID" SERIAL PRIMARY KEY,
    "FileName" VARCHAR(255),
    "Language" VARCHAR(50) DEFAULT 'vie+eng',
    "ExtractedText" TEXT,
    "ConfidenceScore" NUMERIC(5, 2) DEFAULT 0,
    "ProcessingTimeMs" INT DEFAULT 0,
    "OcrType" VARCHAR(50) DEFAULT 'document', -- 'document' hoặc 'comic'
    "Status" VARCHAR(50) DEFAULT 'Thành công',
    "CreatedAt" TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 4. Bảng Bookmarks (Sách yêu thích của độc giả)
CREATE TABLE "Bookmarks" (
    "BookmarkID" SERIAL PRIMARY KEY,
    "UserID" INT REFERENCES "Users"("UserID") ON DELETE CASCADE,
    "ProductID" VARCHAR(50) REFERENCES "Products"("ProductID") ON DELETE CASCADE,
    "CreatedAt" TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT unique_user_product UNIQUE ("UserID", "ProductID")
);

-- 5. Bảng ReadingHistory (Lịch sử & Tiến độ đọc sách)
CREATE TABLE "ReadingHistory" (
    "HistoryID" SERIAL PRIMARY KEY,
    "UserID" INT REFERENCES "Users"("UserID") ON DELETE CASCADE,
    "ProductID" VARCHAR(50) REFERENCES "Products"("ProductID") ON DELETE CASCADE,
    "CurrentChapter" INT DEFAULT 1,
    "ProgressPercent" INT DEFAULT 0,
    "UpdatedAt" TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT unique_user_history UNIQUE ("UserID", "ProductID")
);

-- 6. Bảng Contacts (Ý kiến đóng góp từ độc giả)
CREATE TABLE "Contacts" (
    "ContactID" SERIAL PRIMARY KEY,
    "FullName" VARCHAR(255) NOT NULL,
    "Email" VARCHAR(255) NOT NULL,
    "Phone" VARCHAR(50),
    "Subject" VARCHAR(255),
    "Message" TEXT NOT NULL,
    "CreatedAt" TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- =============================================================
-- SEED DATA 1: USERS (Admin & Độc giả mẫu)
-- =============================================================
INSERT INTO "Users" ("Username", "Email", "Password", "FullName", "Role", "Avatar") VALUES
('admin', 'admin@bookverse.vn', 'admin123', 'Quản Trị Viên Hệ Thống', 'admin', 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80'),
('docgia', 'docgia@bookverse.vn', '123456', 'Độc Giả', 'user', 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80');

-- =============================================================
-- SEED DATA 2: 5 THỂ LOẠI x 2 SÁCH = 10 CUỐN SÁCH (MỖI SÁCH 3 CHƯƠNG)
-- =============================================================

-- -------------------------------------------------------------
-- THỂ LOẠI 1: VĂN HỌC VIỆT NAM (2 Cuốn: Số Đỏ, Tắt Đèn)
-- -------------------------------------------------------------

-- Sách 1: Số Đỏ
INSERT INTO "Products" (
    "ProductID", "ProductName", "PathImage", "ProductType", "Quantity", "Unit", "Price",
    "Description", "CreateDate", "UpdateDate", "Author", "Pages", "Rating", "Reads",
    "AiSummary", "IsComic", "Chapters"
) VALUES (
    'BK-VH01',
    'Số Đỏ',
    'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=600&auto=format&fit=crop&q=80',
    'Văn Học Việt Nam',
    50, 'Cuốn', 0,
    'Kiệt tác trào phúng kinh điển của nền văn học Việt Nam hiện đại của nhà văn Vũ Trọng Phụng. Tác phẩm xoay quanh nhân vật Xuân Tóc Đỏ từ một kẻ hạ lưu mạt hạng bỗng chốc trở thành anh hùng cứu quốc và gia nhập tầng lớp thượng lưu nhờ thói hợm hĩnh, giả tạo của xã hội thành thị đương thời.',
    CURRENT_DATE, CURRENT_DATE,
    'Vũ Trọng Phụng',
    280, 4.9, 8420,
    'Một bức tranh trào phúng sắc sảo bóc trần sự tha hóa, kệch cỡm và thói giả tạo của phong trào Âu hóa nửa mùa đầu thế kỷ 20.',
    FALSE,
    '[
      {
        "id": 1,
        "chapterNumber": 1,
        "title": "Chương 1: Cuộc đời hạ lưu và ngã rẽ định mệnh của Xuân Tóc Đỏ",
        "content": "Xuân Tóc Đỏ vốn là đứa trẻ mồ côi không cha không mẹ, lang thang khắp đầu đường xó chợ Hà thành. Hắn từng đi nhặt banh quần vợt, bán thuốc dạo, rồi quảng cáo thuốc lậu. Cuộc đời lang bạt dạy cho Xuân bản lĩnh trơ tráo, liều lĩnh và cái miệng dẻo quẹo. Một hôm, tại sân quần vợt, vì trộm nhìn một cô gái tân thời thay đồ lót, hắn bị đuổi việc. Đang lúc khốn cùng nhất, hắn tình cờ gặp bà Phó Đoan - một góa phụ đa dâm, đạo đức giả và hợm mình. Thấy Xuân có dáng vẻ láu lỉnh, bà Đoan giới thiệu hắn vào làm việc tại tiệm may Âu Hóa của vợ chồng Văn Minh. Định mệnh mở ra một trang đời mới rực rỡ đến nực cười cho kẻ bần hàn.",
        "type": "text"
      },
      {
        "id": 2,
        "chapterNumber": 2,
        "title": "Chương 2: Cải cách y phục tại tiệm may Âu Hóa và danh xưng Giáo sư quần vợt",
        "content": "Tiệm may Âu Hóa là nơi tụ họp của giới trí thức rởm và quý bà thượng lưu muốn chạy theo mốt tân thời. Ở đây, người ta sáng chế ra những bộ y phục hở hang kỳ quặc mang những cái tên diễm lệ như \"Ngây Thơ\", \"Chinh Phục\", \"Lời Hứa Hẹn\". Xuân Tóc Đỏ nhờ có tài bốc phét và thuộc lòng vài câu quảng cáo thuốc mà được tôn xưng như một bậc thầy thẩm mỹ. Không dừng lại ở đó, Văn Minh còn biến hắn thành một vận động viên quần vợt chuyên nghiệp để đánh bóng tên tuổi cho gia đình. Giới thượng lưu bỗng chốc tôn sùng Xuân như một nhà cải cách trẻ tuổi tài hoa xuất chúng.",
        "type": "text"
      },
      {
        "id": 3,
        "chapterNumber": 3,
        "title": "Chương 3: Hạnh phúc của một tang gia và đỉnh cao danh vọng",
        "content": "Cụ cố Tổ qua đời là một niềm đại phúc cho cả gia đình họ Hồng. Ai nấy đều hân hoan vì tờ di chúc sắp sửa được thực thi. Đám ma cụ cố Tổ trở thành một cuộc trình diễn thời trang tân thời bát nháo, ai cũng muốn khoe trang phục mới nhất, xầm xì bàn tán chuyện tình ái và khoe sự giàu sang. Xuân Tóc Đỏ xuất hiện với bộ râu đen nhánh, đóng vai trò cứu tinh gia đình, được coi như đại ân nhân đã giúp cụ cố qua đời đúng lúc. Từ đây, tiếng tăm của Xuân vang dội khắp xứ Bắc Kỳ, đưa hắn thẳng tiến lên đỉnh cao danh vọng xã hội.",
        "type": "text"
      }
    ]'::jsonb
);

-- Sách 2: Tắt Đèn
INSERT INTO "Products" (
    "ProductID", "ProductName", "PathImage", "ProductType", "Quantity", "Unit", "Price",
    "Description", "CreateDate", "UpdateDate", "Author", "Pages", "Rating", "Reads",
    "AiSummary", "IsComic", "Chapters"
) VALUES (
    'BK-VH02',
    'Tắt Đèn',
    'https://images.unsplash.com/photo-1476275466078-4007374efbbe?w=600&auto=format&fit=crop&q=80',
    'Văn Học Việt Nam',
    40, 'Cuốn', 0,
    'Tác phẩm hiện thực phê phán xuất sắc nhất của Ngô Tất Tố. Khắc họa sâu sắc số phận cùng cực của người nông dân Việt Nam trước Cách mạng tháng Tám dưới ách sưu cao thuế nặng tàn bạo của chế độ thực dân phong kiến.',
    CURRENT_DATE, CURRENT_DATE,
    'Ngô Tất Tố',
    210, 4.8, 6920,
    'Hình tượng Chị Dậu kiên cường, giàu đức hy sinh nhưng bị đẩy vào bước đường cùng trong đêm đen tăm tối của xã hội thực dân.',
    FALSE,
    '[
      {
        "id": 1,
        "chapterNumber": 1,
        "title": "Chương 1: Tiếng trống thúc thuế dồn dập đầu đình",
        "content": "Tiếng trống thúc thuế gióng lên liên hồi từ sáng sớm tại đình làng Đông Xá. Không khí ngột ngạt bao trùm cả xóm nghèo. Nhà anh Dậu thuộc diện bần hàn nhất làng, anh Dậu lại đang ốm liệt giường sau những trận đòn roi thừa sống thiếu chết của bọn tay sai. Để có tiền nộp suất sưu cho chồng, chị Dậu phải chạy vạy khắp làng nhưng chẳng mượn được một đồng kẽm. Bọn cai lệ và người nhà lý trưởng lăm lăm tay thước, dây thừng xông thẳng vào nhà hò hét bắt trói, đe dọa quẳng anh Dậu ra sân đình.",
        "type": "text"
      },
      {
        "id": 2,
        "chapterNumber": 2,
        "title": "Chương 2: Nỗi đau đứt ruột bán con và bán chó",
        "content": "Không còn con đường nào khác, chị Dậu đành gạt nước mắt đem cái Tý - đứa con gái đầu lòng ngoan ngoãn và đàn chó mới đẻ sang bán cho lão Nghị Quế ở thôn Đoài. Lão Nghị Quế giàu có khét tiếng keo kiệt, dùng đủ ngón ép giá tàn nhẫn, chỉ trả cho chị vài đồng bạc còm cõi. Nhìn cảnh con gái nhỏ khóc lóc van xin mẹ đừng bỏ rơi mình, lòng chị Dậu như có từng nhát dao cứa nát. Số tiền ít ỏi vừa đủ nộp sưu cho chồng thì quan nha lại bắt nộp thêm suất sưu của người em chồng đã chết từ năm ngoái. Nỗi tuyệt vọng bủa vây người đàn bà khốn khổ.",
        "type": "text"
      },
      {
        "id": 3,
        "chapterNumber": 3,
        "title": "Chương 3: Tức nước vỡ bờ và bóng tối mịt mù",
        "content": "Bọn cai lệ lại xông vào nhà định trói anh Dậu đang run rẩy vì sốt rét. Ban đầu chị Dậu van lạy tha thiết, nhưng khi tên cai lệ thô bạo tát vào mặt chị rồi xông tới chồng chị, sự phẫn uất đã bùng lên tột cùng. Chị Dậu đứng phắt dậy túm cổ áo tên cai lệ, vật ngã cả hai tên tay sai xuống đất trong sự kinh hoàng của cả làng. Sau biến cố ấy, chị phải trốn lên tỉnh làm vú nuôi cho một gia đình quan tri phủ già đồi bại. Bị lão quan già cưỡng bức trong đêm, chị vùng chạy ra ngoài màn đêm đen đặc như mực, như chính tương lai mịt mờ của đời chị.",
        "type": "text"
      }
    ]'::jsonb
);

-- -------------------------------------------------------------
-- THỂ LOẠI 2: TIỂU THUYẾT NƯỚC NGOÀI (2 Cuốn: Hoàng Tử Bé, Không Gia Đình)
-- -------------------------------------------------------------

-- Sách 3: Hoàng Tử Bé
INSERT INTO "Products" (
    "ProductID", "ProductName", "PathImage", "ProductType", "Quantity", "Unit", "Price",
    "Description", "CreateDate", "UpdateDate", "Author", "Pages", "Rating", "Reads",
    "AiSummary", "IsComic", "Chapters"
) VALUES (
    'BK-NN01',
    'Hoàng Tử Bé (Le Petit Prince)',
    'https://images.unsplash.com/photo-1512820790803-83ca734da794?w=600&auto=format&fit=crop&q=80',
    'Tiểu Thuyết Nước Ngoài',
    65, 'Cuốn', 0,
    'Tác phẩm văn học kinh điển toàn cầu của nhà văn phi công Pháp Antoine de Saint-Exupéry. Câu chuyện triết lý nhẹ nhàng nhưng lay động sâu xa về tình yêu, sự cô đơn, tình bạn và ý nghĩa thực sự của cuộc sống qua góc nhìn của một cậu bé đến từ tiểu tinh cầu B612.',
    CURRENT_DATE, CURRENT_DATE,
    'Antoine de Saint-Exupéry',
    160, 5.0, 12500,
    'Người ta chỉ nhìn thấy thật rõ ràng bằng trái tim. Những điều cốt lõi thì mắt trần không thể thấy được.',
    FALSE,
    '[
      {
        "id": 1,
        "chapterNumber": 1,
        "title": "Chương 1: Bức tranh số một và cuộc gặp gỡ diệu kỳ giữa sa mạc",
        "content": "Năm tôi lên sáu tuổi, tôi vẽ một con trăn đang nuốt chửng một con thú hoang, nhưng người lớn nhìn vào chỉ bảo đó là cái mũ phớt. Thất vọng trước sự thiếu trí tưởng tượng của thế giới người lớn, tôi từ bỏ hội họa và trở thành phi công. Nhiều năm sau, máy bay của tôi gặp sự cố rơi xuống giữa sa mạc Sahara hoang vu, nước uống chỉ đủ dùng trong tám ngày. Sáng hôm sau, một giọng nói nhỏ nhẹ lạ lùng đánh thức tôi: \"Làm ơn... hãy vẽ cho tôi một con cừu!\". Đó chính là khoảnh khắc tôi lần đầu diện kiến Hoàng tử bé.",
        "type": "text"
      },
      {
        "id": 2,
        "chapterNumber": 2,
        "title": "Chương 2: Tiểu tinh cầu B612 và đóa hồng kiêu kỳ",
        "content": "Cậu bé đến từ tiểu hành tinh B612, một nơi chỉ lớn hơn ngôi nhà một chút. Ở đó có ba ngọn núi lửa nhỏ và hiểm họa từ những cây bao-báp khổng lồ có thể xé toạc hành tinh nếu không nhổ cỏ kịp thời. Trên hành tinh ấy, có một đóa hoa hồng độc nhất vô nhị. Nàng kiêu sa, đỏng đảnh, yêu cầu được chăm sóc bằng lồng kính chắn gió và luôn hờn dỗi. Hoàng tử bé yêu nàng say đắm, nhưng vì chưa hiểu hết nỗi lòng của nàng nên cậu quyết định rời bỏ hành tinh để dấn thân vào chuyến phiêu lưu qua các vì sao.",
        "type": "text"
      },
      {
        "id": 3,
        "chapterNumber": 3,
        "title": "Chương 3: Bài học về sự cảm hóa từ chú Cáo sa mạc",
        "content": "Khi đến Trái Đất, nhìn thấy một vườn hoa có tới năm nghìn đóa hồng giống hệt bông hoa của mình, cậu bé đã òa khóc vì tưởng hoa của mình chỉ là bình thường. Đúng lúc ấy, chú Cáo xuất hiện và dạy cho cậu bí mật lớn nhất của cuộc đời: \"Cảm hóa nghĩa là tạo nên những mối ràng buộc. Nếu cậu cảm hóa tớ, chúng ta sẽ cần đến nhau. Cậu sẽ là duy nhất trên đời đối với tớ, và tớ cũng sẽ là duy nhất đối với cậu\". Nhờ chú Cáo, Hoàng tử bé hiểu rằng đóa hồng của cậu là vô giá vì cậu đã dành trọn thời gian để yêu thương và bảo vệ nàng.",
        "type": "text"
      }
    ]'::jsonb
);

-- Sách 4: Không Gia Đình
INSERT INTO "Products" (
    "ProductID", "ProductName", "PathImage", "ProductType", "Quantity", "Unit", "Price",
    "Description", "CreateDate", "UpdateDate", "Author", "Pages", "Rating", "Reads",
    "AiSummary", "IsComic", "Chapters"
) VALUES (
    'BK-NN02',
    'Không Gia Đình (Sans Famille)',
    'https://images.unsplash.com/photo-1497633762265-9d179a990aa6?w=600&auto=format&fit=crop&q=80',
    'Tiểu Thuyết Nước Ngoài',
    35, 'Cuốn', 0,
    'Tuyệt tác văn học Pháp của Hector Malot kể về cuộc phiêu lưu gian nan nhưng ấm áp nghĩa tình của cậu bé mồ côi Rémi. Trải qua muôn vàn gian khổ, đói rét và chia lìa, Rémi vẫn giữ vẹn nguyên phẩm giá trung thực, lòng nhân ái và lòng dũng cảm.',
    CURRENT_DATE, CURRENT_DATE,
    'Hector Malot',
    460, 4.9, 7890,
    'Hành trình tôi luyện lòng nhân ái, tình bạn và ý chí quật cường của một đứa trẻ mồ côi giữa bão tuyết cuộc đời.',
    FALSE,
    '[
      {
        "id": 1,
        "chapterNumber": 1,
        "title": "Chương 1: Làng Chavanon và sự chia lìa mẹ nuôi Barberin",
        "content": "Cậu bé Rémi lớn lên trong vòng tay yêu thương ấm áp của má Barberin tại một ngôi làng nhỏ vùng Chavanon nước Pháp. Cậu ngỡ mình là con đẻ của má cho đến khi người chồng tàn nhẫn của má trở về sau một tai nạn ở Paris. Cần tiền chữa bệnh, lão đã nhẫn tâm bán Rémi cho một nghệ sĩ xiếc rong tên là Vitalis. Giây phút bị dắt đi, Rémi chỉ kịp nghe tiếng gào khóc xé lòng của má Barberin phía sau rặng cây. Cậu bé tám tuổi bước chân vào cuộc đời không gia đình kể từ đó.",
        "type": "text"
      },
      {
        "id": 2,
        "chapterNumber": 2,
        "title": "Chương 2: Gánh xiếc rong của cụ Vitalis và những người bạn bốn chân",
        "content": "Cụ Vitalis tuy bề ngoài khắc khổ nhưng mang một tâm hồn nhân hậu và là một quý tộc sa cơ. Cụ dạy Rémi học đọc chữ, xướng âm, chơi đàn hạc và huấn luyện các con thú thông minh: chú khỉ Joli-Cœur láu lỉnh, cùng ba chú chó Capi, Zerbino và Dolce. Capi thông minh tuyệt đỉnh, luôn là người bạn trung thành của Rémi. Gánh xiếc rong đi khắp các nẻo đường nước Pháp, mang lại niềm vui cho dân làng và kiếm từng mẩu bánh mì sống qua ngày.",
        "type": "text"
      },
      {
        "id": 3,
        "chapterNumber": 3,
        "title": "Chương 3: Bão tuyết kinh hoàng và sự hy sinh cao cả của cụ Vitalis",
        "content": "Mùa đông năm ấy lạnh giá khủng khiếp. Trong một đêm bão tuyết mịt mù ngoại ô Paris, gánh xiếc không tìm được chỗ trọ. Đói lả và rét buốt, hai chú chó Zerbino và Dolce bị đàn sói rừng ăn thịt, chú khỉ Joli-Cœur chết vì viêm phổi. Cụ Vitalis ôm chặt Rémi vào lòng, lấy thân mình và tấm áo rách chắn gió tuyết cho cậu bên một hàng rào đổ nát. Sáng hôm sau, người ta tìm thấy cụ Vitalis đã đông cứng vì lạnh, nhưng cậu bé Rémi dưới thân cụ vẫn còn thoi thóp thở nhờ hơi ấm hy sinh của người thầy vĩ đại.",
        "type": "text"
      }
    ]'::jsonb
);

-- -------------------------------------------------------------
-- THỂ LOẠI 3: KỸ NĂNG & TƯ DUY SỐNG (2 Cuốn: Đắc Nhân Tâm, Lược Sử Thời Gian)
-- -------------------------------------------------------------

-- Sách 5: Đắc Nhân Tâm
INSERT INTO "Products" (
    "ProductID", "ProductName", "PathImage", "ProductType", "Quantity", "Unit", "Price",
    "Description", "CreateDate", "UpdateDate", "Author", "Pages", "Rating", "Reads",
    "AiSummary", "IsComic", "Chapters"
) VALUES (
    'BK-KN01',
    'Đắc Nhân Tâm (How to Win Friends)',
    'https://images.unsplash.com/photo-1499750310107-5fef28a66643?w=600&auto=format&fit=crop&q=80',
    'Kỹ Năng & Tư Duy',
    80, 'Cuốn', 0,
    'Cuốn sách kỹ năng giao tiếp và nghệ thuật ứng xử nổi tiếng và bán chạy nhất mọi thời đại của Dale Carnegie. Cung cấp những chỉ dẫn sâu sắc, thiết thực về cách thấu hiểu lòng người, tạo dựng thiện cảm và dẫn dắt người khác bằng sự chân thành.',
    CURRENT_DATE, CURRENT_DATE,
    'Dale Carnegie',
    320, 4.9, 15400,
    'Nghệ thuật thu phục lòng người đỉnh cao xuất phát từ lòng chân thành, biết lắng nghe và tôn trọng người đối diện.',
    FALSE,
    '[
      {
        "id": 1,
        "chapterNumber": 1,
        "title": "Chương 1: Muốn lấy mật thì đừng phá tổ ong",
        "content": "Nguyên tắc đầu tiên và tối quan trọng trong thuật đối nhân xử thế là: Không chỉ trích, oán trách hay than phiền. Chỉ trích giống như chim bồ câu đưa thư, nó luôn luôn quay trở về nơi xuất phát. Khi bạn chỉ trích một ai đó, họ sẽ lập tức dựng lên bức tường phòng thủ và tìm mọi lý lẽ để tự biện minh, thậm chí căm ghét bạn. Hãy nhớ rằng những người chúng ta tiếp xúc mỗi ngày không phải là những sinh vật hoàn toàn lý trí, mà là những sinh vật đầy cảm xúc, định kiến và lòng kiêu hãnh. Muốn người khác thay đổi, hãy bắt đầu bằng sự thấu hiểu và lòng bao dung.",
        "type": "text"
      },
      {
        "id": 2,
        "chapterNumber": 2,
        "title": "Chương 2: Bí quyết lớn nhất để tạo thiện cảm tức thì",
        "content": "Bí quyết lớn nhất để giao tiếp thành công chính là: Thành thật khen ngợi và biết ơn người khác. Nhu cầu sâu xa nhất trong bản tính con người là khao khát được công nhận và cảm thấy mình quan trọng. Giữa lời nịnh hót giả tạo và lời khen chân thành có một khoảng cách bằng cả trời vực: một bên xuất phát từ đầu lưỡi, ích kỷ và giả dối; còn một bên xuất phát từ đáy lòng, vô tư và mang lại nguồn cảm hứng lớn lao. Hãy nhìn nhận những điểm tốt của người khác và đừng tiếc lời khen ngợi đúng lúc.",
        "type": "text"
      },
      {
        "id": 3,
        "chapterNumber": 3,
        "title": "Chương 3: Khơi gợi ở người khác một mong muốn tha thiết",
        "content": "Con đường ngắn nhất dẫn đến trái tim một người là nói về điều họ mong muốn và chỉ cho họ cách đạt được điều đó. Khi đi câu cá, bạn không mắc dâu tây và kem vào lưỡi câu dù bạn thích ăn chúng, mà bạn mắc một con giun vì loài cá thích giun. Trong quan hệ giữa người với người cũng vậy, để thuyết phục ai làm điều gì, đừng huyên thuyên về lợi ích của bản thân, mà hãy nhìn nhận sự việc dưới góc độ của người nghe và giúp họ nhận ra lợi ích của chính họ.",
        "type": "text"
      }
    ]'::jsonb
);

-- Sách 6: Lược Sử Thời Gian
INSERT INTO "Products" (
    "ProductID", "ProductName", "PathImage", "ProductType", "Quantity", "Unit", "Price",
    "Description", "CreateDate", "UpdateDate", "Author", "Pages", "Rating", "Reads",
    "AiSummary", "IsComic", "Chapters"
) VALUES (
    'BK-KN02',
    'Lược Sử Thời Gian (A Brief History of Time)',
    'https://images.unsplash.com/photo-1451187580459-43490279c0fa?w=600&auto=format&fit=crop&q=80',
    'Khoa Học',
    45, 'Cuốn', 0,
    'Công trình phổ biến khoa học vĩ đại của nhà vật lý thiên tài Stephen Hawking. Cuốn sách dẫn dắt độc giả vào những bí ẩn kỳ vĩ nhất của vũ trụ: Big Bang, lỗ đen, mũi tên thời gian và công cuộc tìm kiếm một Lý thuyết Vạn vật thống nhất.',
    CURRENT_DATE, CURRENT_DATE,
    'Stephen Hawking',
    256, 4.8, 6300,
    'Khám phá nguồn gốc vũ trụ, bí ẩn lỗ đen và bản chất kỳ diệu của không-thời gian từ ngòi bút của bộ óc lỗi lạc nhất thế giới.',
    FALSE,
    '[
      {
        "id": 1,
        "chapterNumber": 1,
        "title": "Chương 1: Bức tranh toàn cảnh về sự tiến hóa của Vũ trụ học",
        "content": "Từ thuở sơ khai, con người luôn khao khát lý giải vũ trụ xung quanh mình. Aristotle từng cho rằng Trái Đất là trung tâm bất động được bao bọc bởi các thiên cầu tròn trịa. Phải mất gần hai ngàn năm, nhờ công trình của Copernicus, Galileo và Newton, nhân loại mới nhận ra Trái Đất quay quanh Mặt Trời và các thiên thể vận hành dưới một định luật vạn vật hấp dẫn phổ quát. Vũ trụ không phải là một bức tranh tĩnh lặng vĩnh hằng mà đang chuyển động và biến đổi không ngừng.",
        "type": "text"
      },
      {
        "id": 2,
        "chapterNumber": 2,
        "title": "Chương 2: Không gian và Thời gian trong Thuyết Tương Đối",
        "content": "Albert Einstein đã làm đảo lộn hoàn toàn quan niệm cổ điển khi chứng minh rằng không gian và thời gian không hề tuyệt đối mà mang tính tương đối. Chúng gắn kết chặt chẽ với nhau thành một thể liên tục bốn chiều gọi là Không-Thời Gian. Khối lượng của các vật thể làm cong không gian xung quanh chúng, và chính độ cong đó tạo nên hiện tượng mà ta gọi là lực hấp dẫn. Một chiếc đồng hồ đặt gần vật thể có khối lượng khổng lồ sẽ chạy chậm hơn so với chiếc đồng hồ đặt ở nơi không gian phẳng.",
        "type": "text"
      },
      {
        "id": 3,
        "chapterNumber": 3,
        "title": "Chương 3: Bí ẩn kỳ dị của Lỗ Đen và Bức xạ Hawking",
        "content": "Khi một ngôi sao khổng lồ đốt hết nhiên liệu hạt nhân, nó sẽ sụp đổ dưới chính lực hấp dẫn của mình để trở thành Lỗ Đen - nơi mật độ vật chất vô cùng lớn đến mức vận tốc thoát vượt qua cả tốc độ ánh sáng. Không một vật thể nào, kể cả ánh sáng, có thể thoát ra khỏi đường chân trời sự kiện. Tuy nhiên, bằng cách kết hợp cơ học lượng tử với thuyết tương đối, tôi đã phát hiện ra rằng lỗ đen không hoàn toàn đen tuyệt đối: chúng phát ra một lượng nhiệt bức xạ rất nhỏ gọi là Bức xạ Hawking và sẽ dần dần bốc hơi theo thời gian.",
        "type": "text"
      }
    ]'::jsonb
);

-- -------------------------------------------------------------
-- THỂ LOẠI 4: TRUYỆN TRANH & MANGA (2 Cuốn: Dế Mèn Comic, Thần Đồng Đất Việt)
-- -------------------------------------------------------------

-- Sách 7: Dế Mèn Phiêu Lưu Ký
INSERT INTO "Products" (
    "ProductID", "ProductName", "PathImage", "ProductType", "Quantity", "Unit", "Price",
    "Description", "CreateDate", "UpdateDate", "Author", "Pages", "Rating", "Reads",
    "AiSummary", "IsComic", "Chapters"
) VALUES (
    'BK-TT01',
    'Dế Mèn Phiêu Lưu Ký',
    'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=600&auto=format&fit=crop&q=80',
    'Truyện Thiếu Nhi',
    90, 'Cuốn', 0,
    'Tác phẩm văn học thiếu nhi kinh điển của nhà văn Tô Hoài. Theo chân chú Dế Mèn kiêu hãnh trải qua bài học đắt giá đầu đời rồi dấn thân vào hành trình phiêu lưu trượng nghĩa kết nghĩa cùng Dế Trũi.',
    CURRENT_DATE, CURRENT_DATE,
    'Tô Hoài',
    140, 5.0, 18200,
    'Chuyến phiêu lưu truyền cảm hứng qua thế giới muôn loài đồng cỏ với những bài học nhân văn sâu sắc về tình bạn và lòng nhân ái.',
    FALSE,
    '[
      {
        "id": 1,
        "chapterNumber": 1,
        "title": "Chương 1: Bài học đường đời đầu tiên và cái chết của Dế Choắt",
        "content": "Tôi là Dế Mèn. Nhờ ăn uống điều độ và làm việc có chừng mực, tôi chóng lớn lắm. Đôi càng tôi mẫm bóng, những cái vuốt ở chân ở khoeo cứng dần và nhọn hoắt. Tôi tự hào về sức khỏe của mình, đi đứng oai vệ, thỉnh thoảng lại co cẳng lên đạp phanh phách vào các ngọn cỏ để thử sức.\n\nNhưng thói kiêu ngạo đã khiến tôi gây ra tai họa lớn: một chiều nọ, tôi buông lời trêu chị Cốc rồi lủi sâu vào hang trú ngụ. Chị Cốc nổi giận nghi cho Dế Choắt ốm yếu ở tổ bên cạnh, chị đã dùng mỏ sắt mổ Choắt gãy xương thừa sống thiếu chết.\n\nTrước khi trút hơi thở cuối cùng, Choắt nhìn tôi khuyên bảo: \"Ở đời mà có thói hung hăng bậy bạ, có óc mà không biết nghĩ, sớm muộn rồi cũng mang vạ vào mình đấy\". Đó là bài học đường đời đầu tiên khắc sâu vào tâm can tôi suốt cả cuộc đời.",
        "type": "text"
      },
      {
        "id": 2,
        "chapterNumber": 2,
        "title": "Chương 2: Thoát khỏi lồng giam của hai đứa trẻ hiếu động",
        "content": "Sau biến cố đau thương của Dế Choắt, tôi quyết định rời bỏ quê nhà đi chu du thiên hạ để mở rộng tầm mắt. Nhưng trên đường đi, tôi không may sa vào tay hai đứa trẻ hiếu động. Chúng bắt sống tôi bỏ vào ống bơ làm đồ chơi và cho tôi chọi nhau với những chú dế khác.\n\nTrong chiếc lồng chật hẹp tù túng, tôi mới thấu hiểu sự quý giá vô ngần của hai chữ TỰ DO. Tôi không cam chịu làm trò mua vui tiêu khiển cho kẻ khác. Nhân một đêm mưa to gió lớn nắp lồng sơ hở, tôi dùng hết sức bật mạnh đôi càng cong vút nhảy vọt ra ngoài đồng cỏ mênh mông, hít căng lồng ngực bầu không khí trong lành tự do.",
        "type": "text"
      },
      {
        "id": 3,
        "chapterNumber": 3,
        "title": "Chương 3: Kết nghĩa kim lan cùng Dế Trũi trượng nghĩa",
        "content": "Trên đường đến đầm lầy ngát hương sen, tôi gặp Dế Trũi - một chàng dế đất chân chất, dũng cảm đang một mình chống chọi kiên cường trước sự vây hãm của lũ Bọ Muỗm du côn.\n\nKhông một chút do dự, tôi liền vung càng xông vào giải vây, tung cước đá văng từng tên hung hăng khiến cả bọn khiếp vía bỏ chạy thục mạng. Cảm phục tấm lòng trượng nghĩa và khí phách của nhau, tôi và Trũi cắt cỏ ăn thề kết nghĩa huynh đệ kim lan. Hai chúng tôi cùng chung chí hướng: đi khắp bốn biển chân trời để truyền bá thông điệp muôn loài hòa thuận, bình đẳng và yêu thương nhau.",
        "type": "text"
      }
    ]'::jsonb
);

-- Sách 8: Thần Đồng Đất Việt
INSERT INTO "Products" (
    "ProductID", "ProductName", "PathImage", "ProductType", "Quantity", "Unit", "Price",
    "Description", "CreateDate", "UpdateDate", "Author", "Pages", "Rating", "Reads",
    "AiSummary", "IsComic", "Chapters"
) VALUES (
    'BK-TT02',
    'Thần Đồng Đất Việt: Trạng Tí Xuất Quân',
    'https://images.unsplash.com/photo-1534447677768-be436bb09401?w=600&auto=format&fit=crop&q=80',
    'Truyện Thiếu Nhi',
    75, 'Cuốn', 0,
    'Bộ truyện tranh dân gian thiếu nhi nổi tiếng tôn vinh trí tuệ Việt Nam. Theo chân bốn nhân vật Tí, Sửu, Dần, Mẹo với những màn đối đáp thông minh, phá giải những câu đố hóc búa của sứ thần ngoại bang.',
    CURRENT_DATE, CURRENT_DATE,
    'Lê Linh',
    120, 4.9, 21500,
    'Hành trình giải đố dân gian thông minh vượt bậc của Trạng Tí, khẳng định trí tuệ và niềm tự hào dân tộc Việt Nam.',
    FALSE,
    '[
      {
        "id": 1,
        "chapterNumber": 1,
        "title": "Chương 1: Sự tích cậu bé thông minh làng Phan Thị",
        "content": "Tại làng Phan Thị thanh bình, cậu bé Lê Tí khôi ngô tuấn tú, thông minh đĩnh ngộ từ nhỏ. Tuy nhà nghèo, mẹ phải thức khuya dệt vải nuôi con ăn học, Tí luôn là người học một biết mười, ham học hỏi và rất trượng nghĩa.\n\nMột hôm, nhóm bạn Sửu Ẹo, Dần Béo và Cả Mẹo nô đùa làm rơi quả bưởi xuống chiếc hố đất hẹp và sâu hoắm. Ai nấy đều bất lực thò tay không tới, định bỏ cuộc. Tí chỉ mỉm cười rồi bảo cả nhóm cùng chạy đi múc nước đổ tràn vào hố đất. Nước dâng lên mang theo quả bưởi nổi bồng bềnh lên mặt đất trong sự reo hò thán phục của cả làng.",
        "type": "text"
      },
      {
        "id": 2,
        "chapterNumber": 2,
        "title": "Chương 2: Mẹo cân voi không cần bàn cân khổng lồ",
        "content": "Sứ thần phương Bắc mang sang một con voi to lớn và ngạo mạn thách thức triều đình nước Nam phải cân được chính xác trọng lượng của voi mà không được xẻ thịt hay có chiếc cân nào chịu nổi. Cả triều đình từ quan văn đến quan võ đều bối rối lắc đầu.\n\nTrạng Tí ung dung xin dắt voi xuống một chiếc thuyền lớn trên sông, đánh dấu vạch nước chìm ngang mạn thuyền. Sau đó dắt voi lên bờ và sai quân lính khuân đá cuội xuống thuyền cho đến khi nước chạm đúng vạch đã đánh dấu. Cân số đá cuội ấy gom lại chính là trọng lượng chính xác của voi! Sứ thần ngoại bang chỉ biết nghiêng mình bái phục.",
        "type": "text"
      },
      {
        "id": 3,
        "chapterNumber": 3,
        "title": "Chương 3: Xâu chỉ xuyên ruột ốc vặn bằng kiến càng",
        "content": "Chưa chịu nhận thua, sứ thần tiếp tục rút ra một chiếc vỏ ốc vặn xoắn chín khúc quanh co và yêu cầu xâu một sợi chỉ mảnh xuyên suốt từ đuôi vỏ ốc ra miệng ốc. Nhiều vị học sĩ dùng kim luồn, dùng dây thép kéo đều thất bại vì ruột ốc quá ngoằn ngoèo.\n\nTrạng Tí ung dung bảo Sửu bắt một con kiến càng khỏe mạnh, buộc sợi chỉ nhẹ vào bụng kiến, thoa một chút mỡ thơm vào miệng ốc rồi thả kiến từ đuôi ốc bò vào. Kiến đánh hơi thấy mùi mỡ thơm liền bò men theo đường ruột xoắn kéo theo sợi chỉ ra ngoài miệng ốc trước con mắt kinh ngạc của sứ thần.",
        "type": "text"
      }
    ]'::jsonb
);

-- -------------------------------------------------------------
-- THỂ LOẠI 5: TRINH THÁM & BÍ ẨN (2 Cuốn: Sherlock Holmes, Án Mạng Tàu Tốc Hành)
-- -------------------------------------------------------------

-- Sách 9: Sherlock Holmes
INSERT INTO "Products" (
    "ProductID", "ProductName", "PathImage", "ProductType", "Quantity", "Unit", "Price",
    "Description", "CreateDate", "UpdateDate", "Author", "Pages", "Rating", "Reads",
    "AiSummary", "IsComic", "Chapters"
) VALUES (
    'BK-TM01',
    'Sherlock Holmes: Chiếc Nhẫn Tình Cờ',
    'https://images.unsplash.com/photo-1589829085413-56de8ae18c73?w=600&auto=format&fit=crop&q=80',
    'Trinh Thám & Bí Ẩn',
    55, 'Cuốn', 0,
    'Tuyệt tác mở đầu cho sự nghiệp thám tử lẫy lừng của Sherlock Holmes tại số 221B phố Baker. Phương pháp suy luận diễn dịch sắc bén cùng sự đồng hành của bác sĩ Watson giải mã vụ án mạng ly kỳ phủ đầy hận thù kéo dài qua hai lục địa.',
    CURRENT_DATE, CURRENT_DATE,
    'Arthur Conan Doyle',
    230, 4.9, 9600,
    'Nghệ thuật suy luận diễn dịch bậc thầy phá giải vụ án mạng bí ẩn tại căn nhà hoang Lauriston Gardens.',
    FALSE,
    '[
      {
        "id": 1,
        "chapterNumber": 1,
        "title": "Chương 1: Cuộc hội ngộ tại 221B phố Baker",
        "content": "Tôi - Bác sĩ John Watson, vừa giải ngũ sau vết thương tại chiến trường Afghanistan trở về London trong cảnh túng thiếu. Tình cờ qua một người bạn cũ, tôi được giới thiệu đến thuê chung căn hộ số 221B phố Baker với một người đàn ông kỳ lạ tên là Sherlock Holmes. Anh ta hiểu biết sâu rộng về hóa học, giải phẫu học, tro thuốc lá nhưng lại dửng dưng với văn học và thiên văn học. Chỉ bằng một cái liếc nhìn lúc gặp mặt, Holmes đã đọc vanh vách quá khứ quân ngũ của tôi từ dáng đi, màu da và vết thương ở cánh tay khiến tôi sững sờ.",
        "type": "text"
      },
      {
        "id": 2,
        "chapterNumber": 2,
        "title": "Chương 2: Hiện trường rùng rợn tại Lauriston Gardens",
        "content": "Một bức thư từ thanh tra Tobias Gregson của Scotland Yard khẩn thiết mời Holmes tới một căn nhà bỏ hoang tại đường Brixton. Trong căn phòng u ám không một bóng người, một người đàn ông ăn mặc lịch sự tên là Enoch Drebber nằm chết trên sàn nhà, mặt mày co quắp vì kinh hãi. Kỳ lạ là trên thi thể hoàn toàn không có một vết thương hay giọt máu nào, nhưng trên bức tường vôi loang lổ bên cạnh lại có chữ viết bằng máu tươi: ''RACHE'' (Tiếng Đức nghĩa là Sự Trả Thù).",
        "type": "text"
      },
      {
        "id": 3,
        "chapterNumber": 3,
        "title": "Chương 3: Chiếc nhẫn cưới và cái bẫy hoàn hảo của Holmes",
        "content": "Sau khi quan sát dấu chân ngựa ngoài sân và vết tro thuốc lá trong góc phòng, Holmes phát hiện một chiếc nhẫn cưới của phụ nữ rơi dưới gầm sàn. Thay vì chạy theo những phán đoán ngô nghê của cảnh sát, Holmes đăng một mẩu tin tìm chiếc nhẫn bị rơi trên báo để giăng bẫy hung thủ. Không lâu sau đó, bằng tài trí và sự phối hợp với nhóm trẻ đường phố Baker Street Irregulars, Holmes đã bắt gọn tên tài xế đánh xe ngựa Jefferson Hope - kẻ mang mối thù sâu sắc kéo dài hai mươi năm từ hoang mạc Utah.",
        "type": "text"
      }
    ]'::jsonb
);

-- Sách 10: Án Mạng Trên Chuyến Tàu Tốc Hành Phương Đông
INSERT INTO "Products" (
    "ProductID", "ProductName", "PathImage", "ProductType", "Quantity", "Unit", "Price",
    "Description", "CreateDate", "UpdateDate", "Author", "Pages", "Rating", "Reads",
    "AiSummary", "IsComic", "Chapters"
) VALUES (
    'BK-TM02',
    'Án Mạng Trên Chuyến Tàu Tốc Hành Phương Đông',
    'https://images.unsplash.com/photo-1544717305-2782549b5136?w=600&auto=format&fit=crop&q=80',
    'Trinh Thám & Bí Ẩn',
    60, 'Cuốn', 0,
    'Kiệt tác trinh thám nổi tiếng nhất của Nữ hoàng trinh thám Agatha Christie. Thám tử lừng danh Hercule Poirot phải phá án trong không gian khép kín của một đoàn tàu bị mắc kẹt giữa bão tuyết, nơi mọi hành khách đều có bằng chứng ngoại phạm hoàn hảo.',
    CURRENT_DATE, CURRENT_DATE,
    'Agatha Christie',
    290, 4.9, 11400,
    'Mười hai nhát dao oan nghiệt trong đêm tuyết và màn lật tẩy sự thật chấn động của thám tử người Bỉ Hercule Poirot.',
    FALSE,
    '[
      {
        "id": 1,
        "chapterNumber": 1,
        "title": "Chương 1: Chuyến tàu tuyết phủ và vị khách kỳ dị Ratchett",
        "content": "Đoàn tàu tốc hành Phương Đông rời ga Istanbul trong đêm đông giá lạnh. Trên toa xe hạng nhất Calais hội tụ đủ mọi tầng lớp từ khắp nơi trên thế giới: một công nương Nga cao quý, một bá tước Hungary lịch thiệp, một đại tá Anh trầm lặng và một thương gia người Mỹ giàu có tên Ratchett. Ratchett tiếp cận thám tử Hercule Poirot và đề nghị trả một món tiền khổng lồ để bảo vệ tính mạng vì lão liên tục nhận được những lá thư đe dọa nặc danh. Poirot từ chối vì ''không thích bộ mặt của ông ta''. Đêm hôm đó, bão tuyết ập xuống khiến đoàn tàu chết đứng giữa vùng núi hoang vắng Nam Tư.",
        "type": "text"
      },
      {
        "id": 2,
        "chapterNumber": 2,
        "title": "Chương 2: Mười hai nhát dao trong căn phòng khóa trái",
        "content": "Sáng hôm sau, Ratchett được phát hiện đã chết trên giường trong phòng riêng bị khóa trái cửa từ bên trong. Trên thi thể nạn nhân có tới mười hai nhát dao đâm, một số nhát rất sâu từ tay phải, nhưng cũng có những nhát nông quẹt từ tay trái. Hiện trường để lại nhiều chứng cứ mâu thuẫn kỳ quặc: một chiếc khăn tay thêu chữ H, một đoạn dây cọ tẩu thuốc và mảnh giấy bị đốt cháy dở ghi tên cô bé Daisy Armstrong - nạn nhân của một vụ bắt cóc tống tiền dã man từng gây chấn động nước Mỹ.",
        "type": "text"
      },
      {
        "id": 3,
        "chapterNumber": 3,
        "title": "Chương 3: Sự thật chấn động và phán quyết của công lý",
        "content": "Poirot lần lượt thẩm vấn từng hành khách trên toa tàu. Điều kỳ lạ là ai nấy đều có bằng chứng ngoại phạm sắt đá do người khác xác nhận. Bằng bộ óc thiên tài và các tế bào não xám, Poirot nhận ra đây không phải là tội ác của một cá nhân, mà là một bản án công lý tập thể: cả mười hai hành khách trên toa đều có mối quan hệ ruột thịt hoặc gắn bó với gia đình nạn nhân Armstrong, và mỗi người trong số họ đã tự tay đâm một nhát dao để trừng phạt kẻ thủ ác mà pháp luật từng để lọt lưới.",
        "type": "text"
      }
    ]'::jsonb
);

-- =============================================================
-- SEED DATA 3: LỊCH SỬ ĐỌC & YÊU THÍCH MẪU
-- =============================================================
INSERT INTO "Bookmarks" ("UserID", "ProductID") VALUES 
(2, 'BK-VH01'),
(2, 'BK-NN01'),
(2, 'BK-TT01');

INSERT INTO "ReadingHistory" ("UserID", "ProductID", "CurrentChapter", "ProgressPercent") VALUES
(2, 'BK-VH01', 2, 60),
(2, 'BK-TT01', 1, 35);
