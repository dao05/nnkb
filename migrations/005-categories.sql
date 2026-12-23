UPDATE "Products"
SET "ProductType" = 'Truyện Thiếu Nhi', "IsComic" = FALSE
WHERE LOWER(TRIM("ProductType")) IN ('truyện tranh', 'truyện tranh & truyện dài', 'truyện tranh & dân gian');
