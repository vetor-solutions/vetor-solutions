/* Abdução em São Thomé: um disco voador sobre São Thomé das Letras (MG). Um toque dá impulso; passe pelos vãos entre os pilares de quartzito. */
(() => {
'use strict';
const { clamp, easeOut, easeOutBack, hash, rr } = VJ.util;
const HL = 640, GROUND_H = 92, GT = HL - GROUND_H;
const VMAX = 600, PIPE_W = 58, SPACING = 212;
/* difícil: física do jogo original (é a que vale no ranking online). Fácil: vão maior, disco plana mais e o cenário anda mais devagar */
const HARD = { GRAV: 1450, FLAP: 385, GAP: 154, VAR: 150, SPD: 1 }, EASY = { GRAV: 980, FLAP: 318, GAP: 204, VAR: 105, SPD: 0.84 };
let GRAV, FLAP, GAP, VAR, SPD;
function setMode(m) { const o = m === 'facil' ? EASY : HARD; GRAV = o.GRAV; FLAP = o.FLAP; GAP = o.GAP; VAR = o.VAR; SPD = o.SPD; }
setMode('dificil');
const TAU = Math.PI * 2, rnd = Math.random;
const BONE = '#F2EEE6', ACC = '#B9F58C';
const FONT = "'Outfit',system-ui,sans-serif";

let ctx = null, W = 300, scale = 1, vj = null, A = null;
const G = { t: 0, score: 0, camX: 0, pipes: [], lastGy: 320, ship: { x: 90, y: 300, vy: 0, rot: 0, flap: 0 }, parts: [], shake: 0, flash: 0, dead: false, deadT: 0, landed: false, tail: 0, pipeIdx: 0, mile: null, beam: 1, hero: 1.7, lms: [], nextLm: 1, banner: null };
const STARS = []; for (let i = 0; i < 56; i++) STARS.push({ x: rnd(), y: rnd(), r: i % 8 === 0 ? 1.25 : 0.45 + rnd() * 0.5, a: i % 8 === 0 ? 0.95 : 0.3 + rnd() * 0.45, tw: i % 4 === 0, ph: rnd() * 6.28 });

/* ----- pilotos: figuras do folclore e da ufologia brasileira, em desenho próprio ----- */
const PILOTS = ['ET de Varginha', 'Chupa-cabra', 'Saci', 'Curupira', 'Lobisomem'];
let pilotIdx = 0;
try { const v = parseInt(localStorage.getItem('vdl_pilot'), 10); if (v >= 0 && v < PILOTS.length) pilotIdx = v; } catch (e) {}
function drawPilot(c, i, r) { // busto dentro de um círculo de raio r, centrado na origem
  const e = (x, y, rx, ry, rot, col) => { c.fillStyle = col; c.beginPath(); c.ellipse(x * r, y * r, rx * r, ry * r, rot || 0, 0, TAU); c.fill(); };
  const tri = (pts, col) => { c.fillStyle = col; c.beginPath(); c.moveTo(pts[0] * r, pts[1] * r); c.lineTo(pts[2] * r, pts[3] * r); c.lineTo(pts[4] * r, pts[5] * r); c.closePath(); c.fill(); };
  if (i === 0) { // ET de Varginha: pele marrom, três saliências na cabeça, olhos vermelhos
    e(0, 1.05, 0.5, 0.5, 0, '#5E3826');
    e(-0.46, -0.44, 0.24, 0.2, -0.3, '#7B4C33'); e(0, -0.54, 0.26, 0.2, 0, '#7B4C33'); e(0.46, -0.44, 0.24, 0.2, 0.3, '#7B4C33');
    c.fillStyle = '#8A583C'; c.beginPath(); c.moveTo(-0.9 * r, -0.12 * r); c.bezierCurveTo(-0.9 * r, -0.62 * r, 0.9 * r, -0.62 * r, 0.9 * r, -0.12 * r); c.bezierCurveTo(0.88 * r, 0.3 * r, 0.3 * r, 0.76 * r, 0, 0.78 * r); c.bezierCurveTo(-0.3 * r, 0.76 * r, -0.88 * r, 0.3 * r, -0.9 * r, -0.12 * r); c.fill();
    e(-0.4, 0.02, 0.27, 0.19, 0.5, '#C8201F'); e(0.4, 0.02, 0.27, 0.19, -0.5, '#C8201F');
    e(-0.45, -0.04, 0.07, 0.05, 0.5, '#FF9B8F'); e(0.35, -0.04, 0.07, 0.05, -0.5, '#FF9B8F');
    e(0, 0.52, 0.09, 0.025, 0, '#4A2A1C');
  } else if (i === 1) { // Chupa-cabra: verde-acinzentado, crista de espinhos, presas
    e(0, 1.05, 0.5, 0.5, 0, '#4C6A4E');
    for (let k = -2; k <= 2; k++) tri([k * 0.26 - 0.14, -0.45, k * 0.3, -1.02 + Math.abs(k) * 0.12, k * 0.26 + 0.14, -0.45], '#35503A');
    e(0, 0.05, 0.72, 0.68, 0, '#7C9C76');
    e(-0.3, 0, 0.2, 0.3, 0.5, '#0E1014'); e(0.3, 0, 0.2, 0.3, -0.5, '#0E1014');
    e(-0.34, -0.1, 0.05, 0.07, 0, '#F2EEE6'); e(0.26, -0.1, 0.05, 0.07, 0, '#F2EEE6');
    tri([-0.16, 0.42, -0.08, 0.72, 0, 0.42], '#F2EEE6'); tri([0, 0.42, 0.08, 0.72, 0.16, 0.42], '#F2EEE6');
  } else if (i === 2) { // Saci: gorro vermelho e cachimbo
    e(0, 1.05, 0.5, 0.5, 0, '#3E271B');
    e(0, 0.12, 0.68, 0.64, 0, '#5C3B29');
    c.fillStyle = '#D8362B'; c.beginPath(); c.moveTo(-0.74 * r, -0.2 * r); c.quadraticCurveTo(-0.5 * r, -1.2 * r, 0.3 * r, -0.95 * r); c.quadraticCurveTo(0.95 * r, -0.8 * r, 1.0 * r, -0.2 * r); c.quadraticCurveTo(0.8 * r, -0.55 * r, 0.74 * r, -0.2 * r); c.closePath(); c.fill();
    e(0, -0.22, 0.78, 0.13, 0, '#B32A22');
    e(-0.26, 0.12, 0.13, 0.15, 0, '#F2EEE6'); e(0.26, 0.12, 0.13, 0.15, 0, '#F2EEE6'); e(-0.24, 0.14, 0.06, 0.07, 0, '#14100E'); e(0.28, 0.14, 0.06, 0.07, 0, '#14100E');
    c.strokeStyle = '#3A2218'; c.lineWidth = 0.08 * r; c.lineCap = 'round'; c.beginPath(); c.arc(-0.02 * r, 0.3 * r, 0.22 * r, 0.35, Math.PI - 0.55); c.stroke();
    c.strokeStyle = '#8A5A34'; c.lineWidth = 0.1 * r; c.lineCap = 'round'; c.beginPath(); c.moveTo(0.2 * r, 0.52 * r); c.lineTo(0.66 * r, 0.6 * r); c.stroke(); e(0.72, 0.5, 0.13, 0.15, 0, '#8A5A34');
  } else if (i === 3) { // Curupira: cabelo de fogo
    e(0, 1.05, 0.5, 0.5, 0, '#8E5D3C');
    for (let k = -3; k <= 3; k++) tri([k * 0.22 - 0.2, -0.2, k * 0.3, -1.08 + Math.abs(k) * 0.14, k * 0.22 + 0.2, -0.2], k & 1 ? '#FF8A1F' : '#E2461C');
    e(0, 0.15, 0.66, 0.62, 0, '#C98B5E');
    e(-0.26, 0.08, 0.12, 0.15, 0, '#F2EEE6'); e(0.26, 0.08, 0.12, 0.15, 0, '#F2EEE6'); e(-0.26, 0.1, 0.06, 0.08, 0, '#2E7D4F'); e(0.26, 0.1, 0.06, 0.08, 0, '#2E7D4F');
    c.strokeStyle = '#5B2F1B'; c.lineWidth = 0.08 * r; c.lineCap = 'round'; c.beginPath(); c.arc(0, 0.34 * r, 0.24 * r, 0.25, Math.PI - 0.25); c.stroke();
  } else { // Lobisomem
    e(0, 1.05, 0.55, 0.5, 0, '#444A58');
    tri([-0.74, -0.2, -0.62, -1.05, -0.18, -0.48], '#5E6575'); tri([0.74, -0.2, 0.62, -1.05, 0.18, -0.48], '#5E6575');
    tri([-0.6, -0.34, -0.57, -0.82, -0.32, -0.5], '#D8A7A0'); tri([0.6, -0.34, 0.57, -0.82, 0.32, -0.5], '#D8A7A0');
    e(0, 0.08, 0.7, 0.66, 0, '#5E6575');
    e(0, 0.42, 0.36, 0.3, 0, '#A9AFBD');
    e(-0.3, -0.06, 0.14, 0.11, 0.3, '#F4C542'); e(0.3, -0.06, 0.14, 0.11, -0.3, '#F4C542'); e(-0.3, -0.06, 0.04, 0.09, 0, '#14100E'); e(0.3, -0.06, 0.04, 0.09, 0, '#14100E');
    e(0, 0.28, 0.13, 0.09, 0, '#14100E');
    tri([-0.16, 0.52, -0.1, 0.72, -0.03, 0.52], '#F2EEE6'); tri([0.03, 0.52, 0.1, 0.72, 0.16, 0.52], '#F2EEE6');
  }
}

/* ----- som ----- */
const sfx = {
  flap() { A.voice({ type: 'sine', f1: 260, f2: 470, dur: 0.1, vol: 0.07 }); A.noise({ dur: 0.07, vol: 0.03, ft: 'bandpass', freq: 900 }); },
  point() { A.voice({ type: 'sine', f1: 880, dur: 0.09, vol: 0.09, send: 0.2 }); A.voice({ type: 'sine', f1: 1318.5, dur: 0.16, vol: 0.07, at: 0.06, send: 0.3 }); },
  mile() { [659.25, 880, 1174.7].forEach((f, i) => A.voice({ type: 'sine', f1: f, dur: 0.3, vol: 0.1, at: i * 0.08, send: 0.4 })); },
  hit() { A.voice({ type: 'sine', f1: 150, f2: 40, dur: 0.5, vol: 0.5 }); A.noise({ dur: 0.25, vol: 0.25, ft: 'lowpass', freq: 700 }); },
  land() { A.noise({ dur: 0.18, vol: 0.14, ft: 'lowpass', freq: 380 }); },
};

/* ----- regra (a mesma do jogo original) ----- */
function addP(p) { if (G.parts.length < 140) G.parts.push(p); }
const curSpeed = () => (122 + 168 * (1 - Math.exp(-G.score / 45))) * SPD;
const spacingNow = () => SPACING + clamp((curSpeed() / SPD - 122) * 0.8, 0, 100);
function spawnPipe(x) {
  G.pipeIdx++;
  const gy = clamp(G.lastGy + (rnd() * 2 - 1) * VAR, GAP / 2 + 40, GT - GAP / 2 - 36); G.lastGy = gy;
  G.pipes.push({ x, gy, seed: (rnd() * 1e6) | 0, passed: false });
}
function resetShip() { G.lms = []; G.banner = null; G.pipes = []; G.dead = false; G.landed = false; G.deadT = 0; G.mile = null; G.ship = { x: W * 0.5, y: heroY, vy: 0, rot: 0, flap: 0 }; }
function startGame() {
  G.score = 0; G.pipeIdx = 0; G.pipes = []; G.dead = false; G.landed = false; G.deadT = 0; G.mile = null; G.lastGy = 300 + (rnd() * 80 - 40);
  G.lms = [{ type: 0, x: W * 0.78, age: 9 }]; G.nextLm = 1; G.banner = LM0 >= 0 ? null : { name: 'São Thomé das Letras', tag: 'Sul de Minas', t: 0 };
  if (LM0 >= 0) { G.nextLm = LM0; spawnLandmark(); G.lms[G.lms.length - 1].age = 9; }
  if (G.ship.y > GT - 60) { G.ship.y = HL * 0.4; G.ship.rot = 0; }
  spawnPipe(W + 60); flap();
}
function flap() { const s = G.ship; s.vy = -FLAP; s.flap = 1; sfx.flap(); for (let i = 0; i < 4; i++) addP({ x: s.x + (rnd() - 0.5) * 22, y: s.y + 10, vx: (rnd() - 0.5) * 40, vy: 60 + rnd() * 60, life: 0.3, max: 0.3, s: 1.4 + rnd() * 1.4, col: ACC }); }
function die(kind) {
  G.dead = true; G.deadT = 0; G.landed = false; G.ship.vy = kind === 'pipe' ? -140 : 0;
  G.shake = 5; G.flash = 0.35; sfx.hit(); vj.haptic([35, 40, 60]);
  for (let i = 0; i < 16; i++) { const a = rnd() * TAU, v = 60 + rnd() * 180; addP({ x: G.ship.x, y: G.ship.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 500, life: 0.6 + rnd() * 0.5, max: 1.1, s: 1.5 + rnd() * 2, col: rnd() < 0.5 ? BONE : ACC }); }
  vj.over(G.score, { delay: 900, msg: G.score >= 30 ? 'Voo de veterano.' : G.score >= 10 ? 'O disco quase chegou lá.' : 'O disco voltou ao chão.' });
}
const CIRC = [[-14, 2, 7], [0, 2, 8], [14, 2, 7], [0, -8, 7]];
function cr(cx, cy, r, rx, ry, rw, rh) { const nx = clamp(cx, rx, rx + rw), ny = clamp(cy, ry, ry + rh), dx = cx - nx, dy = cy - ny; return dx * dx + dy * dy < r * r; }
function hitsPipe(p) {
  const s = G.ship, l = p.x - PIPE_W / 2, gt = p.gy - GAP / 2, gb = p.gy + GAP / 2;
  if (s.x + 30 < l - 6 || s.x - 30 > l + PIPE_W + 6) return false;
  for (const c of CIRC) {
    const cx = s.x + c[0], cy = s.y + c[1];
    if (cr(cx, cy, c[2], l, -80, PIPE_W, gt + 80) || cr(cx, cy, c[2], l, gb, PIPE_W, HL) || cr(cx, cy, c[2], l - 5, gt - 20, PIPE_W + 10, 20) || cr(cx, cy, c[2], l - 5, gb, PIPE_W + 10, 20)) return true;
  }
  return false;
}
function playStep(dt) {
  const sp = curSpeed(), n = Math.max(1, Math.ceil(dt / 0.008)), sub = dt / n, s = G.ship;
  s.x += (W * 0.3 - s.x) * (1 - Math.exp(-dt * 5));
  for (let i = 0; i < n; i++) {
    s.vy = Math.min(VMAX, s.vy + GRAV * sub); s.y += s.vy * sub;
    if (s.y < 12) { s.y = 12; if (s.vy < 0) s.vy = 0; }
    if (s.y + 11 >= GT) { s.y = GT - 11; die('ground'); return; }
    for (const p of G.pipes) {
      p.x -= sp * sub;
      if (hitsPipe(p)) { die('pipe'); return; }
      if (!p.passed && p.x + PIPE_W / 2 < s.x - 6) {
        p.passed = true; G.score++; vj.setScore(G.score);
        if (G.score % 10 === 0) { G.mile = { t: 0, n: G.score }; sfx.mile(); vj.haptic(16); spawnLandmark(); } else sfx.point();
        if (G.score === 2) vj.hint(null);
      }
    }
  }
  while (G.pipes.length && G.pipes[0].x < -PIPE_W - 20) G.pipes.shift();
  const last = G.pipes[G.pipes.length - 1], spc = spacingNow();
  if (last && last.x + spc <= W + 40) spawnPipe(last.x + spc);
  G.camX += sp * dt;
  if (LM0 < 0) for (const l of G.lms) l.x -= sp * 0.25 * dt; if (G.lms.length && G.lms[0].x < -160) G.lms.shift();
  s.rot += (clamp(s.vy * 0.0021, -0.6, 1) - s.rot) * (1 - Math.exp(-12 * dt));
  G.tail -= dt; if (G.tail <= 0) { G.tail = 0.06; addP({ x: s.x - 20, y: s.y + 4, vx: -sp * 0.6 - rnd() * 30, vy: (rnd() - 0.5) * 24, life: 0.45, max: 0.45, s: 1 + rnd() * 1.2, col: ACC }); }
}
function deadStep(dt) {
  const s = G.ship; G.deadT += dt;
  s.vy = Math.min(VMAX, s.vy + GRAV * dt); s.y += s.vy * dt; s.rot += (1.3 - s.rot) * (1 - Math.exp(-6 * dt));
  if (s.y + 11 >= GT) { s.y = GT - 11; s.vy = 0; if (!G.landed) { G.landed = true; sfx.land(); for (let i = 0; i < 6; i++) addP({ x: s.x + (rnd() - 0.5) * 30, y: GT - 2, vx: (rnd() - 0.5) * 70, vy: -20 - rnd() * 30, life: 0.6, max: 0.6, s: 2 + rnd() * 2.5, col: '#8E93A8' }); } }
}
function update(dt) {
  G.t += dt; const st = vj.state, s = G.ship;
  for (let i = G.parts.length - 1; i >= 0; i--) { const p = G.parts[i]; p.life -= dt; if (p.life <= 0) { G.parts.splice(i, 1); continue; } if (p.g) p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; }
  G.shake *= Math.exp(-9 * dt); G.flash = Math.max(0, G.flash - dt * 3.2);
  if (s.flap > 0) s.flap = Math.max(0, s.flap - dt * 3);
  if (G.mile) { G.mile.t += dt; if (G.mile.t > 1.4) G.mile = null; }
  for (const l of G.lms) l.age += dt; if (G.banner) { G.banner.t += dt; if (LM0 >= 0) G.banner.t = Math.min(G.banner.t, 1); if (G.banner.t > 3.2 || st !== 'play') G.banner = null; }
  G.beam += ((st === 'start' ? 1 : 0) - G.beam) * (1 - Math.exp(-dt * 7));
  G.hero += ((st === 'start' ? 1.7 : 1) - G.hero) * (1 - Math.exp(-dt * 8));
  if (st === 'start') { G.camX += 30 * dt; s.x += (W * 0.5 - s.x) * (1 - Math.exp(-dt * 4)); s.y = heroY + Math.sin(G.t * 2.2) * 5; s.rot = Math.sin(G.t * 1.6) * 0.05; s.vy = 0; }
  else if (st === 'play' && !G.dead) playStep(dt);
  else if (G.dead) deadStep(dt);
}

/* ----- desenho ----- */
const ridgeY = (u, base, amp, k) => base - (Math.sin(u * 0.011 * k) * amp + Math.sin(u * 0.027 * k + 1.7) * amp * 0.45 + amp);
function ridge(col, base, amp, k, off, trees) {
  ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(0, HL);
  for (let x = 0; x <= W + 8; x += 8) ctx.lineTo(x, ridgeY(x + off, base, amp, k));
  ctx.lineTo(W + 8, HL); ctx.closePath(); ctx.fill();
  if (!trees) return;
  const step = 34, k0 = Math.floor(off / step);
  for (let i = k0 - 1; i < k0 + W / step + 2; i++) {
    const h = hash(i * 613 + 7); if (h % 4 === 0) continue;
    const u = i * step + (h % 18), x = u - off, y = ridgeY(u, base, amp, k) + 3, th = 13 + (h >>> 5) % 15;
    ctx.beginPath(); ctx.moveTo(x - th * 0.3, y); ctx.lineTo(x - th * 0.12, y - th * 0.5); ctx.lineTo(x - th * 0.2, y - th * 0.5); ctx.lineTo(x, y - th); ctx.lineTo(x + th * 0.2, y - th * 0.5); ctx.lineTo(x + th * 0.12, y - th * 0.5); ctx.lineTo(x + th * 0.3, y); ctx.closePath(); ctx.fill();
  }
}
function drawBack() {
  let g = ctx.createLinearGradient(0, 0, 0, GT); g.addColorStop(0, '#060917'); g.addColorStop(0.55, '#101636'); g.addColorStop(1, '#1D3147'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, HL);
  // véu esverdeado no alto, como uma aurora discreta
  for (let k = 0; k < 2; k++) {
    ctx.save(); ctx.translate(W * (0.3 + k * 0.5) + Math.sin(G.t * 0.13 + k * 2) * 30, HL * (0.16 + k * 0.1)); ctx.rotate(-0.28 + k * 0.2); ctx.scale(1, 0.2);
    g = ctx.createRadialGradient(0, 0, 0, 0, 0, W * 0.75); g.addColorStop(0, 'rgba(120,230,170,' + (0.1 - k * 0.03) + ')'); g.addColorStop(1, 'rgba(120,230,170,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, W * 0.75, 0, TAU); ctx.fill(); ctx.restore();
  }
  ctx.fillStyle = BONE;
  for (const s of STARS) {
    const a = s.a * (1 - s.y * 0.9) * (s.tw ? 0.6 + 0.4 * Math.sin(G.t * 1.2 + s.ph) : 1), x = ((s.x * (W + 20) - G.camX * 0.012) % (W + 20) + W + 20) % (W + 20) - 10;
    ctx.globalAlpha = a; ctx.beginPath(); ctx.arc(x, s.y * GT * 0.86, s.r, 0, TAU); ctx.fill();
  }
  ctx.globalAlpha = 1;
  // lua
  const mx = W * (0.82 + 0.02 * G.beam), my = HL * (0.3 + 0.1 * G.beam);
  g = ctx.createRadialGradient(mx, my, 14, mx, my, 130); g.addColorStop(0, 'rgba(226,236,255,.17)'); g.addColorStop(0.4, 'rgba(226,236,255,.05)'); g.addColorStop(1, 'rgba(226,236,255,0)');
  ctx.fillStyle = g; ctx.fillRect(mx - 130, my - 130, 260, 260);
  g = ctx.createRadialGradient(mx - 6, my - 6, 2, mx, my, 21); g.addColorStop(0, '#FBF8F0'); g.addColorStop(1, '#DDD9CF');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(mx, my, 21, 0, TAU); ctx.fill();
  ctx.fillStyle = 'rgba(120,125,145,.2)'; for (const q of [[-7, -4, 5], [7, 7, 3.4], [5, -9, 2]]) { ctx.beginPath(); ctx.arc(mx + q[0], my + q[1], q[2], 0, TAU); ctx.fill(); }
  // três serras; na mais distante, as luzes da cidade
  ridge('#1B2A4A', GT - 22, 40, 0.8, G.camX * 0.05, false);
  const o1 = G.camX * 0.05;
  for (let i = Math.floor(o1 / 26) - 1; i < Math.floor(o1 / 26) + W / 26 + 2; i++) {
    const h = hash(i * 409 + 3); if (h % 5 > 1) continue;
    const u = i * 26 + h % 20, y = ridgeY(u, GT - 22, 40, 0.8) + 5 + (h >>> 8) % 12;
    ctx.fillStyle = 'rgba(255,206,150,' + (0.35 + 0.3 * Math.sin(G.t * 1.3 + i)).toFixed(3) + ')'; ctx.fillRect(u - o1, y, 1.4, 1.4);
  }
  g = ctx.createLinearGradient(0, GT - 120, 0, GT); g.addColorStop(0, 'rgba(40,70,90,0)'); g.addColorStop(1, 'rgba(40,70,90,.35)'); ctx.fillStyle = g; ctx.fillRect(0, GT - 120, W, 120);
  ridge('#141C36', GT - 4, 30, 1.15, G.camX * 0.11, false);
  drawTown(GT - 4, 30, 1.15, G.camX * 0.11);
  ridge('#0D1226', GT + 16, 20, 1.6, G.camX * 0.22, true);
}
/* ----- São Thomé das Letras: casario de pedra na serra, mureta de quartzito e os pontos da cidade ----- */
const QZ = ['#7C7890', '#6F6B84', '#878297', '#66627C'], WARM = 'rgba(255,206,150,';
/* preenche o caminho `path` com fiadas de quartzito sob o luar */
function qz(path, x, y, w, h, seed, rh) {
  ctx.save(); path(); ctx.clip();
  ctx.fillStyle = QZ[0]; ctx.fillRect(x, y, w, h);
  for (let r = 0, yy = y + h; yy > y; r++) {
    const hs = hash(seed + r * 53), th = (rh || 6) + hs % 3; yy -= th;
    ctx.fillStyle = QZ[(hs >>> 4) % 4]; ctx.fillRect(x, yy, w, th - 0.7);
    ctx.fillStyle = 'rgba(20,18,40,.3)'; for (let cx = x - hs % 9, k = 0; cx < x + w; cx += 9 + hash(hs + k++) % 8) ctx.fillRect(cx, yy, 0.8, th - 0.7);
  }
  const g = ctx.createLinearGradient(x, 0, x + w, 0); g.addColorStop(0, 'rgba(225,232,255,.16)'); g.addColorStop(0.45, 'rgba(10,12,30,0)'); g.addColorStop(1, 'rgba(10,12,30,.42)'); ctx.fillStyle = g; ctx.fillRect(x, y, w, h);
  ctx.restore();
}
const poly = pts => () => { ctx.beginPath(); pts.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.closePath(); };
const arch = (cx, yb, hw, hh, col) => { ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(cx - hw, yb); ctx.lineTo(cx - hw, yb - hh + hw); ctx.arc(cx, yb - hh + hw, hw, Math.PI, 0); ctx.lineTo(cx + hw, yb); ctx.closePath(); ctx.fill(); };
const glow = (x, y, r, col, a) => { const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, col + a + ')'); g.addColorStop(1, col + '0)'); ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2); };
const lit = (x, y, w, h) => { ctx.fillStyle = WARM + '.95)'; ctx.fillRect(x, y, w, h); };
const bush = (x, y, r) => { ctx.fillStyle = '#16302E'; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.arc(x + r * 0.8, y + r * 0.3, r * 0.75, 0, TAU); ctx.arc(x - r * 0.8, y + r * 0.35, r * 0.7, 0, TAU); ctx.fill(); };
function water(a, b, c, d, yt, yb) { // queda: de [a,b] no alto até [c,d] embaixo
  const g = ctx.createLinearGradient(0, yt, 0, yb); g.addColorStop(0, 'rgba(222,236,255,.95)'); g.addColorStop(1, 'rgba(150,190,235,.8)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(a, yt); ctx.lineTo(b, yt); ctx.lineTo(d, yb); ctx.lineTo(c, yb); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.75)';
  for (let k = 0; k < 6; k++) { const u = (G.t * 0.8 + k * 0.17) % 1, y = yt + u * (yb - yt - 7), xa = a + (c - a) * u, xb = b + (d - b) * u; ctx.fillRect(xa + 1 + (xb - xa - 3) * ((k * 0.37) % 1), y, 1.1, 7); }
}
function pool(y, rx) {
  ctx.fillStyle = '#35618F'; ctx.beginPath(); ctx.ellipse(0, y, rx, 7, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = 'rgba(222,236,255,.5)'; ctx.beginPath(); ctx.ellipse(0, y - 1, rx * 0.45, 3, 0, 0, TAU); ctx.fill();
  for (let k = 0; k < 3; k++) { const u = (G.t * 0.5 + k / 3) % 1; ctx.fillStyle = 'rgba(222,236,255,' + (0.22 * (1 - u)).toFixed(3) + ')'; ctx.beginPath(); ctx.arc((k - 1) * 9, y - 6 - u * 12, 5 + u * 5, 0, TAU); ctx.fill(); }
}
function lmIgreja() { // Igreja Matriz: duas torres, frontão e a porta acesa
  const OC = '#A9844A', CR = '#D8CCB4', DK = '#1A2140';
  const tower = cx => {
    ctx.fillStyle = OC; ctx.fillRect(cx - 11, -70, 22, 70); ctx.fillStyle = 'rgba(10,12,30,.28)'; ctx.fillRect(cx + 4, -70, 7, 70);
    ctx.fillStyle = CR; ctx.fillRect(cx - 12, -73, 24, 3); ctx.fillRect(cx - 12, -50, 24, 2.4);
    ctx.beginPath(); ctx.moveTo(cx - 11, -73); ctx.quadraticCurveTo(cx - 11, -90, cx, -90); ctx.quadraticCurveTo(cx + 11, -90, cx + 11, -73); ctx.closePath(); ctx.fill();
    ctx.fillRect(cx - 0.9, -104, 1.8, 15); ctx.fillRect(cx - 3.6, -100, 7.2, 1.8);
    arch(cx, -54, 3.8, 13, WARM + '.9)'); arch(cx, -22, 3, 11, DK);
  };
  ctx.fillStyle = OC; ctx.beginPath(); ctx.moveTo(-27, 0); ctx.lineTo(-27, -50); ctx.quadraticCurveTo(-16, -52, -15, -58); ctx.quadraticCurveTo(-6, -60, 0, -68); ctx.quadraticCurveTo(6, -60, 15, -58); ctx.quadraticCurveTo(16, -52, 27, -50); ctx.lineTo(27, 0); ctx.closePath(); ctx.fill();
  ctx.fillStyle = CR; ctx.fillRect(-27, -42, 54, 2.4); ctx.fillRect(-1, -82, 2, 15); ctx.fillRect(-4.5, -78, 9, 2);
  glow(0, -8, 26, WARM, 0.5); arch(0, 0, 7.5, 22, CR); arch(0, 0, 5.4, 19.5, WARM + '.95)');
  arch(0, -27, 4, 11, DK); ctx.fillStyle = DK; ctx.beginPath(); ctx.arc(0, -52, 3, 0, TAU); ctx.fill();
  tower(-38); tower(38);
}
function lmPiramide() { // Casa da Pirâmide: casinha de quartzito com telhado em pirâmide
  qz(poly([[-30, 0], [-30, -27], [30, -27], [30, 0]]), -30, -27, 60, 27, 11, 5);
  qz(poly([[-37, -27], [0, -80], [37, -27]]), -37, -80, 74, 53, 23, 5);
  ctx.fillStyle = 'rgba(10,12,30,.3)'; ctx.fillRect(-37, -28.5, 74, 2.4);
  glow(0, -8, 20, WARM, 0.45); arch(0, 0, 5, 16, WARM + '.95)'); lit(-21, -19, 6, 7); lit(15, -19, 6, 7);
  glow(0, -82, 16, 'rgba(185,245,140,', (0.3 + 0.2 * Math.sin(G.t * 3)).toFixed(3)); ctx.fillStyle = '#D4FFB0'; ctx.beginPath(); ctx.arc(0, -81, 1.8, 0, TAU); ctx.fill();
}
function lmCruzeiro() { // Morro do Cruzeiro: a cruz alta sobre o lajedo
  qz(() => { ctx.beginPath(); ctx.moveTo(-62, 0); ctx.quadraticCurveTo(-40, -30, -8, -32); ctx.lineTo(12, -32); ctx.quadraticCurveTo(44, -28, 62, 0); ctx.closePath(); }, -62, -32, 124, 32, 5, 5);
  qz(poly([[-17, -32], [-17, -38], [17, -38], [17, -32]]), -17, -38, 34, 6, 7, 3); qz(poly([[-10, -38], [-10, -44], [10, -44], [10, -38]]), -10, -44, 20, 6, 9, 3);
  glow(0, -92, 40, 'rgba(242,238,230,', 0.16);
  ctx.fillStyle = '#E9E2D2'; ctx.fillRect(-2.2, -118, 4.4, 74); ctx.fillRect(-16, -100, 32, 4.4);
  ctx.fillStyle = 'rgba(10,12,30,.25)'; ctx.fillRect(0.6, -118, 1.6, 74);
}
function lmGruta() { // Gruta de São Thomé: a entrada na rocha, com as velas acesas
  const R = poly([[-60, 0], [-56, -30], [-40, -52], [-18, -66], [10, -70], [34, -58], [52, -38], [60, 0]]);
  bush(-52, -34, 10); bush(50, -40, 9);
  qz(R, -60, -70, 120, 70, 31, 7);
  ctx.fillStyle = '#070A16'; ctx.beginPath(); ctx.moveTo(-22, 0); ctx.quadraticCurveTo(-26, -40, 0, -42); ctx.quadraticCurveTo(24, -40, 20, 0); ctx.closePath(); ctx.fill();
  for (let k = 0; k < 5; k++) { const x = -14 + k * 7, f = 0.6 + 0.4 * Math.sin(G.t * 9 + k * 2.3); glow(x, -6, 9, WARM, (0.4 * f).toFixed(3)); ctx.fillStyle = '#E9E2D2'; ctx.fillRect(x - 0.7, -5, 1.4, 5); ctx.fillStyle = WARM + '1)'; ctx.beginPath(); ctx.arc(x, -6.4, 1.2 * f + 0.4, 0, TAU); ctx.fill(); }
  ctx.fillStyle = '#E9E2D2'; ctx.fillRect(-1, -84, 2, 14); ctx.fillRect(-4.5, -80, 9, 2);
}
function lmVeu() { // Cachoeira Véu da Noiva: a queda alta em véu
  bush(-40, -92, 11); bush(40, -86, 10); bush(-52, -52, 9); bush(54, -48, 9);
  qz(poly([[-56, 0], [-52, -60], [-40, -98], [-9, -104], [-16, 0]]), -56, -104, 47, 104, 41, 7);
  qz(poly([[56, 0], [53, -56], [40, -94], [9, -104], [18, 0]]), 9, -104, 47, 104, 47, 7);
  ctx.fillStyle = '#3A3852'; ctx.fillRect(-16, -103, 34, 103);
  water(-7, 7, -17, 18, -104, -10); pool(-8, 40);
}
function lmEubiose() { // Cachoeira Eubiose: lajes lisas até o poção
  bush(-46, -58, 12); bush(46, -56, 12); bush(0, -78, 11);
  qz(poly([[-62, 0], [-58, -34], [-40, -60], [-6, -68], [-26, 0]]), -62, -68, 56, 68, 53, 6);
  qz(poly([[62, 0], [58, -30], [42, -56], [8, -66], [26, 0]]), 8, -66, 54, 66, 59, 6);
  ctx.fillStyle = '#3A3852'; ctx.beginPath(); ctx.moveTo(-8, -67); ctx.lineTo(10, -65); ctx.lineTo(28, 0); ctx.lineTo(-28, 0); ctx.closePath(); ctx.fill();
  water(-6, 8, -24, 25, -66, -10); pool(-8, 50);
}
function lmBorboletas() { // Vale das Borboletas: queda em degraus e borboletas azuis
  bush(-46, -40, 12); bush(46, -44, 12); bush(-26, -92, 9); bush(28, -92, 9);
  qz(() => { ctx.beginPath(); ctx.moveTo(-42, 0); ctx.lineTo(-40, -66); ctx.quadraticCurveTo(-32, -90, -6, -92); ctx.lineTo(10, -92); ctx.quadraticCurveTo(34, -90, 41, -66); ctx.lineTo(44, 0); ctx.closePath(); }, -42, -92, 86, 92, 61, 7);
  water(-5, 6, -8, 9, -91, -54); ctx.fillStyle = 'rgba(222,236,255,.85)'; ctx.beginPath(); ctx.ellipse(0, -53, 14, 3, 0, 0, TAU); ctx.fill();
  water(-11, 12, -20, 22, -52, -10); pool(-8, 42);
  for (let i = 0; i < 6; i++) {
    const x = Math.sin(G.t * 0.7 + i * 1.9) * 50 + (i - 2.5) * 5, y = -28 - (i * 17) % 56 + Math.sin(G.t * 1.6 + i * 2.3) * 9, f = 0.3 + 0.7 * Math.abs(Math.sin(G.t * 13 + i * 1.7));
    ctx.fillStyle = '#6FB6FF'; ctx.beginPath(); ctx.ellipse(x - 3.4 * f, y, 3.6 * f, 4.6, -0.3, 0, TAU); ctx.ellipse(x + 3.4 * f, y, 3.6 * f, 4.6, 0.3, 0, TAU); ctx.fill();
    ctx.fillStyle = '#0D1226'; ctx.fillRect(x - 0.6, y - 4, 1.2, 8);
  }
}
function lmBruxa() { // Pedra da Bruxa: o afloramento com perfil de bruxa e as luzes da lenda
  qz(() => { ctx.beginPath(); ctx.moveTo(-58, 0); ctx.quadraticCurveTo(-30, -16, 0, -16); ctx.quadraticCurveTo(30, -16, 58, 0); ctx.closePath(); }, -58, -16, 116, 16, 3, 5);
  ctx.save(); ctx.translate(0, -12); ctx.scale(0.84, 0.84);
  qz(poly([[-46, 0], [-40, -22], [-22, -32], [-24, -48], [-22, -64], [-40, -74], [-36, -80], [-16, -82], [-26, -104], [-40, -136], [-6, -112], [10, -84], [36, -80], [40, -74], [18, -68], [16, -62], [18, -56], [30, -50], [34, -45], [24, -42], [20, -38], [26, -30], [14, -26], [12, -20], [30, -12], [46, 0]]), -46, -136, 92, 136, 41, 8);
  glow(9.5, -57, 8, 'rgba(255,176,74,', (0.5 + 0.3 * Math.sin(G.t * 4)).toFixed(3)); ctx.fillStyle = '#FFB04A'; ctx.beginPath(); ctx.arc(9.5, -57, 1.5, 0, TAU); ctx.fill();
  ctx.restore();
  for (let i = 0; i < 3; i++) { const x = [46, -50, 38][i], y = [-56, -84, -104][i] + Math.sin(G.t * 1.6 + i * 2) * 6; glow(x, y, 12, 'rgba(185,245,140,', (0.35 + 0.2 * Math.sin(G.t * 3 + i * 1.7)).toFixed(3)); ctx.fillStyle = '#D4FFB0'; ctx.beginPath(); ctx.arc(x, y, 1.8, 0, TAU); ctx.fill(); }
}
function lmLadeira() { // Ladeira do Amendoim: o carro em ponto morto que parece subir sozinho
  ctx.fillStyle = '#1B3A34'; ctx.beginPath(); ctx.moveTo(-88, 0); ctx.lineTo(-88, -20); ctx.quadraticCurveTo(-10, -33, 84, -80); ctx.lineTo(84, 0); ctx.closePath(); ctx.fill();
  const road = (w, col) => { ctx.beginPath(); ctx.moveTo(-84, -14); ctx.quadraticCurveTo(-10, -27, 78, -72); ctx.lineWidth = w; ctx.strokeStyle = col; ctx.lineCap = 'butt'; ctx.stroke(); };
  road(14, '#4B4962'); ctx.setLineDash([8, 9]); ctx.lineDashOffset = -G.t * 12; road(1.4, 'rgba(242,238,230,.6)'); ctx.setLineDash([]);
  bush(-64, -36, 9); bush(62, -44, 8);
  const B = u => { const a = (1 - u) * (1 - u), b = 2 * (1 - u) * u, c = u * u; return [a * -84 + b * -10 + c * 78, a * -14 + b * -27 + c * -72]; };
  const u = (G.t * 0.1) % 1, p = B(u), q = B(Math.min(1, u + 0.02)), ang = Math.atan2(q[1] - p[1], q[0] - p[0]);
  ctx.save(); ctx.translate(p[0], p[1] - 6); ctx.rotate(ang);
  glow(15, -3, 14, WARM, 0.5);
  ctx.fillStyle = '#D8362B'; rr(ctx, -11, -8, 22, 9, 3); ctx.fill(); ctx.fillStyle = '#B32A22'; rr(ctx, -6, -14, 12, 7, 2.5); ctx.fill();
  ctx.fillStyle = '#BFE3F0'; ctx.fillRect(-4.2, -12.4, 3.6, 4); ctx.fillRect(0.6, -12.4, 3.6, 4);
  ctx.fillStyle = '#0A0D18'; ctx.beginPath(); ctx.arc(-6.5, 1.2, 3, 0, TAU); ctx.arc(6.5, 1.2, 3, 0, TAU); ctx.fill(); ctx.fillStyle = WARM + '1)'; ctx.fillRect(10, -5.5, 1.6, 2.4);
  ctx.restore();
  ctx.font = '600 15px ' + FONT; ctx.textAlign = 'center'; ctx.fillStyle = 'rgba(205,250,170,' + (0.6 + 0.4 * Math.sin(G.t * 5)).toFixed(3) + ')'; ctx.fillText('?', p[0] - 2, p[1] - 26);
}
const LMS = [
  { name: 'Igreja Matriz', tag: 'Ponto turístico', draw: lmIgreja, s: 1.08 },
  { name: 'Casa da Pirâmide', tag: 'Ponto turístico', draw: lmPiramide, s: 1.1 },
  { name: 'Véu da Noiva', tag: 'Cachoeira', draw: lmVeu, s: 1 },
  { name: 'Gruta de São Thomé', tag: 'Ponto turístico', draw: lmGruta, s: 1.05 },
  { name: 'Cruzeiro', tag: 'Mirante da serra', draw: lmCruzeiro, s: 0.9 },
  { name: 'Cachoeira Eubiose', tag: 'Cachoeira', draw: lmEubiose, s: 1 },
  { name: 'Pedra da Bruxa', tag: 'Lenda da serra', draw: lmBruxa, s: 0.86 },
  { name: 'Vale das Borboletas', tag: 'Cachoeira', draw: lmBorboletas, s: 1.02 },
  { name: 'Ladeira do Amendoim', tag: 'Mistério da serra', draw: lmLadeira, s: 1 },
];
function spawnLandmark() { // a cada 10 vãos a cidade mostra mais um ponto, na ordem da lista (a Igreja abre o voo)
  const type = G.nextLm % LMS.length; G.nextLm++;
  const x = W * 0.74; G.lms = G.lms.filter(l => Math.abs(l.x - x) > 120);
  G.lms.push({ type, x, age: 0 }); G.banner = { name: LMS[type].name, tag: LMS[type].tag, t: 0 };
}
function drawLandmarks() {
  const a = 1 - G.beam; if (a < 0.03) return;
  for (const l of G.lms) {
    const def = LMS[l.type], pop = vj.calm ? 1 : easeOutBack(l.age / 0.6); if (pop < 0.02 || l.x < -140 || l.x > W + 140) continue;
    ctx.save(); ctx.globalAlpha = a; ctx.translate(l.x, GT + 3);
    if (l.age < 2.4) glow(0, -50, 110, 'rgba(205,250,170,', (0.16 * (1 - l.age / 2.4)).toFixed(3));
    ctx.scale(def.s * pop, def.s * pop); def.draw(); ctx.restore();
  }
}
function drawBanner() {
  const b = G.banner; if (!b) return;
  const T = b.t, k = clamp(T < 0.45 ? easeOut(T / 0.45) : T > 2.8 ? 1 - (T - 2.8) / 0.4 : 1, 0, 1), y = 134 - (1 - k) * 10;
  ctx.save(); ctx.globalAlpha = k; ctx.textAlign = 'center';
  ctx.font = '500 17px ' + FONT; try { ctx.letterSpacing = '0.4px'; } catch (e) {}
  const w = Math.min(W - 28, Math.max(168, ctx.measureText(b.name).width + 52));
  rr(ctx, W / 2 - w / 2, y, w, 54, 27); ctx.fillStyle = 'rgba(9,13,28,.74)'; ctx.fill(); ctx.strokeStyle = 'rgba(242,238,230,.16)'; ctx.lineWidth = 1; ctx.stroke();
  ctx.fillStyle = BONE; ctx.fillText(b.name, W / 2, y + 40);
  ctx.font = '500 9.5px ' + FONT; try { ctx.letterSpacing = '2.4px'; } catch (e) {}
  ctx.fillStyle = ACC; ctx.fillText(b.tag.toUpperCase(), W / 2 + 1.2, y + 20); try { ctx.letterSpacing = '0px'; } catch (e) {}
  ctx.restore();
}
/* casario de pedra na serra do meio: casas baixas de telhado em duas águas, janelas acesas e uma igrejinha por vila */
function drawTown(base, amp, k, off) {
  const step = 13, i0 = Math.floor(off / step);
  for (let i = i0 - 2; i < i0 + W / step + 3; i++) {
    const vila = Math.floor(i / 22), h = hash(i * 151 + 9); if (hash(vila * 7 + 2) % 3 === 0 || (i % 22) > 15 || h % 5 === 0) continue;
    const u = i * step + h % 5, x = u - off, y = ridgeY(u, base, amp, k) + 3, w = 9 + (h >>> 4) % 7, hh = 6 + (h >>> 8) % 5;
    if (i % 22 === 7) { // igrejinha
      ctx.fillStyle = '#5A5878'; ctx.fillRect(x - 5, y - 13, 10, 13); ctx.fillRect(x - 9, y - 19, 4.5, 19); ctx.fillRect(x + 4.5, y - 19, 4.5, 19);
      ctx.fillStyle = '#3B3A5C'; ctx.beginPath(); ctx.moveTo(x - 9.5, y - 19); ctx.lineTo(x - 6.75, y - 24); ctx.lineTo(x - 4, y - 19); ctx.moveTo(x + 4, y - 19); ctx.lineTo(x + 6.75, y - 24); ctx.lineTo(x + 9.5, y - 19); ctx.moveTo(x - 5.5, y - 13); ctx.lineTo(x, y - 17.5); ctx.lineTo(x + 5.5, y - 13); ctx.fill();
      ctx.fillStyle = WARM + '.9)'; ctx.fillRect(x - 1.2, y - 6, 2.4, 6); ctx.fillRect(x - 7.4, y - 15, 1.4, 2.2); ctx.fillRect(x + 6, y - 15, 1.4, 2.2); continue;
    }
    ctx.fillStyle = (h >>> 12) & 1 ? '#4E4C6C' : '#57557A'; ctx.fillRect(x - w / 2, y - hh, w, hh + 3);
    ctx.fillStyle = 'rgba(225,232,255,.1)'; ctx.fillRect(x - w / 2, y - hh, 1, hh);
    ctx.fillStyle = '#3B3A5C'; ctx.beginPath(); ctx.moveTo(x - w / 2 - 1.4, y - hh); ctx.lineTo(x, y - hh - 4.6); ctx.lineTo(x + w / 2 + 1.2, y - hh); ctx.closePath(); ctx.fill();
    if ((h >>> 14) % 3) { ctx.fillStyle = WARM + (0.65 + 0.3 * Math.sin(G.t * 0.9 + i)).toFixed(3) + ')'; ctx.fillRect(x - w / 2 + 1.8, y - hh + 2, 1.7, 1.9); if (w > 11) ctx.fillRect(x + w / 2 - 3.5, y - hh + 2, 1.7, 1.9); }
  }
}
/* mureta de pedra seca na beira do pasto */
function drawWall() {
  for (let r = 0; r < 2; r++) {
    const y = GT + 1 + r * 3.6; let i = Math.floor((G.camX + r * 7) / 15) - 1;
    for (let x = i * 15 - r * 7 - G.camX; x < W + 4; i++, x += 15) { const h = hash(i * 37 + r * 911); ctx.fillStyle = ['#3B4470', '#333B62', '#434D7C'][h % 3]; ctx.fillRect(x + 0.6, y, 14 - (h >>> 3) % 3, 3); ctx.fillStyle = 'rgba(210,222,255,.12)'; ctx.fillRect(x + 0.6, y, 14 - (h >>> 3) % 3, 0.7); }
  }
}
/* pilar de pedra empilhada (quartzito): fiadas irregulares, lajes soltas na ponta e a borda do vão marcada em verde */
const STONE = ['#323D6E', '#2B3562', '#3A4578', '#2F3A69'];
function drawPillar(p) {
  const l = p.x - PIPE_W / 2, gt = p.gy - GAP / 2, gb = p.gy + GAP / 2;
  if (l > W + 10 || l + PIPE_W < -10) return;
  const body = (y0, y1, from, dir) => {
    if (y1 <= y0) return;
    ctx.save(); ctx.beginPath(); ctx.rect(l, y0, PIPE_W, y1 - y0); ctx.clip();
    ctx.fillStyle = '#2E3868'; ctx.fillRect(l, y0, PIPE_W, y1 - y0);
    let y = from;
    for (let k = 0; k < 90 && y > y0 - 20 && y < y1 + 20; k++) {
      const h = hash(p.seed + k * 71 + (dir > 0 ? 9000 : 0)), th = 9 + h % 9, yy = dir > 0 ? y : y - th;
      ctx.fillStyle = STONE[(h >>> 6) % 4]; ctx.fillRect(l, yy, PIPE_W, th - 1);
      ctx.fillStyle = 'rgba(200,215,255,.08)'; ctx.fillRect(l, yy, PIPE_W, 1);
      ctx.fillStyle = 'rgba(8,10,24,.35)'; ctx.fillRect(l + 8 + (h >>> 10) % (PIPE_W - 16), yy, 1.2, th - 1);
      y += dir * th;
    }
    const sg = ctx.createLinearGradient(l, 0, l + PIPE_W, 0); sg.addColorStop(0, 'rgba(200,215,255,.2)'); sg.addColorStop(0.035, 'rgba(6,8,20,.42)'); sg.addColorStop(0.5, 'rgba(6,8,20,.08)'); sg.addColorStop(0.88, 'rgba(6,8,20,0)'); sg.addColorStop(1, 'rgba(200,215,255,.24)');
    ctx.fillStyle = sg; ctx.fillRect(l, y0, PIPE_W, y1 - y0);
    if (y0 < 150) { const tg = ctx.createLinearGradient(0, 0, 0, 150); tg.addColorStop(0, 'rgba(6,9,23,.7)'); tg.addColorStop(1, 'rgba(6,9,23,0)'); ctx.fillStyle = tg; ctx.fillRect(l, y0, PIPE_W, 150 - y0); }
    ctx.restore();
  };
  body(-10, gt - 20, gt - 20, -1); body(gb + 20, GT + 30, gb + 20, 1);
  // três lajes de larguras diferentes fecham a ponta (a caixa de colisão continua a mesma, de 68 × 20)
  const slabs = (y, dir) => {
    const hs = [7, 7, 6], ws = [62, 68, 56], sh = [-1, 0, 3]; let yy = dir > 0 ? y + 20 : y;
    for (let k = 0; k < 3; k++) {
      const top = dir > 0 ? yy - hs[k] : yy, x = p.x - ws[k] / 2 + sh[k] * ((p.seed & 1) ? 1 : -1);
      const cg = ctx.createLinearGradient(x, 0, x + ws[k], 0); cg.addColorStop(0, '#2C3665'); cg.addColorStop(0.7, '#414D84'); cg.addColorStop(1, '#55629C');
      rr(ctx, x, top, ws[k], hs[k] - 0.8, 1.5); ctx.fillStyle = cg; ctx.fill();
      ctx.fillStyle = 'rgba(210,222,255,.16)'; ctx.fillRect(x + 1.5, top, ws[k] - 3, 0.9);
      yy += dir > 0 ? -hs[k] : hs[k];
    }
    const edge = dir > 0 ? y + 0.6 : y + 19.4, ex = p.x - 28 + 3 * ((p.seed & 1) ? 1 : -1);
    const hg = ctx.createLinearGradient(0, edge - 6, 0, edge + 6); hg.addColorStop(0, 'rgba(185,245,140,0)'); hg.addColorStop(0.5, 'rgba(185,245,140,.26)'); hg.addColorStop(1, 'rgba(185,245,140,0)'); ctx.fillStyle = hg; ctx.fillRect(ex + 2, edge - 6, 52, 12);
    ctx.fillStyle = 'rgba(205,250,170,.9)'; rr(ctx, ex, edge - 0.9, 56, 1.8, 0.9); ctx.fill();
  };
  slabs(gt - 20, -1); slabs(gb, 1);
}
function drawGround() {
  const g = ctx.createLinearGradient(0, GT, 0, HL); g.addColorStop(0, '#1A2A3C'); g.addColorStop(0.35, '#111A2A'); g.addColorStop(1, '#0A0D18'); ctx.fillStyle = g; ctx.fillRect(0, GT, W, GROUND_H + 4);
  drawWall();
  // pasto: tufos na beira e vacas ao longe passando
  ctx.fillStyle = '#1A2A3C';
  for (let i = Math.floor(G.camX / 9) - 1, n = i + W / 9 + 3; i < n; i++) { const h = hash(i * 97 + 1), x = i * 9 - G.camX, th = 2 + h % 4; ctx.beginPath(); ctx.moveTo(x, GT + 1); ctx.lineTo(x + 2 + (h >>> 4) % 3, GT - th); ctx.lineTo(x + 5, GT + 1); ctx.closePath(); ctx.fill(); }
  const lg = ctx.createLinearGradient(0, GT, 0, GT + 16); lg.addColorStop(0, 'rgba(205,250,170,.14)'); lg.addColorStop(1, 'rgba(205,250,170,0)'); ctx.fillStyle = lg; ctx.fillRect(0, GT, W, 16);
  const cs = 300, i0 = Math.floor(G.camX / cs);
  for (let i = i0 - 1; i <= i0 + Math.ceil(W / cs) + 1; i++) { const h = hash(i * 331 + 17); if (h % 3 === 0) continue; drawCow(i * cs + h % 160 - G.camX, GT - 8, 0.72, 0, (h >>> 9) & 1 ? -1 : 1, '#8E93A6'); }
  ctx.fillStyle = 'rgba(242,238,230,.06)';
  for (let x = -((G.camX * 1.1) % 47); x < W; x += 47) ctx.fillRect(x, GT + 20, 18, 1.4);
  for (let x = -((G.camX * 1.3) % 71); x < W; x += 71) ctx.fillRect(x, GT + 46, 30, 1.6);
  // na tela inicial o rodapé escurece para os controles ficarem limpos
  if (G.beam > 0.02) { const fg = ctx.createLinearGradient(0, HL - 210, 0, HL - 40); fg.addColorStop(0, 'rgba(6,9,23,0)'); fg.addColorStop(1, 'rgba(6,9,23,' + (0.8 * G.beam).toFixed(3) + ')'); ctx.fillStyle = fg; ctx.fillRect(0, HL - 210, W, 210); }
}
/* vaca: o corpo inteiro num só preenchimento, para não aparecer emenda quando ela está translúcida */
function drawCow(x, y, s, rot, flip, col) {
  const box = (bx, by, w, h, r) => { ctx.moveTo(bx + r, by); ctx.arcTo(bx + w, by, bx + w, by + h, r); ctx.arcTo(bx + w, by + h, bx, by + h, r); ctx.arcTo(bx, by + h, bx, by, r); ctx.arcTo(bx, by, bx + w, by, r); ctx.closePath(); };
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s * (flip || 1), s);
  ctx.fillStyle = col || BONE; ctx.beginPath();
  box(-13, -7, 24, 13, 5.5); box(-11, 3, 3, 9, 1.2); box(-5.5, 3, 3, 8, 1.2); box(3, 3, 3, 9, 1.2); box(8, 3, 3, 8, 1.2); box(9, -12, 10.5, 9.5, 3.8);
  ctx.moveTo(10, -11); ctx.lineTo(8, -14.5); ctx.lineTo(12, -12); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#1B1D2A';
  ctx.beginPath(); ctx.ellipse(-5, -3, 5, 3.5, 0.3, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.ellipse(4, 1, 3.4, 2.6, 0, 0, TAU); ctx.fill();
  ctx.beginPath(); ctx.arc(15.6, -8, 0.9, 0, TAU); ctx.fill();
  if (!col) { ctx.fillStyle = '#E8AFA2'; ctx.beginPath(); box(15, -5.5, 5.2, 3.8, 1.7); ctx.fill(); }
  ctx.restore();
}
function drawBeam() {
  const s = G.ship, hk = G.hero, top = s.y + 9 * hk, end = Math.max(top + 90, beamEnd), a = G.beam * (0.8 + 0.2 * Math.sin(G.t * 3)), wt = 13 * hk, wb = 62;
  const cone = (k, al) => {
    const g = ctx.createLinearGradient(0, top, 0, end); g.addColorStop(0, 'rgba(195,250,150,' + (al * a).toFixed(3) + ')'); g.addColorStop(0.7, 'rgba(185,245,140,' + (al * 0.3 * a).toFixed(3) + ')'); g.addColorStop(1, 'rgba(185,245,140,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(s.x - wt * k, top); ctx.lineTo(s.x + wt * k, top); ctx.lineTo(s.x + wb * k, end); ctx.lineTo(s.x - wb * k, end); ctx.closePath(); ctx.fill();
  };
  cone(1, 0.3); cone(0.55, 0.22);
  for (let k = 0; k < 9; k++) { const h = hash(k * 191 + 3), u = ((h % 1000) / 1000 + G.t * (0.1 + (h >>> 12) % 10 * 0.012)) % 1, y = end - 20 - u * (end - top - 30), hw = (wt + (wb - wt) * (y - top) / (end - top)) * 0.8; ctx.globalAlpha = G.beam * Math.sin(u * Math.PI) * 0.7; ctx.fillStyle = '#E6FFD0'; ctx.fillRect(s.x + (((h >>> 8) % 200) / 100 - 1) * hw, y, 1.2, 4 + (h >>> 4) % 5); }
  const k = (G.t * 0.1) % 1, cy = end - 34 - easeOut(k) * (end - top - 84);
  ctx.globalAlpha = G.beam * (k > 0.84 ? (1 - k) / 0.16 : Math.min(1, k * 7)); drawCow(s.x - 2, cy, 1.3 - k * 0.45, Math.sin(G.t * 1.5) * 0.32, 1); ctx.globalAlpha = 1;
}
function drawShip() {
  const s = G.ship, f = s.flap;
  if (G.beam > 0.02) drawBeam();
  ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(s.rot); ctx.scale(G.hero, G.hero);
  // luz de baixo
  ctx.save(); ctx.translate(0, 11 + (1 - f) * 2); ctx.scale(1, 0.3);
  let g = ctx.createRadialGradient(0, 0, 0, 0, 0, 24 + f * 8); g.addColorStop(0, 'rgba(195,250,150,' + (0.5 + 0.4 * f).toFixed(3) + ')'); g.addColorStop(1, 'rgba(185,245,140,0)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, 32, 0, TAU); ctx.fill(); ctx.restore();
  // cúpula com o piloto
  ctx.save(); ctx.beginPath(); ctx.arc(0, -1, 13, Math.PI, 0); ctx.closePath(); ctx.clip();
  g = ctx.createLinearGradient(0, -14, 0, 0); g.addColorStop(0, 'rgba(170,230,225,.32)'); g.addColorStop(1, 'rgba(120,190,200,.12)'); ctx.fillStyle = g; ctx.fillRect(-14, -15, 28, 15);
  ctx.translate(0, -5.5); drawPilot(ctx, pilotIdx, 7.6); ctx.restore();
  ctx.strokeStyle = 'rgba(242,238,230,.6)'; ctx.lineWidth = 0.9; ctx.beginPath(); ctx.arc(0, -1, 13, Math.PI, 0); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,.6)'; ctx.lineWidth = 1.3; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(0, -1, 10.2, Math.PI * 1.14, Math.PI * 1.38); ctx.stroke();
  // casco
  ctx.fillStyle = '#3A4060'; ctx.beginPath(); ctx.ellipse(0, 6.5, 14, 5, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = 'rgba(195,250,150,.75)'; ctx.beginPath(); ctx.ellipse(0, 9, 8, 2, 0, 0, TAU); ctx.fill();
  g = ctx.createLinearGradient(0, -5, 0, 10.5); g.addColorStop(0, '#F1F2F6'); g.addColorStop(0.45, '#B4BACD'); g.addColorStop(1, '#565C7A');
  ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(0, 3, 26, 7.4, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.6)'; ctx.beginPath(); ctx.ellipse(0, 0.4, 21.5, 2.1, 0, Math.PI, TAU); ctx.fill();
  ctx.strokeStyle = 'rgba(30,34,60,.4)'; ctx.lineWidth = 0.7; ctx.beginPath(); ctx.ellipse(0, 3, 26, 7.4, 0, 0.15, Math.PI - 0.15); ctx.stroke();
  for (let i = -2; i <= 2; i++) { const on = ((i + 2 + Math.floor(G.t * 5)) % 3) === 0, lx = i * 9.4, ly = 5.4 - Math.abs(i) * 0.75; if (on) { ctx.fillStyle = 'rgba(185,245,140,.35)'; ctx.beginPath(); ctx.arc(lx, ly, 3.4, 0, TAU); ctx.fill(); } ctx.fillStyle = on ? '#D4FFB0' : 'rgba(24,28,50,.65)'; ctx.beginPath(); ctx.arc(lx, ly, 1.6, 0, TAU); ctx.fill(); }
  ctx.restore();
}
function draw(c) {
  ctx = c; ctx.scale(scale, scale);
  ctx.save(); if (G.shake > 0.2 && !vj.calm) ctx.translate(Math.sin(G.t * 40) * G.shake * 0.6, Math.cos(G.t * 33) * G.shake * 0.4);
  drawBack(); drawLandmarks();
  for (const p of G.pipes) drawPillar(p);
  drawGround();
  for (const p of G.parts) { const a = clamp(p.life / p.max, 0, 1); ctx.globalAlpha = a; ctx.fillStyle = p.col; ctx.beginPath(); ctx.arc(p.x, p.y, p.s * (0.4 + 0.6 * a), 0, TAU); ctx.fill(); }
  ctx.globalAlpha = 1;
  drawShip();
  if (G.mile) {
    const k = G.mile.t / 1.4, s = G.ship; ctx.globalAlpha = k < 0.6 ? 1 : 1 - (k - 0.6) / 0.4;
    ctx.strokeStyle = ACC; ctx.lineWidth = 1.5 * (1 - k) + 0.3; ctx.beginPath(); ctx.arc(s.x, s.y, 26 + easeOut(k) * 40, 0, TAU); ctx.stroke();
    ctx.font = '600 12px ' + FONT; ctx.textAlign = 'center'; try { ctx.letterSpacing = '2.5px'; } catch (e) {}
    ctx.fillStyle = ACC; ctx.fillText(G.mile.n + ' VÃOS', s.x + 8, s.y - 34 - easeOut(k) * 16); try { ctx.letterSpacing = '0px'; } catch (e) {}
    ctx.globalAlpha = 1;
  }
  ctx.restore(); drawBanner();
  if (G.flash > 0 && !vj.calm) { ctx.fillStyle = 'rgba(242,238,230,' + (G.flash * 0.35).toFixed(3) + ')'; ctx.fillRect(0, 0, W, HL); }
}
/* na tela inicial o disco fica entre o texto e o seletor de piloto, e o feixe morre antes do seletor */
const LM0 = (m => m ? +m[1] : -1)(/[?&]lm=(\d)/.exec(location.search)); // ?lm=N abre a partida já com o ponto N (conferência visual)
let heroY = HL * 0.36, beamEnd = HL * 0.62;
function resize(w, h) {
  scale = h / HL; W = w / scale;
  if (vj && vj.free) { const a = vj.free.top / scale, b = vj.free.bottom / scale; heroY = a + Math.max(46, (b - a) * 0.26); beamEnd = b - 14; }
}

vj = VJ.create({
  title: 'Abdução', tagline: 'Sobrevoe São Thomé das Letras. Um toque dá impulso ao disco.', accent: ACC, unit: ['vão', 'vãos'],
  rank: { url: 'https://script.google.com/macros/s/AKfycbwXY6gvJncRIiYlsgszN8psqeo8umm5JoTmxw02-0ntXYEYvadANJ5KDtruppyebdwn/exec', prefix: 'vdl_', uidKey: 'vdl_uid' },
  modes: [{ id: 'facil', label: 'Fácil', note: 'Vãos largos · disco plana mais', rank: { url: 'https://script.google.com/macros/s/AKfycbx25YgTNI-Mj7ebnarKoDWJ_owTt1yZ649fAijEglE_TBDXTJLt13lYi1Or7KL1eCtXRg/exec', jogo: 'abducao_facil' } }, { id: 'dificil', label: 'Difícil', note: 'Vãos justos · disco mais pesado', ranked: true }],
  onMode: setMode,
  resize, update, draw, resumeTap: true,
  onStart() { startGame(); if (vj.rank.best === 0) vj.hint(matchMedia('(pointer:coarse)').matches ? 'Toque para subir' : 'Clique ou aperte espaço para subir'); },
  onHome() { resetShip(); },
});
A = vj.audio; setMode(vj.mode);
resize(vj.w, vj.h); resetShip();

/* ----- escolha do piloto na tela inicial ----- */
(() => {
  const box = vj.extra; box.className += ' ab-pick';
  box.innerHTML = '<div class="ab-name"></div><div class="ab-row" role="radiogroup" aria-label="Piloto"></div>';
  const row = box.querySelector('.ab-row'), name = box.querySelector('.ab-name'), btns = [];
  const sync = () => { name.innerHTML = 'Piloto · <b>' + PILOTS[pilotIdx] + '</b>'; btns.forEach((b, i) => { b.setAttribute('aria-checked', i === pilotIdx ? 'true' : 'false'); }); };
  PILOTS.forEach((p, i) => {
    const b = document.createElement('button'); b.type = 'button'; b.setAttribute('role', 'radio'); b.setAttribute('aria-label', p);
    const cv = document.createElement('canvas'), d = Math.min(window.devicePixelRatio || 1, 3); cv.width = cv.height = Math.round(48 * d);
    const c = cv.getContext('2d'); c.scale(d, d); c.translate(24, 24);
    c.save(); c.beginPath(); c.arc(0, 0, 22, 0, TAU); c.clip(); c.fillStyle = '#1C2444'; c.fillRect(-24, -24, 48, 48); c.translate(0, 2); drawPilot(c, i, 15); c.restore();
    b.appendChild(cv); row.appendChild(b); btns.push(b);
    b.addEventListener('click', e => { e.stopPropagation(); pilotIdx = i; try { localStorage.setItem('vdl_pilot', String(i)); } catch (x) {} A.init(); A.ui(); sync(); });
  });
  sync();
})();

/* ----- entrada ----- */
vj.canvas.addEventListener('pointerdown', e => { e.preventDefault(); if (vj.state === 'play' && !G.dead) flap(); });
document.addEventListener('keydown', e => {
  if (vj.sheet || vj.state !== 'play' || G.dead) return; const k = e.key;
  if (k === ' ' || k === 'ArrowUp' || k === 'w' || k === 'W' || k === 'Enter') { e.preventDefault(); if (!e.repeat) flap(); }
});
if (/[?&]demo/.test(location.search)) window.__dbg = () => ({ state: vj.state, score: G.score, ship: G.ship, pipes: G.pipes.map(p => ({ x: p.x, gy: p.gy })), dead: G.dead, W, scale, pilot: pilotIdx });
})();
