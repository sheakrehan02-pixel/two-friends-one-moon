const $ = id => document.getElementById(id);
const CITIES = [['Dallas', 32.78, -96.8, 'America/Chicago'], ['Anchorage', 61.22, -149.9, 'America/Anchorage'], ['Atlanta', 33.75, -84.39, 'America/New_York'], ['Bogotá', 4.71, -74.07, 'America/Bogota'], ['Boston', 42.36, -71.06, 'America/New_York'], ['Buenos Aires', -34.6, -58.38, 'America/Argentina/Buenos_Aires'], ['Cairo', 30.04, 31.24, 'Africa/Cairo'], ['Cape Town', -33.92, 18.42, 'Africa/Johannesburg'], ['Chicago', 41.88, -87.63, 'America/Chicago'], ['Delhi', 28.61, 77.21, 'Asia/Kolkata'], ['Denver', 39.74, -104.99, 'America/Denver'], ['Dubai', 25.2, 55.27, 'Asia/Dubai'], ['Honolulu', 21.31, -157.86, 'Pacific/Honolulu'], ['Hyderabad', 17.39, 78.49, 'Asia/Kolkata'], ['Istanbul', 41.01, 28.98, 'Europe/Istanbul'], ['Jakarta', -6.2, 106.85, 'Asia/Jakarta'], ['Johannesburg', -26.2, 28.05, 'Africa/Johannesburg'], ['Karachi', 24.86, 67.0, 'Asia/Karachi'], ['Lagos', 6.52, 3.38, 'Africa/Lagos'], ['Lima', -12.05, -77.04, 'America/Lima'], ['London', 51.51, -.13, 'Europe/London'], ['Los Angeles', 34.05, -118.24, 'America/Los_Angeles'], ['Madrid', 40.42, -3.7, 'Europe/Madrid'], ['Manila', 14.6, 120.98, 'Asia/Manila'], ['Melbourne', -37.81, 144.96, 'Australia/Melbourne'], ['Mexico City', 19.43, -99.13, 'America/Mexico_City'], ['Miami', 25.76, -80.19, 'America/New_York'], ['Moscow', 55.76, 37.62, 'Europe/Moscow'], ['Mumbai', 19.08, 72.88, 'Asia/Kolkata'], ['Nairobi', -1.29, 36.82, 'Africa/Nairobi'], ['New York', 40.71, -74.01, 'America/New_York'], ['Paris', 48.86, 2.35, 'Europe/Paris'], ['Reykjavik', 64.15, -21.94, 'Atlantic/Reykjavik'], ['Santiago', -33.45, -70.67, 'America/Santiago'], ['São Paulo', -23.55, -46.63, 'America/Sao_Paulo'], ['Seattle', 47.61, -122.33, 'America/Los_Angeles'], ['Seoul', 37.57, 126.98, 'Asia/Seoul'], ['Singapore', 1.35, 103.82, 'Asia/Singapore'], ['Sydney', -33.87, 151.21, 'Australia/Sydney'], ['Tokyo', 35.68, 139.69, 'Asia/Tokyo'], ['Toronto', 43.65, -79.38, 'America/Toronto']].map(([name, lat, lon, tz]) => ({ name, lat, lon, tz }));
for (const s of ['a', 'b']) $(s).innerHTML = CITIES.map((c, i) => `<option value="${i}">${c.name}</option>`).join('');
$('b').value = CITIES.findIndex(c => c.name === 'London');
const you = () => CITIES[$('a').value], friend = () => CITIES[$('b').value], miles = km => Math.round(km / 1.609344 / 1000) * 1000;
const clock = (t, tz) => new Intl.DateTimeFormat('en-US', { timeZone: tz, weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }).format(t);
let map = null, windows = [], shots = { a: null, b: null }, pretend = null;

// ---- the two faces at the top ----
function draw(cv, p, fit) {
  const c = cv.getContext('2d'), im = new ImageData(p.w, p.h); for (let i = 0; i < p.d.length; i++) { const v = p.d[i]; im.data[4 * i] = Math.min(255, v * 1.01); im.data[4 * i + 1] = Math.min(255, v * .975); im.data[4 * i + 2] = v * .88; im.data[4 * i + 3] = fit ? 255 : Math.min(255, v * 9); }
  const o = document.createElement('canvas'); o.width = p.w; o.height = p.h; o.getContext('2d').putImageData(im, 0, 0); c.clearRect(0, 0, cv.width, cv.height); if (fit) { c.fillStyle = '#1d2850'; c.fillRect(0, 0, cv.width, cv.height); } const k = Math.min(cv.width / p.w, cv.height / p.h); c.imageSmoothingQuality = 'high'; c.drawImage(o, (cv.width - p.w * k) / 2, (cv.height - p.h * k) / 2, p.w * k, p.h * k); return { k, x: (cv.width - p.w * k) / 2, y: (cv.height - p.h * k) / 2 };
}
let faces = [], showing = 0, timer = 0, held = false;
function heroFaces() {
  if (!map) return; const a = you(), b = friend(), t = windows.length ? windows[0].best : Date.now(); $('seeA').textContent = a.name; $('seeB').textContent = b.name === a.name ? b.name + ' too' : b.name;
  const o = { radius: 158, size: 340, noise: 0, soft: .5, off: [0, 0], gamma: .62 };
  // Both faces are drawn north up, so that only the turn is left to see.
  const north = (who) => { const m = Moon.moon(t), e = Moon.place(who.lat, who.lon, t), d = m.map((x, i) => e[i] - x), L = Math.hypot(...d), z = d.map(x => x / L), dot = (p, q) => p.reduce((s, x, i) => s + x * q[i], 0), flat = v => { const k = dot(v, z), r = v.map((x, i) => x - k * z[i]), l = Math.hypot(...r); return r.map(x => x / l); }; const up = flat(e.map(x => x / Math.hypot(...e))), N = flat([0, 0, 1]), right = [up[1] * z[2] - up[2] * z[1], up[2] * z[0] - up[0] * z[2], up[0] * z[1] - up[1] * z[0]]; return Math.atan2(dot(N, right), dot(N, up)); };
  faces = [a, b].map(w => PretendCamera(map, w, t, { ...o, roll: north(w) })); show(showing);
  const deg = Moon.expected(a, b, t); $('turn').textContent = a === b ? 'Pick two different places to see it turn.' : !windows.length ? 'You two never have the Moon up together this month.' : `Turned by ${deg.toFixed(1)}°. Watch the dark patches near the middle.`;
}
function show(i) { showing = i; if (faces[i]) draw($('sky'), faces[i]); $('seeA').setAttribute('aria-pressed', i === 0); $('seeB').setAttribute('aria-pressed', i === 1); }
const hold = i => { held = true; show(i); }; $('seeA').onclick = () => hold(0); $('seeB').onclick = () => hold(1);
if (!matchMedia('(prefers-reduced-motion: reduce)').matches) timer = setInterval(() => { if (!held && !document.hidden) show(1 - showing); }, 900);

// ---- planner ----
function plan() {
  const a = you(), b = friend(); windows = Moon.plan(a, b, Date.now(), 30); const out = $('plan');
  if (a === b) { windows = []; out.innerHTML = '<p>Pick two different cities. The farther apart, the better.</p>'; }
  else if (!windows.length) out.innerHTML = `<p>${a.name} and ${b.name} are on nearly opposite sides of the Earth, so the Moon is never well up for both of you this month. Try a friend in between.</p>`;
  else { const best = [...windows].sort((p, q) => q.turnBy - p.turnBy).slice(0, 5).sort((p, q) => p.best - q.best); out.innerHTML = `<table><tr><th>${a.name}</th><th>${b.name}</th><th>Face turns</th><th>Moon</th></tr>${best.map(w => `<tr><td>${clock(w.best, a.tz)}</td><td>${clock(w.best, b.tz)}</td><td>${w.turnBy.toFixed(1)}°</td><td>${Math.round(Moon.lit(w.best) * 100)}% lit</td></tr>`).join('')}</table>${best[0].turnBy < .6 ? '<p style="margin-top:16px">You’re quite close together, so the turn is small and your answer will be rough.</p>' : ''}`; }
  heroFaces();
}
$('a').onchange = $('b').onchange = plan;

// ---- photos ----
async function load(file, key, cv) {
  let img; try { img = await createImageBitmap(file, { imageOrientation: 'from-image' }); } catch { $('answer').textContent = 'That file won’t open here. If it’s a HEIC photo from an iPhone, save it as a JPEG first.'; return; }
  const k = Math.min(1, 2400 / Math.max(img.width, img.height)), c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k); const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0, c.width, c.height);
  const d = g.getImageData(0, 0, c.width, c.height).data, p = { w: c.width, h: c.height, d: new Float32Array(c.width * c.height) }; for (let i = 0; i < p.d.length; i++) p.d[i] = .3 * d[4 * i] + .59 * d[4 * i + 1] + .11 * d[4 * i + 2]; pretend = null; put(p, key, cv);
}
// Cut the Moon out of a big photo first, so the slow steps only see the part that matters.
function put(p, key, cv) {
  let k = 1, s = p; while (Math.max(s.w, s.h) > 500) { const w = s.w >> 1, h = s.h >> 1, d = new Float32Array(w * h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) d[y * w + x] = Math.max(s.d[2 * y * s.w + 2 * x], s.d[2 * y * s.w + 2 * x + 1], s.d[(2 * y + 1) * s.w + 2 * x], s.d[(2 * y + 1) * s.w + 2 * x + 1]); s = { w, h, d }; k *= 2; }
  const b = Moon.patch(s); if (b) { const m = Math.round(Math.max(b.x1 - b.x0, b.y1 - b.y0) * k * .35) + 6, x0 = Math.max(0, b.x0 * k - m), y0 = Math.max(0, b.y0 * k - m), x1 = Math.min(p.w, (b.x1 + 1) * k + m), y1 = Math.min(p.h, (b.y1 + 1) * k + m); p = Moon.crop(p, x0, y0, x1 - x0, y1 - y0); }
  shots[key] = p; const v = draw(cv, p, true), c = Moon.disc(p), g = cv.getContext('2d'); if (c) { g.strokeStyle = '#ffbe98'; g.lineWidth = 3; g.setLineDash([9, 8]); g.beginPath(); g.arc(v.x + (c.x + .5) * v.k, v.y + (c.y + .5) * v.k, c.r * v.k, 0, 7); g.stroke(); g.setLineDash([]); }
}
$('fa').onchange = e => e.target.files[0] && load(e.target.files[0], 'a', $('ca')); $('fb').onchange = e => e.target.files[0] && load(e.target.files[0], 'b', $('cb'));

const blown = (p, c) => { let n = 0, k = 0; for (let y = Math.ceil(c.y - .6 * c.r); y < c.y + .6 * c.r; y++) for (let x = Math.ceil(c.x - .6 * c.r); x < c.x + .6 * c.r; x++) if (Math.hypot(x - c.x, y - c.y) < .6 * c.r && x >= 0 && y >= 0 && x < p.w && y < p.h) { n++; if (p.d[y * p.w + x] > 251) k++; } return k / n; };
function measure() {
  const out = $('answer'), { a, b } = shots, A = you(), B = friend(); if (!a || !b) { out.textContent = 'Add both photos first, or try the pretend ones.'; return; }
  const when = pretend ?? +new Date($('when').value); if (!when) { out.textContent = 'What time did you take them?'; return; } if (A === B) { out.textContent = 'You both picked the same city. Choose where each photo was taken, near the top.'; return; }
  const ca = Moon.disc(a), cb = Moon.disc(b); for (const [c, w] of [[ca, 'your photo'], [cb, 'your friend’s photo']]) { if (!c) { out.textContent = `We can’t find the Moon in ${w}. It needs a dark sky around it and at least 50 pixels of Moon.`; return; } } for (const [p, c, w] of [[a, ca, 'Your photo'], [b, cb, 'Your friend’s photo']]) if (blown(p, c) > .35) { out.textContent = `${w} is too bright. The dark patches are washed out, so there’s nothing to line up.`; return; }
  for (const [w] of [[A], [B]]) if (Moon.height(w.lat, w.lon, when) < 0) { out.textContent = `The Moon wasn’t up in ${w.name} then. Check the time and the cities.`; return; }
  const r = Moon.compare(a, b), d = r.error ? NaN : Moon.distance(A, B, when, r.angle), real = Moon.truth(when), small = Math.min(ca.r, cb.r) * 2;
  if (r.error || r.match < .55) { out.textContent = 'The two faces don’t line up. Check that both are the real, sharp Moon, taken at the same moment.'; return; }
  if (Number.isNaN(d) || d > 2.5e6) { out.textContent = `The faces line up, but the turn we found (${r.angle.toFixed(2)}°) doesn’t make sense for those cities. Bigger, sharper photos should fix it.`; return; }
  const off = Math.round(100 * Math.abs(d / real - 1)); out.innerHTML = `<b class="big">${miles(d).toLocaleString('en-US')} miles</b>The face turned ${r.angle.toFixed(2)}° between you. The real distance at that moment was ${miles(real).toLocaleString('en-US')} miles, so ${off < 1 ? 'you nailed it' : `you’re off by ${off}%`}.${small < 150 ? ' Your Moon is small in at least one photo. Zoom in more next time.' : ''}${pretend ? ' (These photos are computer drawings, not real ones.)' : ''}`;
}
$('go').onclick = () => { $('answer').textContent = 'Lining up the two faces…'; setTimeout(measure, 60); };
$('demo').onclick = () => { if (!map) return; const a = you(), b = friend(); if (!windows.length) { $('answer').textContent = 'Pick two cities that can both see the Moon first.'; return; } pretend = windows[0].best; const s = Math.floor(Math.random() * 1e4); put(PretendCamera(map, a, pretend, { radius: 130, roll: Math.random() * 6, seed: s + 1, off: [5, -9] }), 'a', $('ca')); put(PretendCamera(map, b, pretend, { radius: 118, roll: Math.random() * 6, seed: s + 77, off: [-8, 4] }), 'b', $('cb')); $('answer').textContent = ''; };
$('when').oninput = () => { pretend = null; };

for (const c of [$('ca'), $('cb')]) { const g = c.getContext('2d'); g.fillStyle = '#1d2850'; g.fillRect(0, 0, 480, 480); g.strokeStyle = '#f6efd955'; g.lineWidth = 3; g.setLineDash([9, 8]); g.beginPath(); g.arc(240, 240, 150, 0, 7); g.stroke(); }
const im = new Image(); im.onload = () => { const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const g = c.getContext('2d'); g.drawImage(im, 0, 0); const d = g.getImageData(0, 0, c.width, c.height).data; map = { w: c.width, h: c.height, d: Float32Array.from({ length: c.width * c.height }, (_, i) => d[4 * i]) }; heroFaces(); }; im.src = 'moonmap.jpg';
plan();
