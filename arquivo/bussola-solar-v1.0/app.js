(function () {
  'use strict';

  var RAD = Math.PI / 180, DIA = 864e5;
  var CHAVE = 'bussola-solar';
  var PONTOS = ['norte', 'nor-nordeste', 'nordeste', 'lés-nordeste', 'leste', 'lés-sudeste', 'sudeste', 'sul-sudeste',
    'sul', 'sul-sudoeste', 'sudoeste', 'oés-sudoeste', 'oeste', 'oés-noroeste', 'noroeste', 'nor-noroeste'];
  var NOME = { nascer: 'nascer do sol', por: 'pôr do sol', agora: 'sol' };

  var $ = function (id) { return document.getElementById(id); };
  var corpo = document.body;
  var toque = matchMedia('(hover: none)').matches;

  var S = {
    pos: null, gps: null, prec: null, manual: false, antiga: false, erro: null,
    modo: 'auto', autoAmanha: new Date().getHours() >= 18, data: null,
    ev: null, sol: null, decl: 0,
    alvo: 'nascer', rumo: null, giro: 0, precRumo: null, sensor: 'nada'
  };

  function hm(t) { return t == null ? '--:--' : new Date(t).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }); }
  function ponto(az) { return PONTOS[Math.round(az / 22.5) % 16]; }
  function grau(az) { return (Math.round(az) % 360) + '°'; }
  function menor(a) { return ((a % 360) + 540) % 360 - 180; }
  function hoje() { var n = new Date(); return [n.getFullYear(), n.getMonth(), n.getDate()]; }
  function soma(d, k) { var x = new Date(d[0], d[1], d[2] + k); return [x.getFullYear(), x.getMonth(), x.getDate()]; }
  function igual(a, b) { return a[0] === b[0] && a[1] === b[1] && a[2] === b[2]; }
  function largo() { return innerWidth >= 900; }

  function modoReal() { return S.modo === 'auto' ? (S.autoAmanha ? 'amanha' : 'hoje') : S.modo; }
  function dataAtiva() {
    var m = modoReal();
    return m === 'data' ? S.data : m === 'amanha' ? soma(hoje(), 1) : hoje();
  }

  /* ---------- mapa ---------- */

  var salvo = null;
  try { salvo = JSON.parse(localStorage.getItem(CHAVE)); } catch (e) {}
  if (salvo && typeof salvo.lat === 'number') { S.pos = L.latLng(salvo.lat, salvo.lng); S.antiga = true; }

  var mapa = L.map('mapa', { zoomControl: false, attributionControl: false, zoomSnap: 0.5, worldCopyJump: true })
    .setView(S.pos || [-15.6, -52], S.pos ? 16 : 4);
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19 }).addTo(mapa);
  L.control.zoom({ position: 'topright', zoomInTitle: 'Aproximar', zoomOutTitle: 'Afastar' }).addTo(mapa);
  var camada = L.layerGroup().addTo(mapa), pino = null;

  function px(az, dist) {
    var z = mapa.getZoom(), p = mapa.project(S.pos, z);
    return mapa.unproject(L.point(p.x + Math.sin(az * RAD) * dist, p.y - Math.cos(az * RAD) * dist), z);
  }

  function raio(az, tipo, texto, dist) {
    var fim = px(az, Math.min(3000, 256 * Math.pow(2, mapa.getZoom()) / 3));
    var tracejado = tipo === 'agora' ? '2 10' : null;
    L.polyline([S.pos, fim], { className: 'raio base', weight: 8, interactive: false }).addTo(camada);
    L.polyline([S.pos, fim], { className: 'raio ' + tipo, weight: 4.5, dashArray: tracejado, interactive: false }).addTo(camada);
    L.marker(px(az, dist), {
      icon: L.divIcon({ className: 'rot', html: '<span class="chip ' + tipo + '"><i></i>' + texto + '</span>', iconSize: null }),
      interactive: false, keyboard: false
    }).addTo(camada);
  }

  function desenha() {
    camada.clearLayers();
    if (!S.pos) return;
    if (!pino) {
      pino = L.marker(S.pos, {
        icon: L.divIcon({ className: 'eu', html: '<i class="cone"></i><b></b>', iconSize: [30, 30], iconAnchor: [15, 15] }),
        draggable: true, zIndexOffset: 1000, keyboard: false
      }).addTo(mapa);
      pino.on('drag', function () { fixa(pino.getLatLng(), true); });
      pino.on('dragend', guarda);
    } else if (!pino.getLatLng().equals(S.pos)) pino.setLatLng(S.pos);

    var e = S.ev, longe = largo() ? 170 : 122;
    if (S.sol && S.sol.alt > -0.833) raio(S.sol.az, 'agora', 'Sol agora', 78);
    if (e && e.por) raio(e.por.az, 'por', '<b>' + hm(e.por.t) + '</b>Pôr', longe);
    if (e && e.nascer) raio(e.nascer.az, 'nascer', '<b>' + hm(e.nascer.t) + '</b>Nascer', longe);
    cone();
  }

  function centra(zoom) {
    if (!S.pos) return;
    var m = $('mapa').getBoundingClientRect(), dx = 0, dy = 0;
    if (largo()) dx = -200;
    else dy = ((m.bottom - $('cartao').getBoundingClientRect().top + 60) - $('topo').getBoundingClientRect().bottom) / 2;
    mapa.setView(S.pos, zoom || mapa.getZoom(), { animate: false });
    mapa.panBy([dx, dy], { animate: false });
  }

  function fixa(ll, arrastando) {
    S.manual = true; S.antiga = false; S.erro = null;
    S.pos = L.latLng(ll.lat, ll.lng);
    calcula();
    if (!arrastando) guarda();
  }

  function guarda() {
    try { localStorage.setItem(CHAVE, JSON.stringify({ lat: S.pos.lat, lng: S.pos.lng })); } catch (e) {}
  }

  mapa.on('zoomend', desenha);
  mapa.on('contextmenu', function (e) { fixa(e.latlng); });

  /* ---------- localização ---------- */

  var vigia = null;
  function recebe(p) {
    var ll = L.latLng(p.coords.latitude, p.coords.longitude), primeira = !S.gps;
    var mudou = primeira || S.gps.distanceTo(ll) > 8;
    S.gps = ll; S.prec = p.coords.accuracy; S.erro = null;
    if (S.manual) return;
    if (!mudou && !S.antiga) { textoOnde(); return; }
    S.pos = ll; S.antiga = false;
    calcula(); guarda();
    if (primeira) centra(16);
  }
  function falha(e) {
    S.erro = e && e.code === 1 ? 'negada' : 'falhou';
    if (vigia != null && e && e.code === 1) { navigator.geolocation.clearWatch(vigia); vigia = null; }
    textoOnde();
  }
  function localiza() {
    if (!navigator.geolocation) { S.erro = 'sem'; textoOnde(); return; }
    if (vigia == null) vigia = navigator.geolocation.watchPosition(recebe, falha, { enableHighAccuracy: true, timeout: 20000, maximumAge: 30000 });
  }

  $('localizar').addEventListener('click', function () {
    S.manual = false;
    if (S.gps) { S.pos = S.gps; S.antiga = false; calcula(); centra(Math.max(mapa.getZoom(), 15)); guarda(); }
    else { S.erro = null; textoOnde(); localiza(); if (S.pos) centra(); }
  });

  /* ---------- contas ---------- */

  function calcula() {
    if (S.pos) {
      var agora = Date.now(), h = hoje();
      if (S.modo === 'auto') {
        var e0 = Astro.dia(h[0], h[1], h[2], S.pos.lat, S.pos.lng);
        S.autoAmanha = e0.por ? agora > e0.por.t : false;
      }
      var d = dataAtiva();
      S.ev = Astro.dia(d[0], d[1], d[2], S.pos.lat, S.pos.lng);
      S.sol = Astro.sol(agora, S.pos.lat, S.pos.lng);
      S.decl = Astro.declinacao(S.pos.lat, S.pos.lng, agora);
    }
    pinta();
  }

  function azAlvo() {
    if (S.alvo === 'agora') return S.sol ? S.sol.az : null;
    var e = S.ev && S.ev[S.alvo];
    return e ? e.az : null;
  }

  /* ---------- telas ---------- */

  function textoOnde() {
    var t;
    if (S.manual) t = 'Ponto escolhido no mapa';
    else if (S.gps) t = 'Sua localização' + (S.prec ? ' · precisão de ' + Math.max(1, Math.round(S.prec)) + ' m' : '');
    else if (S.erro === 'negada') t = S.pos ? 'Localização bloqueada · mostrando o último lugar' : 'Localização bloqueada. Libere nos ajustes do navegador ou escolha o ponto no mapa.';
    else if (S.erro) t = S.pos ? 'Sem sinal de localização · mostrando o último lugar' : 'Não consegui sua localização. Escolha o ponto no mapa.';
    else t = S.pos ? 'Último lugar · procurando sua localização…' : 'Procurando sua localização…';
    $('onde').textContent = t;
    $('localizar').classList.toggle('on', !S.manual && !!S.gps);
    $('dica').textContent = (toque ? 'Segure o dedo no mapa' : 'Clique com o botão direito no mapa') + ' para ver outro lugar.';
  }

  function pintaTopo() {
    var d = dataAtiva(), m = modoReal(), dt = new Date(d[0], d[1], d[2]);
    $('dataTxt').textContent = dt.toLocaleDateString('pt-BR', { weekday: 'short', day: 'numeric', month: 'short' }).replace(/\.,/, ',');
    [].forEach.call($('dias').children, function (b) { b.classList.toggle('on', (b.dataset.dia || 'data') === m); });
    $('outraTxt').textContent = m === 'data'
      ? dt.toLocaleDateString('pt-BR', { day: 'numeric', month: 'short', year: d[0] !== hoje()[0] ? '2-digit' : undefined }).replace(/ de /g, ' ').replace('.', '')
      : 'Outra data';
    $('data').value = d[0] + '-' + ('0' + (d[1] + 1)).slice(-2) + '-' + ('0' + d[2]).slice(-2);
  }

  function pintaCartao() {
    var e = S.ev;
    textoOnde();
    if (!e) return;
    $('hNascer').textContent = e.nascer ? hm(e.nascer.t) : '--:--';
    $('hPor').textContent = e.por ? hm(e.por.t) : '--:--';
    var vazio = e.semDia ? 'O sol não nasce nesta data' : 'O sol não se põe nesta data';
    $('aNascer').textContent = e.nascer ? grau(e.nascer.az) + ' · ' + ponto(e.nascer.az) : vazio;
    $('aPor').textContent = e.por ? grau(e.por.az) + ' · ' + ponto(e.por.az) : '\u00a0';
    $('agoraTxt').textContent = S.sol.alt > -0.833
      ? 'Sol agora a ' + grau(S.sol.az) + ' (' + ponto(S.sol.az) + '), ' + Math.max(0, Math.round(S.sol.alt)) + '° acima do horizonte'
      : 'Agora o sol está abaixo do horizonte';
  }

  var letras = [];
  function montaRosa() {
    var s = '', a, f;
    for (a = 0; a < 360; a += 5) {
      f = a % 30 === 0;
      s += '<line class="tr' + (f ? ' f' : '') + '" y1="-150" y2="' + (-150 + (a % 90 === 0 ? 15 : f ? 11 : 6)) + '" transform="rotate(' + a + ')"/>';
      if (f && a % 90) s += '<text class="numero" data-a="' + a + '" data-r="126">' + a + '</text>';
    }
    [['N', 0], ['L', 90], ['S', 180], ['O', 270]].forEach(function (c) {
      s += '<text class="card' + (c[1] ? '' : ' n') + '" data-a="' + c[1] + '" data-r="118">' + c[0] + '</text>';
    });
    ['por', 'nascer', 'agora'].forEach(function (t) {
      s += '<g class="m ' + t + '" id="m-' + t + '"><line y1="-62" y2="-136"/><circle cy="-150" r="' + (t === 'agora' ? 8 : 10) + '"/></g>';
    });
    $('gira').innerHTML = s;
    letras = [].slice.call($('gira').querySelectorAll('text'));
  }

  function pintaRosa() {
    var e = S.ev, az = azAlvo();
    [].forEach.call($('alvos').children, function (b) { b.classList.toggle('on', b.dataset.alvo === S.alvo); });
    corpo.dataset.alvo = S.alvo;
    [['nascer', e && e.nascer && e.nascer.az], ['por', e && e.por && e.por.az], ['agora', S.sol && S.sol.az]].forEach(function (m) {
      var g = $('m-' + m[0]);
      g.style.display = m[1] == null ? 'none' : '';
      if (m[1] != null) g.setAttribute('transform', 'rotate(' + m[1].toFixed(1) + ')');
      g.classList.toggle('on', m[0] === S.alvo);
    });
    if (S.sol && S.sol.alt <= -0.833 && S.alvo !== 'agora') $('m-agora').style.display = 'none';
    $('m-agora').classList.toggle('baixo', !!S.sol && S.sol.alt <= -0.833);
    $('alvoGrau').textContent = az == null ? '' : grau(az);
    $('alvoNome').textContent = az == null ? '' : ponto(az);
    guia();
  }

  function guia() {
    var az = azAlvo(), g = $('guia'), sub = $('guiaSub'), nome = NOME[S.alvo], hora = '';
    if (S.alvo !== 'agora' && S.ev && S.ev[S.alvo]) hora = ' às ' + hm(S.ev[S.alvo].t);
    $('ativar').hidden = S.sensor !== 'pedir';
    corpo.classList.toggle('girando', S.sensor === 'ligado');
    $('gira').setAttribute('transform', 'rotate(' + (-S.giro).toFixed(1) + ')');
    letras.forEach(function (t) {
      var a = +t.dataset.a;
      t.setAttribute('transform', 'rotate(' + a + ') translate(0,-' + t.dataset.r + ') rotate(' + (S.giro - a).toFixed(1) + ')');
    });
    var norte = '';
    if (S.pos) norte = 'Norte verdadeiro · declinação magnética de ' + S.decl.toFixed(1).replace('.', ',').replace('-', '\u2212') + '°' + (S.sensor === 'ligado' ? ' já corrigida' : '');
    if (S.sensor === 'ligado' && S.precRumo > 0) norte += ' · bússola com precisão de ' + Math.round(S.precRumo) + '°';
    $('norteTxt').textContent = norte;

    if (az == null) {
      g.textContent = !S.pos ? 'Sem localização ainda' : S.ev && S.ev.semDia ? 'O sol não nasce nesta data' : 'O sol não se põe nesta data';
      sub.textContent = !S.pos ? 'Volte ao mapa e escolha um ponto.' : '';
      corpo.classList.remove('alinhado');
      return;
    }
    if (S.sensor !== 'ligado') {
      g.textContent = (S.alvo === 'agora' ? 'Sol agora' : nome.charAt(0).toUpperCase() + nome.slice(1) + hora);
      sub.textContent = S.sensor === 'pedir' ? 'Ative a bússola e gire o celular até a marca colorida chegar na seta.'
        : S.sensor === 'negada' ? 'O sensor de movimento está bloqueado neste navegador. O mostrador fica com o norte para cima.'
        : 'Mostrador com o norte para cima. No celular ele gira junto com você.';
      corpo.classList.remove('alinhado');
      return;
    }
    var dif = menor(az - S.rumo), reto = Math.abs(dif) <= 3;
    if (reto && !corpo.classList.contains('alinhado') && navigator.vibrate) navigator.vibrate(25);
    corpo.classList.toggle('alinhado', reto);
    g.textContent = reto ? 'De frente para o ' + nome : Math.round(Math.abs(dif)) + '° à ' + (dif > 0 ? 'direita' : 'esquerda');
    sub.textContent = (S.alvo === 'agora' && S.sol.alt <= -0.833 ? 'O sol está abaixo do horizonte. ' : S.alvo === 'agora' ? '' : nome.charAt(0).toUpperCase() + nome.slice(1) + hora + '. ')
      + 'Você aponta para ' + grau(S.rumo) + ' (' + ponto(S.rumo) + ').';
  }

  function cone() {
    var c = pino && pino.getElement() && pino.getElement().querySelector('.cone');
    if (c && S.rumo != null) c.style.transform = 'rotate(' + S.rumo.toFixed(0) + 'deg)';
  }

  function pintaDia() {
    var e = S.ev, d = dataAtiva(), ini = new Date(d[0], d[1], d[2]).getTime(), fim = new Date(d[0], d[1], d[2] + 1).getTime();
    var dt = new Date(d[0], d[1], d[2]).toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });
    if (!e) { $('diaSub').textContent = dt; return; }
    var sol = e.nascer && e.por ? e.por.t - e.nascer.t : e.semNoite ? DIA : 0, min = Math.round(sol / 6e4);
    $('diaSub').textContent = dt + ' · ' + (e.semNoite ? 'sol o dia inteiro' : e.semDia ? 'sem sol' : Math.floor(min / 60) + ' h ' + ('0' + min % 60).slice(-2) + ' min de sol');

    function p(t) { return Math.max(0, Math.min(100, (t - ini) / (fim - ini) * 100)).toFixed(2) + '%'; }
    var paradas = [];
    function para(cor, t) { if (t != null) paradas.push('var(--' + cor + ') ' + p(t)); }
    para('noite', e.nautico.ini); para('crep', e.civil.ini);
    if (e.nascer) { para('aurora', e.nascer.t); para('claro', e.nascer.t + 45 * 6e4); }
    if (e.por) { para('claro', e.por.t - 45 * 6e4); para('aurora', e.por.t); }
    para('crep', e.civil.fim); para('noite', e.nautico.fim);
    $('faixa').style.background = paradas.length > 1 ? 'linear-gradient(90deg,var(--noite) 0%,' + paradas.join(',') + ',var(--noite) 100%)'
      : e.semNoite ? 'var(--claro)' : 'var(--noite)';
    var agora = Date.now(), marca = $('marca');
    marca.hidden = !(agora >= ini && agora < fim);
    marca.style.left = p(agora);

    function li(t, titulo, sub, sigla, classe) {
      return t == null ? '' : '<li' + (classe ? ' class="' + classe + '"' : '') + '><time>' + hm(t) + '</time><div><b>' + titulo + '</b><span>' + sub + '</span></div>' + (sigla ? '<em>' + sigla + '</em>' : '') + '</li>';
    }
    var lado = e.pino.alt > 89.2 ? 'a pino' : (Math.abs(menor(e.pino.az)) < 90 ? 'ao norte' : 'ao sul');
    $('linha').innerHTML =
      li(e.nautico.ini, 'Primeira claridade', 'crepúsculo náutico', 'ICMN') +
      li(e.civil.ini, 'Começa a clarear', 'crepúsculo civil', 'ICMC') +
      li(e.nascer && e.nascer.t, 'Nascer do sol', e.nascer ? grau(e.nascer.az) + ' · ' + ponto(e.nascer.az) : '', '', 'sol') +
      li(e.pino.t, 'Sol mais alto', Math.round(e.pino.alt) + '° de altura, ' + lado, '') +
      li(e.por && e.por.t, 'Pôr do sol', e.por ? grau(e.por.az) + ' · ' + ponto(e.por.az) : '', '', 'sol p') +
      li(e.civil.fim, 'Escurece', 'fim do crepúsculo civil', 'FCVC') +
      li(e.nautico.fim, 'Noite fechada', 'fim do crepúsculo náutico', 'FCVN');
    $('fusoTxt').textContent = 'Horários no fuso deste aparelho.' + (S.manual ? ' Se o ponto escolhido fica em outro fuso, faça a conversão.' : '');
  }

  function pinta() {
    pintaTopo(); pintaCartao(); desenha(); pintaRosa(); pintaDia();
  }

  /* ---------- bússola ---------- */

  var quadro = 0;
  function gira(ev) {
    var h;
    if (typeof ev.webkitCompassHeading === 'number') {
      if (ev.webkitCompassHeading < 0) return;
      h = ev.webkitCompassHeading; S.precRumo = ev.webkitCompassAccuracy;
    } else if (ev.absolute === true && ev.alpha != null) h = 360 - ev.alpha;
    else return;
    h += ((screen.orientation && screen.orientation.angle) || window.orientation || 0) + S.decl;
    h = ((h % 360) + 360) % 360;
    if (S.rumo == null) { S.rumo = h; S.giro = h; }
    else { var passo = menor(h - S.rumo) * 0.3; S.rumo = ((S.rumo + passo) % 360 + 360) % 360; S.giro += passo; }
    S.sensor = 'ligado';
    if (!quadro) quadro = requestAnimationFrame(function () { quadro = 0; guia(); cone(); });
  }
  function escuta() {
    addEventListener('deviceorientationabsolute', gira);
    addEventListener('deviceorientation', gira);
  }
  var D = window.DeviceOrientationEvent;
  if (D && toque) {
    escuta();
    if (typeof D.requestPermission === 'function') S.sensor = 'pedir';
  }

  $('ativar').addEventListener('click', function () {
    D.requestPermission().then(function (r) {
      if (S.sensor !== 'ligado') S.sensor = r === 'granted' ? 'nada' : 'negada';
      guia();
    }).catch(function () { S.sensor = 'negada'; guia(); });
  });

  /* ---------- controles ---------- */

  $('dias').addEventListener('click', function (e) {
    var b = e.target.closest('button');
    if (!b) return;
    S.modo = b.dataset.dia; calcula();
  });
  $('data').addEventListener('change', function () {
    var v = this.value.split('-').map(Number);
    if (v.length !== 3 || !v[0]) return;
    S.data = [v[0], v[1] - 1, v[2]];
    S.modo = igual(S.data, hoje()) ? 'hoje' : igual(S.data, soma(hoje(), 1)) ? 'amanha' : 'data';
    calcula();
  });
  $('outra').addEventListener('click', function () {
    try { $('data').showPicker(); } catch (e) {}
  });
  $('alvos').addEventListener('click', function (e) {
    var b = e.target.closest('button');
    if (b) { S.alvo = b.dataset.alvo; pintaRosa(); }
  });

  function tela(nome) {
    if (['mapa', 'bussola', 'dia'].indexOf(nome) < 0) nome = 'mapa';
    corpo.dataset.tela = nome;
    [].forEach.call($('abas').children, function (b) { b.classList.toggle('on', b.dataset.tela === nome); });
    if (nome === 'mapa') mapa.invalidateSize();
  }
  $('abas').addEventListener('click', function (e) {
    var b = e.target.closest('button');
    if (!b) return;
    if (location.hash.slice(1) === b.dataset.tela) tela(b.dataset.tela); else location.hash = b.dataset.tela;
  });
  addEventListener('hashchange', function () { tela(location.hash.slice(1)); });

  function mede() {
    document.documentElement.style.setProperty('--topoH', $('topo').offsetHeight + 'px');
  }
  addEventListener('resize', function () { mede(); mapa.invalidateSize(); desenha(); });
  document.addEventListener('visibilitychange', function () { if (!document.hidden) calcula(); });
  setInterval(calcula, 30000);

  montaRosa();
  mede();
  tela(location.hash.slice(1));
  calcula();
  if (S.pos) centra(16);
  localiza();

  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(function () {});
})();
