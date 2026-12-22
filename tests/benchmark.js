// How good is it? Dallas and four other cities, 32 pretend photo pairs at each Moon size.   node tests/benchmark.js
const M = require('../docs/moon.js'), shot = require('../docs/camera.js'), map = require('./map.js');
const me = { lat: 32.78, lon: -96.8 }, far = [[-33.45, -70.67], [51.51, -.13], [21.31, -157.86], [40.42, -3.7]].map(([lat, lon]) => ({ lat, lon }));
for (const across of [90, 140, 220, 440]) {
  const off = []; let k = 100 + across, lost = 0;
  for (const f of far) { const w = M.plan(me, f, new Date('2027-03-01T00:00:00Z'), 60); for (let i = 0; i < 8; i++) { k++; const t = w[(i * 3 + 1) % w.length].best, o = (z, s) => ({ radius: across / 2 + k * z % 9, roll: (k * z * .41) % 6.28, seed: s, off: [k * z % 5 - 2.3, k * z % 7 - 3.1] }); const r = M.compare(shot(map, me, t, o(7, k)), shot(map, f, t, o(11, k + 999))); if (r.error) { lost++; continue; } off.push(100 * Math.abs(M.distance(me, f, t, r.angle) / M.truth(t) - 1)); } }
  off.sort((a, b) => a - b); console.log(`Moon ${across} pixels across: half within ${off[off.length >> 1].toFixed(1)}%, nine in ten within ${off[Math.floor(off.length * .9)].toFixed(1)}%, worst ${off.at(-1).toFixed(1)}%, ${off.length} pairs, ${lost} not found`);
}
