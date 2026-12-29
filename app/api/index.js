// Vercel runs this file for every address that is not a file in dist/client.
// It is not part of the website's own code. Its settings are in vercel.json.
const { join } = require('path');
const { createRequestHandler } = require('expo-server/adapter/vercel');

module.exports = createRequestHandler({ build: join(__dirname, '../dist/server') });
