// Baarish Run: cross a flooded town, one hop at a time, and arrive with your chappals.
export const COLS = 9, TRIPS = [{ name: 'To the chai stall', rows: 24, say: 'Only a short way. You can see it from here, if it stops raining.' }, { name: 'To school', rows: 45, say: 'The school is open. The school is always open.' }, { name: 'To the office', rows: 75, say: 'The boss is at home and asks where everybody is.' }, { name: 'To Mumbai', rows: Infinity, say: 'Nobody has ever arrived. How far can you come?' }];
export const FLOAT = ['door', 'sofa', 'fridge', 'buffalo'], CARS = ['auto', 'scooter', 'bus', 'cycle'], LEN = { door: 2, sofa: 2, fridge: 2, buffalo: 3, auto: 1, scooter: 1, bus: 2, cycle: 1 }, LOOP = 15;
const rnd = (s, n) => { let t = Math.imul((s ^ (n * 0x9e3779b1)) | 0, 0x85ebca6b); t ^= t >>> 13; t = Math.imul(t, 0xc2b2ae35); return ((t ^ (t >>> 16)) >>> 0) / 4294967296; };
// Row n of the town. The same seed always gives the same town.
export function row(g, n) {
  if (g.map[n]) return g.map[n]; const p = (k) => rnd(g.seed + k * 7919, n + 11), hard = Math.min(1, n / 120), q = { kind: 'path', things: [] };
  if (n > 1 && n < g.rows && n % 7 !== 0) { const u = p(1), was = row(g, n - 1).kind; q.kind = u < 0.36 ? 'road' : u < 0.66 ? 'flood' : u < 0.84 ? 'holes' : 'path'; if (q.kind === 'path' && was === 'path') q.kind = 'road'; }
  if (q.kind === 'road' || q.kind === 'flood') { const l = q.kind === 'road' ? CARS : FLOAT, k = l[Math.floor(p(2) * l.length)], far = q.kind === 'road' ? 5.5 - hard * 1.2 : 4 + hard * 0.7; q.v = (p(3) < 0.5 ? -1 : 1) * (q.kind === 'road' ? 1.5 + p(4) * 1.6 + hard * 1.4 : 0.8 + p(4) * 0.7 + hard * 0.5); const m = Math.max(2, Math.floor(LOOP / (far + LEN[k] - 1))); q.gap = LOOP / m; q.what = k; for (let i = 0; i < m; i++) q.things.push((i + p(5 + i) * 0.3) * q.gap); }
  // One safe way always stays between the holes
  if (q.kind === 'holes') { q.holes = Array.from({ length: COLS }, (_, i) => p(20 + i) < 0.42 + hard * 0.12); const s = Math.floor(p(40) * (COLS - 2)); for (let i = 0; i < 3; i++) q.holes[s + i] = false; }
  if (q.kind === 'path' && n > 2 && n < g.rows) { q.blocks = Array.from({ length: COLS }, (_, i) => p(50 + i) < 0.2); const s = Math.floor(p(70) * (COLS - 2)); for (let i = 0; i < 3; i++) q.blocks[s + i] = false; if (p(80) < 0.3) q.gift = [s + 1, p(81) < 0.5 ? 'chappal' : 'coin']; }
  return (g.map[n] = q);
}
export function walk(trip = 0, seed = Math.floor(Math.random() * 1e9)) { return { trip, seed, rows: TRIPS[trip].rows, map: {}, t: 0, x: 4, n: 0, best: 0, shoes: 2, coins: 0, wet: 0, safe: [4, 0], news: [], over: false, rain: 0 }; }
// Where the things of a row are now: the left end of each one
export const places = (q, t) => q.things.map((x) => (((x + q.v * t) % LOOP) + LOOP) % LOOP - 3);
export const under = (g, q, x, t = g.t) => { const i = places(q, t).findIndex((p) => x + 0.5 > p + 0.12 && x + 0.5 < p + LEN[q.what] - 0.12); return i; };
const splash = (g, why) => { g.shoes--; g.news.push([why, g.x, g.n]); g.wet = 0.7; if (g.shoes <= 0) { g.over = true; g.why = why; return; } [g.x, g.n] = g.safe; };
export function hop(g, dx, dn) {
  if (g.over || g.wet > 0) return false; const n = g.n + dn, x = Math.round(g.x) + dx; if (n < 0 || n < g.best - 6 || x < 0 || x >= COLS) return false; const q = row(g, n); if (q.blocks?.[x]) { g.news.push(['block', x, n]); return false; }
  g.x = x; g.n = n; if (n > g.best) g.best = n; land(g); if (!g.over && g.n >= g.rows) { g.over = true; g.why = 'home'; } return true;
}
function land(g) { const q = row(g, g.n); if (q.kind === 'path') { g.safe = [Math.round(g.x), g.n]; if (q.gift && q.gift[0] === g.x) { if (q.gift[1] === 'coin') g.coins++; else g.shoes = Math.min(3, g.shoes + 1); g.news.push([q.gift[1], g.x, g.n]); q.gift = null; } } if (q.kind === 'holes' && q.holes[g.x]) splash(g, 'hole'); if (q.kind === 'flood') { const i = under(g, q, g.x); if (i < 0) splash(g, 'water'); } if (q.kind === 'road' && under(g, q, g.x) >= 0) splash(g, q.what); }
// The water behind you rises, so you cannot wait for ever
export function step(g, dt) { if (g.over) return g; g.t += dt; g.wet = Math.max(0, g.wet - dt); if (g.wet) return g; const q = row(g, g.n); if (q.kind === 'flood') { g.x += q.v * dt; if (g.x < -0.6 || g.x > COLS - 0.4 || under(g, q, g.x) < 0) splash(g, 'water'); } else if (q.kind === 'road' && under(g, q, g.x) >= 0) splash(g, q.what); return g; }
export const score = (g) => g.best * 10 + g.coins * 25 + (g.why === 'home' ? g.shoes * 100 : 0);
