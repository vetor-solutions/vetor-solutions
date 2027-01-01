import { TEMAS } from './varal-temas.js';

export const CLIMAS = ['sol', 'neblina', 'garoa', 'ventania', 'temporal'];
const DIAS = 5;
const TEMPORAL = 120e3;
const PECAS = { 2: [2, 2, 3, 3, 3], 3: [1, 2, 2, 2, 3], 4: [1, 1, 2, 2, 2], 5: [1, 1, 1, 2, 2] };

const sorte = (n) => crypto.getRandomValues(new Uint32Array(1))[0] % n;
export function mistura(l) {
  const a = l.slice();
  for (let i = a.length - 1; i > 0; i--) { const k = sorte(i + 1); [a[i], a[k]] = [a[k], a[i]]; }
  return a;
}
const texto = (t, n) => String(t || '').replace(/[<>"&\u0000-\u001f]/g, '').replace(/\s+/g, ' ').trim().slice(0, n);
const PREGADORES = [0, 0, 6, 8, 9, 10, 8, 10, 12, 14, 16];
export const pregadores = (n) => PREGADORES[n] || 8;

export function firmes(linha, num) {
  const a = linha.indexOf('v');
  const sobe = (l) => {
    const c = l.map(() => 1), de = l.map(() => -1);
    let f = -1;
    for (let i = 0; i < l.length; i++) {
      for (let k = 0; k < i; k++) if (num(l[k]) < num(l[i]) && c[k] + 1 > c[i]) { c[i] = c[k] + 1; de[i] = k; }
      if (f < 0 || c[i] > c[f]) f = i;
    }
    const r = [];
    for (; f >= 0; f = de[f]) r.unshift(l[f]);
    return r;
  };
  const v = num('v');
  return [...sobe(linha.slice(0, a).filter((p) => num(p) < v)), 'v', ...sobe(linha.slice(a + 1).filter((p) => num(p) > v))];
}

function comeca(g, c) {
  const n = c.ids.length;
  Object.assign(g, { f: 'tema', dia: 0, climas: ['sol', ...mistura(CLIMAS.slice(1))], peg: pregadores(n), max: pregadores(n), secas: 0, total: 0, hist: [] });
  novoDia(g, c);
}

function novoDia(g, c) {
  g.dia++;
  g.f = 'tema';
  g.part = c.ids.slice();
  const acesos = g.part.filter((i) => c.on.has(i));
  const fila = acesos.length ? acesos : g.part;
  g.quem = fila[(g.dia - 1) % fila.length];
  const livres = TEMAS.map((_, i) => i).filter((i) => !g.usados.includes(i));
  if (livres.length < 3) { g.usados = []; return novoDiaTemas(g, TEMAS.map((_, i) => i)); }
  novoDiaTemas(g, livres);
}

function novoDiaTemas(g, l) {
  g.ops = mistura(l).slice(0, 3);
  Object.assign(g, { pecas: {}, linha: [], pronto: [], res: null, prazo: 0, tema: null });
}

function distribui(g) {
  const q = (PECAS[g.part.length] || [1, 1, 1, 1, 1])[g.dia - 1];
  const viz = 20 + sorte(61);
  const nums = mistura(Array.from({ length: 100 }, (_, i) => i + 1).filter((x) => x !== viz));
  g.pecas = { v: { d: '', n: viz, p: '', r: 9 } };
  const roupas = mistura(Array.from({ length: 9 }, (_, i) => i));
  let k = 0;
  for (const d of g.part) for (let i = 0; i < q; i++) { g.pecas['p' + k] = { d, n: nums[k], p: '', r: roupas[k % 9] }; k++; }
  g.linha = ['v'];
  g.pronto = [];
  g.f = 'varal';
}

const minhas = (g, id) => Object.keys(g.pecas).filter((p) => g.pecas[p].d === id);
const soltas = (g) => Object.keys(g.pecas).filter((p) => !g.linha.includes(p));
const semPista = (g) => Object.values(g.pecas).some((p) => p.d && !p.p);

function venta(g) {
  const num = (p) => g.pecas[p].n;
  const fica = firmes(g.linha, num);
  const caiu = g.linha.filter((p) => !fica.includes(p)).concat(soltas(g));
  const antes = g.peg;
  g.peg = Math.max(0, g.peg - caiu.length);
  const ok = Object.keys(g.pecas).length - 1 - caiu.length;
  if (!caiu.length) g.peg = Math.min(g.max, g.peg + 1);
  g.secas += ok;
  g.total += ok + caiu.length;
  g.res = { caiu, antes, peg: g.peg, ok };
  g.hist.push({ dia: g.dia, caiu: caiu.length, tema: g.tema[0] });
  g.prazo = 0;
  g.f = 'vento';
}

function confere(g, c) {
  if (g.f !== 'varal') return;
  if (!g.part.length) { g.f = 'saguao'; g.prazo = 0; return; }
  if (g.climas[g.dia - 1] === 'temporal' && !g.prazo && !semPista(g)) g.prazo = c.agora + TEMPORAL;
  if (!soltas(g).length && g.part.every((i) => g.pronto.includes(i))) venta(g);
}

function larga(g, id, c) {
  if (!g.part || !g.part.includes(id)) return;
  g.part = g.part.filter((i) => i !== id);
  g.pronto = g.pronto.filter((i) => i !== id);
  if (g.f === 'varal') {
    for (const p of minhas(g, id)) { delete g.pecas[p]; g.linha = g.linha.filter((x) => x !== p); }
    confere(g, c);
  } else if (g.f === 'tema' && g.quem === id) g.quem = g.part.find((i) => c.on.has(i)) || g.part[0];
}

export const varal = {
  min: 2,
  max: 10,
  novo: () => ({ f: 'saguao', usados: [], prazo: 0 }),

  acao(g, id, m, c) {
    const clima = g.climas && g.climas[g.dia - 1];
    if (m.a === 'comeca') {
      if (!c.dono || (g.f !== 'saguao' && g.f !== 'fim')) return false;
      if (c.ids.length < 2) return 'Falta mais uma pessoa.';
      comeca(g, c);
      return true;
    }
    if (m.a === 'saguao') {
      if (!c.dono || g.f === 'saguao') return false;
      const usados = g.usados;
      for (const k of Object.keys(g)) delete g[k];
      Object.assign(g, { f: 'saguao', usados, prazo: 0 });
      return true;
    }
    if (m.a === 'pula') {
      if (!c.dono || c.on.has(m.id) || !(g.part || []).includes(m.id) || g.f !== 'varal' || g.part.length < 2) return false;
      larga(g, m.id, c);
      return true;
    }
    if (m.a === 'segue') {
      if (g.f !== 'vento') return false;
      if (!g.peg || g.dia >= DIAS) g.f = 'fim'; else novoDia(g, c);
      return true;
    }
    if (m.a === 'tema') {
      if (g.f !== 'tema' || (id !== g.quem && !(c.dono && !c.on.has(g.quem)))) return false;
      if (Array.isArray(m.t)) {
        const t = [texto(m.t[0], 60), texto(m.t[1], 24), texto(m.t[2], 24)];
        if (t.some((x) => !x)) return 'Preencha o tema e as duas pontas.';
        g.tema = t;
      } else {
        if (!g.ops.includes(m.i)) return false;
        g.tema = TEMAS[m.i];
        g.usados.push(m.i);
      }
      distribui(g);
      return true;
    }
    if (g.f !== 'varal' || !g.part.includes(id)) return false;
    const p = g.pecas[m.p];
    if (m.a === 'pista') {
      if (!p || p.d !== id) return false;
      const t = texto(m.x, 32);
      if (!t) return 'Escreva a pista.';
      if (/\d/.test(t)) return 'Sem números na pista.';
      if (clima === 'garoa' && /\s/.test(t)) return 'Dia de garoa: uma palavra só.';
      if (g.linha.includes(m.p) && clima === 'ventania') return 'Ventania: peça pendurada não muda mais.';
      p.p = t;
      g.pronto = g.pronto.filter((i) => i !== id);
      confere(g, c);
      return true;
    }
    if (m.a === 'pendura') {
      if (!p || p.d !== id) return false;
      if (!p.p) return 'Escreva a pista antes de pendurar.';
      if (clima === 'neblina' && semPista(g)) return 'Neblina: espere todas as pistas.';
      const ja = g.linha.includes(m.p);
      if (ja && clima === 'ventania') return 'Ventania: peça pendurada não muda mais.';
      const l = g.linha.filter((x) => x !== m.p);
      const i = l.indexOf(m.b);
      l.splice(i < 0 ? l.length : i, 0, m.p);
      g.linha = l;
      g.pronto = g.pronto.filter((x) => x !== id);
      return true;
    }
    if (m.a === 'pronto') {
      if (minhas(g, id).some((x) => !g.linha.includes(x))) return 'Pendure as suas peças antes.';
      g.pronto = g.pronto.includes(id) ? g.pronto.filter((x) => x !== id) : g.pronto.concat(id);
      confere(g, c);
      return true;
    }
    return false;
  },

  tempo(g) { if (g.f === 'varal') venta(g); else g.prazo = 0; },

  saiu(g, id, c) { larga(g, id, c); },

  visao(g, id) {
    if (g.f === 'saguao') return { f: 'saguao' };
    const v = { f: g.f, dia: g.dia, climas: g.climas, peg: g.peg, max: g.max, secas: g.secas, total: g.total, part: g.part, quem: g.quem, tema: g.tema, prazo: g.prazo };
    if (g.f === 'tema') v.ops = g.ops.map((i) => ({ i, t: TEMAS[i] }));
    if (g.f === 'varal' || g.f === 'vento') {
      const abre = g.f === 'vento';
      const cego = !abre && g.climas[g.dia - 1] === 'neblina' && semPista(g);
      v.linha = g.linha;
      v.pronto = g.pronto;
      v.cego = cego;
      v.pecas = Object.fromEntries(Object.entries(g.pecas).map(([k, p]) => {
        const meu = p.d === id;
        return [k, { d: p.d, r: p.r, ok: !!p.p, p: meu || !cego ? p.p : '', n: abre || meu || k === 'v' ? p.n : 0 }];
      }));
    }
    if (g.f === 'vento') v.res = g.res;
    if (g.f === 'fim') v.hist = g.hist;
    return v;
  },
};
