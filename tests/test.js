// node --test tests/test.js
const t = require('node:test'), a = require('node:assert'), M = require('../docs/moon.js'), shot = require('../docs/camera.js'), map = require('./map.js');
const dallas = { lat: 32.78, lon: -96.8 }, london = { lat: 51.51, lon: -.13 }, hyderabad = { lat: 17.39, lon: 78.49 }, when = +new Date('2026-12-28T06:00:00Z');
t('the angle and the distance undo each other', () => { const d = M.distance(dallas, london, when, M.expected(dallas, london, when)); a.ok(Math.abs(d / M.truth(when) - 1) < 1e-6); });
t('the Moon is between 356,000 and 407,000 km away', () => { const d = M.truth(when); a.ok(d > 356e3 && d < 407e3); });
t('finds the edge of the Moon to a third of a pixel', () => { const p = shot(map, dallas, when, { radius: 120, seed: 3, off: [6.3, -8.7] }), c = M.disc(p); a.ok(Math.hypot(c.x - p.w / 2 - 6.3, c.y - p.h / 2 + 8.7) < .35, JSON.stringify(c)); });
t('two photos give the distance to within 8%', () => { const r = M.compare(shot(map, dallas, when, { radius: 150, roll: .4, seed: 5 }), shot(map, london, when, { radius: 130, roll: 2.9, seed: 6 })); a.ok(Math.abs(M.distance(dallas, london, when, r.angle) / M.truth(when) - 1) < .08, String(r.angle)); });
t('the same photo twice shows no turn', () => { const p = shot(map, dallas, when, { radius: 110, seed: 8 }); a.ok(M.compare(p, p).angle < .02); });
t('no Moon, no answer', () => a.equal(M.disc({ w: 200, h: 200, d: new Float32Array(40000) }), null));
t('Dallas and Hyderabad never have it well up together in this month', () => a.equal(M.plan(dallas, hyderabad, new Date('2026-12-22T06:00:00Z'), 30).length, 0));
