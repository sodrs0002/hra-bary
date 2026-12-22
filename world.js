// Mapa: terén, překážky a rozmístění. g louka, d cesta, c dlažba, w voda, b most, y pole
const W = 72, H = 22;
const terr = [], block = [], things = [];
for (let y = 0; y < H; y++) { terr.push(Array(W).fill("g")); block.push(Array(W).fill(0)); }
const START = [3, 10], GOAL = [69, 11];
const GATES = [[15, 10], [32, 9], [47, 15], [58, 11]];
const BOOKS = [
  [[6, 4], [12, 5], [10, 16]],
  [[20, 3], [28, 4], [24, 14]],
  [[38, 5], [44, 10], [37, 16]],
  [[52, 18], [56, 14], [51, 8], [55, 5]]
];
const PITCH = [66, 13, 4, 3]; // fotbalové hřiště
const COFFEE = [[8, 18], [18, 19], [30, 19], [41, 20], [40, 4], [61, 13], [50, 12]];

{
  const fill = (x0, y0, x1, y1, t, b = 0) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { terr[y][x] = t; block[y][x] = b; } };
  const put = (type, x, y, w, h, extra) => { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) block[j][i] = 1; things.push({ type, x, y, w, h, ...extra }); };
  const road = pts => {
    for (let i = 0; i + 1 < pts.length; i++) {
      let [x, y] = pts[i]; const [u, v] = pts[i + 1];
      for (;;) { if (terr[y][x] !== "w") terr[y][x] = "d"; if (x === u && y === v) break; if (x !== u) x += Math.sign(u - x); else y += Math.sign(v - y); }
    }
  };
  // řeka, město, kanály
  fill(15, 0, 16, 21, "w", 1);
  fill(17, 0, 45, 21, "c");
  fill(31, 0, 33, 21, "w", 1); fill(46, 0, 48, 21, "w", 1);
  fill(15, 10, 16, 10, "b"); fill(31, 9, 33, 9, "b"); fill(46, 15, 48, 15, "b");
  for (let x = 17; x < 46; x++) if (terr[21][x] === "c") block[21][x] = 1;
  for (let x = 34; x < 46; x++) block[0][x] = 1;
  // Staré město
  let seed = 1;
  const row = (x, y, n, kind) => { for (let i = 0; i < n; i++) things.push({ type: kind, x: x + i * 4 / n, y, w: 4 / n, h: 3, seed: seed++ }); for (let j = y; j < y + 3; j++) for (let i = x; i < x + 4; i++) block[j][i] = 1; };
  for (const y of [0, 5, 16]) row(19, y, 3, "house");
  for (const y of [0, 11, 16]) row(25, y, 3, "house");
  put("townhall", 25, 5, 4, 3); put("church", 19, 11, 4, 3);
  put("fountain", 21, 9, 1, 1); put("crane", 29, 12, 2, 1);
  put("tower", 17, 8, 1, 1); put("tower", 17, 12, 1, 1);
  // Druhá část města
  for (const y of [1, 12]) row(36, y, 2, "granary");
  row(36, 6, 3, "house"); row(36, 17, 3, "house");
  const row3 = (y, n, kind) => { for (let i = 0; i < n; i++) things.push({ type: kind, x: 42 + i * 3 / n, y, w: 3 / n, h: 3, seed: seed++ }); for (let j = y; j < y + 3; j++) for (let i = 42; i < 45; i++) block[j][i] = 1; };
  row3(1, 2, "house"); row3(12, 2, "house"); row3(17, 1, "granary");
  put("site", 42, 6, 3, 3);
  things.push({ type: "ship", x: 31, y: 5, w: 3, h: 1, flag: "#c23b2e" }, { type: "ship", x: 31, y: 16, w: 3, h: 1, flag: "#e8c65a" }, { type: "ship", x: 46, y: 7, w: 3, h: 1, flag: "#2f6db5" });
  // Starý Klíčov a Tlumačov
  put("chapel", 1, 7, 2, 1); put("cottage", 4, 8, 2, 1, { seed: 3 }); put("loghouse", 1, 13, 2, 1); put("cross", 7, 12, 1, 1); put("cottage", 4, 13, 2, 1, { seed: 6 }); put("cavalier", 5, 11, 1, 1);
  // kaple s šesti stěnami na návsi, mlýn na potoce, hřiště a vrch za vsí
  put("hexchapel", 65, 8, 2, 1); put("cross", 67, 9, 1, 1); put("cottage", 61, 8, 2, 1, { seed: 9 }); put("cottage", 69, 8, 2, 1, { seed: 12 }); put("cottage", 67, 5, 2, 1, { seed: 14 }); put("loghouse", 62, 5, 2, 1);
  fill(60, 17, 71, 17, "w", 1); put("mill", 62, 16, 2, 1);
  for (const x of [61, 64, 67, 69]) put("hill", x, 19, 2, 2, { seed: x });
  put("berner", 70, 12, 1, 1);
  fill(7, 7, 9, 8, "y"); fill(2, 16, 5, 18, "w", 1); things.push({ type: "quarry", x: 2, y: 15, w: 4, h: 1.35 }, { type: "cabin", x: 3, y: 17, w: 2, h: .7 }); fill(53, 12, 55, 13, "y");
  road([[3, 10], [14, 10]]); road([[6, 10], [6, 4], [12, 4], [12, 5]]); road([[10, 10], [10, 16]]);
  road([[49, 15], [52, 15], [52, 18]]); road([[52, 15], [52, 11], [69, 11]]); road([[52, 11], [51, 11], [51, 8], [55, 8], [55, 5]]);
  // Kopce před Tlumačovem
  for (const y of [2, 4, 6, 8, 10, 13, 15, 17, 19]) things.push({ type: "hill", x: 58, y: y - 1, w: 2, h: 2, seed: y });
  for (let y = 0; y < H; y++) if (y !== 11) block[y][58] = block[y][59] = 1;
  // Lesy
  const r = rng(77), keep = new Set();
  const near = (x, y, q) => { for (let j = -q; j <= q; j++) for (let i = -q; i <= q; i++) keep.add((x + i) + "," + (y + j)); };
  [START, GOAL, ...BOOKS.flat(), ...COFFEE].forEach(p => near(p[0], p[1], 1)); GATES.forEach(p => near(p[0], p[1], 2));
  for (let y = 13; y <= 15; y++) for (let x = PITCH[0] - 1; x <= PITCH[0] + 4; x++) keep.add(x + "," + y);
  const clump = (x, y) => [[8, 13, 2], [4, 5, 2], [9, 7, 0], [13, 13, 2], [13, 8, 1], [6, 18, 1], [55, 15, 2], [50, 5, 1], [53, 10, 1], [57, 8, 1], [50, 19, 1], [55, 18, 1]].some(c => (x - c[0]) ** 2 + (y - c[1]) ** 2 <= c[2] ** 2 + 1);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (terr[y][x] !== "g" || block[y][x] || keep.has(x + "," + y)) continue;
    const edge = y < 2 || y > 19 || x === 0 || x === W - 1;
    if (edge || clump(x, y) || r() < .045) { block[y][x] = 1; things.push({ type: r() < (x < 20 ? .5 : .3) ? "leaf" : "pine", x, y, w: 1, h: 1, seed: Math.floor(r() * 6), dx: r() * 20 - 10, dy: r() * 12 - 6 }); }
  }
}

// Rodinky: ve Starém Klíčově se loučí, v Tlumačově vítají.
for (const [family, x, y, h] of [["klicov", 1, 11, 1.45], ["tlumacov", 64, 10, .85]]) {
  for (let j = y; j < y + h; j++) for (let i = x; i < x + 4; i++) block[j][i] = 1;
  things.push({ type: "family", family, x, y, w: 4, h });
}

// Úkryty navíc: keře v trávě a bedny ve městě. Nesmějí prodloužit žádnou cestu.
{
  const r = rng(2024), stops = [START, ...BOOKS.flat(), ...COFFEE, ...GATES, GOAL], open = () => false;
  const legs = [[START, ...BOOKS[0], GATES[0]], [GATES[0], ...BOOKS[1], GATES[1]], [GATES[1], ...BOOKS[2], GATES[2]], [GATES[2], ...BOOKS[3], GATES[3]], [GATES[3], GOAL]];
  const lengths = () => [...legs.flatMap(l => l.flatMap(a => l.map(b => a === b ? 0 : findPath(a, b, open)?.length ?? -1))), ...COFFEE.map(c => findPath(START, c, open)?.length ?? -1)].join();
  const before = lengths(), onRoad = (x, y) => { for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) if ("dc".includes(terr[y + j]?.[x + i] ?? "-")) return true; };
  const hide = (type, ground, count, x0, x1) => {
    for (let n = 0, tries = 0; n < count && tries < 200; tries++) {
      const x = x0 + Math.floor(r() * (x1 - x0)), y = 2 + Math.floor(r() * (H - 5));
      if (terr[y][x] !== ground || block[y][x] || block[y + 1][x] || !onRoad(x, y) || stops.some(p => Math.abs(p[0] - x) < 2 && Math.abs(p[1] - y) < 2)) continue;
      if (things.some(t => (t.type === "bush" || t.type === "crates") && Math.hypot(t.x - x, t.y - y) < 4)) continue;
      block[y][x] = 1; if (lengths() !== before) { block[y][x] = 0; continue; }
      things.push({ type, x, y, w: 1, h: 1, seed: Math.floor(r() * 6) }); n++;
    }
  };
  hide("bush", "g", 5, 1, 15); hide("crates", "c", 4, 17, 31); hide("crates", "c", 4, 34, 46); hide("bush", "g", 5, 49, 58); hide("bush", "g", 3, 60, 71);
}

// Nejkratší cesta osmi směry; každý krok stojí 1, šikmo se neřeže roh.
function findPath(from, to, closed) {
  const key = (x, y) => y * W + x, prev = new Map([[key(...from), null]]), q = [from];
  const free = (x, y) => x >= 0 && y >= 0 && x < W && y < H && !block[y][x] && ((x === to[0] && y === to[1]) || !closed(x, y));
  for (let i = 0; i < q.length; i++) {
    const [x, y] = q[i];
    if (x === to[0] && y === to[1]) { const p = []; for (let c = q[i]; c; c = prev.get(key(...c))) p.push(c); return p.reverse().slice(1); }
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      const u = x + a, v = y + b;
      if (!free(u, v) || prev.has(key(u, v)) || (a && b && (!free(u, y) || !free(x, v)))) continue;
      prev.set(key(u, v), q[i]); q.push([u, v]);
    }
  }
  return null;
}
