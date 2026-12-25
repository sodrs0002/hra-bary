{
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => "&#" + c.charCodeAt(0) + ";");
const wait = ms => new Promise(r => setTimeout(r, ms));
const pick = (a, i) => a[i % a.length];
const TE = DATA.enemies, GAIN = 10;
// Vědomosti protivníka: všechny jeho knihy je potřeba přečíst, jinak ho hráč nepřevýší.
let sum = 0;
TE.forEach(t => { if (t.face?.head) { t.img = new Image(); t.img.src = t.face.head; } });
TE.forEach(t => { sum += t.lessons.length * GAIN; t.power = sum - 5; });
const foe = i => i === TE.length - 1 ? "hlavní nepřítel" : "protivník";
const book = (i, j) => i + "-" + j;
const all = TE.flatMap((t, i) => t.lessons.map((l, j) => ({ i, j, id: book(i, j), pos: BOOKS[i][j], ...l })));

/* ---------- stav ---------- */
const KEY = "barbar-bary-3";
const look = DATA.hero.look, heroImg = new Image(); heroImg.src = DATA.hero.face;
const fresh = () => ({ x: START[0], y: START[1], day: 1, en: 7, max: 7, read: [], beat: 0, cups: [], wrong: 0, seen: "", won: false });
let S = fresh(), saved = null;
try { saved = JSON.parse(localStorage.getItem(KEY)); } catch {}
let seen = new Uint8Array(W * H);
const know = () => S.read.length * GAIN;
let preview = false; // náhled závěru, postup se při něm neukládá
function save() {
  if (preview) return;
  S.seen = Array.from(seen).join("");
  try { localStorage.setItem(KEY, JSON.stringify(S)); } catch {}
}

/* ---------- zvuk ---------- */
let ac = null, sound = true;
function tone(f, at, len, type = "triangle", vol = .12) {
  if (!sound || !ac) return;
  const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + at;
  o.type = type; o.frequency.value = f;
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + len);
  o.connect(g).connect(ac.destination); o.start(t); o.stop(t + len);
}
const SFX = {
  step: () => tone(110 + Math.random() * 30, 0, .06, "triangle", .1),
  book: () => [523, 659, 784].forEach((f, i) => tone(f, i * .09, .3)),
  good: () => [587, 880].forEach((f, i) => tone(f, i * .1, .3)),
  whack: () => { tone(900, 0, .05, "square", .06); tone(180, .03, .12, "sawtooth", .1); },
  clang: () => [1240, 1870, 2630].forEach((f, i) => tone(f, i * .01, .5 - i * .1, "triangle", .07)),
  roll: () => [330, 262, 330, 262].forEach((f, i) => tone(f, i * .12, .12, "triangle", .08)),
  pour: () => [120, 104, 126, 98, 116].forEach((f, i) => tone(f, i * .12, .16, "triangle", .08)),
  splash: () => [620, 430, 290, 180, 110].forEach((f, i) => tone(f, i * .05, .2, "sawtooth", .05)),
  bubble: () => [300, 420, 360, 520].forEach((f, i) => tone(f, i * .1, .08, "sine", .1)),
  bad: () => [196, 147].forEach((f, i) => tone(f, i * .14, .3, "sawtooth", .07)),
  woof: () => { tone(150, 0, .12, "sawtooth", .1); tone(120, .2, .14, "sawtooth", .1); tone(420, .5, .07, "square", .05); tone(400, .64, .07, "square", .05); },
  sleep: () => [392, 330, 262, 196].forEach((f, i) => tone(f, i * .28, .6, "sine")),
  duel: () => [147, 147, 220].forEach((f, i) => tone(f, i * .16, .35, "square", .05)),
  win: () => [392, 523, 659, 784, 659, 784, 1047].forEach((f, i) => tone(f, i * .13, .45))
};
addEventListener("pointerdown", () => { if (!ac) try { ac = new AudioContext(); } catch {} ac?.resume(); }, true);

/* ---------- sprity a terén ---------- */
const cache = {};
const get = (k, f) => cache[k] ||= f();
// Rodinky, které mávají hrdince. Dospělí mají hlavy z obrázků, děti jsou jen kreslené.
const FAMILIES = {
  klicov: [
    { src: "tvare/rodina-klicov-1.webp", x: 48, y: 128, size: 74, color: "#7a4a78", legs: "#2f3a52", side: -1 },
    { src: "tvare/rodina-klicov-2.webp", x: 108, y: 124, size: 78, color: "#e4dccb", legs: "#34435f", side: 1 },
    { src: "tvare/rodina-klicov-3.webp", x: 172, y: 124, size: 78, color: "#8b7aa6", legs: "#2b2b38", side: -1 },
    { src: "tvare/rodina-klicov-4.webp", x: 254, y: 128, size: 78, color: "#2f5f9e", legs: "#3b3f4c", side: 1 },
    { x: 76, y: 150, hair: "tails", hairColor: "#e6bf62", color: "#e0607e", legs: "#f3ead6", skirt: true, side: -1 },
    { x: 210, y: 154, hair: "curls", hairColor: "#4a2c1b", color: "#3f9a8c", legs: "#f3ead6", skirt: true, side: 1 }
  ],
  tlumacov: [
    { src: "tvare/rodina-tlumacov-1.webp", x: 48, y: 156, size: 72, color: "#5a5d66", legs: "#23242b", side: -1 },
    { src: "tvare/rodina-tlumacov-3.webp", x: 106, y: 150, size: 80, color: "#9db9de", legs: "#34435f", side: -1 },
    { src: "tvare/rodina-tlumacov-2.webp", x: 164, y: 156, size: 70, color: "#2c2d36", legs: "#3d4a63", side: 1 },
    { src: "tvare/rodina-tlumacov-4.webp", x: 220, y: 150, size: 80, color: "#f0e6da", legs: "#5b7fae", side: 1 },
    { src: "tvare/rodina-tlumacov-5.webp", x: 272, y: 156, size: 77, color: "#33363f", legs: "#4a6a9a", skin: "#dfac79", side: 1 }
  ]
};
for (const m of Object.values(FAMILIES).flat()) if (m.src) { m.head = new Image(); m.head.src = m.src; }
function familySprite(id) {
  // Bez předlohy (děti) se kreslí hned, ostatní až po načtení hlavy.
  const list = FAMILIES[id].filter(m => !m.src || m.head.naturalWidth), n = Math.floor(performance.now() / 90) % 8;
  return get("fam" + id + list.length + "-" + n, () => wavingGroup(list, n / 8, 348, 172));
}
function spriteOf(o) {
  const s = o.seed;
  if (o.type === "family") return familySprite(o.family);
  if (o.type === "cavalier") { const w = Math.floor(performance.now() / 150) % 2; return get("cav" + w, () => cavalier(w)); }
  if (o.type === "berner") { const w = Math.floor(performance.now() / 170) % 2; return get("bern" + w, () => berner(w)); }
  switch (o.type) {
    case "house": return get("h" + s, () => townhouse(s, Math.round(o.w * T) - 1));
    case "granary": return get("g" + s, () => granary(s, Math.round(o.w * T) - 4));
    case "cottage": return get("c" + s, () => cottage(s));
    case "pine": return get("p" + s, () => pine(s));
    case "leaf": return get("l" + s, () => leaf(s));
    case "bush": return get("k" + s, () => bush(s));
    case "crates": return get("crates", crates);
    case "hill": return get("m" + s, () => hill(s));
    case "ship": return get("s" + o.flag, () => ship(o.flag));
    default: return get(o.type, { townhall, church, crane, chapel, fountain, tower: towerSprite, site, loghouse, hexchapel, cross: crossSprite, mill, quarry, cabin }[o.type]);
  }
}
function buildTerrain() {
  const q = 2, w = W * T / q, h = H * T / q, small = document.createElement("canvas");
  small.width = w; small.height = h;
  const sg = small.getContext("2d"), im = sg.createImageData(w, h), px = im.data;
  const r = rng(5), N = 256, lat = new Float32Array(N * N).map(() => r());
  const noise = (x, y) => {
    const a = Math.floor(x), b = Math.floor(y), u = x - a, v = y - b, m = N - 1;
    const p = lat[(b & m) * N + (a & m)], s = lat[(b & m) * N + ((a + 1) & m)], t = lat[((b + 1) & m) * N + (a & m)], z = lat[((b + 1) & m) * N + ((a + 1) & m)];
    const f = u * u * (3 - 2 * u), e = v * v * (3 - 2 * v);
    return (p + (s - p) * f) * (1 - e) + (t + (z - t) * f) * e;
  };
  const C = { g: [104, 138, 58], d: [186, 150, 98], c: [172, 158, 142], w: [38, 112, 128], b: [38, 112, 128], y: [214, 178, 78] };
  const ts = T / q;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const tx = Math.floor(x / ts), ty = Math.floor(y / ts);
    let t = terr[ty][tx];
    if (t !== "c" && !(tx > 30 && tx < 49 && (t === "w" || t === "b"))) {
      const X = Math.max(0, Math.min(W - 1, Math.floor((x + (noise(x / 13, y / 13) - .5) * 30) / ts))), Y = Math.max(0, Math.min(H - 1, Math.floor((y + (noise(x / 13 + 90, y / 13) - .5) * 30) / ts)));
      const n = terr[Y][X]; if (n !== "c") t = n;
    }
    const c = C[t], big = noise(x / 40, y / 40) - .5, fine = noise(x / 2.2, y / 2.2) - .5;
    let k = 1 + big * .3 + fine * (t === "w" || t === "b" ? .08 : .26);
    if (t === "w" || t === "b") k += (noise(x / 16, y / 5) - .5) * .28;
    if (t === "y") k += Math.sin((x + y * .4) * .9) * .1;
    const i = (y * w + x) * 4;
    px[i] = c[0] * k; px[i + 1] = c[1] * k; px[i + 2] = c[2] * k; px[i + 3] = 255;
  }
  sg.putImageData(im, 0, 0);
  const c = document.createElement("canvas"); c.width = W * T; c.height = H * T;
  const g = c.getContext("2d"); g.drawImage(small, 0, 0, c.width, c.height);
  const at = (x, y) => terr[y]?.[x], wet = t => t === "w" || t === "b";
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const X = x * T, Y = y * T, t = at(x, y);
    if (t === "c") {
      for (let j = 0; j < 5; j++) for (let i = 0; i < 5; i++) { // kočičí hlavy
        const k = r(), sx = X + i * 12.8 + (j % 2 ? 5 : 0), sy = Y + j * 12.8;
        g.fillStyle = `rgba(${k > .5 ? "255,246,226" : "70,52,60"},${.05 + k * .16})`; g.beginPath(); g.roundRect(sx + 1, sy + 1, 11, 10.5, 4); g.fill();
        g.strokeStyle = "rgba(66,48,52,.34)"; g.lineWidth = 1; g.stroke();
      }
      if (at(x, y + 1) !== undefined && wet(at(x, y + 1))) { g.fillStyle = "#d8cdb9"; g.fillRect(X, Y + T - 7, T, 7); }
      for (const [d, ex] of [[-1, X], [1, X + T - 8]]) if (wet(at(x + d, y)) && at(x + d, y) === "w") { g.fillStyle = "#d8cdb9"; g.fillRect(ex, Y, 8, T); g.fillStyle = "rgba(60,40,45,.4)"; g.fillRect(ex, Y, 8, 1.5); g.fillRect(ex, Y + 32, 8, 1.5); }
    }
    if (wet(t) && at(x - 1, y) === "c") { g.fillStyle = "rgba(12,34,48,.5)"; g.fillRect(X, Y, 13, T); }
    if (wet(t) && at(x + 1, y) === "c") { g.fillStyle = "rgba(160,220,220,.28)"; g.fillRect(X + T - 6, Y, 6, T); }
    if (t === "g") for (let i = 0; i < 5; i++) {
      const u = X + r() * T, v = Y + r() * T, k = r();
      if (k > .93) { g.fillStyle = ["#fff6df", "#e2503f", "#f4c542"][Math.floor(r() * 3)]; for (let n = 0; n < 4; n++) g.fillRect(u + r() * 14, v + r() * 10, 3, 3); }
      else { g.strokeStyle = k > .5 ? "rgba(168,190,86,.7)" : "rgba(48,80,34,.55)"; g.lineWidth = 1.4; g.beginPath(); g.moveTo(u - 3, v - 5); g.lineTo(u, v); g.lineTo(u + 1, v - 7); g.moveTo(u, v); g.lineTo(u + 4, v - 4); g.stroke(); }
    }
  }
  for (const [x0, x1, y] of [[15, 16, 10], [31, 33, 9], [46, 48, 15]]) { // mosty
    const X = x0 * T - 14, w = (x1 - x0 + 1) * T + 28, Y = y * T;
    g.fillStyle = "rgba(10,25,38,.5)"; g.fillRect(X + 10, Y + T, w - 20, 18);
    g.fillStyle = "#9b6a42"; g.fillRect(X, Y - 2, w, T + 6);
    for (let i = X; i < X + w; i += 10) { g.fillStyle = r() > .5 ? "rgba(255,225,170,.16)" : "rgba(50,20,10,.18)"; g.fillRect(i, Y - 2, 9, T + 6); g.fillStyle = "rgba(40,18,10,.6)"; g.fillRect(i + 9, Y - 2, 1.5, T + 6); }
    for (const v of [Y - 8, Y + T]) { g.fillStyle = "#4b2a1d"; g.fillRect(X, v, w, 7); g.fillStyle = "#c79a5a"; g.fillRect(X, v, w, 2); for (let i = X; i <= X + w - 8; i += (w - 8) / 4) { g.fillStyle = "#5e3b1f"; g.fillRect(i, v - 7, 8, 16); g.fillStyle = "#e0b13c"; g.fillRect(i, v - 9, 8, 3); } }
  }
  { // hřiště
    const [a, b, w, h] = PITCH, X = a * T, Y = b * T, V = w * T, Z = h * T;
    for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? "rgba(150,196,84,.45)" : "rgba(80,132,52,.45)"; g.fillRect(X + i * V / 8, Y, V / 8, Z); }
    g.strokeStyle = "rgba(255,255,255,.85)"; g.lineWidth = 3; g.strokeRect(X + 5, Y + 5, V - 10, Z - 10); g.beginPath(); g.moveTo(X + V / 2, Y + 5); g.lineTo(X + V / 2, Y + Z - 5); g.moveTo(X + V / 2 + 26, Y + Z / 2); g.arc(X + V / 2, Y + Z / 2, 26, 0, 7); g.stroke();
    g.strokeRect(X + 5, Y + Z / 2 - 38, 34, 76); g.strokeRect(X + V - 39, Y + Z / 2 - 38, 34, 76);
  }
  return c;
}

/* ---------- mapa: kreslení ---------- */
const heroSprite = f => heroImg.naturalWidth ? get("hero" + f, () => figure(look, "", f, heroImg)) : get("hero-" + f, () => figure(look, "", f));
const cv = $("map"), ctx = cv.getContext("2d"), mini = $("mini");
let ground, zoom = 1, vw = 0, vh = 0, cam = { x: 0, y: 0 }, pan = null, hx = 0, hy = 0, face = 1, walking = false, busy = true, path = [], frame = 0, miniBase;
const fog = document.createElement("canvas"); fog.width = W + 2; fog.height = H + 2;
const drawn = things.map(o => ({ o, z: o.dy !== undefined ? (o.y + 1) * T - 12 + o.dy : (o.y + o.h) * T - 4 })).sort((a, b) => a.z - b.z);

/* Zvědavci podél cest: 3 s vykukují, 8 s jsou schovaní. Místa se losují při každém načtení. */
const PEEK = { count: 22, out: 3000, hidden: 8000, ease: 350 };
const peekers = placePeekers();
function placePeekers() {
  const at = new Set(things.flatMap(o => { const l = []; for (let j = 0; j < Math.ceil(o.h); j++) for (let i = 0; i < Math.ceil(o.w); i++) l.push(Math.floor(o.x + i) + "," + (Math.floor(o.y) + j)); return l; }));
  const road = (x, y) => { for (let j = -2; j <= 3; j++) for (let i = -2; i <= 2; i++) { const u = x + i, v = y + j; if ("dcb".includes(terr[v]?.[u] ?? "-") && !block[v][u]) return true; } return false; };
  const taken = (x, y) => at.has(x + "," + y) || stops.some(p => p[0] === x && p[1] === y);
  const spots = [], stops = [...GATES, ...BOOKS.flat(), ...COFFEE, START, GOAL];
  for (const d of drawn) {
    const { type, x, y, w, h } = d.o, bottom = Math.floor(y + h) - 1, left = Math.floor(x), right = Math.ceil(x + w) - 1, cx = x + w / 2 + (d.o.dx || 0) / T;
    if (type === "bush" || type === "crates") { spots.push({ d, x: cx, up: type === "bush" ? 18 : 34 }); continue; }
    if (type === "ship") { spots.push({ d, x: cx, deck: true }); continue; }
    if (!road(Math.floor(x + w / 2), bottom) || bottom > H - 3 || things.some(f => f.type === "family" && x > f.x - 2 && x < f.x + 5 && Math.abs(bottom - f.y) < 3 || ["berner", "cavalier"].includes(f.type) && Math.hypot(x - f.x, bottom - f.y) < 2.5)) continue;
    if (["house", "granary"].includes(type) && y > 1 && !stops.some(p => p[1] >= y - 2 && p[1] < y + 1 && Math.abs(p[0] + .5 - x - w / 2) < 1.6)) spots.push({ d, x: cx, roof: true });
    else if (["pine", "leaf", "cottage", "loghouse", "mill", "tower", "townhall", "church", "chapel"].includes(type) && y > 1)
      for (const side of [-1, 1]) { const u = side < 0 ? left - 1 : right + 1; if (u > 0 && u < W - 1 && terr[bottom][u] !== "w" && !taken(u, bottom) && !taken(u, bottom + 1)) spots.push({ d, x: cx + side * (["pine", "leaf"].includes(type) ? .6 : w / 2), side }); }
  }
  // Mapa se rozdělí na stejně široké pruhy a v každém vykukuje právě jeden zvědavec, co nejblíž středu pruhu.
  const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const faces = shuffle(Array.from({ length: PEEK.count }, (_, i) => i + 1)), used = [], wide = W / PEEK.count;
  for (let i = 0; i < PEEK.count; i++) {
    const mid = (i + .5) * wide, off = s => Math.abs(s.x - mid), free = spots.filter(s => !used.some(u => u.d === s.d));
    const pool = free.filter(s => off(s) <= .8);
    if (free.length) used.push(pool.length ? shuffle(pool)[0] : free.reduce((a, b) => off(b) < off(a) ? b : a));
  }
  const colors = ["#3f6fae", "#b0453a", "#3f7d4e", "#c98a2b", "#6b4f94", "#2f8a8a"];
  return used.map((s, i) => { const img = new Image(); img.src = `tvare/kuk${String(faces[i]).padStart(2, "0")}.webp`; return { ...s, img, id: faces[i], color: colors[faces[i] % colors.length], phase: Math.random() * (PEEK.out + PEEK.hidden) }; });
}
function peekAmount(p, time) { // 0 = schovaný, 1 = celý venku
  const t = (time + p.phase) % (PEEK.out + PEEK.hidden), k = Math.max(0, Math.min(1, t / PEEK.ease, (PEEK.out - t) / PEEK.ease));
  return k * k * (3 - 2 * k);
}
function peekPose(p, x, z, k, time) { // kde má zvědavec nohy a jak je nakloněný
  const wob = Math.sin(time / 380 + p.phase) * .035;
  if (p.deck) return { x, y: z - 12 + (1 - k) * 90, rot: wob };
  if (p.roof) return { x, y: z - spriteOf(p.d.o).ay + 58 + (1 - k) * 90, rot: wob };
  if (p.side) { const reach = ["pine", "leaf"].includes(p.d.o.type) ? 24 : p.d.o.w * T / 2 - 14; return { x: x + p.side * (reach + 14) * k, y: z + (1 - k) * 114, rot: p.side * .16 * k + wob }; }
  return { x, y: z - p.up + (1 - k) * 114, rot: wob };
}
function drawPeeker(p, x, z, k, time) {
  const s = get("kuk" + p.id, () => peeker(p.img, p.color)), at = peekPose(p, x, z, k, time);
  ctx.save();
  if (!p.roof) { ctx.beginPath(); ctx.rect(x - 400, z - 600, 800, p.deck ? 563 : 598); ctx.clip(); } // co klesne pod zem nebo do podpalubí, není vidět
  ctx.translate(at.x, at.y); ctx.rotate(at.rot);
  put(s, 0, 0); ctx.restore();
}
function peekBubble(p, x, z, k, time) { // bublina u pusy, jen když je zvědavec skoro celý venku
  const a = Math.max(0, (k - .6) / .4), at = peekPose(p, x, z, k, time), w = 104, h = 38, up = 50;
  if (!a) return;
  if (!p.say) { // strana, kde bublina nezakryje knihu, kávu ani protivníka a vejde se na mapu
    const free = e => { const u = at.x + e * 84, v = at.y - 74; return u < 60 || u > W * T - 60 ? -1 : Math.min(140, ...[...GATES, ...BOOKS.flat(), ...COFFEE].map(q => Math.hypot(q[0] * T + 32 - u, q[1] * T + 10 - v))) + (e === p.side ? 30 : 0); };
    p.say = free(-1) > free(1) ? -1 : 1;
  }
  const e = p.say;
  ctx.save(); ctx.translate(at.x + Math.sin(at.rot) * up + e * 13, at.y - up); ctx.scale(a, a); ctx.globalAlpha = a;
  ctx.fillStyle = "#fffdf5"; ctx.strokeStyle = "#2b1712"; ctx.lineWidth = 3; ctx.lineJoin = "round";
  const l = e > 0 ? 20 : -20 - w, t = -h - 6;
  ctx.beginPath(); ctx.roundRect(l, t, w, h, 14); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(e * 26, -16); ctx.lineTo(0, 0); ctx.lineTo(e * 44, -8); ctx.stroke(); ctx.fill();
  ctx.beginPath(); ctx.roundRect(l, t, w, h, 14); ctx.fill();
  ctx.fillStyle = "#2b1712"; ctx.font = "700 21px Alegreya, Georgia, serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText("ňuf ňuf", l + w / 2, t + h / 2 + 1);
  ctx.restore();
}

function reveal(x, y) {
  for (let j = -7; j <= 7; j++) for (let i = -7; i <= 7; i++) { const u = x + i, v = y + j; if (u >= 0 && v >= 0 && u < W && v < H && i * i + j * j <= 52) seen[v * W + u] = 1; }
  paintFog();
}
function paintFog() {
  const g = fog.getContext("2d"), im = g.createImageData(W + 2, H + 2);
  for (let y = 0; y < H + 2; y++) for (let x = 0; x < W + 2; x++) {
    const u = Math.max(0, Math.min(W - 1, x - 1)), v = Math.max(0, Math.min(H - 1, y - 1)), i = (y * (W + 2) + x) * 4;
    im.data[i] = 20; im.data[i + 1] = 22; im.data[i + 2] = 40; im.data[i + 3] = seen[v * W + u] ? 0 : 214;
  }
  g.putImageData(im, 0, 0); paintMini();
}
function targets() {
  if (S.beat >= TE.length) return [{ pos: GOAL, goal: true }];
  const left = all.filter(b => b.i === S.beat && !S.read.includes(b.id));
  return left.length ? left : [{ pos: GATES[S.beat], gate: true }];
}
function paintMini() {
  if (!ground) return;
  const g = mini.getContext("2d"); mini.width = W * 8; mini.height = H * 8;
  if (!miniBase) {
    miniBase = document.createElement("canvas"); miniBase.width = W * 8; miniBase.height = H * 8;
    const m = miniBase.getContext("2d"); m.drawImage(ground, 0, 0, W * 8, H * 8);
    for (const o of things) { m.fillStyle = { house: "#c4573d", granary: "#8a4334", pine: "#28532f", leaf: "#5d7a34", hill: "#8c8068", bush: "#4d8a3a", crates: "#8a5a2c", family: "#e0a878" }[o.type] || (o.type === "ship" ? "#fff6df" : "#a9412c"); m.fillRect(o.x * 8, o.y * 8, o.w * 8 - 1, o.h * 8 - 1); }
  }
  g.drawImage(miniBase, 0, 0); g.drawImage(fog, 1, 1, W, H, 0, 0, W * 8, H * 8);
  const dot = (p, c, s) => { g.fillStyle = "#000"; g.fillRect(p[0] * 8 + 4 - s - 2, p[1] * 8 + 4 - s - 2, s * 2 + 4, s * 2 + 4); g.fillStyle = c; g.fillRect(p[0] * 8 + 4 - s, p[1] * 8 + 4 - s, s * 2, s * 2); };
  targets().forEach(t => dot(t.pos, "#ffe48a", 6)); dot([S.x, S.y], "#fff", 7);
  g.strokeStyle = "#fff"; g.lineWidth = 3; g.strokeRect(cam.x / T * 8, cam.y / T * 8, vw / zoom / T * 8, vh / zoom / T * 8);
}
function resize() {
  const r = cv.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1);
  vw = r.width; vh = r.height; cv.width = vw * d; cv.height = vh * d;
  zoom = Math.max(.68, Math.min(1.05, Math.min(vw, vh) / 620), vh / (H * T), vw / (W * T));
}
function clampCam(c) {
  const w = vw / zoom, h = vh / zoom, top = 90 / zoom; // nahoře nechat místo pro panel
  c.x = Math.max(0, Math.min(W * T - w, c.x)); c.y = Math.max(-Math.min(top, 130), Math.min(H * T - h, c.y));
}
function put(s, x, y, a = 1) { ctx.globalAlpha = a; ctx.drawImage(s.c, x - s.ax, y - s.ay, s.w, s.h); ctx.globalAlpha = 1; }
function label(text, x, y) {
  ctx.font = "700 24px 'Grenze Gotisch', Georgia, serif"; ctx.textAlign = "center";
  const w = ctx.measureText(text).width + 24;
  ctx.fillStyle = "#3b1712"; ctx.fillRect(x - w / 2 - 3, y - 25, w + 6, 34); ctx.fillStyle = "#f3e3bd"; ctx.fillRect(x - w / 2, y - 22, w, 28); ctx.fillStyle = "#2b1712"; ctx.fillText(text, x, y);
}
const mid = p => [p[0] * T + T / 2, p[1] * T + T / 2];

function draw(time) {
  requestAnimationFrame(draw);
  if (!ground || !$("title").hidden || !$("duel").hidden || !$("end").hidden) return;
  const d = cv.width / vw, gx = pan ? pan.x : hx - vw / zoom / 2, gy = pan ? pan.y : hy - vh / zoom / 2;
  const to = { x: gx, y: gy }; clampCam(to);
  const k = pan?.drag ? 1 : .14, px = cam.x;
  cam.x += (to.x - cam.x) * k; cam.y += (to.y - cam.y) * k;
  if (Math.abs(cam.x - px) > .5 && frame % 6 === 0) paintMini();
  frame++;
  ctx.setTransform(d, 0, 0, d, 0, 0); ctx.fillStyle = "#1a121a"; ctx.fillRect(0, 0, vw, vh);
  ctx.setTransform(d * zoom, 0, 0, d * zoom, -cam.x * zoom * d, -cam.y * zoom * d);
  const x0 = Math.max(0, cam.x), y0 = Math.max(0, cam.y), w = Math.min(W * T - x0, vw / zoom + 2), h = Math.min(H * T - y0, vh / zoom + 2);
  ctx.drawImage(ground, x0, y0, w, h, x0, y0, w, h);
  // odlesky na vodě
  ctx.fillStyle = "rgba(215,245,240,.5)";
  for (let y = Math.floor(y0 / T); y <= Math.min(H - 1, (y0 + h) / T); y++) for (let x = Math.floor(x0 / T); x <= Math.min(W - 1, (x0 + w) / T); x++)
    if (terr[y][x] === "w") for (let i = 0; i < 2; i++) { const p = time / 1400 + x * 2.3 + y * 1.7 + i * 3, s = Math.sin(p); if (s > .1) ctx.fillRect(x * T + 14 + ((x * 31 + y * 17 + i * 29) % 34) - s * 9, y * T + 12 + i * 28 + Math.cos(p) * 3, s * 18, 2); }
  // naplánovaná cesta
  path.forEach((p, i) => {
    const [x, y] = mid(p), a = i ? path[i - 1] : [S.x, S.y], n = path[i + 1], ok = i < S.en;
    ctx.save(); ctx.translate(x, y); ctx.fillStyle = ok ? "#7ee04a" : "#ff6a4a"; ctx.strokeStyle = "#1d1210"; ctx.lineWidth = 3;
    ctx.beginPath();
    if (n) { ctx.rotate(Math.atan2(n[1] - p[1], n[0] - p[0])); ctx.moveTo(-12, -5); ctx.lineTo(2, -5); ctx.lineTo(2, -13); ctx.lineTo(16, 0); ctx.lineTo(2, 13); ctx.lineTo(2, 5); ctx.lineTo(-12, 5); ctx.closePath(); }
    else { ctx.rotate(Math.PI / 4); ctx.rect(-5, -17, 10, 34); ctx.rect(-17, -5, 34, 10); }
    ctx.stroke(); ctx.fill(); ctx.restore();
  });
  // předměty a postavy podle hloubky
  const talk = [], list = [], bob = Math.sin(time / 420) * 3;
  all.forEach(b => { if (!S.read.includes(b.id) && seen[b.pos[1] * W + b.pos[0]]) { const [x, y] = mid(b.pos); list.push([y + 20, () => { const q = ctx.createRadialGradient(x, y - 14, 4, x, y - 14, 56); q.addColorStop(0, "rgba(255,236,150,.75)"); q.addColorStop(1, "rgba(255,220,110,0)"); ctx.fillStyle = q; ctx.fillRect(x - 60, y - 74, 120, 120); put(get("b" + b.i, () => bookSprite(TE[b.i].color)), x, y + 24 + bob * .4); }]); } });
  COFFEE.forEach((c, i) => { if (!S.cups.includes(i)) { const [x, y] = mid(c); list.push([y + 16, () => put(get("cup", coffeeSprite), x, y + 18)]); } });
  TE.forEach((t, i) => { if (i >= S.beat) { const [x, y] = mid(GATES[i]); list.push([y + 26, () => {
    put(t.img?.naturalWidth ? get("e" + i, () => enemy(t.img, t.face.body)) : get("t" + i, () => figure(t.look, t.color, 0)), x, y + 26 + Math.sin(time / 600 + i) * .8);
    ctx.font = "700 24px 'Grenze Gotisch', Georgia, serif"; ctx.textAlign = "center"; ctx.lineWidth = 5; ctx.strokeStyle = "#1d1210"; ctx.fillStyle = know() > t.power ? "#a6f07a" : "#ffb09a"; ctx.strokeText(t.power, x, y - 96 + bob); ctx.fillText(t.power, x, y - 96 + bob); }]); } });
  list.push([hy + 26, () => { const s = heroSprite(walking ? Math.floor(time / 90) % 4 : 0); ctx.save(); ctx.translate(hx, hy + 26); ctx.scale(face, 1); put(s, 0, walking ? 0 : Math.sin(time / 700)); ctx.restore(); }]);
  { // jezevčík pobíhá po návsi
    const p = time / 2600, x = (68.2 + Math.sin(p) * 1.3) * T, y = 12.75 * T, s = get("dach" + Math.floor(time / 130) % 2, () => dachshund(Math.floor(time / 130) % 2));
    list.push([y, () => { ctx.save(); ctx.translate(x, y); ctx.scale(Math.cos(p) > 0 ? -1 : 1, 1); put(s, 0, 0); ctx.restore(); }]);
  }
  for (const { o, z } of drawn) {
    const cx = (o.x + o.w / 2) * T + (o.dx || 0);
    if (cx < cam.x - 260 || cx > cam.x + w + 260 || z < cam.y - 20 || z > cam.y + h + 470) continue;
    list.push([z, () => { const s = spriteOf(o), sway = o.type === "ship" ? Math.sin(time / 900 + o.x + o.y) * 3 : 0;
      const l = o.type === "house" || o.type === "granary" ? s.ax : s.ax, hide = o.type !== "family" && z > hy + 26 && s.h > 150 && hy > z - s.h + 20 && Math.abs(hx - cx) < l + 10;
      put(s, cx, z + sway, hide ? .5 : 1); }]);
  }
  for (const p of peekers) {
    const { o, z } = p.d, cx = (o.x + o.w / 2) * T + (o.dx || 0), k = peekAmount(p, time);
    if (k > 0 && p.img.naturalWidth && cx > cam.x - 260 && cx < cam.x + w + 260) list.push([p.deck ? z + .5 : z - .5, () => drawPeeker(p, cx, z, k, time)]), talk.push(() => peekBubble(p, cx, z, k, time));
  }
  list.sort((a, b) => a[0] - b[0]).forEach(e => e[1]());
  label("Starý Klíčov", 3.4 * T, 14.72 * T); label("Tlumačov", 62 * T, 7.45 * T);
  talk.forEach(f => f());
  // cílový prapor
  { const [x, y] = mid(GOAL); ctx.fillStyle = "#4b2a1d"; ctx.fillRect(x - 2, y - 60, 5, 80); ctx.fillStyle = "#c23b2e"; ctx.beginPath(); ctx.moveTo(x + 3, y - 60); ctx.quadraticCurveTo(x + 22, y - 66 + bob, x + 44, y - 56); ctx.lineTo(x + 44, y - 30); ctx.quadraticCurveTo(x + 22, y - 40 + bob, x + 3, y - 32); ctx.fill(); }
  ctx.imageSmoothingEnabled = true; ctx.drawImage(fog, -T, -T, (W + 2) * T, (H + 2) * T);
  // ukazatel k nejbližšímu cíli
  if (!busy && !walking) {
    const t = nearest(); const [x, y] = mid(t.pos), a = Math.atan2(y - hy, x - hx);
    if (Math.hypot(x - hx, y - hy) > 2.5 * T) { ctx.save(); ctx.translate(hx + Math.cos(a) * (74 + bob), hy - 10 + Math.sin(a) * (74 + bob)); ctx.rotate(a); poly(ctx, [[20, 0], [-10, -13], [-4, 0], [-10, 13]], "#ffe48a", "#1d1210", 3); ctx.restore(); }
  }
  const say = $("say");
  if (!say.hidden) { const r = say.getBoundingClientRect(), sx = Math.max(6, Math.min(vw - r.width - 6, (hx - cam.x) * zoom - r.width / 2)); say.style.transform = `translate(${sx}px,${Math.max(4, (hy - 104 - cam.y) * zoom - r.height - 12)}px)`; }
}
const nearest = () => targets().reduce((a, b) => Math.hypot(b.pos[0] - S.x, b.pos[1] - S.y) < Math.hypot(a.pos[0] - S.x, a.pos[1] - S.y) ? b : a);

/* ---------- panel ---------- */
function hud() {
  $("day").textContent = S.day; $("know").textContent = know();
  $("energyLabel").textContent = "Energie: " + S.en + (S.en === 1 ? " krok" : S.en > 1 && S.en < 5 ? " kroky" : " kroků");
  $("pips").innerHTML = Array.from({ length: Math.max(S.max, S.en) }, (_, i) => `<i class="${i < S.en ? "on" : ""}"></i>`).join("");
  $("sleepBtn").classList.toggle("now", S.en === 0);
  const t = TE[S.beat];
  if (!t) $("quest").innerHTML = "<b>Cesta je volná</b>Dojdi k praporu v Tlumačově.";
  else {
    const n = all.filter(b => b.i === S.beat && S.read.includes(b.id)).length;
    $("quest").innerHTML = `<b>${esc(t.subject)}: knihy ${n} ze ${t.lessons.length}</b>` + (n < t.lessons.length ? `Pak tě čeká ${foe(S.beat)} ${esc(t.name)}.` : `Máš načteno. Čeká tě ${foe(S.beat)} ${esc(t.name)}.`);
  }
  paintMini();
}
let sayTimer;
function say(text, ms = 3200) { const s = $("say"); s.textContent = text; s.hidden = false; clearTimeout(sayTimer); sayTimer = setTimeout(() => s.hidden = true, ms); }

/* ---------- pohyb ---------- */
const closed = (x, y) => GATES.some((g, i) => i >= S.beat && g[0] === x && g[1] === y) || all.some(b => !S.read.includes(b.id) && b.pos[0] === x && b.pos[1] === y) || !seen[y * W + x];
function plan(x, y) {
  if (x < 0 || y < 0 || x >= W || y >= H || (x === S.x && y === S.y)) { path = []; return; }
  if (!seen[y * W + x]) { path = []; say("Tam ještě nevidím."); return; }
  const last = path[path.length - 1];
  if (last && last[0] === x && last[1] === y) { go(); return; }
  path = findPath([S.x, S.y], [x, y], closed) || [];
  if (!path.length) say("Tudy cesta nevede.");
}
async function go() {
  if (walking || busy || !path.length) return;
  if (!S.en) { say(pick(DATA.hero.tired, S.day)); return; }
  walking = true; pan = null;
  while (path.length && S.en > 0) {
    const [x, y] = path[0], gate = GATES.findIndex((g, i) => i >= S.beat && g[0] === x && g[1] === y);
    if (gate >= 0) { path = []; walking = false; save(); await duel(gate); return; }
    path.shift();
    const [ax, ay] = [hx, hy], [bx, by] = mid([x, y]), t0 = performance.now();
    if (bx !== ax) face = bx > ax ? 1 : -1;
    SFX.step();
    await new Promise(done => { const f = now => { const k = Math.min(1, (now - t0) / 210); hx = ax + (bx - ax) * k; hy = ay + (by - ay) * k; k < 1 ? requestAnimationFrame(f) : done(); }; requestAnimationFrame(f); });
    S.x = x; S.y = y; S.en--; reveal(x, y); hud();
    const b = all.find(b => !S.read.includes(b.id) && b.pos[0] === x && b.pos[1] === y), c = COFFEE.findIndex((c, i) => !S.cups.includes(i) && c[0] === x && c[1] === y);
    if (c >= 0) { S.cups.push(c); S.en += 4; SFX.good(); hud(); say("Káva! O čtyři kroky víc."); }
    if (b) { walking = false; path = []; await readBook(b); break; }
    if (x === GOAL[0] - 4 && S.beat >= TE.length) { say("Haf! Haf! Vítají mě dva psi!"); SFX.woof(); }
    if (x === GOAL[0] && y === GOAL[1]) { walking = false; finish(); return; }
  }
  walking = false; save();
  if (!S.en) say(pick(DATA.hero.tired, S.day), 6000);
}
async function sleep() {
  if (walking || busy) return;
  busy = true; $("say").hidden = true;
  const w = pick(DATA.hero.wake, S.day);
  $("nightDay").textContent = "Dobrou noc"; $("nightText").textContent = pick(DATA.hero.sleep, S.day - 1);
  $("night").hidden = false; SFX.sleep();
  await wait(4500); // noc trvá celkem 6 s
  S.day++; S.en = S.max = w.steps; save(); hud();
  $("nightDay").textContent = "Den " + S.day; $("nightText").textContent = `${w.text} Dnes ujdeš ${w.steps} kroků.`;
  await wait(1500);
  $("night").hidden = true; busy = false;
  if (path.length) go();
}

/* ---------- okna ---------- */
function modal(kicker, title, html, buttons) {
  return new Promise(done => {
    busy = true; $("mKicker").textContent = kicker; $("mTitle").textContent = title; $("mBody").innerHTML = html;
    $("mActions").replaceChildren(...buttons.map(([t, v, cls]) => { const b = document.createElement("button"); b.textContent = t; if (cls) b.className = cls; b.onclick = () => { $("modal").hidden = true; busy = false; cv.focus({ preventScroll: true }); done(v); }; return b; }));
    $("modal").hidden = false; document.querySelector("#modal .sheet").scrollTop = 0; $("mActions").firstChild.focus({ preventScroll: true });
  });
}
async function readBook(b) {
  SFX.book();
  const p = modal(TE[b.i].subject, b.title, `<p>${esc(b.text)}</p>`, [["Přečteno, +" + GAIN + " vědomostí", 1, "wait"]]);
  const btn = $("mActions").firstChild, t0 = performance.now(); // chvilka na čtení, ať se odstavec nepřeskočí
  btn.disabled = true;
  const f = now => { const k = Math.min(1, (now - t0) / 6000); btn.style.setProperty("--p", k * 100 + "%"); if (k < 1) requestAnimationFrame(f); else { btn.disabled = false; btn.classList.remove("wait"); btn.focus({ preventScroll: true }); } };
  requestAnimationFrame(f);
  await p;
  S.read.push(b.id); SFX.good(); hud(); save();
  const left = all.filter(x => x.i === b.i && !S.read.includes(x.id)).length;
  say(left ? "Zase o něco chytřejší." : "Mám načteno. Jdu zkoušet štěstí!");
}
function notes() {
  if (busy || walking) return;
  const html = TE.map((t, i) => { const l = all.filter(b => b.i === i && S.read.includes(b.id)); return l.length ? `<h3>${esc(t.subject)}</h3>` + l.map(b => `<details><summary>${esc(b.title)}</summary><p>${esc(b.text)}</p></details>`).join("") : ""; }).join("");
  const e = TE[S.beat], need = e ? `<p>Máš <b>${know()} vědomostí</b>, ${foe(S.beat)} ${esc(e.name)} jich má ${e.power}. ${know() > e.power ? "Můžeš ho vyzvat." : `Knih k přečtení: ${Math.ceil((e.power + 1 - know()) / GAIN)}, každá ti přidá ${GAIN}.`}</p>` : "";
  return modal("Přečteno " + S.read.length + " z " + all.length, "Zápisník", need + (html || "<p>Zatím je prázdný. Knihy najdeš na mapě, ukazuje k nim žlutá šipka.</p>"), [["Zavřít", 1]]);
}
/* ---------- souboj ---------- */
function scenery(c, sea, seed, village) { // kulisa z domů na nábřeží
  const w = c.width = c.clientWidth * Math.min(2, devicePixelRatio || 1), h = c.height = c.clientHeight * Math.min(2, devicePixelRatio || 1), g = c.getContext("2d");
  const sky = g.createLinearGradient(0, 0, 0, h * .7); sky.addColorStop(0, "#3f8fa8"); sky.addColorStop(.6, "#f0cf9a"); sky.addColorStop(1, "#f3a873"); g.fillStyle = sky; g.fillRect(0, 0, w, h);
  const line = h * .66, s = h * .4 / 250; let x = -20 * s;
  if (village) { // náves v cíli
    const at = (o, u, y, q) => g.drawImage(o.c, u - o.ax * q, y - o.ay * q, o.w * q, o.h * q), q = h / 420;
    g.globalAlpha = .75; for (let i = 0; i * 190 * q < w + 200 * q; i++) at(hill(i + 3), i * 190 * q, line + 6, q * 1.7); g.globalAlpha = 1;
    g.fillStyle = grad(g, 0, line - 10, 0, h, "#86a848", "#3f6b32"); g.fillRect(0, line - 4, w, h);
    g.fillStyle = "#c99f66"; g.beginPath(); g.moveTo(w * .42, line); g.lineTo(w * .52, line); g.lineTo(w * .8, h); g.lineTo(w * .1, h); g.fill();
    at(loghouse(), w * .12, line + h * .05, q * 1.3); at(cottage(9), w * .9, line + h * .05, q * 1.3); at(hexchapel(), w * .5, line + h * .02, q * 1.25); at(leaf(2), w * .28, line + h * .04, q * 1.4); at(pine(4), w * .72, line + h * .04, q * 1.5);
    return;
  }
  const far = [church(), townhall()]; g.globalAlpha = .55; far.forEach((f, i) => g.drawImage(f.c, w * (.12 + i * .5), line - f.h * s * 1.3, f.w * s * 1.3, f.h * s * 1.3)); g.globalAlpha = 1;
  for (let i = 0; i < 5; i++) for (let j = 0; j < 4; j++) oval(g, w * ((i * .23 + .06) % 1) + j * h * .05, h * (.12 + (i % 3) * .07) - (j % 2) * h * .012, h * .05, h * .02, "rgba(255,248,232,.55)");
  for (let i = 0; x < w; i++) { const t = i === 3 ? crane() : i % 4 === 2 ? granary(seed + i, 110) : townhouse(seed + i, 85); g.drawImage(t.c, x, line - t.ay * s, t.w * s, t.h * s); x += (t.w - (i === 3 ? 20 : 48)) * s; }
  if (sea) {
    g.fillStyle = "#d8cdb9"; g.fillRect(0, line - 2, w, h * .02); g.fillStyle = grad(g, 0, line, 0, h, "#2c8494", "#123c50"); g.fillRect(0, line + h * .018, w, h);
    g.fillStyle = "rgba(255,226,170,.4)"; const r = rng(4); for (let i = 0; i < 90; i++) { const y = line + h * .03 + r() * h * .3; g.fillRect(r() * w, y, (y - line) * .5, 2 + (y - line) / 60); }
    const b = ship("#c23b2e"), q = s * 1.25; g.drawImage(b.c, w * .56, line + h * .08 - b.ay * q * .8, b.w * q, b.h * q);
  } else {
    g.fillStyle = grad(g, 0, line, 0, h, "#b8a892", "#75655c"); g.fillRect(0, line - 2, w, h);
    for (let r = 0; r < 9; r++) { const y = line + (h - line) * (r / 9) ** 1.5, st = 26 + r * 22; g.fillStyle = "rgba(50,34,38,.35)"; g.fillRect(0, y, w, 1.5 + r * .3); for (let i = (r % 2) * st / 2; i < w; i += st) g.fillRect(i, y, 1.5 + r * .3, (h - line) * (((r + 1) / 9) ** 1.5 - (r / 9) ** 1.5)); }
    g.fillStyle = "rgba(43,20,28,.28)"; g.fillRect(0, 0, w, h);
  }
}
function portrait(t) {
  const f = t.face; if (!f) return bust(t.look);
  return `<div class="photo" style="aspect-ratio:${f.w}/${f.h}"><img src="${f.src}" alt="${esc(t.name)}"><i class="mouth" style="left:${f.mouth[0] / f.w * 100 - 7}%;top:${f.mouth[1] / f.h * 100 - 3}%"></i></div>`;
}
function tail() { // ocásek bubliny končí přesně u úst
  const m = document.querySelector("#who .mouth"), p = $("tail").firstElementChild; if (!m || $("duel").hidden) return;
  const a = m.getBoundingClientRect(), b = $("bubble").getBoundingClientRect(), cx = a.left + a.width / 2, cy = a.top + a.height / 2;
  if (b.left > cx) { const y = Math.max(b.top + 34, Math.min(b.bottom - 34, cy)), x = a.right + 14; p.setAttribute("d", `M${b.left + 3} ${y - 17}L${x} ${cy}L${b.left + 3} ${y + 17}`); }
  else { const x = Math.min(b.right - 44, cx + a.width * 2.7), e = a.right + 7; p.setAttribute("d", `M${x - 15} ${b.bottom - 3}Q${x - 6} ${cy - 14} ${e} ${cy}Q${x + 12} ${cy + 4} ${x + 17} ${b.bottom - 3}`); }
}
const REPLY = 3500; // čas na přečtení reakce protivníka
let talkTimer;
function speak(text, small) {
  $("bubble").innerHTML = (small ? `<small>${esc(small)}</small>` : "") + esc(text);
  $("who").className = "talk"; clearTimeout(talkTimer); talkTimer = setTimeout(() => $("who").className = "", Math.min(2600, 500 + text.length * 22)); tail();
}
function choose(items, wide) {
  return new Promise(done => { $("answers").replaceChildren(...items.map(([t, v]) => { const b = document.createElement("button"); b.textContent = t; if (wide) b.className = "wide"; b.onclick = () => done([v, b]); return b; })); tail(); if (wide) $("answers").firstChild.focus({ preventScroll: true }); });
}
function closeDuel() { $("duel").hidden = true; busy = false; hud(); cv.focus({ preventScroll: true }); }
async function duel(i) {
  const t = TE[i]; busy = true; SFX.duel(); $("say").hidden = true;
  $("dName").textContent = t.name; $("dSub").textContent = `${i === TE.length - 1 ? "Hlavní nepřítel" : "Protivník " + (i + 1)}: ${t.subject}. Má ${t.power} vědomostí, ty ${know()}.`;
  const dots = n => $("dots").innerHTML = t.lessons.map((_, j) => `<i class="${j < n ? "on" : ""}"></i>`).join("");
  dots(0); $("who").innerHTML = portrait(t); $("answers").replaceChildren(); $("duel").hidden = false; scenery($("scene"), false, i * 10 + 20);
  if (know() <= t.power) {
    speak(t.weak, "Ještě ti chybí: " + all.filter(b => b.i === i && !S.read.includes(b.id)).map(b => b.title).join(", "));
    await choose([["Jdu dočíst knihy", 0]], true); closeDuel(); return;
  }
  speak(t.hello); await choose([["Do toho!", 0]], true);
  for (let j = 0; j < t.lessons.length; j++) {
    const l = t.lessons[j], order = l.a.map((a, n) => [a, n]);
    for (let n = order.length - 1; n > 0; n--) { const m = Math.floor(Math.random() * (n + 1)); [order[n], order[m]] = [order[m], order[n]]; }
    speak(l.q, `Otázka ${j + 1} ze ${t.lessons.length}`);
    await new Promise(done => {
      choose(order); let miss = 0;
      [...$("answers").children].forEach((b, n) => b.onclick = async () => {
        if (order[n][1] === 0) {
          [...$("answers").children].forEach(x => x.disabled = true); b.className = "good"; SFX.good(); dots(j + 1); speak(pick(t.right, j)); await wait(REPLY); done();
        } else {
          const rest = [...$("answers").children].filter(x => !x.disabled && x !== b);
          b.disabled = true; b.className = "bad"; rest.forEach(x => x.disabled = true); S.wrong++; SFX.bad(); $("who").className = ""; $("bubble").classList.remove("shake"); void $("bubble").offsetWidth; $("bubble").classList.add("shake");
          speak(pick(t.wrong, miss++)); await wait(REPLY); await punish(t, S.wrong - 1, SFX);
          rest.forEach(x => x.disabled = false); speak(l.q, "Zkus to znovu.");
        }
      });
    });
  }
  SFX.win(); speak(t.lost); await choose([["Pokračovat v cestě", 0]], true);
  S.beat++; reveal(...GATES[i]); save(); closeDuel();
  say(S.beat < TE.length ? "Další, prosím!" : "Už vidím Tlumačov!");
}

/* ---------- závěr a úvod ---------- */
function finish() {
  busy = true; S ||= fresh(); S.won = true; save(); SFX.win(); $("say").hidden = true; $("end").hidden = false; scenery($("endScene"), false, 40, true);
  $("endText").textContent = DATA.gift.message;
  $("endGift").innerHTML = /^https:\/\//.test(DATA.gift.url) ? `<a href="${esc(DATA.gift.url)}" target="_blank" rel="noopener">Otevřít vánoční dárek</a>` : "<span>Tady bude odkaz na dárek</span>";
  $("endDogs").replaceChildren(berner(1).c, dachshund(0).c);
  const fam = $("endFamily"), g = fam.getContext("2d");
  const wave = () => { if ($("end").hidden) return; g.clearRect(0, 0, fam.width, fam.height); g.drawImage(familySprite("tlumacov").c, 0, 0); setTimeout(wave, 90); };
  wave();
  const n = S.wrong;
  $("endStats").textContent = `Dnů na cestě: ${S.day}. Prospaných nocí: ${S.day - 1}. Vypitých káv: ${S.cups.length}. Chybných odpovědí: ${n}.`;
}
// Kód finalend (z klávesnice nebo jako #finalend za adresou) ukáže závěr kvůli kontrole odkazu.
function showEnding() {
  if (preview) return;
  preview = true; S = { ...(S || fresh()) };
  for (const id of ["title", "duel", "modal", "night"]) $(id).hidden = true;
  finish(); $("againBtn").textContent = "Zpět do hry";
}
function begin(state) {
  S = state; seen = new Uint8Array(W * H); if (S.seen) [...S.seen].forEach((c, i) => seen[i] = +c);
  path = []; pan = null; [hx, hy] = mid([S.x, S.y]); $("title").hidden = $("end").hidden = true; $("face").innerHTML = heroBust(DATA.hero.face);
  resize(); cam.x = hx - vw / zoom / 2; cam.y = hy - vh / zoom / 2; clampCam(cam); reveal(S.x, S.y); hud(); busy = false;
  if (S.won) finish();
}
async function start() {
  begin(fresh()); save();
  const t = TE[0], n = t.lessons.length;
  await modal("Starý Klíčov, den první", "Probudila ses. Nebo alespoň ses o to pokusila", "<p>Teď jsi Barbar Bary a tvůj hlavní úkol je se dostat do Tlumačova, kde na tebe čeká odměna. Cestu ale hlídají čtyři nepřátelé.</p><p><b>A pozor!! Velice ráda spíš!</b> Průchod mapou bude o to těžší, protože po pár krocích usneš.</p>", [["Jak je porazím?", 1]]);
  await modal("Jak porazíš nepřátele", "Sbírej vědomosti", `<div class="how"><img alt="" src="${bookSprite(t.color).c.toDataURL()}"><p><b>Každá přečtená kniha ti přidá ${GAIN} vědomostí.</b> Knihy leží na mapě a ukazuje k nim žlutá šipka.</p></div><p>Každý nepřítel má nad hlavou číslo. Do souboje tě pustí, až budeš mít vědomostí víc než on. <span class="no">Červené číslo</span> znamená, že jich musíš ještě pár přečíst, <span class="yes">zelené</span>, že na něj máš.</p><p>První nepřítel má ${t.power} vědomostí. Přečti ${n} knihy, budeš mít ${n * GAIN} a můžeš ho vyzvat. Ptát se bude na to, co v nich stálo.</p>`, [["Rozumím", 1]]);
  await modal("Jak se hýbeš po mapě", "Dva ťuky a jdeš", "<ul><li>Prvním ťuknutím na mapu naplánuješ cestu, druhým na stejné místo vyrazíš. Na počítači můžeš použít i šipky.</li><li>Každý krok tě stojí energii. Když ti dojde, musíš jít spát.</li><li>Káva ti přidá čtyři kroky.</li><li>V Zápisníku si můžeš přečtené knihy projít znovu.</li></ul>", [["Vyrazit", 1]]);
  say("Ještě pět minut… No dobře, jdu.");
}
function titleScreen() {
  $("title").hidden = false; scenery($("poster"), true, 7); $("heroBig").innerHTML = heroBust(DATA.hero.face);
  const cont = saved && (saved.read?.length || saved.day > 1);
  $("tActions").innerHTML = (cont ? '<button id="contBtn">Pokračovat</button>' : "") + `<button id="newBtn"${cont ? ' class="quiet"' : ""}>${cont ? "Nová hra" : "Vyrazit na cestu"}</button>`;
  if (cont) $("contBtn").onclick = () => begin(saved);
  $("newBtn").onclick = start;
}

/* ---------- ovládání ---------- */
let down = null;
cv.addEventListener("pointerdown", e => { if (busy || walking) return; down = { x: e.clientX, y: e.clientY, cx: cam.x, cy: cam.y, id: e.pointerId }; try { cv.setPointerCapture(e.pointerId); } catch {} });
cv.addEventListener("pointermove", e => {
  if (!down || e.pointerId !== down.id) return;
  const dx = e.clientX - down.x, dy = e.clientY - down.y;
  if (pan?.drag || Math.hypot(dx, dy) > 10) { pan = { x: down.cx - dx / zoom, y: down.cy - dy / zoom, drag: true }; clampCam(pan); }
});
cv.addEventListener("pointerup", e => {
  if (!down) return;
  const moved = pan?.drag; down = null;
  if (moved) { pan.drag = false; paintMini(); return; }
  const r = cv.getBoundingClientRect(); plan(Math.floor(((e.clientX - r.left) / zoom + cam.x) / T), Math.floor(((e.clientY - r.top) / zoom + cam.y) / T));
});
cv.addEventListener("pointercancel", () => { down = null; if (pan) pan.drag = false; });
mini.addEventListener("click", e => { if (busy || walking) return; const r = mini.getBoundingClientRect(); pan = { x: (e.clientX - r.left) / r.width * W * T - vw / zoom / 2, y: (e.clientY - r.top) / r.height * H * T - vh / zoom / 2 }; clampCam(pan); });
addEventListener("keydown", e => {
  const m = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[e.key];
  if (!m || busy || walking) return;
  e.preventDefault(); const x = S.x + m[0], y = S.y + m[1]; if (block[y]?.[x] !== 0) return; path = [[x, y]]; go();
});
let typed = "";
addEventListener("keydown", e => { if (e.key.length === 1) { typed = (typed + e.key.toLowerCase()).slice(-8); if (typed === "finalend") showEnding(); } });
const checkHash = () => { if (location.hash.toLowerCase() === "#finalend") showEnding(); };
addEventListener("hashchange", checkHash);
$("sleepBtn").onclick = sleep; $("notesBtn").onclick = notes;
$("soundBtn").onclick = () => { sound = !sound; $("soundBtn").textContent = sound ? "Zvuk zapnutý" : "Zvuk vypnutý"; $("soundBtn").setAttribute("aria-pressed", sound); };
$("againBtn").onclick = () => {
  if (preview) { history.replaceState(null, "", location.pathname + location.search); location.reload(); return; }
  $("end").hidden = true; saved = null; start(); };
addEventListener("resize", () => { resize(); if (!$("title").hidden) scenery($("poster"), true, 7); if (!$("duel").hidden) { scenery($("scene"), false, S.beat * 10 + 20); tail(); } if (!$("end").hidden) scenery($("endScene"), false, 40, true); });

titleScreen(); checkHash();
setTimeout(() => { ground = buildTerrain(); resize(); requestAnimationFrame(draw); }, 30);
}
