const { Client } = require('pg');

async function seed() {
  const client = new Client({
    host: 'localhost',
    port: 5433,
    user: 'bookverse_admin',
    password: 'bookverse_pass',
    database: 'bookverse_db'
  });

  await client.connect();
  console.log('Connected to PostgreSQL.');

  const books = [
    {
      ProductID: 'BK-VH01',
      ProductName: 'Số Đỏ',
      PathImage: 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=600&auto=format&fit=crop&q=80',
      ProductType: 'Văn Học Việt Nam',
      Quantity: 50,
      Unit: 'Cuốn',
      Price: 0,
      Description: 'Tuyệt phẩm phóng tác châm biếm xã hội tư sản thành thị Việt Nam thời kỳ Âu hóa nửa mùa của thiên tài văn học Vũ Trọng Phụng. Tác phẩm bộc lộ sâu sắc thói đạo đức giả, lố lăng của giới thượng lưu qua hành trình đổi đời ngoạn mục của anh chàng Xuân Tóc Đỏ.',
      Author: 'Vũ Trọng Phụng',
      Pages: 280,
      Rating: '4.9',
      Reads: 12500,
      AiSummary: 'Bức tranh trào phúng đỉnh cao vạch trần xã hội thực dân phong kiến đồi bại, nơi sự xảo trá và lố bịch được tôn vinh lên ngôi vương.',
      Chapters: [
        {
          id: 1,
          chapterNumber: 1,
          type: 'text',
          title: 'Chương 1: Cuộc hội ngộ định mệnh ở sân quần vợt',
          content: `Xuân Tóc Đỏ vốn là đứa trẻ mồ côi đầu đường xó chợ, làm đủ thứ nghề hạ lưu từ nhặt banh quần vợt, bán thuốc dạo đến thổi loa quảng cáo. Trong một buổi chiều oi ả tại sân quần vợt của bà Phó Đoan - một quả phụ thủ tiết đầy tai tiếng, Xuân vì mải nhìn trộm một cô đầm thay váy nên bị ông thầy banh đuổi đánh, túm áo ném ra vệ đường.\n\nSố trời xui khiến, chính cảnh tượng ồn ào ấy lại lọt vào mắt xanh của bà Phó Đoan. Nhận thấy vẻ ngây ngô nhưng lanh lợi của gã trai trẻ, bà gọi Xuân lại, bảo người hầu đưa hắn lên xe hơi riêng rồi đưa thẳng về tiệm may Âu Hóa danh tiếng của gia đình cụ cố Hồng. Từ đây, bánh xe định mệnh bắt đầu quay, đưa Xuân bước chân vào giới thượng lưu Hà thành.`
        },
        {
          id: 2,
          chapterNumber: 2,
          type: 'text',
          title: 'Chương 2: Bước chân vào Tiệm may Âu Hóa thời thượng',
          content: `Tại tiệm may Âu Hóa, nhà thiết kế thời trang trứ danh TYPN - người chuyên sáng tạo ra những bộ trang phục canh tân táo bạo như 'Ngây thơ', 'Dậy thì', 'Chinh phục' - đang đau đầu vì thiếu một người truyền cảm hứng có phong thái tự nhiên. Khi Xuân Tóc Đỏ xuất hiện với bộ dạng nhếch nhác nhưng đầy vẻ bất cần, TYPN như bắt được vàng ròng.\n\nNhờ sự nâng đỡ ngầm của bà Phó Đoan và tài mồm mép học lỏm nơi hè phố, Xuân bỗng chốc được phong danh hiệu 'Sinh viên trường thuốc', chuyên gia tư vấn y khoa và thẩm mỹ cho giới quý tộc. Ai nấy đều trầm trồ thán phục những lời phát biểu nhăng cuội của Xuân và coi hắn như một bậc kỳ tài của phong trào chấn hưng văn hóa nước nhà.`
        },
        {
          id: 3,
          chapterNumber: 3,
          type: 'text',
          title: 'Chương 3: Hạnh phúc của một tang gia náo nhiệt',
          content: `Cụ tổ ngót một trăm tuổi nằm liệt giường bấy lâu nay bỗng hấp hối. Cả gia đình cụ cố Hồng nháo nhào nhưng không ai buồn rầu, trái lại ai nấy đều hân hoan vì tờ chúc thư sắp được thực thi, tiền bạc chia năm xẻ bảy. Đúng lúc cụ già đang thoi thóp, Xuân Tóc Đỏ dẫn một cảnh sát vào bắt quả tang chuyện tình vụng trộm của cô Hoàng Hôn. Nhìn thấy cảnh tượng đó, cụ tổ uất ức ngất đi rồi từ trần.\n\nCái chết ấy biến thành một ngày hội lớn của đám con cháu đại bất hiếu. Đám ma cụ tổ diễn ra tưng bừng như một cuộc diễu hành thời trang: kèn Ta, kèn Tây, kèn Tàu thi nhau thổi rộn rã, người đi viếng khoe áo tân thời, tán tỉnh nhau rôm rả. Xuân Tóc Đỏ - người gián tiếp gây ra cái chết của cụ tổ - lại được cả gia đình suy tôn như một vị ân nhân cứu tinh đại phúc.`
        }
      ]
    },
    {
      ProductID: 'BK-VH02',
      ProductName: 'Tắt Đèn',
      PathImage: 'https://images.unsplash.com/photo-1476275466078-4007374efbbe?w=600&auto=format&fit=crop&q=80',
      ProductType: 'Văn Học Việt Nam',
      Quantity: 40,
      Unit: 'Cuốn',
      Price: 0,
      Description: 'Tác phẩm hiện thực phê phán xuất sắc nhất của Ngô Tất Tố. Khắc họa sâu sắc số phận cùng cực của người nông dân Việt Nam trước Cách mạng tháng Tám dưới ách sưu cao thuế nặng tàn bạo của chế độ thực dân phong kiến.',
      Author: 'Ngô Tất Tố',
      Pages: 210,
      Rating: '4.8',
      Reads: 9800,
      AiSummary: 'Hình tượng Chị Dậu kiên cường, giàu đức hy sinh nhưng bị đẩy vào bước đường cùng trong đêm đen tăm tối của xã hội thực dân.',
      Chapters: [
        {
          id: 1,
          chapterNumber: 1,
          type: 'text',
          title: 'Chương 1: Tiếng trống thúc thuế dồn dập đầu đình',
          content: `Tiếng trống thúc thuế gióng lên liên hồi từ sáng sớm tới đình làng Đông Xá. Không khí ngột ngạt bao trùm cả xóm nghèo. Nhà anh Dậu thuộc diện bần hàn nhất làng, anh Dậu lại đang ốm liệt giường sau những trận đòn roi thừa sống thiếu chết của bọn tay sai.\n\nĐể có tiền nộp suất sưu cho chồng, chị Dậu phải chạy vạy khắp làng nhưng chẳng mượn được một đồng kẽm. Bọn cai lệ và người nhà lý trưởng lăm lăm tay thước, dây thừng xông thẳng vào nhà hò hét bắt trói, đe dọa quẳng anh Dậu ra sân đình chịu tội.`
        },
        {
          id: 2,
          chapterNumber: 2,
          type: 'text',
          title: 'Chương 2: Nỗi đau đứt ruột bán con và bán chó',
          content: `Không còn con đường nào khác, chị Dậu đành gạt nước mắt đem cái Tý - đứa con gái đầu lòng ngoan ngoãn và đàn chó mới đẻ sang bán cho lão Nghị Quế ở thôn Đoài. Lão Nghị Quế giàu có khét tiếng keo kiệt, dùng đủ ngón ép giá tàn nhẫn, chỉ trả cho chị vài đồng bạc còm cõi.\n\nNhìn cảnh con gái nhỏ khóc lóc van xin mẹ đừng bỏ rơi mình, lòng chị Dậu như có từng nhát dao cứa nát. Số tiền ít ỏi vừa đủ nộp sưu cho chồng thì quan nha lại bắt nộp thêm suất sưu của người em chồng đã chết từ năm ngoái. Nỗi tuyệt vọng bủa vây người đàn bà khốn khổ.`
        },
        {
          id: 3,
          chapterNumber: 3,
          type: 'text',
          title: 'Chương 3: Tức nước vỡ bờ và bóng tối mịt mờ',
          content: `Bọn cai lệ lại xông vào nhà định trói anh Dậu đang run rẩy vì sốt rét. Ban đầu chị Dậu van lạy tha thiết, nhưng khi tên cai lệ thô bạo tát vào mặt chị rồi xông tới chồng chị, sự phẫn uất đã bùng lên tột cùng. Chị Dậu đứng phắt dậy túm cổ áo tên cai lệ, vật ngã cả hai tên tay sai xuống đất trong sự kinh hoàng của cả làng.\n\nSau biến cố ấy, chị phải trốn lên tỉnh làm vú nuôi cho một gia đình quan tri phủ già đồi bại. Bị lão quan già cưỡng bức trong đêm, chị vùng chạy ra ngoài màn đêm đen đặc như mực, như chính tương lai mịt mờ của đời chị.`
        }
      ]
    },
    {
      ProductID: 'BK-NN01',
      ProductName: 'Hoàng Tử Bé (Le Petit Prince)',
      PathImage: 'https://images.unsplash.com/photo-1532012164546-f432f2e3777f?w=600&auto=format&fit=crop&q=80',
      ProductType: 'Tiểu Thuyết Nước Ngoài',
      Quantity: 65,
      Unit: 'Cuốn',
      Price: 0,
      Description: 'Một kiệt tác văn học thiếu nhi kinh điển toàn cầu chan chứa chất thơ và triết lý nhân sinh của Antoine de Saint-Exupéry. Câu chuyện nhắc nhở người lớn về những giá trị thuần khiết nhất của tình yêu, tình bạn và sự gắn kết tâm hồn.',
      Author: 'Antoine de Saint-Exupéry',
      Pages: 160,
      Rating: '5.0',
      Reads: 18900,
      AiSummary: 'Người ta chỉ có thể nhìn thấy rõ ràng bằng trái tim; điều cốt lõi thì vô hình trong mắt trần.',
      Chapters: [
        {
          id: 1,
          chapterNumber: 1,
          type: 'text',
          title: 'Chương 1: Cuộc gặp gỡ kỳ lạ giữa sa mạc Sahara hoang vu',
          content: `Sáu năm trước, chiếc máy bay của tôi gặp sự cố động cơ nghiêm trọng và buộc phải hạ cánh khẩn cấp xuống giữa sa mạc Sahara mênh mông, cách xa mọi chốn có người ở tới hàng nghìn dặm. Tôi chỉ còn đủ lượng nước uống cầm cự trong tám ngày.\n\nSáng sớm ngày đầu tiên, khi vừa bừng tỉnh sau giấc ngủ vùi trên cát, tôi bỗng nghe thấy một giọng nói nhỏ bé, thanh tao cất lên: 'Làm ơn... hãy vẽ cho tôi một con cừu!'. Tôi giật mình chớp mắt nhìn quanh, trước mắt tôi là một cậu bé với mái tóc vàng óng ả, ánh mắt trong veo kỳ lạ, không hề có vẻ gì là một đứa trẻ đi lạc hay đang kiệt sức vì đói khát.`
        },
        {
          id: 2,
          chapterNumber: 2,
          type: 'text',
          title: 'Chương 2: Bông hoa hồng kiêu kỳ trên Tiểu tinh cầu B-612',
          content: `Cậu bé đến từ một tiểu hành tinh xa xôi chỉ to bằng một ngôi nhà, mang mã số B-612. Ở đó có ba ngọn núi lửa cao đến đầu gối và những mầm cây bao-báp tai hại luôn chực chờ đâm rễ làm nứt toác tinh cầu nếu không được nhổ bỏ mỗi ngày.\n\nNhưng điều đặc biệt nhất trên hành tinh ấy chính là một bông hoa hồng kiêu sa, đỏ thắm hé nở từ một buổi bình minh. Bông hoa xinh đẹp nhưng rất đỗi đỏng đảnh, luôn đòi hỏi cậu phải che chắn gió sương và chụp lồng kính bảo vệ. Vì quá ngây thơ, Hoàng tử bé đã hiểu lầm những lời hờn dỗi của nàng hoa và quyết định rời bỏ hành tinh để chu du khắp vũ trụ.`
        },
        {
          id: 3,
          chapterNumber: 3,
          type: 'text',
          title: 'Chương 3: Bí mật thuần hóa của chú Cáo thông thái',
          content: `Khi đặt chân tới Trái Đất, nhìn thấy cả một vườn gồm năm nghìn bông hoa hồng giống hệt bông hoa ở nhà, Hoàng tử bé đã bật khóc nức nở vì ngỡ rằng bông hoa của mình chẳng có gì là duy nhất trên đời. Đúng lúc ấy, một chú Cáo hoang dã xuất hiện.\n\nCáo đã dạy cho cậu bài học quý giá nhất về sự gắn kết: 'Đối với tớ, cậu chỉ là một cậu bé như trăm nghìn cậu bé khác. Nhưng nếu cậu thuần hóa tớ, chúng ta sẽ cần đến nhau. Đối với tớ, cậu sẽ là duy nhất trên đời, và đối với cậu, tớ cũng sẽ là duy nhất trên đời'. Và Cáo chia sẻ bí mật tối thượng: 'Chính thời gian mà cậu đã bỏ ra cho bông hồng của mình mới làm cho nàng trở nên quan trọng đến thế'.`
        }
      ]
    },
    {
      ProductID: 'BK-NN02',
      ProductName: 'Không Gia Đình (Sans Famille)',
      PathImage: 'https://images.unsplash.com/photo-1512820790803-83ca734da794?w=600&auto=format&fit=crop&q=80',
      ProductType: 'Tiểu Thuyết Nước Ngoài',
      Quantity: 45,
      Unit: 'Cuốn',
      Price: 0,
      Description: 'Tác phẩm văn học hiện thực đầy tính nhân văn của Hector Malot kể về số phận phiêu lưu sóng gió của cậu bé Rémi mồ côi. Qua bao khổ ải đói rét, Rémi vẫn giữ vẹn nguyên lòng nhân hậu, sự dũng cảm và tinh thần tự lập kiên cường.',
      Author: 'Hector Malot',
      Pages: 480,
      Rating: '4.8',
      Reads: 11200,
      AiSummary: 'Hành trình tôi luyện nhân cách và lòng trắc ẩn của cậu bé mồ côi qua bao thăng trầm nghiệt ngã của cuộc đời phiêu bạt.',
      Chapters: [
        {
          id: 1,
          chapterNumber: 1,
          type: 'text',
          title: 'Chương 1: Tuổi thơ bình yên bên má Barberin và biến cố bất ngờ',
          content: `Rémi lớn lên trong vòng tay yêu thương ấm áp của má Barberin tại một ngôi làng nhỏ vùng Chavanon, Pháp. Cậu ngỡ mình là con đẻ của má cho đến năm lên tám tuổi, khi bác Barberin - người chồng đi làm thợ hồ trên Paris bị tai nạn tàn phế - trở về nhà với tính khí cay độc.\n\nBiết gia đình kiệt quệ tài chính và Rémi chỉ là đứa trẻ nhặt được ở góc phố Paris, bác Barberin quyết định bán Rémi cho cụ Vitalis - người hát rong lang thang cùng đoàn xiếc thú gồm ba chú chó thông minh Capi, Zerbino, Dolce và chú khỉ Joli-Cœur láu lỉnh.`
        },
        {
          id: 2,
          chapterNumber: 2,
          type: 'text',
          title: 'Chương 2: Những ngày tháng phiêu bạt cùng gánh xiếc cụ Vitalis',
          content: `Dù phải đi bộ rạc cẳng dưới mưa nắng, Rémi lại tìm thấy ở cụ Vitalis sự nghiêm khắc nhưng chan chứa tình phụ tử. Cụ dạy cậu học chữ, học xướng âm thổi kèn và dạy cậu nguyên tắc sống làm người lương thiện: không bao giờ được dối trá, lười biếng hay trộm cắp.\n\nĐoàn xiếc rong mang lại niềm vui cho dân nghèo khắp các làng mạc. Nhưng một mùa đông băng giá khủng khiếp tại ngoại ô Paris, bão tuyết ập đến chôn vùi hai chú chó và chú khỉ tội nghiệp. Cụ Vitalis đã lấy thân mình che chở cho Rémi suốt đêm lạnh giá rồi trút hơi thở cuối cùng trước khi người ta kịp tìm thấy hai ông cháu.`
        },
        {
          id: 3,
          chapterNumber: 3,
          type: 'text',
          title: 'Chương 3: Bão táp hầm mỏ và ánh sáng tìm về nguồn cội',
          content: `Mất cụ Vitalis, Rémi tiếp tục hành trình bươn chải cùng chú chó Capi và người bạn thân Mattia mồ côi. Cậu từng làm việc kiệt sức dưới hầm than đá sâu hun hút và trải qua trận lụt kinh hoàng bị chôn sống dưới lòng đất mười bốn ngày đêm ròng rã cùng các bác thợ mỏ can trường.\n\nNhờ sự kiên trì, lòng trung thực và sự thông minh mẫn tiệp, Rémi cuối cùng đã lần ra tung tích thực sự của gia đình mình trên chiếc du thuyền Thiên Nga: mẹ đẻ cậu chính là phu nhân Milligan giàu lòng bác ái. Rémi tìm lại được mái ấm gia đình hạnh phúc sau bao năm dài lưu lạc.`
        }
      ]
    },
    {
      ProductID: 'BK-KN01',
      ProductName: 'Đắc Nhân Tâm (How to Win Friends)',
      PathImage: 'https://images.unsplash.com/photo-1499750310107-5fef28a66643?w=600&auto=format&fit=crop&q=80',
      ProductType: 'Kỹ Năng & Tư Duy',
      Quantity: 80,
      Unit: 'Cuốn',
      Price: 0,
      Description: 'Cuốn sách kỹ năng giao tiếp và nghệ thuật ứng xử nổi tiếng và bán chạy nhất mọi thời đại của Dale Carnegie. Cung cấp những chỉ dẫn sâu sắc, thiết thực về cách thấu hiểu lòng người, tạo dựng thiện cảm và dẫn dắt người khác bằng sự chân thành.',
      Author: 'Dale Carnegie',
      Pages: 320,
      Rating: '4.9',
      Reads: 25400,
      AiSummary: 'Nghệ thuật thu phục lòng người đỉnh cao xuất phát từ lòng chân thành, biết lắng nghe và tôn trọng người đối diện.',
      Chapters: [
        {
          id: 1,
          chapterNumber: 1,
          type: 'text',
          title: 'Chương 1: Muốn lấy mật thì đừng phá tổ ong',
          content: `Nguyên tắc đầu tiên và tối quan trọng trong thuật đối nhân xử thế là: Không chỉ trích, oán trách hay than phiền. Chỉ trích giống như chim bồ câu đưa thư, nó luôn luôn quay trở về nơi xuất phát.\n\nKhi bạn chỉ trích một ai đó, họ sẽ lập tức dựng lên bức tường phòng thủ và tìm mọi lý lẽ để tự biện minh, thậm chí căm ghét bạn. Hãy nhớ rằng những người chúng ta tiếp xúc mỗi ngày không phải là những sinh vật hoàn toàn lý trí, mà là những sinh vật đầy cảm xúc, định kiến và lòng kiêu hãnh. Muốn người khác thay đổi, hãy bắt đầu bằng sự thấu hiểu và lòng bao dung.`
        },
        {
          id: 2,
          chapterNumber: 2,
          type: 'text',
          title: 'Chương 2: Bí quyết lớn nhất để tạo thiện cảm tức thì',
          content: `Bí quyết lớn nhất để giao tiếp thành công chính là: Thành thật khen ngợi và biết ơn người khác. Nhu cầu sâu xa nhất trong bản tính con người là khao khát được công nhận và cảm thấy mình quan trọng.\n\nGiữa lời nịnh hót giả tạo và lời khen chân thành có một khoảng cách bằng cả trời vực: một bên xuất phát từ đầu lưỡi, ích kỷ và giả dối; còn một bên xuất phát từ đáy lòng, vô tư và mang lại nguồn cảm hứng lớn lao. Hãy nhìn nhận những điểm tốt của người khác và đừng tiếc lời khen ngợi đúng lúc.`
        },
        {
          id: 3,
          chapterNumber: 3,
          type: 'text',
          title: 'Chương 3: Khơi gợi ở người khác một mong muốn tha thiết',
          content: `Con đường ngắn nhất dẫn đến trái tim một người là nói về điều họ mong muốn và chỉ cho họ cách đạt được điều đó. Khi đi câu cá, bạn không móc dâu tây và kem vào lưỡi câu dù bạn thích ăn chúng, mà bạn móc một con giun vì loài cá thích giun.\n\nTrong quan hệ giữa người với người cũng vậy, để thuyết phục ai làm điều gì, đừng huyên thuyên về lợi ích của bản thân, mà hãy nhìn nhận sự việc dưới góc độ của người nghe và giúp họ nhận ra lợi ích của chính họ.`
        }
      ]
    },
    {
      ProductID: 'BK-KN02',
      ProductName: 'Lược Sử Thời Gian (A Brief History of Time)',
      PathImage: 'https://images.unsplash.com/photo-1451187580459-43490279c0fa?w=600&auto=format&fit=crop&q=80',
      ProductType: 'Khoa Học',
      Quantity: 35,
      Unit: 'Cuốn',
      Price: 0,
      Description: 'Tác phẩm phổ biến khoa học vĩ đại nhất của nhà vật lý lý thuyết lỗi lạc Stephen Hawking. Giải mã những câu hỏi lớn nhất của nhân loại về nguồn gốc vụ nổ Big Bang, hố đen vũ trụ, bản chất của không - thời gian và số phận tối hậu của toàn vũ trụ.',
      Author: 'Stephen Hawking',
      Pages: 256,
      Rating: '4.9',
      Reads: 14200,
      AiSummary: 'Bản trường ca kỳ vĩ giải mã bản chất của không gian, thời gian và sự khởi đầu của vũ trụ bằng ngôn ngữ đại chúng dễ hiểu.',
      Chapters: [
        {
          id: 1,
          chapterNumber: 1,
          type: 'text',
          title: 'Chương 1: Bức tranh toàn cảnh về vũ trụ học qua các thời kỳ',
          content: `Từ thuở xa xưa, con người luôn khao khát tìm hiểu vị trí của mình trong vũ trụ bao la. Aristotle từng tin rằng Trái Đất là trung tâm tĩnh lặng và các thiên thể quay quanh nó theo những quỹ đạo tròn hoàn hảo.\n\nTrải qua hàng thế kỷ, những quan sát thiên văn chuẩn xác của Copernicus, Galileo và định luật vạn vật hấp dẫn của Newton đã đập tan ảo tưởng ấy, chứng minh Trái Đất chỉ là một hành tinh khiêm tốn quay quanh Mặt Trời. Vũ trụ không hề tĩnh tại hay bất biến như người ta từng nghĩ, mà đang không ngừng mở rộng với tốc độ chóng mặt.`
        },
        {
          id: 2,
          chapterNumber: 2,
          type: 'text',
          title: 'Chương 2: Không gian, thời gian và thuyết tương đối của Einstein',
          content: `Albert Einstein đã làm thay đổi vĩnh viễn tư duy của nhân loại khi chứng minh rằng không gian và thời gian không phải là những thực thể tuyệt đối tách biệt. Chúng hòa quyện vào nhau tạo thành một tấm màn liên tục gọi là không - thời gian bốn chiều.\n\nKhối lượng vật chất lớn như các ngôi sao hay hành tinh sẽ làm uốn cong tấm màn không - thời gian xung quanh chúng, và chính độ cong này tạo ra lực hấp dẫn mà chúng ta cảm nhận được mỗi ngày. Thời gian trôi chậm hơn ở gần những vật thể có trường hấp dẫn cực mạnh và di chuyển với tốc độ tiệm cận ánh sáng.`
        },
        {
          id: 3,
          chapterNumber: 3,
          type: 'text',
          title: 'Chương 3: Bí ẩn hố đen và điểm kỳ dị khởi nguyên Big Bang',
          content: `Hố đen là những vùng không - thời gian nơi lực hấp dẫn mạnh đến mức không một vật chất hay tín hiệu ánh sáng nào có thể thoát ra khỏi chân trời sự kiện của nó. Chúng được sinh ra khi một ngôi sao khổng lồ cạn kiệt nhiên liệu hạt nhân và sụp đổ dưới chính sức nặng của mình.\n\nTại trung tâm hố đen tồn tại một điểm kỳ dị, nơi mật độ vật chất trở nên vô hạn và mọi định luật vật lý thông thường đều sụp đổ. Vũ trụ của chúng ta cũng được cho là bắt đầu từ một điểm kỳ dị như thế cách đây 13,8 tỷ năm trong vụ nổ nguyên thủy Big Bang vĩ đại.`
        }
      ]
    },
    {
      ProductID: 'BK-TT01',
      ProductName: 'Dế Mèn Phiêu Lưu Ký',
      PathImage: 'https://images.unsplash.com/photo-1579783902614-a3fb3927b675?w=600&auto=format&fit=crop&q=80',
      ProductType: 'Truyện Thiếu Nhi',
      Quantity: 70,
      Unit: 'Bộ',
      Price: 0,
      Description: 'Tác phẩm văn học thiếu nhi kinh điển nhất Việt Nam của nhà văn Tô Hoài được thể hiện sinh động. Chuyến phiêu lưu kỳ thú của Dế Mèn qua thế giới đồng cỏ truyền tải bài học quý báu về sự khiêm nhường, tình bằng hữu và khát vọng hòa bình cho muôn loài.',
      Author: 'Tô Hoài',
      Pages: 180,
      Rating: '4.9',
      Reads: 19800,
      AiSummary: 'Bài học đắt giá về sự ngạo mạn và hành trình trưởng thành, kết nghĩa anh em bốn bể của chàng Dế Mèn dũng cảm.',
      Chapters: [
        {
          id: 1,
          chapterNumber: 1,
          type: 'text',
          title: 'Chương 1: Bài học đường đời đầu tiên đầy ân hận',
          content: `Tôi là Dế Mèn, lớn lên sống tự lập từ nhỏ. Nhờ ăn uống điều độ và làm việc có chừng mực, tôi chóng lớn và trở thành một chàng dế thanh niên cường tráng với đôi càng mẫm bóng, vuốt cứng và đôi cánh dài chấm đuôi.\n\nVì cậy mình khỏe mạnh, tôi sinh thói kiêu căng, ngạo mạn, coi thường hàng xóm láng giềng. Cạnh nhà tôi có anh Dế Choắt gầy gò ốm yếu, tôi khinh thường chẳng thèm giúp đỡ. Một hôm, ngứa nghề trêu chọc chị Cốc, tôi đã gián tiếp gây ra cái chết oan ức cho Choắt. Trước khi nhắm mắt, Choắt đã dạy tôi bài học xương máu: 'Ở đời mà có thói hung hăng bậy bạ, có óc mà không biết nghĩ, sớm muộn rồi cũng mang vạ vào mình đấy'.`
        },
        {
          id: 2,
          chapterNumber: 2,
          type: 'text',
          title: 'Chương 2: Thoát khỏi tay hai đứa trẻ và kết nghĩa cùng Dế Trũi',
          content: `Sau cái chết của Choắt, tôi ân hận khôn nguôi và quyết tâm chu du thiên hạ để mở rộng tầm mắt. Chẳng may trên đường, tôi bị hai đứa trẻ con bắt nhốt vào lồng làm trò tiêu khiển, xúi đánh nhau với các chú dế khác. Tìm được cơ hội, tôi trốn thoát về với đồng cỏ tự do.\n\nTrên đường đến đầm lầy, tôi gặp Dế Trũi - một chàng dế đất chân chất, dũng cảm và trượng nghĩa đang bị bọn Bọ Muỗm bắt nạt. Tôi liền vung càng xông vào giải vây, đánh tan tác lũ du côn đồng cỏ. Cảm phục tấm lòng trượng nghĩa của nhau, tôi và Trũi cùng cắt cỏ ăn thề kết nghĩa anh em kim lan, thề cùng chung hoạn nạn, cùng đi khắp bốn biển chân trời để truyền bá thông điệp: muôn loài cùng chung sống hòa bình, không ai ức hiếp ai.`
        },
        {
          id: 3,
          chapterNumber: 3,
          type: 'text',
          title: 'Chương 3: Đại hội muôn loài và giấc mơ thế giới đại đồng',
          content: `Chúng tôi chu du qua bao làng mạc, vượt qua con sông lớn trên chiếc bè kết bằng lá bèo dại dập dềnh sóng nước. Đến xóm Chuồn Chuồn, chúng tôi gặp gỡ vô số loài côn trùng hiền lành và tổ chức một đại hội kết đoàn hùng tráng.\n\nLời kêu gọi hòa bình của hai anh em tôi đã lay động muôn loài: từ họ nhà Cào Cào, Châu Chấu đến Bọ Ngựa kiêu kỳ đều đồng lòng hưởng ứng, xóa bỏ hiềm khích xưa cũ. Rời khỏi đại hội, tôi và Trũi lại tiếp tục lên đường với trái tim ngập tràn niềm tin yêu cuộc sống tự do và tình bác ái bao la giữa đất trời đồng nội.`
        }
      ]
    },
    {
      ProductID: 'BK-TT02',
      ProductName: 'Thần Đồng Đất Việt: Trạng Tí Xuất Quân',
      PathImage: 'https://images.unsplash.com/photo-1534447677768-be436bb09401?w=600&auto=format&fit=crop&q=80',
      ProductType: 'Truyện Thiếu Nhi',
      Quantity: 60,
      Unit: 'Tập',
      Price: 0,
      Description: 'Bộ truyện tranh dã sử hài hước, nhân văn gắn liền với ký ức tuổi thơ nhiều thế hệ Việt Nam. Theo chân bốn nhân vật Tí - Sửu - Dần - Mẹo phá án trừ gian, đọ tài trí mưu lược thông minh với sứ thần phương Bắc để bảo vệ bờ cõi và niềm tự hào dân tộc.',
      Author: 'Lê Linh',
      Pages: 120,
      Rating: '4.9',
      Reads: 17500,
      AiSummary: 'Trí tuệ dân gian sắc bén và tinh thần yêu nước quật cường của cậu bé Trạng Tí cùng nhóm bạn làng Phan Thị.',
      Chapters: [
        {
          id: 1,
          chapterNumber: 1,
          type: 'text',
          title: 'Hồi 1: Cậu bé Tí mồ côi và tài trí kinh ngạc nơi đồng ruộng',
          content: `Tại làng Phan Thị thanh bình, Tí sinh ra trong gia đình nghèo khó, mẹ là bà Hai Hậu hiền lành tần tảo. Tí thông minh đĩnh ngộ từ nhỏ, ham học hỏi và luôn nghĩ ra những mưu mẹo thông minh giúp đỡ bạn bè.\n\nMột hôm đàn trâu của làng bị bầy trộm lùa vào rừng sâu, nhờ quan sát dấu chân trên bùn và hướng bay của đàn chim én, Tí cùng ba người bạn chí cốt là Sửu Ếch, Dần Béo và Cả Mẹo đã lừa bọn cướp mắc bẫy rơm bùn lầy, giúp quan tri huyện thu hồi toàn bộ gia súc cho bà con xóm làng.`
        },
        {
          id: 2,
          chapterNumber: 2,
          type: 'text',
          title: 'Hồi 2: Vào kinh ứng thí và đoạt ngôi Trạng Nguyên danh giá',
          content: `Khoa thi Đình năm ấy quy tụ hàng nghìn sĩ tử tài ba khắp bốn phương. Vua ban đề thi hóc búa yêu cầu giải thích đạo trị quốc an dân bằng hình tượng cụ thể.\n\nTrong khi các sĩ tử khác cặm cụi viết hàng vạn chữ kinh thư sáo rỗng, Tí chỉ vẽ một bức tranh chiếc cày và giọt mồ hôi người nông dân rơi trên luống mạ non, kèm theo bài biểu giải thích: gốc rễ của sự thái bình muôn năm nằm ở việc no ấm của thứ dân. Cả triều đình chấn động, đích thân nhà vua xuống ngai vàng trao áo mũ Trạng Nguyên cho cậu bé mười tuổi.`
        },
        {
          id: 3,
          chapterNumber: 3,
          type: 'text',
          title: 'Hồi 3: Đấu trí với sứ thần phương Bắc giữ vững thể diện quốc gia',
          content: `Sứ thần phương Bắc kiêu căng ngạo mạn đem sang một con lạc đà bằng sáp và một sợi chỉ tơ mỏng manh, thách thức triều đình xâu qua ruột một vỏ ốc xoắn ốc chín khúc hiểm trở.\n\nCác bậc đại thần trong triều đều bó tay lắc đầu ngán ngẩm. Trạng Tí bước ra sân điện, mỉm cười xin một con kiến càng nhỏ và một hạt đường cát. Cậu buộc sợi chỉ vào bụng chú kiến rồi bôi đường ở đầu kia vỏ ốc. Kiến đánh mùi đường bò thoăn thoắt qua từng ngóc ngách, kéo sợi chỉ xuyên qua trước sự bàng hoàng và kính phục sát đất của viên chánh sứ phương Bắc.`
        }
      ]
    },
    {
      ProductID: 'BK-TM01',
      ProductName: 'Sherlock Holmes: Chiếc Nhẫn Tình Cờ',
      PathImage: 'https://images.unsplash.com/photo-1589829085413-56de8ae18c73?w=600&auto=format&fit=crop&q=80',
      ProductType: 'Trinh Thám & Bí Ẩn',
      Quantity: 40,
      Unit: 'Cuốn',
      Price: 0,
      Description: 'Cuộc gặp gỡ định mệnh khởi đầu cho tình bạn huyền thoại giữa thám tử Sherlock Holmes và bác sĩ John Watson tại số 221B phố Baker. Vụ án bí ẩn mở màn cho phương pháp suy luận quy nạp phá án độc nhất vô nhị của nền văn học trinh thám thế giới.',
      Author: 'Arthur Conan Doyle',
      Pages: 240,
      Rating: '4.9',
      Reads: 16800,
      AiSummary: 'Vụ án bí ẩn với dòng chữ viết bằng máu Rache và phương pháp suy luận sắc bén kinh điển của Sherlock Holmes.',
      Chapters: [
        {
          id: 1,
          chapterNumber: 1,
          type: 'text',
          title: 'Chương 1: Bác sĩ Watson và người bạn cùng phòng kỳ lạ',
          content: `Sau khi giải ngũ trở về London từ chiến trường Afghanistan đầy khói lửa, tôi sống cô đơn và chật vật tìm một nơi trọ hợp túi tiền. Một người bạn tình cờ giới thiệu tôi với Sherlock Holmes - người đang tìm bạn chia sẻ tiền thuê căn hộ tại số 221B phố Baker.\n\nNgay trong lần gặp đầu tiên tại phòng thí nghiệm hóa học của bệnh viện, Holmes đã liếc nhìn tôi và buông một câu khiến tôi kinh ngạc: 'Anh vừa từ Afghanistan trở về phải không?'. Phương pháp quan sát tỉ mỉ từng chi tiết nhỏ nhặt của anh khiến tôi vô cùng tò mò và thán phục.`
        },
        {
          id: 2,
          chapterNumber: 2,
          type: 'text',
          title: 'Chương 2: Ngôi nhà hoang Lauriston và dòng chữ máu trên tường',
          content: `Một bức thư khẩn từ thanh tra Lestrade của Scotland Yard đã kéo chúng tôi đến số 3 vườn Lauriston - một ngôi nhà hoang u ám ngoại ô London. Nạn nhân là Enoch Drebber, một thương gia người Mỹ giàu có, nằm gục chết trên sàn gỗ bám bụi mà trên cơ thể không hề có một vết thương hay dấu hiệu đầu độc rõ rệt.\n\nTrên bức tường gạch phía sau xác chết, hung thủ đã dùng máu tươi viết nguệch ngoạc từ tiếng Đức: 'RACHE' (Sự trả thù). Trong khi các thanh tra cảnh sát loay hoay với những giả thuyết mơ hồ, Holmes đã dùng kính lúp đo từng vết bánh xe ngựa ngoài cổng và xác định chính xác chiều cao, bước chân và thói quen hút xì gà của kẻ sát nhân.`
        },
        {
          id: 3,
          chapterNumber: 3,
          type: 'text',
          title: 'Chương 3: Cạm bẫy phố Baker và lời thú tội bi tráng',
          content: `Bằng một mẩu tin giả đăng trên báo về việc nhặt được chiếc nhẫn cưới vàng tại hiện trường, Holmes đã dụ được kẻ tình nghi lộ diện. Đúng như suy đoán thiên tài của anh, người đánh xe ngựa Jefferson Hope đã bị bắt giữ ngay tại phòng khách 221B phố Baker.\n\nVụ án không phải vì tiền bạc hay chính trị tầm thường, mà là hồi kết của một bi kịch tình yêu kéo dài ba mươi năm qua những sa mạc hoang dã của miền Tây nước Mỹ, nơi kẻ sát nhân đã dành cả đời tàn tạ vì bệnh phình động mạch để trừng phạt hai kẻ thủ ác đã bức tử người vợ chưa cưới của mình.`
        }
      ]
    },
    {
      ProductID: 'BK-TM02',
      ProductName: 'Án Mạng Trên Chuyến Tàu Tốc Hành Phương Đông',
      PathImage: 'https://images.unsplash.com/photo-1541963463532-d68292c34b19?w=600&auto=format&fit=crop&q=80',
      ProductType: 'Trinh Thám & Bí Ẩn',
      Quantity: 55,
      Unit: 'Cuốn',
      Price: 0,
      Description: 'Một trong những kiệt tác xuất sắc nhất của Nữ hoàng trinh thám Agatha Christie. Thám tử lừng danh Hercule Poirot phải đối đầu với một vụ án mạng không tưởng trên chuyến tàu hỏa sang trọng bậc nhất bị cô lập hoàn toàn giữa bão tuyết vùng Balkan.',
      Author: 'Agatha Christie',
      Pages: 310,
      Rating: '4.8',
      Reads: 13900,
      AiSummary: 'Mười hai nhát dao báo thù và thử thách cân não lớn nhất sự nghiệp của vị thám tử râu kẽm Hercule Poirot.',
      Chapters: [
        {
          id: 1,
          chapterNumber: 1,
          type: 'text',
          title: 'Chương 1: Chuyến tàu định mệnh bị bão tuyết cô lập',
          content: `Chuyến tàu tốc hành Phương Đông (Orient Express) khởi hành từ Istanbul hướng về Tây Âu trong một đêm mùa đông rét buốt. Toa tàu hạng nhất kín chỗ một cách bất thường với đủ mọi tầng lớp xã hội: từ một nữ bá tước Nga kiêu sa, một đại tá quân đội Anh, một nhà truyền giáo Thụy Điển đến một thương gia giàu có người Mỹ tên Ratchett.\n\nRatchett tìm gặp thám tử Hercule Poirot và đề nghị trả thù lao hậu hĩnh để bảo vệ tính mạng mình vì liên tục nhận được những lá thư đe dọa nặc danh. Poirot từ chối vì không có thiện cảm với khuôn mặt ác hiểm của hắn. Nửa đêm hôm đó, đoàn tàu bị mắc kẹt hoàn toàn giữa một đống tuyết khổng lồ chắn ngang đường ray ở vùng núi non hoang vu Nam Tư.`
        },
        {
          id: 2,
          chapterNumber: 2,
          type: 'text',
          title: 'Chương 2: Mười hai vết dao bí ẩn trong căn phòng khóa trái',
          content: `Sáng hôm sau, cửa phòng của Ratchett không thể mở được. Khi người ta phá cửa vào, thương gia người Mỹ đã chết trên giường ngủ với mười hai nhát dao chí mạng. Cửa sổ mở he hé ra ngoài bão tuyết nhưng trên lớp tuyết dày không hề có một dấu chân nào thoát ra.\n\nCàng kỳ lạ hơn, các nhát dao có lực đâm hoàn toàn khác nhau: có nhát do người thuận tay phải, có nhát do người thuận tay trái gây ra. Đốt cháy một mẩu giấy than tìm thấy trong lò sưởi, Poirot phục hồi được dòng chữ định mệnh: '...hãy nhớ đến bé Daisy Armstrong...'. Nạn nhân thực chất là Cassetti - tên trùm bắt cóc tống tiền dã man từng gây chấn động dư luận nước Mỹ năm xưa.`
        },
        {
          id: 3,
          chapterNumber: 3,
          type: 'text',
          title: 'Chương 3: Sự phán xét công lý của mười hai vị bồi thẩm',
          content: `Sau khi thẩm vấn toàn bộ hành khách trên toa xe, Poirot phát hiện ra một sự thật kinh ngạc: mọi bằng chứng ngoại phạm đều được xây dựng quá hoàn hảo và gắn kết chặt chẽ với nhau. Tất cả mười hai người trên toa tàu, từ người hầu gái đến vị bá tước, đều là những người thân, bạn bè hoặc gia nhân từng chịu nỗi đau đớn tột cùng từ vụ án đứa bé Daisy Armstrong.\n\nKhông phải một hung thủ duy nhất, mà chính mười hai hành khách đã cùng nhau lập nên một tòa án ngầm trên chuyến tàu đêm, mỗi người đâm một nhát dao để thực thi công lý mà luật pháp trần gian đã bỏ sót. Đứng trước sự thật đau lòng ấy, Poirot đã quyết định báo cáo với chính quyền địa phương giả thuyết thứ hai: kẻ ám sát là một kẻ lạ mặt đã lẻn lên tàu rồi biến mất vào bão tuyết.`
        }
      ]
    }
  ];

  for (const book of books) {
    await client.query(`
      INSERT INTO "Products" (
        "ProductID", "ProductName", "PathImage", "ProductType", "Quantity", "Unit", 
        "Price", "Description", "Author", "Pages", "Rating", "Reads", "AiSummary", "Chapters"
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)
      ON CONFLICT ("ProductID") DO UPDATE SET
        "ProductName" = EXCLUDED."ProductName",
        "PathImage" = EXCLUDED."PathImage",
        "ProductType" = EXCLUDED."ProductType",
        "Quantity" = EXCLUDED."Quantity",
        "Unit" = EXCLUDED."Unit",
        "Price" = EXCLUDED."Price",
        "Description" = EXCLUDED."Description",
        "Author" = EXCLUDED."Author",
        "Pages" = EXCLUDED."Pages",
        "Rating" = EXCLUDED."Rating",
        "Reads" = EXCLUDED."Reads",
        "AiSummary" = EXCLUDED."AiSummary",
        "Chapters" = EXCLUDED."Chapters",
        "UpdateDate" = CURRENT_TIMESTAMP
    `, [
      book.ProductID, book.ProductName, book.PathImage, book.ProductType, book.Quantity,
      book.Unit, book.Price, book.Description, book.Author, book.Pages, book.Rating,
      book.Reads, book.AiSummary, JSON.stringify(book.Chapters)
    ]);
    console.log(`Updated: [${book.ProductID}] ${book.ProductName} (${book.ProductType})`);
  }

  await client.end();
  console.log('Finished seeding clean UTF-8 books!');
}

seed().catch(err => {
  console.error('Seed error:', err);
  process.exit(1);
});

