/* Terra Morena shopping · v2 · aplicação (rotas por hash, sem dependências) */
(function () {
  'use strict';
  var D = window.TM_DATA;
  if (/[?&]cap\b/.test(location.search)) document.documentElement.classList.add('captura');
  var app = document.getElementById('app');
  var header = document.getElementById('header');

  /* ---------- utilidades ---------- */
  function $(s, el) { return (el || document).querySelector(s); }
  function $$(s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); }
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function norm(t) { return String(t).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); }
  function porId(lista, id) { for (var i = 0; i < lista.length; i++) if (lista[i].id === id) return lista[i]; return null; }
  function catNome(id) { var c = porId(D.categorias, id); return c ? c.nome : ''; }
  function piso(u) { return u.charAt(0) === 'T' ? 'Piso Térreo' : 'Piso Superior'; }
  function unidadeTxt(u) { return /A\d/.test(u) ? 'Âncora' : 'Loja ' + u.replace(/^[TS]/, '').replace(/^0/, ''); }
  function iniciais(nome) { return nome.replace(/&/g, '').split(/\s+/).filter(function (p) { return p.length > 2 || /^\d/.test(p); }).slice(0, 2).map(function (p) { return p[0]; }).join('').toUpperCase(); }
  var MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
  var SEMANA = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];

  var toastT;
  function toast(msg) {
    var t = document.getElementById('toast');
    t.textContent = msg; t.classList.add('is-on');
    clearTimeout(toastT); toastT = setTimeout(function () { t.classList.remove('is-on'); }, 4200);
  }

  /* ---------- ícones ---------- */
  var I = {
    seta: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M2 8h12M9 3l5 5-5 5"/></svg>',
    setaDiag: '<svg class="seta" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M4 12L12 4M5 4h7v7"/></svg>',
    busca: '<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg>',
    pino: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M8 15s5-4.6 5-8.5A5 5 0 0 0 3 6.5C3 10.4 8 15 8 15z"/><circle cx="8" cy="6.5" r="1.8"/></svg>',
    relogio: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="8" cy="8" r="6.5"/><path d="M8 4.5V8l2.5 1.5"/></svg>',
    lojas: '<svg viewBox="0 0 32 32"><path d="M5 12l2-6h18l2 6M5 12v14h22V12M5 12c0 2 1.5 3.5 3.7 3.5S12.4 14 12.4 12c0 2 1.6 3.5 3.6 3.5s3.6-1.5 3.6-3.5c0 2 1.6 3.5 3.7 3.5S27 14 27 12M13 26v-6h6v6"/></svg>',
    garfo: '<svg viewBox="0 0 32 32"><path d="M10 4v9a3 3 0 0 0 6 0V4M13 4v24M22 28V4c-3 2-4 6-4 10h4"/></svg>',
    cinema: '<svg viewBox="0 0 32 32"><rect x="4" y="9" width="24" height="17" rx="2"/><path d="M4 14h24M9 9l3 5M15 9l3 5M21 9l3 5"/></svg>',
    mapa: '<svg viewBox="0 0 32 32"><path d="M4 8l8-3 8 3 8-3v19l-8 3-8-3-8 3zM12 5v19M20 8v19"/></svg>',
    agenda: '<svg viewBox="0 0 32 32"><rect x="5" y="7" width="22" height="20" rx="2"/><path d="M5 13h22M11 4v6M21 4v6M10 18h3M15 18h3M20 18h3M10 22h3"/></svg>',
    rota: '<svg viewBox="0 0 32 32"><circle cx="8" cy="24" r="3"/><circle cx="24" cy="8" r="3"/><path d="M11 24h9a4 4 0 0 0 0-8h-8a4 4 0 0 1 0-8h9"/></svg>',
    carro: '<svg viewBox="0 0 32 32"><path d="M6 20l2-7c.4-1.3 1.6-2 3-2h10c1.4 0 2.6.7 3 2l2 7v5H6zM6 20h20"/><circle cx="10.5" cy="22.5" r="1.3"/><circle cx="21.5" cy="22.5" r="1.3"/></svg>',
    raio: '<svg viewBox="0 0 32 32"><path d="M18 3L7 18h8l-2 11 11-15h-8z"/></svg>',
    acessivel: '<svg viewBox="0 0 32 32"><circle cx="15" cy="5.5" r="2.2"/><path d="M15 9v9h7l3 7M15 13h7M11 14a7 7 0 1 0 9 10"/></svg>',
    bebe: '<svg viewBox="0 0 32 32"><circle cx="16" cy="13" r="7"/><path d="M13 12h.01M19 12h.01M13.5 16a3.5 3.5 0 0 0 5 0M9 27a7 7 0 0 1 14 0"/></svg>',
    wifi: '<svg viewBox="0 0 32 32"><path d="M4 12a17 17 0 0 1 24 0M8 16.5a11 11 0 0 1 16 0M12 21a5 5 0 0 1 8 0"/><circle cx="16" cy="25" r="1.3"/></svg>',
    pata: '<svg viewBox="0 0 32 32"><circle cx="9" cy="13" r="2.5"/><circle cx="14" cy="8" r="2.5"/><circle cx="20" cy="8" r="2.5"/><circle cx="25" cy="13" r="2.5"/><path d="M17 15c-4 0-7 5-7 8 0 2 2 3 4 2.5s4-.5 6 0 4-.5 4-2.5c0-3-3-8-7-8z"/></svg>',
    caixa: '<svg viewBox="0 0 32 32"><rect x="6" y="4" width="20" height="24" rx="2"/><path d="M10 9h12v6H10zM10 20h3M15 20h3M20 20h2M10 24h12"/></svg>',
    achados: '<svg viewBox="0 0 32 32"><path d="M5 11h22v15H5zM11 11V7h10v4"/><circle cx="16" cy="18" r="3"/><path d="M18.2 20.2L21 23"/></svg>',
    portaria: '<svg viewBox="0 0 32 32"><path d="M5 27V9M5 12h22l-3 4H5"/><circle cx="5" cy="9" r="2"/><path d="M3 27h6"/></svg>',
    escudo: '<svg viewBox="0 0 32 32"><path d="M16 4l10 4v7c0 6.5-4.3 11.2-10 13-5.7-1.8-10-6.5-10-13V8z"/><path d="M11.5 16l3 3 6-6.5"/></svg>',
    neve: '<svg viewBox="0 0 32 32"><path d="M16 4v24M5.6 10l20.8 12M5.6 22l20.8-12M12 6l4 3 4-3M12 26l4-3 4 3"/></svg>',
    predio: '<svg viewBox="0 0 32 32"><path d="M7 28V5h13v23M20 12h6v16M4 28h24M11 9h2M15 9h2M11 13h2M15 13h2M11 17h2M15 17h2M11 21h2M15 21h2"/></svg>',
    tour: '<svg viewBox="0 0 32 32"><circle cx="16" cy="16" r="12"/><ellipse cx="16" cy="16" rx="5" ry="12"/><path d="M4 16h24"/></svg>',
    zap: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2c-1.5 0-3-.4-4.3-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1-.7-.3-1.4-.7-2-1.3-.5-.5-1-1.1-1.3-1.7-.1-.2 0-.4.1-.5l.4-.4.2-.4v-.4l-.8-1.9c-.2-.5-.4-.4-.6-.4h-.5c-.2 0-.5.1-.7.3-.6.6-.9 1.4-.9 2.2 0 .9.4 1.8 1 2.6 1.1 1.6 2.6 2.9 4.4 3.6 1.1.5 2 .5 2.7.4.8-.1 1.5-.7 1.8-1.4.2-.4.2-.8.1-1.2l-.3-.2z"/></svg>'
  };
  function ico(n) { return I[n] || ''; }

  /* ---------- componentes ---------- */
  function linhas(arr, tag, cls) {
    return '<' + tag + ' class="' + (cls || '') + '">' + arr.map(function (l) { return '<span class="linha-mask"><span>' + l + '</span></span>'; }).join('') + '</' + tag + '>';
  }
  function lojaCard(l) {
    return '<a class="loja-card reveal" href="#/loja/' + l.id + '">' +
      '<div class="monograma" style="background:' + l.cor + '"><b>' + esc(l.nome) + '</b></div>' +
      '<div class="corpo"><span class="rotulo">' + esc(catNome(l.cat)) + '</span><h3>' + esc(l.nome) + '</h3><p>' + esc(l.desc) + '</p>' +
      '<div class="meta"><span class="chip">' + ico('pino') + esc(piso(l.unidade)) + '</span>' + (l.ancora ? '<span class="chip chip--ocre">Âncora</span>' : '') + '</div></div></a>';
  }
  function cartaz(f) {
    return '<div class="cartaz" style="--c1:' + f.cores[0] + ';--c2:' + f.cores[1] + '"><b>' + esc(f.titulo) + '</b><span>' + esc(f.genero) + '</span></div>';
  }
  function dataEvento(e) { var p = e.data.split('-'); return { dia: p[2], mes: MESES[+p[1] - 1], ano: p[0] }; }
  function linkAgenda(e) {
    var d = e.data.replace(/-/g, ''); var fim = new Date(e.data + 'T12:00:00'); fim.setDate(fim.getDate() + 1);
    var f = fim.getFullYear() + String(fim.getMonth() + 1).padStart(2, '0') + String(fim.getDate()).padStart(2, '0');
    return 'https://calendar.google.com/calendar/render?action=TEMPLATE&text=' + encodeURIComponent(e.titulo + ' · Shopping Terra Morena') +
      '&dates=' + d + '/' + f + '&details=' + encodeURIComponent(e.desc + ' (' + e.hora + ')') + '&location=' + encodeURIComponent(e.local);
  }
  function eventoLinha(e) {
    var d = dataEvento(e);
    return '<article class="evento reveal"><div class="evento-data"><b>' + d.dia + '</b><small>' + d.mes + ' ' + d.ano + '</small></div>' +
      '<div><span class="rotulo">' + esc(e.tipo) + '</span><h3>' + esc(e.titulo) + '</h3><p>' + esc(e.desc) + '</p>' +
      '<div class="meta"><span class="chip">' + ico('relogio') + esc(e.hora) + '</span><span class="chip">' + ico('pino') + esc(e.local) + '</span><span class="chip chip--ocre">' + (e.gratis ? 'Gratuito' : 'Inscrição') + '</span></div></div>' +
      '<div class="acao"><a class="link-seta" href="' + linkAgenda(e) + '" target="_blank" rel="noopener">Salvar na agenda ' + I.seta + '</a></div></article>';
  }
  function topoPagina(num, rot, titulo, lead) {
    return '<div class="pagina-topo"><span class="rotulo"><span class="num-sec">' + num + '</span>' + rot + '</span>' + linhas(titulo, 'h1', 't-xl') + (lead ? '<p class="lead reveal">' + lead + '</p>' : '') + '</div>';
  }

  /* ---------- mapa (SVG gerado) ---------- */
  var CORES_CAT = { moda: '#B98B6A', calcados: '#CBA978', beleza: '#C99089', casa: '#A99878', tecnologia: '#8A949A', infantil: '#D8B26A', esportes: '#8FA287', gastronomia: '#D39A4F', lazer: '#6E5546', servicos: '#9EA6A9' };
  function unidades(p) {
    var u = {}, i, x;
    u[p + 'A1'] = { x: 40, y: 40, w: 150, h: 540 };
    u[p + 'A2'] = { x: 810, y: 40, w: 150, h: 540 };
    for (i = 0; i < 8; i++) u[p + String(i + 1).padStart(2, '0')] = { x: 200 + i * 75, y: 40, w: 69, h: 190 };
    var baixo = [200, 275, 350, 575, 650, 725];
    for (i = 0; i < 6; i++) { x = baixo[i]; u[p + String(i + 9).padStart(2, '0')] = { x: x, y: 390, w: 69, h: 190 }; }
    return u;
  }
  function svgMapa(p, compacto) {
    var u = unidades(p), s = '';
    s += '<svg viewBox="0 0 1000 640" role="img" aria-label="Mapa do ' + piso(p) + '">';
    s += '<rect x="20" y="20" width="960" height="580" rx="44" fill="#FAF6F0" stroke="#3E2A20" stroke-opacity=".25"/>';
    s += '<rect x="196" y="236" width="608" height="148" fill="#EFE5D5"/>';
    if (p === 'T') {
      s += '<circle cx="500" cy="310" r="60" fill="#B8C2A0" opacity=".55"/><circle cx="500" cy="310" r="60" fill="none" stroke="#5B6B3A" stroke-opacity=".4" stroke-dasharray="3 5"/>';
      s += '<text x="500" y="306" text-anchor="middle" font-size="13" fill="#3E2A20" opacity=".7">Jardim</text><text x="500" y="323" text-anchor="middle" font-size="13" fill="#3E2A20" opacity=".7">do átrio</text>';
      s += '<path d="M500 640 L500 596" stroke="#9C4A2F" stroke-width="2"/><path d="M490 612 L500 598 L510 612" fill="none" stroke="#9C4A2F" stroke-width="2"/>';
      s += '<text x="500" y="560" text-anchor="middle" font-size="14" fill="#9C4A2F">Entrada principal</text><text x="500" y="578" text-anchor="middle" font-size="11" fill="#8A817C">Av. Rei Pelé</text>';
    } else {
      s += '<circle cx="500" cy="310" r="60" fill="none" stroke="#3E2A20" stroke-opacity=".35" stroke-dasharray="4 6"/>';
      s += '<text x="500" y="314" text-anchor="middle" font-size="13" fill="#8A817C">Vazio do átrio</text>';
      s += '<rect x="425" y="390" width="150" height="190" rx="6" fill="#F3E3C8"/>';
      for (var m = 0; m < 6; m++) s += '<circle cx="' + (452 + (m % 3) * 48) + '" cy="' + (440 + Math.floor(m / 3) * 70) + '" r="13" fill="#E3C99E"/>';
      s += '<text x="500" y="570" text-anchor="middle" font-size="12" fill="#7A5317">Mesas da praça</text>';
    }
    s += '<g font-size="12" fill="#8A817C"><text x="218" y="315">WC</text><text x="742" y="315">Elevador</text></g>';
    Object.keys(u).forEach(function (k) {
      var r = u[k], loja = null;
      for (var i = 0; i < D.lojas.length; i++) if (D.lojas[i].unidade === k) loja = D.lojas[i];
      var cor = loja ? CORES_CAT[loja.cat] : '#D9CFBF';
      s += '<rect class="un" data-un="' + k + '"' + (loja ? ' data-loja="' + loja.id + '" tabindex="0" role="button" aria-label="' + esc(loja.nome) + ', ' + esc(catNome(loja.cat)) + '"' : '') + ' x="' + r.x + '" y="' + r.y + '" width="' + r.w + '" height="' + r.h + '" rx="6" fill="' + cor + '"/>';
      if (loja && /A\d/.test(k)) {
        var lin = loja.nome.split(' '), meio = Math.ceil(lin.length / 2);
        s += '<text x="' + (r.x + r.w / 2) + '" y="' + (r.y + r.h / 2 - 4) + '" text-anchor="middle" font-size="15" fill="#FAF6F0">' + esc(lin.slice(0, meio).join(' ')) + '</text>';
        s += '<text x="' + (r.x + r.w / 2) + '" y="' + (r.y + r.h / 2 + 15) + '" text-anchor="middle" font-size="15" fill="#FAF6F0">' + esc(lin.slice(meio).join(' ')) + '</text>';
      } else if (loja && !compacto) {
        s += '<text x="' + (r.x + r.w / 2) + '" y="' + (r.y + r.h - 14) + '" text-anchor="middle" font-size="13" fill="#FAF6F0">' + iniciais(loja.nome) + '</text>';
      }
    });
    s += '</svg>';
    return s;
  }

  /* ---------- páginas ---------- */
  var P = {};

  var T = D.textos;
  var DIMS = {'atrio':[960,1201],'cinema':[960,600],'fachada':[960,540],'obra':[960,600],'praca-alimentacao':[960,600],'oficial/oficial-cinema':[650,512],'oficial/oficial-esquina':[581,624],'oficial/oficial-fachada':[866,798],'oficial/oficial-frente':[960,293],'oficial/oficial-lateral':[581,624],'oficial/oficial-office-hall':[960,606],'oficial/oficial-office-lounge':[960,620],'oficial/oficial-office-predio':[550,357],'oficial/oficial-office-recepcao':[960,620],'oficial/oficial-terraco':[960,735],'oficial/oficial-tour':[960,491]};
  /* width/height reservam o espaço (evita salto de layout); o CSS continua mandando no tamanho */
  function wh(src) { var k = String(src).replace(/^.*assets\/img\//, '').replace(/\.webp$/, ''), d = DIMS[k]; return d ? ' width="' + d[0] + '" height="' + d[1] + '"' : ''; }
  function img(src, alt, extra) { return '<img src="assets/img/' + src + '" alt="' + esc(alt) + '"' + wh(src) + ' loading="lazy"' + (extra || '') + '>'; }
  function zapLink(c, msg) { return 'https://wa.me/' + c.zap + '?text=' + encodeURIComponent(msg || 'Olá! Vi o site do Shopping Terra Morena e quero saber mais.'); }

  P.inicio = function () {
    var dest = ['casa-mantiqueira', 'atelie-ipe', 'fogao-mineiro', 'farmacia-bem-viver', 'academia-movimento', 'cafe-terra', 'laboratorio-vida', 'barro-linho'].map(function (id) { return porId(D.lojas, id); });
    var prox = D.eventos.slice(0, 3);
    var faixa = ['Terra Morena', '<span class="it">canto e prosa</span>', 'Shopping', '<span class="it">Office</span>', 'Cinema', '<span class="it">Cine-teatro</span>', 'Três Corações'];
    var faixaHtml = faixa.concat(faixa).map(function (t) { return '<span>' + t + '</span>'; }).join('');
    return '' +
    '<section class="hero hero--split" aria-label="Apresentação">' +
      '<div class="hero-midia"><img src="assets/img/oficial/oficial-fachada.webp" alt="Perspectiva do projeto: fachada do Shopping Terra Morena com palmeiras e o letreiro na entrada" width="866" height="798" fetchpriority="high"><span class="credito">Perspectiva do projeto</span></div>' +
      '<div class="hero-texto"><div class="hero-texto-in">' +
        '<p class="hero-sobre"><span class="pino"></span>Av. Rei Pelé, 1117 · Três Corações</p>' +
        linhas(['Um novo centro', 'para <span class="it">Três Corações</span>.'], 'h1', 't-xxl') +
        '<p class="hero-lead">O Shopping Terra Morena vem para coroar e valorizar nossa terra, essa terra morena que é canto e prosa no hino de nossa cidade.</p>' +
        '<div class="hero-base">' +
          '<div><span class="rotulo rotulo--claro" style="display:block;margin-bottom:12px">Faltam para a inauguração</span><div class="contagem" id="contagem"></div></div>' +
          '<div class="hero-cta"><a class="btn btn--claro" href="#/corretores">Fale com os corretores ' + I.seta + '</a><a class="btn btn--contorno" href="#/tour">Tour pelo projeto</a></div>' +
        '</div>' +
      '</div></div>' +
    '</section>' +
    '<div class="faixa" aria-hidden="true"><div class="faixa-trilho">' + faixaHtml + '</div></div>' +

    '<section class="sec" aria-label="Atalhos"><div class="wrap"><div class="atalhos">' +
      [['lojas', '#/lojas', 'Lojas', '38 lojas previstas'], ['cinema', '#/cinema', 'Cinema', 'E cine-teatro de 270 lugares'], ['predio', '#/office', 'Office', '48 salas comerciais'], ['mapa', '#/mapa', 'Mapa', 'Encontre cada loja'], ['tour', '#/tour', 'Tour', 'Passeie pelo projeto'], ['rota', '#/visite', 'Como chegar', 'Av. Rei Pelé, 1117']]
        .map(function (a) { var ext = /^http/.test(a[1]) ? ' target="_blank" rel="noopener"' : ''; return '<a class="atalho reveal" href="' + a[1] + '"' + ext + '>' + ico(a[0]) + I.setaDiag + '<div><b>' + a[2] + '</b><small>' + a[3] + '</small></div></a>'; }).join('') +
    '</div></div></section>' +

    '<section class="sec" style="padding-top:0" aria-labelledby="t-historia"><div class="wrap">' +
      '<div class="manifesto"><div><span class="rotulo"><span class="num-sec">01</span>Sobre o shopping</span><div style="height:22px"></div>' +
        linhas(['Faça parte', 'dessa <span class="it">história</span>!'], 'h2', 't-xl') + '</div>' +
        '<div><p class="lead reveal">' + esc(T.historia) + '</p>' +
        '<a class="link-seta reveal" href="#/corretores">Reserve o seu espaço ' + I.seta + '</a></div></div>' +
      '<div class="numeros">' + D.numeros.map(function (n) { return '<div class="numero reveal"><b data-contar="' + n.valor + '" data-sufixo="' + n.sufixo + '">0</b><span>' + esc(n.rotulo) + '</span></div>'; }).join('') + '</div>' +
    '</div></section>' +

    '<section class="sec sec--areia" aria-labelledby="t-local"><div class="wrap">' +
      '<div class="sec-topo"><div><span class="rotulo"><span class="num-sec">02</span>Fácil acesso!</span><div style="height:18px"></div>' + linhas([esc(T.localTitulo).replace('privilegiada', '<span class="it">privilegiada</span>')], 'h2', 't-l') + '</div>' +
      '<p class="lead reveal">' + esc(T.local) + '</p></div>' +
      '<figure class="cortina panorama"><img src="assets/img/oficial/oficial-frente.webp" alt="Perspectiva do projeto: frente do Shopping Terra Morena à noite, vista da avenida" width="960" height="293" loading="lazy"></figure>' +
      '<div class="diferenciais">' + T.diferenciais.map(function (d, i) { return '<div class="diferencial reveal"><span class="num-sec">0' + (i + 1) + '</span><b>' + esc(d.titulo) + '</b><p>' + esc(d.texto) + '</p></div>'; }).join('') + '</div>' +
    '</div></section>' +

    '<section class="sec" aria-labelledby="t-guia"><div class="wrap">' +
      '<div class="sec-topo"><div><span class="rotulo"><span class="num-sec">03</span>' + esc(T.shoppingTitulo) + '</span><div style="height:18px"></div>' + linhas(['38 lojas,', 'muitos <span class="it">segmentos</span>'], 'h2', 't-l') + '</div>' +
      '<div style="display:grid;gap:18px;justify-items:start"><p class="lead reveal">' + esc(T.shopping) + '</p>' +
        '<div class="previstas reveal"><span class="rotulo">Lojas para locação, previsto</span><div class="meta">' + T.lojasPrevistas.map(function (s) { return '<span class="chip">' + esc(s) + '</span>'; }).join('') + '</div></div></div></div>' +
      '<p class="nota-demo reveal">Prévia do guia de lojas: nomes ilustrativos, para mostrar como cada operação vai aparecer no site.</p>' +
      '<div class="trilho">' + dest.map(lojaCard).join('') + '</div>' +
      '<a class="link-seta" href="#/lojas" style="margin-top:20px">Ver o guia completo ' + I.seta + '</a>' +
    '</div></section>' +

    '<section class="sec sec--escura" aria-labelledby="t-cine"><div class="wrap cine-teaser">' +
      '<div><img class="cine-logo reveal" src="assets/img/marca/cinema-claro.svg" alt="Terra Morena Cinema" loading="lazy"><span class="rotulo rotulo--claro"><span class="num-sec">04</span>Cinema e cine-teatro</span><div style="height:22px"></div>' + linhas(['Diversão para', 'toda a <span class="it">família</span>'], 'h2', 't-xl') +
      '<p class="lead reveal" style="margin:28px 0 32px">' + esc(T.cinema) + '</p><a class="btn btn--ocre" href="#/cinema">Ver como fica a programação ' + I.seta + '</a></div>' +
      '<div class="cine-visual reveal"><figure class="cortina">' + img('oficial/oficial-cinema.webp', 'Identidade do Terra Morena Cinema: balde de pipoca nas poltronas vermelhas') + '</figure>' +
        '<div class="cartazes">' + D.filmes.slice(0, 3).map(cartaz).join('') + '</div></div>' +
    '</div></section>' +

    blocoOffice(true) +

    '<section class="sec sec--areia" aria-labelledby="t-mapa"><div class="wrap">' +
      '<div class="sec-topo"><div><span class="rotulo"><span class="num-sec">06</span>Mapa do shopping</span><div style="height:18px"></div>' + linhas(['Encontre tudo', 'sem <span class="it">rodeio</span>'], 'h2', 't-l') + '</div>' +
      '<div style="display:grid;gap:18px;justify-items:start"><p class="lead reveal">Busca por nome e a loja acesa na planta. Quando as plantas oficiais forem liberadas, este mapa passa a seguir o projeto.</p><a class="btn" href="#/mapa">Abrir o mapa ' + I.seta + '</a></div></div>' +
      '<a class="mapa-palco reveal" href="#/mapa" style="display:block;background:var(--offwhite)" aria-label="Abrir o mapa interativo">' + svgMapa('T', true) + '</a>' +
    '</div></section>' +

    blocoTour() +

    '<section class="sec sec--areia" aria-labelledby="t-eventos"><div class="wrap">' +
      '<div class="sec-topo"><div><span class="rotulo"><span class="num-sec">08</span>Agenda</span><div style="height:18px"></div>' + linhas(['Antes mesmo', 'de <span class="it">abrir</span>'], 'h2', 't-l') + '</div>' +
      '<a class="link-seta" href="#/eventos">Agenda completa ' + I.seta + '</a></div>' +
      '<div class="eventos">' + prox.map(eventoLinha).join('') + '</div>' +
    '</div></section>' +

    blocoObra(true) +
    blocoCorretores(true) +
    blocoCtas() +

    '<section class="sec final" aria-label="Instagram"><div class="wrap"><img class="final-logo reveal" src="assets/img/marca/logo-vertical.svg" alt="Shopping Terra Morena" loading="lazy"><span class="rotulo">@terramorenashopping</span>' +
      linhas(['Siga de perto', 'cada <span class="it">novidade</span>.'], 'h2', 't-xl') +
      '<a class="btn" href="' + D.config.instagram + '" target="_blank" rel="noopener">Seguir no Instagram ' + I.seta + '</a></div></section>';
  };

  function blocoOffice(naHome) {
    return '<section class="sec" aria-labelledby="t-office"><div class="wrap">' +
      '<div class="office-topo"><div><img class="office-logo reveal" src="assets/img/marca/office.svg" alt="Terra Morena Office" loading="lazy">' +
        '<span class="rotulo"><span class="num-sec">' + (naHome ? '05' : '01') + '</span>Sobre o Office</span><div style="height:18px"></div>' +
        linhas(['Bem-estar para você', 'e seus <span class="it">clientes</span>'], naHome ? 'h2' : 'h1', 't-xl') + '</div>' +
        '<div><p class="lead reveal">' + esc(T.office) + '</p><ul class="lista-check reveal">' + T.officeItens.map(function (t, i) { return '<li><b>0' + (i + 1) + '</b><span>' + esc(t) + '</span></li>'; }).join('') + '</ul></div></div>' +
      '<div class="office-galeria">' +
        '<figure class="cortina office-g1">' + img('oficial/oficial-office-recepcao.webp', 'Perspectiva do projeto: recepção do Terra Morena Office') + '</figure>' +
        '<figure class="cortina office-g2">' + img('oficial/oficial-office-predio.webp', 'Perspectiva do projeto: fachada envidraçada do Office') + '</figure>' +
        '<figure class="cortina office-g3">' + img('oficial/oficial-office-hall.webp', 'Perspectiva do projeto: hall de entrada do Office') + '</figure>' +
        (naHome ? '' : '<figure class="cortina office-g4">' + img('oficial/oficial-office-lounge.webp', 'Perspectiva do projeto: área de espera do Office') + '</figure>') +
      '</div>' +
      '<div class="diferenciais diferenciais--3">' + T.officeDestaques.map(function (d) { return '<div class="diferencial reveal"><b>' + esc(d.titulo) + '</b><p>' + esc(d.texto) + '</p></div>'; }).join('') + '</div>' +
      '<div style="display:flex;flex-wrap:wrap;gap:12px;margin-top:36px">' + (naHome ? '<a class="btn" href="#/office">Conheça o Office ' + I.seta + '</a>' : '') + '<a class="btn btn--contorno" href="#/corretores">Fale com os corretores</a></div>' +
    '</div></section>';
  }

  /* Tour guiado pelas perspectivas oficiais do projeto (o tour 360 do provedor está bloqueado).
     Legendas só com o que está no site oficial ou visível na imagem. */
  var CENAS = [
    ['fachada', 'Chegada', 'Av. Rei Pelé, 1.117, no coração da parte nova de Três Corações.'],
    ['frente', 'Toda a frente', 'Shopping moderno, com excelente infraestrutura e mais de 150 vagas de estacionamento.'],
    ['esquina', 'A esquina', 'Fachada em madeira e pedra, com paisagismo iluminado.'],
    ['lateral', 'O acesso', 'Segurança para você e seus clientes, com portaria automatizada.'],
    ['terraco', 'Área externa', 'Cafés e alimentação entre os segmentos previstos para as 38 lojas.'],
    ['cinema', 'Cinema', 'Cinema de alta definição; a sala maior também é um cine-teatro para 270 pessoas.'],
    ['office-hall', 'Terra Morena Office', '48 salas comerciais, todas com estacionamento privativo.'],
    ['office-recepcao', 'Recepção do Office', 'Recepção integrada ao shopping, com restaurantes e cafés complementando a área de espera.'],
    ['office-lounge', 'Hall do Office', 'Elevadores e total acessibilidade.'],
    ['office-predio', 'Espera do Office', 'Alto padrão, ambiente especial e agradável.']
  ];
  function blocoTour() {
    return '<section class="sec sec--escura" aria-labelledby="t-tour"><div class="wrap">' +
      '<div class="sec-topo"><div><span class="rotulo rotulo--claro"><span class="num-sec">07</span>Tour pelo projeto</span><div style="height:18px"></div>' + linhas(['Faça um tour', 'pelo <span class="it">shopping</span>'], 'h2', 't-l') + '</div>' +
      '<p class="lead reveal">Da chegada pela Av. Rei Pelé até a recepção do Office: um passeio pelas perspectivas do projeto, cena a cena.</p></div>' +
      '<div class="tour reveal" id="tour" role="region" aria-roledescription="carrossel" aria-label="Tour pelo projeto">' +
        CENAS.map(function (c, i) {
          var src = 'assets/img/oficial/oficial-' + c[0] + '.webp';
          return '<figure class="tour-cena' + (i === 0 ? ' is-ativa' : '') + '" aria-hidden="' + (i !== 0) + '">' +
            '<div class="tour-fundo" style="background-image:url(' + src + ')"></div>' +
            '<img src="' + src + '" alt="' + esc(c[1]) + ': perspectiva do projeto"' + wh(src) + ' loading="lazy">' +
            '<figcaption><span class="tour-n">' + String(i + 1).padStart(2, '0') + ' / ' + CENAS.length + '</span><strong>' + esc(c[1]) + '</strong>' + esc(c[2]) + '</figcaption></figure>';
        }).join('') +
        '<button class="tour-seta tour-seta--ant" type="button" data-tour-ant aria-label="Cena anterior">' + I.seta + '</button>' +
        '<button class="tour-seta" type="button" data-tour-prox aria-label="Próxima cena">' + I.seta + '</button>' +
        '<button class="tour-pausa" type="button" data-tour-pausa aria-pressed="false">Pausar</button>' +
        '<div class="tour-barra"><span></span></div>' +
      '</div>' +
      '<div class="tour-indice" role="tablist" aria-label="Cenas do tour">' + CENAS.map(function (c, i) {
        return '<button type="button" role="tab" data-tour-ir="' + i + '" aria-selected="' + (i === 0) + '">' + esc(c[1]) + '</button>';
      }).join('') + '</div>' +
      '<p class="tour-nota">Perspectivas do projeto, sujeitas a alteração.</p>' +
      '<aside class="tour-aviso reveal"><span class="tour-aviso-ico">' + ico('tour') + '</span><div><strong>Sobre o tour 360 do site atual</strong>' +
        '<p>O tour virtual 360 publicado hoje no site do shopping está aparecendo como bloqueado pelo serviço que o hospeda. Por isso montamos este tour com as perspectivas do projeto. Se vocês nos enviarem as imagens 360 originais, colocamos o tour 360 de volta no ar, dentro do próprio site, sem mensalidade.</p></div></aside>' +
    '</div></section>';
  }

  function blocoCorretores(naHome) {
    return '<section class="sec" aria-labelledby="t-corretores"><div class="wrap">' +
      '<div class="sec-topo"><div><span class="rotulo"><span class="num-sec">' + (naHome ? '10' : '01') + '</span>Fale com nossos corretores</span><div style="height:18px"></div>' +
        linhas(['Reserve o seu', '<span class="it">espaço</span>'], naHome ? 'h2' : 'h1', naHome ? 't-l' : 't-xl') + '</div>' +
      '<p class="lead reveal">Salas comerciais do Office à venda e lojas do shopping para locação. Atendimento direto pelo WhatsApp.</p></div>' +
      '<div class="corretores">' + D.contatos.map(function (c) {
        return '<article class="corretor reveal"><span class="rotulo">' + esc(c.papel) + '</span><h3>' + esc(c.nome) + '</h3><p>' + esc(c.tel) + '</p>' +
          '<div class="corretor-acoes"><a class="btn" href="' + zapLink(c) + '" target="_blank" rel="noopener">' + I.zap + 'WhatsApp</a><a class="btn btn--contorno" href="tel:+' + c.zap + '">Ligar</a></div></article>';
      }).join('') +
      '<article class="corretor corretor--info reveal"><span class="rotulo">E-mail e endereço</span><h3><a href="mailto:' + D.config.email + '">' + esc(D.config.email) + '</a></h3><p>Avenida Rei Pelé, 1117, Três Corações · MG</p>' +
        '<div class="corretor-acoes"><a class="btn btn--contorno" href="' + D.config.mapsRota + '" target="_blank" rel="noopener">Como chegar</a></div></article>' +
      '</div></div></section>';
  }

  function blocoObra(naHome) {
    var concl = D.obra.filter(function (e) { return e.status === 'concluida'; }).length;
    return '<section class="sec sec--escura" aria-labelledby="t-obra"><div class="wrap obra-grid">' +
      '<div><span class="rotulo rotulo--claro"><span class="num-sec">' + (naHome ? '09' : '01') + '</span>Acompanhe a obra</span><div style="height:22px"></div>' +
        linhas(['Cada etapa,', 'à <span class="it">vista</span>.'], 'h2', 't-xl') +
        '<p class="lead reveal" style="margin-top:26px">' + concl + ' de ' + D.obra.length + ' etapas concluídas. Na versão final, fotos novas do canteiro todo mês.</p>' +
        '<div class="reveal" style="margin-top:34px"><div style="display:flex;justify-content:space-between;align-items:baseline"><span class="rotulo rotulo--claro">Avanço físico (ilustrativo)</span><b style="font:300 44px/1 var(--display)" data-contar="' + D.obraPercentual + '" data-sufixo="%">0%</b></div>' +
        '<div class="barra-obra"><i data-largura="' + D.obraPercentual + '"></i></div></div>' +
        '<figure class="cortina" style="margin:34px 0 0;position:relative"><img src="assets/img/oficial/oficial-lateral.webp" alt="Perspectiva do projeto: entrada lateral iluminada" width="581" height="624" loading="lazy"></figure>' +
      '</div>' +
      '<div><ol class="etapas">' + D.obra.map(function (e) {
        var st = { concluida: 'Concluída', andamento: 'Em andamento', prevista: 'Prevista' }[e.status];
        return '<li class="reveal" data-s="' + e.status + '"><b>' + esc(e.etapa) + '</b><small>' + esc(e.periodo) + '</small><span class="status">' + st + '</span></li>';
      }).join('') + '</ol>' +
      '<div class="reveal" style="margin-top:20px;padding:26px;border:1px solid var(--linha-clara);border-radius:var(--raio-g)"><span class="rotulo rotulo--claro">Faltam</span><div class="contagem" id="contagem2" style="margin-top:14px"></div></div></div>' +
    '</div></section>';
  }

  function blocoCtas() {
    return '<section class="sec" style="padding-top:0" aria-label="Cadastros"><div class="wrap cta-duplo">' +
      '<div class="cta-bloco cta-bloco--terra reveal"><span class="rotulo rotulo--claro">Lista de espera</span>' +
        '<h2 class="t-m">Seja convidado para a <span class="it">pré-inauguração</span>.</h2>' +
        '<p>Convites, lojas confirmadas e vagas de emprego em primeira mão. Sem excesso de mensagens.</p>' +
        '<form class="form" data-form="novidades" novalidate>' +
          '<div class="linha-form"><div class="campo"><label for="n-nome">Nome</label><input id="n-nome" name="nome" autocomplete="given-name" required></div>' +
          '<div class="campo"><label for="n-zap">WhatsApp</label><input id="n-zap" name="whatsapp" type="tel" inputmode="tel" autocomplete="tel" placeholder="(35) 9 0000-0000" required></div></div>' +
          '<fieldset style="border:0;padding:0;margin:4px 0 0"><legend class="campo" style="font-size:12.5px;font-weight:700;margin-bottom:8px">O que mais te interessa</legend><div class="interesses">' +
            ['Cinema', 'Cine-teatro', 'Alimentação', 'Vestuário', 'Vagas de emprego'].map(function (t) { return '<label><input type="checkbox" name="interesses" value="' + t + '"><span>' + t + '</span></label>'; }).join('') +
          '</div></fieldset>' +
          '<label class="check"><input type="checkbox" name="consentimento" required> <span>Aceito receber novidades do Shopping Terra Morena.</span></label>' +
          '<button class="btn btn--claro" type="submit">Entrar na lista ' + I.seta + '</button>' +
        '</form></div>' +
      '<div class="cta-bloco cta-bloco--areia reveal"><span class="rotulo">Comercialização</span>' +
        '<h2 class="t-m">Sua marca ou seu escritório no <span class="it">Terra Morena</span>.</h2>' +
        '<p>Lojas para locação no shopping e 48 salas comerciais à venda no Office, todas com estacionamento privativo.</p>' +
        '<div style="margin-top:auto;display:flex;flex-wrap:wrap;gap:12px"><a class="btn" href="#/lojista">Quero ser lojista ' + I.seta + '</a><a class="btn btn--contorno" href="#/office">Salas do Office</a></div></div>' +
    '</div></section>';
  }


  /* Guia de lojas (e gastronomia, com filtro fixo) */
  function paginaLojas(modoGastro) {
    var base = modoGastro ? D.lojas.filter(function (l) { return l.cat === 'gastronomia'; }) : D.lojas;
    var cats = modoGastro ? [] : D.categorias.filter(function (c) { return D.lojas.some(function (l) { return l.cat === c.id; }); });
    var html = '<div class="pagina"><div class="wrap">' +
      (modoGastro
        ? topoPagina('02', 'Gastronomia', ['Sabor de Minas,', 'mesa do <span class="it">mundo</span>.'], 'Do café coado com pão de queijo ao grelhado na parrilla: ' + base.length + ' operações entre a praça de alimentação e o café do térreo.')
        : topoPagina('01', 'Guia de lojas', ['Tudo o que', 'você <span class="it">procura</span>.'], esc(T.shopping))) +
      '<p class="nota-demo reveal">Prévia do guia: nomes de lojas ilustrativos, para mostrar busca, filtros e fichas funcionando.</p>' +
      (modoGastro ? '<figure class="cortina" style="margin:0 0 48px;aspect-ratio:21/9;position:relative"><img src="assets/img/praca-alimentacao.webp" alt="Imagem ilustrativa de uma área de alimentação" width="960" height="600" loading="lazy" style="width:100%;height:100%;object-fit:cover"><span class="ilustrativa">Imagem ilustrativa</span></figure>' : '') +
      '<div class="ferramentas"><div class="busca"><label class="sr-only" for="busca">Buscar loja</label>' + I.busca.replace('<svg', '<svg aria-hidden="true"') + '<input id="busca" type="search" placeholder="' + (modoGastro ? 'Buscar restaurante ou prato' : 'Buscar loja, marca ou serviço') + '" autocomplete="off"></div>' +
      (cats.length ? '<div class="filtros" role="group" aria-label="Filtrar por segmento"><button class="filtro" data-cat="" aria-pressed="true">Todas <span class="qt">' + base.length + '</span></button>' +
        cats.map(function (c) { var n = base.filter(function (l) { return l.cat === c.id; }).length; return '<button class="filtro" data-cat="' + c.id + '" aria-pressed="false">' + c.nome + ' <span class="qt">' + n + '</span></button>'; }).join('') + '</div>' :
        '<div class="filtros" role="group" aria-label="Filtrar por piso"><button class="filtro" data-piso="" aria-pressed="true">Todos</button><button class="filtro" data-piso="T" aria-pressed="false">Piso Térreo</button><button class="filtro" data-piso="S" aria-pressed="false">Piso Superior</button></div>') +
      '</div><p class="resultado" id="resultado" aria-live="polite"></p><div class="grade-lojas" id="grade"></div></div></div>';
    return { html: html, init: function () {
      var estado = { q: '', cat: '', piso: '' };
      function desenhar() {
        var q = norm(estado.q);
        var lista = base.filter(function (l) {
          return (!estado.cat || l.cat === estado.cat) && (!estado.piso || l.unidade.charAt(0) === estado.piso) &&
            (!q || norm(l.nome + ' ' + l.desc + ' ' + catNome(l.cat)).indexOf(q) > -1);
        }).sort(function (a, b) { return a.nome.localeCompare(b.nome, 'pt-BR'); });
        $('#grade').innerHTML = lista.length ? lista.map(lojaCard).join('') : '<p class="vazio">Nenhuma loja encontrada com esse filtro.</p>';
        $('#resultado').textContent = lista.length + (lista.length === 1 ? ' resultado' : ' resultados');
        observar();
        $$('#grade .reveal').forEach(function (el, i) { setTimeout(function () { el.classList.add('is-visivel'); }, i * 30); });
      }
      $('#busca').addEventListener('input', function (e) { estado.q = e.target.value; desenhar(); });
      $$('.filtro').forEach(function (b) {
        b.addEventListener('click', function () {
          $$('.filtro').forEach(function (x) { x.setAttribute('aria-pressed', 'false'); });
          b.setAttribute('aria-pressed', 'true');
          if (b.hasAttribute('data-cat')) estado.cat = b.getAttribute('data-cat'); else estado.piso = b.getAttribute('data-piso');
          desenhar();
        });
      });
      desenhar();
    } };
  }
  P.lojas = function () { return paginaLojas(false); };
  P.gastronomia = function () { return paginaLojas(true); };

  P.loja = function (id) {
    var l = porId(D.lojas, id);
    if (!l) return P.naoEncontrado();
    var mesmas = D.lojas.filter(function (x) { return x.cat === l.cat && x.id !== l.id; }).slice(0, 4);
    var hor = l.horario || (l.cat === 'gastronomia' ? D.horarios[1].semana + ' · ' + D.horarios[1].domingo : D.horarios[0].semana + ' · ' + D.horarios[0].domingo);
    return '<div class="pagina"><div class="wrap">' +
      '<a class="voltar" href="#/' + (l.cat === 'gastronomia' ? 'gastronomia' : 'lojas') + '">' + I.seta + ' Voltar ao guia</a>' +
      '<div class="ficha"><div class="monograma reveal" style="background:' + l.cor + '"><b style="font-size:clamp(40px,5vw,64px)">' + esc(l.nome) + '</b></div>' +
      '<div><span class="rotulo">' + esc(catNome(l.cat)) + (l.ancora ? ' · Âncora' : '') + '</span><div style="height:16px"></div>' + linhas([esc(l.nome)], 'h1', 't-l') +
        '<p class="lead reveal" style="margin-top:18px">' + esc(l.desc) + '</p>' +
        '<dl class="ficha-dados reveal"><div><dt>Localização</dt><dd>' + piso(l.unidade) + ' · ' + unidadeTxt(l.unidade) + '</dd></div><div><dt>Horário</dt><dd>' + esc(hor) + '</dd></div><div><dt>Contato</dt><dd>Divulgado na inauguração</dd></div></dl>' +
        '<div style="display:flex;flex-wrap:wrap;gap:12px"><a class="btn" href="#/mapa?loja=' + l.id + '">Ver no mapa ' + I.seta + '</a>' + (l.id === 'terra-morena-cinema' ? '<a class="btn btn--contorno" href="#/cinema">Programação</a>' : '') + '</div></div></div>' +
      (mesmas.length ? '<div style="margin-top:clamp(64px,8vw,120px)"><span class="rotulo">Do mesmo segmento</span><div style="height:24px"></div><div class="grade-lojas">' + mesmas.map(lojaCard).join('') + '</div></div>' : '') +
    '</div></div>';
  };

  P.mapa = function (q) {
    var alvo = q && q.loja ? porId(D.lojas, q.loja) : null;
    var pisoIni = alvo ? alvo.unidade.charAt(0) : 'T';
    var html = '<div class="pagina"><div class="wrap">' + topoPagina('04', 'Mapa do shopping', ['Onde fica', 'cada <span class="it">coisa</span>.'], 'Escolha o piso, busque pelo nome ou toque num espaço da planta.') +
      '<div class="mapa-layout"><div class="mapa-painel">' +
        '<div class="pisos" role="tablist" aria-label="Piso" data-piso="' + pisoIni + '"><span class="indicador"></span><button role="tab" data-p="T" aria-selected="' + (pisoIni === 'T') + '">Térreo</button><button role="tab" data-p="S" aria-selected="' + (pisoIni === 'S') + '">Superior</button></div>' +
        '<div class="busca"><label class="sr-only" for="buscaMapa">Buscar no mapa</label>' + I.busca + '<input id="buscaMapa" type="search" placeholder="Buscar no mapa" autocomplete="off"></div>' +
        '<div class="mapa-lista" id="mapaLista"></div>' +
      '</div><div><div class="mapa-palco" id="palco"><div id="svgMapa"></div><div class="mapa-card" id="mapaCard" aria-live="polite"></div></div>' +
      '<div class="legenda">' + D.categorias.map(function (c) { return '<span><i style="background:' + CORES_CAT[c.id] + '"></i>' + c.nome + '</span>'; }).join('') + '</div></div></div></div></div>';
    return { html: html, init: function () {
      var p = pisoIni, sel = alvo ? alvo.id : null, q = '';
      function lista() {
        var nq = norm(q);
        var itens = D.lojas.filter(function (l) { return nq ? norm(l.nome + ' ' + catNome(l.cat)).indexOf(nq) > -1 : l.unidade.charAt(0) === p; })
          .sort(function (a, b) { return a.nome.localeCompare(b.nome, 'pt-BR'); });
        $('#mapaLista').innerHTML = itens.map(function (l) { return '<button data-id="' + l.id + '" class="' + (l.id === sel ? 'is-ativo' : '') + '"><i style="background:' + CORES_CAT[l.cat] + '"></i>' + esc(l.nome) + '<small>' + (l.unidade.charAt(0) === 'T' ? 'Térreo' : 'Superior') + '</small></button>'; }).join('') || '<p class="vazio" style="padding:24px">Nada encontrado.</p>';
        $$('#mapaLista button').forEach(function (b) { b.addEventListener('click', function () { escolher(b.getAttribute('data-id')); }); });
        // apaga no mapa o que não bate com a busca
        $$('#svgMapa .un').forEach(function (r) {
          var id = r.getAttribute('data-loja');
          r.classList.toggle('is-apagado', !!nq && !(id && itens.some(function (l) { return l.id === id; })));
        });
      }
      function desenharPiso() {
        $('#svgMapa').innerHTML = svgMapa(p, false);
        $('.pisos').setAttribute('data-piso', p);
        $$('.pisos button').forEach(function (b) { b.setAttribute('aria-selected', b.getAttribute('data-p') === p); });
        $$('#svgMapa .un[data-loja]').forEach(function (r) {
          r.addEventListener('click', function () { escolher(r.getAttribute('data-loja')); });
          r.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); escolher(r.getAttribute('data-loja')); } });
        });
        marcar(); lista();
      }
      function marcar() {
        $$('#svgMapa .un').forEach(function (r) { r.classList.toggle('is-ativo', r.getAttribute('data-loja') === sel); });
        var card = $('#mapaCard'), l = sel && porId(D.lojas, sel);
        if (l && l.unidade.charAt(0) === p) {
          card.innerHTML = '<span class="cor" style="background:' + l.cor + '">' + iniciais(l.nome) + '</span><div><b>' + esc(l.nome) + '</b><small>' + esc(catNome(l.cat)) + ' · ' + piso(l.unidade) + ' · ' + unidadeTxt(l.unidade) + '</small></div><a class="link-seta" href="#/loja/' + l.id + '">Ficha ' + I.seta + '</a>';
          card.classList.add('is-aberto');
        } else card.classList.remove('is-aberto');
      }
      function escolher(id) {
        var l = porId(D.lojas, id); if (!l) return;
        sel = id;
        if (l.unidade.charAt(0) !== p) { p = l.unidade.charAt(0); desenharPiso(); } else { marcar(); lista(); }
        if (window.innerWidth < 1000) $('#palco').scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
      $$('.pisos button').forEach(function (b) { b.addEventListener('click', function () { p = b.getAttribute('data-p'); desenharPiso(); }); });
      $('#buscaMapa').addEventListener('input', function (e) { q = e.target.value; lista(); });
      desenharPiso();
    } };
  };

  /* Cinema */
  function diasSemana() {
    var r = [], hoje = new Date();
    for (var i = 0; i < 7; i++) { var d = new Date(hoje); d.setDate(hoje.getDate() + i); r.push(d); }
    return r;
  }
  function sessoesDoDia(fid, d) {
    var b = D.sessoesBase[fid]; if (!b) return [];
    var h = b.horarios.slice(), fds = d.getDay() === 0 || d.getDay() === 6;
    if (fds && fid === 'pipoca-dragao') h.unshift('11:00');
    if (d.getDay() === 2 && h.length > 2) h = h.slice(0, -1); // terça com grade menor
    return h.map(function (x) { return { hora: x, sala: b.sala, vip: !!b.vip, formatos: b.formatos }; });
  }
  P.cinema = function () {
    var dias = diasSemana();
    var html = '<div class="sec--escura" style="min-height:100vh"><div class="pagina"><div class="wrap">' +
      topoPagina('03', 'Terra Morena Cinema · prévia da programação', ['Em cartaz', 'nesta <span class="it">semana</span>.'], 'Cinema de alta definição de som e imagem. A sala maior é também um cine-teatro para 270 pessoas. Escolha o dia e toque no horário para comprar o ingresso.') +
      '<p class="nota-demo nota-demo--escura reveal">Filmes e horários ilustrativos, para mostrar como a programação vai funcionar.</p>' +
      '<div class="dias" role="group" aria-label="Escolha o dia">' + dias.map(function (d, i) {
        return '<button class="dia" data-i="' + i + '" aria-pressed="' + (i === 0) + '"><small>' + (i === 0 ? 'hoje' : i === 1 ? 'amanhã' : SEMANA[d.getDay()]) + '</small><b>' + d.getDate() + '</b><small>' + MESES[d.getMonth()] + '</small></button>';
      }).join('') + '</div><div class="filmes" id="filmes"></div></div></div></div>';
    return { html: html, semRodapeClaro: true, init: function () {
      function desenhar(i) {
        var d = dias[i], agora = new Date();
        $('#filmes').innerHTML = D.filmes.map(function (f) {
          var ss = sessoesDoDia(f.id, d);
          return '<article class="filme reveal">' + cartaz(f) + '<div><h3>' + esc(f.titulo) + '</h3>' +
            '<div class="filme-meta"><span class="classif" data-c="' + f.classif + '" title="Classificação indicativa">' + f.classif + '</span><span>' + esc(f.genero) + '</span><span>·</span><span>' + Math.floor(f.duracao / 60) + 'h' + String(f.duracao % 60).padStart(2, '0') + '</span></div>' +
            '<p>' + esc(f.sinopse) + '</p><div class="sessoes">' + ss.map(function (s) {
              var p = s.hora.split(':'), dt = new Date(d); dt.setHours(+p[0], +p[1], 0, 0);
              var passou = i === 0 && dt < agora;
              return '<button class="sessao' + (passou ? ' is-passou' : '') + '" data-filme="' + esc(f.titulo) + '" data-hora="' + s.hora + '" data-sala="' + s.sala + '"' + (passou ? ' aria-disabled="true" tabindex="-1"' : '') + '><b>' + s.hora + '</b><small>' + (s.sala === 1 ? 'Cine-teatro' : 'Sala ' + s.sala) + ' · ' + s.formatos.join(' · ') + '</small></button>';
            }).join('') + '</div></div></article>';
        }).join('');
        $$('.sessao').forEach(function (b) {
          b.addEventListener('click', function () {
            toast(b.getAttribute('data-filme') + ', ' + b.getAttribute('data-hora') + ', sala ' + b.getAttribute('data-sala') + '. Na versão final, este toque abre a compra do ingresso.');
          });
        });
        observar();
      }
      $$('.dia').forEach(function (b) {
        b.addEventListener('click', function () {
          $$('.dia').forEach(function (x) { x.setAttribute('aria-pressed', 'false'); });
          b.setAttribute('aria-pressed', 'true'); desenhar(+b.getAttribute('data-i'));
        });
      });
      desenhar(0);
    } };
  };

  P.eventos = function () {
    var tipos = [];
    D.eventos.forEach(function (e) { if (tipos.indexOf(e.tipo) < 0) tipos.push(e.tipo); });
    var html = '<div class="pagina"><div class="wrap">' + topoPagina('05', 'Agenda', ['Encontros', 'que já <span class="it">começaram</span>.'], 'Da visita guiada ao canteiro ao festival de inauguração. Salve na sua agenda com um toque.') +
      '<div class="filtros" role="group" aria-label="Filtrar eventos" style="margin-bottom:28px"><button class="filtro" data-t="" aria-pressed="true">Todos</button>' + tipos.map(function (t) { return '<button class="filtro" data-t="' + esc(t) + '" aria-pressed="false">' + esc(t) + '</button>'; }).join('') + '</div>' +
      '<div class="eventos" id="listaEventos"></div></div></div>';
    return { html: html, init: function () {
      function desenhar(t) { $('#listaEventos').innerHTML = D.eventos.filter(function (e) { return !t || e.tipo === t; }).map(eventoLinha).join(''); observar(); }
      $$('.filtro').forEach(function (b) {
        b.addEventListener('click', function () { $$('.filtro').forEach(function (x) { x.setAttribute('aria-pressed', 'false'); }); b.setAttribute('aria-pressed', 'true'); desenhar(b.getAttribute('data-t')); });
      });
      desenhar('');
    } };
  };

  P.visite = function () {
    return '<div class="pagina"><div class="wrap">' + topoPagina('06', 'Visite', ['Horários,', 'acesso e <span class="it">serviços</span>.'], esc(T.local)) +
      '<div class="info-grid"><div><span class="rotulo">Horário de funcionamento (previsto)</span><div style="height:16px"></div>' +
        '<table class="tabela-horarios reveal"><tbody>' + D.horarios.map(function (h) { return '<tr><th scope="row">' + esc(h.area) + '</th><td>' + esc(h.semana) + '</td><td>' + esc(h.domingo) + '</td></tr>'; }).join('') + '</tbody></table>' +
        '<div style="height:48px"></div><span class="rotulo">Como chegar</span><div style="height:12px"></div><h2 class="t-m reveal">' + esc(D.config.endereco) + '</h2>' +
        '<p class="lead reveal" style="margin-top:14px">Localização estratégica no sul de Minas, às margens da Fernão Dias. Mais de 150 vagas de estacionamento e portaria automatizada.</p>' +
        '<div class="rotas"><a class="btn" href="' + D.config.mapsRota + '" target="_blank" rel="noopener">Traçar rota ' + I.seta + '</a><a class="btn btn--contorno" href="https://waze.com/ul?q=' + encodeURIComponent('Av. Rei Pelé, 1117, Três Corações') + '" target="_blank" rel="noopener">Abrir no Waze</a><a class="btn btn--contorno" href="#/tour">Tour pelo projeto</a></div></div>' +
      '<div class="mapa-embed reveal"><iframe title="Mapa com a localização do Shopping Terra Morena" loading="lazy" referrerpolicy="no-referrer-when-downgrade" src="https://maps.google.com/maps?q=' + encodeURIComponent('Av. Rei Pelé, 1117, Três Corações, MG') + '&z=15&output=embed"></iframe></div></div>' +
      '<div style="margin-top:clamp(72px,9vw,140px)"><div class="sec-topo"><div><span class="rotulo">Serviços</span><div style="height:16px"></div>' + linhas(['Pensado para', 'o seu <span class="it">conforto</span>'], 'h2', 't-l') + '</div></div>' +
      '<div class="servicos">' + D.servicos.map(function (s) { return '<div class="servico reveal">' + ico(s.icone) + '<b>' + esc(s.nome) + '</b><p>' + esc(s.desc) + '</p></div>'; }).join('') + '</div></div>' +
    '</div></div>';
  };

  P.obra = function () {
    return '<div style="padding-top:var(--header-h);background:var(--marrom-prof)"></div>' + blocoObra(false) +
      '<section class="sec"><div class="wrap"><div class="sec-topo"><div><span class="rotulo"><span class="num-sec">02</span>Fácil acesso!</span><div style="height:16px"></div>' + linhas(['Localização', '<span class="it">privilegiada</span>'], 'h2', 't-l') + '</div>' +
      '<p class="lead reveal">' + esc(T.local) + '</p></div>' +
      '<div class="obra-fotos"><figure class="cortina">' + img('oficial/oficial-esquina.webp', 'Perspectiva do projeto: esquina com fachada em ripas e jardim') + '</figure><figure class="cortina">' + img('oficial/oficial-terraco.webp', 'Perspectiva do projeto: terraço com mesas') + '</figure></div>' +
      '<div class="mapa-embed reveal" style="aspect-ratio:21/9;margin-top:18px"><iframe title="Localização da obra" loading="lazy" src="https://maps.google.com/maps?q=' + encodeURIComponent('Av. Rei Pelé, 1117, Três Corações, MG') + '&z=14&output=embed"></iframe></div></div></section>' + blocoTour() + blocoCtas();
  };

  P.office = function () {
    return '<div style="height:calc(var(--header-h) + 24px)"></div>' + blocoOffice(false) +
      '<section class="sec sec--areia"><div class="wrap lojista-grid"><div><span class="rotulo">48 salas comerciais</span><div style="height:16px"></div>' + linhas(['Todas com', 'estacionamento <span class="it">privativo</span>'], 'h2', 't-l') +
      '<p class="lead reveal" style="margin-top:20px">Salas à venda, com recepção integrada ao shopping, restaurantes e cafés complementando a área de espera.</p></div>' +
      '<div class="corretores corretores--compacto">' + D.contatos.slice(0, 2).map(function (c) {
        return '<article class="corretor reveal"><span class="rotulo">' + esc(c.papel) + '</span><h3>' + esc(c.nome) + '</h3><p>' + esc(c.tel) + '</p><div class="corretor-acoes"><a class="btn" href="' + zapLink(c, 'Olá! Tenho interesse nas salas do Terra Morena Office.') + '" target="_blank" rel="noopener">' + I.zap + 'WhatsApp</a></div></article>';
      }).join('') + '</div></div></section>';
  };

  P.tour = function () {
    return '<div style="height:calc(var(--header-h) + 24px)"></div>' + blocoTour() + blocoCtas();
  };

  P.corretores = function () {
    return '<div style="height:calc(var(--header-h) + 24px)"></div>' + blocoCorretores(false) + blocoTour();
  };

  P.lojista = function () {
    return '<div class="pagina"><div class="wrap lojista-grid">' +
      '<div>' + topoPagina('08', 'Seja lojista', ['Abra junto', 'com o <span class="it">shopping</span>.'], esc(T.shopping)) +
        '<div class="previstas reveal" style="margin-top:8px"><span class="rotulo">Lojas para locação, previsto</span><div class="meta">' + T.lojasPrevistas.map(function (s) { return '<span class="chip">' + esc(s) + '</span>'; }).join('') + '</div></div>' +
        '<ul class="lista-check">' + [
          'Localização estratégica no sul de Minas, às margens da Fernão Dias',
          'No coração da parte nova da cidade, com grandes avenidas de acesso',
          'Público do Terra Morena Office, com 48 salas comerciais no mesmo complexo',
          'Cinema e cine-teatro de 270 lugares trazendo movimento à noite e nos fins de semana',
          'Mais de 150 vagas de estacionamento e portaria automatizada'
        ].map(function (t, i) { return '<li class="reveal"><b>0' + (i + 1) + '</b><span>' + t + '</span></li>'; }).join('') + '</ul>' +
        '<div class="corretores corretores--compacto" style="margin-top:28px">' + D.contatos.slice(0, 2).map(function (c) {
          return '<article class="corretor reveal"><span class="rotulo">' + esc(c.papel) + '</span><h3>' + esc(c.nome) + '</h3><p>' + esc(c.tel) + '</p><div class="corretor-acoes"><a class="btn" href="' + zapLink(c, 'Olá! Tenho interesse em alugar uma loja no Shopping Terra Morena.') + '" target="_blank" rel="noopener">' + I.zap + 'WhatsApp</a></div></article>';
        }).join('') + '</div>' +
      '</div>' +
      '<div class="cta-bloco cta-bloco--areia reveal" style="align-self:start"><span class="rotulo">Ou deixe seu contato</span><h2 class="t-m">Conte sobre a sua <span class="it">marca</span>.</h2>' +
        '<form class="form" data-form="lojista" novalidate style="margin-top:12px">' +
          '<div class="campo"><label for="l-nome">Seu nome</label><input id="l-nome" name="nome" autocomplete="name" required></div>' +
          '<div class="linha-form"><div class="campo"><label for="l-marca">Marca ou empresa</label><input id="l-marca" name="marca" required></div>' +
          '<div class="campo"><label for="l-seg">Segmento</label><select id="l-seg" name="segmento">' + D.categorias.map(function (c) { return '<option>' + c.nome + '</option>'; }).join('') + '<option>Sala comercial no Office</option></select></div></div>' +
          '<div class="linha-form"><div class="campo"><label for="l-email">E-mail</label><input id="l-email" name="email" type="email" autocomplete="email" required></div>' +
          '<div class="campo"><label for="l-zap">WhatsApp</label><input id="l-zap" name="whatsapp" type="tel" inputmode="tel" autocomplete="tel"></div></div>' +
          '<div class="campo"><label for="l-msg">Mensagem</label><textarea id="l-msg" name="mensagem" rows="3"></textarea></div>' +
          '<label class="check"><input type="checkbox" name="consentimento" required> <span>Autorizo o contato da equipe de comercialização.</span></label>' +
          '<button class="btn" type="submit">Enviar contato ' + I.seta + '</button>' +
        '</form></div>' +
    '</div></div>';
  };


  P.naoEncontrado = function () {
    return '<div class="pagina"><div class="wrap">' + topoPagina('404', 'Página não encontrada', ['Ainda em', '<span class="it">obra</span>.'], 'Essa página não existe. Volte ao início e continue a visita.') + '<a class="btn" href="#/">Ir para o início ' + I.seta + '</a></div></div>';
  };

  /* ---------- comportamentos ---------- */
  var io;
  function observar() {
    if (!('IntersectionObserver' in window)) { $$('.reveal,.linha-mask,.cortina,.filete,[data-contar],.barra-obra i').forEach(ativar); return; }
    if (!io) io = new IntersectionObserver(function (ents) {
      ents.forEach(function (e) { if (e.isIntersecting) { ativar(e.target); io.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });
    $$('.reveal:not(.is-visivel),.linha-mask:not(.is-visivel),.cortina:not(.is-visivel),.filete:not(.is-visivel),[data-contar]:not([data-ok]),.barra-obra i:not([data-ok])').forEach(function (el) { io.observe(el); });
  }
  function ativar(el) {
    el.classList.add('is-visivel');
    if (el.hasAttribute('data-contar') && !el.hasAttribute('data-ok')) {
      el.setAttribute('data-ok', '1');
      var alvo = +el.getAttribute('data-contar'), suf = el.getAttribute('data-sufixo') || '', t0 = performance.now(), dur = 1600;
      (function passo(t) {
        var k = Math.min(1, (t - t0) / dur), v = Math.round(alvo * (1 - Math.pow(1 - k, 3)));
        el.textContent = v.toLocaleString('pt-BR') + suf;
        if (k < 1) requestAnimationFrame(passo);
      })(t0);
    }
    if (el.matches && el.matches('.barra-obra i')) { el.setAttribute('data-ok', '1'); el.style.width = el.getAttribute('data-largura') + '%'; }
  }

  var relogio;
  function contagem() {
    clearInterval(relogio);
    var alvos = $$('#contagem,#contagem2'); if (!alvos.length) return;
    var fim = new Date(D.config.inauguracao).getTime();
    function tick() {
      var s = Math.max(0, Math.floor((fim - Date.now()) / 1000));
      var v = [[Math.floor(s / 86400), 'dias'], [Math.floor(s % 86400 / 3600), 'horas'], [Math.floor(s % 3600 / 60), 'min'], [s % 60, 'seg']];
      var h = v.map(function (x, i) { return '<div><b>' + (i ? String(x[0]).padStart(2, '0') : x[0]) + '</b><small>' + x[1] + '</small></div>'; }).join('');
      alvos.forEach(function (a) { a.innerHTML = h; });
    }
    tick(); relogio = setInterval(tick, 1000);
  }

  function formularios() {
    $$('form[data-form]').forEach(function (f) {
      f.addEventListener('submit', function (e) {
        e.preventDefault();
        var ok = true;
        $$('[required]', f).forEach(function (c) {
          var vazio = c.type === 'checkbox' ? !c.checked : !c.value.trim();
          if (vazio || (c.type === 'email' && !/^\S+@\S+\.\S+$/.test(c.value))) { ok = false; c.setAttribute('aria-invalid', 'true'); } else c.removeAttribute('aria-invalid');
        });
        if (!ok) { toast('Confira os campos obrigatórios.'); var p = $('[aria-invalid="true"]', f); if (p) p.focus(); return; }
        var dados = { tipo: f.getAttribute('data-form') };
        new FormData(f).forEach(function (v, k) { dados[k] = dados[k] ? dados[k] + ', ' + v : v; });
        if (D.config.endpoint) {
          fetch(D.config.endpoint, { method: 'POST', body: JSON.stringify(dados) }).then(function () { toast('Recebido! Em breve você terá notícias.'); f.reset(); })
            .catch(function () { toast('Não foi possível enviar agora. Tente de novo em instantes.'); });
        } else {
          toast(dados.tipo === 'lojista' ? 'Contato registrado (demonstração). Na versão final, vai direto para a planilha da comercialização.' : 'Você entrou na lista (demonstração). Na versão final, o cadastro vai para a planilha do shopping.');
          f.reset();
        }
      });
    });
    var book = $('[data-book]'); if (book) book.addEventListener('click', function () { toast('Na versão final, o book comercial em PDF é baixado aqui.'); });
  }

  /* header: sólido ao rolar, some ao descer, volta ao subir */
  var ultimoY = 0, progresso = $('.progresso');
  function aoRolar() {
    var y = window.scrollY, h = document.documentElement.scrollHeight - innerHeight;
    header.classList.toggle('is-solido', y > 40);
    header.classList.toggle('is-oculto', y > 320 && y > ultimoY && !document.body.classList.contains('menu-aberto'));
    ultimoY = y;
    progresso.style.transform = 'scaleX(' + (h > 0 ? y / h : 0) + ')';
  }
  window.addEventListener('scroll', aoRolar, { passive: true });

  /* menu */
  var menu = $('#menu'), abrir = $('#abrirMenu');
  function menuAberto(v) {
    menu.classList.toggle('is-aberto', v); abrir.setAttribute('aria-expanded', v);
    document.body.classList.toggle('menu-aberto', v); document.body.style.overflow = v ? 'hidden' : '';
    if (v) $('#fecharMenu').focus();
  }
  abrir.addEventListener('click', function () { menuAberto(true); });
  $('#fecharMenu').addEventListener('click', function () { menuAberto(false); abrir.focus(); });
  $$('#menu a').forEach(function (a) { a.addEventListener('click', function () { menuAberto(false); }); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && menu.classList.contains('is-aberto')) { menuAberto(false); abrir.focus(); } });

  /* ---------- roteador ---------- */
  var TITULOS = { '': 'Três Corações · 2027', lojas: 'Guia de lojas', gastronomia: 'Gastronomia', cinema: 'Cinema', mapa: 'Mapa do shopping', eventos: 'Eventos', visite: 'Horários e como chegar', obra: 'Acompanhe a obra', lojista: 'Seja lojista', office: 'Terra Morena Office', corretores: 'Fale com nossos corretores', tour: 'Tour pelo projeto' };
  var tourTimer = null;
  function tour() {
    clearInterval(tourTimer); tourTimer = null;
    var t = $('#tour'); if (!t) return;
    var cenas = $$('.tour-cena', t), abas = $$('[data-tour-ir]'), barra = $('.tour-barra span', t), bPausa = $('[data-tour-pausa]', t);
    var atual = 0, pausado = matchMedia('(prefers-reduced-motion: reduce)').matches, DUR = 6500, inicio = 0;
    function ir(n) {
      atual = (n + cenas.length) % cenas.length;
      cenas.forEach(function (c, i) { c.classList.toggle('is-ativa', i === atual); c.setAttribute('aria-hidden', i !== atual); });
      abas.forEach(function (a, i) { a.setAttribute('aria-selected', i === atual); });
      var ab = abas[atual]; if (ab && ab.parentNode.scrollWidth > ab.parentNode.clientWidth) ab.parentNode.scrollTo({ left: ab.offsetLeft - 20, behavior: 'smooth' });
      inicio = Date.now();
    }
    function tick() {
      if (!document.body.contains(t)) { clearInterval(tourTimer); return; }
      if (pausado) { barra.style.transform = 'scaleX(0)'; inicio = Date.now(); return; }
      var r = (Date.now() - inicio) / DUR; if (r >= 1) { ir(atual + 1); r = 0; }
      barra.style.transform = 'scaleX(' + r + ')';
    }
    function pausar(v) { pausado = v; bPausa.setAttribute('aria-pressed', v); bPausa.textContent = v ? 'Continuar' : 'Pausar'; }
    $('[data-tour-prox]', t).addEventListener('click', function () { ir(atual + 1); });
    $('[data-tour-ant]', t).addEventListener('click', function () { ir(atual - 1); });
    bPausa.addEventListener('click', function () { pausar(!pausado); });
    abas.forEach(function (a) { a.addEventListener('click', function () { ir(+a.getAttribute('data-tour-ir')); }); });
    t.tabIndex = 0;
    t.addEventListener('keydown', function (e) { if (e.key === 'ArrowRight') ir(atual + 1); if (e.key === 'ArrowLeft') ir(atual - 1); });
    var x0 = null;
    t.addEventListener('touchstart', function (e) { x0 = e.touches[0].clientX; }, { passive: true });
    t.addEventListener('touchend', function (e) { if (x0 === null) return; var dx = e.changedTouches[0].clientX - x0; if (Math.abs(dx) > 40) ir(atual + (dx < 0 ? 1 : -1)); x0 = null; });
    pausar(pausado); ir(0);
    tourTimer = setInterval(tick, 100);
  }
  function rota() {
    var h = location.hash.replace(/^#\/?/, ''), partes = h.split('?'), cam = partes[0].split('/'), q = {};
    (partes[1] || '').split('&').forEach(function (kv) { if (kv) { var p = kv.split('='); q[p[0]] = decodeURIComponent(p[1] || ''); } });
    var nome = cam[0] || '', r;
    if (nome === '') r = P.inicio();
    else if (nome === 'loja') r = P.loja(cam[1]);
    else if (P[nome] && nome !== 'inicio' && nome !== 'naoEncontrado') r = P[nome](q);
    else r = P.naoEncontrado();
    if (typeof r === 'string') r = { html: r };
    app.classList.add('is-saindo');
    setTimeout(function () {
      app.innerHTML = r.html;
      document.body.classList.toggle('pagina-interna', nome !== '' && nome !== 'obra');
      var lj = nome === 'loja' && porId(D.lojas, cam[1]);
      document.title = 'Shopping Terra Morena | ' + (lj ? lj.nome : (TITULOS[nome] || 'Página não encontrada'));
      $$('.nav a').forEach(function (a) { a.toggleAttribute('aria-current', a.getAttribute('href') === '#/' + nome); if (a.getAttribute('href') === '#/' + nome) a.setAttribute('aria-current', 'page'); });
      window.scrollTo(0, 0);
      if (r.init) r.init();
      observar(); contagem(); formularios(); tour(); aoRolar();
      app.classList.remove('is-saindo');
      if (nome !== '') app.focus({ preventScroll: true });
    }, app.innerHTML ? 220 : 0);
  }
  window.addEventListener('hashchange', rota);

  /* dados reais (opcional): se houver endpoint do Apps Script, substitui a demonstração */
  if (D.config.endpoint) {
    fetch(D.config.endpoint + '?acao=dados').then(function (r) { return r.json(); }).then(function (j) {
      ['lojas', 'filmes', 'sessoesBase', 'eventos', 'obra', 'horarios'].forEach(function (k) { if (j[k] && (j[k].length || Object.keys(j[k]).length)) D[k] = j[k]; });
      rota();
    }).catch(rota);
  } else rota();
})();
