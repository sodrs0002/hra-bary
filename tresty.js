/* Tresty za špatnou odpověď: pět kreslených grotesek po pěti sekundách, střídají se.
   Hrdinka je vždy zezadu v helmě, z protivníka je vidět jen ruka v jeho oblečení. */
const PUNISH = 5000;
const OUT = 'stroke="#2b1712" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"';
const clamp01 = v => Math.max(0, Math.min(1, v));
const seg = (t, a, b) => clamp01((t - a) / (b - a));       // průběh úseku a–b jako 0–1
const mix = (a, b, k) => a + (b - a) * k;
const smooth = k => k * k * (3 - 2 * k);
const pose = (el, x, y, rot = 0, sx = 1, sy = sx) => el.setAttribute("transform", `translate(${x} ${y}) rotate(${rot}) scale(${sx} ${sy})`);
const show = (el, on) => el.setAttribute("visibility", on ? "visible" : "hidden");

// Postavička s počátkem dole uprostřed, vysoká 304.
const victim = () => `<g data-v><g transform="translate(-150 -344)">${backBust().replace(/^<svg[^>]*>|<\/svg>$/g, "")}</g></g>`;
// Ruka s pěstí v počátku, rukáv vede doprava mimo obraz.
function arm(look, name) {
  const cuff = look.vest ? "#e8ecef" : look.tie ? "#fff" : look.coat;
  return `<g data-${name}><path d="M34 -20L900 -70V80L34 22Z" fill="${look.coat}" ${OUT}/>${look.vest ? `<path d="M96 -23L122 -25V26L96 24Z" fill="#e8ecef" ${OUT}/>` : ""}
    <path d="M18 -20H40V22H18Z" fill="${cuff}" ${OUT}/><path d="M20 -19Q-6 -27 -19 -14Q-27 2 -18 16Q-4 26 20 19Z" fill="${look.skin}" ${OUT}/><path d="M-20 -5H-4M-21 6H-5" ${OUT}/></g>`;
}
const brick = `<path d="M-32 -15H32V15H-32Z" fill="#c4532f" ${OUT}/><path d="M-20 -5H-8M6 4H20" stroke="#e58a5e" stroke-width="4" stroke-linecap="round"/>`;
const half = `<path d="M-16 -14H12L18 -4L10 4L17 14H-16Z" fill="#b84a29" ${OUT}/>`;
const starsAt = (x, y) => `<g data-stars transform="translate(${x} ${y})">${[-1, 0, 1].map(() => `<path d="M0 -15L4 -4L15 -4L6 3L10 14L0 7L-10 14L-6 3L-15 -4L-4 -4Z" fill="#ffe48a" ${OUT}/>`).join("")}</g>`;
function flyStars(g, k) { // k = 0–1 od zásahu
  show(g, k > 0 && k < 1);
  [...g.children].forEach((s, i) => pose(s, (i - 1) * 130 * k, -90 * k + 60 * k * k - (i === 1 ? 30 * k : 0), 200 * k, 1.2 - k * .7));
}
const squash = (v, x, y, k) => { const q = k > 0 && k < 1 ? Math.sin(k * Math.PI) * (1 - k) : 0; pose(v, x, y, 0, 1 + q * .13, 1 - q * .26); };

// Rákoska i tyč: ruka se rozmáchne a dopadne na helmu. at = okamžik zásahu v periodě P.
function swing(e, t, P, at, high) {
  const p = t % P, a = p < at ? mix(high, 8, (p / at) ** 3) : mix(8, high, smooth(seg(p, at + .12, P)));
  pose(e.weapon, 362, 160, a); pose(e.arm, 362, 160, (a - 8) * .3);
  const since = p >= at ? (p - at) / .35 : 0;
  squash(e.v, 200, 440, since); flyStars(e.stars, since);
}

const HILL = x => mix(236, 428, smooth(seg(x, 125, 320)));
const hillPath = () => { let d = "M-900 236"; for (let x = 100; x <= 340; x += 12) d += `L${x} ${HILL(x).toFixed(1)}`; return d + "L1300 428V1400H-900Z"; };

const PUNISHMENTS = [
  { id: "bricks", title: "ti hází cihly na helmu!",
    hits: [.55, 1.3, 2.05, 2.8, 3.55, 4.3],
    beats: ["Cink!", "Bum!", "Au!", "Další?", "Stavíš dům?", "Helma drží!"].map((w, i) => [.55 + i * .75, w, "whack"]),
    svg: l => victim() + [[70, 424, -8], [330, 426, 10], [132, 430, 5], [262, 428, -6], [198, 432, 2], [100, 398, 14]].map(([x, y, r]) => `<g data-pile><g transform="translate(${x} ${y}) rotate(${r})">${half}</g></g>`).join("") +
      `<g data-half>${half}</g><g data-half>${half}</g>` + arm(l, "arm") + `<g data-brick>${brick}</g>` + starsAt(200, 128),
    frame(e, t) {
      const n = Math.floor((t - .02) / .75), p = Math.max(0, t - .02 - Math.max(0, n) * .75), i = Math.max(0, n); // zásah v p = .53
      const back = smooth(seg(p, 0, .2)), fwd = seg(p, .2, .32), rest = smooth(seg(p, .4, .7));
      const hx = mix(mix(mix(352, 392, back), 322, fwd), 352, rest), hy = mix(mix(mix(190, 120, back), 112, fwd), 190, rest);
      pose(e.arm, hx, hy, mix(mix(0, 12, back), -10, fwd) * (1 - rest));
      const k = seg(p, .32, .53), fly = p >= .32;
      show(e.brick, i < 6 && p < .53);
      pose(e.brick, fly ? mix(300, 204, k) : hx - 26, fly ? mix(104, 122, k) - Math.sin(k * Math.PI) * 34 : hy - 14, fly ? -200 * k : 0);
      const hit = i < 6 && p >= .53 ? p - .53 : i > 0 ? p + .22 : 0; // čas od posledního zásahu
      e.half.forEach((h, j) => { const s = j ? 1 : -1; show(h, hit > 0 && hit < .6); pose(h, 200 + s * (20 + 260 * hit), 120 - 220 * hit + 1300 * hit * hit, s * 500 * hit); });
      e.pile.forEach((b, j) => show(b, t > .55 + j * .75 + .45));
      squash(e.v, 200, 440, hit / .35); flyStars(e.stars, hit / .5);
    } },
  { id: "cane", title: "tě mlátí rákoskou!",
    beats: ["Au!", "Plesk!", "Jauvajs!", "Prásk!", "Už to vím!", "Au, au!", "Budu číst!", "Dost!"].map((w, i) => [.25 + i * .625, w, "whack"]),
    svg: l => victim() + `<g data-weapon><path d="M34 -4Q-90 6 -236 0" fill="none" stroke="#2b1712" stroke-width="18" stroke-linecap="round"/><path d="M34 -4Q-90 6 -236 0" fill="none" stroke="#d9a94e" stroke-width="10" stroke-linecap="round"/><path d="M-60 -3v11M-120 -3v10M-180 -4v10" stroke="#8a5a22" stroke-width="4"/></g>` + arm(l, "arm") + starsAt(200, 128),
    frame(e, t) { swing(e, t, .625, .25, 62); } },
  { id: "bar", title: "přitvrdil a vzal si železnou tyč!",
    beats: ["Cink!", "Bim!", "Bam!", "Tyč to vzdala!"].map((w, i) => [.5 + i * 1.25, w, "clang"]),
    svg: l => victim() + `<g data-weapon><path data-bar fill="none" stroke="#2b1712" stroke-width="22" stroke-linecap="round"/><path data-bar fill="none" stroke="#8d99a6" stroke-width="14" stroke-linecap="round"/><path data-bar fill="none" stroke="#dfe7ee" stroke-width="4" stroke-linecap="round" stroke-dasharray="3 13"/></g>` + arm(l, "arm") + starsAt(200, 128),
    frame(e, t) { // tyč se každým zásahem víc ohne, helma ne
      const a = Math.floor((t + .75) / 1.25) * 27 * Math.PI / 180;
      const x = -150 - 90 * Math.cos(a), y = 90 * Math.sin(a);
      e.bar.forEach(b => b.setAttribute("d", `M34 0H-112Q-156 0 ${x.toFixed(1)} ${y.toFixed(1)}`));
      swing(e, t, 1.25, .5, 72);
    } },
  { id: "foam", title: "tě balí do pěnové izolace a posílá z kopce!", scene: true,
    beats: [[.1, "Šust, šust…", "step"], [.8, "To hřeje!", "step"], [1.75, "Hej!", "whack"], [2.4, "Kutálím se!", "roll"], [3.1, "Juchúúú!", "roll"], [3.95, "Žuch!", "whack"], [4.4, "Měkké přistání!", "good"]],
    svg: l => `<path d="${hillPath()}" fill="#7da345" ${OUT}/><path d="M-900 262H96M150 300L250 420M345 454H1300" fill="none" stroke="#5f8636" stroke-width="7" stroke-linecap="round" stroke-dasharray="26 40"/>
      <g data-roll><g data-body>${victim()}</g>${[0, 1, 2, 3, 4].map(i => `<g data-strip><path d="M-68 0Q0 10 68 0V-32Q0 -22 -68 -32Z" fill="${i % 2 ? "#f2a9bd" : "#f7bccb"}" ${OUT}/><path d="M-50 -12h10M-14 -8h10M24 -9h10" stroke="#fff" stroke-width="4" stroke-linecap="round"/></g>`).join("")}</g>
      <g data-spool><circle r="26" fill="#f7bccb" ${OUT}/><path d="M0 0Q8 -8 12 2Q8 14 -6 12Q-18 2 -8 -12Q8 -22 20 -8" fill="none" ${OUT}/></g>` + arm(l, "arm"),
    frame(e, t) {
      const go = seg(t, 1.85, 3.9), k = go < .5 ? 1.7 * go * go + .15 * go : 1 - (1 - go) ** 2 * 2, x = mix(76, 312, k), r = 720 * k, a = r * Math.PI / 180;
      const lift = Math.abs(Math.cos(a)) * 102 + Math.abs(Math.sin(a)) * 68, hop = t > 3.9 ? Math.abs(Math.sin((t - 3.9) * 9)) * 16 * (1 - seg(t, 3.9, 4.4)) : 0;
      pose(e.roll, x, HILL(x) - lift - hop, r + (t > 1.6 && t < 1.85 ? (t - 1.6) * 40 : 0) * (go ? 0 : 1));
      const open = smooth(seg(t, 4.3, 4.6));
      pose(e.body, 0, mix(36, 80, open), 0, .5);
      e.strip.forEach((s, i) => { const w = seg(t, .1 + i * .28, .38 + i * .28); show(s, w > 0); pose(s, (w - 1) * 68, mix(100 - i * 27, 102 - i * 7, open), 0, Math.max(.01, w) * (1 + open * .35), 1 - open * .55); });
      const n = Math.min(4, Math.floor(Math.max(0, t - .1) / .28)), w = seg(t, .1 + n * .28, .38 + n * .28), off = smooth(seg(t, 1.5, 1.7));
      show(e.spool, t < 1.55); pose(e.spool, 76 + mix(-68, 68, w), 219 - n * 27, t * 700);
      const push = seg(t, 1.7, 1.85), gone = seg(t, 2, 2.4);
      pose(e.arm, t < 1.5 ? 76 + mix(-68, 68, w) - 24 : mix(mix(mix(120, -60, off), 0, push), -1000, gone), t < 1.5 ? 219 - n * 27 : mix(111, 150, off), 0, -1, 1);
    } },
  { id: "concrete", title: "tě zalévá do betonu a hází do vody!", scene: true,
    beats: [[.1, "Kap, kap…", "pour"], [.9, "Studí to!", "pour"], [1.65, "Už to tuhne!", "step"], [2.35, "Ne, ne, ne!", "whack"], [2.95, "Žbluňk!", "splash"], [3.4, "Blub, blub…", "bubble"], [3.95, "Umím plavat!", "good"]],
    svg: l => `<path d="M-900 250H196V1400H-900Z" fill="#a08f80" ${OUT}/><path d="M-900 296H196M-900 342H196M-900 388H196M60 250V296M140 296V342M40 342V388" fill="none" stroke="#6f6055" stroke-width="4"/>
      <g data-block><g data-in transform="translate(0 32) scale(.5)">${victim()}</g><path data-mass fill="#a9adb0" ${OUT}/><g data-form><path d="M-88 -52H-72V68H-88ZM72 -52H88V68H72Z" fill="#c9924f" ${OUT}/><path d="M-94 -30H94V-18H-94ZM-94 34H94V46H-94Z" fill="#dba863" ${OUT}/></g></g>
      <g data-swim><g transform="scale(.5)">${victim()}</g></g>
      <path data-stream fill="none" stroke="#a9adb0" stroke-width="16" stroke-linecap="round"/><g data-hose><path d="M8 -12Q60 -60 900 -70" fill="none" stroke="#2b1712" stroke-width="30"/><path d="M8 -12Q60 -60 900 -70" fill="none" stroke="#4a5158" stroke-width="21"/><path d="M-14 14L-10 -22H18L16 14Z" fill="#717b84" ${OUT}/></g>
      ${arm(l, "arm")}${arm(l, "push")}
      <path d="M198 346Q214 336 230 346T262 346T294 346T326 346T358 346T390 346T422 346T454 346H1400V1400H198Z" fill="#2c8494" ${OUT}/><path d="M225 384h40M320 400h50M430 380h60M250 432h60M380 440h40" stroke="#8fd0d6" stroke-width="5" stroke-linecap="round"/>
      <g data-ring><path d="M-88 0A88 24 0 0 0 88 0" fill="none" stroke="#2b1712" stroke-width="30" stroke-linecap="round"/><path d="M-88 0A88 24 0 0 0 88 0" fill="none" stroke="#fff" stroke-width="22" stroke-linecap="round"/><path d="M-88 0A88 24 0 0 0 88 0" fill="none" stroke="#e2382c" stroke-width="22" stroke-dasharray="30 32"/></g>
      ${"<g data-drop><circle r='11' fill='#8fd0d6' stroke='#2b1712' stroke-width='4'/></g>".repeat(8)}`,
    frame(e, t) {
      const fill = seg(t, .15, 1.5), top = mix(66, -46, fill), off = seg(t, 1.8, 2.15), f = seg(t, 2.4, 2.95), sink = seg(t, 2.95, 3.3);
      e.mass.setAttribute("d", `M-72 68V${top}Q-36 ${top - 7 * (1 - off)} 0 ${top}T72 ${top}V68Z`); show(e.mass, fill > 0);
      show(e.form, off < 1); pose(e.form, 0, off * off * 60, 0, 1 + off * .5, 1 - off * .8); e.form.setAttribute("opacity", 1 - off);
      const nudge = seg(t, 2.25, 2.4);
      show(e.block, t < 3.3);
      pose(e.block, mix(98 + nudge * 22, 292, f), 182 - Math.sin(f * Math.PI) * 46 + f * f * 130 + sink * 190, nudge * 8 + f * 60 + sink * 30);
      show(e.stream, fill > 0 && fill < 1); e.stream.setAttribute("d", `M154 34Q${152 + Math.sin(t * 30) * 3} 90 152 ${182 + top}`);
      const away = smooth(seg(t, 1.5, 1.9)) * 1000; pose(e.hose, 154 + away, 22); pose(e.arm, 186 + away, 6, -4);
      pose(e.push, mix(mix(-90, -4, seg(t, 2.1, 2.4)), -1000, seg(t, 2.5, 3)), 190, 0, -1, 1); show(e.push, t > 1.9);
      const up = seg(t, 3.75, 4.05), bob = t > 4.05 ? Math.sin((t - 4.05) * 7) * 5 : 0, y = mix(560, 384, smooth(up)) - Math.sin(up * Math.PI) * 60 + bob;
      show(e.swim, up > 0); show(e.ring, up > 0); pose(e.swim, 292, y, bob * .8); pose(e.ring, 292, Math.min(y - 32, 520), bob * .8);
      e.drop.forEach((d, i) => { // šplouchnutí, bubliny, druhé šplouchnutí
        const s = t < 3.4 ? (t - 2.95) / .5 : t < 3.75 ? -1 : (t - 3.8) / .5, u = (i - 3.5) / 3.5;
        if (s >= 0) { show(d, s < 1); pose(d, 292 + u * 130 * s + u * 30, 340 - (190 - Math.abs(u) * 80) * s + 230 * s * s, 0, 1.1 - s * .5); }
        else { const q = (t * 2.2 + i * .31) % 1; show(d, t > 3.3 && i < 5); pose(d, 292 + ((i * 37) % 70) - 35, 430 - q * 90, 0, .5 + q * .4); }
      });
    } }
];

// Přehraje n-tý trest v pořadí; sound = zvuky ze hry.
async function punish(foe, n, sound) {
  const g = PUNISHMENTS[n % PUNISHMENTS.length], box = document.getElementById("cane"), stage = document.getElementById("gag"), word = document.getElementById("ouch");
  document.getElementById("caneTitle").textContent = `${foe.name} ${g.title}`;
  box.className = g.id + (g.scene ? " scene" : ""); word.textContent = "";
  stage.innerHTML = g.svg(foe.look);
  const e = {}; // prvky podle data-atributu; opakované jako pole
  for (const el of stage.querySelectorAll("*")) for (const k of Object.keys(el.dataset)) e[k] = e[k] ? [].concat(e[k], el) : el;
  const calm = matchMedia("(prefers-reduced-motion:reduce)").matches, t0 = performance.now();
  let beat = 0, on = true;
  const draw = () => {
    if (!on) return;
    const t = Math.min(PUNISH - 1, performance.now() - t0) / 1000;
    g.frame(e, calm ? Math.floor(t) + .6 : t);
    while (beat < g.beats.length && t >= g.beats[beat][0]) { const [, w, s] = g.beats[beat++]; word.textContent = w; sound[s](); }
    requestAnimationFrame(draw);
  };
  g.frame(e, 0); box.hidden = false; draw();
  await new Promise(r => setTimeout(r, PUNISH));
  on = false; box.hidden = true; stage.replaceChildren();
}
