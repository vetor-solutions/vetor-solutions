// Paraquedas pixel art do bichinho do Claude, compartilhado pelos dois gatos (site da Vetor e workstation).
// Uso: const para = criaParaquedas(elDoGato); para.abre(); ...; para.pousa();
// O elemento do gato tem 32x20 "pixels"; o paraquedas usa o mesmo tamanho de pixel.
const LARG = 24;
const ALT = 16;
const LARANJA = '#D97757';
const CREME = '#F4EBDD';
const CONTORNO = '#A8472B';
const CORDA = '#B9C4CF';

// Calota: [primeira coluna, última coluna] por linha.
const CALOTA = [[8, 15], [5, 18], [3, 20], [2, 21], [1, 22], [1, 22], [1, 22]];

function desenho() {
  const r = [];
  const ret = (x, y, c) => r.push(`<rect x="${x}" y="${y}" width="1" height="1" fill="${c}"/>`);
  CALOTA.forEach(([a, b], y) => {
    for (let x = a; x <= b; x++) {
      const borda = x === a || x === b || y === 0;
      ret(x, y, borda ? CONTORNO : Math.floor((x - 1) / 4.4) % 2 === 0 ? LARANJA : CREME);
    }
  });
  // Barra de baixo com recortes entre as listras.
  for (const x of [1, 5, 10, 14, 18, 22]) ret(x, 6, CONTORNO);
  [2, 8, 15, 21].forEach((x0) => {
    for (let i = 0; i < 9; i++) ret(Math.round(x0 + (12 - x0) * (i / 8)), 7 + i, CORDA);
  });
  return `<svg viewBox="0 0 ${LARG} ${ALT}" shape-rendering="crispEdges" width="100%" height="100%">${r.join('')}</svg>`;
}

let estiloOk = false;
function injetaEstilo() {
  if (estiloOk) return;
  estiloOk = true;
  const s = document.createElement('style');
  s.textContent = `
.paraquedas{position:absolute;left:50%;pointer-events:none;transform-origin:50% 100%;display:none;z-index:2}
.paraquedas.on{display:block}
.paraquedas.abre{animation:para-abre .22s steps(4) both,para-balanca 1.3s ease-in-out .22s infinite}
.paraquedas.cai{animation:para-cai .5s steps(5) both}
@keyframes para-abre{from{transform:translateX(-50%) scale(.2,.15)}to{transform:translateX(-50%) scale(1,1)}}
@keyframes para-balanca{0%,100%{transform:translateX(-50%) rotate(-6deg)}50%{transform:translateX(-50%) rotate(6deg)}}
@keyframes para-cai{0%{transform:translateX(-50%) translateY(0) scale(1,1);opacity:1}
70%{transform:translateX(-50%) translateY(55%) scale(1.1,.45);opacity:1}100%{transform:translateX(-50%) translateY(90%) scale(1.15,.2);opacity:0}}
.para-poeira{position:absolute;bottom:0;background:#fff;opacity:0;pointer-events:none;box-shadow:0 0 0 1px rgba(0,0,0,.08);animation:para-poeira .5s steps(5) both}
@keyframes para-poeira{0%{opacity:.95;transform:translate(0,0)}100%{opacity:0;transform:translate(var(--dx),-6px)}}
@media (prefers-reduced-motion: reduce){.paraquedas{display:none!important}}`;
  document.head.appendChild(s);
}

export function criaParaquedas(el) {
  injetaEstilo();
  const px = () => el.offsetWidth / 32;
  const caixa = document.createElement('div');
  caixa.className = 'paraquedas';
  caixa.setAttribute('aria-hidden', 'true');
  caixa.innerHTML = desenho();
  el.appendChild(caixa);
  let aberto = false;
  let t = 0;

  const mede = () => {
    const p = px();
    caixa.style.width = `${LARG * p}px`;
    caixa.style.height = `${ALT * p}px`;
    // Cordas terminam na cabeça do gato: sobe o paraquedas e deixa 3 pixels de sobreposição.
    caixa.style.bottom = `calc(100% - ${2 * p}px)`;
  };
  const poeira = () => {
    const p = px();
    for (const lado of [-1, 1]) {
      for (let i = 0; i < 2; i++) {
        const d = document.createElement('i');
        d.className = 'para-poeira';
        d.style.width = d.style.height = `${(i ? 1 : 2) * p}px`;
        d.style.left = `${el.offsetWidth / 2 + lado * (6 + i * 3) * p}px`;
        d.style.setProperty('--dx', `${lado * (4 + i * 3) * p}px`);
        el.appendChild(d);
        setTimeout(() => d.remove(), 600);
      }
    }
  };
  return {
    get aberto() { return aberto; },
    abre() {
      if (aberto) return;
      aberto = true;
      clearTimeout(t);
      mede();
      caixa.className = 'paraquedas on';
      void caixa.offsetWidth;
      caixa.className = 'paraquedas on abre';
    },
    pousa() {
      if (!aberto) return;
      aberto = false;
      caixa.className = 'paraquedas on cai';
      poeira();
      t = setTimeout(() => { caixa.className = 'paraquedas'; }, 520);
    },
    some() {
      aberto = false;
      clearTimeout(t);
      caixa.className = 'paraquedas';
    },
  };
}
