// rastreador.js: camada de nota por cima do PitchTracker (v5).
import { PitchTracker, matchStringTargetInto, cents } from './pitch.js';
import { freqToChromaticNote } from './instruments.js';

const TAM = 8192;
const F_TETO = 5200;
const K_MAX = 12;

function tabelas(n) {
  const cos = new Float64Array(n / 2);
  const sin = new Float64Array(n / 2);
  for (let i = 0; i < n / 2; i++) {
    cos[i] = Math.cos((2 * Math.PI * i) / n);
    sin[i] = Math.sin((2 * Math.PI * i) / n);
  }
  const rev = new Uint32Array(n);
  let bits = 0;
  while (1 << bits < n) bits++;
  for (let i = 0; i < n; i++) {
    let r = 0;
    for (let b = 0; b < bits; b++) if (i & (1 << b)) r |= 1 << (bits - 1 - b);
    rev[i] = r;
  }
  const jan = new Float64Array(n);
  for (let i = 0; i < n; i++) jan[i] = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / n);
  return { cos, sin, rev, jan };
}

class Espectro {
  constructor() {
    this.n = 0;
    this.df = 1;
    this.lim = 0;
    this.piso = 1e-9;
    this.pisoDb = -180;
  }

  _prep(n) {
    this.n = n;
    this.t = tabelas(n);
    this.re = new Float64Array(n);
    this.im = new Float64Array(n);
    this.mag = new Float64Array(n / 2);
    this.fundo = new Float64Array(n / 2);
    this.fundoN = 0;
    this.tmp = new Float64Array(n / 2);
  }

  roda(buf, sr) {
    let n = TAM;
    while (n > buf.length) n >>= 1;
    if (n !== this.n || sr !== this.sr) {
      this._prep(n);
      this.sr = sr;
    }
    const { cos, sin, rev, jan } = this.t;
    const re = this.re;
    const im = this.im;
    const ini = buf.length - n;
    let m = 0;
    for (let i = 0; i < n; i++) m += buf[ini + i];
    m /= n;
    for (let i = 0; i < n; i++) {
      re[rev[i]] = (buf[ini + i] - m) * jan[i];
      im[i] = 0;
    }
    for (let len = 2; len <= n; len <<= 1) {
      const meio = len >> 1;
      const passo = n / len;
      for (let i = 0; i < n; i += len) {
        for (let j = 0, k = 0; j < meio; j++, k += passo) {
          const a = i + j;
          const b = a + meio;
          const tr = re[b] * cos[k] + im[b] * sin[k];
          const ti = im[b] * cos[k] - re[b] * sin[k];
          re[b] = re[a] - tr;
          im[b] = im[a] - ti;
          re[a] += tr;
          im[a] += ti;
        }
      }
    }
    this.df = sr / n;
    const lim = Math.min(n / 2 - 2, Math.ceil(F_TETO / this.df));
    this.lim = lim;
    const mag = this.mag;
    for (let i = 0; i <= lim + 1; i++) mag[i] = Math.hypot(re[i], im[i]);
    const a = Math.max(2, Math.floor(60 / this.df));
    const tmp = this.tmp.subarray(0, lim - a);
    for (let i = 0; i < tmp.length; i++) tmp[i] = mag[a + i];
    tmp.sort();
    this.piso = Math.max(1e-12, tmp[tmp.length >> 1]);
    this.pisoDb = 20 * Math.log10(this.piso);
  }

  aprendeFundo() {
    const mag = this.mag;
    const fundo = this.fundo;
    const lim = this.lim + 1;
    if (this.fundoN === 0) {
      for (let i = 0; i <= lim; i++) fundo[i] = mag[i];
    } else {
      const a = this.fundoN < 20 ? 0.2 : 0.04;
      for (let i = 0; i <= lim; i++) fundo[i] += a * (mag[i] - fundo[i]);
    }
    this.fundoN++;
  }

  // pico perto de fc (Hz); devolve frequência interpolada ou 0
  pico(fc, folga, limiar) {
    const df = this.df;
    const c = fc / df;
    const meia = Math.max(1.5, c * folga);
    let a = Math.max(2, Math.round(c - meia));
    let b = Math.min(this.lim, Math.round(c + meia));
    if (b <= a) return 0;
    const mag = this.mag;
    let im = a;
    for (let i = a + 1; i <= b; i++) if (mag[i] > mag[im]) im = i;
    const v = mag[im];
    if (v < this.piso * limiar) return 0;
    if (mag[im - 1] > v || mag[im + 1] > v) return 0;
    let viz = 0;
    let nv = 0;
    for (let j = 4; j <= 11; j++) {
      if (im - j >= 1) { viz += mag[im - j]; nv++; }
      if (im + j <= this.lim) { viz += mag[im + j]; nv++; }
    }
    if (nv && v < (viz / nv) * 4.5) return 0;
    if (this.fundoN > 0) {
      const fd = Math.max(this.fundo[im - 1], this.fundo[im], this.fundo[im + 1]);
      if (v < fd * 5) return 0;
    }
    const esq = mag[im - 1];
    const dir = mag[im + 1];
    let d;
    if (dir >= esq) {
      const al = dir / v;
      d = (2 * al - 1) / (al + 1);
    } else {
      const al = esq / v;
      d = -(2 * al - 1) / (al + 1);
    }
    this.ultimoNivel = v;
    return (im + d) * df;
  }
}

const LIMIAR = Math.pow(10, 15 / 20);

// ajuste de f0 e B pelos parciais achados; out = {f, B, n, baixos}
function ajusta(sp, f0, B0, out) {
  const kmax = Math.min(K_MAX, Math.floor(F_TETO / f0));
  let n = 0;
  let baixos = 0;
  let s0 = 0, s1 = 0, s2 = 0, t0 = 0, t1 = 0;
  let somaW = 0, somaFk = 0;
  let somaWb = 0, somaFb = 0;
  let topo = 0;
  let impares = 0;
  let razao = 1;
  for (let k = 1; k <= kmax; k++) {
    const alvo = k * f0 * Math.sqrt(1 + B0 * k * k) * razao;
    const f = sp.pico(alvo, 0.022, LIMIAR);
    if (!f) continue;
    const w = sp.ultimoNivel;
    if (w > topo) topo = w;
    n++;
    if (k <= 6) baixos++;
    if (k & 1) impares++;
    const y = (f / k) * (f / k);
    const x = k * k;
    s0 += w; s1 += w * x; s2 += w * x * x; t0 += w * y; t1 += w * x * y;
    somaW += w; somaFk += (w * f) / k;
    if (k <= 3) { somaWb += w; somaFb += (w * f) / k; }
    if (k >= 2) razao = f / (k * f0 * Math.sqrt(1 + B0 * k * k));
  }
  out.n = n;
  out.baixos = baixos;
  out.impares = impares;
  out.topo = topo;
  out.B = B0;
  if (!n) { out.f = 0; return out; }
  let f = somaWb > 0 ? somaFb / somaWb : somaFk / somaW;
  if (n >= 4) {
    const det = s0 * s2 - s1 * s1;
    if (det > 0) {
      const a = (t0 * s2 - t1 * s1) / det;
      const b = (s0 * t1 - s1 * t0) / det;
      if (a > 0) {
        const B = b / a;
        if (B > -5e-5 && B < 1.5e-3) {
          f = Math.sqrt(a);
          out.B = B;
        }
      }
    }
  }
  out.f = f;
  return out;
}

function nivelRapido(buf, quantos) {
  const n = buf.length;
  const a = Math.max(0, n - quantos);
  let m = 0;
  for (let i = a; i < n; i++) m += buf[i];
  m /= n - a;
  let s = 0;
  for (let i = a; i < n; i++) {
    const v = buf[i] - m;
    s += v * v;
  }
  const rms = Math.sqrt(s / (n - a));
  return rms > 1e-7 ? 20 * Math.log10(rms) : -140;
}

function mediana(v, n) {
  const t = [];
  for (let i = 0; i < n; i++) t.push(v[i]);
  t.sort((a, b) => a - b);
  return n & 1 ? t[n >> 1] : 0.5 * (t[(n >> 1) - 1] + t[n >> 1]);
}

function multiplo(f, base) {
  const q = f / base;
  const m = Math.round(q);
  return m >= 2 && m <= 6 && Math.abs(cents(q, m)) < 50;
}

const SUAV = 5;

export class Rastreador extends PitchTracker {
  constructor(options = {}) {
    super(options);
    this._sp = new Espectro();
    this._aj = { f: 0, B: 0, n: 0, baixos: 0, impares: 0, topo: 0 };
    this._aj2 = { f: 0, B: 0, n: 0, baixos: 0, impares: 0, topo: 0 };
    this._alvo = { index: 0, targetFreq: 0, isOctave: false, noteName: '', noteOct: 0, midi: 0, distCents: 0 };
    this._notaSaida = { name: '', letter: '', accidental: '', octave: 0, midi: 0, freq: 0, cents: 0, hzDiff: 0 };
    this._limpa();
  }

  _limpa() {
    this._nota = null;
    this._cand = [];
    this._niveis = [];
    this._ataqueMs = -1e9;
    this._bomMs = -1e9;
    this._ultima = null;
    this._parado = 0;
  }

  reset() {
    super.reset();
    if (this._sp) this._limpa();
  }

  setStrings(...a) {
    const r = super.setStrings(...a);
    if (this._sp) this._limpa();
    return r;
  }

  setMode(m) {
    const r = super.setMode(m);
    if (this._sp) this._limpa();
    return r;
  }

  setLockedString(...a) {
    const r = super.setLockedString(...a);
    if (this._sp) this._limpa();
    return r;
  }

  process(buf, sr, nowMs = 0) {
    const r = super.process(buf, sr, nowMs);
    if (!buf || buf.length < 4096 || r.status === 'no_signal') return r;
    const st = this.strings;
    for (let i = 0; i < st.length; i++) if (Number.isFinite(st[i].octaveF)) return r;
    return this._filtra(r, buf, sr, nowMs);
  }

  _grosso(f, base) {
    const sp = this._sp;
    const a = ajusta(sp, f, 0, this._aj2);
    const topo = a.topo;
    // múltiplo da nota anterior: se os parciais próprios dela ainda aparecem, é a mesma corda
    if (base) {
      const q = f / base.f;
      const m = Math.round(q);
      if (m >= 2 && m <= 6 && Math.abs(cents(q, m)) < 50) {
        const g = f / m;
        let vistos = 0;
        for (let k = 1; k <= 2 * m + 1; k++) {
          if (k % m === 0) continue;
          const p = sp.pico(k * g, 0.02, LIMIAR * 1.4);
          if (p && sp.ultimoNivel > topo * 0.04) vistos++;
        }
        if (vistos >= 2) return g;
      }
    }
    const g = f / 2;
    if (g < this.minF * 0.94) return f;
    let vistos = 0;
    for (let k = 1; k <= 7; k += 2) {
      const p = sp.pico(k * g, 0.02, LIMIAR * 1.4);
      if (p && sp.ultimoNivel > topo * 0.04) vistos++;
    }
    return vistos >= 2 ? g : f;
  }

  _filtra(r, buf, sr, nowMs) {
    const sp = this._sp;
    sp.roda(buf, sr);
    const nivel = nivelRapido(buf, Math.round(sr * 0.033));
    const niveis = this._niveis;
    niveis.push(nivel);
    if (niveis.length > 4) niveis.shift();
    const ruidoDb = Number.isFinite(r.noiseDb) ? r.noiseDb : -70;
    const nn = niveis.length;
    const d1 = nn > 1 ? nivel - niveis[nn - 2] : 0;
    const d2 = nn > 2 ? nivel - Math.min(niveis[nn - 3], niveis[nn - 2]) : d1;
    const ataque = (d1 >= 8.5 || d2 >= 13.5) && d2 >= 13 && nivel > ruidoDb + 10;
    if (ataque) {
      this._ataqueMs = nowMs;
      this._cand.length = 0;
    }
    const recente = nowMs - this._ataqueMs < 450;

    const temGrosso = r.status === 'detected' && r.rawFreq > 0;
    let nota = this._nota;

    // acompanha a nota em curso pelos próprios parciais
    let bom = false;
    if (nota) {
      const a = ajusta(sp, nota.f, nota.B, this._aj);
      const ant = nota.hist[nota.hist.length - 1];
      const passo = a.n ? Math.abs(cents(a.f, ant)) : 999;
      if (a.n >= 2 && passo < (a.n >= 3 ? 22 : 10) && nivel > ruidoDb + 4) {
        bom = true;
        nota.B = 0.8 * nota.B + 0.2 * a.B;
        nota.hist.push(a.f);
        if (nota.hist.length > SUAV) nota.hist.shift();
        nota.f = mediana(nota.hist, nota.hist.length);
        nota.falhas = 0;
        this._bomMs = nowMs;
      } else {
        nota.falhas++;
        if (nota.falhas >= 2 && temGrosso && Math.abs(cents(r.rawFreq, nota.f)) < 110) {
          const b = ajusta(sp, r.rawFreq, nota.B, this._aj);
          if (b.n >= 3 && b.baixos >= 2) {
            bom = true;
            nota.hist = [b.f];
            nota.f = b.f;
            nota.falhas = 0;
            this._bomMs = nowMs;
          }
        }
        if (nota && nota.falhas > 6) {
          this._nota = null;
          nota = null;
        }
      }
    }

    // candidato a nota nova
    if (temGrosso) {
      const base = nota || (nowMs - this._bomMs < 12000 ? this._ultima : null);
      const fc = this._grosso(r.rawFreq, base);
      const a = ajusta(sp, fc, 0, this._aj2);
      const minimo = fc > 250 ? 2 : 3;
      const difere = !nota || Math.abs(cents(a.f || fc, nota.f)) > 60;
      const resto = !recente && base && multiplo(a.f || fc, base.f);
      if (a.n >= minimo && a.baixos >= 2 && (difere || recente) && !resto) {
        this._cand.push(a.f);
        if (this._cand.length > 16) this._cand.shift();
      } else if (difere) {
        this._cand.length = 0;
      }
    } else if (r.status !== 'attack') {
      this._cand.length = 0;
    }

    const precisa = recente ? 2 : 15;
    const largura = recente ? 10 : 6;
    const c = this._cand;
    if (c.length >= precisa) {
      let lo = Infinity;
      let hi = 0;
      for (let i = c.length - precisa; i < c.length; i++) {
        if (c[i] < lo) lo = c[i];
        if (c[i] > hi) hi = c[i];
      }
      if (cents(hi, lo) < largura) {
        const f = mediana(c.slice(c.length - precisa), precisa);
        if (nota && Math.abs(cents(f, nota.f)) <= 60) {
          nota.hist = c.slice(c.length - precisa);
          nota.f = f;
          nota.falhas = 0;
        } else {
          nota = this._novaNota(f, c.slice(c.length - precisa));
          this._nota = nota;
        }
        bom = true;
        this._bomMs = nowMs;
        this._ataqueMs = -1e9;
        c.length = 0;
      }
    }

    if (nota || this._cand.length) this._parado = 0;
    if (nota && bom) {
      this._escreve(r, nota, 'detected', 0);
      this._ultima = nota;
      return r;
    }
    const desde = nowMs - this._bomMs;
    const segura = nota || this._ultima;
    if (segura && desde >= 0 && desde <= this.holdMs) {
      this._parado = 0;
      this._escreve(r, segura, r.status === 'attack' ? 'attack' : 'holding', Math.min(1, desde / Math.max(1, this.holdMs)));
      return r;
    }
    if (desde > 12000) this._ultima = null;
    this._parado = (this._parado || 0) + 1;
    if (!nota && !temGrosso && this._parado > 9 && r.status !== 'attack' && nivel < ruidoDb + 8) sp.aprendeFundo();
    return this._ocioso(r);
  }

  _novaNota(f, hist) {
    const nota = { f, B: 0, hist, falhas: 0, idx: null, oit: false, midi: null };
    if (this.mode === 'chromatic') {
      nota.midi = freqToChromaticNote(f, this.a4, { preferFlats: this.preferFlats }).midi;
    } else if (this.lockedString === null) {
      const m = matchStringTargetInto(f, this.strings, null, 'auto', this._alvo);
      nota.idx = m.index;
      nota.oit = m.isOctave;
    }
    return nota;
  }

  _escreve(r, nota, status, prog) {
    const f = nota.f;
    const nd = this._notaSaida;
    let alvo;
    let idx = null;
    let corda = null;
    let oit = false;
    if (this.mode === 'chromatic') {
      let cn = freqToChromaticNote(f, this.a4, { preferFlats: this.preferFlats });
      if (nota.midi !== null && cn.midi !== nota.midi) {
        const fr = this.a4 * Math.pow(2, (nota.midi - 69) / 12);
        if (Math.abs(cents(f, fr)) <= 65) cn = freqToChromaticNote(fr, this.a4, { preferFlats: this.preferFlats });
        else nota.midi = cn.midi;
      }
      alvo = cn.freq;
      nd.name = cn.name; nd.letter = cn.letter; nd.accidental = cn.accidental;
      nd.octave = cn.octave; nd.midi = cn.midi;
    } else {
      if (this.lockedString !== null) {
        const m = matchStringTargetInto(f, this.strings, this.lockedString, this.lockedOctavePref, this._alvo);
        idx = m.index;
        oit = m.isOctave;
      } else {
        idx = nota.idx;
        oit = nota.oit;
      }
      corda = this.strings[idx];
      const usaOit = Boolean(oit && Number.isFinite(corda.octaveF));
      alvo = usaOit ? corda.octaveF : corda.f;
      const nm = corda.name;
      nd.name = nm; nd.letter = nm.charAt(0); nd.accidental = nm.length > 1 ? nm.slice(1) : '';
      nd.octave = usaOit ? (corda.octaveOct ?? corda.oct + 1) : corda.oct;
      nd.midi = usaOit ? (corda.octaveMidi ?? corda.midi + 12) : corda.midi;
      oit = usaOit;
    }
    const dc = cents(f, alvo);
    nd.freq = alvo; nd.cents = dc; nd.hzDiff = f - alvo;
    r.status = status;
    r.mode = this.mode;
    r.freq = f;
    r.targetFreq = alvo;
    r.hzDiff = f - alvo;
    r.isOctaveTarget = oit;
    r.stringIndex = idx;
    r.string = corda;
    r.note = nd;
    r.cents = dc;
    r.holding = status !== 'detected';
    r.holdProgress = prog;
    r.stableCount = nota.hist.length;
    if (status === 'detected') { r.silentMs = 0; r.lowSignalMs = 0; }
  }

  _ocioso(r) {
    const travada = this.mode === 'strings' && this.lockedString !== null ? this.strings[this.lockedString] ?? null : null;
    if (r.status === 'detected' || r.status === 'holding') r.status = 'idle';
    r.freq = null;
    r.targetFreq = travada ? travada.f : null;
    r.hzDiff = null;
    r.isRamp = false;
    r.isOctaveTarget = false;
    r.stringIndex = this.mode === 'strings' ? this.lockedString : null;
    r.string = travada;
    r.note = null;
    r.cents = null;
    r.holding = false;
    r.holdProgress = 0;
    r.stableCount = 0;
    return r;
  }
}
