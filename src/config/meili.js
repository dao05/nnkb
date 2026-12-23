const { MeiliSearch } = require('meilisearch');
require('dotenv').config();

const meiliHost = process.env.MEILI_HOST || 'http://localhost:7700';
const meiliApiKey = process.env.MEILI_MASTER_KEY || 'masterKeyBookverse123';

const meiliClient = new MeiliSearch({
  host: meiliHost,
  apiKey: meiliApiKey,
});

const INDEX_NAME = 'products';

module.exports = {
  meiliClient,
  INDEX_NAME,
};
