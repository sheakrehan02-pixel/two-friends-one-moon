// Does it measure the turn correctly on real photos?   node tests/real.js
// These weren't taken at the same moment, so they can't give a distance. But the Moon also rocks a few degrees
// over a month, and an astronomy library knows by how much. So we know the right turn for every pair.
const fs = require('fs'), path = require('path');
global.Astronomy = require('../docs/astronomy.min.js'); const A = global.Astronomy, M = require('../docs/moon.js');
const shots = { hempel: [50.7, 7.1, '2019-01-20T20:58Z'], joburg: [-26.16, 27.96, '2018-07-27T16:19Z'], kiel: [54.35, 10.1, '2018-01-29T20:26Z'], miri: [4.47, 114.02, '2012-03-08T12:20Z'], taipei: [25.08, 121.577, '2016-11-14T13:15:30Z'], adana: [37.02, 35.32, '2016-11-14T17:20:35Z'], france: [43.38, 3.33, '2016-11-14T20:37:05Z'] };
const sets = [['hempel', 'joburg', 'kiel', 'miri'], ['taipei', 'adana', 'france']];
const load = n => { const b = fs.readFileSync(path.join(__dirname, 'real', n + '.pgm')), [, w, h] = /^P5\s+(\d+)\s+(\d+)\s+255\s/.exec(b.toString('latin1', 0, 40)).map(Number); return { w, h, d: Float32Array.from(b.subarray(b.length - w * h)) }; };
const dot = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0), unit = a => a.map(x => x / Math.hypot(...a)), cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
// which point of the Moon faces this photographer, in directions fixed to the Moon
function facing([lat, lon, t]) {
  const ax = A.RotationAxis('Moon', new Date(t)), n = [ax.north.x, ax.north.y, ax.north.z], q = unit(cross([0, 0, 1], n)), y = cross(n, q), s = ax.spin * Math.PI / 180;
  const x = q.map((v, i) => v * Math.cos(s) + y[i] * Math.sin(s)), z = cross(n, x), m = M.moon(t), v = unit(M.place(lat, lon, t).map((p, i) => p - m[i])); return [dot(v, x), dot(v, z), dot(v, n)];
}
const off = [];
for (const set of sets) for (let i = 0; i < set.length; i++) for (let j = i + 1; j < set.length; j++) {
  const right = Math.acos(dot(facing(shots[set[i]]), facing(shots[set[j]]))) * 180 / Math.PI, got = M.compare(load(set[i]), load(set[j])).angle; off.push(got - right);
  console.log(`${set[i]} and ${set[j]}`.padEnd(20), `right ${right.toFixed(2)}  measured ${got.toFixed(2)}  off by ${(got - right).toFixed(2)} degrees`);
}
const typical = Math.sqrt(off.reduce((s, x) => s + x * x, 0) / off.length); console.log(`typical error ${typical.toFixed(2)} degrees, worst ${Math.max(...off.map(Math.abs)).toFixed(2)}`);
module.exports = { typical, worst: Math.max(...off.map(Math.abs)) };
