/* Prumo: erga o prédio andar por andar. Um toque solta a laje; o que sobra para fora é cortado. */
(() => {
'use strict';
const { clamp, easeOut, easeOutBack, hash, hex, mix, rgb, rr } = VJ.util;
const HL = 640, SH = 24, TAU = Math.PI * 2, rnd = Math.random, LOCK = 0.6;
const BONE = '#F2EEE6', ACC = '#FFB86B';
const FONT = "'Outfit',system-ui,sans-serif";

let W = 300, scale = 1, GY = 520, ctx = null;
const STOPS = [0, 12, 28, 50];
const SK = [['#121937', '#4A3560'], ['#0E1430', '#33294F'], ['#080C20', '#191A3A'], ['#04050C', '#0A0C1E']].map(p => p.map(hex));
function skyAt(a) { let i = 0; while (i < STOPS.length - 2 && a > STOPS[i + 1]) i++; let t = clamp((a - STOPS[i]) / (STOPS[i + 1] - STOPS[i]), 0, 1); t = t * t * (3 - 2 * t); return [mix(SK[i][0], SK[i + 1][0], t), mix(SK[i][1], SK[i + 1][1], t)]; }
/* concreto claro; os andares de baixo afundam na bruma violeta do entardecer */
const F0 = hex('#EAE3D6'), F1 = hex('#C9BFB4'), DEEP = [92, 78, 118], AMB = hex('#FFB86B'), HORIZ = [214, 128, 92];
const floorCol = (i, depth) => { const c = mix(F0, F1, (hash(i * 91 + 7) % 100) / 100 * 0.5); return depth > 0 ? mix(c, DEEP, clamp(depth / 16, 0, 1) * 0.46) : c; };

const STARS = []; for (let i = 0; i < 64; i++) STARS.push({ x: rnd(), y: rnd(), r: i % 9 === 0 ? 1.25 : 0.45 + rnd() * 0.5, a: i % 9 === 0 ? 0.95 : 0.3 + rnd() * 0.45, tw: i % 4 === 0, ph: rnd() * 6.28 });
const pieces = []; for (let i = 0; i < 14; i++) pieces.push({ on: false, x: 0, wy: 0, w: 0, vx: 0, vy: 0, rot: 0, vr: 0, i: 0, age: 0, hit: false });
const parts = []; for (let i = 0; i < 140; i++) parts.push({ on: false, type: 0, x: 0, wy: 0, vx: 0, vy: 0, life: 0, max: 1, size: 3 });
const G = { slabs: [], cur: null, n: 0, score: 0, streak: 0, w0: 150, lock: 0, landT: 9, cam: 0, z: 1, alt: 0, par: 0, shake: 0, flash: 0, t: 0, rings: [], pops: [], dir: 1, plane: null, planeT: 6, demo: true };

/* ----- som ----- */
const PENTA = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24];
let A = null;
const sfx = {
  drop() { A.voice({ type: 'sine', f1: 150, f2: 52, dur: 0.16, vol: 0.42 }); A.noise({ dur: 0.1, vol: 0.14, ft: 'lowpass', freq: 600 }); },
  cut() { A.noise({ dur: 0.18, vol: 0.09, ft: 'highpass', freq: 1400 }); A.voice({ type: 'triangle', f1: 280, f2: 110, dur: 0.14, vol: 0.07 }); },
  perfect(k) { const b = 392 * Math.pow(2, PENTA[Math.min(k, PENTA.length - 1)] / 12); A.voice({ type: 'sine', f1: b, dur: 0.5, vol: 0.2, send: 0.4 }); A.voice({ type: 'sine', f1: b * 2, dur: 0.3, vol: 0.06, at: 0.05, send: 0.3 }); },
  bonus() { A.voice({ type: 'sine', f1: 1174.7, dur: 0.22, vol: 0.1, at: 0.1, send: 0.35 }); A.voice({ type: 'sine', f1: 1568, dur: 0.3, vol: 0.08, at: 0.18, send: 0.4 }); },
  over() { A.voice({ type: 'sine', f1: 120, f2: 38, dur: 0.7, vol: 0.45 }); A.noise({ dur: 0.4, vol: 0.2, ft: 'lowpass', freq: 500 }); A.voice({ type: 'triangle', f1: 294, f2: 147, dur: 0.6, vol: 0.08, send: 0.3 }); },
};

/* ----- regra (a mesma do jogo original) ----- */
function newTower() {
  const w0 = Math.min(150, Math.round(W * 0.5)); G.w0 = w0;
  G.slabs = [{ x: W / 2 - w0 / 2, w: w0, i: 0, shine: 0 }]; G.n = 0; G.score = 0; G.streak = 0; G.landT = 9; G.demo = false;
  for (const p of pieces) p.on = false; for (const p of parts) p.on = false; G.rings.length = 0; G.pops.length = 0;
  spawnCur();
}
function demoTower() {
  newTower(); G.demo = true;
  let x = G.slabs[0].x, w = G.w0;
  for (let i = 1; i <= 7; i++) { if (i % 2 === 0) { const c = 3 + hash(i * 7) % 5; w -= c; if (hash(i) & 1) x += c; } G.slabs.push({ x, w, i, shine: 0 }); }
  G.n = 7; spawnCur(); G.cur.w = G.slabs[7].w;
}
function spawnCur() {
  const top = G.slabs[G.n]; G.dir = -G.dir;
  G.cur = { x: G.dir > 0 ? -top.w * 0.5 : W - top.w * 0.5, w: top.w, dir: G.dir, i: G.n + 1 };
  G.lock = G.n === 0 ? 0.35 : LOCK;
}
let easy = false; // fácil: laje mais lenta e encaixe mais folgado; difícil é a regra do ranking online
const speed = () => Math.min(160 + 5 * G.n, 360) * clamp(W / 300, 1, 1.25) * (easy ? 0.68 : 1);
function spawnPiece(x, wy, w, vx, i) {
  let p = null; for (const q of pieces) if (!q.on) { p = q; break; } if (!p) p = pieces[0];
  p.on = true; p.x = x; p.wy = wy; p.w = w; p.vx = vx; p.vy = 50; p.rot = 0; p.vr = (vx > 0 ? 1 : -1) * (1.2 + rnd() * 2.2); p.i = i; p.age = 0; p.hit = false;
}
function addP(type, x, wy, vx, vy, life, size) {
  let p = null; for (const q of parts) if (!q.on) { p = q; break; } if (!p) return;
  p.on = true; p.type = type; p.x = x; p.wy = wy; p.vx = vx; p.vy = vy; p.life = life; p.max = life; p.size = size;
}
const MSGS = [[0, 'Toda obra começa pelo primeiro andar.'], [3, 'A laje escapou. Acontece nas melhores obras.'], [10, 'Daqui de cima já se vê a cidade inteira.'], [20, 'O prédio passou das nuvens.'], [35, 'O edifício mais alto da cidade é seu.']];
function msgFor(s) { let m = MSGS[0][1]; for (const e of MSGS) if (s >= e[0]) m = e[1]; return m; }

function drop() {
  if (vj.state !== 'play' || G.lock > 0 || !G.cur) return;
  const top = G.slabs[G.n], c = G.cur, dx = c.x - top.x, tol = easy ? (G.n < 5 ? 18 : 13) : G.n < 5 ? 9 : 6, lvl = (G.n + 2) * SH;
  let nx, nw, perfect = false, bonus = 0;
  if (Math.abs(dx) <= tol) {
    perfect = true; G.streak++; nx = top.x; nw = c.w;
    if (G.streak >= 2) { nw = Math.min(G.w0, c.w + 6); nx = top.x + top.w / 2 - nw / 2; }
    if (G.streak % 3 === 0) bonus = 1;
  } else {
    const L = Math.max(c.x, top.x), R = Math.min(c.x + c.w, top.x + top.w), ow = R - L;
    if (ow <= 0.5) { spawnPiece(c.x, lvl, c.w, dx > 0 ? 70 : -70, c.i); G.cur = null; G.streak = 0; endGame(); return; }
    if (c.x < L - 0.01) spawnPiece(c.x, lvl, L - c.x, -(45 + rnd() * 40), c.i);
    if (c.x + c.w > R + 0.01) spawnPiece(R, lvl, c.x + c.w - R, 45 + rnd() * 40, c.i);
    nx = L; nw = ow; G.streak = 0; sfx.cut();
    for (let k = 0; k < 5; k++) addP(0, (k & 1 ? R : L) + (rnd() - 0.5) * 8, lvl - SH * 0.4, (k & 1 ? 1 : -1) * (15 + rnd() * 35), 10 + rnd() * 30, 0.5 + rnd() * 0.4, 1.5 + rnd() * 2);
  }
  G.n++;
  G.slabs.push({ x: nx, w: nw, i: G.n, shine: perfect ? 1 : 0, pf: perfect });
  G.score += 1 + bonus; vj.setScore(G.score); G.landT = 0;
  sfx.drop(); vj.haptic(perfect ? 14 : 8);
  for (let k = 0; k < 5; k++) addP(0, nx + rnd() * nw, lvl - SH, (rnd() - 0.5) * 50, 8 + rnd() * 22, 0.45 + rnd() * 0.4, 1.2 + rnd() * 2);
  if (perfect) {
    G.rings.push({ x: nx, w: nw, wy: lvl - SH, t: 0 });
    for (let k = 0; k < 9; k++) addP(1, nx + rnd() * nw, lvl - SH * 0.5, (rnd() - 0.5) * 110, 30 + rnd() * 90, 0.6 + rnd() * 0.5, 1.2 + rnd() * 1.6);
    G.pops.push({ t: 0, text: G.streak >= 2 ? 'NO PRUMO ×' + G.streak : 'NO PRUMO', x: nx + nw / 2, wy: lvl + 8, col: BONE });
    sfx.perfect(G.streak - 1);
    if (bonus) { G.pops.push({ t: -0.12, text: 'BÔNUS +1', x: nx + nw / 2, wy: lvl + 30, col: ACC }); sfx.bonus(); }
  }
  spawnCur();
}
function endGame() {
  G.shake = 5; G.flash = 0.22; sfx.over(); vj.haptic([30, 40, 60]);
  vj.over(G.score, { msg: msgFor(G.score), delay: 900 });
}

function moveCur(dt, v) {
  const c = G.cur; if (!c) return;
  c.x += c.dir * v * dt; const lo = -c.w * 0.5, hi = W - c.w * 0.5;
  if (c.x > hi) { c.x = hi - (c.x - hi); c.dir = -1; } else if (c.x < lo) { c.x = lo + (lo - c.x); c.dir = 1; }
}
function update(dt) {
  G.t += dt;
  const st = vj.state;
  G.alt += (G.n - G.alt) * (1 - Math.exp(-dt * 2.2));
  G.par += ((st === 'over' ? 0 : G.n) - G.par) * (1 - Math.exp(-dt * 2.2));
  let camT = 0, zT = 1;
  if (st === 'play') camT = Math.max(0, HL * 0.5 - GY + (G.n + 1) * SH);
  else if (st === 'over') zT = clamp((GY - 150) / ((G.n + 1) * SH + 14), 0.22, 1);
  G.cam += (camT - G.cam) * (1 - Math.exp(-dt * (st === 'over' ? 3 : 5)));
  G.z += (zT - G.z) * (1 - Math.exp(-dt * 3));
  G.landT += dt; G.shake *= Math.exp(-9 * dt); G.flash = Math.max(0, G.flash - dt * 2.2);
  for (const s of G.slabs) if (s.shine > 0) s.shine = Math.max(0, s.shine - dt * 2);
  if (st === 'play') { if (G.lock > 0) G.lock = Math.max(0, G.lock - dt); moveCur(dt, speed()); }
  else if (st === 'start') { moveCur(dt, 110); G.lock = 0; }
  for (const p of pieces) {
    if (!p.on) continue; p.age += dt; p.vy -= 900 * dt; p.wy += p.vy * dt; p.x += p.vx * dt; p.rot += p.vr * dt;
    if (!p.hit && p.wy - SH <= 0 && p.vy < 0) { p.hit = true; p.wy = SH; p.vy = -p.vy * 0.25; p.vx *= 0.5; p.vr *= 0.4; }
    if (p.age > 1.9 || p.wy < -HL * 2) p.on = false;
  }
  for (const p of parts) {
    if (!p.on) continue; p.life -= dt; if (p.life <= 0) { p.on = false; continue; }
    p.vy -= (p.type === 1 ? 160 : 40) * dt; p.x += p.vx * dt; p.wy += p.vy * dt;
  }
  for (let i = G.rings.length - 1; i >= 0; i--) { const r = G.rings[i]; r.t += dt * 2.2; if (r.t >= 1) G.rings.splice(i, 1); }
  for (let i = G.pops.length - 1; i >= 0; i--) { const p = G.pops[i]; p.t += dt; if (p.t > 1.1) G.pops.splice(i, 1); }
  // um avião cruza o céu de vez em quando
  if (!G.plane) { G.planeT -= dt; if (G.planeT <= 0) { const d = rnd() < 0.5 ? 1 : -1; G.plane = { x: d > 0 ? -20 : W + 20, y: HL * (0.1 + rnd() * 0.22), dir: d }; G.planeT = 14 + rnd() * 10; } }
  else { G.plane.x += G.plane.dir * 26 * dt; G.plane.y -= 1.2 * dt; if (G.plane.x < -30 || G.plane.x > W + 30) G.plane = null; }
}

/* ----- desenho ----- */
function drawSky() {
  const sk = skyAt(G.alt), alt = G.alt, par = G.par;
  const g = ctx.createLinearGradient(0, 0, 0, HL); g.addColorStop(0, rgb(sk[0])); g.addColorStop(1, rgb(sk[1])); ctx.fillStyle = g; ctx.fillRect(0, 0, W, HL);
  // estrelas: poucas, nítidas, somem perto do horizonte
  const sa = 0.5 + 0.5 * clamp(alt / 24, 0, 1);
  ctx.fillStyle = BONE;
  for (const s of STARS) {
    const y = (s.y * HL + par * 1.4) % (HL * 0.8), a = sa * s.a * (1 - y / (HL * 0.8)) * (s.tw ? 0.6 + 0.4 * Math.sin(G.t * 1.1 + s.ph) : 1);
    if (a < 0.03) continue; ctx.globalAlpha = a; ctx.beginPath(); ctx.arc(s.x * W, y, s.r, 0, TAU); ctx.fill();
  }
  ctx.globalAlpha = 1;
  // lua cheia com halo duplo
  const mx = W * 0.79, my = HL * 0.285 + par * 2.2;
  if (my < HL + 80) {
    let rg = ctx.createRadialGradient(mx, my, 12, mx, my, 120); rg.addColorStop(0, 'rgba(255,226,196,.2)'); rg.addColorStop(0.35, 'rgba(255,214,180,.07)'); rg.addColorStop(1, 'rgba(255,214,180,0)');
    ctx.fillStyle = rg; ctx.fillRect(mx - 120, my - 120, 240, 240);
    rg = ctx.createRadialGradient(mx - 5, my - 5, 2, mx, my, 17); rg.addColorStop(0, '#FFF9EC'); rg.addColorStop(1, '#EADFC9');
    ctx.fillStyle = rg; ctx.beginPath(); ctx.arc(mx, my, 17, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(150,130,120,.14)';
    for (const q of [[-5, -3, 4.2], [5, 5, 3], [4, -7, 1.8]]) { ctx.beginPath(); ctx.arc(mx + q[0], my + q[1], q[2], 0, TAU); ctx.fill(); }
  }
  if (G.plane) { const p = G.plane, on = (G.t * 1.6) % 1 < 0.18; ctx.fillStyle = on ? '#FF6B5E' : 'rgba(242,238,230,.55)'; ctx.beginPath(); ctx.arc(p.x, p.y, on ? 1.8 : 1.1, 0, TAU); ctx.fill(); }
  // clarão do horizonte e três planos de cidade, cada um mais escuro
  const hy = GY + par * SH * 0.12;
  if (hy - 300 < HL) {
    const hg = ctx.createLinearGradient(0, hy - 300, 0, hy); hg.addColorStop(0, 'rgba(214,128,92,0)'); hg.addColorStop(0.6, 'rgba(214,128,92,.22)'); hg.addColorStop(1, 'rgba(240,160,104,.62)');
    ctx.fillStyle = hg; ctx.fillRect(0, hy - 300, W, HL - hy + 300);
  }
  skyline(mix(sk[1], HORIZ, 0.34), GY + par * SH * 0.12, 0.62, 52, 1, 0.22);
  haze(GY + par * SH * 0.12, 0.2);
  skyline(mix(sk[1], [34, 28, 52], 0.62), GY + par * SH * 0.19, 0.82, 40, 2, 0.4);
  haze(GY + par * SH * 0.19, 0.13);
  skyline([16, 16, 30], GY + par * SH * 0.28, 0.6, 30, 3, 0.6);
  // véu de nuvens que o prédio atravessa lá pelo vigésimo andar
  const ca = clamp(G.cam / 220, 0, 1);
  if (ca > 0.01) {
    const cy = GY + G.cam * 0.72 - 20 * SH * 0.72 - 110;
    for (let k = 0; k < 5; k++) {
      const h = hash(k * 733 + 11), x = ((h % 1000) / 1000 * (W + 300) + G.t * (5 + k * 2)) % (W + 300) - 150, y = cy + (k - 2) * 38 + (h >>> 12) % 20, rw = 110 + (h >>> 8) % 90;
      if (y < -40 || y > HL + 40) continue;
      ctx.save(); ctx.translate(x, y); ctx.scale(1, 0.16);
      const cg = ctx.createRadialGradient(0, 0, 0, 0, 0, rw); cg.addColorStop(0, 'rgba(226,214,226,' + (0.22 * ca).toFixed(3) + ')'); cg.addColorStop(1, 'rgba(226,214,226,0)');
      ctx.fillStyle = cg; ctx.beginPath(); ctx.arc(0, 0, rw, 0, TAU); ctx.fill(); ctx.restore();
    }
  }
}
function haze(base, a) {
  if (base - 150 > HL) return;
  const g = ctx.createLinearGradient(0, base - 150, 0, base); g.addColorStop(0, 'rgba(214,128,92,0)'); g.addColorStop(1, 'rgba(226,140,100,' + a + ')');
  ctx.fillStyle = g; ctx.fillRect(0, base - 150, W, HL - base + 150);
}
function skyline(col, base, hk, step, seed, winA) {
  if (base - 190 * hk > HL) return;
  const n = Math.ceil(W / step) + 2;
  ctx.fillStyle = rgb(col); ctx.beginPath();
  for (let k = -1; k < n; k++) {
    const h = hash(k * 131 + seed * 977), bw = step * 0.62 + h % Math.round(step * 0.45), bh = (30 + (h >>> 4) % 118) * hk, x = k * step + (h >>> 12) % 10 - 5, top = base - bh;
    if (top > HL) continue;
    ctx.rect(x, top, bw, HL - top + 10);
    const kind = (h >>> 20) % 5;
    if (kind === 0) ctx.rect(x + bw * 0.2, top - 8 * hk, bw * 0.6, 9 * hk);
    else if (kind === 1) ctx.rect(x + bw * 0.5 - 0.6, top - 18 * hk, 1.2, 19 * hk);
    else if (kind === 2) { ctx.moveTo(x, top + 1); ctx.lineTo(x + bw, top - 11 * hk); ctx.lineTo(x + bw, top + 1); ctx.closePath(); }
  }
  ctx.fill();
  ctx.fillStyle = 'rgba(255,208,150,' + winA + ')';
  for (let k = -1; k < n; k++) {
    const h = hash(k * 131 + seed * 977), bw = step * 0.62 + h % Math.round(step * 0.45), bh = (30 + (h >>> 4) % 118) * hk, x = k * step + (h >>> 12) % 10 - 5, top = base - bh;
    const cols = Math.floor((bw - 5) / 5), rows = Math.min(14, Math.floor((Math.min(HL, base) - top - 6) / 7));
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { if (hash(h + r * 31 + c * 7) % 9) continue; ctx.fillRect(x + 3.5 + c * 5, top + 5 + r * 7, 1.6, 2.6); }
  }
}
function slabOff(i) { const d = G.n - i; if (d > 7 || G.landT > 1.2) return 0; return 4 * Math.exp(-9 * G.landT) * Math.cos(20 * G.landT) * Math.pow(0.5, d); }
/* um andar: beiral da laje, corpo sombreado de um lado, janelas. kind 0 comum, 1 no prumo (beiral âmbar), 2 a laje em movimento */
function drawFloor(x, y, w, i, shine, alpha, kind, depth) {
  const c = kind === 2 ? AMB : floorCol(i, depth || 0);
  ctx.globalAlpha = alpha;
  const g = ctx.createLinearGradient(x, 0, x + w, 0);
  g.addColorStop(0, rgb(mix(c, [24, 20, 46], 0.3))); g.addColorStop(0.6, rgb(c)); g.addColorStop(1, rgb(mix(c, [255, 255, 255], 0.14)));
  ctx.fillStyle = g; ctx.fillRect(x, y + 3, w, SH - 3);
  const nwin = Math.floor((w - 7) / 14);
  if (nwin > 0) {
    const pad = (w - (nwin * 14 - 7.5)) / 2, dark = rgb(mix(c, kind === 2 ? [96, 44, 14] : [20, 20, 44], kind === 2 ? 0.55 : 0.74));
    for (let k = 0; k < nwin; k++) {
      const lit = kind !== 2 && hash(i * 57 + k * 13) % 5 < 2, wx = x + pad + k * 14;
      if (lit) { ctx.fillStyle = 'rgba(255,170,80,.22)'; ctx.fillRect(wx - 2, y + 7, 10.5, 15); }
      ctx.fillStyle = lit ? '#FFC062' : dark; rr(ctx, wx, y + 9, 6.5, 11, 1.4); ctx.fill();
      ctx.fillStyle = lit ? 'rgba(255,244,214,.75)' : 'rgba(255,255,255,.07)'; ctx.fillRect(wx + 0.8, y + (lit ? 15 : 9.8), 4.9, lit ? 4.2 : 1);
    }
  }
  ctx.fillStyle = 'rgba(14,12,30,.26)'; ctx.fillRect(x, y + 4, w, 1.8);
  ctx.fillStyle = kind === 1 ? ACC : rgb(mix(c, [255, 255, 255], kind === 2 ? 0.5 : 0.42)); rr(ctx, x - 1.5, y, w + 3, 4.2, 1.3); ctx.fill();
  if (shine > 0) {
    ctx.save(); ctx.beginPath(); ctx.rect(x - 1.5, y, w + 3, SH); ctx.clip();
    const sx = x + (1 - shine) * (w + 50) - 25; ctx.fillStyle = 'rgba(255,255,255,' + (0.55 * Math.sin(shine * Math.PI)).toFixed(3) + ')';
    ctx.beginPath(); ctx.moveTo(sx, y); ctx.lineTo(sx + 16, y); ctx.lineTo(sx + 4, y + SH); ctx.lineTo(sx - 12, y + SH); ctx.closePath(); ctx.fill(); ctx.restore();
  }
  ctx.globalAlpha = 1;
}
function label(s, x, y, size, col, weight) {
  ctx.font = (weight || 600) + ' ' + size + 'px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
  try { ctx.letterSpacing = '2.5px'; } catch (e) {}
  ctx.fillStyle = 'rgba(8,9,14,.6)'; ctx.fillText(s, x, y + 1.5); ctx.fillStyle = col; ctx.fillText(s, x, y);
  try { ctx.letterSpacing = '0px'; } catch (e) {}
}
/* espelho d'água ao pé do prédio: reflete o horizonte, a torre e a laje acesa */
function drawWater(gy, vis) {
  const x0 = W / 2 - vis, ww = vis * 2;
  let g = ctx.createLinearGradient(0, gy, 0, gy + 190); g.addColorStop(0, '#3A2A40'); g.addColorStop(0.3, '#17162A'); g.addColorStop(1, '#080910');
  ctx.fillStyle = g; ctx.fillRect(x0, gy, ww, HL * 4);
  g = ctx.createLinearGradient(0, gy, 0, gy + 60); g.addColorStop(0, 'rgba(240,160,104,.4)'); g.addColorStop(1, 'rgba(240,160,104,0)');
  ctx.fillStyle = g; ctx.fillRect(x0, gy, ww, 60);
  const nr = Math.min(G.slabs.length, 10);
  for (let i = 0; i < nr; i++) {
    const s = G.slabs[i], wob = Math.sin(G.t * 1.3 + i * 0.45) * (0.4 + i * 0.22), y0 = gy + 1 + i * 11, c = floorCol(0, 0);
    const rg = ctx.createLinearGradient(0, y0, 0, y0 + 11); rg.addColorStop(0, rgb(c, (0.11 * Math.pow(1 - i / 10, 1.4)).toFixed(3))); rg.addColorStop(1, rgb(c, (0.11 * Math.pow(1 - (i + 1) / 10, 1.4)).toFixed(3)));
    ctx.fillStyle = rg; ctx.fillRect(s.x + wob, y0, s.w, 11.3);
  }
  if (G.cur) { const cx = G.cur.x + G.cur.w / 2; ctx.save(); ctx.translate(cx, gy + 18); ctx.scale(1, 0.2); const rg = ctx.createRadialGradient(0, 0, 0, 0, 0, G.cur.w * 0.7); rg.addColorStop(0, 'rgba(255,184,107,.18)'); rg.addColorStop(1, 'rgba(255,184,107,0)'); ctx.fillStyle = rg; ctx.beginPath(); ctx.arc(0, 0, G.cur.w * 0.7, 0, TAU); ctx.fill(); ctx.restore(); }
  for (let k = 0; k < 18; k++) {
    const h = hash(k * 211 + 5), y = gy + 7 + h % 150, a = (0.05 + 0.1 * (0.5 + 0.5 * Math.sin(G.t * 1.1 + k * 1.7))) * (1 - (y - gy) / 165);
    if (a <= 0) continue;
    ctx.fillStyle = 'rgba(255,214,170,' + a.toFixed(3) + ')'; ctx.fillRect(x0 + ((h >>> 8) % 1000) / 1000 * ww + Math.sin(G.t * 0.7 + k) * 6, y, 8 + (h >>> 20) % 26, 1);
  }
  ctx.fillStyle = 'rgba(255,224,190,.4)'; ctx.fillRect(x0, gy - 0.4, ww, 0.9);
}
function drawWorld() {
  const z = G.z, vis = W / 2 / z + 80, gy = GY + G.cam;
  ctx.save();
  if (G.shake > 0.05 && !vj.calm) ctx.translate(Math.sin(G.t * 40) * G.shake * 0.6, Math.cos(G.t * 33) * G.shake * 0.4);
  ctx.translate(W / 2, GY); ctx.scale(z, z); ctx.translate(-W / 2, -GY);
  if (GY + (gy - GY) * z < HL + 10) drawWater(gy, vis);
  // embasamento
  const b = G.slabs[0];
  if (b) { ctx.fillStyle = '#12121F'; rr(ctx, b.x - 20, gy - 5, b.w + 40, 8, 2); ctx.fill(); ctx.fillStyle = 'rgba(255,220,190,.28)'; ctx.fillRect(b.x - 19, gy - 5, b.w + 38, 0.9); }
  for (let i = 0; i < G.slabs.length; i++) {
    const s = G.slabs[i], y = gy - (i + 1) * SH + slabOff(i), sy = GY + (y - GY) * z;
    if (sy < -SH * 2 || sy > HL + 20) continue;
    drawFloor(s.x, y, s.w, s.i, s.shine, 1, s.pf ? 1 : 0, G.n - i);
  }
  // cobertura: beiral final e antena com luz de obstáculo
  const ts = G.slabs[G.n];
  if (ts) {
    const py = gy - (G.n + 1) * SH + slabOff(G.n);
    ctx.fillStyle = rgb(mix(floorCol(ts.i, 0), [255, 255, 255], 0.5)); rr(ctx, ts.x - 1.5, py - 2.2, ts.w + 3, 3, 1.2); ctx.fill();
    if (!G.cur) { const px = ts.x + ts.w / 2; ctx.fillStyle = 'rgba(242,238,230,.7)'; ctx.fillRect(px - 0.6, py - 26, 1.2, 24); const on = (G.t * 1.2) % 1 < 0.5; if (on) { ctx.fillStyle = 'rgba(255,107,94,.25)'; ctx.beginPath(); ctx.arc(px, py - 27, 6, 0, TAU); ctx.fill(); } ctx.fillStyle = on ? '#FF6B5E' : 'rgba(255,107,94,.3)'; ctx.beginPath(); ctx.arc(px, py - 27, 2, 0, TAU); ctx.fill(); }
  }
  // laje em movimento, içada por dois cabos
  const c = G.cur;
  if (c) {
    const l0 = vj.state === 'play' ? G.lock / LOCK : 0, lk = l0 * l0 * l0, y = gy - (c.i + 1) * SH - 5 - lk * 30, a = 1 - lk * 0.7, cx = c.x + c.w / 2, hk = y - 26;
    // o cabo some antes de alcançar o título ou o placar
    const lim = GY + ((vj.state === 'start' ? vj.free.top + 14 : vj.safeT + 124) / scale - GY) / G.z, ct = Math.max(hk - 150, lim);
    if (ct < hk - 4) {
      const cg = ctx.createLinearGradient(0, ct, 0, ct + (hk - ct) * 0.75); cg.addColorStop(0, 'rgba(242,238,230,0)'); cg.addColorStop(1, 'rgba(242,238,230,.5)');
      ctx.globalAlpha = a; ctx.strokeStyle = cg; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.moveTo(cx, ct); ctx.lineTo(cx, hk); ctx.stroke();
    }
    ctx.globalAlpha = a * 0.5; ctx.strokeStyle = BONE;
    ctx.beginPath(); ctx.moveTo(c.x + 4, y); ctx.lineTo(cx, hk); ctx.lineTo(c.x + c.w - 4, y); ctx.stroke();
    ctx.globalAlpha = a; ctx.fillStyle = BONE; ctx.beginPath(); ctx.arc(cx, hk, 1.8, 0, TAU); ctx.fill();
    ctx.shadowColor = 'rgba(255,170,90,.7)'; ctx.shadowBlur = 22 * scale * vj.dpr; ctx.fillStyle = ACC; ctx.fillRect(c.x, y + 3, c.w, SH - 3); ctx.shadowBlur = 0;
    drawFloor(c.x, y, c.w, c.i, 0, a, 2, 0);
  }
  for (const p of pieces) {
    if (!p.on) continue;
    ctx.save(); ctx.translate(p.x + p.w / 2, gy - p.wy + SH / 2); ctx.rotate(p.rot);
    drawFloor(-p.w / 2, -SH / 2, p.w, p.i, 0, p.age > 1.1 ? Math.max(0, 1 - (p.age - 1.1) / 0.8) : 1, 2, 0); ctx.restore();
  }
  for (const r of G.rings) {
    const e = easeOut(r.t) * 14, y = gy - r.wy;
    rr(ctx, r.x - e, y - e, r.w + e * 2, SH + e * 2, 4 + e); ctx.lineWidth = 2 * (1 - r.t) + 0.4; ctx.strokeStyle = 'rgba(255,184,107,' + (1 - r.t).toFixed(3) + ')'; ctx.stroke();
  }
  for (const p of parts) {
    if (!p.on) continue; const a = clamp(p.life / p.max, 0, 1);
    ctx.globalAlpha = a * (p.type ? 1 : 0.5); ctx.fillStyle = p.type ? '#FFD9A3' : BONE; ctx.beginPath(); ctx.arc(p.x, gy - p.wy, p.size * (p.type ? a : 1), 0, TAU); ctx.fill();
  }
  ctx.globalAlpha = 1;
  for (const p of G.pops) {
    if (p.t < 0) continue; const k = p.t / 1.1, y = gy - p.wy - easeOut(k) * 26, s = 11.5 * (0.8 + 0.2 * easeOutBack(Math.min(1, p.t * 5)));
    ctx.globalAlpha = k < 0.6 ? 1 : 1 - (k - 0.6) / 0.4; label(p.text, p.x, y, s, p.col);
  }
  ctx.globalAlpha = 1; ctx.restore();
}
function draw(c) {
  ctx = c; ctx.scale(scale, scale);
  drawSky(); drawWorld();
  if (G.flash > 0 && !vj.calm) { ctx.fillStyle = 'rgba(242,238,230,' + (G.flash * 0.4).toFixed(3) + ')'; ctx.fillRect(0, 0, W, HL); }
}
function resize(w, h) {
  const oldW = W; scale = h / HL; W = w / scale; GY = HL * 0.74 - (vj ? vj.safeB : 0) * 0.6 / scale;
  if (Math.abs(oldW - W) > 0.01) { const d = (W - oldW) / 2; for (const s of G.slabs) s.x += d; if (G.cur) G.cur.x += d; for (const p of pieces) p.x += d; for (const r of G.rings) r.x += d; }
}

let vj = null;
vj = VJ.create({
  title: 'Prumo', tagline: 'Erga o prédio andar por andar. Solte cada laje no prumo.', accent: ACC, unit: ['andar', 'andares'],
  rank: { url: 'https://script.google.com/macros/s/AKfycbx25YgTNI-Mj7ebnarKoDWJ_owTt1yZ649fAijEglE_TBDXTJLt13lYi1Or7KL1eCtXRg/exec', jogo: 'empilhar', prefix: 'empilhar_', uidKey: 'jogos_uid' },
  modes: [{ id: 'facil', label: 'Fácil', note: 'Laje lenta · encaixe folgado', rank: { url: 'https://script.google.com/macros/s/AKfycbx25YgTNI-Mj7ebnarKoDWJ_owTt1yZ649fAijEglE_TBDXTJLt13lYi1Or7KL1eCtXRg/exec', jogo: 'empilhar_facil' } }, { id: 'dificil', label: 'Difícil', note: 'Laje rápida · encaixe justo', ranked: true }],
  onMode(m) { easy = m === 'facil'; },
  resize, update, draw,
  onStart() { newTower(); G.flash = 0; if (vj.rank.best === 0) vj.hint('Toque para soltar a laje'); },
  onHome() { demoTower(); },
});
A = vj.audio; easy = vj.mode === 'facil';
resize(vj.w, vj.h); demoTower();
vj.canvas.addEventListener('pointerdown', e => { e.preventDefault(); if (vj.state === 'play') { drop(); if (G.n >= 2) vj.hint(null); } });
document.addEventListener('keydown', e => {
  if (vj.state !== 'play' || vj.sheet) return; const k = e.key;
  if (k === ' ' || k === 'Enter' || k === 'ArrowDown') { e.preventDefault(); if (!e.repeat) { drop(); if (G.n >= 2) vj.hint(null); } }
});
if (/[?&]demo/.test(location.search)) window.__dbg = () => ({ state: vj.state, n: G.n, score: G.score, lock: G.lock, cur: G.cur, top: G.slabs[G.n], W, scale, best: vj.rank.best, rank: vj.rank.state });
})();
