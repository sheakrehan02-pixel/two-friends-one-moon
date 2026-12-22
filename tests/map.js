// Reads the Moon map as plain numbers. Needs `npm install` once, for the JPEG reader.
const fs = require('fs'), path = require('path'), jpeg = require('jpeg-js');
const j = jpeg.decode(fs.readFileSync(path.join(__dirname, '../docs/moonmap.jpg')), { useTArray: true });
module.exports = { w: j.width, h: j.height, d: Float32Array.from({ length: j.width * j.height }, (_, i) => j.data[4 * i]) };
