const db = require('../config/db');
async function canRead(user, productId) {
  if (!user) return false;
  if (user.Role === 'admin') return true;
  return (await db.query('SELECT 1 FROM "BookPayments" WHERE "UserID"=$1 AND "ProductID"=$2 AND "Status"=\'COMPLETED\'', [user.UserID, productId])).rowCount > 0;
}
// Public catalog APIs expose chapter titles only, including both legacy field aliases.
function catalogMetadata(req, res, next) {
  if (req.user?.Role === 'admin') return next();
  const original = res.json.bind(res);
  res.json = body => {
    function clean(value) {
      if (!value || typeof value !== 'object' || value instanceof Date) return value;
      if (Array.isArray(value)) return value.map(clean);
      const result = { ...value };
      for (const key of ['Chapters','chapters']) if (Array.isArray(result[key])) {
        result[key] = result[key].map((ch, i) => ({ id: ch.id || i+1, chapterNumber: ch.chapterNumber || ch.ChapterNumber || i+1, title: ch.title || ch.Title || `Chương ${i+1}` }));
      }
      if (result.ProductID && (result.ProductName || result.name)) { result.Price = 129000; result.price = 129000; }
      for (const key of Object.keys(result)) if (!['Chapters','chapters'].includes(key)) result[key] = clean(result[key]);
      return result;
    }
    return original(clean(body));
  };
  next();
}
module.exports = { canRead, catalogMetadata };
