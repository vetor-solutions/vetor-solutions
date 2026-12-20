/* Coral: conduza a cobra-coral pelo tabuleiro. Ovos valem 1; o ratinho, que anda devagar, vale 5. */
(() => {
'use strict';
const { clamp, lerp, easeOut, easeOutBack, rr } = VJ.util;
const COLS = 12, ROWS = 18, CAP = COLS * ROWS, TAU = Math.PI * 2, rnd = Math.random;
const DX = [0, 1, 0, -1], DY = [-1, 0, 1, 0]; // 0 cima, 1 direita, 2 baixo, 3 esquerda
const BONE = '#F2EEE6', ACC = '#FF7A6B', RED = '#E2463C', BLACK = '#0B0B0E', CREAM = '#F3E6B3';
const FONT = "'Outfit',system-ui,sans-serif";

let ctx = null, W = 360, H = 700, CS = 27, bx = 18, by = 120, boardImg = null, vj = null, A = null;
const G = { dir: 1, q: [], snake: [], prevTail: 0, acc: 0, started: false, eaten: 0, score: 0, food: -1, foodT: 0, ha: 0, bite: 0, shake: 0, dieT: 0, dead: false, boardA: 0,
  mouse: null, demoT: 0 };
const occ = new Uint8Array(CAP);
/* modo fácil: a coral atravessa as paredes. Tem recorde próprio, só neste aparelho, e não entra no ranking online */
let easy = false;
try { const o = localStorage.getItem('cobrinha_best_facil'); if (o && !localStorage.getItem('cobrinha_facil_best')) localStorage.setItem('cobrinha_facil_best', o); } catch (e) {} // recorde do modo fácil na chave antiga
const stepTime = () => Math.max(0.088, 0.2 - 0.0042 * G.eaten);
const cx = c => bx + ((c % COLS) + 0.5) * CS, cy = c => by + (Math.floor(c / COLS) + 0.5) * CS;

/* ----- som ----- */
const PENTA = [0, 2, 4, 7, 9, 12, 14, 16];
const sfx = {
  turn() { A.voice({ type: 'sine', f1: 440, f2: 520, dur: 0.035, vol: 0.035 }); },
  eat(n) { const f = 330 * Math.pow(2, PENTA[n % PENTA.length] / 12); A.voice({ type: 'triangle', f1: f, dur: 0.16, vol: 0.14, send: 0.25 }); A.voice({ type: 'sine', f1: f * 2, dur: 0.1, vol: 0.05, at: 0.03 }); },
  mouse() { [0, 0.09].forEach(at => A.voice({ type: 'sine', f1: 2100, f2: 2900, dur: 0.06, vol: 0.05, at })); },
  catch() { [523.25, 783.99, 1046.5].forEach((f, i) => A.voice({ type: 'sine', f1: f, dur: 0.3, vol: 0.13, at: i * 0.07, send: 0.4 })); },
  gone() { A.voice({ type: 'sine', f1: 700, f2: 300, dur: 0.2, vol: 0.05 }); },
  die() { A.voice({ type: 'sine', f1: 130, f2: 40, dur: 0.6, vol: 0.45 }); A.noise({ dur: 0.3, vol: 0.2, ft: 'lowpass', freq: 600 }); },
};

/* ----- regra (a mesma do jogo original; o cristal dourado virou um ratinho que anda) ----- */
function resetGame() {
  occ.fill(0); G.snake = [];
  const y = Math.floor(ROWS / 2);
  for (let i = 0; i < 3; i++) { const c = y * COLS + (4 - i); G.snake.push(c); occ[c] = 1; }
  G.prevTail = G.snake[2]; G.dir = 1; G.q.length = 0; G.started = false; G.score = 0; G.eaten = 0; G.acc = 0; G.mouse = null;
  G.ha = 0; G.shake = 0; G.bite = 0; G.dead = false; G.dieT = 0; G.food = -1;
  spawnFood();
}
function freeCell() {
  const m = G.mouse ? G.mouse.c : -1;
  for (let i = 0; i < 60; i++) { const c = Math.floor(rnd() * CAP); if (!occ[c] && c !== G.food && c !== m) return c; }
  for (let c = 0; c < CAP; c++) if (!occ[c] && c !== G.food && c !== m) return c;
  return -1;
}
function spawnFood() { G.food = freeCell(); G.foodT = 0; }
function spawnMouse() { const c = freeCell(); if (c >= 0) { G.mouse = { c, from: c, t: 1, life: 9, wait: 0.5, face: 1 }; sfx.mouse(); } }
function turn(d) {
  if (vj.state !== 'play' || G.dead) return;
  const ref = G.q.length ? G.q[G.q.length - 1] : G.dir;
  if (d === ref || d === ((ref + 2) & 3)) return;
  if (G.q.length >= 2) return;
  G.q.push(d); sfx.turn();
  if (!G.started) { G.started = true; G.acc = stepTime() * 0.98; vj.hint(null); }
}
function tick() {
  const d = G.q.length ? G.q.shift() : G.dir; G.dir = d;
  const s = G.snake, head = s[0]; let hx = (head % COLS) + DX[d], hy = Math.floor(head / COLS) + DY[d];
  if (easy) { hx = (hx + COLS) % COLS; hy = (hy + ROWS) % ROWS; } // modo fácil: atravessa a parede e sai do outro lado
  else if (hx < 0 || hx >= COLS || hy < 0 || hy >= ROWS) { die('A coral bateu na borda.'); return; }
  const c = hy * COLS + hx, isMouse = !!G.mouse && c === G.mouse.c, grow = (c === G.food || isMouse), tailC = s[s.length - 1];
  if (occ[c] && !(c === tailC && !grow)) { die('A coral mordeu o próprio corpo.'); return; }
  s.unshift(c); occ[c] = 1;
  if (grow) G.prevTail = s[s.length - 1];
  else { const t = s.pop(); occ[t] = 0; G.prevTail = t; }
  if (c === G.food) {
    G.score += 1; G.eaten++; G.bite = 1; burst(cx(c), cy(c), BONE, 10); floatText(cx(c), cy(c) - 10, '+1', BONE); sfx.eat(G.eaten); vj.haptic(8);
    G.food = -1; spawnFood();
    if (!G.mouse && G.eaten >= 3 && rnd() < 0.2) spawnMouse();
  } else if (isMouse) {
    G.score += 5; G.eaten++; G.bite = 1.4; burst(cx(c), cy(c), ACC, 20); floatText(cx(c), cy(c) - 10, '+5', ACC); sfx.catch(); vj.haptic([10, 30, 16]);
    G.mouse = null;
  }
  if (grow) vj.setScore(G.score);
  if (s.length >= CAP) die('A coral ocupou o tabuleiro inteiro.');
}
function die(why) {
  G.dead = true; G.dieT = 0; G.shake = 1; sfx.die(); vj.haptic([30, 40, 60]);
  const h = G.snake[0], d = G.dir, hx = cx(h) + DX[d] * CS * 0.5, hy = cy(h) + DY[d] * CS * 0.5;
  for (let i = 0; i < 16; i++) spawnP(hx, hy, (rnd() - 0.5) * 240 - DX[d] * 50, (rnd() - 0.5) * 240 - DY[d] * 50, 0.5 + rnd() * 0.5, 1.5 + rnd() * 2.5, rnd() < 0.5 ? BONE : ACC);
  vj.over(G.score, { msg: why, delay: 700 });
}
/* o ratinho anda uma casa de cada vez, devagar, e tende a se afastar da cabeça da cobra */
function mouseStep(dt) {
  const m = G.mouse; if (!m) return;
  m.life -= dt; if (m.t < 1) m.t = Math.min(1, m.t + dt / 0.42);
  if (m.life <= 0) { burst(cx(m.c), cy(m.c), '#B9B4AA', 8); G.mouse = null; sfx.gone(); return; }
  if (m.t >= 1) {
    m.wait -= dt;
    if (m.wait <= 0) {
      const mx = m.c % COLS, my = Math.floor(m.c / COLS), h = G.snake[0], hx = h % COLS, hy = Math.floor(h / COLS);
      let best = -1, bs = -1e9, bd = 1;
      for (let d = 0; d < 4; d++) {
        const nx = mx + DX[d], ny = my + DY[d]; if (nx < 0 || nx >= COLS || ny < 0 || ny >= ROWS) continue;
        const c = ny * COLS + nx; if (occ[c] || c === G.food) continue;
        const sc = Math.abs(nx - hx) + Math.abs(ny - hy) + rnd() * 3.5; if (sc > bs) { bs = sc; best = c; bd = d; }
      }
      if (best >= 0) { m.from = m.c; m.c = best; m.t = 0; if (bd === 1 || bd === 3) m.face = bd === 1 ? 1 : -1; }
      m.wait = 0.22 + rnd() * 0.3;
    }
  }
}

/* ----- partículas e textos ----- */
const PN = 120, P = []; for (let i = 0; i < PN; i++) P.push({ a: 0, x: 0, y: 0, vx: 0, vy: 0, l: 0, m: 1, s: 2, c: '#fff' });
let pi = 0;
function spawnP(x, y, vx, vy, life, size, col) { const p = P[pi]; pi = (pi + 1) % PN; p.a = 1; p.x = x; p.y = y; p.vx = vx; p.vy = vy; p.l = life; p.m = life; p.s = size; p.c = col; }
function burst(x, y, c, n) { for (let i = 0; i < n; i++) { const a = rnd() * TAU, v = 40 + rnd() * 110; spawnP(x, y, Math.cos(a) * v, Math.sin(a) * v, 0.35 + rnd() * 0.4, 1.2 + rnd() * 2, c); } }
const FT = []; for (let i = 0; i < 6; i++) FT.push({ a: 0, x: 0, y: 0, t: 0, s: '', c: '#fff' });
let fi = 0;
function floatText(x, y, s, c) { const f = FT[fi]; fi = (fi + 1) % 6; f.a = 1; f.x = x; f.y = y; f.t = 0; f.s = s; f.c = c; }

function update(dt) {
  const st = vj.state;
  for (let i = 0; i < PN; i++) { const p = P[i]; if (!p.a) continue; p.l -= dt; if (p.l <= 0) { p.a = 0; continue; } p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 0.97; p.vy *= 0.97; }
  for (const f of FT) if (f.a) { f.t += dt; if (f.t > 0.8) f.a = 0; }
  G.bite = Math.max(0, G.bite - dt * 5); G.shake *= Math.exp(-7 * dt); G.foodT += dt;
  G.boardA += ((st === 'start' ? 0 : 1) - G.boardA) * (1 - Math.exp(-dt * 5));
  if (st === 'start') return;
  if (G.dead) { G.dieT += dt; return; }
  if (st === 'play' && G.started) {
    G.acc += dt; const s = stepTime();
    while (G.acc >= s && !G.dead) { G.acc -= s; tick(); }
    if (!G.dead) mouseStep(dt);
  }
  const ta = (G.dir - 1) * Math.PI / 2; let da = ta - G.ha; while (da > Math.PI) da -= TAU; while (da < -Math.PI) da += TAU;
  G.ha += da * Math.min(1, dt * 22);
}

/* ----- desenho ----- */
const BM = 40; // margem da imagem do tabuleiro, para caber a sombra
function buildBoard() {
  const dpr = vj.dpr, bw = COLS * CS, bh = ROWS * CS, pad = 10, fw = bw + pad * 2, fh = bh + pad * 2;
  boardImg = document.createElement('canvas'); boardImg.width = Math.round((fw + BM * 2) * dpr); boardImg.height = Math.round((fh + BM * 2) * dpr);
  const c = boardImg.getContext('2d'); c.scale(dpr, dpr); c.translate(BM, BM);
  c.shadowColor = 'rgba(0,0,0,.55)'; c.shadowBlur = 30 * dpr; c.shadowOffsetY = 12 * dpr;
  rr(c, 0, 0, fw, fh, 26); c.fillStyle = '#1B3F3A'; c.fill(); c.shadowColor = 'transparent';
  // casas em xadrez bem discreto
  c.save(); rr(c, pad, pad, bw, bh, 17); c.clip();
  c.fillStyle = '#21483F'; c.fillRect(pad, pad, bw, bh);
  c.fillStyle = '#254E45';
  for (let y = 0; y < ROWS; y++) for (let x = (y & 1); x < COLS; x += 2) c.fillRect(pad + x * CS, pad + y * CS, CS, CS);
  const g = c.createRadialGradient(pad + bw / 2, pad + bh * 0.42, bw * 0.2, pad + bw / 2, pad + bh / 2, bh * 0.72); g.addColorStop(0, 'rgba(120,200,170,.08)'); g.addColorStop(1, 'rgba(4,14,12,.3)');
  c.fillStyle = g; c.fillRect(pad, pad, bw, bh);
  c.restore();
  c.lineWidth = 1; c.strokeStyle = 'rgba(255,255,255,.1)'; rr(c, 0.5, 0.5, fw - 1, fh - 1, 26); c.stroke();
  c.strokeStyle = 'rgba(4,14,12,.45)'; rr(c, pad - 0.5, pad - 0.5, bw + 1, bh + 1, 17); c.stroke();
}
/* caminho suave amostrado em pontos próximos: reta nos trechos retos, arco nas curvas */
function dense(pts) {
  const m = pts.length, out = [[pts[0][0], pts[0][1]]]; let px = pts[0][0], py = pts[0][1];
  for (let i = 1; i < m - 1; i++) {
    const a = pts[i], ex = (a[0] + pts[i + 1][0]) / 2, ey = (a[1] + pts[i + 1][1]) / 2;
    for (let k = 1; k <= 6; k++) { const t = k / 6, u = 1 - t; out.push([u * u * px + 2 * u * t * a[0] + t * t * ex, u * u * py + 2 * u * t * a[1] + t * t * ey]); }
    px = ex; py = ey;
  }
  out.push([pts[m - 1][0], pts[m - 1][1]]);
  return out;
}
function poly(d, n) { ctx.beginPath(); ctx.moveTo(d[0][0], d[0][1]); for (let i = 1; i < n; i++) ctx.lineTo(d[i][0], d[i][1]); }
/* cor do anel na distância s medida a partir da cabeça: vermelho, com preto ladeado de creme a cada 3 casas */
const R0 = 0.28, RP = 3;
function ringCol(s, S) { const u = ((s / S - R0) % RP + RP) % RP; return u < 0.25 ? CREAM : u < 0.95 ? BLACK : u < 1.2 ? CREAM : RED; }
/* a coral. pts vai da cabeça à cauda; S é o tamanho de uma casa */
function strokeSnake(pts, S, dirAngle, alpha, bite, tongue) {
  const lw = S * 0.68, hx = pts[0][0], hy = pts[0][1], d = dense(pts), n = d.length, len = [0];
  for (let i = 1; i < n; i++) len.push(len[i - 1] + Math.hypot(d[i][0] - d[i - 1][0], d[i][1] - d[i - 1][1]));
  const L = len[n - 1], sT = Math.max(L * 0.35, L - 1.6 * S);
  let nb = n; for (let i = 0; i < n; i++) if (len[i] >= sT) { nb = i + 1; break; }
  // cauda que afina: lados esquerdo e direito a partir de onde o corpo termina
  const tl = [], tr = [];
  for (let i = nb - 1; i < n; i++) {
    const a = d[Math.max(0, i - 1)], b = d[Math.min(n - 1, i + 1)], dl = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / dl, ny = (b[0] - a[0]) / dl;
    const k = clamp((len[i] - len[nb - 1]) / Math.max(1, L - len[nb - 1]), 0, 1), hw = lw / 2 * (1 - 0.62 * Math.pow(k, 1.3));
    tl.push([d[i][0] + nx * hw, d[i][1] + ny * hw, nx, ny, hw / (lw / 2), k]); tr.push([d[i][0] - nx * hw, d[i][1] - ny * hw]);
  }
  const tailPath = grow => {
    const q = tl.length; ctx.beginPath();
    for (let i = 0; i < q; i++) ctx.lineTo(tl[i][0] + tl[i][2] * grow, tl[i][1] + tl[i][3] * grow);
    const e = d[n - 1], p = d[n - 2], el = Math.hypot(e[0] - p[0], e[1] - p[1]) || 1, r = lw * 0.19 + grow;
    ctx.arc(e[0], e[1], r, Math.atan2(tl[q - 1][3], tl[q - 1][2]), Math.atan2(-tl[q - 1][3], -tl[q - 1][2]), true);
    for (let i = q - 1; i >= 0; i--) ctx.lineTo(tr[i][0] - tl[i][2] * grow, tr[i][1] - tl[i][3] * grow);
    ctx.closePath();
  };
  ctx.save(); ctx.globalAlpha = alpha; ctx.lineJoin = 'round'; ctx.lineCap = 'butt';
  // sombra e contorno
  ctx.translate(0, S * 0.16); ctx.fillStyle = ctx.strokeStyle = 'rgba(0,0,0,.3)'; poly(d, nb); ctx.lineWidth = lw; ctx.stroke(); tailPath(0); ctx.fill(); ctx.translate(0, -S * 0.16);
  ctx.fillStyle = ctx.strokeStyle = 'rgba(6,12,11,.6)'; poly(d, nb); ctx.lineWidth = lw + 3; ctx.stroke(); tailPath(1.5); ctx.fill();
  // corpo com os anéis
  poly(d, nb); ctx.lineWidth = lw; ctx.strokeStyle = RED; ctx.stroke();
  ctx.setLineDash([R0 * S, 1e5]); ctx.lineDashOffset = 0; ctx.strokeStyle = '#121216'; ctx.stroke(); // a nuca é preta, para nada vermelho vazar junto à cabeça nas curvas
  ctx.setLineDash([1.2 * S, (RP - 1.2) * S]); ctx.lineDashOffset = -R0 * S; ctx.strokeStyle = CREAM; ctx.stroke();
  ctx.setLineDash([0.7 * S, (RP - 0.7) * S]); ctx.lineDashOffset = -(R0 + 0.25) * S; ctx.strokeStyle = BLACK; ctx.stroke();
  ctx.setLineDash([]);
  for (let i = 0; i < tl.length - 1; i++) {
    const sm = (len[nb - 1 + i] + len[nb + i]) / 2; ctx.fillStyle = ctx.strokeStyle = L - sm < 0.7 * S ? RED : ringCol(sm, S); ctx.lineWidth = 0.6;
    ctx.beginPath(); ctx.moveTo(tl[i][0], tl[i][1]); ctx.lineTo(tl[i + 1][0], tl[i + 1][1]); ctx.lineTo(tr[i + 1][0], tr[i + 1][1]); ctx.lineTo(tr[i][0], tr[i][1]); ctx.closePath(); ctx.fill(); ctx.stroke();
  }
  ctx.fillStyle = RED; ctx.beginPath(); ctx.arc(d[n - 1][0], d[n - 1][1], lw * 0.19, 0, TAU); ctx.fill();
  // volume: sombra na barriga, brilho no dorso
  ctx.lineCap = 'butt';
  ctx.lineWidth = lw * 0.2; ctx.strokeStyle = 'rgba(0,0,0,.16)'; ctx.translate(lw * 0.2, lw * 0.22); poly(d, nb); ctx.stroke(); ctx.translate(-lw * 0.2, -lw * 0.22);
  ctx.lineWidth = lw * 0.13; ctx.strokeStyle = 'rgba(255,255,255,.26)'; ctx.translate(-lw * 0.17, -lw * 0.19); poly(d, nb); ctx.stroke(); ctx.translate(lw * 0.17, lw * 0.19);
  // o volume acompanha a cauda: afina com ela e some no último terço
  ctx.lineCap = 'butt';
  for (let i = 0; i < tl.length - 1; i++) {
    const fa = (tl[i][4] + tl[i + 1][4]) / 2, k = (tl[i][5] + tl[i + 1][5]) / 2, al = k < 0.5 ? 1 : Math.max(0, 1 - (k - 0.5) / 0.3); if (al <= 0) break;
    const p = d[nb - 1 + i], q = d[nb + i];
    ctx.lineWidth = lw * 0.2 * fa; ctx.strokeStyle = 'rgba(0,0,0,' + (0.16 * al).toFixed(3) + ')'; ctx.beginPath(); ctx.moveTo(p[0] + lw * 0.2 * fa, p[1] + lw * 0.22 * fa); ctx.lineTo(q[0] + lw * 0.2 * fa, q[1] + lw * 0.22 * fa); ctx.stroke();
    ctx.lineWidth = lw * 0.13 * fa; ctx.strokeStyle = 'rgba(255,255,255,' + (0.26 * al).toFixed(3) + ')'; ctx.beginPath(); ctx.moveTo(p[0] - lw * 0.17 * fa, p[1] - lw * 0.19 * fa); ctx.lineTo(q[0] - lw * 0.17 * fa, q[1] - lw * 0.19 * fa); ctx.stroke();
  }
  // cabeça: mais larga que o corpo, focinho afilado
  const sc = 1 + bite * 0.16;
  ctx.translate(hx, hy); ctx.rotate(dirAngle); ctx.scale(sc, sc);
  if (tongue) { ctx.strokeStyle = '#FF8E86'; ctx.lineWidth = Math.max(1.4, S * 0.055); ctx.beginPath(); ctx.moveTo(S * 0.5, 0); ctx.lineTo(S * 0.82, 0); ctx.lineTo(S * 0.96, -S * 0.09); ctx.moveTo(S * 0.82, 0); ctx.lineTo(S * 0.96, S * 0.09); ctx.stroke(); }
  const head = g => { ctx.beginPath(); ctx.moveTo(-S * 0.3, -S * 0.34 - g); ctx.bezierCurveTo(S * 0.02, -S * 0.5 - g, S * 0.42, -S * 0.42 - g, S * 0.66 + g, -S * 0.12); ctx.quadraticCurveTo(S * 0.74 + g, 0, S * 0.66 + g, S * 0.12); ctx.bezierCurveTo(S * 0.42, S * 0.42 + g, S * 0.02, S * 0.5 + g, -S * 0.3, S * 0.34 + g); ctx.closePath(); };
  ctx.fillStyle = 'rgba(6,12,11,.6)'; head(1.5); ctx.fill();
  ctx.fillStyle = '#121216'; head(0); ctx.fill();
  ctx.save(); ctx.translate(S * 0.2, 0); ctx.scale(1, 0.46); const hg = ctx.createRadialGradient(0, 0, 0, 0, 0, S * 0.26); hg.addColorStop(0, 'rgba(255,255,255,.1)'); hg.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = hg; ctx.beginPath(); ctx.arc(0, 0, S * 0.26, 0, TAU); ctx.fill(); ctx.restore();
  for (const sy of [-1, 1]) { ctx.fillStyle = CREAM; ctx.beginPath(); ctx.arc(S * 0.3, sy * S * 0.24, S * 0.085, 0, TAU); ctx.fill(); ctx.fillStyle = BLACK; ctx.beginPath(); ctx.arc(S * 0.325, sy * S * 0.24, S * 0.042, 0, TAU); ctx.fill(); }
  ctx.restore();
}
function drawSnake(cells, prevTail, f, dirAngle, alpha, bite) {
  // posições "desenroladas": cada casa a um passo da anterior, mesmo quando a cobra atravessou a parede
  const n = cells.length, ux = [cells[0] % COLS], uy = [Math.floor(cells[0] / COLS)];
  const step = (a, b) => { let dx = (b % COLS) - (a % COLS), dy = Math.floor(b / COLS) - Math.floor(a / COLS); if (dx > 1) dx -= COLS; else if (dx < -1) dx += COLS; if (dy > 1) dy -= ROWS; else if (dy < -1) dy += ROWS; return [dx, dy]; };
  for (let i = 1; i < n; i++) { const q = step(cells[i - 1], cells[i]); ux.push(ux[i - 1] + q[0]); uy.push(uy[i - 1] + q[1]); }
  const tq = step(cells[n - 1], prevTail), tx = ux[n - 1] + tq[0], ty = uy[n - 1] + tq[1];
  const X = x => bx + (x + 0.5) * CS, Y = y => by + (y + 0.5) * CS;
  const hq = n > 1 ? [ux[1], uy[1]] : [ux[0], uy[0]], pts = [[lerp(X(hq[0]), X(ux[0]), f), lerp(Y(hq[1]), Y(uy[0]), f)]];
  for (let i = 1; i < n; i++) pts.push([X(ux[i]), Y(uy[i])]);
  pts.push([lerp(X(tx), X(ux[n - 1]), f), lerp(Y(ty), Y(uy[n - 1]), f)]);
  const tongue = vj.state === 'play' && !G.dead && (vj.t * 0.9) % 1 < 0.16;
  if (!easy) { strokeSnake(pts, CS, dirAngle, alpha, bite, tongue); return; }
  // no modo fácil o desenho se repete deslocado de um tabuleiro, recortado na moldura: o que sai de um lado entra do outro
  let x0 = tx, x1 = tx, y0 = ty, y1 = ty; for (let i = 0; i < n; i++) { if (ux[i] < x0) x0 = ux[i]; if (ux[i] > x1) x1 = ux[i]; if (uy[i] < y0) y0 = uy[i]; if (uy[i] > y1) y1 = uy[i]; }
  ctx.save(); rr(ctx, bx, by, COLS * CS, ROWS * CS, 17); ctx.clip();
  for (let ky = Math.ceil((-1 - y1) / ROWS); ky <= Math.floor((ROWS - y0) / ROWS); ky++) for (let kx = Math.ceil((-1 - x1) / COLS); kx <= Math.floor((COLS - x0) / COLS); kx++) {
    ctx.save(); ctx.translate(kx * COLS * CS, ky * ROWS * CS); strokeSnake(pts, CS, dirAngle, alpha, bite, tongue); ctx.restore();
  }
  ctx.restore();
}
function eggShape(x, y, S, s) {
  ctx.fillStyle = 'rgba(0,0,0,.26)'; ctx.beginPath(); ctx.ellipse(x + S * 0.03, y + S * 0.3, S * 0.2 * s, S * 0.07 * s, 0, 0, TAU); ctx.fill();
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.rotate(-0.22);
  const g = ctx.createRadialGradient(-S * 0.07, -S * 0.1, S * 0.02, 0, 0, S * 0.3); g.addColorStop(0, '#FFFDF6'); g.addColorStop(0.7, '#EDE5D3'); g.addColorStop(1, '#CFC3AA');
  ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(0, -S * 0.29); ctx.bezierCurveTo(S * 0.17, -S * 0.29, S * 0.23, 0, S * 0.22, S * 0.08); ctx.bezierCurveTo(S * 0.2, S * 0.3, -S * 0.2, S * 0.3, -S * 0.22, S * 0.08); ctx.bezierCurveTo(-S * 0.23, 0, -S * 0.17, -S * 0.29, 0, -S * 0.29); ctx.fill();
  ctx.fillStyle = 'rgba(150,120,90,.4)';
  for (const q of [[0.09, 0.04, 0.02], [-0.07, 0.14, 0.016], [0.03, -0.13, 0.014], [-0.1, -0.03, 0.012], [0.08, 0.17, 0.012], [0.12, -0.06, 0.01]]) { ctx.beginPath(); ctx.arc(S * q[0], S * q[1], S * q[2], 0, TAU); ctx.fill(); }
  ctx.restore();
}
function drawEgg(c) {
  const x = cx(c), y = cy(c) - 1 + Math.sin(vj.t * 3) * 1.2, s = easeOutBack(G.foodT / 0.35);
  const g = ctx.createRadialGradient(x, y, 1, x, y, CS * 0.8); g.addColorStop(0, 'rgba(255,246,220,.2)'); g.addColorStop(1, 'rgba(255,246,220,0)');
  ctx.fillStyle = g; ctx.fillRect(x - CS, y - CS, CS * 2, CS * 2);
  eggShape(x, y, CS * 1.25, s);
}
function drawMouse(m) {
  const e = m.t * m.t * (3 - 2 * m.t), x = lerp(cx(m.from), cx(m.c), e), hop = Math.abs(Math.sin(m.t * Math.PI)) * 2.5, y = lerp(cy(m.from), cy(m.c), e) - hop;
  if (m.life < 2.2 && (vj.t * 7) % 1 < 0.4) return;
  const r = CS * 0.27;
  ctx.fillStyle = 'rgba(0,0,0,.26)'; ctx.beginPath(); ctx.ellipse(x, y + hop + r * 1.02, r * 1.1, r * 0.3, 0, 0, TAU); ctx.fill();
  ctx.save(); ctx.translate(x, y); ctx.scale(m.face, 1);
  ctx.strokeStyle = '#E8A99C'; ctx.lineWidth = 1.6; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-r * 0.9, r * 0.3); ctx.quadraticCurveTo(-r * 1.7, r * 0.9, -r * 1.9, -r * 0.2 + Math.sin(vj.t * 6) * 2); ctx.stroke();
  const g = ctx.createLinearGradient(0, -r, 0, r); g.addColorStop(0, '#E4DFD6'); g.addColorStop(1, '#A9A297');
  ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(0, r * 0.15, r * 1.05, r * 0.78, 0, 0, TAU); ctx.fill();
  ctx.beginPath(); ctx.ellipse(r * 0.85, r * 0.2, r * 0.55, r * 0.45, 0.2, 0, TAU); ctx.fill();
  ctx.fillStyle = '#B9B2A6'; ctx.beginPath(); ctx.arc(r * 0.45, -r * 0.55, r * 0.42, 0, TAU); ctx.fill();
  ctx.fillStyle = '#E8A99C'; ctx.beginPath(); ctx.arc(r * 0.47, -r * 0.53, r * 0.26, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.arc(r * 1.36, r * 0.3, r * 0.13, 0, TAU); ctx.fill();
  ctx.fillStyle = BLACK; ctx.beginPath(); ctx.arc(r * 0.95, r * 0.05, r * 0.11, 0, TAU); ctx.fill();
  ctx.restore();
}
/* tela inicial: a coral dá voltas em torno de um ovo */
function drawTitleArt() {
  const a = 1 - G.boardA; if (a < 0.02) return;
  const fr = vj.free || { top: H * 0.3, bottom: H * 0.78 }, R = Math.min(W * 0.29, (fr.bottom - fr.top) * 0.36), S = R * 0.36, ox = W / 2, oy = (fr.top + fr.bottom) / 2 + 4 - (1 - a) * 30, th = vj.t * 0.62, N = 46, arc = TAU * 0.8, pts = [];
  for (let i = 0; i <= N; i++) { const t = th - arc * i / N, r = R + Math.sin(t * 3 + vj.t * 0.8) * R * 0.045; pts.push([ox + Math.cos(t) * r, oy + Math.sin(t) * r]); }
  ctx.save(); ctx.globalAlpha = a;
  const g = ctx.createRadialGradient(ox, oy, 0, ox, oy, R * 0.9); g.addColorStop(0, 'rgba(255,240,210,.2)'); g.addColorStop(1, 'rgba(255,240,210,0)');
  ctx.fillStyle = g; ctx.fillRect(ox - R, oy - R, R * 2, R * 2);
  eggShape(ox, oy + Math.sin(vj.t * 1.7) * 2.5, S * 1.9, 1);
  ctx.restore();
  strokeSnake(pts, S, Math.atan2(pts[0][1] - pts[1][1], pts[0][0] - pts[1][0]), a, 0, (vj.t * 0.5) % 1 < 0.2);
}
function draw(c) {
  ctx = c;
  ctx.fillStyle = '#0A1211'; ctx.fillRect(0, 0, W, H);
  const bg = ctx.createRadialGradient(W / 2, H * 0.52, 0, W / 2, H * 0.52, Math.max(W, H) * 0.62); bg.addColorStop(0, '#1B3833'); bg.addColorStop(0.55, '#10201E'); bg.addColorStop(1, '#0A1211');
  ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
  drawTitleArt();
  if (G.boardA > 0.01) {
    ctx.save();
    if (G.shake > 0.02 && !vj.calm) ctx.translate(Math.sin(vj.t * 40) * G.shake * 4, Math.cos(vj.t * 33) * G.shake * 2.5);
    const bcx = bx + COLS * CS / 2, bcy = by + ROWS * CS / 2, k = 0.94 + 0.06 * easeOut(G.boardA);
    ctx.translate(bcx, bcy + (1 - G.boardA) * 24); ctx.scale(k, k); ctx.translate(-bcx, -bcy);
    ctx.globalAlpha = G.boardA;
    if (boardImg) ctx.drawImage(boardImg, bx - 10 - BM, by - 10 - BM, COLS * CS + 20 + BM * 2, ROWS * CS + 20 + BM * 2);
    if (G.food >= 0) drawEgg(G.food);
    if (G.mouse) drawMouse(G.mouse);
    const f = (!G.started || G.dead) ? 1 : clamp(G.acc / stepTime(), 0, 1);
    const blink = G.dead ? 1 - 0.4 * easeOut(G.dieT / 0.35) : 1;
    drawSnake(G.snake, G.prevTail, f, G.ha, blink * G.boardA, G.bite);
    ctx.globalAlpha = 1;
    for (let i = 0; i < PN; i++) { const p = P[i]; if (!p.a) continue; const pa = clamp(p.l / p.m, 0, 1); ctx.globalAlpha = pa; ctx.fillStyle = p.c; ctx.beginPath(); ctx.arc(p.x, p.y, p.s * (0.4 + 0.6 * pa), 0, TAU); ctx.fill(); }
    ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
    for (const f of FT) { if (!f.a) continue; const k = f.t / 0.8; ctx.globalAlpha = 1 - k * k; ctx.font = '600 ' + Math.round(CS * 0.62) + 'px ' + FONT; ctx.fillStyle = 'rgba(6,12,11,.5)'; ctx.fillText(f.s, f.x, f.y - easeOut(k) * CS + 1.5); ctx.fillStyle = f.c; ctx.fillText(f.s, f.x, f.y - easeOut(k) * CS); }
    ctx.restore();
  }
  ctx.globalAlpha = 1;
}
function resize(w, h) {
  W = w; H = h;
  const sT = vj ? vj.safeT : 0, sB = vj ? vj.safeB : 0, top = sT + clamp(h * 0.19, 112, 168), bot = sB + 26;
  CS = Math.max(12, Math.floor(Math.min((w - 36) / COLS, (h - top - bot - 20) / ROWS)));
  bx = Math.round((w - COLS * CS) / 2); by = Math.round(top + 10 + (h - top - bot - 20 - ROWS * CS) * 0.5);
  if (vj) buildBoard();
}

vj = VJ.create({
  title: 'Coral', tagline: 'Conduza a cobra-coral. Colha os ovos e não deixe o ratinho escapar.', accent: ACC, unit: ['ponto', 'pontos'],
  rank: { url: 'https://script.google.com/macros/s/AKfycbx25YgTNI-Mj7ebnarKoDWJ_owTt1yZ649fAijEglE_TBDXTJLt13lYi1Or7KL1eCtXRg/exec', jogo: 'cobrinha', prefix: 'cobrinha_', uidKey: 'jogos_uid' },
  modes: [{ id: 'facil', label: 'Fácil', note: 'Atravessa as paredes', rank: { url: 'https://script.google.com/macros/s/AKfycbx25YgTNI-Mj7ebnarKoDWJ_owTt1yZ649fAijEglE_TBDXTJLt13lYi1Or7KL1eCtXRg/exec', jogo: 'cobrinha_facil' } }, { id: 'dificil', label: 'Difícil', note: 'Parede encerra o jogo', ranked: true }],
  onMode(m) { easy = m === 'facil'; },
  resize, update, draw, resumeTap: true,
  onStart() { resetGame(); vj.hint(matchMedia('(pointer:coarse)').matches ? 'Deslize para qualquer lado' : 'Use as setas do teclado'); },
});
A = vj.audio; easy = vj.mode === 'facil';

resize(vj.w, vj.h); resetGame();

/* ----- entrada: deslizar, setas e WASD ----- */
let sw = null;
vj.canvas.addEventListener('pointerdown', e => { e.preventDefault(); if (vj.state === 'play') { sw = { x: e.clientX, y: e.clientY }; try { vj.canvas.setPointerCapture(e.pointerId); } catch (x) {} } });
vj.canvas.addEventListener('pointermove', e => {
  if (!sw || vj.state !== 'play') return;
  const dx = e.clientX - sw.x, dy = e.clientY - sw.y;
  if (Math.max(Math.abs(dx), Math.abs(dy)) >= 14) { turn(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 1 : 3) : (dy > 0 ? 2 : 0)); sw.x = e.clientX; sw.y = e.clientY; }
});
const endSw = () => { sw = null; };
vj.canvas.addEventListener('pointerup', endSw); vj.canvas.addEventListener('pointercancel', endSw);
const KEYS = { ArrowUp: 0, KeyW: 0, ArrowRight: 1, KeyD: 1, ArrowDown: 2, KeyS: 2, ArrowLeft: 3, KeyA: 3 };
document.addEventListener('keydown', e => { if (vj.sheet || vj.state !== 'play') return; if (e.code in KEYS) { e.preventDefault(); turn(KEYS[e.code]); } });
if (/[?&]demo/.test(location.search)) window.__dbg = () => ({ state: vj.state, score: G.score, started: G.started, snake: G.snake.slice(), food: G.food, mouse: G.mouse, dir: G.dir, dead: G.dead, CS, bx, by, step: stepTime() });
})();
