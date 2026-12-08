const NodeCache = require('node-cache');

// 60-second TTL for everything stored here
module.exports = new NodeCache({ stdTTL: 60 });
