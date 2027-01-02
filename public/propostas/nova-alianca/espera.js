window.Espera = (() => {
const FRASES = [
  'Calibrando os pneus do site', 'Limpando o para-brisa', 'Conferindo a água e o óleo', 'Dando seta antes de entrar',
  'Lembrando de que lado fica o tanque', 'Procurando a tampa do tanque', 'Ajeitando o retrovisor', 'Passando um café pra viagem',
  'Esquentando o pão de queijo', 'Perguntando o caminho no posto', 'Achando uma rádio que pega na serra', 'Estacionando de ré, com calma',
  'É logo ali, depois da curva', 'Arrumando um trem aqui, já vai', 'Uai, já estamos chegando'
];
const COR = { linha: '140,143,226', asfalto: '#1A1B45', riscos: ['237,50,55', '255,255,255', '140,150,255', '255,110,100'] };
const FAIXAS = 11, LADO = 14, HOR = .6, SEG = 3.2;
const calmo = matchMedia('(prefers-reduced-motion: reduce)');
const entre = (a, b) => a + Math.random() * (b - a);
let fila = [];
const sorteia = () => { if (!fila.length) fila = [...FRASES].sort(() => Math.random() - .5); return fila.pop(); };

function monta(caixa) {
  caixa.innerHTML = '<canvas aria-hidden="true"></canvas><img class="gira" src="simbolo-claro.svg" alt="" width="200" height="200"><p aria-hidden="true"></p><span class="so-leitor" role="status"></span>';
  const tela = caixa.querySelector('canvas'), c = tela.getContext('2d'), frase = caixa.querySelector('p'), ler = caixa.querySelector('span');
  let larg = 0, alt = 0, anda = .4, antes = 0, quadro = 0, riscos = [], tempo = 0;
  function mede() {
    const r = Math.min(devicePixelRatio || 1, 1.5); larg = caixa.clientWidth; alt = caixa.clientHeight;
    tela.width = larg * r; tela.height = alt * r; c.setTransform(r, 0, 0, r, 0, 0); pinta();
  }
  function pinta() {
    const m = larg / 2, topo = alt * HOR, chao = alt - topo, v = Math.min(150, Math.max(62, larg * .11)); c.clearRect(0, 0, larg, alt);
    const g = c.createLinearGradient(0, topo, 0, alt); [[0, 0], [.08, .2], [.4, .6], [1, .35]].forEach(([p, a]) => g.addColorStop(p, `rgba(${COR.linha},${a})`));
    c.strokeStyle = g; c.lineWidth = 1; c.beginPath();
    for (let k = 0; k < FAIXAS; k++) { const y = topo + chao * ((k + anda) / FAIXAS) ** 2; c.moveTo(0, y); c.lineTo(larg, y); }
    for (let i = -LADO; i < LADO; i++) { c.moveTo(m, topo); c.lineTo(m + (i + .5) * v, alt); }
    c.stroke();
    const e = v * 1.5; c.fillStyle = COR.asfalto; c.beginPath(); c.moveTo(m, topo); c.lineTo(m - e, alt); c.lineTo(m + e, alt); c.fill();
    c.fillStyle = '#fff'; c.globalAlpha = .85;
    for (const s of [-1, 1]) { c.beginPath(); c.moveTo(m, topo); c.lineTo(m + s * e, alt); c.lineTo(m + s * e * .965, alt); c.fill(); }
    for (let k = -1; k < FAIXAS; k++) {
      const a = Math.max(0, (k + anda) / FAIXAS) ** 2, b = Math.max(0, (k + anda + .5) / FAIXAS) ** 2, h = v * .05;
      c.beginPath(); c.moveTo(m - h * a, topo + chao * a); c.lineTo(m + h * a, topo + chao * a); c.lineTo(m + h * b, topo + chao * b); c.lineTo(m - h * b, topo + chao * b); c.fill();
    }
    c.globalAlpha = 1; c.lineCap = 'round';
    for (const r of riscos) {
      const p = (r.t - r.espera) / r.dura; if (p <= 0 || p >= 1) continue;
      const f = .12 + p * 1.5, a = Math.max(.05, f - r.tam) ** 2, b = f ** 2, x = r.i * v, x1 = m + x * a, y1 = topo + chao * a, x2 = m + x * b, y2 = topo + chao * b;
      const q = c.createLinearGradient(x1, y1, x2, y2); q.addColorStop(0, `rgba(${r.cor},0)`); q.addColorStop(.8, `rgb(${r.cor})`); q.addColorStop(1, `rgba(${r.cor},0)`);
      c.strokeStyle = q; c.globalAlpha = .95 * Math.min(1, p * 5); c.lineWidth = 1.2 + 1.6 * a; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke();
    }
    c.globalAlpha = 1;
  }
  function diz() {
    const t = sorteia(); let n = 0; ler.textContent = t;
    frase.replaceChildren(...t.split(' ').flatMap((pal, k) => {
      const b = document.createElement('b');
      for (const l of pal) { const i = document.createElement('i'); i.textContent = l; i.style.animationDelay = n++ * 20 + 'ms'; b.append(i); }
      return k ? [' ', b] : [b];
    }));
    if (!calmo.matches) for (let i = -LADO; i < LADO; i++) if (Math.abs(i + .5) > 1 && Math.random() < .75) riscos.push({ i: i + .5, t: 0, espera: entre(0, .5), dura: entre(1.2, 2), tam: entre(.2, .5), cor: COR.riscos[Math.random() * COR.riscos.length | 0] });
  }
  function passo(agora) {
    const dt = Math.min(.05, (agora - antes) / 1000 || 0); antes = agora; tempo += dt;
    if (tempo > SEG) { tempo = 0; diz(); }
    if (!calmo.matches) { anda = (anda + dt * 1.1) % 1; riscos.forEach(r => r.t += dt); riscos = riscos.filter(r => r.t < r.espera + r.dura); pinta(); }
    quadro = requestAnimationFrame(passo);
  }
  const ob = new ResizeObserver(mede); ob.observe(caixa); mede(); diz(); quadro = requestAnimationFrame(passo);
  return () => { cancelAnimationFrame(quadro); ob.disconnect(); };
}

let caixa = null, para = null, relogio = 0;
function abrir() {
  if (caixa) return; caixa = document.createElement('div'); caixa.className = 'espera'; document.body.append(caixa); para = monta(caixa);
}
function fechar() {
  clearTimeout(relogio); if (!caixa) return;
  const c = caixa, p = para; caixa = null; c.classList.add('sai'); setTimeout(() => { p(); c.remove(); }, 260);
}
function ver() {
  const volta = document.activeElement; abrir(); const c = caixa;
  c.setAttribute('role', 'dialog'); c.setAttribute('aria-modal', 'true'); c.setAttribute('aria-label', 'Tela de carregamento');
  const b = document.createElement('button'); b.type = 'button'; b.className = 'bt'; b.textContent = 'Fechar'; c.append(b); b.focus();
  const fim = () => { removeEventListener('keydown', tecla, true); fechar(); volta?.focus?.(); };
  const tecla = e => { if (e.key === 'Escape') fim(); if (e.key === 'Tab') e.preventDefault(); };
  b.onclick = fim; addEventListener('keydown', tecla, true);
}
relogio = setTimeout(() => { abrir(); relogio = setTimeout(fechar, 12000); }, 250);
return { ver, fechar };
})();
