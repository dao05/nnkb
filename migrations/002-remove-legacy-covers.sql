-- Remove external book-cover URLs while preserving uploaded/local images and books.
UPDATE "Products"
SET "PathImage" = '/images/book-placeholder.svg'
WHERE LOWER(TRIM("PathImage")) LIKE 'http://%'
   OR LOWER(TRIM("PathImage")) LIKE 'https://%'
   OR TRIM("PathImage") LIKE '//%';
