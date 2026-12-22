// Kreslení: všechny objekty na mapě a portréty postav.
const T = 64;

function rng(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function shade(hex, k) { // k < 0 tmavší, k > 0 světlejší
  const n = parseInt(hex.slice(1), 16), to = k < 0 ? 0 : 255, a = Math.abs(k);
  return "rgb(" + [n >> 16, (n >> 8) & 255, n & 255].map(v => Math.round(v + (to - v) * a)).join(",") + ")";
}

// Sprite: plátno s kotvou (ax, ay) = bod, který stojí na zemi.
function sprite(w, h, ax, ay, draw) {
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  const g = c.getContext("2d");
  g.lineJoin = "round";
  draw(g);
  return { c, ax, ay, w, h };
}
function poly(g, pts, fill, stroke, lw = 1.5) {
  g.beginPath();
  pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]));
  g.closePath();
  if (fill) { g.fillStyle = fill; g.fill(); }
  if (stroke) { g.strokeStyle = stroke; g.lineWidth = lw; g.stroke(); }
}
function box(g, x, y, w, h, fill) { g.fillStyle = fill; g.fillRect(x, y, w, h); }
function oval(g, x, y, rx, ry, fill) { g.fillStyle = fill; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 7); g.fill(); }
function grad(g, x0, y0, x1, y1, a, b) {
  const q = g.createLinearGradient(x0, y0, x1, y1);
  q.addColorStop(0, a); q.addColorStop(1, b);
  return q;
}
function groundShadow(g, x, y, w, len) {
  poly(g, [[x, y], [x + w, y], [x + w + len, y - len * .55], [x + len, y - len * .55]], "rgba(25,18,30,.32)");
}
function bricks(g, x, y, w, h, color) {
  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
  g.strokeStyle = color; g.lineWidth = 1; g.beginPath();
  for (let r = 0, yy = y; yy < y + h; yy += 5, r++) {
    g.moveTo(x, yy + .5); g.lineTo(x + w, yy + .5);
    for (let xx = x + (r % 2 ? 4 : 9); xx < x + w; xx += 10) { g.moveTo(xx + .5, yy); g.lineTo(xx + .5, yy + 5); }
  }
  g.stroke(); g.restore();
}
function win(g, x, y, w, h, lit) {
  box(g, x - 2, y - 2, w + 4, h + 4, "#f3ead6");
  box(g, x, y, w, h, grad(g, x, y, x + w, y + h, lit ? "#ffe39a" : "#6d95ad", lit ? "#e2983a" : "#22384c"));
  box(g, x + w / 2 - .7, y, 1.4, h, "#f3ead6"); box(g, x, y + h * .4, w, 1.4, "#f3ead6");
  box(g, x - 3, y + h + 2, w + 6, 2, "rgba(40,20,20,.45)");
}

// Měšťanský dům: úzká fasáda, ozdobný štít, střecha ubíhá dozadu.
function townhouse(seed, wide) {
  const r = rng(seed), W = wide || 85, H = 252, base = H - 4, x0 = 4;
  const col = ["#d98a5b", "#e3bf74", "#8fae8b", "#c4685a", "#93a9c4", "#ead9b4", "#b9808f", "#cf9f4a", "#7f9aa0"][Math.floor(r() * 9)];
  const floors = 3 + (r() > .45 ? 1 : 0), fh = 31, eave = base - 30 - floors * fh, apex = eave - 50, back = 44;
  const kind = Math.floor(r() * 3), mid = x0 + W / 2, dark = shade(col, -.42);
  return sprite(W + 44, H, x0 + W / 2, base, g => {
    groundShadow(g, x0 + W - 12, base, 12, 38);
    poly(g, [[x0, eave], [mid, apex + 8], [mid, apex + 8 - back], [x0, eave - back]], grad(g, x0, 0, mid, 0, "#c9573a", "#a9412c"));
    poly(g, [[x0 + W, eave], [mid, apex + 8], [mid, apex + 8 - back], [x0 + W, eave - back]], grad(g, mid, 0, x0 + W, 0, "#8a3124", "#6d251d"));
    g.strokeStyle = "rgba(60,15,10,.35)"; g.lineWidth = 1;
    for (let i = 1; i < 7; i++) { const d = i * back / 7; g.beginPath(); g.moveTo(x0, eave - d); g.lineTo(mid, apex + 8 - d); g.lineTo(x0 + W, eave - d); g.stroke(); }
    // štít
    const s = [];
    if (kind === 0) { // stupňovitý
      const n = 4, sw = W / 2 / n, sh = (eave - apex) / n;
      for (let i = 0; i < n; i++) s.push([x0 + i * sw, eave - i * sh], [x0 + i * sw, eave - (i + 1) * sh]);
      const m = s.map(p => [2 * mid - p[0], p[1]]).reverse();
      s.push(...m);
    } else if (kind === 1) { // volutový
      for (let i = 0; i <= 20; i++) { const t = i / 20; s.push([x0 + W / 2 * (t * .78 + .1 * Math.sin(t * 12.5)), eave - (eave - apex) * t]); }
      s.push(...s.map(p => [2 * mid - p[0], p[1]]).reverse());
    } else s.push([x0, eave], [x0, eave - 8], [mid - 9, apex + 6], [mid - 9, apex - 4], [mid + 9, apex - 4], [mid + 9, apex + 6], [x0 + W, eave - 8], [x0 + W, eave]);
    const f = grad(g, x0, 0, x0 + W, 0, shade(col, .16), shade(col, -.2));
    poly(g, s, f, "#f3ead6", 3); poly(g, s, null, dark, 1);
    box(g, x0, eave, W, base - eave, f);
    oval(g, mid, eave - 20, 6, 7, "#f3ead6"); oval(g, mid, eave - 20, 4, 5, "#2b3f50");
    if (kind) { box(g, mid - 1.5, apex - 14, 3, 12, "#c9a544"); oval(g, mid, apex - 15, 4, 4, "#f0cf6a"); }
    box(g, x0 - 2, eave - 2, W + 4, 5, "#f3ead6"); box(g, x0 - 2, eave + 3, W + 4, 2, "rgba(40,20,20,.35)");
    const cols = 3, cw = W / cols;
    for (let i = 0; i < floors; i++) for (let j = 0; j < cols; j++)
      win(g, x0 + j * cw + cw / 2 - 6.5, eave + 9 + i * fh, 13, 18, r() > .72);
    // přízemí s předzahrádkou
    box(g, x0, base - 30, W, 30, shade(col, -.3)); box(g, x0, base - 31, W, 3, "#f3ead6");
    const dx = x0 + (r() > .5 ? W * .5 : W * .2);
    box(g, dx - 1, base - 26, 18, 26, "#f3ead6"); box(g, dx + 1.5, base - 23, 13, 23, "#4b2a1d"); oval(g, dx + 12, base - 11, 1.2, 1.2, "#f0cf6a");
    win(g, x0 + (dx > mid - 5 ? 12 : W - 30), base - 23, 18, 12, true);
    box(g, dx - 4, base - 3, 24, 4, "#cfc4b2");
    box(g, x0 + W - 3, eave, 3, base - eave, "rgba(30,10,20,.25)");
    g.strokeStyle = "rgba(45,20,20,.6)"; g.lineWidth = 1; g.strokeRect(x0 + .5, eave + .5, W - 1, base - eave - 1);
  });
}

// Cihlový sklad.
function granary(seed, W) {
  const r = rng(seed), H = 246, base = H - 4, x0 = 4, eave = base - 122, apex = eave - 66, mid = x0 + W / 2;
  const col = ["#9c4a37", "#8a4334", "#a9573c"][Math.floor(r() * 3)];
  return sprite(W + 44, H, mid, base, g => {
    groundShadow(g, x0 + W - 12, base, 12, 38);
    poly(g, [[x0, eave], [mid, apex], [mid, apex - 40], [x0, eave - 40]], "#7d5a48");
    poly(g, [[x0 + W, eave], [mid, apex], [mid, apex - 40], [x0 + W, eave - 40]], "#573b31");
    const f = grad(g, x0, 0, x0 + W, 0, shade(col, .14), shade(col, -.24));
    const face = [[x0, base], [x0, eave], [mid, apex], [x0 + W, eave], [x0 + W, base]];
    poly(g, face, f);
    g.save(); g.beginPath(); face.forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p)); g.clip();
    bricks(g, x0, apex, W, base - apex, "rgba(50,15,10,.28)");
    g.fillStyle = "#4a2f22"; for (let y = eave; y < base - 20; y += 34) g.fillRect(x0, y, W, 3);
    g.restore();
    poly(g, face, null, "#3b1a14", 2);
    for (let i = 0; i < 3; i++) for (const j of [.2, .8]) {
      const x = x0 + W * j - 7, y = eave + 9 + i * 34;
      box(g, x - 2, y - 2, 18, 20, "#d8c39c"); box(g, x, y, 14, 16, r() > .6 ? "#e9ab4b" : "#2a2f3a"); box(g, x - 6, y - 1, 5, 18, "#3f6b52"); box(g, x + 15, y - 1, 5, 18, "#2f5440");
    }
    for (let i = 0; i < 3; i++) box(g, mid - 9, eave + 5 + i * 34, 18, 25, "#4b2a1d");
    box(g, mid - 11, base - 28, 22, 28, "#2c1a14"); box(g, mid - 3, apex + 10, 6, 14, "#2c1a14");
    box(g, mid - 2, apex + 6, 26, 5, "#6b452c"); g.strokeStyle = "#d9c48f"; g.lineWidth = 1.5; g.beginPath(); g.moveTo(mid + 22, apex + 10); g.lineTo(mid + 22, eave + 24); g.stroke(); box(g, mid + 16, eave + 22, 12, 12, "#c79a5a");
  });
}

function townhall() {
  return sprite(300, 460, 128, 454, g => {
    const b = 454, br = "#b0573d";
    groundShadow(g, 238, b, 14, 44);
    poly(g, [[4, b - 128], [252, b - 128], [252, b - 186], [4, b - 186]], grad(g, 0, b - 186, 0, b - 128, "#7d2f24", "#b34a33"));
    box(g, 4, b - 132, 248, 132, grad(g, 0, 0, 252, 0, shade(br, .14), shade(br, -.22))); bricks(g, 4, b - 132, 248, 132, "rgba(60,15,10,.22)");
    box(g, 2, b - 134, 252, 5, "#f3ead6");
    for (let i = 0; i < 7; i++) if (i !== 3) { for (const y of [118, 74]) win(g, 18 + i * 34, b - y, 15, 28, i % 3 === 1); box(g, 16 + i * 34, b - 28, 19, 28, "#3a1c16"); }
    const x = 98, w = 60;
    box(g, x, b - 292, w, 292, grad(g, x, 0, x + w, 0, shade(br, .22), shade(br, -.32))); bricks(g, x, b - 292, w, 292, "rgba(60,15,10,.22)");
    for (const y of [250, 196, 142]) { win(g, x + 12, b - y, 11, 32); win(g, x + 37, b - y, 11, 32); }
    oval(g, 128, b - 272, 14, 14, "#e8c65a"); oval(g, 128, b - 272, 11, 11, "#23384f"); g.strokeStyle = "#f7e7b0"; g.lineWidth = 2; g.beginPath(); g.moveTo(128, b - 280); g.lineTo(128, b - 272); g.lineTo(134, b - 268); g.stroke();
    box(g, x - 4, b - 296, w + 8, 7, "#f3ead6");
    for (const q of [x, x + w - 8]) poly(g, [[q, b - 296], [q + 4, b - 324], [q + 8, b - 296]], "#5f9c86");
    const cu = grad(g, x, 0, x + w, 0, "#93cfb4", "#3b7564");
    poly(g, [[106, b - 296], [150, b - 296], [140, b - 326], [116, b - 326]], cu, "#2b5a4c");
    box(g, 118, b - 350, 20, 25, "#4f8d79"); box(g, 121, b - 346, 5, 18, "#17342e"); box(g, 130, b - 346, 5, 18, "#17342e");
    poly(g, [[114, b - 350], [142, b - 350], [130, b - 372], [128, b - 430], [126, b - 372]], cu, "#2b5a4c");
    oval(g, 128, b - 434, 4, 5, "#f7d564"); box(g, 127, b - 446, 2, 12, "#f7d564");
    box(g, 112, b - 40, 32, 40, "#f3ead6"); box(g, 116, b - 36, 24, 36, "#4b2a1d");
    box(g, 106, b - 5, 44, 6, "#cfc4b2");
  });
}

function church() {
  return sprite(310, 400, 128, 394, g => {
    const b = 394, br = "#a24e39";
    groundShadow(g, 238, b, 14, 44);
    poly(g, [[70, b - 130], [252, b - 130], [240, b - 212], [82, b - 212]], grad(g, 0, b - 212, 0, b - 130, "#7a2c22", "#b84c34"));
    box(g, 70, b - 134, 182, 134, grad(g, 70, 0, 252, 0, shade(br, .1), shade(br, -.24))); bricks(g, 70, b - 134, 182, 134, "rgba(60,15,10,.22)");
    for (let i = 0; i < 4; i++) {
      const x = 98 + i * 40;
      g.fillStyle = "#f3ead6"; g.beginPath(); g.moveTo(x - 2, b - 24); g.lineTo(x - 2, b - 92); g.quadraticCurveTo(x + 9, b - 122, x + 20, b - 92); g.lineTo(x + 20, b - 24); g.fill();
      g.fillStyle = grad(g, x, b - 110, x + 18, b - 24, "#7fb0c9", "#2b3a63"); g.beginPath(); g.moveTo(x, b - 26); g.lineTo(x, b - 91); g.quadraticCurveTo(x + 9, b - 117, x + 18, b - 91); g.lineTo(x + 18, b - 26); g.fill();
      box(g, x + 8, b - 104, 2, 78, "#f3ead6"); box(g, x + 27, b - 120, 6, 120, shade(br, -.35));
    }
    for (const x of [92, 160, 226]) { box(g, x, b - 232, 12, 40, shade(br, -.1)); poly(g, [[x - 2, b - 232], [x + 6, b - 272], [x + 14, b - 232]], "#4f8d79", "#2b5a4c"); }
    box(g, 6, b - 300, 80, 300, grad(g, 6, 0, 86, 0, shade(br, .2), shade(br, -.3))); bricks(g, 6, b - 300, 80, 300, "rgba(60,15,10,.22)");
    for (const y of [270, 200]) for (const x of [18, 39, 60]) { box(g, x, b - y, 13, 46, "#5b261c"); box(g, x + 2, b - y + 3, 9, 42, "#1f1a26"); }
    poly(g, [[4, b - 300], [88, b - 300], [74, b - 328], [18, b - 328]], "#8a3124", "#4a1812");
    for (const x of [4, 76]) poly(g, [[x, b - 300], [x + 6, b - 340], [x + 12, b - 300]], "#5f9c86", "#2b5a4c");
    g.fillStyle = "#f3ead6"; g.beginPath(); g.moveTo(30, b); g.lineTo(30, b - 40); g.quadraticCurveTo(46, b - 72, 62, b - 40); g.lineTo(62, b); g.fill();
    g.fillStyle = "#3a1c16"; g.beginPath(); g.moveTo(34, b); g.lineTo(34, b - 38); g.quadraticCurveTo(46, b - 64, 58, b - 38); g.lineTo(58, b); g.fill();
  });
}

// Dřevěný jeřáb.
function crane() {
  return sprite(240, 330, 84, 324, g => {
    const b = 324;
    groundShadow(g, 132, b, 12, 34);
    for (const x of [6, 104]) {
      box(g, x, b - 190, 50, 190, grad(g, x, 0, x + 50, 0, "#c06a4c", "#6f2f24")); bricks(g, x, b - 190, 50, 190, "rgba(50,15,10,.25)");
      for (const y of [150, 95]) { box(g, x + 19, b - y, 12, 20, "#f3ead6"); box(g, x + 21, b - y + 2, 8, 16, "#1f1a26"); }
      box(g, x - 2, b - 194, 54, 6, "#f3ead6");
    }
    const wd = grad(g, 44, 0, 116, 0, "#6e4a32", "#332016");
    poly(g, [[46, b - 46], [116, b - 46], [116, b - 236], [146, b - 262], [146, b - 290], [40, b - 290], [40, b - 236], [46, b - 226]], wd, "#1e120c", 2);
    g.strokeStyle = "rgba(15,8,5,.5)"; g.lineWidth = 1; for (let x = 52; x < 116; x += 8) { g.beginPath(); g.moveTo(x, b - 46); g.lineTo(x, b - 288); g.stroke(); }
    poly(g, [[34, b - 288], [154, b - 288], [122, b - 322], [62, b - 322]], grad(g, 34, 0, 154, 0, "#c9573a", "#6d251d"), "#4a1812");
    poly(g, [[0, b - 192], [60, b - 192], [44, b - 222], [16, b - 222]], "#a9412c", "#4a1812"); poly(g, [[100, b - 192], [160, b - 192], [144, b - 222], [118, b - 222]], "#86301f", "#4a1812");
    box(g, 60, b - 252, 14, 18, "#e9ab4b"); box(g, 88, b - 252, 14, 18, "#e9ab4b");
    poly(g, [[130, b - 278], [214, b - 262], [214, b - 254], [130, b - 264]], "#4a3020", "#1e120c");
    g.strokeStyle = "#d9c48f"; g.lineWidth = 2; g.beginPath(); g.moveTo(208, b - 256); g.lineTo(208, b - 104); g.stroke();
    box(g, 192, b - 104, 32, 26, "#b98548"); g.strokeStyle = "#5e3b1f"; g.strokeRect(192, b - 104, 32, 26); g.beginPath(); g.moveTo(192, b - 104); g.lineTo(224, b - 78); g.stroke();
    box(g, 58, b - 46, 46, 46, "#241612");
  });
}

function cottage(seed) {
  const r = rng(seed), W = 104;
  return sprite(150, 122, 56, 118, g => {
    const b = 118;
    groundShadow(g, 94, b, 14, 30);
    box(g, 4, b - 46, W, 46, grad(g, 4, 0, 108, 0, "#fbf3df", "#d8c6a4"));
    box(g, 4, b - 7, W, 7, "#8c7c6a");
    poly(g, [[-2, b - 44], [114, b - 44], [100, b - 92], [12, b - 92]], grad(g, 0, b - 92, 0, b - 44, "#a8432e", "#d0684a"), "#5e2117");
    g.strokeStyle = "rgba(70,20,10,.35)"; for (let i = 1; i < 6; i++) { g.beginPath(); g.moveTo(12 - i * 2.4, b - 92 + i * 8); g.lineTo(100 + i * 2.4, b - 92 + i * 8); g.stroke(); }
    box(g, 74, b - 108, 12, 24, "#9c4a37"); box(g, 72, b - 110, 16, 4, "#f3ead6");
    win(g, 16, b - 34, 14, 14, r() > .5); win(g, 78, b - 34, 14, 14, true);
    box(g, 46, b - 34, 18, 34, "#6b452c"); box(g, 48, b - 32, 14, 32, "#3f7d4e");
    for (const x of [12, 74]) { for (let i = 0; i < 5; i++) oval(g, x + 2 + i * 5, b - 13, 3, 3, i % 2 ? "#e2503f" : "#f4c542"); }
  });
}
function chapel() {
  return sprite(150, 210, 60, 204, g => {
    const b = 204;
    groundShadow(g, 98, b, 14, 30);
    box(g, 44, b - 56, 66, 56, grad(g, 44, 0, 110, 0, "#fbf3df", "#cdb994"));
    poly(g, [[40, b - 54], [116, b - 54], [106, b - 96], [50, b - 96]], grad(g, 0, b - 96, 0, b - 54, "#a8432e", "#d0684a"), "#5e2117");
    box(g, 12, b - 104, 40, 104, grad(g, 12, 0, 52, 0, "#fff8e6", "#cdb994")); box(g, 10, b - 107, 44, 5, "#c9a26a");
    g.fillStyle = grad(g, 10, 0, 54, 0, "#c9573a", "#6d251d"); g.beginPath(); g.moveTo(12, b - 107); g.bezierCurveTo(-4, b - 134, 28, b - 140, 29, b - 162); g.lineTo(35, b - 162); g.bezierCurveTo(36, b - 140, 68, b - 134, 52, b - 107); g.fill();
    box(g, 31, b - 186, 2.5, 24, "#f7d564"); box(g, 26, b - 180, 12, 2.5, "#f7d564");
    box(g, 25, b - 92, 14, 22, "#4b3a3a"); box(g, 23, b - 32, 18, 32, "#6b452c");
    win(g, 62, b - 42, 11, 22, true); win(g, 88, b - 42, 11, 22);
  });
}

// Roubená usedlost s polovalbou a pavlačí ve štítu.
function loghouse() {
  return sprite(170, 142, 62, 138, g => {
    const b = 138;
    groundShadow(g, 106, b, 14, 32);
    box(g, 6, b - 10, 112, 10, "#a39a8c"); box(g, 6, b - 48, 112, 40, "#5b3a24");
    for (let y = b - 48; y < b - 10; y += 8) { box(g, 4, y, 116, 6, grad(g, 0, y, 0, y + 6, "#8a5a38", "#4b2d1b")); box(g, 6, y + 6, 112, 2, "#e8dcc2"); }
    for (const x of [16, 38, 86]) win(g, x, b - 38, 12, 14, x > 20);
    box(g, 62, b - 38, 16, 30, "#3b2114"); box(g, 64, b - 36, 12, 28, "#7a4a2c");
    poly(g, [[8, b - 48], [58, b - 48], [44, b - 86], [22, b - 86]], "#7a5030", "#2b1a14"); for (let x = 14; x < 54; x += 6) box(g, x, b - 82, 1.2, 34, "rgba(30,15,8,.5)");
    box(g, 12, b - 62, 42, 4, "#c79a5a"); for (let x = 14; x < 54; x += 6) box(g, x, b - 60, 2, 11, "#c79a5a"); box(g, 27, b - 80, 12, 16, "#24140d");
    poly(g, [[20, b - 84], [46, b - 84], [40, b - 104], [33, b - 108]], "#8c8a88", "#3b3a3c");
    poly(g, [[46, b - 84], [40, b - 104], [33, b - 108], [112, b - 108], [128, b - 44], [58, b - 44]], grad(g, 0, b - 108, 0, b - 44, "#77757a", "#a5a19c"), "#3b3a3c");
    g.strokeStyle = "rgba(40,38,44,.4)"; g.lineWidth = 1; for (let i = 1; i < 7; i++) { const k = i / 7; g.beginPath(); g.moveTo(42 + 16 * k, b - 106 + 62 * k); g.lineTo(112 + 16 * k, b - 108 + 64 * k); g.stroke(); }
    box(g, 84, b - 122, 12, 22, "#9c4a37"); box(g, 82, b - 124, 16, 4, "#f3ead6");
  });
}
// Šestiboká návesní kaple se zvoničkou.
function hexchapel() {
  return sprite(170, 210, 62, 204, g => {
    const b = 204;
    groundShadow(g, 96, b - 4, 14, 34);
    poly(g, [[8, b - 12], [32, b], [32, b - 74], [8, b - 80]], "#fff8e6"); poly(g, [[32, b], [92, b], [92, b - 74], [32, b - 74]], grad(g, 32, 0, 92, 0, "#fbf1d8", "#ecd9b2")); poly(g, [[92, b], [116, b - 12], [116, b - 80], [92, b - 74]], "#c2a982");
    g.strokeStyle = "#fff"; g.lineWidth = 3; for (const x of [32, 92]) { g.beginPath(); g.moveTo(x, b); g.lineTo(x, b - 74); g.stroke(); }
    poly(g, [[4, b - 82], [32, b - 74], [92, b - 74], [120, b - 82], [116, b - 88], [8, b - 88]], "#f3ead6", "#8c7452", 1);
    poly(g, [[2, b - 84], [30, b - 76], [54, b - 124]], "#d0684a", "#5e2117"); poly(g, [[30, b - 76], [94, b - 76], [70, b - 124], [54, b - 124]], "#b84c34", "#5e2117"); poly(g, [[94, b - 76], [122, b - 84], [70, b - 124]], "#7d2f24", "#5e2117");
    box(g, 50, b - 152, 24, 32, grad(g, 50, 0, 74, 0, "#fff8e6", "#cdb994")); g.fillStyle = "#2b2530"; g.beginPath(); g.moveTo(56, b - 124); g.lineTo(56, b - 140); g.arc(62, b - 140, 6, Math.PI, 0); g.lineTo(68, b - 124); g.fill(); oval(g, 62, b - 131, 4, 5, "#e0b13c");
    poly(g, [[46, b - 150], [78, b - 150], [62, b - 182]], grad(g, 46, 0, 78, 0, "#d0684a", "#6d251d"), "#5e2117"); box(g, 61, b - 200, 2.5, 20, "#f7d564"); box(g, 56, b - 194, 12, 2.5, "#f7d564");
    g.fillStyle = "#6b452c"; g.beginPath(); g.moveTo(51, b); g.lineTo(51, b - 34); g.arc(62, b - 34, 11, Math.PI, 0); g.lineTo(73, b); g.fill(); g.strokeStyle = "#8c7452"; g.lineWidth = 2; g.stroke();
    win(g, 15, b - 52, 8, 20, true); win(g, 100, b - 54, 8, 20); box(g, 44, b - 3, 36, 5, "#b8ad9c");
  });
}
function crossSprite() {
  return sprite(60, 92, 26, 86, g => {
    oval(g, 32, 84, 18, 5, "rgba(20,15,25,.35)"); poly(g, [[14, 86], [38, 86], [36, 60], [16, 60]], grad(g, 14, 0, 38, 0, "#d8cdb9", "#8c8172"), "#5a5046", 1); box(g, 12, 57, 28, 5, "#cfc4b2");
    box(g, 24, 14, 5, 44, "#3b3236"); box(g, 13, 25, 27, 5, "#3b3236"); oval(g, 26, 27, 4, 4, "#e0b13c"); for (let i = 0; i < 4; i++) oval(g, 15 + i * 7, 85, 3, 3, i % 2 ? "#e2503f" : "#f4c542");
  });
}
// Mlýn s vodním kolem.
function mill() {
  return sprite(190, 170, 66, 146, g => {
    const b = 146;
    groundShadow(g, 104, b, 14, 32); box(g, 10, b - 70, 108, 70, grad(g, 10, 0, 118, 0, "#fbf3df", "#cdb994")); box(g, 10, b - 16, 108, 16, "#8c8172"); bricks(g, 10, b - 16, 108, 16, "rgba(40,30,30,.35)");
    poly(g, [[4, b - 68], [124, b - 68], [108, b - 120], [20, b - 120]], grad(g, 0, b - 120, 0, b - 68, "#a8432e", "#d0684a"), "#5e2117"); box(g, 50, b - 104, 26, 24, "#f3ead6"); win(g, 57, b - 98, 12, 13, true); poly(g, [[46, b - 102], [80, b - 102], [63, b - 118]], "#8a3124", "#5e2117");
    for (const x of [20, 46, 92]) win(g, x, b - 56, 13, 18, x < 90); box(g, 68, b - 44, 17, 44, "#4b2a1d");
    const cx = 134, cy = b - 22; g.strokeStyle = "#4b2d1b"; g.lineWidth = 7; g.beginPath(); g.arc(cx, cy, 34, 0, 7); g.stroke(); g.strokeStyle = "#8a5a38"; g.lineWidth = 3; g.beginPath(); g.arc(cx, cy, 34, 0, 7); g.stroke();
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + .2; g.lineWidth = 4; g.strokeStyle = "#6b452c"; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(a) * 40, cy + Math.sin(a) * 40); g.stroke(); } oval(g, cx, cy, 6, 6, "#2b1a14");
  });
}
// Zatopený lom: skalní stěna a podvodní pozorovací kabina.
function quarry() {
  return sprite(300, 100, 146, 90, g => {
    const r = rng(8); let x = 2;
    for (let i = 0; x < 268; i++) { const w = 34 + r() * 26, h = 38 + r() * 34; poly(g, [[x, 90], [x + 4, 90 - h * .8], [x + w * .45, 90 - h], [x + w * .5, 90]], "#b9b2a8"); poly(g, [[x + w * .45, 90 - h], [x + w, 90 - h * .75], [x + w + 6, 90], [x + w * .5, 90]], "#77706c"); g.strokeStyle = "rgba(50,42,46,.5)"; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x + 6, 90 - h * .45); g.lineTo(x + w, 90 - h * .38); g.stroke(); x += w * .86; }
    box(g, 4, 86, 280, 4, "rgba(12,34,48,.5)");
  });
}
function cabin() {
  return sprite(150, 80, 70, 60, g => {
    oval(g, 74, 60, 48, 14, "rgba(170,225,225,.4)"); oval(g, 72, 58, 36, 10, "rgba(12,34,48,.55)"); box(g, 46, 24, 50, 34, grad(g, 46, 0, 96, 0, "#f0c43c", "#a8741a")); oval(g, 71, 24, 25, 8, "#f7d564"); oval(g, 71, 24, 11, 4, "#5a4418");
    for (const x of [58, 82]) { oval(g, x, 42, 7, 7, "#5a4418"); oval(g, x, 42, 5, 5, "#8fd0dc"); } g.strokeStyle = "#e8ecef"; g.lineWidth = 2; g.beginPath(); g.moveTo(100, 56); g.lineTo(100, 14); g.moveTo(108, 56); g.lineTo(108, 14); for (let y = 20; y < 56; y += 8) { g.moveTo(100, y); g.lineTo(108, y); } g.stroke();
  });
}
// Bernský salašnický pes, hledí doleva. wag = poloha ocasu.
function berner(wag) {
  return sprite(112, 92, 54, 84, g => {
    const K = "#1d1a1f", R = "#a8551f", w = "#fbf6ea"; g.lineCap = "round";
    oval(g, 58, 83, 40, 7, "rgba(20,15,25,.38)");
    g.strokeStyle = K; g.lineWidth = 13; g.beginPath(); g.moveTo(86, 46); g.quadraticCurveTo(104, 42 - wag * 6, 101, 24 - wag * 8); g.stroke(); oval(g, 101, 21 - wag * 8, 5, 5, w);
    for (const [x, c] of [[46, "#141216"], [80, "#141216"], [36, K], [72, K]]) { box(g, x - 6, 54, 12, 20, c); box(g, x - 6, 66, 12, 9, R); g.fillStyle = w; g.beginPath(); g.roundRect(x - 9, 74, 16, 9, 4); g.fill(); }
    g.fillStyle = grad(g, 0, 28, 0, 66, "#3a343c", K); g.beginPath(); g.ellipse(60, 48, 34, 19, 0, 0, 7); g.fill();
    g.fillStyle = w; g.beginPath(); g.moveTo(24, 40); g.quadraticCurveTo(30, 66, 40, 64); g.quadraticCurveTo(44, 48, 38, 38); g.fill();
    oval(g, 32, 28, 20, 18, K); oval(g, 47, 32, 7, 14, "#0f0d11"); oval(g, 27, 36, 14, 10, R);
    poly(g, [[27, 10], [33, 11], [31, 30], [23, 30]], w); oval(g, 21, 36, 12, 8, w); oval(g, 11, 33, 4.5, 3.6, "#0f0d11");
    oval(g, 24, 24, 2.4, 2.6, "#4b2a12"); oval(g, 23.4, 23.2, .9, .9, "#fff"); oval(g, 25, 18, 3, 2, R);
    g.fillStyle = "#e8657a"; g.beginPath(); g.ellipse(18, 45, 4, 6 + wag, 0, 0, 7); g.fill();
  });
}
// Hnědobílý kavalír s dlouhýma ušima, hledí doleva. wag = 0/1.
function cavalier(wag) {
  return sprite(92, 74, 44, 67, g => {
    const W = "#fbf4e6", S = "#dccdb4", R = "#a9572a", D = "#7c3a18"; g.lineCap = "round";
    oval(g, 48, 67, 32, 6, "rgba(20,15,25,.38)");
    g.strokeStyle = S; g.lineWidth = 11; g.beginPath(); g.moveTo(68, 40); g.quadraticCurveTo(82, 38 - wag * 5, 81, 24 - wag * 7); g.stroke();
    g.strokeStyle = W; g.lineWidth = 7; g.stroke(); oval(g, 81, 22 - wag * 7, 5, 7, W);
    for (const [x, c] of [[41, S], [66, S], [33, W], [59, W]]) { box(g, x - 4, 46, 8, 17, c); g.fillStyle = c; g.beginPath(); g.roundRect(x - 7, 60, 12, 7, 3); g.fill(); }
    g.fillStyle = grad(g, 0, 26, 0, 56, W, S); g.beginPath(); g.ellipse(50, 42, 25, 14, 0, 0, 7); g.fill();
    g.save(); g.clip(); oval(g, 48, 32, 11, 9, R); oval(g, 70, 38, 10, 13, R); g.restore();
    oval(g, 31, 43, 9, 12, W); for (const x of [26, 31, 36]) poly(g, [[x - 4, 48], [x + 4, 48], [x, 58]], W);
    oval(g, 26, 22, 16, 15, R); // hlava, lysina a čenich
    poly(g, [[19, 7], [26, 8], [25, 26], [17, 26]], W); oval(g, 17, 28, 10, 7.5, W); oval(g, 9, 24.5, 3.8, 3, "#1d1210");
    g.strokeStyle = "#8a6a55"; g.lineWidth = 1.5; g.beginPath(); g.moveTo(9, 28); g.quadraticCurveTo(13, 33, 19, 31); g.stroke();
    g.fillStyle = "#e8657a"; g.beginPath(); g.ellipse(14, 34, 3, 4 + wag, 0, 0, 7); g.fill();
    oval(g, 24, 21, 3.4, 3.8, "#2a150c"); oval(g, 23, 19.6, 1.2, 1.2, "#fff");
    oval(g, 38, 26, 7.5, 15, D); oval(g, 37, 24, 6, 13, "#93481f"); for (const x of [33, 38, 43]) oval(g, x, 38, 3.2, 5, D);
    g.strokeStyle = "#c2753f"; g.lineWidth = 1.5; for (const x of [35, 39]) { g.beginPath(); g.moveTo(x, 16); g.quadraticCurveTo(x - 3, 25, x, 34); g.stroke(); }
  });
}
// Malý jezevčík, hledí doleva. step = 0/1.
function dachshund(step) {
  return sprite(84, 52, 40, 45, g => {
    const B = "#8f4a22", D = "#5e2d14"; g.lineCap = "round";
    oval(g, 44, 45, 30, 5, "rgba(20,15,25,.38)");
    g.strokeStyle = B; g.lineWidth = 4.5; g.beginPath(); g.moveTo(68, 27); g.quadraticCurveTo(78, 24, 79, 12 + step * 5); g.stroke();
    g.lineWidth = 7; for (const [x, c, s] of [[33, D, -1], [64, D, 1], [29, B, 1], [60, B, -1]]) { g.strokeStyle = c; g.beginPath(); g.moveTo(x, 34); g.lineTo(x + s * (step ? 4 : -1), 42); g.stroke(); }
    g.fillStyle = grad(g, 0, 20, 0, 40, "#b8683a", D); g.beginPath(); g.roundRect(22, 21, 50, 17, 9); g.fill();
    g.fillStyle = B; g.beginPath(); g.moveTo(22, 34); g.lineTo(20, 14); g.lineTo(32, 14); g.lineTo(38, 26); g.fill();
    oval(g, 22, 15, 10, 9, "#a5582b"); g.fillStyle = "#a5582b"; g.beginPath(); g.moveTo(18, 10); g.lineTo(3, 17); g.quadraticCurveTo(2, 23, 9, 23); g.lineTo(22, 23); g.fill(); oval(g, 4, 18, 3.2, 2.8, "#1d1210");
    oval(g, 29, 20, 5.5, 10, D); oval(g, 17, 13, 2, 2.2, "#1d1210"); oval(g, 16.5, 12.4, .7, .7, "#fff"); box(g, 23, 25, 12, 3.5, "#c23b2e"); oval(g, 26, 30, 2.4, 2.4, "#f0cf6a");
  });
}

function pine(seed) {
  const r = rng(seed), h = 84 + r() * 34;
  return sprite(100, 130, 42, 124, g => {
    oval(g, 56, 120, 30, 8, "rgba(20,25,30,.34)"); box(g, 38, 108, 8, 16, "#53361f");
    for (let i = 0; i < 4; i++) {
      const y = 114 - i * h * .2, w = 32 - i * 6.5, t = y - h * .4;
      poly(g, [[42, t], [42 + w, y], [42 + w * .4, y + 4], [42, y + 1], [42 - w * .5, y + 5], [42 - w, y]], grad(g, 42 - w, 0, 42 + w, 0, "#4f8a45", "#153a2b"));
    }
  });
}
function leaf(seed) {
  const r = rng(seed), hue = [["#9ab04a", "#40612a"], ["#7ea23e", "#2f5226"], ["#c79a3d", "#7a4a1e"]][Math.floor(r() * 3)];
  return sprite(110, 118, 46, 112, g => {
    oval(g, 60, 108, 34, 9, "rgba(20,25,30,.34)"); box(g, 42, 84, 8, 28, "#5b3b22");
    for (let i = 0; i < 26; i++) {
      const a = r() * 6.3, q = Math.sqrt(r()) * 26, x = 46 + Math.cos(a) * q * 1.15, y = 58 + Math.sin(a) * q;
      const k = (x - 16 + y - 30) / 90;
      oval(g, x, y, 11, 10, k > .55 ? hue[1] : k > .3 ? shade("#6a8a35", hue[0] === "#c79a3d" ? -.05 : -.12) : hue[0]);
    }
  });
}
// Keř, za kterým se dá schovat.
function bush(seed) {
  return sprite(104, 70, 52, 60, g => {
    const r = rng(seed * 37 + 5), c = ["#3f7a34", "#4d8a3a", "#5b7f33"][seed % 3];
    oval(g, 56, 60, 44, 8, "rgba(20,15,25,.36)");
    for (const [x, y, q] of [[24, 44, 19], [80, 45, 18], [52, 48, 22], [38, 30, 19], [66, 30, 19]]) oval(g, x, y, q, q * .86, shade(c, -.38));
    for (const [x, y, q] of [[24, 42, 16], [80, 43, 15], [52, 46, 19], [38, 28, 16], [66, 28, 16]]) oval(g, x, y, q, q * .86, c);
    for (let i = 0; i < 26; i++) oval(g, 14 + r() * 76, 18 + r() * 34, 3.4, 2.4, shade(c, r() * .45 - .12));
    if (seed % 2) for (let i = 0; i < 9; i++) oval(g, 16 + r() * 72, 20 + r() * 32, 2.6, 2.6, "#d8433a");
  });
}
// Bedny a sud na dlažbě.
function crates() {
  return sprite(100, 84, 50, 76, g => {
    const crate = (x, y, w, h) => { box(g, x, y, w, h, "#2b1712"); box(g, x + 2, y + 2, w - 4, h - 4, "#b98242"); g.strokeStyle = "#7c4f22"; g.lineWidth = 4; g.strokeRect(x + 5, y + 5, w - 10, h - 10); g.beginPath(); g.moveTo(x + 6, y + h - 6); g.lineTo(x + w - 6, y + 6); g.stroke(); };
    oval(g, 54, 76, 46, 7, "rgba(20,15,25,.36)");
    crate(8, 34, 42, 42); crate(18, 8, 28, 28);
    g.fillStyle = grad(g, 52, 0, 92, 0, "#a66a35", "#6c3e1c"); g.strokeStyle = "#2b1712"; g.lineWidth = 2; g.beginPath(); g.moveTo(56, 30); g.quadraticCurveTo(48, 53, 56, 76); g.lineTo(88, 76); g.quadraticCurveTo(96, 53, 88, 30); g.closePath(); g.fill(); g.stroke();
    g.strokeStyle = "#59636c"; g.lineWidth = 4; for (const [y, e] of [[40, 0], [66, 0]]) { g.beginPath(); g.moveTo(54 - e, y); g.lineTo(90 + e, y); g.stroke(); }
    g.lineWidth = 2; g.strokeStyle = "#2b1712"; g.fillStyle = "#c08a52"; g.beginPath(); g.ellipse(72, 30, 16, 5, 0, 0, 7); g.fill(); g.stroke();
  });
}
// Zvědavec, který vykukuje: hlava z obrázku na kreslených ramenou. Kreslí se 3× jemněji.
function peeker(head, color) {
  const w = 84, h = 112, q = 3, s = sprite(w * q, h * q, 42, 110, g => {
    g.scale(q, q); g.lineCap = "round"; g.imageSmoothingQuality = "high";
    const K = "#2b1712", x = 42;
    g.fillStyle = grad(g, x - 20, 0, x + 20, 0, shade(color, .2), shade(color, -.25)); g.strokeStyle = K; g.lineWidth = 2;
    g.beginPath(); g.roundRect(x - 21, 64, 42, 50, 10); g.fill(); g.stroke();
    const hh = 72, hw = head.naturalWidth / head.naturalHeight * hh; g.drawImage(head, x - hw / 2, 2, hw, hh);
  });
  s.w = w; s.h = h; return s;
}

// Kreslená dětská hlava bez předlohy; (x, y) = brada. hair: "tails" = culíky, "curls" = kudrny.
function kidHead(g, x, y, k) {
  const K = "#2b1712", c = k.hairColor, d = shade(c, -.3), blob = (u, v, r) => { g.fillStyle = c; g.strokeStyle = K; g.lineWidth = 2; g.beginPath(); g.arc(x + u, y + v, r, 0, 7); g.fill(); g.stroke(); };
  if (k.hair === "curls") for (const [u, v, r] of [[-21, -14, 9], [21, -14, 9], [-25, -27, 10], [25, -27, 10], [-19, -40, 10], [19, -40, 10], [0, -46, 11], [-9, -45, 10], [9, -45, 10]]) blob(u, v, r);
  else for (const e of [-1, 1]) { g.fillStyle = c; g.strokeStyle = K; g.lineWidth = 2; g.beginPath(); g.ellipse(x + e * 27, y - 19, 7, 14, -e * .35, 0, 7); g.fill(); g.stroke(); oval(g, x + e * 22, y - 31, 4, 4, k.color); }
  g.fillStyle = "#f6c9a4"; g.strokeStyle = K; g.lineWidth = 2; g.beginPath(); g.ellipse(x, y - 23, 21, 23, 0, 0, 7); g.fill(); g.stroke();
  g.fillStyle = c; g.beginPath(); g.moveTo(x - 21, y - 24); g.quadraticCurveTo(x - 22, y - 48, x, y - 48); g.quadraticCurveTo(x + 22, y - 48, x + 21, y - 24); g.quadraticCurveTo(x + 14, y - 35, x + 3, y - 36); g.quadraticCurveTo(x - 12, y - 35, x - 21, y - 24); g.fill(); g.stroke();
  if (k.hair === "curls") for (const [u, v] of [[-13, -38], [-3, -40], [8, -39], [15, -34]]) { g.strokeStyle = d; g.lineWidth = 1.6; g.beginPath(); g.arc(x + u, y + v, 4, 0, 4.6); g.stroke(); }
  for (const e of [-1, 1]) { oval(g, x + e * 8, y - 21, 3.2, 4, "#2a150c"); oval(g, x + e * 8 - 1, y - 22.6, 1.2, 1.2, "#fff"); oval(g, x + e * 13, y - 13, 4, 2.6, "rgba(235,110,110,.5)"); }
  g.fillStyle = "#8c2f2a"; g.strokeStyle = K; g.lineWidth = 1.4; g.beginPath(); g.moveTo(x - 6, y - 12); g.quadraticCurveTo(x, y - 3, x + 6, y - 12); g.closePath(); g.fill(); g.stroke();
}
// Kreslená hlava Vietnamce v kuželovém slaměném klobouku; (x, y) = brada.
function strawHatHead(g, x, y) {
  const K = "#2b1712", hair = "#17120f"; g.lineJoin = "round"; g.strokeStyle = K; g.lineWidth = 2;
  for (const e of [-1, 1]) { g.fillStyle = "#dba673"; g.beginPath(); g.ellipse(x + e * 24, y - 25, 4.2, 6.5, 0, 0, 7); g.fill(); g.stroke(); }
  // obličej: širší lícní kosti, užší brada
  g.fillStyle = grad(g, x - 22, 0, x + 26, 0, "#f0c594", "#d19c68"); g.beginPath(); g.moveTo(x - 22, y - 46); g.bezierCurveTo(x - 25, y - 30, x - 26, y - 16, x - 12, y - 4); g.quadraticCurveTo(x, y + 4, x + 12, y - 4); g.bezierCurveTo(x + 26, y - 16, x + 25, y - 30, x + 22, y - 46); g.closePath(); g.fill(); g.stroke();
  for (const e of [-1, 1]) oval(g, x + e * 14.5, y - 16, 5, 3, "rgba(214,110,80,.28)");
  // rovné černé vlasy: ofina a pramínky u spánků
  poly(g, [[x - 23, y - 48], [x + 23, y - 48], [x + 23, y - 25], [x + 20.5, y - 29], [x + 18.5, y - 35], [x + 13, y - 34], [x + 10, y - 36], [x + 5, y - 33.5], [x + 1, y - 36], [x - 5, y - 33], [x - 9, y - 36], [x - 14, y - 33.5], [x - 18.5, y - 35], [x - 20.5, y - 29], [x - 23, y - 25]], hair);
  for (const e of [-1, 1]) {
    g.strokeStyle = hair; g.lineWidth = 2; g.beginPath(); g.moveTo(x + e * 4.5, y - 30); g.quadraticCurveTo(x + e * 10, y - 32.5, x + e * 16, y - 30); g.stroke();
    // mandlové oko s hladkým horním víčkem
    const eye = () => { g.beginPath(); g.moveTo(x + e * 4, y - 22.6); g.bezierCurveTo(x + e * 6.5, y - 26.6, x + e * 12, y - 27.6, x + e * 16, y - 24); g.bezierCurveTo(x + e * 13, y - 20.8, x + e * 7.5, y - 20.4, x + e * 4, y - 22.6); g.closePath(); };
    g.save(); eye(); g.fillStyle = "#fffaf2"; g.fill(); g.clip(); oval(g, x + e * 9.8, y - 23.9, 3, 3.3, "#2d170c"); oval(g, x + e * 9.8 - 1, y - 24.9, 1, 1, "#fff"); g.restore();
    g.strokeStyle = "#1f1410"; g.lineWidth = 1.7; g.beginPath(); g.moveTo(x + e * 4, y - 22.6); g.bezierCurveTo(x + e * 6.5, y - 26.6, x + e * 12, y - 27.6, x + e * 16, y - 24); g.stroke();
    g.strokeStyle = "rgba(140,85,50,.55)"; g.lineWidth = 1; g.beginPath(); g.moveTo(x + e * 6.5, y - 19); g.quadraticCurveTo(x + e * 10.5, y - 18, x + e * 14, y - 19.6); g.stroke();
  }
  g.lineWidth = 1.6; g.strokeStyle = "#a0683c"; g.beginPath(); g.moveTo(x - 4.4, y - 15.6); g.quadraticCurveTo(x - 4, y - 13.6, x - 1.8, y - 14.2); g.quadraticCurveTo(x, y - 13, x + 1.8, y - 14.2); g.quadraticCurveTo(x + 4, y - 13.6, x + 4.4, y - 15.6); g.stroke();
  g.fillStyle = "#fff"; g.strokeStyle = K; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x - 9, y - 10.5); g.quadraticCurveTo(x, y - 8.5, x + 9, y - 10.5); g.quadraticCurveTo(x, y - .5, x - 9, y - 10.5); g.fill(); g.stroke();
  g.strokeStyle = "#8a5a3a"; g.lineWidth = 1.4; g.beginPath(); g.moveTo(x - 22, y - 42); g.quadraticCurveTo(x - 19, y - 4, x, y + 3); g.quadraticCurveTo(x + 19, y - 4, x + 22, y - 42); g.stroke();
  g.fillStyle = grad(g, x - 42, 0, x + 42, 0, "#f5dfa2", "#c99b4e"); g.strokeStyle = K; g.lineWidth = 2; g.beginPath(); g.moveTo(x, y - 78); g.lineTo(x + 43, y - 42); g.quadraticCurveTo(x, y - 32, x - 43, y - 42); g.closePath(); g.fill(); g.stroke();
  g.strokeStyle = "rgba(130,85,30,.6)"; g.lineWidth = 1.2; for (const k of [.35, .6, .82]) { g.beginPath(); g.moveTo(x - 43 * k, y - 78 + 36 * k); g.quadraticCurveTo(x, y - 78 + 47 * k, x + 43 * k, y - 78 + 36 * k); g.stroke(); }
  for (const u of [-26, -9, 9, 26]) { g.beginPath(); g.moveTo(x, y - 77); g.lineTo(x + u, y - 38.5); g.stroke(); }
}
// Mávající skupinka. members: { x, y, img nebo hair nebo strawHat, size, color, legs, skirt }; phase 0–1 = poloha ruky.
function wavingGroup(members, phase, w, h) {
  const q = 2, s = sprite(w * q, h * q, w / 2, h - 12, g => {
    g.scale(q, q); g.lineCap = "round"; g.imageSmoothingQuality = "high";
    const K = "#2b1712", limb = (pts, c, lw) => { for (const [col, l] of [[K, lw + 3], [c, lw]]) { g.strokeStyle = col; g.lineWidth = l; g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p)); g.stroke(); } };
    // nejdřív těla a ruce dospělých, pak jejich hlavy, ať ruka nezakryje sousedovi obličej; děti stojí vpředu
    const adults = members.filter(m => !m.hair), kids = members.filter(m => m.hair), paint = (m, i, part) => {
      const kid = !!m.hair, k = kid ? .72 : 1, skin = m.strawHat ? "#dfac79" : "#efb994", side = m.side || 1, turn = Math.sin((phase + i * .23) * Math.PI * 2);
      g.save(); g.translate(m.x, m.y); g.scale(k, k);
      if (part === "head") {
        if (m.strawHat) strawHatHead(g, 0, -42);
        else { const hh = m.size, hw = m.head.naturalWidth / m.head.naturalHeight * hh; g.drawImage(m.head, -hw / 2, -40 - hh, hw, hh); }
        g.restore(); return;
      }
      oval(g, 4, 0, 26, 6, "rgba(20,15,25,.38)");
      for (const e of [-7, 7]) { limb([[e, -20], [e, -5]], m.legs, 8); oval(g, e * 1.2, -2, 7, 3.6, "#241611"); }
      limb([[-side * 17, -36], [-side * 23, -19]], shade(m.color, -.15), 8); oval(g, -side * 23.5, -17, 4.6, 4.6, skin);
      g.fillStyle = grad(g, -20, 0, 20, 0, shade(m.color, .2), shade(m.color, -.25)); g.strokeStyle = K; g.lineWidth = 2; g.beginPath();
      if (m.skirt) { g.moveTo(-15, -48); g.lineTo(15, -48); g.lineTo(25, -13); g.quadraticCurveTo(0, -7, -25, -13); g.closePath(); }
      else if (m.strawHat) { g.moveTo(-17, -48); g.lineTo(17, -48); g.lineTo(19, -28); g.lineTo(22, -9); g.quadraticCurveTo(0, -5, -22, -9); g.lineTo(-19, -28); g.closePath(); }
      else g.roundRect(-19, -48, 38, 36, 7);
      g.fill(); g.stroke();
      if (m.strawHat) { // dlouhý tradiční kabátec ao dai: šikmé zapínání, knoflíky a zlatý lem
        g.strokeStyle = "#e6c064"; g.lineWidth = 1.6; g.beginPath(); g.moveTo(0, -43); g.quadraticCurveTo(3, -36, 14, -34); g.lineTo(16, -9); g.moveTo(-21, -11.5); g.quadraticCurveTo(0, -7.5, 21, -11.5); g.stroke();
        for (const [u, v] of [[3.5, -38], [9, -35], [14.6, -27], [15.2, -20]]) oval(g, u, v, 1.7, 1.7, "#f4d98a");
        for (const [u, v] of [[-9, -31], [2, -23], [-9, -16]]) { g.lineWidth = 1.1; g.beginPath(); g.arc(u, v, 3.4, 0, 7); g.stroke(); oval(g, u, v, 1.2, 1.2, "#e6c064"); }
      }
      // zvednutá ruka se kýve v lokti
      const ex = side * 33, ey = kid ? -50 : -60, len = kid ? 27 : 40, a = -Math.PI / 2 + side * .25 + turn * .42, hx = ex + Math.cos(a) * len, hy = ey + Math.sin(a) * len;
      limb([[side * 16, -40], [ex, ey], [hx, hy]], m.color, 8); for (const f of [-.6, -.2, .2, .6]) limb([[hx, hy], [hx + Math.cos(a + f) * 9, hy + Math.sin(a + f) * 9]], skin, 2.6); oval(g, hx, hy, 5.4, 5.4, skin);
      if (kid) kidHead(g, 0, -42, m);
      g.restore();
    };
    adults.forEach((m, i) => paint(m, i)); adults.forEach((m, i) => paint(m, i, "head")); kids.forEach((m, i) => paint(m, i + 2));
  });
  s.w = w; s.h = h; return s;
}

// Zalesněný kopec Českého lesa.
function hill(seed) {
  const r = rng(seed);
  return sprite(210, 170, 95, 160, g => {
    const p = 44 + r() * 18, x = 84 + r() * 20;
    g.fillStyle = "rgba(20,25,30,.3)"; g.beginPath(); g.ellipse(120, 152, 82, 16, 0, 0, 7); g.fill();
    const top = () => { g.beginPath(); g.moveTo(4, 160); g.bezierCurveTo(30, 120, 44, p, x, p); g.bezierCurveTo(134, p, 150, 118, 186, 160); g.closePath(); };
    top(); g.fillStyle = grad(g, 20, p, 170, 160, "#8fb04e", "#2f5a35"); g.fill();
    g.save(); top(); g.clip();
    for (let y = p + 8; y < 172; y += 11) for (let i = 0; i < 16; i++) {
      const u = r() * 190, w = 7 + r() * 4, l = u < x + (y - p) * .2;
      if (l && r() < .3) continue;
      poly(g, [[u, y - 18], [u + w, y + 4], [u - w, y + 4]], l ? (r() > .5 ? "#4f8a45" : "#3d7440") : (r() > .5 ? "#25523a" : "#1b4030"));
    }
    g.restore();
  });
}
function fountain() {
  return sprite(100, 100, 44, 90, g => {
    oval(g, 52, 80, 42, 14, "rgba(20,15,25,.3)"); oval(g, 44, 74, 40, 16, "#8c8378"); oval(g, 44, 70, 40, 16, "#d8cdb9"); oval(g, 44, 70, 33, 12, "#3f8a9a"); oval(g, 38, 67, 16, 4, "#a6dbe0");
    box(g, 38, 40, 12, 30, "#cfc4b2"); oval(g, 44, 42, 14, 5, "#e6dcc8");
    box(g, 39, 16, 10, 24, "#4f7f72"); oval(g, 44, 12, 6, 7, "#5f9c86"); g.strokeStyle = "#e8c65a"; g.lineWidth = 2.5; g.beginPath(); g.moveTo(56, 40); g.lineTo(60, 2); g.moveTo(54, 8); g.lineTo(60, 12); g.lineTo(66, 9); g.moveTo(48, 22); g.lineTo(58, 22); g.stroke();
  });
}
function towerSprite() {
  return sprite(130, 210, 44, 202, g => {
    const b = 202;
    groundShadow(g, 70, b, 12, 32);
    box(g, 6, b - 130, 76, 130, grad(g, 6, 0, 82, 0, "#c06a4c", "#5f281e")); bricks(g, 6, b - 130, 76, 130, "rgba(50,15,10,.25)"); oval(g, 44, b, 38, 6, "#6f2f24");
    for (let i = 0; i < 6; i++) box(g, 3 + i * 14.5, b - 142, 9, 14, i > 3 ? "#6f2f24" : "#b8624a");
    poly(g, [[4, b - 138], [84, b - 138], [44, b - 196]], grad(g, 4, 0, 84, 0, "#d0684a", "#5e2117"), "#4a1812");
    for (const y of [104, 60]) { box(g, 40, b - y, 9, 24, "#1f1a26"); }
  });
}
// Rozestavěný dům s věžovým jeřábem.
function site() {
  return sprite(330, 390, 100, 382, g => {
    const b = 382;
    groundShadow(g, 170, b, 14, 40);
    for (let f = 0; f < 4; f++) {
      const y = b - f * 40;
      box(g, 10, y - 40, 176, 36, "#4a4650"); for (let i = 0; i < 6; i++) box(g, 10 + i * 34, y - 40, 7, 40, i > 3 ? "#8d8a86" : "#c4c0b8");
      box(g, 4, y - 44, 188, 8, "#dcd7cc"); box(g, 4, y - 37, 188, 2, "#6b6762");
      if (f < 2) { box(g, 17, y - 34, 27, 32, "#b8573f"); bricks(g, 17, y - 34, 27, 32, "rgba(50,15,10,.35)"); box(g, 85, y - 34, 27, 22 - f * 6, "#b8573f"); bricks(g, 85, y - 34, 27, 22 - f * 6, "rgba(50,15,10,.35)"); }
    }
    g.strokeStyle = "#7a4a2c"; g.lineWidth = 2; for (let i = 0; i < 6; i++) for (const d of [0, 4]) { g.beginPath(); g.moveTo(12 + i * 34 + d, b - 164); g.lineTo(12 + i * 34 + d, b - 182); g.stroke(); }
    const y = "#f1b51f", k = "#8f6310";
    g.strokeStyle = y; g.lineWidth = 3;
    const line = (...p) => { g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(p[2], p[3]); g.stroke(); };
    line(212, b, 212, 40); g.strokeStyle = k; line(228, b, 228, 40);
    g.lineWidth = 1.5; for (let q = b; q > 60; q -= 18) { line(212, q, 228, q - 18); line(228, q, 212, q - 18); }
    g.strokeStyle = y; g.lineWidth = 3; line(40, 50, 290, 50); line(40, 62, 290, 62); g.lineWidth = 1.5;
    for (let q = 40; q < 288; q += 12) { line(q, 62, q + 6, 50); line(q + 6, 50, q + 12, 62); }
    line(220, 14, 60, 50); line(220, 14, 284, 50); g.lineWidth = 3; line(212, 50, 220, 14); line(228, 50, 220, 14);
    box(g, 262, 60, 26, 26, "#8d8a86"); box(g, 206, 62, 24, 20, "#f7d564"); box(g, 209, 65, 11, 10, "#34566b");
    g.strokeStyle = "#2b2530"; line(84, 62, 84, 150); box(g, 58, 150, 54, 7, "#b0453a"); line(84, 140, 62, 150); line(84, 140, 108, 150);
  });
}
function ship(flag) {
  return sprite(170, 210, 85, 186, g => {
    oval(g, 88, 184, 72, 12, "rgba(10,30,45,.35)");
    g.fillStyle = grad(g, 0, 144, 0, 190, "#9b6236", "#3b2114"); g.beginPath(); g.moveTo(10, 138); g.quadraticCurveTo(20, 192, 60, 190); g.lineTo(118, 190); g.quadraticCurveTo(150, 186, 160, 128); g.lineTo(134, 134); g.lineTo(130, 150); g.lineTo(40, 152); g.lineTo(34, 138); g.fill();
    g.strokeStyle = "#e0b13c"; g.lineWidth = 2.5; g.beginPath(); g.moveTo(16, 156); g.quadraticCurveTo(80, 172, 154, 150); g.stroke();
    for (const [x, t] of [[56, 34], [104, 14]]) box(g, x, t, 5, 142 - t + 10, "#5b3b22");
    const sail = (x, y, w, h) => { g.fillStyle = grad(g, x, 0, x + w, 0, "#fff8e6", "#cdb994"); g.beginPath(); g.moveTo(x, y); g.lineTo(x + w, y); g.quadraticCurveTo(x + w + 9, y + h / 2, x + w, y + h); g.quadraticCurveTo(x + w / 2, y + h - 9, x, y + h); g.quadraticCurveTo(x + 9, y + h / 2, x, y); g.fill(); g.strokeStyle = "rgba(80,55,35,.6)"; g.lineWidth = 1; g.stroke(); };
    sail(36, 50, 44, 34); sail(32, 92, 52, 42); sail(84, 32, 44, 38); sail(78, 78, 56, 52);
    poly(g, [[109, 14], [138, 20], [109, 28]], flag);
  });
}
function bookSprite(color) {
  return sprite(76, 86, 38, 76, g => {
    oval(g, 42, 73, 24, 7, "rgba(20,15,25,.35)");
    poly(g, [[24, 74], [52, 74], [48, 46], [28, 46]], grad(g, 24, 0, 52, 0, "#e0d5c0", "#8c8172"), "#4a4038"); box(g, 20, 42, 36, 6, "#cfc4b2");
    poly(g, [[8, 38], [38, 44], [68, 38], [64, 16], [38, 22], [12, 16]], color, "#2b1a14", 2);
    poly(g, [[12, 34], [38, 40], [38, 20], [15, 13]], "#fff6df"); poly(g, [[64, 34], [38, 40], [38, 20], [61, 13]], "#e4d2a8");
    g.strokeStyle = "#8a6a45"; g.lineWidth = 1.3; for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(18, 19 + i * 4); g.lineTo(34, 23.5 + i * 4); g.moveTo(42, 23.5 + i * 4); g.lineTo(58, 19 + i * 4); g.stroke(); }
  });
}
function coffeeSprite() {
  return sprite(60, 64, 30, 56, g => {
    oval(g, 33, 54, 20, 5, "rgba(20,15,25,.35)"); oval(g, 29, 52, 20, 5, "#e9dfca");
    g.strokeStyle = "#f7efdc"; g.lineWidth = 4; g.beginPath(); g.arc(44, 38, 7, 0, 7); g.stroke();
    poly(g, [[14, 28], [44, 28], [40, 52], [18, 52]], grad(g, 14, 0, 44, 0, "#fff", "#c8b99a"), "#5a4a3a"); oval(g, 29, 28, 15, 5, "#f7efdc"); oval(g, 29, 28, 12, 3.6, "#4b2a1d");
    g.strokeStyle = "rgba(255,255,255,.75)"; g.lineWidth = 2; for (const x of [24, 33]) { g.beginPath(); g.moveTo(x, 22); g.quadraticCurveTo(x + 5, 15, x, 10); g.quadraticCurveTo(x - 4, 5, x + 1, 2); g.stroke(); }
  });
}
// Postavička na mapě; frame 0–3 = krok, -1 = spí.
// S hlavou podle fotky (head) se kreslí 3× jemněji a místo kreslené hlavy dostane obrázek.
function figure(look, color, frame, head) {
  const q = head ? 3 : 1, w = head ? 100 : 80, h = head ? 142 : 104, dx = head ? 12 : 0, dy = head ? 38 : 0;
  const out = sprite(w * q, h * q, 38 + dx, 96 + dy, g => {
    g.scale(q, q); g.translate(dx, dy); g.imageSmoothingQuality = "high";
    oval(g, 42, 95, 20, 6, "rgba(20,15,25,.38)");
    const s = frame < 0 ? 0 : [0, 5, 0, -5][frame], up = frame === 1 || frame === 3 ? -2 : 0;
    g.strokeStyle = "#2b1a14"; g.lineCap = "round";
    for (const d of [1, -1]) { g.strokeStyle = d > 0 ? "#2f2a3a" : "#443d54"; g.lineWidth = 8; g.beginPath(); g.moveTo(38 + d * 5, 72 + up); g.lineTo(38 + d * 5 + s * d, 90); g.stroke(); g.strokeStyle = "#3b2114"; g.beginPath(); g.moveTo(38 + d * 5 + s * d, 92); g.lineTo(43 + d * 5 + s * d, 92); g.stroke(); }
    g.translate(0, up);
    if (look.hero) { g.save(); g.translate(20, 62); g.rotate(-1.15); box(g, -10, -5, 62, 10, "#f1b51f"); box(g, 16, -4, 12, 8, "#d8f29a"); g.strokeStyle = "#7a5210"; g.lineWidth = 1.5; g.strokeRect(-10, -5, 62, 10); g.restore(); }
    poly(g, [[25, 46], [51, 46], [56, 76], [20, 76]], grad(g, 20, 0, 56, 0, shade(look.coat, .25), shade(look.coat, -.35)), "#2b1a14", 2);
    if (look.hero) { box(g, 21, 64, 34, 5, "#4b2a1d"); oval(g, 38, 66, 4, 4, "#f0cf6a"); for (let i = 0; i < 5; i++) oval(g, 26 + i * 6, 47, 5, 4, i % 2 ? "#cbb798" : "#e9dcc3"); }
    else if (look.vest) { box(g, 27, 48, 4, 27, "#e8ecef"); box(g, 45, 48, 4, 27, "#e8ecef"); }
    else { box(g, 36, 46, 4, 18, look.tie || look.scarf || "#eee"); }
    g.strokeStyle = shade(look.coat, -.1); g.lineWidth = 7; g.beginPath(); g.moveTo(26, 51); g.lineTo(21 - s * .5, 66); g.moveTo(50, 51); g.lineTo(55 + s * .5, 66); g.stroke();
    oval(g, 21 - s * .5, 68, 4, 4, look.skin); oval(g, 55 + s * .5, 68, 4, 4, look.skin);
    if (head) { const hh = 74, hw = head.naturalWidth / head.naturalHeight * hh; g.drawImage(head, 38 - hw * .47, 52 - hh, hw, hh); return; }
    if (["braids", "long", "bob"].includes(look.style)) { g.strokeStyle = look.hair; g.lineWidth = 7; g.beginPath(); const l = look.style === "bob" ? 44 : 54; g.moveTo(25, 30); g.lineTo(23, l); g.moveTo(51, 30); g.lineTo(53, l); g.stroke(); }
    oval(g, 38, 30, 16, 17, "#2b1a14"); oval(g, 38, 30, 14.5, 15.5, look.skin);
    if (look.beard) { g.fillStyle = look.style === "bald" ? "#d9d4ca" : look.hair; g.beginPath(); g.arc(38, 33, 13.5, .1, 3.04); g.fill(); }
    if (look.helmet !== "horns" && look.helmet !== "hard" && look.style !== "bald") { g.fillStyle = look.hair; g.beginPath(); g.arc(38, 27, 16, 3.05, 6.4); g.fill(); if (look.style === "bun") oval(g, 38, 10, 8, 7, look.hair); }
    if (look.style === "pony") { g.strokeStyle = look.hair; g.lineWidth = 8; g.beginPath(); g.moveTo(51, 20); g.quadraticCurveTo(64, 28, 58, 50); g.stroke(); }
    if (look.style === "bald") { oval(g, 24, 30, 4, 7, look.hair); oval(g, 52, 30, 4, 7, look.hair); }
    if (look.sleepy) { g.strokeStyle = "#2b1a14"; g.lineWidth = 2; for (const x of [32, 44]) { g.beginPath(); g.arc(x, 31, 3, .2, 2.94); g.stroke(); } }
    else for (const x of [32, 44]) oval(g, x, 31, 1.9, 2.3, "#2b1a14");
    if (look.glasses) { g.strokeStyle = "#2b1a14"; g.lineWidth = 1.5; for (const x of [32, 44]) { g.beginPath(); g.arc(x, 31, 4.6, 0, 7); g.stroke(); } }
    if (look.helmet) {
      const hc = look.helmetColor || "#f4f1f2";
      if (look.helmet === "horns") for (const d of [-1, 1]) { g.fillStyle = grad(g, 38 + d * 14, 0, 38 + d * 28, 0, "#cbb798", "#fff8e6"); g.beginPath(); g.moveTo(38 + d * 12, 21); g.quadraticCurveTo(38 + d * 30, 22, 38 + d * 27, 3); g.quadraticCurveTo(38 + d * 20, 13, 38 + d * 11, 12); g.fill(); g.strokeStyle = "#4a3a28"; g.lineWidth = 1.3; g.stroke(); }
      g.fillStyle = grad(g, 24, 8, 52, 26, shade(hc, .3), shade(hc, -.22)); g.beginPath(); g.arc(38, 24, 16, Math.PI, 0); g.fill(); g.strokeStyle = "#2b1a14"; g.lineWidth = 1.5; g.stroke(); box(g, 20, 22, 36, 4, shade(hc, -.06)); box(g, 35, 8, 6, 14, look.helmet === "horns" ? "#e2503f" : shade(hc, -.14));
    }
  });
  out.w = w; out.h = h; return out;
}

// Protivník na mapě: velká hlava podle portrétu na malém kresleném těle. Kreslí se 3× jemněji.
function enemy(head, body) {
  const w = 96, h = 122, q = 3, s = sprite(w * q, h * q, 48, 114, g => {
    g.scale(q, q); g.lineCap = "round"; g.imageSmoothingQuality = "high";
    const K = "#2b1712", x = 48;
    const [top, legs] = { suit: ["#23599c", "#1c2f52"], vest: ["#d3ea1c", "#2c3a55"], shirt: ["#7ba6ea", "#3b3f4c"], sweater: ["#232631", "#3d4a63"] }[body];
    oval(g, x + 4, 114, 25, 6, "rgba(20,15,25,.38)");
    for (const e of [-7, 7]) { g.strokeStyle = K; g.lineWidth = 11; g.beginPath(); g.moveTo(x + e, 98); g.lineTo(x + e, 109); g.stroke(); g.strokeStyle = legs; g.lineWidth = 8; g.stroke(); oval(g, x + e * 1.2, 112, 7, 3.6, "#241611"); }
    for (const e of [-1, 1]) { g.strokeStyle = K; g.lineWidth = 11; g.beginPath(); g.moveTo(x + e * 17, 78); g.lineTo(x + e * 23, 95); g.stroke(); g.strokeStyle = body === "vest" ? "#2a3550" : shade(top, e < 0 ? .1 : -.2); g.lineWidth = 8; g.stroke(); oval(g, x + e * 23.5, 97, 4.6, 4.6, "#efb994"); }
    g.fillStyle = grad(g, x - 20, 0, x + 20, 0, shade(top, .2), shade(top, -.28)); g.strokeStyle = K; g.lineWidth = 2; g.beginPath(); g.roundRect(x - 19, 68, 38, 35, 7); g.fill(); g.stroke();
    if (body === "suit") {
      poly(g, [[x - 9, 68], [x + 9, 68], [x, 90]], "#f2f5f4"); g.strokeStyle = "rgba(70,120,130,.5)"; g.lineWidth = .7; for (let i = -6; i <= 6; i += 3) { g.beginPath(); g.moveTo(x + i, 69); g.lineTo(x + i * .5, 82); g.stroke(); }
      poly(g, [[x - 3, 70], [x + 3, 70], [x + 3.5, 86], [x, 91], [x - 3.5, 86]], "#1b2033"); poly(g, [[x - 10, 68], [x, 91], [x - 12, 82]], "#1b4780", K, 1); poly(g, [[x + 10, 68], [x, 91], [x + 12, 82]], "#173c6d", K, 1); oval(g, x, 96, 1.4, 1.4, "#101a2c");
    } else if (body === "vest") {
      poly(g, [[x - 7, 68], [x + 7, 68], [x + 3, 86], [x - 3, 86]], "#2a3550"); for (const e of [-14, 9.5]) box(g, x + e, 69, 4.5, 33, "#e3e8ea"); box(g, x - 18, 89, 36, 5, "#e3e8ea"); box(g, x - .6, 86, 1.2, 16, "#7d8c12");
    } else if (body === "shirt") {
      poly(g, [[x - 11, 67], [x, 71], [x - 5, 81]], "#a9c6f5", K, 1); poly(g, [[x + 11, 67], [x, 71], [x + 5, 81]], "#94b6ec", K, 1); box(g, x - .6, 74, 1.2, 28, "#4d78bd"); for (const y of [82, 89, 96]) oval(g, x, y, 1.2, 1.2, "#f4f8ff"); box(g, x - 18, 99, 36, 3.5, "#3a2a20");
    } else { g.strokeStyle = "#454a5c"; g.lineWidth = 3; g.beginPath(); g.arc(x, 64, 10, .3, 2.84); g.stroke(); box(g, x - 18, 99, 36, 3, "#14161d"); }
    const hh = 72, hw = head.naturalWidth / head.naturalHeight * hh; g.drawImage(head, x - hw / 2, 3, hw, hh);
  });
  s.w = w; s.h = h; return s;
}

// Hlavní hrdinka zblízka: kreslené barbarské tělo, hlava podle fotky.
function heroBust(src) {
  const o = 'stroke="#2b1712" stroke-width="4" stroke-linejoin="round"', id = "hb" + ++bustId;
  return `<svg viewBox="0 0 300 340" class="bust" aria-hidden="true"><defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#a97b56"/><stop offset="1" stop-color="#50341f"/></linearGradient></defs>
  <path d="M14 344Q14 272 84 256L150 246L216 256Q286 272 286 344Z" fill="url(#${id})" ${o}/>
  <path d="M44 272Q58 244 82 258Q98 240 118 258Q134 246 150 264Q168 246 184 258Q202 240 218 258Q244 244 256 272Q260 302 230 296Q206 314 186 298Q150 318 114 298Q92 314 70 296Q40 302 44 272Z" fill="#e4d4b8" ${o}/>
  <image href="${src}" x="54" y="4" width="196" height="272" preserveAspectRatio="xMidYMax meet"/></svg>`;
}
// Postavička zezadu pro gag s rákoskou, záměrně bez obličeje.
function backBust() {
  const o = 'stroke="#2b1712" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"';
  return `<svg viewBox="0 0 300 340" class="bust" aria-hidden="true"><path d="M14 344Q14 262 84 246L150 236L216 246Q286 262 286 344Z" fill="#7c5231" ${o}/><path d="M150 292V340" ${o}/>
  <path d="M44 262Q58 234 82 248Q98 230 118 248Q134 236 150 254Q168 236 184 248Q202 230 218 248Q244 234 256 262Q260 292 230 286Q206 304 186 288Q150 308 114 288Q92 304 70 286Q40 292 44 262Z" fill="#e4d4b8" ${o}/>
  <ellipse cx="80" cy="206" rx="12" ry="16" fill="#c68c62" ${o}/><ellipse cx="220" cy="206" rx="12" ry="16" fill="#b07850" ${o}/>
  <path d="M86 186Q70 262 92 304Q150 324 208 304Q230 262 214 186Z" fill="#3f2618" ${o}/><path d="M108 214Q98 262 110 300M136 216Q132 266 138 306M166 216Q170 266 164 306M192 214Q202 262 190 300" fill="none" stroke="#6b4530" stroke-width="4" stroke-linecap="round"/>
  <path d="M72 184Q66 44 150 40T228 184Q150 206 72 184Z" fill="#f2b920" ${o}/><path d="M196 62Q222 100 222 178L200 184Q208 110 182 52Z" fill="#8a5208" opacity=".28"/>
  <path d="M96 84Q84 110 84 146" fill="none" stroke="#fff2b8" stroke-width="8" stroke-linecap="round" opacity=".85"/><path d="M136 41H164L168 192H132Z" fill="#dc9d18" ${o}/>
  <path d="M64 176Q150 200 236 176Q242 186 234 198Q150 222 66 198Q58 186 64 176Z" fill="#ffd04a" ${o}/></svg>`;
}

// Velký portrét zepředu (SVG). Ústa mají třídu .mouth, od nich vede bublina.
let bustId = 0;
function bust(p) {
  const id = "b" + ++bustId, o = 'stroke="#2b1712" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"';
  const H = p.style === "bald" ? p.hair : `url(#${id}h)`;
  const hc = p.helmetColor || "#f4f1f2";
  const back = {
    bun: `<ellipse cx="150" cy="46" rx="36" ry="30" fill="${H}" ${o}/>`,
    long: `<path d="M74 130Q60 52 150 48T226 130L238 262Q206 286 190 250H110Q94 286 62 262Z" fill="${H}" ${o}/>`,
    short: "",
    bob: `<path d="M66 130Q56 52 150 48T234 130L236 214Q210 232 190 208H110Q90 232 64 214Z" fill="${H}" ${o}/>`,
    pony: `<path d="M206 84Q286 74 268 176Q262 226 232 246Q246 190 218 138Z" fill="${H}" ${o}/>`,
    braids: `<path d="M84 128Q78 60 150 58T216 128L210 200H90Z" fill="${H}" ${o}/>`
  }[p.style] || "";
  const front = {
    bald: `<path d="M84 122Q66 128 74 168L88 172Q84 146 92 124ZM216 122Q234 128 226 168L212 172Q216 146 208 124Z" fill="${H}" ${o}/>`,
    bun: `<path d="M84 140Q78 68 150 64T216 140Q206 104 168 96Q124 112 84 140Z" fill="${H}" ${o}/>`,
    long: `<path d="M82 156Q74 66 150 62T218 156Q214 116 172 90Q130 124 82 156Z" fill="${H}" ${o}/>`,
    messy: `<path d="M82 138L70 112L86 108L78 80L104 84L108 58L132 70L150 48L164 68L190 56L194 82L220 80L214 106L230 114L218 138Q206 108 186 104L172 114L156 100L136 114L120 102Q94 110 82 138Z" fill="${H}" ${o}/>`,
    short: `<path d="M80 144Q70 60 150 56T220 144Q216 112 196 98Q150 104 112 94Q88 108 80 144Z" fill="${H}" ${o}/>`,
    bob: `<path d="M80 158Q70 64 150 60T220 158Q214 118 196 104H104Q86 118 80 158Z" fill="${H}" ${o}/>`,
    pony: `<path d="M82 146Q76 64 150 60T218 146Q206 100 150 92T82 146Z" fill="${H}" ${o}/>`,
    braids: `<path d="M82 146Q74 62 150 58T218 146Q206 104 150 96T82 146Z" fill="${H}" ${o}/>`
  }[p.style] || "";
  const braid = x => [0, 1, 2, 3].map(i => `<ellipse cx="${x + (i % 2 ? 3 : -3)}" cy="${192 + i * 26}" rx="17" ry="17" fill="${H}" ${o}/>`).join("") + `<rect x="${x - 11}" y="282" width="22" height="11" rx="4" fill="#e2503f" ${o}/>`;
  const eye = x => `<ellipse cx="${x}" cy="150" rx="17" ry="14" fill="#fff" stroke="#2b1712" stroke-width="3"/><circle cx="${x}" cy="152" r="8" fill="#5a3b22"/><circle cx="${x}" cy="152" r="4" fill="#140b08"/><circle cx="${x - 3}" cy="148" r="2.6" fill="#fff"/>` +
    (p.sleepy ? `<path d="M${x - 19} 152Q${x} 142 ${x + 19} 152Q${x + 18} 133 ${x} 133T${x - 19} 152Z" fill="${shade(p.skin, -.14)}" stroke="#2b1712" stroke-width="3"/><path d="M${x - 13} 169Q${x} 177 ${x + 13} 169" fill="none" stroke="#8a5a78" stroke-width="3" opacity=".6"/>` : "");
  const beard = p.style === "bald" ? "#d9d4ca" : p.hair;
  return `<svg viewBox="0 0 300 340" class="bust" aria-hidden="true"><defs>
  <radialGradient id="${id}s" cx=".36" cy=".3" r=".85"><stop offset="0" stop-color="${shade(p.skin, .3)}"/><stop offset=".55" stop-color="${p.skin}"/><stop offset="1" stop-color="${shade(p.skin, -.3)}"/></radialGradient>
  <linearGradient id="${id}h" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${shade(p.hair, .28)}"/><stop offset="1" stop-color="${shade(p.hair, -.35)}"/></linearGradient>
  <linearGradient id="${id}c" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${shade(p.coat, .22)}"/><stop offset="1" stop-color="${shade(p.coat, -.42)}"/></linearGradient>
  <linearGradient id="${id}m" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${shade(hc, .35)}"/><stop offset="1" stop-color="${shade(hc, -.26)}"/></linearGradient></defs>
  <path d="M14 344Q14 262 84 246L150 236L216 246Q286 262 286 344Z" fill="url(#${id}c)" ${o}/>
  ${back}
  <path d="M122 200H178V250Q150 274 122 250Z" fill="${shade(p.skin, -.22)}" ${o}/>
  ${p.hero ? `<path d="M44 262Q58 234 82 248Q98 230 118 248Q134 236 150 254Q168 236 184 248Q202 230 218 248Q244 234 256 262Q260 292 230 286Q206 304 186 288Q150 308 114 288Q92 304 70 286Q40 292 44 262Z" fill="#e4d4b8" ${o}/>`
    : `<path d="M118 244L150 272L128 300L92 252ZM182 244L150 272L172 300L208 252Z" fill="#f4efe4" ${o}/>` + (p.scarf ? `<path d="M112 238Q150 274 188 238L198 260Q150 298 102 260Z" fill="${p.scarf}" ${o}/>` : p.tie ? `<path d="M138 270H162L168 340H132Z" fill="${p.tie}" ${o}/>` : "")}
  <ellipse cx="82" cy="158" rx="13" ry="18" fill="${shade(p.skin, -.08)}" ${o}/><ellipse cx="218" cy="158" rx="13" ry="18" fill="${shade(p.skin, -.2)}" ${o}/>
  <path d="M84 138Q84 72 150 70T216 138Q220 184 192 212Q170 232 150 232T108 212Q80 184 84 138Z" fill="url(#${id}s)" ${o}/>
  ${p.beard ? `<path d="M84 156Q92 184 112 182Q130 166 150 176Q170 166 188 182Q208 184 216 156Q224 214 190 236Q150 262 110 236Q76 214 84 156Z" fill="${beard}" ${o}/>` : `<ellipse cx="104" cy="184" rx="14" ry="8" fill="#e2503f" opacity=".22"/><ellipse cx="196" cy="184" rx="14" ry="8" fill="#e2503f" opacity=".22"/>`}
  ${front}
  ${eye(120)}${eye(180)}
  <path d="M100 ${p.sleepy ? 126 : 124}Q118 ${p.sleepy ? 122 : 114} 138 128M162 128Q182 ${p.sleepy ? 122 : 114} 200 ${p.sleepy ? 126 : 124}" fill="none" stroke="${p.style === "bald" ? "#a49e93" : shade(p.hair, -.25)}" stroke-width="7" stroke-linecap="round"/>
  <path d="M150 150Q160 172 158 180Q150 186 142 180" fill="${shade(p.skin, -.1)}" stroke="#2b1712" stroke-width="3" stroke-linecap="round"/>
  ${p.glasses ? `<g fill="rgba(190,225,240,.22)" stroke="#2b1712" stroke-width="5"><rect x="94" y="130" width="50" height="40" rx="14"/><rect x="156" y="130" width="50" height="40" rx="14"/><path d="M144 146Q150 141 156 146M94 144L82 140M206 144L218 140"/></g>` : ""}
  <g class="mouth"><path d="M130 200Q150 206 170 200Q164 220 150 220T130 200Z" fill="#7a2420" stroke="#2b1712" stroke-width="3" stroke-linejoin="round"/><path d="M137 203Q150 207 163 203L161 207H139Z" fill="#fff"/></g>
  ${p.style === "braids" ? braid(76) + braid(224) : ""}
  ${p.helmet === "horns" ? `<path d="M88 96Q28 104 26 26Q52 66 98 62ZM212 96Q272 104 274 26Q248 66 202 62Z" fill="#f3e6c8" ${o}/>` : ""}
  ${p.helmet ? `<path d="M80 110Q80 24 150 22T220 110Z" fill="url(#${id}m)" ${o}/><path d="M138 23H162V108H138Z" fill="${p.helmet === "horns" ? "#e2503f" : shade(hc, -.12)}" ${o}/><path d="M70 106Q150 88 230 106L226 120Q150 102 74 120Z" fill="${shade(hc, .1)}" ${o}/>` : ""}
  </svg>`;
}
