(() => {
'use strict';

const VERSAO = '1.5.1';
const API = 'https://script.google.com/macros/s/AKfycbyF9CI0kRz0zhuMsKqzEiSXXub0AgFjQoMR6aAuHzJ_j_0-KmBqiqxdR-s2adxb_igU/exec';
const FORA = 'https://api.open-meteo.com/v1/forecast?latitude=-21.69&longitude=-45.25&current=temperature_2m,relative_humidity_2m&hourly=temperature_2m&past_days=7&forecast_days=1&timeformat=unixtime&timezone=America%2FSao_Paulo';
const CONF = { t: [21, 26], u: [40, 70] };
// termômetro caído na cama
const CAIDO = [['2026-12-22T06:25', '2026-12-22T08:05']].map(p => p.map(x => Date.parse(x + ':00-03:00') / 1000));
const FUSO = 10800;
const DIAS = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
const MESES_L = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
const PLANILHA = 'https://docs.google.com/spreadsheets/d/1j5g26K22EvX4m5lcc3jyuvlAC16M8MXzvmcdvXz9vX8/edit#gid=555001&range=B2';
const NOMES = { off: 'PS5 desligado', com: 'Ligado, com ventoinha', sem: 'Ligado, sem ventoinha', fora: 'Termômetro fora do nicho' };
const FAIXA = { off: 'rgba(255,255,255,.07)', com: 'rgba(127,220,255,.24)', sem: 'rgba(255,159,90,.28)' };
const SOLIDA = { off: '#b9bcc8', com: '#7fdcff', sem: '#ff9f5a', fora: 'rgba(255,255,255,.45)' };
const FONTE = '-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif';

const $ = (s, p = document) => p.querySelector(s);
const $$ = (s, p = document) => [...p.querySelectorAll(s)];
const loc = t => new Date((t - FUSO) * 1000);
const n1 = v => v.toFixed(1).replace('.', ',');
const n0 = v => String(Math.round(v));
const d2 = v => String(v).padStart(2, '0');
const hora = t => loc(t).getUTCHours();
const hm = t => { const d = loc(t); return d.getUTCHours() + 'h' + d2(d.getUTCMinutes()); };
const dm = t => { const d = loc(t); return d2(d.getUTCDate()) + '/' + d2(d.getUTCMonth() + 1); };
const sem = t => DIAS[loc(t).getUTCDay()];
const kDia = t => loc(t).toISOString().slice(0, 10);
const tDia = k => Date.parse(k + 'T12:00:00-03:00') / 1000;
const media = a => a.reduce((x, y) => x + y, 0) / a.length;
const lim = (v, a, b) => Math.min(b, Math.max(a, v));
const agoraS = () => Math.round(Date.now() / 1000);

let E = null;
let fora = null;
let periodo = 7;
let comFora = false;
let modoMapa = 't';
let qtdDias = 7;
let ultimaBusca = 0;
let chave = null, gravando = false;
try { chave = localStorage.getItem('termometro_chave'); } catch (e) {}
const graf = {};

/* ---------- cor ---------- */
const ESCALA = [[16, [74, 163, 255]], [21, [128, 204, 236]], [24, [236, 236, 242]], [27, [255, 196, 92]], [30, [255, 128, 56]], [34, [255, 69, 58]]];
const FUNDOS = [[16, '#0c2f6b', '#1c5aa6'], [21, '#0f3a5f', '#23768a'], [24, '#27365e', '#5a5a8c'], [27, '#4a2650', '#a34a3a'], [30, '#5e1f2a', '#b4480f'], [34, '#5a1414', '#b3300a']];
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const mix = (a, b, k) => a.map((x, i) => Math.round(x + (b[i] - x) * k));
const rgb = (c, a) => a == null ? `rgb(${c[0]},${c[1]},${c[2]})` : `rgba(${c[0]},${c[1]},${c[2]},${a})`;

function naEscala(tab, v, pega) {
  if (v <= tab[0][0]) return pega(tab[0]);
  for (let i = 1; i < tab.length; i++) {
    if (v <= tab[i][0]) return mix(pega(tab[i - 1]), pega(tab[i]), (v - tab[i - 1][0]) / (tab[i][0] - tab[i - 1][0]));
  }
  return pega(tab[tab.length - 1]);
}
const corTemp = (v, a) => rgb(naEscala(ESCALA, v, x => x[1]), a);
const corUmid = (v, a) => rgb(mix([30, 48, 82], [127, 220, 255], lim((v - 40) / 50, 0, 1)), a);

function pintarFundo(temp, h) {
  let a = naEscala(FUNDOS, temp, x => hex(x[1]));
  let b = naEscala(FUNDOS, temp, x => hex(x[2]));
  if (h >= 19 || h < 6) { a = mix(a, [5, 7, 15], .5); b = mix(b, [5, 7, 15], .42); }
  const r = document.documentElement.style;
  r.setProperty('--c1', rgb(a));
  r.setProperty('--c2', rgb(b));
  $('meta[name=theme-color]').content = rgb(a);
}

/* ---------- física ---------- */
function orvalho(t, u) {
  const g = Math.log(u / 100) + 17.62 * t / (243.12 + t);
  return 243.12 * g / (17.62 - g);
}
function sensacao(t, u) {
  const e = u / 100 * 6.105 * Math.exp(17.27 * t / (237.7 + t));
  return t + .33 * e - 4;
}

/* ---------- dados ---------- */
function preparar(d) {
  const hT = d.hist.map(r => ({ t: r[0], lo: r[1], hi: r[3], m: (r[1] + r[3]) / 2, ulo: r[2], uhi: r[4], u: (r[2] + r[4]) / 2 }));
  const vT = d.vivo.map(r => ({ t: r[0], m: r[1], u: r[2], mv: r[3] }));
  const ultimo = (hs, vs) => {
    const a = hs[hs.length - 1], b = vs[vs.length - 1];
    return b && (!a || b.t >= a.t) ? b : a ? { t: a.t, m: a.m, u: a.u, mv: null } : null;
  };
  const rec = ultimo(hT, vT);

  // leitura feita no nicho (e até meia hora depois) fica fora das contas do quarto
  const ev = (d.nicho || []).filter((e, i, a) => !i || e[1] !== a[i - 1][1]).map(e => ({ de: e[0], s: e[1] }));
  ev.forEach((e, i) => { e.ate = i + 1 < ev.length ? ev[i + 1].de : Infinity; });
  const dentro = ev.filter(e => e.s !== 'fora');
  const foraDoQuarto = (a, b) => dentro.some(e => a < e.ate + 1800 && b > e.de) || CAIDO.some(c => a < c[1] && b > c[0]);
  // cada linha do histórico resume a hora que termina em t
  const h = hT.filter(r => !foraDoQuarto(r.t - 3600, r.t));
  const vivo = vT.filter(r => !foraDoQuarto(r.t, r.t + 1));
  const ult = ultimo(h, vivo) || rec;
  const atual = ev[ev.length - 1];
  const local = atual && atual.s !== 'fora' ? atual.s : null;

  const mapa = new Map();
  const dia = k => {
    let g = mapa.get(k);
    if (!g) { g = { k, t: tDia(k), lo: 99, hi: -99, ulo: 101, uhi: -1, s: 0, us: 0, n: 0, horas: [] }; mapa.set(k, g); }
    return g;
  };
  for (const r of h) {
    const g = dia(kDia(r.t));
    g.lo = Math.min(g.lo, r.lo); g.hi = Math.max(g.hi, r.hi);
    g.ulo = Math.min(g.ulo, r.ulo); g.uhi = Math.max(g.uhi, r.uhi);
    g.s += r.m; g.us += r.u; g.n++;
    g.horas[hora(r.t)] = r;
  }
  for (const r of vivo) {
    const g = dia(kDia(r.t));
    g.lo = Math.min(g.lo, r.m); g.hi = Math.max(g.hi, r.m);
    g.ulo = Math.min(g.ulo, r.u); g.uhi = Math.max(g.uhi, r.u);
    if (!g.n) { g.s = r.m; g.us = r.u; g.n = 1; g.soVivo = true; }
  }
  const dias = [...mapa.values()].sort((a, b) => a.t - b.t);
  dias.forEach(g => { g.m = g.s / g.n; g.um = g.us / g.n; });

  const perfil = n => {
    const b = Array.from({ length: 24 }, () => []);
    for (const r of h) if (r.t > ult.t - n * 86400) b[hora(r.t)].push(r.m);
    return b.map(x => x.length ? media(x) : null);
  };
  return { h, vivo, hT, vT, ult, rec, dias, ev, local, p30: perfil(30), p14: perfil(14) };
}

/* ---------- gráfico de linha ---------- */
function passoBom(bruto) {
  return [.5, 1, 2, 5, 10, 20].find(p => p >= bruto) || 50;
}

function marcasX(x0, x1) {
  const span = x1 - x0, out = [];
  if (span <= 2.2 * 86400) {
    const p = span <= 8 * 3600 ? 3600 : span <= 15 * 3600 ? 3 * 3600 : span <= 1.3 * 86400 ? 6 * 3600 : 12 * 3600;
    for (let t = Math.ceil((x0 - FUSO) / p) * p + FUSO; t <= x1; t += p) out.push([t, hora(t) === 0 ? sem(t) : hora(t) + 'h']);
  } else if (span <= 9 * 86400) {
    for (let t = Math.ceil((x0 - FUSO) / 86400) * 86400 + FUSO; t <= x1; t += 86400) out.push([t, sem(t)]);
  } else if (span <= 45 * 86400) {
    for (let t = Math.ceil((x0 - FUSO) / 86400) * 86400 + FUSO; t <= x1; t += 7 * 86400) out.push([t, dm(t)]);
  } else {
    const d = loc(x0);
    let a = d.getUTCFullYear(), m = d.getUTCMonth() + 1;
    for (;;) {
      if (m > 11) { m = 0; a++; }
      const t = Date.UTC(a, m, 1) / 1000 + FUSO;
      if (t > x1) break;
      out.push([t, MESES[m]]);
      m++;
    }
  }
  return out;
}

function grafico(cv) {
  const dica = cv.parentElement.querySelector('.dica');
  const M = { l: 2, r: 38, t: 12, b: 22 };
  let cfg = null, geo = null, sel = null;

  function desenhar() {
    if (!cfg) return;
    const W = cv.clientWidth, H = cv.clientHeight, k = window.devicePixelRatio || 1;
    if (!W) return;
    cv.width = W * k; cv.height = H * k;
    const c = cv.getContext('2d');
    c.scale(k, k);

    const todos = cfg.series.flatMap(s => s.pts);
    const x0 = cfg.x0 ?? Math.min(...todos.map(p => p[0]));
    const x1 = cfg.x1 ?? Math.max(...todos.map(p => p[0]));
    let lo = Math.min(...todos.map(p => p[1])), hi = Math.max(...todos.map(p => p[1]));
    if (cfg.faixa) for (const p of cfg.faixa) { lo = Math.min(lo, p[1]); hi = Math.max(hi, p[2]); }
    const passo = passoBom((hi - lo || 1) / 3);
    lo = Math.floor((lo - passo * .15) / passo) * passo;
    hi = Math.ceil((hi + passo * .15) / passo) * passo;
    const X = t => M.l + (t - x0) / (x1 - x0) * (W - M.l - M.r);
    const Y = v => M.t + (1 - (v - lo) / (hi - lo)) * (H - M.t - M.b);
    geo = { x0, x1, W };

    for (const b of cfg.bandas || []) {
      const a = Math.max(X(b.de), M.l), z = Math.min(X(b.ate), W - M.r);
      if (z > a) { c.fillStyle = b.cor; c.fillRect(a, M.t - 6, z - a, H - M.t - M.b + 6); }
    }

    c.font = '11px ' + FONTE;
    c.textBaseline = 'middle';
    for (let v = lo; v <= hi + 1e-9; v += passo) {
      c.strokeStyle = 'rgba(255,255,255,.1)'; c.lineWidth = 1;
      c.beginPath(); c.moveTo(M.l, Math.round(Y(v)) + .5); c.lineTo(W - M.r + 4, Math.round(Y(v)) + .5); c.stroke();
      c.fillStyle = 'rgba(255,255,255,.6)'; c.textAlign = 'left';
      c.fillText(cfg.fmtY(v), W - M.r + 8, Y(v));
    }
    c.textBaseline = 'alphabetic'; c.textAlign = 'center';
    for (const [t, txt] of marcasX(x0, x1)) {
      const x = X(t);
      if (x < 14 || x > W - M.r - 6) continue;
      c.fillStyle = 'rgba(255,255,255,.6)';
      c.fillText(txt, x, H - 5);
    }

    if (cfg.faixa && cfg.faixa.length > 1) {
      c.beginPath();
      cfg.faixa.forEach((p, i) => i ? c.lineTo(X(p[0]), Y(p[2])) : c.moveTo(X(p[0]), Y(p[2])));
      for (let i = cfg.faixa.length - 1; i >= 0; i--) c.lineTo(X(cfg.faixa[i][0]), Y(cfg.faixa[i][1]));
      c.closePath();
      c.fillStyle = 'rgba(255,255,255,.16)';
      c.fill();
    }

    for (const s of cfg.series) {
      if (s.pts.length < 2) continue;
      let traco = s.cor || '#fff';
      if (s.porTemp) {
        traco = c.createLinearGradient(0, Y(hi), 0, Y(lo));
        for (let i = 0; i <= 12; i++) traco.addColorStop(i / 12, corTemp(hi - (hi - lo) * i / 12));
      }
      c.strokeStyle = traco; c.lineWidth = s.fina ? 1.5 : 2.25; c.lineJoin = 'round'; c.lineCap = 'round';
      c.setLineDash(s.tracejada ? [2, 5] : []);
      c.beginPath();
      s.pts.forEach((p, i) => {
        const salto = i && cfg.vao && p[0] - s.pts[i - 1][0] > cfg.vao;
        if (!i || salto) c.moveTo(X(p[0]), Y(p[1])); else c.lineTo(X(p[0]), Y(p[1]));
      });
      c.stroke();
      c.setLineDash([]);
    }

    const ponto = (t, v, cor) => {
      c.beginPath(); c.arc(X(t), Y(v), 6.5, 0, 7); c.fillStyle = 'rgba(10,12,20,.75)'; c.fill();
      c.beginPath(); c.arc(X(t), Y(v), 4.5, 0, 7); c.fillStyle = cor; c.fill();
    };
    if (cfg.destaque) ponto(cfg.destaque[0], cfg.destaque[1], '#fff');

    if (sel != null) {
      const p = cfg.series[0].pts[sel];
      c.strokeStyle = 'rgba(255,255,255,.45)'; c.lineWidth = 1;
      c.beginPath(); c.moveTo(Math.round(X(p[0])) + .5, M.t - 4); c.lineTo(Math.round(X(p[0])) + .5, H - M.b); c.stroke();
      ponto(p[0], p[1], '#fff');
      dica.innerHTML = cfg.dica(sel);
      dica.style.opacity = 1;
      const lw = dica.offsetWidth;
      dica.style.transform = `translate(${lim(X(p[0]) - lw / 2, 0, W - lw)}px, -6px)`;
    } else {
      dica.style.opacity = 0;
    }
  }

  function maisPerto(t) {
    const p = cfg.series[0].pts;
    let a = 0, b = p.length - 1;
    while (b - a > 1) { const m = (a + b) >> 1; if (p[m][0] < t) a = m; else b = m; }
    return t - p[a][0] < p[b][0] - t ? a : b;
  }
  function mover(e) {
    if (!geo) return;
    const r = cv.getBoundingClientRect();
    const t = geo.x0 + (e.clientX - r.left - M.l) / (geo.W - M.l - M.r) * (geo.x1 - geo.x0);
    const i = maisPerto(t);
    if (i === sel) return;
    sel = i;
    desenhar();
    if (cfg.aoSel) cfg.aoSel(cfg.series[0].pts[i][0]);
  }
  function sair() { sel = null; desenhar(); if (cfg && cfg.aoSel) cfg.aoSel(null); }
  cv.addEventListener('pointermove', mover);
  cv.addEventListener('pointerdown', mover);
  cv.addEventListener('pointerleave', sair);
  cv.addEventListener('pointercancel', sair);

  return {
    usar(novo) { cfg = novo; sel = null; desenhar(); },
    marcar(t) { if (!cfg) return; sel = t == null ? null : maisPerto(t); desenhar(); },
    desenhar
  };
}

/* ---------- faixas mín/máx ---------- */
function faixas(el, lista, opc = {}) {
  if (!lista.length) { el.innerHTML = ''; return; }
  const lo = Math.min(...lista.map(d => d.lo)), hi = Math.max(...lista.map(d => d.hi));
  const pos = v => (v - lo) / (hi - lo || 1) * 100;
  el.innerHTML = lista.map(d => {
    const bola = d.agora != null ? `<em style="left:${pos(d.agora)}%"></em>` : '';
    const tick = d.tick != null ? `<em style="left:${pos(d.tick)}%;width:3px;height:12px;margin:-6px 0 0 -1px;border-radius:1px"></em>` : '';
    return `<div class="fx"><div class="q">${d.nome}${d.sub ? `<small>${d.sub}</small>` : ''}</div>
      <div class="mn">${n1(d.lo)}°</div>
      <div class="trilho"><i style="left:${pos(d.lo)}%;width:${Math.max(pos(d.hi) - pos(d.lo), 1.5)}%;background:linear-gradient(90deg,${corTemp(d.lo)},${corTemp(d.hi)})"></i>${bola}${tick}</div>
      <div class="mx">${n1(d.hi)}°</div></div>`;
  }).join('');
}

function nomeDia(g) {
  const hoje = kDia(agoraS()), ontem = kDia(agoraS() - 86400);
  return g.k === hoje ? 'Hoje' : g.k === ontem ? 'Ontem' : sem(g.t).replace(/^./, x => x.toUpperCase());
}

/* ---------- tela: agora ---------- */
function telaAgora() {
  const { ult, dias, p30, p14, local, h, vivo } = E;
  const H = hora(ult.t);
  const [int, dec] = n1(ult.m).split(',');
  $('#temp').innerHTML = `${int}<span class="dec">,${dec}</span><sup>°</sup>`;
  estado();
  $('.heroi').classList.toggle('antigo', !!local);
  $('#verNicho').hidden = !local;

  if (local) {
    $('#frase').textContent = 'Sem leitura ao vivo';
    $('#sub').textContent = 'O termômetro está no nicho do PS5';
  } else {
    let ref = vivo.filter(r => r.t <= ult.t - 2700 && r.t >= ult.t - 6000).pop();
    if (!ref) ref = h.filter(r => r.t <= ult.t - 2700 && r.t >= ult.t - 7500).pop();
    const ritmo = ref ? (ult.m - ref.m) / ((ult.t - ref.t) / 3600) : null;
    $('#frase').textContent = ritmo == null ? '\u00a0' : Math.abs(ritmo) < .25 ? 'Estável' : `${ritmo > 0 ? 'Subindo' : 'Caindo'} ${n1(Math.abs(ritmo))}° por hora`;

    const normal = p30[H];
    const dn = ult.m - normal;
    $('#sub').textContent = normal == null ? '\u00a0' : Math.abs(dn) < .3 ? `Dentro do normal para as ${H}h`
      : `${n1(Math.abs(dn))}° mais ${dn > 0 ? 'quente' : 'fresco'} que o normal das ${H}h`;
  }

  $('#bUmid').textContent = n0(ult.u) + '%';
  $('#sUmid').textContent = ult.u < CONF.u[0] ? 'Ar seco' : ult.u <= CONF.u[1] ? 'Confortável' : 'Ar úmido';
  const sen = sensacao(ult.m, ult.u), ds = sen - ult.m;
  $('#bSens').textContent = n0(sen) + '°';
  $('#sSens').textContent = Math.abs(ds) < 1 ? 'Igual ao termômetro' : `${n0(Math.abs(ds))}° ${ds > 0 ? 'acima' : 'abaixo'}, pela umidade`;
  const orv = orvalho(ult.m, ult.u);
  $('#bOrv').textContent = n0(orv) + '°';
  $('#sOrv').textContent = orv < 13 ? 'Ar seco' : orv < 16 ? 'Confortável' : orv < 19 ? 'Um pouco abafado' : orv < 22 ? 'Abafado' : 'Muito abafado';
  blocoFora();

  const fim = local ? agoraS() : ult.t;
  const de = fim - 86400;
  const pts = h.filter(r => r.t >= de).map(r => [r.t, r.m]);
  for (const r of vivo) if (r.t >= de && (!pts.length || r.t > pts[pts.length - 1][0] + 600)) pts.push([r.t, r.m]);
  if (ult.t >= de && (!pts.length || pts[pts.length - 1][0] < ult.t)) pts.push([ult.t, ult.m]);

  const dias7 = dias.slice(-7).reverse();
  const hojeK = kDia(ult.t);
  faixas($('#semana'), dias7.map(g => ({
    nome: nomeDia(g), sub: dm(g.t), lo: g.lo, hi: g.hi, agora: !local && g.k === hojeK ? ult.m : null
  })));

  $('#g24').parentElement.hidden = !pts.length;
  $('#sem24').hidden = !!pts.length;
  $('#leg24').hidden = !pts.length;
  if (!pts.length) { $('#r24').textContent = ''; return; }
  $('#leg24').innerHTML = '<span><u></u>Quarto</span>' + (local ? '' : '<span><u class="tr"></u>Estimativa das próximas 6 h</span>');
  const est = [[ult.t, ult.m]];
  const base = p14[H];
  if (base != null && !local) {
    for (let i = 1; i <= 6; i++) {
      const alvo = p14[(H + i) % 24];
      if (alvo != null) est.push([ult.t + i * 3600, alvo + (ult.m - base) * Math.pow(.85, i)]);
    }
  }
  const v24 = pts.map(p => p[1]);
  $('#r24').textContent = `mín ${n1(Math.min(...v24))}° · máx ${n1(Math.max(...v24))}°`;
  graf.g24.usar({
    series: [{ pts, porTemp: true }, { pts: est, tracejada: true, cor: 'rgba(255,255,255,.7)', fina: true }],
    x0: de, x1: local ? fim : ult.t + 6 * 3600,
    vao: 2.2 * 3600,
    destaque: [ult.t, ult.m],
    fmtY: v => n0(v) + '°',
    dica: i => `<i>${sem(pts[i][0])} ${dm(pts[i][0])} · ${hm(pts[i][0])}</i><b>${n1(pts[i][1])}°</b>`
  });
}

function estado() {
  if (!E) return;
  const min = Math.max(0, Math.round((agoraS() - E.ult.t) / 60));
  const p = $('#pulso');
  p.className = 'pulso' + (E.local ? ' fora' : min <= 50 ? '' : min <= 180 ? ' velho' : ' fora');
  $('#estado').textContent = E.local ? `Quarto · última leitura ${dm(E.ult.t)}, ${hm(E.ult.t)}`
    : min <= 180 ? `Quarto · ${min < 1 ? 'agora' : min < 60 ? `há ${min} min` : `há ${Math.floor(min / 60)} h ${d2(min % 60)}`}`
    : `Sem leitura desde ${dm(E.ult.t)}, ${hm(E.ult.t)}`;
}

function blocoFora() {
  if (!E) return;
  if (!fora) { $('#bFora').textContent = ' '; $('#sFora').textContent = 'Buscando'; return; }
  const d = E.ult.m - fora.agora;
  $('#bFora').textContent = n0(fora.agora) + '°';
  $('#sFora').textContent = E.local ? 'Agora, na rua' : Math.abs(d) < .5 ? 'Igual ao quarto' : `Quarto ${n1(Math.abs(d))}° mais ${d > 0 ? 'quente' : 'fresco'}`;
}

/* ---------- tela: histórico ---------- */
function telaHistorico() {
  const { h, dias, ult } = E;
  $('#hDesde').textContent = `desde ${dm(h[0].t)}/${loc(h[0].t).getUTCFullYear()}` + (E.local ? ` · até ${dm(ult.t)}, ${hm(ult.t)}` : '');
  $$('#periodo button').forEach(b => b.setAttribute('aria-pressed', String(+b.dataset.p === periodo)));

  const diario = periodo === 0 || periodo > 31;
  const de = periodo ? ult.t - periodo * 86400 : h[0].t;
  let faixaT, linhaT, faixaU, linhaU, rotulo;
  if (diario) {
    const ds = dias.filter(g => !g.soVivo && g.t >= de - 43200);
    faixaT = ds.map(g => [g.t, g.lo, g.hi]); linhaT = ds.map(g => [g.t, g.m]);
    faixaU = ds.map(g => [g.t, g.ulo, g.uhi]); linhaU = ds.map(g => [g.t, g.um]);
    rotulo = i => `${sem(ds[i].t)} ${dm(ds[i].t)}`;
  } else {
    const hs = h.filter(r => r.t >= de);
    faixaT = hs.map(r => [r.t, r.lo, r.hi]); linhaT = hs.map(r => [r.t, r.m]);
    faixaU = hs.map(r => [r.t, r.ulo, r.uhi]); linhaU = hs.map(r => [r.t, r.u]);
    rotulo = i => `${sem(hs[i].t)} ${dm(hs[i].t)} · ${hora(hs[i].t)}h`;
  }

  const series = [{ pts: linhaT, porTemp: true }];
  const podeFora = fora && periodo && periodo <= 7;
  if (podeFora && comFora) series.push({ pts: fora.h.filter(p => p[0] >= de && p[0] <= ult.t), tracejada: true, cor: 'rgba(255,255,255,.75)', fina: true });
  const vao = diario ? 3 * 86400 : 3 * 3600;
  const foraEm = t => { const p = fora.h.find(x => Math.abs(x[0] - t) <= 1800); return p ? p[1] : null; };

  graf.gT.usar({
    series, faixa: faixaT, vao, fmtY: v => n0(v) + '°',
    dica: i => {
      const f = podeFora && comFora ? foraEm(linhaT[i][0]) : null;
      return `<i>${rotulo(i)}</i><b>${n1(faixaT[i][1])}° a ${n1(faixaT[i][2])}°</b>${f != null ? `<i>lá fora ${n1(f)}°</i>` : ''}`;
    },
    aoSel: t => graf.gU.marcar(t)
  });
  graf.gU.usar({
    series: [{ pts: linhaU, cor: '#7fdcff' }], faixa: faixaU, vao, fmtY: v => n0(v) + '%',
    dica: i => `<i>${rotulo(i)}</i><b>${n0(faixaU[i][1])}% a ${n0(faixaU[i][2])}%</b>`,
    aoSel: t => graf.gT.marcar(t)
  });

  $('#legT').innerHTML = `<span><u></u>${diario ? 'Média do dia' : 'Média da hora'}</span><span><u class="bd"></u>Mínima a máxima</span>`
    + (podeFora ? `<button class="botao" id="btFora" style="min-height:36px;margin-left:auto" aria-pressed="${comFora}">${comFora ? 'Ocultar lá fora' : 'Comparar com lá fora'}</button>` : '');
  const bt = $('#btFora');
  if (bt) bt.onclick = () => { comFora = !comFora; telaHistorico(); };

  const hs = h.filter(r => r.t >= de);
  if (!hs.length) { if (periodo) { periodo = periodo === 1 ? 7 : periodo === 7 ? 30 : 0; telaHistorico(); } return; }
  const ds = dias.filter(g => !g.soVivo && g.t >= de - 43200 && g.n >= 12);
  const min = hs.reduce((a, r) => r.lo < a.lo ? r : a), max = hs.reduce((a, r) => r.hi > a.hi ? r : a);
  const quando = r => periodo === 1 ? hora(r.t) + 'h' : dm(r.t);
  $('#numsT').innerHTML = [
    [n1(media(hs.map(r => r.m))) + '°', 'média'],
    [n1(min.lo) + '°', 'mínima · ' + quando(min)],
    [n1(max.hi) + '°', 'máxima · ' + quando(max)],
    [ds.length ? n1(media(ds.map(g => g.hi - g.lo))) + '°' : n1(max.hi - min.lo) + '°', ds.length ? 'variação por dia' : 'variação']
  ].map(x => `<div><b>${x[0]}</b><span>${x[1]}</span></div>`).join('');
  const umin = hs.reduce((a, r) => r.ulo < a.ulo ? r : a), umax = hs.reduce((a, r) => r.uhi > a.uhi ? r : a);
  $('#numsU').innerHTML = [
    [n0(media(hs.map(r => r.u))) + '%', 'média'],
    [n0(umin.ulo) + '%', 'mínima · ' + quando(umin)],
    [n0(umax.uhi) + '%', 'máxima · ' + quando(umax)],
    [n0(hs.filter(r => r.u > CONF.u[1]).length / hs.length * 100) + '%', 'do tempo acima de 70%']
  ].map(x => `<div><b>${x[0]}</b><span>${x[1]}</span></div>`).join('');

  const lista = dias.slice().reverse();
  faixas($('#diasLista'), lista.slice(0, qtdDias).map(g => ({ nome: nomeDia(g), sub: dm(g.t), lo: g.lo, hi: g.hi })));
  $('#maisDias').hidden = qtdDias >= lista.length;

  $('#leituras').innerHTML = '<tr><th>Hora</th><th>Temperatura</th><th>Umidade</th><th>Pilha</th></tr>'
    + E.vivo.slice(-8).reverse().map(r => `<tr><td>${dm(r.t)} · ${hm(r.t)}</td><td>${r.m.toFixed(2).replace('.', ',')} °C</td><td>${n0(r.u)}%</td><td>${(r.mv / 1000).toFixed(2).replace('.', ',')} V</td></tr>`).join('');
}

function baixarCsv() {
  const linhas = ['data_hora_brasilia;temp_min_c;temp_max_c;umid_min_pct;umid_max_pct'];
  for (const r of E.h) {
    const d = loc(r.t).toISOString();
    linhas.push([d.slice(0, 10) + ' ' + d.slice(11, 16), n1(r.lo), n1(r.hi), r.ulo, r.uhi].join(';'));
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob(['\ufeff' + linhas.join('\r\n')], { type: 'text/csv' }));
  a.download = 'termometro-quarto.csv';
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

/* ---------- tela: mapas ---------- */
function mapaCalor() {
  const cv = $('#calor'), { dias } = E;
  const ds = dias.filter(g => !g.soVivo);
  const W = cv.clientWidth, H = cv.clientHeight, k = window.devicePixelRatio || 1;
  if (!W) return;
  cv.width = W * k; cv.height = H * k;
  const c = cv.getContext('2d');
  c.scale(k, k);
  const L = 26, T = 18, cw = (W - L) / ds.length, ch = (H - T) / 24;
  const temp = modoMapa === 't';

  c.font = '11px ' + FONTE; c.fillStyle = 'rgba(255,255,255,.6)';
  c.textAlign = 'right'; c.textBaseline = 'middle';
  for (const hh of [0, 6, 12, 18]) c.fillText(hh + 'h', L - 6, T + (hh + .5) * ch);
  c.textAlign = 'left'; c.textBaseline = 'alphabetic';
  let mes = -1;
  ds.forEach((g, i) => {
    const m = loc(g.t).getUTCMonth();
    if (m !== mes) { mes = m; if (i < ds.length - 8) c.fillText(MESES[m], L + i * cw + 1, 11); }
  });
  ds.forEach((g, i) => {
    for (let hh = 0; hh < 24; hh++) {
      const r = g.horas[hh];
      if (!r) continue;
      c.fillStyle = temp ? corTemp(r.m) : corUmid(r.u);
      c.fillRect(L + i * cw, T + hh * ch, Math.ceil(cw * k) / k, Math.ceil(ch * k) / k);
    }
  });

  const todos = ds.flatMap(g => g.horas.filter(Boolean));
  if (temp) {
    $('#eLo').textContent = n1(Math.min(...todos.map(r => r.m))) + '°';
    $('#eHi').textContent = n1(Math.max(...todos.map(r => r.m))) + '°';
    $('#eBar').style.background = `linear-gradient(90deg,${ESCALA.map(e => rgb(e[1])).join(',')})`;
  } else {
    $('#eLo').textContent = '40%'; $('#eHi').textContent = '90%';
    $('#eBar').style.background = `linear-gradient(90deg,${corUmid(40)},${corUmid(90)})`;
  }
  $('#mTot').textContent = `${todos.length.toLocaleString('pt-BR')} horas`;

  const dica = cv.parentElement.querySelector('.dica');
  cv.onpointermove = cv.onpointerdown = e => {
    const b = cv.getBoundingClientRect();
    const i = Math.floor((e.clientX - b.left - L) / cw), hh = Math.floor((e.clientY - b.top - T) / ch);
    const r = ds[i] && ds[i].horas[hh];
    if (!r) { dica.style.opacity = 0; return; }
    dica.innerHTML = `<i>${sem(r.t)} ${dm(r.t)} · ${hh}h</i><b>${temp ? n1(r.m) + '°' : n0(r.u) + '%'}</b>`;
    dica.style.opacity = 1;
    const lw = dica.offsetWidth;
    dica.style.transform = `translate(${lim(e.clientX - b.left - lw / 2, 0, W - lw)}px, ${Math.max(e.clientY - b.top - 58, -6)}px)`;
  };
  cv.onpointerleave = cv.onpointercancel = () => { dica.style.opacity = 0; };
}

function relogio() {
  const cv = $('#relogio'), c = cv.getContext('2d'), p = E.p30;
  const S = 600, R = 282, r = 196;
  c.clearRect(0, 0, S, S);
  const vals = p.filter(v => v != null);
  const lo = Math.min(...vals), hi = Math.max(...vals);
  const hLo = p.indexOf(lo), hHi = p.indexOf(hi);
  const cor = v => corTemp(17 + (v - lo) / (hi - lo || 1) * 14);
  const ang = hh => hh / 24 * Math.PI * 2 - Math.PI / 2;
  for (let hh = 0; hh < 24; hh++) {
    if (p[hh] == null) continue;
    c.beginPath();
    c.arc(S / 2, S / 2, R, ang(hh) + .012, ang(hh + 1) - .012);
    c.arc(S / 2, S / 2, r, ang(hh + 1) - .016, ang(hh) + .016, true);
    c.closePath();
    c.fillStyle = cor(p[hh]);
    c.fill();
  }
  const H = hora(agoraS());
  const a = ang(H + .5);
  c.beginPath(); c.arc(S / 2 + Math.cos(a) * (r - 20), S / 2 + Math.sin(a) * (r - 20), 8, 0, 7); c.fillStyle = '#fff'; c.fill();

  c.fillStyle = 'rgba(255,255,255,.62)'; c.font = '22px ' + FONTE; c.textAlign = 'center'; c.textBaseline = 'middle';
  for (const hh of [0, 6, 12, 18]) c.fillText(hh + 'h', S / 2 + Math.cos(ang(hh)) * (r - 56), S / 2 + Math.sin(ang(hh)) * (r - 56));
  c.fillStyle = '#fff'; c.font = '300 84px ui-rounded,' + FONTE;
  c.fillText(p[H] != null ? n1(p[H]) + '°' : '', S / 2, S / 2 - 8);
  c.fillStyle = 'rgba(255,255,255,.7)'; c.font = '22px ' + FONTE;
  c.fillText(`típico às ${H}h`, S / 2, S / 2 + 46);

  const dn = p[H] != null ? E.ult.m - p[H] : 0;
  $('#fatosDia').innerHTML = `
    <p><b>Mais quente por volta das ${hHi}h</b>, com ${n1(hi)}° em média.</p>
    <p><b>Mais fresco por volta das ${hLo}h</b>, com ${n1(lo)}° em média.</p>
    <p>Entre um e outro, o quarto varia <b>${n1(hi - lo)}°</b> num dia comum.</p>
    <p>${E.local ? 'Na última leitura estava' : 'Agora está'} <b>${Math.abs(dn) < .3 ? 'dentro do típico' : n1(Math.abs(dn)) + '° ' + (dn > 0 ? 'acima' : 'abaixo') + ' do típico'}</b> para as ${hora(E.ult.t)}h.</p>`;
}

function mapaConforto() {
  const cv = $('#conforto'), { h, ult } = E;
  const W = cv.clientWidth, H = cv.clientHeight, k = window.devicePixelRatio || 1;
  if (!W) return;
  cv.width = W * k; cv.height = H * k;
  const c = cv.getContext('2d');
  c.scale(k, k);
  const L = 34, B = 24, T = 6, Rm = 6;
  const tx = [16, 35], uy = [30, 95], pt = .5, pu = 2.5;
  const X = v => L + (v - tx[0]) / (tx[1] - tx[0]) * (W - L - Rm);
  const Y = v => T + (1 - (v - uy[0]) / (uy[1] - uy[0])) * (H - T - B);
  const cont = new Map();
  for (const r of h) {
    const key = Math.floor(r.m / pt) + '|' + Math.floor(r.u / pu);
    cont.set(key, (cont.get(key) || 0) + 1);
  }
  const maior = Math.max(...cont.values());
  for (const [key, q] of cont) {
    const [a, b] = key.split('|').map(Number);
    c.fillStyle = corTemp(a * pt + pt / 2, .18 + .82 * Math.log(1 + q) / Math.log(1 + maior));
    c.fillRect(X(a * pt) + .5, Y((b + 1) * pu) + .5, X(pt) - X(0) - 1, Y(0) - Y(pu) - 1);
  }
  c.font = '11px ' + FONTE; c.fillStyle = 'rgba(255,255,255,.6)';
  c.textAlign = 'center'; c.textBaseline = 'alphabetic';
  for (const v of [18, 22, 26, 30, 34]) c.fillText(v + '°', X(v), H - 6);
  c.textAlign = 'right'; c.textBaseline = 'middle';
  for (const v of [40, 60, 80]) c.fillText(v + '%', L - 6, Y(v));

  c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = 1.5; c.setLineDash([5, 4]);
  c.strokeRect(X(CONF.t[0]), Y(CONF.u[1]), X(CONF.t[1]) - X(CONF.t[0]), Y(CONF.u[0]) - Y(CONF.u[1]));
  c.setLineDash([]);
  c.fillStyle = 'rgba(255,255,255,.85)'; c.textAlign = 'left'; c.textBaseline = 'top';
  c.fillText('conforto', X(CONF.t[0]) + 6, Y(CONF.u[0]) + 5);

  c.beginPath(); c.arc(X(ult.m), Y(ult.u), 9, 0, 7); c.fillStyle = 'rgba(10,12,20,.8)'; c.fill();
  c.beginPath(); c.arc(X(ult.m), Y(ult.u), 6, 0, 7); c.fillStyle = '#fff'; c.fill();

  const dentro = h.filter(r => r.m >= CONF.t[0] && r.m <= CONF.t[1] && r.u >= CONF.u[0] && r.u <= CONF.u[1]).length;
  $('#confNota').textContent = `Quanto mais forte o quadrado, mais horas o quarto passou ali. O ponto branco é ${E.local ? 'a última leitura do quarto' : 'agora'}. ${n0(dentro / h.length * 100)}% das horas caíram dentro da faixa de conforto usada aqui: ${CONF.t[0]} a ${CONF.t[1]} °C, com umidade de ${CONF.u[0]} a ${CONF.u[1]}%.`;

  const dica = cv.parentElement.querySelector('.dica');
  cv.onpointermove = cv.onpointerdown = e => {
    const b = cv.getBoundingClientRect();
    const tv = tx[0] + (e.clientX - b.left - L) / (W - L - Rm) * (tx[1] - tx[0]);
    const uv = uy[0] + (1 - (e.clientY - b.top - T) / (H - T - B)) * (uy[1] - uy[0]);
    const a = Math.floor(tv / pt), bb = Math.floor(uv / pu), q = cont.get(a + '|' + bb);
    if (!q) { dica.style.opacity = 0; return; }
    dica.innerHTML = `<i>${n1(a * pt)}° a ${n1(a * pt + pt)}° · ${n0(bb * pu)}% a ${n0(bb * pu + pu)}%</i><b>${q} ${q > 1 ? 'horas' : 'hora'}</b>`;
    dica.style.opacity = 1;
    const lw = dica.offsetWidth;
    dica.style.transform = `translate(${lim(e.clientX - b.left - lw / 2, 0, W - lw)}px, ${Math.max(e.clientY - b.top - 58, -6)}px)`;
  };
  cv.onpointerleave = cv.onpointercancel = () => { dica.style.opacity = 0; };
}

function telaMapas() {
  $$('#modoMapa button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.m === modoMapa)));
  mapaCalor(); relogio(); mapaConforto();
}

/* ---------- tela: descobertas ---------- */
function telaDescobertas() {
  const { h, dias, ult, p30, vivo } = E;
  const cheios = dias.filter(g => g.n >= 20);
  const blocos = [];
  const cartao = (rot, corpo) => `<div class="cartao achado"><div class="rot">${rot}</div>${corpo}</div>`;
  $('#dTot').textContent = `${dias.length} dias de dados`;

  const saltos = h.slice().sort((a, b) => (b.hi - b.lo) - (a.hi - a.lo));
  const s = saltos[0];
  const diaS = dias.find(g => g.k === kDia(s.t));
  const antes = h[h.indexOf(s) - 1], depois = h[h.indexOf(s) + 1];
  const subiu = !antes || !depois || depois.m > antes.m;
  const outros = [];
  for (const r of saltos.slice(1)) {
    if (outros.length === 4) break;
    if (kDia(r.t) !== kDia(s.t) && !outros.some(o => kDia(o.t) === kDia(r.t))) outros.push(r);
  }
  blocos.push(cartao('A hora mais brusca', `
    <h3>${dm(s.t)}, ${hora(s.t)}h: ${n1(s.hi - s.lo)}° em uma hora</h3>
    <p>O quarto ${subiu ? `foi de <b>${n1(s.lo)}°</b> a <b>${n1(s.hi)}°</b>` : `caiu de <b>${n1(s.hi)}°</b> para <b>${n1(s.lo)}°</b>`} dentro de uma única hora, a maior variação já registrada. Naquele dia a máxima chegou a <b>${n1(diaS.hi)}°</b>.</p>
    <ul class="lista">${outros.map(r => `<li><span>${dm(r.t)} · ${hora(r.t)}h</span><b>${n1(r.lo)}° ↔ ${n1(r.hi)}°</b></li>`).join('')}</ul>`));

  const vals = p30.filter(v => v != null), pLo = Math.min(...vals), pHi = Math.max(...vals);
  const hHi = p30.indexOf(pHi), hLo = p30.indexOf(pLo);
  blocos.push(cartao('Ritmo do dia', `
    <h3>O pico é por volta das ${hHi}h</h3>
    <p>Nos últimos 30 dias o quarto chega ao máximo perto das <b>${hHi}h</b> (${n1(pHi)}° em média) e ao ponto mais fresco perto das <b>${hLo}h</b> (${n1(pLo)}°). ${hHi <= 13 ? 'Pico antes do meio da tarde costuma indicar sol batendo de manhã.' : 'O calor do dia demora a chegar e a sair do quarto.'}</p>`));

  const cls = { frio: 0, conf: 0, umido: 0, seco: 0, quente: 0 };
  for (const r of h) {
    if (r.m < CONF.t[0]) cls.frio++;
    else if (r.m > CONF.t[1]) cls.quente++;
    else if (r.u > CONF.u[1]) cls.umido++;
    else if (r.u < CONF.u[0]) cls.seco++;
    else cls.conf++;
  }
  const partes = [['Fresco', cls.frio, corTemp(17)], ['Confortável', cls.conf, '#f2f2f6'], ['Úmido', cls.umido, '#56c7b4'], ['Seco', cls.seco, '#c9b28a'], ['Quente', cls.quente, corTemp(30)]].filter(x => x[1] / h.length >= .005);
  const pc = q => q / h.length * 100;
  blocos.push(cartao('Conforto', `
    <h3>${n0(pc(cls.conf))}% do tempo na faixa de conforto</h3>
    <div class="pilha-barra">${partes.map(x => `<i style="width:${pc(x[1])}%;background:${x[2]}" title="${x[0]}"></i>`).join('')}</div>
    <div class="chave">${partes.map(x => `<span><i style="background:${x[2]}"></i>${x[0]} ${n0(pc(x[1]))}%</span>`).join('')}</div>
    <p>Faixa usada: ${CONF.t[0]} a ${CONF.t[1]} °C com umidade de ${CONF.u[0]} a ${CONF.u[1]}%. ${cls.quente > cls.frio ? 'O quarto erra mais para o calor do que para o frio.' : 'O quarto erra mais para o frio do que para o calor.'}</p>`));

  const meses = new Map();
  for (const g of cheios) {
    const km = g.k.slice(0, 7);
    let m = meses.get(km);
    if (!m) { m = { lo: 99, hi: -99, s: 0, n: 0, mes: +g.k.slice(5, 7) - 1 }; meses.set(km, m); }
    m.lo = Math.min(m.lo, g.lo); m.hi = Math.max(m.hi, g.hi); m.s += g.m; m.n++;
  }
  const lm = [...meses.values()];
  const prim = lm[0], atual = lm[lm.length - 1];
  blocos.push(`<div class="cartao achado"><div class="rot">Mês a mês <small>mínima, média e máxima</small></div>
    <div class="faixas" id="fxMeses"></div>
    <p>${MESES_L[atual.mes].replace(/^./, x => x.toUpperCase())} está <b>${n1(Math.abs(atual.s / atual.n - prim.s / prim.n))}° ${atual.s / atual.n > prim.s / prim.n ? 'acima' : 'abaixo'}</b> de ${MESES_L[prim.mes]} na média.</p></div>`);

  const noites = new Map();
  for (const r of h) {
    const hh = hora(r.t);
    if (hh >= 22 || hh < 6) {
      const k = kDia(hh < 6 ? r.t - 86400 : r.t);
      (noites.get(k) || noites.set(k, []).get(k)).push(r.m);
    }
  }
  const ln = [...noites.entries()].filter(x => x[1].length >= 6).map(x => [x[0], media(x[1])]);
  const quentes = ln.filter(x => x[1] > 26);
  const piorN = ln.reduce((a, x) => x[1] > a[1] ? x : a), melhorN = ln.reduce((a, x) => x[1] < a[1] ? x : a);
  blocos.push(cartao('Noites <small>22h às 6h</small>', `
    <h3>${quentes.length} ${quentes.length === 1 ? 'noite passou' : 'noites passaram'} de 26° de média</h3>
    <ul class="lista">
      <li><span>Noite típica</span><b>${n1(media(ln.map(x => x[1])))}°</b></li>
      <li><span>Mais quente · ${dm(tDia(piorN[0]))}</span><b>${n1(piorN[1])}°</b></li>
      <li><span>Mais fresca · ${dm(tDia(melhorN[0]))}</span><b>${n1(melhorN[1])}°</b></li>
    </ul>`));

  const d30 = cheios.filter(g => g.hi >= 30);
  let seq = 0, melhorSeq = 0, fimSeq = null;
  for (const g of cheios) {
    seq = g.hi >= 28 ? seq + 1 : 0;
    if (seq > melhorSeq) { melhorSeq = seq; fimSeq = g; }
  }
  blocos.push(cartao('Dias quentes', `
    <h3>${d30.length} de ${cheios.length} dias chegaram a 30°</h3>
    <p>${d30.length ? `O último foi em <b>${dm(d30[d30.length - 1].t)}</b>. ` : ''}${melhorSeq > 1 ? `A maior sequência de dias com máxima de 28° ou mais teve <b>${melhorSeq} dias</b> e terminou em ${dm(fimSeq.t)}.` : ''}</p>`));

  const rec = (f, cmp) => h.reduce((a, r) => cmp(f(r), f(a)) ? r : a);
  const maisQ = rec(r => r.hi, (a, b) => a > b), maisF = rec(r => r.lo, (a, b) => a < b);
  const maisU = rec(r => r.uhi, (a, b) => a > b), maisS = rec(r => r.ulo, (a, b) => a < b);
  blocos.push(cartao('Recordes', `<ul class="lista" style="margin-top:0">
      <li><span>Mais quente · ${dm(maisQ.t)}, ${hora(maisQ.t)}h</span><b>${n1(maisQ.hi)}°</b></li>
      <li><span>Mais frio · ${dm(maisF.t)}, ${hora(maisF.t)}h</span><b>${n1(maisF.lo)}°</b></li>
      <li><span>Mais úmido · ${dm(maisU.t)}, ${hora(maisU.t)}h</span><b>${n0(maisU.uhi)}%</b></li>
      <li><span>Mais seco · ${dm(maisS.t)}, ${hora(maisS.t)}h</span><b>${n0(maisS.ulo)}%</b></li>
    </ul>`));

  const calmo = cheios.reduce((a, g) => g.hi - g.lo < a.hi - a.lo ? g : a), agitado = cheios.reduce((a, g) => g.hi - g.lo > a.hi - a.lo ? g : a);
  const amps = cheios.map(g => g.hi - g.lo).sort((a, b) => a - b);
  blocos.push(cartao('Estabilidade', `
    <h3>Num dia comum, o quarto varia ${n1(amps[amps.length >> 1])}°</h3>
    <ul class="lista">
      <li><span>Dia mais estável · ${dm(calmo.t)}</span><b>${n1(calmo.hi - calmo.lo)}°</b></li>
      <li><span>Dia mais instável · ${dm(agitado.t)}</span><b>${n1(agitado.hi - agitado.lo)}°</b></li>
    </ul>`));

  if (fora) {
    const pares = [];
    for (const p of fora.h) {
      const r = h.find(x => Math.abs(x.t - p[0]) <= 1800);
      if (r) pares.push([r.m, p[1]]);
    }
    if (pares.length > 24) {
      const dif = media(pares.map(x => x[0] - x[1]));
      const ampF = Math.max(...pares.map(x => x[1])) - Math.min(...pares.map(x => x[1]));
      const ampD = Math.max(...pares.map(x => x[0])) - Math.min(...pares.map(x => x[0]));
      blocos.push(cartao('Dentro × fora <small>últimos 7 dias</small>', `
        <h3>O quarto fica ${n1(Math.abs(dif))}° ${dif > 0 ? 'acima' : 'abaixo'} da rua</h3>
        <p>Lá fora a temperatura oscilou <b>${n1(ampF)}°</b> na semana; aqui dentro, <b>${n1(ampD)}°</b>. A variação aqui dentro é ${n0((1 - ampD / ampF) * 100)}% menor.</p>
        <div class="plot baixo" style="margin-top:12px"><canvas id="gFora" style="touch-action:auto"></canvas><div class="dica"></div></div>
        <div class="legenda"><span><u></u>Quarto</span><span><u class="tr"></u>Lá fora</span></div>`));
    }
  }

  const mv = (E.vT.filter(r => r.mv).pop() || {}).mv;
  blocos.push(cartao('O sensor', `<ul class="lista" style="margin-top:0">
      ${mv ? `<li><span>Pilha</span><b>${(mv / 1000).toFixed(2).replace('.', ',')} V · ${mv >= 2800 ? 'nova' : mv >= 2500 ? 'boa' : mv >= 2300 ? 'trocar em breve' : 'trocar'}</b></li>` : ''}
      <li><span>Acompanhando há</span><b>${dias.length} dias</b></li>
      <li><span>Horas registradas</span><b>${h.length.toLocaleString('pt-BR')}</b></li>
      <li><span>Última do quarto</span><b>${dm(ult.t)} · ${hm(ult.t)}</b></li>
    </ul>`));

  $('#achados').innerHTML = `<div class="dupla">${blocos.join('')}</div>`;
  const trilha = $('.dupla'), pontos = $('#pontos');
  pontos.innerHTML = blocos.map((_, i) => `<i${i ? '' : ' class="on"'}></i>`).join('');
  trilha.onscroll = () => {
    const meio = trilha.scrollLeft + trilha.clientWidth / 2 + trilha.offsetLeft;
    const i = [...trilha.children].findIndex(c => c.offsetLeft <= meio && c.offsetLeft + c.offsetWidth >= meio);
    [...pontos.children].forEach((p, n) => p.classList.toggle('on', n === i));
  };
  faixas($('#fxMeses'), lm.map(m => ({ nome: MESES[m.mes].replace(/^./, x => x.toUpperCase()), lo: m.lo, hi: m.hi, tick: m.s / m.n })));

  const cvF = $('#gFora');
  if (cvF) {
    const de = ult.t - 7 * 86400;
    const dentro = h.filter(r => r.t >= de).map(r => [r.t, r.m]);
    grafico(cvF).usar({
      series: [{ pts: dentro, porTemp: true }, { pts: fora.h.filter(p => p[0] >= de && p[0] <= ult.t), tracejada: true, cor: 'rgba(255,255,255,.75)', fina: true }],
      vao: 3 * 3600, fmtY: v => n0(v) + '°',
      dica: i => {
        const f = fora.h.find(x => Math.abs(x[0] - dentro[i][0]) <= 1800);
        return `<i>${sem(dentro[i][0])} ${dm(dentro[i][0])} · ${hora(dentro[i][0])}h</i><b>${n1(dentro[i][1])}°</b>${f ? `<i>lá fora ${n1(f[1])}°</i>` : ''}`;
      }
    });
  }
}


/* ---------- tela: nicho ---------- */
const CURTO = { off: 'Desligado', com: 'Com ventoinha', sem: 'Sem ventoinha' };
let vistaNicho = 'agora', periodoNicho = 1;

// linhas do histórico só valem quando a hora inteira ficou no mesmo estado
function pontosNicho() {
  const { ev, vT, hT } = E;
  const em = (a, b) => ev.find(e => e.s !== 'fora' && a >= e.de && b < e.ate);
  const out = [];
  for (const r of vT) {
    const e = em(r.t, r.t);
    if (e) out.push({ t: r.t, fim: r.t, m: r.m, lo: r.m, hi: r.m, u: r.u, ulo: r.u, uhi: r.u, s: e.s, vivo: true });
  }
  for (const r of hT) {
    const e = em(r.t - 3600, r.t);
    if (e) out.push({ t: r.t - 1800, fim: r.t, m: r.m, lo: r.lo, hi: r.hi, u: r.u, ulo: r.ulo, uhi: r.uhi, s: e.s });
  }
  return out.sort((a, b) => a.t - b.t);
}
const linhaDe = P => P.filter(p => p.vivo || !P.some(q => q.vivo && q.t > p.fim - 3600 && q.t <= p.fim));
const noMomento = (P, t) => P.filter(p => p.fim <= t + 120 && p.fim >= t - 4500).sort((a, b) => a.fim - b.fim).pop();
const quandoFoi = p => p.vivo ? `${dm(p.t)}, ${hm(p.t)}` : `${dm(p.fim)}, hora até ${hm(p.fim)}`;
const haQuanto = min => min < 1 ? 'agora' : min < 60 ? `há ${min} min` : `há ${Math.floor(min / 60)} h ${d2(min % 60)}`;
const duracao = s => `${Math.floor(s / 3600)}h${d2(Math.floor(s % 3600 / 60))}`;
const sinal = v => (v > 0.04 ? '+' : v < -0.04 ? '−' : '') + n1(Math.abs(v)) + '°';

function conta(pts) {
  if (!pts.length) return null;
  const porHora = campo => {
    const h = new Map();
    for (const p of pts) { const k = Math.floor(p.t / 3600); if (!h.has(k)) h.set(k, []); h.get(k).push(p[campo]); }
    return media([...h.values()].map(media));
  };
  const pega = f => pts.reduce((a, p) => f(p, a) ? p : a);
  return {
    m: porHora('m'), u: porHora('u'),
    min: pega((p, a) => p.lo < a.lo), max: pega((p, a) => p.hi > a.hi),
    umin: pega((p, a) => p.ulo < a.ulo), umax: pega((p, a) => p.uhi > a.uhi)
  };
}

function sessoes(P) {
  const { ev, rec } = E, out = [];
  ev.forEach((e, i) => {
    if (e.s !== 'com' && e.s !== 'sem') return;
    const ate = e.ate === Infinity ? rec.t : e.ate;
    const dentro = P.filter(p => p.s === e.s && p.t >= e.de && p.fim <= ate);
    const antes = noMomento(P.filter(p => p.fim <= e.de + 120), e.de);
    const base = antes ? antes.m : dentro.length ? dentro[0].m : null;
    if (base == null || !dentro.length) return;
    const pico = Math.max(base, ...dentro.map(p => p.hi));
    const ant = ev[i - 1];
    out.push({
      s: e.s, de: e.de, ate, dur: ate - e.de, base, pico, sub: pico - base,
      valida: ate - e.de >= 2700 && dentro.filter(p => p.vivo).length >= 2 && !!ant && ant.s === 'off' && e.de - ant.de >= 1800
    });
  });
  return out;
}

const planilhaBt = () => `<div class="linha">${chave ? '' : `<a class="botao" href="${PLANILHA}" target="_blank" rel="noopener">Marcar o estado na planilha</a>`}<button class="botao atual">Atualizar agora</button></div>`;
const numeros = a => a.map(x => `<div><b>${x[0]}</b><span>${x[1]}</span></div>`).join('');
const legendaNicho = `<div class="chave">${['off', 'com', 'sem'].map(k => `<span><i style="background:${SOLIDA[k]}"></i>${NOMES[k]}</span>`).join('')}</div>`;

function graficoNicho(cv, pts, x0, x1, campo) {
  const temp = campo === 'm';
  grafico(cv).usar({
    series: [temp ? { pts: pts.map(p => [p.t, p.m]), porTemp: true } : { pts: pts.map(p => [p.t, p.u]), cor: '#7fdcff' }],
    bandas: E.ev.filter(e => e.s !== 'fora').map(e => ({ de: e.de, ate: Math.min(e.ate, x1), cor: FAIXA[e.s] })),
    x0, x1, vao: 2.2 * 3600,
    destaque: [pts[pts.length - 1].t, pts[pts.length - 1][campo]],
    fmtY: v => n0(v) + (temp ? '°' : '%'),
    dica: i => `<i>${sem(pts[i].t)} ${dm(pts[i].t)} · ${pts[i].vivo ? hm(pts[i].t) : 'média da hora'}</i><b>${temp ? n1(pts[i].m) + '°' : n0(pts[i].u) + '%'}</b><i>${NOMES[pts[i].s]}</i>`
  });
}

function nichoAgora(P, corpo) {
  const { ev, local } = E;
  const agora = agoraS();
  const vivos = P.filter(p => p.vivo);
  const u = vivos.length ? vivos[vivos.length - 1] : P[P.length - 1];
  const atual = ev[ev.length - 1];
  const min = Math.max(0, Math.round((agora - u.t) / 60));
  const ref = vivos.filter(p => p.t <= u.t - 1200 && p.t >= u.t - 6000).pop();
  const ritmo = ref ? (u.m - ref.m) / ((u.t - ref.t) / 3600) : null;
  const frase = !local ? 'O termômetro voltou para o quarto' : ritmo == null ? '&nbsp;'
    : Math.abs(ritmo) < .5 ? 'Estável' : `${ritmo > 0 ? 'Subindo' : 'Caindo'} ${n1(Math.abs(ritmo))}° por hora`;
  const linha = linhaDe(P).filter(p => p.t >= agora - 86400);
  const dia = conta(P.filter(p => p.t >= agora - 86400));
  const base = local ? noMomento(P.filter(p => p.fim <= atual.de + 120), atual.de) : null;
  const depois = local && u.t > atual.de;
  const rua = fora ? u.m - fora.agora : null;

  corpo.innerHTML = `${controleHtml()}<div class="duas">
    <div class="heroi">
      <div class="estado"><i class="pulso${!local ? ' fora' : min <= 50 ? '' : ' velho'}"></i><span>Nicho do PS5 · ${haQuanto(min)}</span>
        <button class="redondo atual" aria-label="Atualizar agora"><svg viewBox="0 0 24 24"><path d="M20 5v5h-5"/><path d="M20 10a8 8 0 1 0 .6 5"/></svg></button></div>
      <div class="grande">${n1(u.m).split(',')[0]}<span class="dec">,${n1(u.m).split(',')[1]}</span><sup>°</sup></div>
      <p class="frase">${frase}</p>
      <p class="sub"><span class="chip"><i style="background:${SOLIDA[atual.s]}"></i>${NOMES[atual.s]}</span></p>
      ${local && !depois ? `<p class="nota">A leitura é das ${hm(u.t)}, de antes da troca das ${hm(atual.de)}.</p>` : ''}
    </div>
    <div>
      <div class="grade">
        <div class="bloco"><div class="rot">Desde a troca</div><b>${depois && base ? sinal(u.m - base.m) : '—'}</b><span>${!local ? 'Pausado' : depois && base ? `Era ${n1(base.m)}° às ${hm(atual.de)}` : depois ? `Troca às ${hm(atual.de)}` : 'Aguardando leitura'}</span></div>
        <div class="bloco"><div class="rot">Umidade</div><b>${n0(u.u)}%</b><span>${dia ? `${n0(dia.umin.ulo)}% a ${n0(dia.umax.uhi)}% em 24 h` : ''}</span></div>
        <div class="bloco"><div class="rot">Maior em 24 h</div><b>${dia ? n1(dia.max.hi) + '°' : '—'}</b><span>${dia ? quandoFoi(dia.max) : ''}</span></div>
        <div class="bloco"><div class="rot">Acima da rua</div><b>${rua == null ? '—' : sinal(rua)}</b><span>${rua == null ? 'Buscando' : `Lá fora ${n0(fora.agora)}°`}</span></div>
      </div>
      <div class="cartao"><div class="rot">Últimas 24 horas <small>${dia ? `mín ${n1(dia.min.lo)}° · máx ${n1(dia.max.hi)}°` : ''}</small></div>
        ${linha.length ? '<div class="plot"><canvas class="c1"></canvas><div class="dica"></div></div>' + legendaNicho : '<p class="nota">Sem leitura do nicho nas últimas 24 horas.</p>'}</div>
      ${planilhaBt()}
    </div></div>`;
  if (linha.length) graficoNicho($('.c1', corpo), linha, Math.max(agora - 86400, linha[0].t - 900), Math.max(agora, linha[linha.length - 1].t), 'm');
}

function nichoGraficos(P, corpo) {
  const atual = E.ev.filter(e => e.s !== 'fora').pop();
  const agora = agoraS();
  const de = periodoNicho === -1 ? atual.de : periodoNicho ? agora - 86400 : P[0].t;
  const dentro = P.filter(p => p.t >= de);
  const linha = linhaDe(P).filter(p => p.t >= de);
  const c = conta(dentro);
  const seg = `<div class="seg" id="perNicho" role="group" aria-label="Período">${[[-1, 'Desde a troca'], [1, '24 h'], [0, 'Tudo']].map(x => `<button data-p="${x[0]}" aria-pressed="${x[0] === periodoNicho}">${x[1]}</button>`).join('')}</div>`;
  if (!linha.length) { corpo.innerHTML = seg + '<div class="cartao" style="margin-top:12px"><p class="nota">Ainda não há leitura neste período.</p></div>'; return; }
  const vivos = P.filter(p => p.vivo).slice(-8).reverse();
  corpo.innerHTML = `${seg}
    <div class="cartao" style="margin-top:12px"><div class="rot">Temperatura</div>
      <div class="plot alto"><canvas class="c1"></canvas><div class="dica"></div></div>${legendaNicho}
      <div class="nums">${numeros([[n1(c.m) + '°', 'média'], [n1(c.min.lo) + '°', 'mínima · ' + hm(c.min.t)], [n1(c.max.hi) + '°', 'máxima · ' + hm(c.max.t)], [n1(c.max.hi - c.min.lo) + '°', 'variação']])}</div></div>
    <div class="cartao"><div class="rot">Umidade</div>
      <div class="plot baixo"><canvas class="c2"></canvas><div class="dica"></div></div>
      <div class="nums">${numeros([[n0(c.u) + '%', 'média'], [n0(c.umin.ulo) + '%', 'mínima · ' + hm(c.umin.t)], [n0(c.umax.uhi) + '%', 'máxima · ' + hm(c.umax.t)], [n0(c.umax.uhi - c.umin.ulo) + '%', 'variação']])}</div></div>
    <div class="cartao"><div class="rot">Leituras do nicho</div>
      <div class="rolavel"><table><tr><th>Hora</th><th>Temp.</th><th>Umid.</th><th>Estado</th></tr>${vivos.map(p => `<tr><td>${dm(p.t)} · ${hm(p.t)}</td><td>${p.m.toFixed(2).replace('.', ',')}°</td><td>${n0(p.u)}%</td><td>${CURTO[p.s]}</td></tr>`).join('')}</table></div>
      <div class="linha"><button class="botao" id="csvNicho">Baixar leituras do nicho em CSV</button></div></div>`;
  const x1 = Math.max(agora, linha[linha.length - 1].t);
  const x0 = periodoNicho === -1 ? de : Math.max(de, linha[0].t - 900);
  graficoNicho($('.c1', corpo), linha, x0, x1, 'm');
  graficoNicho($('.c2', corpo), linha, x0, x1, 'u');
}

function nichoEstudo(P, corpo) {
  const { ev } = E;
  const agora = agoraS();
  const S = sessoes(P);
  const com = S.filter(x => x.valida && x.s === 'com'), semV = S.filter(x => x.valida && x.s === 'sem');
  let titulo, texto;
  if (com.length && semV.length) {
    const a = media(com.map(x => x.sub)), b = media(semV.map(x => x.sub)), d = b - a;
    titulo = Math.abs(d) < .5 ? 'Até aqui, sem diferença clara'
      : d > 0 ? `Com ventoinha, o nicho esquenta ${n1(d)}° a menos` : `Com ventoinha, o nicho esquentou ${n1(-d)}° a mais`;
    texto = `Aquecimento médio de <b>${n1(a)}°</b> em ${com.length} ${com.length > 1 ? 'sessões' : 'sessão'} com ventoinha, contra <b>${n1(b)}°</b> em ${semV.length} sem.`
      + (Math.min(com.length, semV.length) < 3 ? ' Com 3 sessões de cada lado o resultado fica mais firme.' : '');
  } else {
    titulo = 'Faltam sessões para comparar';
    texto = `Sessões válidas até agora: <b>${com.length} com ventoinha</b> e <b>${semV.length} sem</b>. Vale a sessão de 45 minutos ou mais que começa com o PS5 desligado há pelo menos meia hora.`;
  }
  const teto = Math.max(1, ...com.concat(semV).map(x => x.sub));
  const barra = (nome, lista, cor) => lista.length
    ? `<div class="cmp"><span>${nome}</span><div class="trilho"><i style="left:0;width:${media(lista.map(x => x.sub)) / teto * 100}%;background:${cor}"></i></div><b>+${n1(media(lista.map(x => x.sub)))}°</b></div>` : '';

  const estados = ['off', 'com', 'sem'].map(k => {
    const tempo = ev.filter(e => e.s === k).reduce((a, e) => a + Math.max(0, Math.min(e.ate, agora) - e.de), 0);
    const c = conta(P.filter(p => p.s === k));
    return tempo ? `<tr><td><span class="ponto" style="background:${SOLIDA[k]}"></span>${CURTO[k]}</td><td>${duracao(tempo)}</td><td>${c ? n1(c.m) + '°' : '—'}</td><td>${c ? n1(c.min.lo) + '°' : '—'}</td><td>${c ? n1(c.max.hi) + '°' : '—'}</td></tr>` : '';
  }).join('');

  const i0 = ev.findIndex(e => e.s !== 'fora');
  let anterior = null;
  const marcos = ev.slice(i0).map(e => {
    const p = noMomento(P.filter(q => q.fim <= e.de + 120), e.de);
    const dif = p && anterior != null ? ` (${sinal(p.m - anterior)})` : '';
    anterior = p ? p.m : null;
    return `<li><span>${dm(e.de)} · ${hm(e.de)} · ${NOMES[e.s]}</span><b>${p ? n1(p.m) + '°' + dif : '—'}</b></li>`;
  }).reverse().join('');

  const linhas = S.slice().reverse().map(x => {
    const f = fora && fora.h.find(p => Math.abs(p[0] - x.de) <= 1800);
    return `<tr><td>${dm(x.de)} · ${hm(x.de)}</td><td>${x.s === 'com' ? 'Com' : 'Sem'}</td><td>${duracao(x.dur)}</td><td>${n1(x.base)}°</td><td>${n1(x.pico)}°</td><td>+${n1(x.sub)}°${x.valida ? '' : ' *'}</td><td>${f ? n0(f[1]) + '°' : ''}</td></tr>`;
  }).join('');

  corpo.innerHTML = `
    <div class="cartao achado" style="margin-top:0"><div class="rot">Resultado</div>
      <h3>${titulo}</h3><p>${texto}</p>
      <div style="margin-top:12px">${barra('Com ventoinha', com, SOLIDA.com)}${barra('Sem ventoinha', semV, SOLIDA.sem)}</div></div>
    <div class="cartao"><div class="rot">Estado por estado</div>
      <table><tr><th>Estado</th><th>Tempo</th><th>Média</th><th>Mín.</th><th>Máx.</th></tr>${estados}</table></div>
    <div class="cartao"><div class="rot">Marcos <small>temperatura na hora da troca</small></div>
      <ul class="lista" style="margin-top:0">${marcos}</ul></div>
    ${S.length ? `<div class="cartao"><div class="rot">Sessões</div><div class="rolavel"><table>
      <tr><th>Início</th><th>Ventoinha</th><th>Duração</th><th>Largada</th><th>Pico</th><th>Subiu</th><th>Lá fora</th></tr>${linhas}</table></div>
      ${S.some(x => !x.valida) ? '<p class="nota">* Fora da comparação: curta demais ou começou sem meia hora de PS5 desligado antes.</p>' : ''}</div>` : ''}
    ${planilhaBt()}`;
}

function telaNicho() {
  const { ev, local } = E;
  if (!ev.some(e => e.s !== 'fora')) {
    $('#nSeg').hidden = true;
    $('#nEstado').textContent = 'aguardando o início';
    $('#nCorpo').innerHTML = `
      <div class="cartao achado"><div class="rot">Estudo pronto</div>
        <h3>A ventoinha resolve o calor do nicho?</h3>
        <p>Tudo montado. O estudo começa sozinho quando o primeiro estado do PS5 for marcado, e as leituras feitas no nicho ficam fora das contas do quarto.</p>
        <ol class="passos">
          <li><span>Ponha o termômetro no nicho, <b>sempre no mesmo lugar</b>, fora do vento direto da ventoinha e sem encostar no PS5.</span></li>
          <li><span>Marque o estado na planilha e <b>troque toda vez</b> que ligar, desligar ou mexer na ventoinha.</span></li>
          <li><span>Deixe o PS5 <b>desligado por meia hora</b> antes de cada sessão e jogue <b>45 minutos ou mais</b>.</span></li>
          <li><span>O ideal são <b>3 sessões com ventoinha e 3 sem</b>, com jogos de peso parecido.</span></li>
        </ol>${planilhaBt()}</div>`;
    return;
  }
  const P = pontosNicho();
  $('#nSeg').hidden = false;
  $('#nEstado').textContent = local ? 'em andamento' : 'pausado';
  $$('#nSeg button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.v === vistaNicho)));
  if (!P.length) { $('#nCorpo').innerHTML = `<div class="cartao" style="margin-top:12px"><p class="nota">Aguardando as primeiras leituras dentro do nicho.</p>${planilhaBt()}</div>`; return; }
  ({ agora: nichoAgora, graficos: nichoGraficos, estudo: nichoEstudo })[vistaNicho](P, $('#nCorpo'));
}

function baixarCsvNicho() {
  const linhas = ['data_hora_brasilia;temperatura_c;umidade_pct;estado'];
  for (const p of linhaDe(pontosNicho())) {
    const d = loc(p.t).toISOString();
    linhas.push([d.slice(0, 10) + ' ' + d.slice(11, 16), n1(p.m), n0(p.u), NOMES[p.s]].join(';'));
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob(['\ufeff' + linhas.join('\r\n')], { type: 'text/csv' }));
  a.download = 'termometro-nicho.csv';
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

/* ---------- botões de local e estado ---------- */
function controleHtml() {
  if (!chave || !E) return '';
  const atual = E.ev.length ? E.ev[E.ev.length - 1].s : 'fora';
  const bt = (k, nome) => `<button data-est="${k}" aria-pressed="${k === atual}"${gravando ? ' disabled' : ''}>${nome}</button>`;
  return `<div class="cartao controle"><div class="rot">Onde está o termômetro <small>${gravando ? 'gravando…' : 'toque para mudar'}</small></div>
    <div class="seg">${bt('fora', 'No quarto')}</div>
    <p class="nota">No nicho, com o PS5:</p>
    <div class="seg">${bt('off', 'Desligado')}${bt('com', 'Com ventoinha')}${bt('sem', 'Sem ventoinha')}</div></div>`;
}

function pintarControle() {
  $('#controle').innerHTML = controleHtml();
}

async function marcar(estado) {
  if (gravando || !chave || (E.ev.length && E.ev[E.ev.length - 1].s === estado)) return;
  gravando = true;
  pintarControle();
  repintar();
  let r = null;
  try {
    r = await fetch(API, { method: 'POST', credentials: 'omit', body: JSON.stringify({ chave, estado }) }).then(x => x.json());
  } catch (e) {}
  if (r && r.ok) await buscar();
  gravando = false;
  pintarControle();
  repintar();
  aviso(!r ? 'Não consegui gravar. Tente de novo.' : !r.ok ? 'Chave recusada. Ative os botões de novo.'
    : estado === 'fora' ? 'Marcado no quarto. A leitura do quarto volta a contar em 30 minutos.'
    : `Marcado: ${NOMES[estado]}.`);
}

function ativar(texto) {
  const m = /chave=([0-9a-f]{64})/.exec(texto || '');
  if (!m) return false;
  chave = m[1];
  try { localStorage.setItem('termometro_chave', chave); } catch (e) {}
  return true;
}

// o link de ativação traz a chave depois do #
function lerLink() {
  if (!location.hash.startsWith('#chave=')) return;
  const ok = ativar(location.hash);
  history.replaceState(null, '', location.pathname + '#agora');
  if (E) { pintarControle(); mostrar(); }
  if (ok) aviso('Botões ativados neste aparelho.');
}

/* ---------- navegação e carga ---------- */
const TELAS = { agora: telaAgora, historico: telaHistorico, mapas: telaMapas, descobertas: telaDescobertas, nicho: telaNicho };

function telaAtual() {
  const t = location.hash.slice(1);
  return TELAS[t] ? t : 'agora';
}
function mostrar() {
  const t = telaAtual();
  $$('.tela').forEach(s => s.classList.toggle('ativa', s.id === t));
  $$('nav button').forEach(b => b.dataset.tela === t ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'));
  window.scrollTo(0, 0);
  if (E) TELAS[t]();
}
function repintar() {
  if (E) TELAS[telaAtual()]();
}

function usar(d) {
  if (!d || !d.hist || !d.hist.length) return;
  if (E && E.gerado >= d.gerado) return;
  E = preparar(d);
  E.gerado = d.gerado;
  pintarFundo(E.ult.m, hora(agoraS()));
  pintarControle();
  repintar();
}

async function buscar() {
  ultimaBusca = Date.now();
  try {
    const d = await fetch(API, { credentials: 'omit' }).then(r => r.json());
    usar(d);
    try { localStorage.setItem('termometro', JSON.stringify(d)); } catch (e) {}
  } catch (e) {}
}
let tAviso;
function aviso(txt) {
  const a = $('#aviso');
  a.textContent = txt;
  a.classList.add('on');
  clearTimeout(tAviso);
  tAviso = setTimeout(() => a.classList.remove('on'), 5000);
}

let ocupado = false;
async function atualizar() {
  if (ocupado) return;
  ocupado = true;
  $$('.atual, #atualizar').forEach(b => b.classList.add('girando'));
  const antes = E ? E.rec.t : 0;
  let r = null;
  try { r = await fetch(API + '?pedir=1', { credentials: 'omit' }).then(x => x.json()); } catch (e) {}
  await Promise.all([buscar(), buscarFora()]);
  const chegou = () => E && E.rec.t > antes;
  const nova = () => `Leitura nova${E.local ? ' do nicho' : ''}: ${n1(E.rec.m)}° às ${hm(E.rec.t)}`;
  if (chegou()) aviso(nova());
  else if (r && r.ouvindo) {
    aviso('Leitura pedida ao termômetro. Chega em até 2 minutos.');
    for (let i = 0; i < 9 && !chegou(); i++) { await new Promise(ok => setTimeout(ok, 15000)); await buscar(); }
    aviso(chegou() ? nova() : 'O termômetro não respondeu agora. A leitura automática continua.');
  } else if (E) {
    const prox = hm(E.rec.t + Math.ceil((agoraS() - E.rec.t + 60) / 1800) * 1800);
    aviso(agoraS() - E.rec.t > 2400
      ? `A última leitura é das ${hm(E.rec.t)}. Depois dela alguma falhou; a próxima tentativa é por volta das ${prox}.`
      : `Tudo em dia. A última leitura é das ${hm(E.rec.t)}; a próxima sai por volta das ${prox}.`);
  }
  else aviso('Não consegui buscar os dados agora.');
  $$('.atual, #atualizar').forEach(b => b.classList.remove('girando'));
  ocupado = false;
}

async function buscarFora() {
  try {
    const j = await fetch(FORA).then(r => r.json());
    fora = { agora: j.current.temperature_2m, h: j.hourly.time.map((t, i) => [t, j.hourly.temperature_2m[i]]).filter(p => p[1] != null) };
    blocoFora();
    if (E && telaAtual() !== 'agora') repintar();
  } catch (e) {
    $('#sFora').textContent = 'Indisponível';
  }
}

function iniciar() {
  $('#versao').textContent = 'v' + VERSAO;
  graf.g24 = grafico($('#g24'));
  graf.gT = grafico($('#gT'));
  graf.gU = grafico($('#gU'));

  $$('nav button').forEach(b => b.onclick = () => { location.hash = b.dataset.tela; });
  $$('#periodo button').forEach(b => b.onclick = () => { periodo = +b.dataset.p; telaHistorico(); });
  $$('#modoMapa button').forEach(b => b.onclick = () => { modoMapa = b.dataset.m; telaMapas(); });
  $('#maisDias').onclick = () => { qtdDias += 30; telaHistorico(); };
  $('#csv').onclick = baixarCsv;
  $('#atualizar').onclick = atualizar;
  $('#verNicho').onclick = () => { location.hash = 'nicho'; };
  $$('#nSeg button').forEach(b => b.onclick = () => { vistaNicho = b.dataset.v; telaNicho(); });
  $('#nCorpo').addEventListener('click', e => {
    if (e.target.closest('.atual')) return atualizar();
    if (e.target.closest('#csvNicho')) return baixarCsvNicho();
    const b = e.target.closest('#perNicho button');
    if (b) { periodoNicho = +b.dataset.p; telaNicho(); }
  });
  addEventListener('hashchange', () => { if (location.hash.startsWith('#chave=')) lerLink(); else mostrar(); });
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-est]');
    if (b) marcar(b.dataset.est);
  });
  $('#ativar').onclick = () => { $('#formAtivar').hidden = !$('#formAtivar').hidden; };
  $('#linkAtivar').oninput = e => {
    if (!ativar(e.target.value)) return;
    e.target.value = '';
    $('#formAtivar').hidden = true;
    pintarControle();
    repintar();
    aviso('Botões ativados neste aparelho.');
  };
  addEventListener('load', () => setTimeout(() => scrollTo(0, 0), 60));
  let espera;
  addEventListener('resize', () => { clearTimeout(espera); espera = setTimeout(repintar, 150); });
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && Date.now() - ultimaBusca > 120000) { buscar(); buscarFora(); }
  });
  setInterval(estado, 30000);
  setInterval(() => { if (!document.hidden) { buscar(); buscarFora(); } }, 300000);

  lerLink();
  mostrar();
  try { usar(JSON.parse(localStorage.getItem('termometro'))); } catch (e) {}
  fetch('dados.json').then(r => r.json()).then(usar).catch(() => {});
  buscar();
  buscarFora();
}

iniciar();
})();
