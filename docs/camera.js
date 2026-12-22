// Draws what a phone would see: the real Moon map, lit by the real Sun position, from a place and time.
const PretendCamera = (() => {
  const M = typeof Moon !== 'undefined' ? Moon : require('./moon.js'), Astro = typeof Astronomy !== 'undefined' ? Astronomy : require('./astronomy.min.js');
const KM = 149597870.7, len = a => Math.hypot(...a), unit = a => a.map(x => x / len(a)), sub = (a, b) => a.map((x, i) => x - b[i]), dot = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0), cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  return (map, who, when, { radius = 120, roll = 0, noise = 3, soft = .9, seed = 1, off = [3.3, -4.7], gamma = .6, size } = {}) => {
  let s = seed * 7919 + 11; const rnd = () => (s = s * 16807 % 2147483647) / 2147483647, gauss = () => { let t = 0; for (let i = 0; i < 12; i++) t += rnd(); return t - 6; };
  const moon = M.moon(when), eye = M.place(who.lat, who.lon, when), R = 1737.4;
  const near = unit(moon.map(x => -x)), north = unit(sub([0, 0, 1], near.map(x => x * near[2]))), east = cross(north, near);      // the Moon keeps one face to Earth's center
  const z = unit(sub(eye, moon)), D = len(sub(eye, moon)), up0 = unit(sub(unit(eye), z.map(x => x * dot(unit(eye), z)))), right0 = cross(up0, z), c = Math.cos(roll), n = Math.sin(roll), up = up0.map((x, i) => x * c + right0[i] * n), right = cross(up, z);
  const sv = Astro.GeoVector('Sun', new Date(when), false), sun = unit(sub([sv.x * KM, sv.y * KM, sv.z * KM], moon));
  const W = size || Math.ceil(radius * 3), px = radius / Math.tan(Math.asin(R / D)), out = new Float32Array(W * W), cx = W / 2 + off[0], cy = W / 2 + off[1], SS = 2;
  for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) { let t = 0; for (let j = 0; j < SS; j++) for (let i = 0; i < SS; i++) { const X = (x + (i + .5) / SS - .5 - cx) / px, Y = -(y + (j + .5) / SS - .5 - cy) / px, d = unit(right.map((r, k) => r * X + up[k] * Y - z[k])), b = D * dot(d, z), q = b * b - D * D + R * R; if (q < 0) continue; const p = unit(d.map((e, k) => e * (-b - Math.sqrt(q)) + z[k] * D)); const mu = dot(p, sun); if (mu <= 0) continue;
      const lat = Math.asin(dot(p, north)), lon = Math.atan2(dot(p, east), dot(p, near)); const tx = ((lon / (2 * Math.PI) + .5) * map.w % map.w + map.w) % map.w, ty = Math.min(map.h - 1.01, Math.max(0, (.5 - lat / Math.PI) * map.h)), a = tx | 0, e = ty | 0, u = tx - a, v = ty - e, g = (X, Y) => map.d[Y * map.w + X % map.w]; const alb = (g(a, e) * (1 - u) + g(a + 1, e) * u) * (1 - v) + (g(a, e + 1) * (1 - u) + g(a + 1, e + 1) * u) * v; const view = Math.max(.05, dot(p, z)); t += alb * 2 * mu / (mu + view); } out[y * W + x] = t / (SS * SS); }
  const b = M.blur({ w: W, h: W, d: out }, soft); let top = 0; for (const v of b.d) if (v > top) top = v; for (let i = 0; i < b.d.length; i++) b.d[i] = Math.max(0, Math.min(255, Math.round(250 * (b.d[i] / top) ** gamma + noise * gauss()))); return b;
};
})();
if (typeof module !== 'undefined') module.exports = PretendCamera;
