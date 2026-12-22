// Distance to the Moon from two photos of its face, taken at the same moment from two places.
// No stars and no camera settings: only how far the face has turned between the two photos.
const Moon = (() => {
  const ARC = 0, SOFT = .03, PRICE = 30, DEG = Math.PI / 180, dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len = a => Math.hypot(...a);
  const sub = (a, b) => a.map((x, i) => x - b[i]), times = (a, k) => a.map(x => x * k), unit = a => times(a, 1 / len(a));

  // ---- pictures: { w, h, d } with d a Float32Array of brightness ----
  function blur(p, s) {
    const r = Math.max(1, Math.ceil(2.5 * s)), k = Array.from({ length: 2 * r + 1 }, (_, i) => Math.exp(-((i - r) ** 2) / (2 * s * s))), sum = k.reduce((a, b) => a + b); const { w, h } = p, a = new Float32Array(w * h), b = new Float32Array(w * h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let t = 0; for (let i = -r; i <= r; i++) t += k[i + r] * p.d[y * w + Math.min(w - 1, Math.max(0, x + i))]; a[y * w + x] = t / sum; }
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let t = 0; for (let i = -r; i <= r; i++) t += k[i + r] * a[Math.min(h - 1, Math.max(0, y + i)) * w + x]; b[y * w + x] = t / sum; }
    return { w, h, d: b };
  }
  function read(p, x, y) { if (x < 0 || y < 0 || x > p.w - 1.001 || y > p.h - 1.001) return NaN; const i = x | 0, j = y | 0, u = x - i, v = y - j, o = j * p.w + i; return (p.d[o] * (1 - u) + p.d[o + 1] * u) * (1 - v) + (p.d[o + p.w] * (1 - u) + p.d[o + p.w + 1] * u) * v; }
  function shrink(p, k) { const w = Math.floor(p.w / k), h = Math.floor(p.h / k), d = new Float32Array(w * h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let t = 0; for (let j = 0; j < k; j++) for (let i = 0; i < k; i++) t += p.d[(y * k + j) * p.w + x * k + i]; d[y * w + x] = t / (k * k); } return { w, h, d }; }
  function crop(p, x0, y0, w, h) { const d = new Float32Array(w * h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const X = x + x0, Y = y + y0; d[y * w + x] = X < 0 || Y < 0 || X >= p.w || Y >= p.h ? 0 : p.d[Y * p.w + X]; } return { w, h, d }; }

  // The biggest bright patch in the picture.
  function patch(p) {
    const v = [...p.d].sort((a, b) => a - b), dark = v[v.length >> 1], top = v[Math.floor(v.length * .9995)], cut = dark + .22 * (top - dark); if (top - dark < 12) return null;
    const seen = new Uint8Array(p.d.length); let best = null;
    for (let s = 0; s < p.d.length; s++) { if (seen[s] || p.d[s] < cut) continue; const q = [s]; seen[s] = 1; let x0 = 1e9, x1 = 0, y0 = 1e9, y1 = 0;
      for (let i = 0; i < q.length; i++) { const o = q[i], x = o % p.w, y = (o / p.w) | 0; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + a, Y = y + b, k = Y * p.w + X; if (X >= 0 && Y >= 0 && X < p.w && Y < p.h && !seen[k] && p.d[k] >= cut) { seen[k] = 1; q.push(k); } } }
      if (!best || q.length > best.size) best = { size: q.length, x0, x1, y0, y1 }; }
    return best;
  }
  function circleThrough(a, b, c) { const d = 2 * (a[0] * (b[1] - c[1]) + b[0] * (c[1] - a[1]) + c[0] * (a[1] - b[1])); if (Math.abs(d) < 1e-6) return null; const A = a[0] ** 2 + a[1] ** 2, B = b[0] ** 2 + b[1] ** 2, C = c[0] ** 2 + c[1] ** 2; const x = (A * (b[1] - c[1]) + B * (c[1] - a[1]) + C * (a[1] - b[1])) / d, y = (A * (c[0] - b[0]) + B * (a[0] - c[0]) + C * (b[0] - a[0])) / d; return { x, y, r: Math.hypot(a[0] - x, a[1] - y) }; }
  // Fit a circle to the bright edge. The day-night line is not on the circle, so outliers are voted out.
  function disc(p) {
    const q = blur(p, 1.1), box = patch(q); if (!box) return null; const cx = (box.x0 + box.x1) / 2, cy = (box.y0 + box.y1) / 2, size = Math.max(box.x1 - box.x0, box.y1 - box.y0); if (size < 40) return null;
    const pts = []; const n = Math.min(720, Math.round(size * 2.2));
    for (let i = 0; i < n; i++) { const t = 2 * Math.PI * i / n, c = Math.cos(t), s = Math.sin(t), prof = []; for (let r = size * .15; r < size * .85; r += .5) { const v = read(q, cx + r * c, cy + r * s); prof.push(Number.isNaN(v) ? 0 : v); }
      let g = 0, k = -1; for (let j = 2; j < prof.length - 2; j++) { const s2 = prof[j - 2] - prof[j + 2]; if (s2 > g) { g = s2; k = j; } } if (k < 3 || g < 4) continue;
      const S = j => prof[j - 2] - prof[j + 2], a = S(k - 1), b = S(k), d = S(Math.min(prof.length - 3, k + 1)), sh = Math.max(-1, Math.min(1, .5 * (a - d) / (a - 2 * b + d || 1))), r = size * .15 + (k + sh) * .5; pts.push([cx + r * c, cy + r * s, g]); }
    if (pts.length < 40) return null; let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647; let best = null; const tol = Math.max(.8, size * .006);
    for (let i = 0; i < 1500; i++) { const c = circleThrough(...[0, 1, 2].map(() => pts[Math.floor(rnd() * pts.length)])); if (!c || c.r < size * .42 || c.r > size * .75) continue; let k = 0; for (const q of pts) if (Math.abs(Math.hypot(q[0] - c.x, q[1] - c.y) - c.r) < tol) k++; if (!best || k > best.k) best = { ...c, k }; }
    if (!best) return null; const { x, y, r } = best;
    // Only the half of the edge that faces the Sun is the real edge. The other half is the day-night line, which
    // sits a little inside the circle even when the Moon looks full. Try each direction and keep the one that fits.
    const rough = { x, y, r }, all = pts.length, half = [];
    for (let i = 0; i < 48; i++) {
      const t = 2 * Math.PI * i / 48, c = Math.cos(t), s = Math.sin(t), inside = [], rest = []; for (const q of pts) { const e = Math.hypot(q[0] - x, q[1] - y); ((q[0] - x) * c + (q[1] - y) * s > ARC * e ? inside : rest).push(q); } if (inside.length < all * .3) continue;
      const f = fit(inside, { ...rough }, tol * 1.5); if (!f) continue; let over = 0; for (const q of rest) over += Math.max(0, Math.hypot(q[0] - f.x, q[1] - f.y) - f.r); half.push({ ...f, score: f.rms + (rest.length ? over / rest.length : 0) });
    }
    if (!half.length) return null; const least = Math.min(...half.map(h => h.score)), f = { x: 0, y: 0, r: 0 }; let sum = 0;
    for (const h of half) { const w = Math.exp(-((h.score - least) / SOFT)); sum += w; f.x += w * h.x; f.y += w * h.y; f.r += w * h.r; } f.x /= sum; f.y /= sum; f.r /= sum;   // a truly full Moon fits every way, so average
    const ok = pts.filter(q => Math.abs(Math.hypot(q[0] - f.x, q[1] - f.y) - f.r) < tol).length;
    return { x: f.x, y: f.y, r: f.r, share: ok / all };
  }
  function fit(pts, c, tol) {
    let k = 0, sq = 0; for (let it = 0; it < 14; it++) { const M = [[0, 0, 0], [0, 0, 0], [0, 0, 0]], v = [0, 0, 0]; k = 0; sq = 0; for (const q of pts) { const e = Math.hypot(q[0] - c.x, q[1] - c.y), d = e - c.r; if (Math.abs(d) > (it < 5 ? 2 * tol : tol)) continue; k++; sq += d * d; const J = [(q[0] - c.x) / e, (q[1] - c.y) / e, 1]; for (let a = 0; a < 3; a++) { v[a] += q[2] * J[a] * d; for (let b = 0; b < 3; b++) M[a][b] += q[2] * J[a] * J[b]; } } if (k < 15 || k < pts.length * .6) return null; const s = solve3(M, v); c.x += s[0]; c.y += s[1]; c.r += s[2]; }
    return { ...c, k, rms: Math.sqrt(sq / k) };
  }
  function solve3(M, v) { const det = m => m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1]) - m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0]) + m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0]), D = det(M) || 1e-12; return [0, 1, 2].map(c => det(M.map((r, i) => r.map((x, j) => j === c ? v[i] : x))) / D); }

  // Photos show the Moon at any size; bring each to a disc of radius R and keep only the markings.
  function face(p, R) {
    let q = p, c = disc(q); if (!c) return null; const pad = Math.ceil(c.r * 1.25); let x0 = Math.floor(c.x - pad), y0 = Math.floor(c.y - pad); q = crop(q, x0, y0, 2 * pad, 2 * pad); c.x -= x0; c.y -= y0;
    while (c.r / 2 > R * .9) { q = shrink(q, 2); c = { ...c, x: (c.x - .5) / 2, y: (c.y - .5) / 2, r: c.r / 2 }; }
    const s = c.r / R, W = Math.ceil(2.3 * R), m = W / 2, d = new Float32Array(W * W); for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) { const v = read(q, c.x + (x - m) * s, c.y + (y - m) * s); d[y * W + x] = Number.isNaN(v) ? 0 : v; }
    const a = { w: W, h: W, d }, f = blur(a, 1), g = blur(a, R * .09), out = new Float32Array(W * W); for (let i = 0; i < out.length; i++) out[i] = (f.d[i] - g.d[i]) / (g.d[i] + 12);
    return { w: W, h: W, d: out, light: g.d, R, m, disc: c };
  }
  // Turn by a small rotation vector (x right, y down, z into the picture's viewer), after a roll about the line of sight.
  function turn(roll, a, b) { const cr = Math.cos(roll), sr = Math.sin(roll), t = Math.hypot(a, b), k = t < 1e-9 ? 1 : Math.sin(t) / t, c = Math.cos(t), q = t < 1e-9 ? .5 : (1 - c) / (t * t);
    const T = [[1 - q * b * b, q * a * b, k * b], [q * a * b, 1 - q * a * a, -k * a], [-k * b, k * a, c]]; return T.map(r => [r[0] * cr + r[1] * sr, -r[0] * sr + r[1] * cr, r[2]]); }
  function agree(A, B, M, step, ox = 0, oy = 0) {
    let n = 0, a = 0, b = 0, aa = 0, bb = 0, ab = 0; const R = A.R, L = .86 * R;
    for (let y = -L; y <= L; y += step) for (let x = -L; x <= L; x += step) { const z2 = R * R - x * x - y * y; if (z2 < .26 * R * R) continue; const z = Math.sqrt(z2), X = M[0][0] * x + M[0][1] * y + M[0][2] * z + ox, Y = M[1][0] * x + M[1][1] * y + M[1][2] * z + oy, Z = M[2][0] * x + M[2][1] * y + M[2][2] * z; if (Z < .4 * R) continue;
      const ax = A.m + x, ay = A.m + y; if (A.light[(ay | 0) * A.w + (ax | 0)] < 25) continue; const u = read(A, ax, ay), v = read(B, B.m + X, B.m + Y); if (Number.isNaN(u) || Number.isNaN(v)) continue; if (B.light[((B.m + Y) | 0) * B.w + ((B.m + X) | 0)] < 25) continue; n++; a += u; b += v; aa += u * u; bb += v * v; ab += u * v; }
    return n < 60 ? -1 : (ab / n - a * b / n / n) / Math.sqrt((aa / n - (a / n) ** 2) * (bb / n - (b / n) ** 2) + 1e-20);
  }
  function climb(f, x, step, small) { let v = f(x); while (step.some((s, i) => s > small[i])) { let moved = false; for (let i = 0; i < x.length; i++) for (const s of [1, -1]) { const y = [...x]; y[i] += s * step[i]; const w = f(y); if (w > v) { x = y; v = w; moved = true; } } if (!moved) step = step.map(s => s / 2); } return { x, v }; }
  // Angle, in degrees, between the two directions the Moon was seen from.
  function compare(pa, pb) {
    const s1 = face(pa, 40), s2 = face(pb, 40); if (!s1 || !s2) return { error: !s1 ? 'first' : 'second' }; const best = [];
    for (let k = 0; k < 90; k++) best.push({ roll: k * 4 * DEG, v: agree(s1, s2, turn(k * 4 * DEG, 0, 0), 3) }); best.sort((a, b) => b.v - a.v);
    let top = null; for (const c of best.slice(0, 5)) { const r = climb(x => agree(s1, s2, turn(...x), 2), [c.roll, 0, 0], [.04, .012, .012], [.004, .0015, .0015]); if (!top || r.v > top.v) top = r; }
    const R = Math.min(150, Math.max(60, Math.round(Math.min(disc(pa).r, disc(pb).r)))), f1 = face(pa, R), f2 = face(pb, R), step = R > 100 ? 2 : 1.3,
      // The circle fit can be off by a fraction of a pixel, so let the disc slide a little, at a price.
      fine = climb(x => agree(f1, f2, turn(x[0], x[1], x[2]), step, x[3] * R, x[4] * R) - PRICE * (x[3] ** 2 + x[4] ** 2), [...top.x, 0, 0], [.004, .003, .003, .002, .002], [.0002, .00008, .00008, .00008, .00008]);
    return { angle: Math.hypot(fine.x[1], fine.x[2]) / DEG, roll: ((fine.x[0] / DEG % 360) + 360) % 360, match: fine.v, x: fine.x, discs: [f1.disc, f2.disc], radii: [disc(pa).r, disc(pb).r] };
  }

  // ---- sky: positions in km, in one frame that does not turn with the Earth ----
  const A = () => typeof Astronomy !== 'undefined' ? Astronomy : require('./astronomy.min.js');
  const KM = 149597870.7;
  function place(lat, lon, when) { const v = A().ObserverVector(new Date(when), new (A().Observer)(lat, lon, 0), false); return [v.x * KM, v.y * KM, v.z * KM]; }
  function moon(when) { const m = A().GeoVector('Moon', new Date(when), false); return [m.x * KM, m.y * KM, m.z * KM]; }
  function height(lat, lon, when) { const M = moon(when), p = place(lat, lon, when); return 90 - Math.acos(Math.min(1, Math.max(-1, dot(unit(p), unit(sub(M, p)))))) / DEG; }
  const spread = (a, b, m) => Math.acos(Math.min(1, dot(unit(sub(a, m)), unit(sub(b, m))))) / DEG;
  // Which distance makes two people see the Moon from directions this far apart? Uses the Moon's direction, never its distance.
  function distance(a, b, when, angle) { const u = unit(moon(when)), p = place(a.lat, a.lon, when), q = place(b.lat, b.lon, when); let lo = 2e4, hi = 5e6; if (spread(p, q, times(u, lo)) < angle || spread(p, q, times(u, hi)) > angle) return NaN; for (let i = 0; i < 60; i++) { const m = Math.sqrt(lo * hi); if (spread(p, q, times(u, m)) > angle) lo = m; else hi = m; } return lo; }
  const truth = when => len(moon(when)), expected = (a, b, when) => spread(place(a.lat, a.lon, when), place(b.lat, b.lon, when), moon(when));
  function lit(when) { return A().Illumination('Moon', new Date(when)).phase_fraction; }
  // Next moments when both people have the Moon well up, sorted by how far its face turns between them.
  function plan(a, b, from, days = 30) { const out = []; let run = null; for (let t = +from; t < +from + days * 864e5; t += 12e5) { const ok = height(a.lat, a.lon, t) > 20 && height(b.lat, b.lon, t) > 20 && lit(t) > .45; if (ok) { const turnBy = expected(a, b, t); if (!run) { run = { start: t, end: t, best: t, turnBy }; } run.end = t; if (turnBy > run.turnBy) { run.turnBy = turnBy; run.best = t; } } else if (run) { out.push(run); run = null; } } if (run) out.push(run); return out; }
  return { patch, crop, disc, face, compare, distance, truth, expected, height, plan, lit, place, moon, blur, turn, DEG };
})();
if (typeof module !== 'undefined') module.exports = Moon;
