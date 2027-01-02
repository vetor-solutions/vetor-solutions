(() => {
const VERSAO = '1.3.1';
const API = 'https://vetor-postos-nova-alianca.vetorsolutions.workers.dev';
const COMB = {
  G: { nome: 'Gasolina comum', curto: 'Comum', min: 4, max: 9 },
  A: { nome: 'Gasolina aditivada', curto: 'Aditivada', min: 4, max: 9.5 },
  P: { nome: 'Gasolina Podium', curto: 'Podium', min: 5, max: 14 },
  E: { nome: 'Etanol', curto: 'Etanol', min: 2.5, max: 7 },
  S: { nome: 'Diesel S10', curto: 'Diesel S10', min: 4.5, max: 10 },
  D: { nome: 'Diesel S500', curto: 'Diesel S500', min: 4.5, max: 10 },
  N: { nome: 'GNV', curto: 'GNV', min: 2.5, max: 9 }
};
const ORDEM = Object.keys(COMB);
const BAND = { S: ['Shell', 'marcas/shell.webp'], P: ['Petrobras', 'marcas/petrobras.svg'], I: ['Ipiranga', 'marcas/ipiranga.webp'], A: ['Ale', 'marcas/ale.webp'], N: ['Nexta'], T: ['Potencial'], R: ['Ruff'], B: ['Sem bandeira'], C: ['Ciapetro'], U: ['Taurus'], O: ['Outra'] };
const $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)];
const esc = t => String(t ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const din = v => v.toFixed(2).replace('.', ',');
const hoje = () => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), d.getDate()); };
const dia = s => { const [a, m, d] = s.split('-').map(Number); return new Date(a, m - 1, d); };
const idade = s => Math.round((hoje() - dia(s)) / 864e5);
const dm = s => s.slice(8, 10) + '/' + s.slice(5, 7);
const iso = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const guarda = { ler(k, p) { try { return JSON.parse(localStorage.getItem('na-' + k)) ?? p; } catch { return p; } }, por(k, v) { try { localStorage.setItem('na-' + k, JSON.stringify(v)); } catch {} } };
const ico = {
  rota: '<svg class="i" viewBox="0 0 24 24"><path d="M12 21s-6.5-6-6.5-11a6.5 6.5 0 0 1 13 0c0 5-6.5 11-6.5 11Z"/><circle cx="12" cy="10" r="2.2"/></svg>',
  volta: '<svg class="i" viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg>',
  vai: '<svg class="i" viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg>',
  bomba: '<svg class="i" viewBox="0 0 24 24"><path d="M5 21V5a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v16M3.5 21h13M8 7h4v4H8zM15 12h1.5a1.5 1.5 0 0 1 1.5 1.5V17a1.5 1.5 0 0 0 3 0V9l-3-3"/></svg>',
  gmaps: '<svg class="m gm" viewBox="0 0 24 24"><path d="M19.527 4.799c1.212 2.608.937 5.678-.405 8.173-1.101 2.047-2.744 3.74-4.098 5.614-.619.858-1.244 1.75-1.669 2.727-.141.325-.263.658-.383.992-.121.333-.224.673-.34 1.008-.109.314-.236.684-.627.687h-.007c-.466-.001-.579-.53-.695-.887-.284-.874-.581-1.713-1.019-2.525-.51-.944-1.145-1.817-1.79-2.671L19.527 4.799zM8.545 7.705l-3.959 4.707c.724 1.54 1.821 2.863 2.871 4.18.247.31.494.622.737.936l4.984-5.925-.029.01c-1.741.601-3.691-.291-4.392-1.987a3.377 3.377 0 0 1-.209-.716c-.063-.437-.077-.761-.004-1.198l.001-.007zM5.492 3.149l-.003.004c-1.947 2.466-2.281 5.88-1.117 8.77l4.785-5.689-.058-.05-3.607-3.035zM14.661.436l-3.838 4.563a.295.295 0 0 1 .027-.01c1.6-.551 3.403.15 4.22 1.626.176.319.323.683.377 1.045.068.446.085.773.012 1.22l-.003.016 3.836-4.561A8.382 8.382 0 0 0 14.67.439l-.009-.003zM9.466 5.868L14.162.285l-.047-.012A8.31 8.31 0 0 0 11.986 0a8.439 8.439 0 0 0-6.169 2.766l-.016.018 3.665 3.084z"/></svg>',
  waze: '<svg class="m wz" viewBox="0 0 24 24"><path d="M13.218 0C9.915 0 6.835 1.49 4.723 4.148c-1.515 1.913-2.31 4.272-2.31 6.706v1.739c0 .894-.62 1.738-1.862 1.813-.298.025-.547.224-.547.522-.05.82.82 2.31 2.012 3.502.82.844 1.788 1.515 2.832 2.036a3 3 0 0 0 2.955 3.528 2.966 2.966 0 0 0 2.931-2.385h2.509c.323 1.689 2.086 2.856 3.974 2.21 1.64-.546 2.36-2.409 1.763-3.924a12.84 12.84 0 0 0 1.838-1.465 10.73 10.73 0 0 0 3.18-7.65c0-2.882-1.118-5.589-3.155-7.625A10.899 10.899 0 0 0 13.218 0zm0 1.217c2.558 0 4.967.994 6.78 2.807a9.525 9.525 0 0 1 2.807 6.78A9.526 9.526 0 0 1 20 17.585a9.647 9.647 0 0 1-6.78 2.807h-2.46a3.008 3.008 0 0 0-2.93-2.41 3.03 3.03 0 0 0-2.534 1.367v.024a8.945 8.945 0 0 1-2.41-1.788c-.844-.844-1.316-1.614-1.515-2.11a2.858 2.858 0 0 0 1.441-.846 2.959 2.959 0 0 0 .795-2.036v-1.789c0-2.11.696-4.197 2.012-5.861 1.863-2.385 4.62-3.726 7.6-3.726zm-2.41 5.986a1.192 1.192 0 0 0-1.191 1.192 1.192 1.192 0 0 0 1.192 1.193A1.192 1.192 0 0 0 12 8.395a1.192 1.192 0 0 0-1.192-1.192zm7.204 0a1.192 1.192 0 0 0-1.192 1.192 1.192 1.192 0 0 0 1.192 1.193 1.192 1.192 0 0 0 1.192-1.193 1.192 1.192 0 0 0-1.192-1.192zm-7.377 4.769a.596.596 0 0 0-.546.845 4.813 4.813 0 0 0 4.346 2.757 4.77 4.77 0 0 0 4.347-2.757.596.596 0 0 0-.547-.845h-.025a.561.561 0 0 0-.521.348 3.59 3.59 0 0 1-3.254 2.061 3.591 3.591 0 0 1-3.254-2.061.64.64 0 0 0-.546-.348z"/></svg>'
};

const postos = new Map(), cidades = [...BASE.cidades];
for (const [id, nome, end, c, band, lat, lon, comb, rede, reg, novo] of BASE.postos)
  postos.set(id, { id, nome, end, cidade: cidades[c], band, lat, lon, comb, rede: !!rede, reg, novo, precos: {}, fonte: 'anp' });
for (const [id, [d, ...v]] of Object.entries(BASE.precos))
  ['G', 'A', 'E', 'S', 'D'].forEach((k, i) => { if (v[i]) postos.get(id).precos[k] = { v: v[i], d, f: 'anp' }; });

const S = { comb: guarda.ler('comb', 'G'), cidade: guarda.ler('cidade', 'Varginha'), ordem: 'preco', soRede: false, pos: null, sel: null, modo: 'aberto' };
if (!COMB[S.comb]) S.comb = 'G';

function juntaPosto(p) {
  if (postos.has(p.id)) return;
  if (!cidades.includes(p.cidade)) cidades.push(p.cidade);
  postos.set(p.id, { ...p, rede: false, precos: {}, fonte: 'motorista' });
}
function juntaPreco(x) {
  const p = postos.get(x.posto); if (!p || !COMB[x.comb]) return;
  const a = p.precos[x.comb];
  if (!a || x.d >= a.d) p.precos[x.comb] = { v: x.v, d: x.d, f: 'motorista' };
  if (!p.comb.includes(x.comb)) p.comb = ORDEM.filter(k => k === x.comb || p.comb.includes(k)).join('');
}
function junta(d) { (d.postos || []).forEach(juntaPosto); (d.precos || []).sort((a, b) => a.d < b.d ? -1 : 1).forEach(juntaPreco); }
junta(guarda.ler('meus', { postos: [], precos: [] }));

async function busca() {
  try {
    const r = await fetch(API + '/dados', { signal: AbortSignal.timeout(6000) });
    if (r.ok) { junta(await r.json()); montaCidades(); if (tela !== 'cadastrar') desenha(); }
  } catch {}
}

const vis = () => S.modo === 'rede' ? [...postos.values()].filter(p => p.rede) : [...postos.values()];
const rad = g => g * Math.PI / 180;
function km(a, b, c, d) { const x = Math.sin(rad(c - a) / 2) ** 2 + Math.cos(rad(a)) * Math.cos(rad(c)) * Math.sin(rad(d - b) / 2) ** 2; return 12742 * Math.asin(Math.sqrt(x)); }
const longe = p => S.pos && p.lat ? km(S.pos[0], S.pos[1], p.lat, p.lon) : null;
const kmTxt = n => n < 10 ? n.toFixed(1).replace('.', ',') + ' km' : Math.round(n) + ' km';
function centro(c) { const l = vis().filter(p => p.cidade === c && p.lat); return l.length ? [l.reduce((s, p) => s + p.lat, 0) / l.length, l.reduce((s, p) => s + p.lon, 0) / l.length] : null; }
const todas = () => S.cidade === '*';
const lugar = () => todas() ? 'na região' : 'em ' + S.cidade;
const bairro = p => { const t = p.end.split(', '); const b = t[t.length - 1]; return t.length > 1 && !/^\d|^km|^BR|^s\/n/.test(b) ? b : t[0]; };
const onde = p => bairro(p) + (todas() ? ', ' + p.cidade : '');
const podiumOk = p => BASE.podium.includes(p.id);
const ehPodium = p => p.comb.includes('P') && p.band === 'P';

function lista(k = S.comb, c = S.cidade) {
  const l = vis().filter(p => p.comb.includes(k) && (c === '*' || p.cidade === c));
  const vale = p => p.precos[k] && (k !== 'P' || p.band === 'P');
  const com = l.filter(vale).sort((a, b) => a.precos[k].v - b.precos[k].v || a.nome.localeCompare(b.nome));
  const sem = l.filter(p => !vale(p));
  sem.sort((a, b) => k === 'P' ? (podiumOk(b) - podiumOk(a)) || (ehPodium(b) - ehPodium(a)) : (b.rede - a.rede) || (!!a.novo - !!b.novo) || a.nome.localeCompare(b.nome));
  return { com, sem };
}
const selo = p => p.rede ? '<span class="selo rede"><img src="simbolo.svg" alt="Rede Nova Aliança" width="34" height="34"></span>'
  : BAND[p.band]?.[1] ? `<span class="selo"><img src="${BAND[p.band][1]}" alt="${BAND[p.band][0]}" width="34" height="34"></span>`
  : `<span class="selo vazio" title="${esc(BAND[p.band]?.[0] || '')}">${ico.bomba}</span>`;
const quem = x => (x.f === 'anp' ? 'ANP, ' : 'motorista, ') + dm(x.d);
const velho = x => idade(x.d) > 14;
const preco = (v, c = '') => `<b class="preco ${c}"><small>R$</small>${din(v)}</b>`;
function situacao(p, k) {
  if (p.novo && !Object.keys(p.precos).length) return 'Posto novo, confirme se já abriu';
  if (k !== 'P') return '';
  if (podiumOk(p)) return 'Podium confirmada pela Petrobras';
  return ehPodium(p) ? 'Premium no registro da ANP, confirme antes' : 'Gasolina premium de outra marca';
}

/* anel */
const ANG = { G: -131, A: -79.6, P: -28.1, E: 23.3, S: 74.7, D: 126.1, N: 177.6 };
const RA = { cx: 310, cy: 306, r: 236, rl: 306 };
const ponto = (g, r) => [RA.cx + r * Math.cos(rad(g)), RA.cy + r * Math.sin(rad(g))];
function trilho(k) {
  const g = ANG[k], baixo = g > 45 && g < 150, r = baixo ? RA.rl + 19 : RA.rl, a = baixo ? g + 27 : g - 27, b = baixo ? g - 27 : g + 27;
  const [x1, y1] = ponto(a, r), [x2, y2] = ponto(b, r);
  return `M${x1.toFixed(1)} ${y1.toFixed(1)}A${r} ${r} 0 0 ${baixo ? 0 : 1} ${x2.toFixed(1)} ${y2.toFixed(1)}`;
}
function fatia(k) {
  const g = ANG[k], [a, b] = ponto(g - 25, 188), [c, d] = ponto(g + 25, 188), [e, f] = ponto(g + 25, 346), [h, i] = ponto(g - 25, 346);
  return `M${a} ${b}A188 188 0 0 1 ${c} ${d}L${e} ${f}A346 346 0 0 0 ${h} ${i}Z`;
}
const ESTRELA = 'M15-77Q4-15 8-4 19-1 51 0 17 2 7 6-1 21-13 78-8 21-8 5-23 0-66-6-16-7-6-9 2-29 15-77Z';
function anel() {
  return `<svg id="anel" viewBox="-36 -40 692 692" role="radiogroup" aria-label="Combustível">
  <defs><filter id="sb" x="-60%" y="-60%" width="220%" height="220%"><feDropShadow dx="-3" dy="4" stdDeviation="4" flood-color="#15173f" flood-opacity=".55"/></filter>${ORDEM.map(k => `<path id="t${k}" d="${trilho(k)}"/>`).join('')}</defs>
  <path d="M442.4 102.8A246.7 246.7 0 1 0 442.4 509A227.7 227.7 0 1 1 442.4 102.8Z" fill="#ED3237"/>
  <path d="M220.6 135.6A213.9 213.9 0 1 1 220.6 476.8A196.55 196.55 0 1 0 220.6 135.6Z" fill="#3E4095"/>
  ${ORDEM.map(k => `<g class="op" role="radio" tabindex="${k === S.comb ? 0 : -1}" aria-checked="${k === S.comb}" aria-label="${COMB[k].nome}" data-comb="${k}"><path class="fatia" d="${fatia(k)}"/><text text-anchor="middle"><textPath href="#t${k}" startOffset="50%">${COMB[k].curto}</textPath></text></g>`).join('')}
  <g id="estrela"><path d="${ESTRELA}" fill="#fff" filter="url(#sb)"/><circle r="46" fill="transparent"/></g></svg>`;
}
let angulo = ANG[S.comb], giro = 0;
function poeEstrela(g) { angulo = g; const [x, y] = ponto(g, RA.r); $('#estrela')?.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(.86)`); }
function levaEstrela(k) {
  cancelAnimationFrame(giro);
  const de = angulo; let d = ((ANG[k] - de) % 360 + 540) % 360 - 180;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return poeEstrela(ANG[k]);
  const t0 = performance.now(), dur = 260 + Math.abs(d) * 2.4;
  const f = t => { const u = Math.min(1, (t - t0) / dur); poeEstrela(de + d * (1 - (1 - u) ** 3)); if (u < 1) giro = requestAnimationFrame(f); };
  giro = requestAnimationFrame(f);
}
function escolhe(k, foco) {
  S.comb = k; guarda.por('comb', k);
  $$('#anel .op').forEach(o => { const s = o.dataset.comb === k; o.setAttribute('aria-checked', s); o.tabIndex = s ? 0 : -1; if (s && foco) o.focus(); });
  levaEstrela(k); miolo(); painel();
}
function ligaAnel() {
  const svg = $('#anel'), est = $('#estrela'); let arr = false;
  const ang = e => { const r = svg.getBoundingClientRect(), k = 692 / r.width; return Math.atan2((e.clientY - r.top) * k - 40 - RA.cy, (e.clientX - r.left) * k - 36 - RA.cx) * 180 / Math.PI; };
  const perto = g => ORDEM.reduce((m, k) => { const d = Math.abs(((g - ANG[k]) % 360 + 540) % 360 - 180); return d < m[0] ? [d, k] : m; }, [999])[1];
  est.addEventListener('pointerdown', e => { arr = true; cancelAnimationFrame(giro); est.setPointerCapture(e.pointerId); e.preventDefault(); });
  est.addEventListener('pointermove', e => { if (!arr) return; const g = ang(e); poeEstrela(g); const k = perto(g); if (k !== S.comb) { S.comb = k; $$('#anel .op').forEach(o => o.setAttribute('aria-checked', o.dataset.comb === k)); miolo(); } });
  const solta = () => { if (arr) { arr = false; escolhe(S.comb); } };
  est.addEventListener('pointerup', solta); est.addEventListener('pointercancel', solta);
  svg.addEventListener('click', e => { const o = e.target.closest('.op'); if (o) escolhe(o.dataset.comb); });
  svg.addEventListener('keydown', e => {
    const n = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (n) { e.preventDefault(); escolhe(ORDEM[(ORDEM.indexOf(S.comb) + n + 7) % 7], true); }
  });
}
function miolo() {
  const { com, sem } = lista(), m = $('#miolo'), k = S.comb; if (!m) return;
  if (com.length) {
    const p = com[0], x = p.precos[k];
    m.innerHTML = `<p><b>${COMB[k].nome}</b><br>menor preço ${esc(lugar())}</p>${preco(x.v)}<a href="#posto-${esc(p.id)}"><strong>${esc(p.nome)}</strong><span>${esc(onde(p))}</span><small>${quem(x)}</small></a>`;
  } else if (sem.length) {
    const n = k === 'P' && sem.some(ehPodium) ? sem.filter(ehPodium).length : sem.length;
    m.innerHTML = `<p><b>${COMB[k].nome}</b><br>${esc(lugar())}</p><b class="preco conta">${n}</b><a href="#precos"><strong>${n > 1 ? 'postos vendem' : 'posto vende'}</strong><small>${k === 'P' ? 'A ANP não pesquisa o preço da Podium' : 'Ninguém informou o preço ainda'}</small></a>`;
  } else m.innerHTML = `<p>${COMB[k].nome}</p><strong class="nada">Nenhum posto cadastrado ${esc(lugar())}</strong><button type="button" class="link" data-acao="todas">Ver em toda a região</button>`;
}
function linha(p, k, menor, cls = '') {
  const x = p.precos[k], d = longe(p), dif = x && menor ? x.v - menor : 0;
  return `<a class="linha ${cls} ${S.sel === p.id ? 'sel' : ''}" href="#posto-${esc(p.id)}">${selo(p)}
  <span class="txt"><strong>${esc(p.nome)}</strong><span>${esc(onde(p))}${d != null ? ' · ' + kmTxt(d) : ''}</span>${x ? `<small class="${velho(x) ? 'velho' : ''}">${quem(x)}${velho(x) ? ', pode ter mudado' : ''}</small>` : situacao(p, k) ? `<small>${situacao(p, k)}</small>` : ''}</span>
  ${x ? `<span class="val">${preco(x.v)}${menor ? `<small>${dif < .005 ? 'menor preço' : '+ ' + din(dif)}</small>` : ''}</span>` : '<span class="val sem">sem preço</span>'}</a>`;
}
function vizinha(k) {
  const c0 = S.pos || centro(S.cidade); if (!c0) return null;
  return cidades.filter(c => c !== S.cidade).map(c => { const l = lista(k, c).com, m = centro(c); return l.length && m ? { c, p: l[0], d: km(c0[0], c0[1], m[0], m[1]) } : null; }).filter(Boolean).sort((a, b) => a.d - b.d)[0];
}
function alcool() {
  const g = lista('G').com[0], e = lista('E').com[0]; if (!g || !e) return '';
  const r = e.precos.E.v / g.precos.G.v;
  const t = r < .685 ? 'O etanol compensa' : r > .715 ? 'A gasolina compensa' : 'Etanol e gasolina empatam';
  return `<p class="alcool"><b>${t} ${esc(lugar())}.</b> O litro mais barato do etanol custa ${Math.round(r * 100)}% do da gasolina. Abaixo de 70%, costuma valer o etanol.</p>`;
}
function painel() {
  const e = $('#painel'); if (!e) return;
  const k = S.comb, { com, sem } = lista(), menor = com[0]?.precos[k].v;
  const rede = com.find(p => p.rede), redeSem = sem.find(p => p.rede), topo = com.slice(0, 4);
  let h = '';
  if (com.length) {
    h = `<h2>Mais baratos ${esc(lugar())}</h2><div class="lst">${topo.map(p => linha(p, k, menor)).join('')}</div>`;
    if (!topo.includes(rede) && (rede || redeSem)) h += `<h3>${S.modo === 'rede' ? 'Também na rede' : 'Na rede Nova Aliança'}</h3><div class="lst">${linha(rede || redeSem, k, rede && menor)}</div>`;
  } else if (sem.length) {
    h = `<h2>${k === 'P' ? 'Onde tem Podium' : 'Quem vende'} ${esc(lugar())}</h2><div class="lst">${sem.slice(0, 4).map(p => linha(p, k)).join('')}</div>`;
    const v = k !== 'P' && !todas() && vizinha(k);
    if (v) h += `<h3>Com preço mais perto: ${esc(v.c)}, a ${kmTxt(v.d)}</h3><div class="lst">${linha(v.p, k)}</div>`;
    if (k === 'P' && !todas()) h += `<button type="button" class="link" data-acao="todas">Ver Podium em toda a região</button>`;
  } else {
    const c0 = centro(S.cidade), l = lista(k, '*').sem.filter(p => p.lat && c0 && (k !== 'P' || ehPodium(p))).sort((a, b) => km(c0[0], c0[1], a.lat, a.lon) - km(c0[0], c0[1], b.lat, b.lon)).slice(0, 4);
    h = `<h2>${COMB[k].curto} mais perto de ${esc(S.cidade)}</h2><div class="lst">${l.map(p => linha(p, k).replace(esc(onde(p)), esc(onde(p) + ', ' + p.cidade + ' · ' + kmTxt(km(c0[0], c0[1], p.lat, p.lon))))).join('')}</div>`;
  }
  const n = com.length + sem.length;
  if (n) h += `<a class="bt claro" href="#precos">${n > 1 ? `Ver os ${n} postos` : 'Ver na lista'}</a>`;
  e.innerHTML = h + (['G', 'A', 'E'].includes(k) ? alcool() : '') + `<button type="button" class="link so-inst" data-acao="instalar">Pôr o app na tela inicial</button>`;
}

/* telas */
let tela = '', mapa = null, camada = null;
const T = {
  abastecer() {
    $('#tela').innerHTML = `<section class="casa"><h1 class="so-leitor">Onde abastecer</h1><div class="palco"><div class="roda">${anel()}<div id="miolo" aria-live="polite"></div></div></div><div class="azul" id="painel"></div></section>`;
    ligaAnel(); poeEstrela(ANG[S.comb]); miolo(); painel();
  },
  precos() {
    $('#tela').innerHTML = `<section class="dois"><div class="col"><div class="filtros">${seletor()}<div class="sub"><label class="liga so-aberto"><input type="checkbox" id="sorede" ${S.soRede ? 'checked' : ''}><i></i>Só Nova Aliança</label><button type="button" class="ordem" data-acao="ordem">${S.ordem === 'preco' ? 'Menor preço' : 'Mais perto'}</button></div></div><div id="lista"></div></div><div class="col ficha" id="ficha"></div></section>`;
    const l = lista(); listaCheia(); if (larga()) { ficha($('#ficha'), postos.get(S.sel) || l.com[0] || l.sem[0]); $('#lista .sel')?.scrollIntoView({ block: 'nearest' }); }
  },
  mapa() {
    $('#tela').innerHTML = `<section class="mapa"><div class="filtros">${seletor()}</div><div id="mp"></div></section>`;
    abreMapa();
  },
  cadastrar(id) { S.modo === 'rede' ? location.replace('#precos') : cadastro(id); },
  posto(id) {
    const p = postos.get(id); if (!p || (S.modo === 'rede' && !p.rede)) return location.replace('#precos');
    S.sel = id;
    if (larga()) { T.precos(); return; }
    $('#tela').innerHTML = `<section class="ficha so"><button type="button" class="volta" data-acao="volta">${ico.volta}Voltar</button><div id="ficha"></div></section>`;
    ficha($('#ficha'), p);
  }
};
const larga = () => matchMedia('(min-width: 900px)').matches;
const seletor = () => `<div class="combs" role="group" aria-label="Combustível">${ORDEM.map(k => `<button type="button" data-comb="${k}" aria-pressed="${k === S.comb}">${COMB[k].curto}</button>`).join('')}</div>`;
function listaCheia() {
  const k = S.comb; let { com, sem } = lista(); const menor = com[0]?.precos[k].v;
  if (S.soRede) { com = com.filter(p => p.rede); sem = sem.filter(p => p.rede); }
  if (S.ordem === 'perto' && S.pos) { const f = (a, b) => (longe(a) ?? 1e4) - (longe(b) ?? 1e4); com.sort(f); sem.sort(f); }
  let h = '';
  if (com.length) h += `<h2>${com.length} com preço ${esc(lugar())}</h2><div class="lst">${com.map(p => linha(p, k, menor)).join('')}</div>`;
  if (sem.length) h += `<h2>${k === 'P' ? 'Gasolina premium ' + esc(lugar()) : sem.length + (sem.length > 1 ? ' vendem' : ' vende') + ', sem preço informado'}</h2><div class="lst">${sem.map(p => linha(p, k)).join('')}</div>`;
  if (!h) h = `<div class="vazia"><p>${S.soRede ? 'Nenhum posto da rede' : 'Nenhum posto'} com ${COMB[k].nome.toLowerCase()} ${esc(lugar())} no cadastro.</p><button type="button" class="bt" data-acao="todas">Ver em toda a região</button></div>`;
  $('#lista').innerHTML = h;
}
function totem(p) {
  const nova = p.rede;
  return `<div class="totem ${nova ? 'nova' : ''} ${Object.keys(p.precos).length ? '' : 'vago'}"><div class="placa">${nova ? '<img src="nome-branco.svg" alt="Rede de Postos Nova Aliança">' : selo(p) + `<strong>${esc(p.nome || 'Nome do posto')}</strong>`}</div>
  <dl>${ORDEM.filter(k => p.comb.includes(k)).map(k => { const x = p.precos[k], n = k === 'P' && p.band !== 'P' ? 'Gasolina premium' : COMB[k].nome; return `<div class="${x ? '' : 'falta'}"><dt>${n}</dt><dd>${x ? din(x.v) : '<span aria-label="sem preço">-,--</span>'}</dd>${x ? `<small class="${velho(x) ? 'velho' : ''}">${quem(x)}</small>` : ''}</div>`; }).join('') || '<div><dt>Escolha os combustíveis</dt><dd></dd></div>'}</dl></div>`;
}
function ficha(e, p) {
  if (!e) return; if (!p) { e.innerHTML = ''; return; }
  S.sel = p.id; $$('.linha').forEach(l => l.classList.toggle('sel', l.hash === '#posto-' + p.id));
  const dest = p.lat ? p.lat + ',' + p.lon : encodeURIComponent(p.end + ', ' + p.cidade + ', MG'), d = longe(p), px = p.comb.includes('P');
  const datas = [...new Set(Object.values(p.precos).filter(x => x.f === 'anp').map(x => x.d))];
  e.innerHTML = `<div class="corpo">${totem(p)}<div class="dados"><h1>${esc(p.nome)}</h1><p>${esc(p.end)}<br>${esc(p.cidade)}, MG${d != null ? ' · ' + kmTxt(d) + ' de você' : ''}</p>
  <p class="band">${p.rede ? '<b>Rede Nova Aliança</b>, ' : ''}${p.band === 'B' ? (p.rede ? 'sem bandeira de distribuidora' : 'Sem bandeira de distribuidora') : (p.rede ? 'bandeira ' : 'Bandeira ') + BAND[p.band][0]}</p>
  ${px && !p.novo ? `<p class="nota">${situacao(p, 'P')}.</p>` : ''}${p.novo && !Object.keys(p.precos).length ? `<p class="nota">Posto novo, autorizado pela ANP em ${dm(p.novo)}/${p.novo.slice(0, 4)}. Confirme se já abriu.</p>` : ''}
  <div class="bts"><a class="bt" target="_blank" rel="noopener" href="https://www.google.com/maps/dir/?api=1&destination=${dest}">${ico.gmaps}Google Maps</a><a class="bt" target="_blank" rel="noopener" href="https://waze.com/ul?${p.lat ? 'll=' + dest : 'q=' + dest}&navigate=yes">${ico.waze}Waze</a><a class="bt cheio so-aberto" href="#cadastrar-${esc(p.id)}">Informar preço</a></div>
  <p class="fonte">${p.fonte === 'anp' ? 'Endereço e combustíveis: cadastro da ANP' + (p.reg ? `, no nome de ${esc(p.reg)}.` : '.') : 'Posto cadastrado por motorista, ninguém conferiu.'} ${datas.length ? 'Preços da ANP vistos em ' + datas.map(dm).join(' e ') + '.' : Object.keys(p.precos).length ? '' : 'Ainda não há preço da ANP para este posto.'}</p></div></div>`;
}

function pinos() {
  camada.clearLayers(); const k = S.comb, { com, sem } = lista(k, '*'), menor = (S.cidade === '*' ? com : com.filter(p => p.cidade === S.cidade))[0]?.precos[k].v;
  for (const p of [...sem, ...com]) {
    if (!p.lat) continue; const x = p.precos[k];
    const h = x ? `<span class="pino ${p.rede ? 'rede' : ''} ${x.v === menor && (todas() || p.cidade === S.cidade) ? 'menor' : ''}">${din(x.v)}</span>` : `<span class="ponto ${p.rede ? 'rede' : ''}"></span>`;
    L.marker([p.lat, p.lon], { icon: L.divIcon({ className: '', html: h, iconSize: x ? [54, 30] : [20, 20], iconAnchor: x ? [27, 36] : [10, 10] }), zIndexOffset: x ? 500 : p.rede ? 300 : 0, title: p.nome, alt: p.nome }).addTo(camada)
      .bindPopup(() => `<div class="pop">${linha(p, k)}</div>`, { minWidth: 250, maxWidth: 290 });
  }
}
const azulejo = m => L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' }).addTo(m);
function abreMapa() {
  mapa = L.map('mp', { zoomControl: false, zoomSnap: .5 }); L.control.zoom({ position: 'bottomright' }).addTo(mapa); azulejo(mapa); camada = L.layerGroup().addTo(mapa); enquadra(); pinos();
}
function enquadra() {
  if (S.pos) { mapa.setView(S.pos, 14); L.circleMarker(S.pos, { radius: 8, color: '#fff', weight: 3, fillColor: '#ED3237', fillOpacity: 1 }).addTo(mapa); return; }
  const l = vis().filter(p => p.lat && (todas() || p.cidade === S.cidade) && !/Rod\.|Rural|rural/.test(p.end)).map(p => [p.lat, p.lon]);
  l.length ? mapa.fitBounds(l, { paddingTopLeft: [30, 90], paddingBottomRight: [30, 20], maxZoom: 15 }) : mapa.setView([-21.6, -45.4], 10);
}

/* cadastro */
let F = null, mm = null, mk = null;
function cadastro(id) {
  const p = id && postos.get(id);
  F = p ? { id, passo: 3, nome: p.nome, band: p.band, cidade: p.cidade, end: p.end, comb: p.comb, precos: {}, rede: p.rede, de: p } : { passo: 1, nome: '', band: 'B', cidade: todas() ? 'Varginha' : S.cidade, outra: '', end: '', bairro: '', lat: 0, lon: 0, comb: '', precos: {} };
  $('#tela').innerHTML = `<section class="dois cad"><form class="col" id="form" novalidate autocomplete="off"></form><div class="col prova" aria-hidden="true"><p>Assim vai aparecer no app</p><div id="prova"></div></div></section>`;
  passo();
}
const numero = t => { const v = parseFloat(String(t).replace(',', '.')); return isFinite(v) ? Math.round(v * 100) / 100 : 0; };
function prova() {
  const pr = {}; for (const k in F.precos) if (numero(F.precos[k])) pr[k] = { v: numero(F.precos[k]), d: iso(hoje()), f: 'motorista' };
  const e = $('#prova'); if (e) e.innerHTML = totem({ ...F, precos: F.de ? { ...F.de.precos, ...pr } : pr });
}
function passo() {
  const f = $('#form'), n = F.passo; if (mm) { mm.remove(); mm = null; }
  const topo = F.de ? `<h1>Informar preço</h1><p class="sub1">${esc(F.nome)}, ${esc(F.cidade)}</p>` : `<h1>Cadastrar posto</h1><ol class="passos">${['O posto', 'Onde fica', 'Preços'].map((t, i) => `<li ${i + 1 === n ? 'aria-current="step"' : ''} class="${i + 1 < n ? 'ok' : ''}">${t}</li>`).join('')}</ol>`;
  let h = '';
  if (n === 1) h = `<label>Nome do posto<input name="nome" maxlength="60" value="${esc(F.nome)}" required></label><div id="iguais"></div>
    <fieldset><legend>Bandeira</legend><div class="bands">${['S', 'P', 'I', 'A', 'B', 'O'].map(b => `<label><input type="radio" name="band" value="${b}" ${F.band === b ? 'checked' : ''}><span>${BAND[b][1] ? `<img src="${BAND[b][1]}" alt="" width="36" height="36">` : ico.bomba}${BAND[b][0]}</span></label>`).join('')}</div></fieldset>`;
  if (n === 2) h = `<div class="par"><label>Cidade<select name="cidade">${[...cidades].sort((a, b) => a.localeCompare(b)).map(c => `<option ${c === F.cidade ? 'selected' : ''}>${esc(c)}</option>`).join('')}<option value="+" ${F.cidade === '+' ? 'selected' : ''}>Outra cidade</option></select></label>
    <label id="outra" ${F.cidade === '+' ? '' : 'hidden'}>Qual cidade<input name="outra" maxlength="40" value="${esc(F.outra)}"></label><label>Bairro<input name="bairro" maxlength="40" value="${esc(F.bairro)}"></label></div>
    <label>Rua e número<input name="end" maxlength="80" value="${esc(F.end)}"></label>
    <div class="marcar"><p>Toque no mapa em cima do posto</p><button type="button" class="bt" data-acao="aqui">${ico.rota}Estou nele agora</button></div><div id="mm"></div>`;
  if (n === 3) h = `<p class="dica">${F.de ? 'Preencha só o que você viu na placa hoje.' : 'Marque o que o posto vende. O preço pode ficar em branco.'}</p><div class="vende">${ORDEM.map(k => `<div><label class="liga"><input type="checkbox" name="c${k}" ${F.comb.includes(k) ? 'checked' : ''}><i></i>${k === 'P' && F.band !== 'P' ? 'Gasolina premium' : COMB[k].nome}</label><label class="real"><span>R$</span><input name="p${k}" inputmode="decimal" placeholder="0,00" maxlength="5" value="${esc(F.precos[k] || '')}" aria-label="Preço de ${COMB[k].nome}"></label></div>`).join('')}</div>`;
  f.innerHTML = topo + h + `<p class="erro" role="alert"></p><div class="pe">${n > 1 && !F.de ? '<button type="button" class="bt" data-acao="antes">Voltar</button>' : F.de ? '<button type="button" class="bt" data-acao="volta">Cancelar</button>' : ''}<button class="bt cheio">${n < 3 ? 'Continuar' : F.de ? 'Enviar preço' : 'Publicar posto'}</button></div>`;
  if (n === 2) miniMapa();
  prova(); $('#tela').scrollTop = 0; f.scrollTop = 0;
}
function miniMapa() {
  const c = F.lat ? [F.lat, F.lon] : centro(F.cidade) || [-21.6, -45.4];
  mm = L.map('mm').setView(c, F.lat ? 17 : 14); azulejo(mm); mk = null; if (F.lat) marca(c);
  mm.on('click', e => marca([e.latlng.lat, e.latlng.lng]));
}
function marca(c) { F.lat = +c[0].toFixed(6); F.lon = +c[1].toFixed(6); if (mk) mk.setLatLng(c); else mk = L.marker(c, { icon: L.divIcon({ className: '', html: '<span class="alvo"></span>', iconSize: [34, 34], iconAnchor: [17, 17] }) }).addTo(mm); $('.erro').textContent = ''; }
function campo(e) {
  const { name, value, checked } = e.target; if (!F || !name) return;
  if (/^c[A-Z]$/.test(name)) { const k = name[1]; F.comb = ORDEM.filter(x => x === k ? checked : F.comb.includes(x)).join(''); if (!checked) { delete F.precos[k]; $(`[name=p${k}]`).value = ''; } }
  else if (/^p[A-Z]$/.test(name)) { const k = name[1]; let v = value.replace(/[^\d.,]/g, ''); if (/^\d{3}$/.test(v)) v = v[0] + ',' + v.slice(1); if (v !== value) e.target.value = v; F.precos[k] = v; if (v && !F.comb.includes(k)) { F.comb = ORDEM.filter(x => x === k || F.comb.includes(x)).join(''); $(`[name=c${k}]`).checked = true; } }
  else F[name] = value;
  if (name === 'cidade') { $('#outra').hidden = value !== '+'; const c = centro(value); if (c && !F.lat) mm.setView(c, 14); }
  if (name === 'nome') iguais(value);
  prova();
}
const limpo = t => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
function iguais(t) {
  const q = limpo(t).split(/\s+/).filter(x => x.length > 2 && !['posto', 'auto'].includes(x));
  const l = q.length ? [...postos.values()].filter(p => q.every(x => limpo(p.nome + ' ' + (p.reg || '') + ' ' + p.cidade).includes(x))).slice(0, 3) : [];
  $('#iguais').innerHTML = l.length ? `<p>Já está no app? Toque para só informar o preço.</p>${l.map(p => `<a href="#cadastrar-${esc(p.id)}">${selo(p)}<span><strong>${esc(p.nome)}</strong><span>${esc(bairro(p))}, ${esc(p.cidade)}</span></span></a>`).join('')}` : '';
}
async function envia(ev) {
  ev.preventDefault(); const er = t => { $('.erro').textContent = t; return false; };
  if (F.passo === 1) { if (F.nome.trim().length < 3) { er('Escreva o nome do posto.'); return $('[name=nome]').focus(); } F.passo = 2; return passo(); }
  if (F.passo === 2) {
    if (F.cidade === '+' && F.outra.trim().length < 3) return er('Escreva o nome da cidade.');
    if (!F.lat) return er('Marque no mapa onde o posto fica.');
    if (!F.end.trim()) return er('Escreva a rua, mesmo sem o número.');
    F.passo = 3; return passo();
  }
  const pr = {};
  for (const k in F.precos) { if (!F.precos[k]) continue; const v = numero(F.precos[k]); if (v < COMB[k].min || v > COMB[k].max) return er(`Confira o preço: ${COMB[k].nome} a R$ ${F.precos[k]} está fora do normal.`); pr[k] = v; }
  if (!F.comb) return er('Marque pelo menos um combustível.');
  if (F.de && !Object.keys(pr).length) return er('Escreva pelo menos um preço.');
  const cidade = F.cidade === '+' ? F.outra.trim() : F.cidade, d = iso(hoje()), bt = $('#form .cheio'); bt.disabled = true; bt.textContent = 'Enviando';
  const novo = F.de ? null : { nome: F.nome.trim(), band: F.band, cidade, end: F.end.trim() + (F.bairro.trim() ? ', ' + F.bairro.trim() : ''), lat: F.lat, lon: F.lon, comb: F.comb };
  let id = F.id, rede = true;
  try {
    const r = await fetch(API + '/enviar', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id, novo, precos: pr }), signal: AbortSignal.timeout(9000) });
    const j = await r.json().catch(() => ({}));
    if (r.status === 400 || r.status === 429) { bt.disabled = false; bt.textContent = 'Tentar de novo'; return er(j.erro || 'Não deu para enviar. Tente em um minuto.'); }
    if (!r.ok) throw 0; id = j.id || id;
  } catch { rede = false; id = id || 'local-' + Date.now(); }
  const pac = { postos: novo ? [{ id, ...novo }] : [], precos: Object.entries(pr).map(([comb, v]) => ({ posto: id, comb, v, d })) };
  if (!rede) { const m = guarda.ler('meus', { postos: [], precos: [] }); m.postos.push(...pac.postos); m.precos.push(...pac.precos); guarda.por('meus', m); }
  junta(pac); S.cidade = postos.get(id).cidade; guarda.por('cidade', S.cidade); montaCidades(); F = null;
  location.hash = '#posto-' + id; avisa(rede ? (novo ? 'Posto publicado. Obrigado!' : 'Preço atualizado. Obrigado!') : 'Sem conexão: ficou salvo só neste aparelho.');
}

/* geral */
let tAviso; function avisa(t) { const a = $('#aviso'); a.textContent = t; a.hidden = false; clearTimeout(tAviso); tAviso = setTimeout(() => a.hidden = true, 4200); }
function montaCidades() {
  const com = new Set(vis().filter(p => Object.keys(p.precos).length).map(p => p.cidade)), o = c => `<option ${c === S.cidade ? 'selected' : ''}>${esc(c)}</option>`, tem = new Set(vis().map(p => p.cidade)), l = cidades.filter(c => tem.has(c)).sort((a, b) => a.localeCompare(b));
  $('#cidade').innerHTML = `<option value="*" ${todas() ? 'selected' : ''}>Toda a região</option><optgroup label="Com preço">${l.filter(c => com.has(c)).map(o).join('')}</optgroup><optgroup label="Ainda sem preço">${l.filter(c => !com.has(c)).map(o).join('')}</optgroup>`;
}
function localiza(ok) {
  if (!navigator.geolocation) return avisa('Este aparelho não informa a localização.');
  avisa('Procurando você no mapa');
  navigator.geolocation.getCurrentPosition(p => { $('#aviso').hidden = true; ok([p.coords.latitude, p.coords.longitude]); }, () => avisa('Não consegui sua localização. Escolha a cidade na lista.'), { timeout: 9000, maximumAge: 6e4 });
}
function muda(c) { S.cidade = c; S.sel = null; guarda.por('cidade', c); montaCidades(); if (tela === 'mapa') { enquadra(); pinos(); } else if (tela === 'posto') location.hash = '#precos'; else if (tela !== 'cadastrar') desenha(); }
function desenha() {
  const h = location.hash.slice(1) || 'abastecer', [n, ...r] = h.split('-'), id = r.join('-');
  const t = T[n] ? n : 'abastecer'; if (mapa) { mapa.remove(); mapa = null; } if (mm) { mm.remove(); mm = null; }
  const troca = t !== tela || t === 'posto'; tela = t; document.body.dataset.tela = t; T[t](id);
  const at = { posto: 'precos' }[t] || t; $$('#nav a').forEach(a => a.hash === '#' + at ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  if (troca && !(t === 'posto' && larga())) scrollTo(0, 0);
}
addEventListener('hashchange', () => {
  const id = location.hash.startsWith('#posto-') && location.hash.slice(7);
  if (id && larga() && ['precos', 'posto'].includes(tela) && postos.has(id) && $('#ficha')) { tela = 'posto'; return ficha($('#ficha'), postos.get(id)); }
  desenha();
});
document.addEventListener('click', e => {
  const c = e.target.closest('.combs [data-comb]');
  if (c) { S.comb = c.dataset.comb; guarda.por('comb', S.comb); $$('.combs button').forEach(b => b.setAttribute('aria-pressed', b === c)); c.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' }); if (tela === 'mapa') pinos(); else { listaCheia(); if (larga()) { const l = lista(); ficha($('#ficha'), l.com[0] || l.sem[0]); } } return; }
  const a = e.target.closest('[data-acao]')?.dataset.acao; if (!a) return;
  ({
    sobre: () => $('#sobre').showModal(), fechar: () => $('#sobre').close(), volta: () => history.length > 1 ? history.back() : location.hash = '#precos',
    todas: () => muda('*'), antes: () => { F.passo--; passo(); }, aqui: () => localiza(p => { marca(p); mm.setView(p, 17); }),
    ordem: () => { if (S.ordem === 'perto') S.ordem = 'preco'; else if (S.pos) S.ordem = 'perto'; else return localiza(p => { S.pos = p; S.ordem = 'perto'; desenha(); }); desenha(); },
    perto: () => localiza(p => { S.pos = p; const c = cidades.map(c => [c, centro(c)]).filter(x => x[1]).sort((a, b) => km(...p, ...a[1]) - km(...p, ...b[1]))[0][0]; muda(c); avisa('Você está perto de ' + c); })
  })[a]?.();
});
document.addEventListener('change', e => { if (e.target.id === 'cidade') muda(e.target.value); if (e.target.id === 'sorede') { S.soRede = e.target.checked; listaCheia(); } });
document.addEventListener('input', e => { if (e.target.form?.id === 'form') campo(e); });
document.addEventListener('submit', e => { if (e.target.id === 'form') envia(e); });
$('#sobre').addEventListener('click', e => { if (e.target === e.currentTarget) e.target.close(); });
matchMedia('(min-width: 900px)').addEventListener('change', () => { if (tela !== 'cadastrar') desenha(); });
$('#versao').textContent = 'v' + VERSAO; $('#previa-logo').innerHTML = REFERENCIAS.logo;
$('#refs').innerHTML = REFERENCIAS.lista.map(r => `<p><a href="${r.url}" target="_blank" rel="noopener">${esc(r.nome)}</a> ${esc(r.original)} ${esc(r.uso)}</p>`).join('');
window.APP = {
  get modo() { return S.modo; },
  troca(m) {
    S.modo = m; S.sel = null; S.soRede = false; document.body.dataset.modo = m;
    if (!todas() && !vis().some(p => p.cidade === S.cidade)) S.cidade = '*';
    montaCidades(); ['#cadastrar', '#posto-'].some(x => location.hash.startsWith(x)) ? location.hash = '#abastecer' : desenha();
  }
};
montaCidades(); desenha(); busca();
})();
