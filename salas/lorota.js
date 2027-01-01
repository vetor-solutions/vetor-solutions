export const CARTAS = ['boto', 'garca', 'jacare', 'iara', 'tartaruga', 'piranha'];
const COM_ALVO = ['jacare', 'iara'];
export const BONUS = 2;
const COPIAS = 4;
const TABUAS = 3;
const NR = (n) => 10 + 4 * n;
const VEZ = 90e3, DUVIDA = 30e3, ESCOLHA = 25e3;

const sorte = (n) => crypto.getRandomValues(new Uint32Array(1))[0] % n;
function mistura(l) {
  const a = l.slice();
  for (let i = a.length - 1; i > 0; i--) { const k = sorte(i + 1); [a[i], a[k]] = [a[k], a[i]]; }
  return a;
}

const vivos = (g) => g.ordem.filter((i) => !g.j[i].fora);
function depois(g, id) {
  const n = g.ordem.length, k = g.ordem.indexOf(id);
  return Array.from({ length: n - 1 }, (_, i) => g.ordem[(k + 1 + i) % n]).filter((i) => !g.j[i].fora);
}
const ganha = (g, id, n) => { const x = Math.min(n, g.rio); g.rio -= x; g.j[id].px += x; return x; };
const perde = (g, id, n) => { const x = Math.min(n, g.j[id].px); g.j[id].px -= x; return x; };
const devolve = (g, id, n) => { const x = perde(g, id, n); g.rio += x; return x; };

function fura(g, id, n, r) {
  const x = g.j[id];
  const q = Math.min(n, x.tb);
  x.tb -= q;
  if (q) r.furos.push([id, q]);
  if (!x.tb && !x.fora) {
    x.fora = true;
    g.baralho = mistura(g.baralho.concat(x.cartas));
    x.cartas = [];
    r.afundou.push(id);
  }
}

function renova(g, id, k) {
  const x = g.j[id];
  const velha = x.cartas[k];
  x.cartas[k] = g.baralho.shift();
  g.baralho.splice(sorte(g.baralho.length + 1), 0, velha);
}

function comeca(g, c) {
  const ordem = mistura(c.ids.filter((i) => c.on.has(i)).slice(0, 8));
  const baralho = mistura(CARTAS.flatMap((x) => Array(COPIAS).fill(x)));
  g.ordem = ordem;
  g.j = {};
  for (const i of ordem) g.j[i] = { px: 2, tb: TABUAS, cartas: baralho.splice(0, 2), fora: false, ja: '', conta: 0, lorotas: 0, pegas: 0, duvidas: 0, certas: 0 };
  Object.assign(g, { baralho, rio: NR(ordem.length), cheio: NR(ordem.length), hist: null, ult: null, n: 0, turno: 0, venceu: null });
  daVez(g, ordem[0], c);
}

function daVez(g, id, c) {
  g.f = 'vez';
  g.vez = id;
  g.turno++;
  g.hist = null;
  g.votos = {};
  g.prazo = g.relogio ? c.agora + VEZ : 0;
}

function segue(g, c) {
  const v = vivos(g);
  if (v.length <= 1 || g.rio <= 0) return acaba(g);
  daVez(g, depois(g, g.vez)[0], c);
}

export const placar = (x) => (x.fora ? -1 : x.px + x.tb + BONUS * (x.lorotas - x.pegas));
function acaba(g) {
  const v = vivos(g);
  const m = Math.max(...v.map((i) => placar(g.j[i])));
  g.venceu = v.length <= 1 ? v : v.filter((i) => placar(g.j[i]) === m);
  g.motivo = v.length <= 1 ? 'sobrou' : 'secou';
  g.f = 'fim';
  g.prazo = 0;
}

function registra(g, r) { g.ult = { ...r, n: ++g.n }; }

function efeito(g, r, c) {
  const { q, carta, alvo } = g.hist;
  const eu = g.j[q];
  if (!eu.fora && g.hist.mais) r.mais = ganha(g, q, 2);
  if (carta === 'boto') {
    r.px = ganha(g, q, 3);
    const d = depois(g, q);
    r.viz = [...new Set([d[0], d[d.length - 1]])].filter((i) => i && ganha(g, i, 1));
  } else if (carta === 'garca') {
    const d = depois(g, q);
    const rico = d.reduce((a, b) => (g.j[b].px > g.j[a].px ? b : a), d[0]);
    const x = perde(g, rico, 3);
    const resto = d.filter((i) => i !== rico);
    const meu = Math.min(x, 2);
    eu.px += meu;
    r.px = meu;
    r.de = rico;
    if (x > 2) {
      if (resto.length) { const pobre = resto.reduce((a, b) => (g.j[b].px < g.j[a].px ? b : a), resto[0]); g.j[pobre].px++; r.para = pobre; } else g.rio++;
    }
  } else if (carta === 'piranha') {
    r.viz = depois(g, q).filter((i) => devolve(g, i, 1));
    r.px = ganha(g, q, 1);
  } else if (carta === 'tartaruga') {
    devolve(g, q, 2);
    eu.tb = Math.min(TABUAS, eu.tb + 1);
  } else if (carta === 'iara') {
    const a = g.j[alvo];
    if (!a.fora) {
      const k = sorte(2), m = g.hist.minha;
      [eu.cartas[m], a.cartas[k]] = [a.cartas[k], eu.cartas[m]];
    }
  } else if (carta === 'jacare' && !g.j[alvo].fora) {
    if (g.j[alvo].px >= 2) {
      g.f = 'escolha';
      g.prazo = g.relogio ? c.agora + ESCOLHA : 0;
      registra(g, r);
      return;
    }
    fura(g, alvo, 1, r);
  }
  registra(g, r);
  segue(g, c);
}

function apura(g, c) {
  const h = g.hist;
  const eu = g.j[h.q];
  const duvidou = depois(g, h.q).filter((i) => g.votos[i] === 'd');
  const k = eu.cartas.indexOf(h.carta);
  const r = { q: h.q, carta: h.carta, alvo: h.alvo, exagero: h.mais, duvidou, furos: [], afundou: [], mentiu: null };
  eu.conta++;
  if (k < 0) eu.lorotas++;
  for (const i of duvidou) { g.j[i].duvidas++; if (k < 0) g.j[i].certas++; }
  if (!duvidou.length) return efeito(g, r, c);
  r.mentiu = k < 0;
  if (k < 0) {
    eu.pegas++;
    fura(g, h.q, h.mais ? 2 : 1, r);
    for (const i of duvidou) ganha(g, i, 1);
    registra(g, r);
    return segue(g, c);
  }
  for (const i of duvidou) fura(g, i, 1, r);
  renova(g, h.q, k);
  if (vivos(g).length <= 1) { registra(g, r); return acaba(g); }
  return efeito(g, r, c);
}

function voto(g, id, v, c) {
  g.votos[id] = v;
  if (depois(g, g.hist.q).every((i) => g.votos[i])) apura(g, c);
}

function pesca(g, c) {
  registra(g, { q: g.vez, carta: 'vara', px: ganha(g, g.vez, 1), duvidou: [], furos: [], afundou: [], mentiu: null });
  segue(g, c);
}

function resolveJacare(g, paga, c) {
  const { q, alvo } = g.hist;
  const r = { q, carta: 'jacare', alvo, paga, duvidou: [], furos: [], afundou: [], mentiu: null };
  if (paga) g.j[q].px += perde(g, alvo, 2); else fura(g, alvo, 1, r);
  registra(g, r);
  segue(g, c);
}

export const lorota = {
  min: 3,
  max: 8,
  novo: () => ({ f: 'saguao', relogio: true, prazo: 0 }),

  acao(g, id, m, c) {
    if (m.a === 'relogio') {
      if (!c.dono || (g.f !== 'saguao' && g.f !== 'fim')) return false;
      g.relogio = !g.relogio;
      return true;
    }
    if (m.a === 'comeca') {
      if (!c.dono || (g.f !== 'saguao' && g.f !== 'fim')) return false;
      if (c.ids.filter((i) => c.on.has(i)).length < 3) return 'São precisas 3 pessoas ou mais.';
      comeca(g, c);
      return true;
    }
    if (m.a === 'saguao') {
      if (!c.dono || g.f === 'saguao') return false;
      const relogio = g.relogio;
      for (const k of Object.keys(g)) delete g[k];
      Object.assign(g, { f: 'saguao', relogio, prazo: 0 });
      return true;
    }
    if (m.a === 'anda') {
      if (!c.dono || !g.ordem || g.f === 'fim') return false;
      const preso = g.f === 'vez' ? [g.vez] : g.f === 'escolha' ? [g.hist.alvo] : depois(g, g.hist.q).filter((i) => !g.votos[i]);
      if (preso.some((i) => c.on.has(i))) return false;
      this.tempo(g, c);
      return true;
    }
    const eu = g.j && g.j[id];
    if (!eu || eu.fora) return false;
    if (g.f === 'vez' && g.vez === id) {
      if (m.a === 'pesca') { eu.ja = ''; pesca(g, c); return true; }
      if (m.a === 'troca') {
        if (m.k !== 0 && m.k !== 1) return false;
        eu.ja = '';
        renova(g, id, m.k);
        registra(g, { q: id, carta: 'troca', duvidou: [], furos: [], afundou: [], mentiu: null });
        segue(g, c);
        return true;
      }
      if (m.a === 'conta') {
        if (!CARTAS.includes(m.c)) return false;
        if (m.c === eu.ja) return 'História repetida ninguém engole. Conte outra.';
        const h = { q: id, carta: m.c, mais: !!m.mais, alvo: null, minha: m.k === 1 ? 1 : 0 };
        if (COM_ALVO.includes(m.c)) {
          if (!g.j[m.alvo] || m.alvo === id || g.j[m.alvo].fora) return 'Escolha uma canoa.';
          h.alvo = m.alvo;
        }
        if (m.c === 'tartaruga' && eu.tb >= TABUAS) return 'Sua canoa está inteira.';
        if (m.c === 'tartaruga' && eu.px < 2) return 'O conserto custa 2 peixes.';
        eu.ja = m.c;
        g.hist = h;
        g.votos = {};
        g.f = 'duvida';
        g.prazo = g.relogio ? c.agora + DUVIDA : 0;
        return true;
      }
      return false;
    }
    if (g.f === 'duvida' && g.hist.q !== id && !g.votos[id] && (m.a === 'creio' || m.a === 'duvido')) {
      voto(g, id, m.a === 'duvido' ? 'd' : 'c', c);
      return true;
    }
    if (g.f === 'escolha' && g.hist.alvo === id && (m.a === 'paga' || m.a === 'fura')) {
      resolveJacare(g, m.a === 'paga', c);
      return true;
    }
    return false;
  },

  tempo(g, c) {
    if (g.f === 'vez') pesca(g, c);
    else if (g.f === 'duvida') {
      for (const i of depois(g, g.hist.q)) if (!g.votos[i]) g.votos[i] = 'c';
      apura(g, c);
    } else if (g.f === 'escolha') resolveJacare(g, true, c);
    else g.prazo = 0;
  },

  saiu(g, id, c) {
    if (!g.j || !g.j[id] || g.j[id].fora || g.f === 'fim' || g.f === 'saguao') return;
    const r = { q: id, carta: 'foi', duvidou: [], furos: [], afundou: [], mentiu: null };
    const x = g.j[id];
    g.rio += x.px;
    x.px = 0;
    fura(g, id, TABUAS, r);
    r.furos = [];
    registra(g, r);
    if (vivos(g).length <= 1) return acaba(g);
    if (g.f === 'vez' && g.vez === id) return segue(g, c);
    if (g.f === 'duvida') {
      if (g.hist.q === id || g.hist.alvo === id) return segue(g, c);
      if (depois(g, g.hist.q).every((i) => g.votos[i])) return apura(g, c);
    }
    if (g.f === 'escolha' && (g.hist.alvo === id || g.hist.q === id)) return segue(g, c);
  },

  visao(g, id) {
    if (g.f === 'saguao') return { f: 'saguao', relogio: g.relogio };
    const fim = g.f === 'fim';
    const v = { f: g.f, relogio: g.relogio, ordem: g.ordem, vez: g.vez, rio: g.rio, cheio: g.cheio, turno: g.turno, prazo: g.prazo, ult: g.ult, j: {} };
    for (const i of g.ordem) {
      const x = g.j[i];
      v.j[i] = { px: x.px, tb: x.tb, fora: x.fora };
      if (fim) Object.assign(v.j[i], { cartas: x.cartas, conta: x.conta, lorotas: x.lorotas, pegas: x.pegas, duvidas: x.duvidas, certas: x.certas });
    }
    const eu = g.j[id];
    if (eu) Object.assign(v, { cartas: eu.cartas, ja: eu.ja });
    if (g.hist && !fim) {
      const { q, carta, alvo, mais } = g.hist;
      v.hist = { q, carta, alvo, mais };
    }
    if (g.f === 'duvida') { v.votou = Object.keys(g.votos); v.meu = g.votos[id] || ''; }
    if (fim) { v.venceu = g.venceu; v.motivo = g.motivo; }
    return v;
  },
};
