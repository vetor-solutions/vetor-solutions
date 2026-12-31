(function () {
  'use strict';

  var RAD = Math.PI / 180, DIA = 864e5;
  var CHAVE = 'bussola-solar';
  var PONTOS = ['norte', 'nor-nordeste', 'nordeste', 'lés-nordeste', 'leste', 'lés-sudeste', 'sudeste', 'sul-sudeste',
    'sul', 'sul-sudoeste', 'sudoeste', 'oés-sudoeste', 'oeste', 'oés-noroeste', 'noroeste', 'nor-noroeste'];
  var NOME = { nascer: 'nascer do sol', por: 'pôr do sol', agora: 'sol' };
  var CURTO = { nascer: 'Nascer', por: 'Pôr', agora: 'Sol agora' };

  var $ = function (id) { return document.getElementById(id); };
  var corpo = document.body;
  var toque = matchMedia('(hover: none)').matches;

  var salvo = {};
  try { salvo = JSON.parse(localStorage.getItem(CHAVE)) || {}; } catch (e) {}

  var S = {
    pos: null, gps: null, prec: null, manual: false, antiga: false, erro: null,
    modo: 'auto', autoAmanha: new Date().getHours() >= 6, data: null,
    ev: null, sol: null, decl: 0, aberto: false,
    bussola: !!salvo.bussola, alvo: 'nascer', rumo: null, giro: 0, precRumo: null, sensor: 'nada'
  };

  function hm(t) { return t == null ? '--:--' : new Date(t).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }); }
  function ponto(az) { return PONTOS[Math.round(az / 22.5) % 16]; }
  function grau(az) { return (Math.round(az) % 360) + '°'; }
  function menor(a) { return ((a % 360) + 540) % 360 - 180; }
  function virg(n, casas) { return n.toFixed(casas).replace('.', ',').replace('-', '\u2212'); }
  function hoje() { var n = new Date(); return [n.getFullYear(), n.getMonth(), n.getDate()]; }
  function soma(d, k) { var x = new Date(d[0], d[1], d[2] + k); return [x.getFullYear(), x.getMonth(), x.getDate()]; }
  function igual(a, b) { return a[0] === b[0] && a[1] === b[1] && a[2] === b[2]; }
  function largo() { return innerWidth >= 900; }
  function curta(d) {
    return new Date(d[0], d[1], d[2]).toLocaleDateString('pt-BR', { weekday: 'short', day: 'numeric', month: 'short' }).replace(/\./g, '').replace(' de ', ' ');
  }
  function longa(d) { return new Date(d[0], d[1], d[2]).toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' }); }

  function modoReal() { return S.modo === 'auto' ? (S.autoAmanha ? 'amanha' : 'hoje') : S.modo; }
  function dataAtiva() {
    var m = modoReal();
    return m === 'data' ? S.data : m === 'amanha' ? soma(hoje(), 1) : hoje();
  }
  function prefixo() { var m = modoReal(); return m === 'hoje' ? 'hoje' : m === 'amanha' ? 'amanhã' : ''; }

  /* ---------- mapa ---------- */

  var q = /[?&]ll=(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/.exec(location.search);
  if (q) { S.pos = L.latLng(+q[1], +q[2]); S.manual = true; }
  else if (typeof salvo.lat === 'number') { S.pos = L.latLng(salvo.lat, salvo.lng); S.antiga = true; }

  var mapa = L.map('mapa', { zoomControl: false, attributionControl: false, zoomSnap: 0.5, worldCopyJump: true })
    .setView(S.pos || [-15.6, -52], S.pos ? 16 : 4);
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19 }).addTo(mapa);
  L.control.zoom({ position: 'bottomright', zoomInTitle: 'Aproximar', zoomOutTitle: 'Afastar' }).addTo(mapa);
  var camada = L.layerGroup().addTo(mapa), eu = null, alfinete = null;

  function px(az, dist) {
    var z = mapa.getZoom(), p = mapa.project(S.pos, z);
    return mapa.unproject(L.point(p.x + Math.sin(az * RAD) * dist, p.y - Math.cos(az * RAD) * dist), z);
  }

  function raio(az, tipo, texto, dist) {
    var fim = px(az, Math.min(3000, 256 * Math.pow(2, mapa.getZoom()) / 3)), forte = tipo === 'nascer';
    L.polyline([S.pos, fim], { className: 'raio b-' + tipo, weight: forte ? 10 : 7, interactive: false }).addTo(camada);
    L.polyline([S.pos, fim], { className: 'raio ' + tipo, weight: forte ? 6 : 4, dashArray: tipo === 'agora' ? '2 10' : null, interactive: false }).addTo(camada);
    L.marker(px(az, dist), {
      icon: L.divIcon({ className: 'rot', html: '<span class="chip ' + tipo + '">' + texto + '</span>', iconSize: null }),
      interactive: false, keyboard: false
    }).addTo(camada);
  }

  function marcadores() {
    if (S.gps) {
      if (!eu) {
        eu = L.marker(S.gps, {
          icon: L.divIcon({ className: 'eu', html: '<i class="cone"></i><b></b>', iconSize: [30, 30], iconAnchor: [15, 15] }),
          interactive: false, keyboard: false, zIndexOffset: 500
        }).addTo(mapa);
      } else eu.setLatLng(S.gps);
    }
    var fixo = S.pos && (S.manual || !S.gps);
    if (fixo && !alfinete) {
      alfinete = L.marker(S.pos, {
        icon: L.divIcon({ className: 'alfinete', html: '<svg viewBox="0 0 36 46"><path d="M18 44C8 31 3 24 3 17a15 15 0 0 1 30 0c0 7-5 14-15 27z"/><circle cx="18" cy="17" r="6"/></svg>', iconSize: [36, 46], iconAnchor: [18, 44] }),
        draggable: true, zIndexOffset: 1000, keyboard: false
      }).addTo(mapa);
      alfinete.on('drag', function () { fixa(alfinete.getLatLng(), true); });
      alfinete.on('dragend', guarda);
    } else if (fixo && !alfinete.getLatLng().equals(S.pos)) alfinete.setLatLng(S.pos);
    else if (!fixo && alfinete) { mapa.removeLayer(alfinete); alfinete = null; }
  }

  function desenha() {
    camada.clearLayers();
    if (!S.pos) return;
    marcadores();
    var e = S.ev, p = prefixo(), longe = largo() ? 170 : 104;
    if (S.sol && S.sol.alt > -0.833) raio(S.sol.az, 'agora', 'Sol agora', 74);
    if (e && e.por) raio(e.por.az, 'por', '<b>' + hm(e.por.t) + '</b>Pôr', longe);
    if (e && e.nascer) raio(e.nascer.az, 'nascer', '<b>' + hm(e.nascer.t) + '</b>Nascer' + (p ? ' ' + p : ''), longe);
    cone();
  }

  function centra(zoom) {
    if (!S.pos) return;
    var m = $('mapa').getBoundingClientRect(), dx = 0, dy = 0;
    if (largo()) dx = -200;
    else dy = ((m.bottom - $('cartao').getBoundingClientRect().top) - $('topo').getBoundingClientRect().bottom) / 2;
    mapa.setView(S.pos, zoom || mapa.getZoom(), { animate: false });
    mapa.panBy([dx, dy], { animate: false });
  }

  function fixa(ll, arrastando) {
    S.manual = true; S.antiga = false;
    S.pos = L.latLng(ll.lat, ll.lng);
    calcula();
    if (!arrastando) guarda();
  }

  function guarda() {
    try { localStorage.setItem(CHAVE, JSON.stringify({ lat: S.pos && S.pos.lat, lng: S.pos && S.pos.lng, bussola: S.bussola })); } catch (e) {}
  }

  mapa.on('zoomend', desenha);
  mapa.on('click', function (e) { fixa(e.latlng); });
  mapa.on('contextmenu', function (e) { fixa(e.latlng); });

  /* ---------- localização ---------- */

  var vigia = null;
  function recebe(p) {
    var ll = L.latLng(p.coords.latitude, p.coords.longitude), primeira = !S.gps;
    var mudou = primeira || S.gps.distanceTo(ll) > 8;
    S.gps = ll; S.prec = p.coords.accuracy; S.erro = null;
    if (S.manual) { marcadores(); textoOnde(); return; }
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
    if (S.gps) { S.manual = false; S.pos = S.gps; S.antiga = false; calcula(); centra(Math.max(mapa.getZoom(), 15)); guarda(); }
    else { S.erro = null; textoOnde(); localiza(); }
  });

  /* ---------- contas ---------- */

  function calcula() {
    if (S.pos) {
      var agora = Date.now(), h = hoje();
      if (S.modo === 'auto') {
        var e0 = Astro.dia(h[0], h[1], h[2], S.pos.lat, S.pos.lng);
        S.autoAmanha = agora > (e0.nascer ? e0.nascer.t : e0.pino.t);
      }
      var d = dataAtiva();
      S.ev = Astro.dia(d[0], d[1], d[2], S.pos.lat, S.pos.lng);
      S.sol = Astro.sol(agora, S.pos.lat, S.pos.lng);
      S.decl = Astro.declinacao(S.pos.lat, S.pos.lng, agora);
      buscaTempo();
    }
    pinta();
  }

  function azAlvo() {
    if (S.alvo === 'agora') return S.sol ? S.sol.az : null;
    var e = S.ev && S.ev[S.alvo];
    return e ? e.az : null;
  }

  /* ---------- barra de baixo ---------- */

  function textoOnde() {
    var t, toca = toque ? 'Toque' : 'Clique';
    if (S.manual) t = 'A partir do ponto marcado no mapa';
    else if (S.gps) t = 'A partir de onde você está · ' + toca.toLowerCase() + ' no mapa para marcar outro lugar';
    else if (S.erro === 'negada') t = S.pos ? 'Localização bloqueada · mostrando o último lugar' : 'Localização bloqueada. ' + toca + ' no mapa para marcar o lugar.';
    else if (S.erro) t = S.pos ? 'Sem sinal de localização · mostrando o último lugar' : 'Não achei sua localização. ' + toca + ' no mapa para marcar o lugar.';
    else t = S.pos ? 'Último lugar · procurando sua localização…' : 'Procurando sua localização…';
    $('onde').textContent = t;
    $('localizar').classList.toggle('on', !S.manual && !!S.gps);
    $('localizar').classList.toggle('manual', S.manual);
  }

  function pintaTopo() {
    var d = dataAtiva(), m = modoReal();
    $('rHoje').textContent = curta(hoje());
    $('rAmanha').textContent = curta(soma(hoje(), 1));
    [].forEach.call($('dias').children, function (b) { b.classList.toggle('on', (b.dataset.dia || 'data') === m); });
    $('outraTxt').textContent = m === 'data' ? curta(d) : 'Outra data';
    $('data').value = d[0] + '-' + ('0' + (d[1] + 1)).slice(-2) + '-' + ('0' + d[2]).slice(-2);
  }

  function pintaCartao() {
    var e = S.ev, d = dataAtiva(), p = prefixo();
    textoOnde();
    $('quando').textContent = (p ? p + ', ' : '') + longa(d);
    $('tNascer').textContent = d[1] === 0 && d[2] === 1 ? '1º nascer do sol de ' + d[0] : 'Nascer do sol';
    $('resumo').setAttribute('aria-expanded', S.aberto);
    $('mais').hidden = !S.aberto;
    $('dica').textContent = 'Arraste o alfinete para ajustar o ponto. O botão de mira volta para onde você está.';
    if (!e) { $('aviso').hidden = true; return; }
    $('hNascer').textContent = e.nascer ? hm(e.nascer.t) : '--:--';
    $('hPor').textContent = e.por ? hm(e.por.t) : '--:--';
    $('aNascer').textContent = e.nascer ? grau(e.nascer.az) + ' · ' + ponto(e.nascer.az) : e.semDia ? 'O sol não nasce nesta data' : 'O sol não se põe nesta data';
    $('aPor').textContent = e.por ? grau(e.por.az) + ' · ' + ponto(e.por.az) : '';
    $('aviso').hidden = !(p === 'hoje' && e.nascer && Date.now() > e.nascer.t);
    $('agoraTxt').textContent = S.sol.alt > -0.833
      ? 'Sol agora a ' + grau(S.sol.az) + ' (' + ponto(S.sol.az) + '), ' + Math.max(0, Math.round(S.sol.alt)) + '° acima do horizonte.'
      : 'Agora o sol está abaixo do horizonte.';
    $('norteTxt').textContent = 'Direções pelo norte verdadeiro. Declinação magnética aqui: ' + virg(S.decl, 1) + '°' + (S.sensor === 'ligado' ? ', já corrigida na bússola.' : '.');
  }

  $('resumo').addEventListener('click', function () { S.aberto = !S.aberto; pintaCartao(); });
  $('verAmanha').addEventListener('click', function () { S.modo = 'amanha'; calcula(); });

  /* ---------- bússola sobre o mapa ---------- */

  var letras = [];
  function montaRosa() {
    var s = '', a, f;
    for (a = 0; a < 360; a += 10) {
      f = a % 90 === 0;
      s += '<line class="tr' + (a % 30 === 0 ? ' f' : '') + '" y1="-150" y2="' + (f ? -128 : a % 30 === 0 ? -136 : -142) + '" transform="rotate(' + a + ')"/>';
    }
    [['N', 0], ['L', 90], ['S', 180], ['O', 270]].forEach(function (c) {
      s += '<text class="card' + (c[1] ? '' : ' n') + '" data-a="' + c[1] + '">' + c[0] + '</text>';
    });
    ['por', 'nascer', 'agora'].forEach(function (t) {
      s += '<g class="m ' + t + '" id="m-' + t + '"><line y1="-70" y2="-132"/><circle cy="-150" r="' + (t === 'agora' ? 13 : 17) + '"/></g>';
    });
    $('gira').innerHTML = s;
    letras = [].slice.call($('gira').querySelectorAll('text'));
  }

  function pintaRosa() {
    var e = S.ev, az = azAlvo();
    corpo.dataset.alvo = S.alvo;
    $('bussola').hidden = !S.bussola || !toque;
    $('bussolaBtn').classList.toggle('on', S.bussola);
    $('bussolaBtn').setAttribute('aria-pressed', S.bussola);
    [['nascer', e && e.nascer && e.nascer.az], ['por', e && e.por && e.por.az], ['agora', S.sol && S.sol.az]].forEach(function (m) {
      var g = $('m-' + m[0]);
      g.style.display = m[1] == null ? 'none' : '';
      if (m[1] != null) g.setAttribute('transform', 'rotate(' + m[1].toFixed(1) + ')');
      g.classList.toggle('on', m[0] === S.alvo);
    });
    if (S.sol && S.sol.alt <= -0.833 && S.alvo !== 'agora') $('m-agora').style.display = 'none';
    $('m-agora').classList.toggle('baixo', !!S.sol && S.sol.alt <= -0.833);
    $('alvoGrau').textContent = az == null ? '' : grau(az);
    guia();
  }

  function guia() {
    var az = azAlvo(), g = $('guia');
    corpo.classList.toggle('girando', S.sensor === 'ligado');
    $('gira').setAttribute('transform', 'rotate(' + (-S.giro).toFixed(1) + ')');
    letras.forEach(function (t) {
      var a = +t.dataset.a;
      t.setAttribute('transform', 'rotate(' + a + ') translate(0,-104) rotate(' + (S.giro - a).toFixed(1) + ')');
    });
    if (az == null) { g.textContent = ''; corpo.classList.remove('alinhado'); return; }
    if (S.sensor !== 'ligado') {
      corpo.classList.remove('alinhado');
      g.textContent = S.sensor === 'pedir' ? 'Toque para ligar a bússola' : S.sensor === 'negada' ? 'Sensor bloqueado. ' + CURTO[S.alvo] + ' a ' + grau(az) : CURTO[S.alvo] + ' a ' + grau(az);
      return;
    }
    var dif = menor(az - S.rumo), reto = Math.abs(dif) <= 3;
    if (reto && !corpo.classList.contains('alinhado') && navigator.vibrate) navigator.vibrate(25);
    corpo.classList.toggle('alinhado', reto);
    g.textContent = reto ? 'De frente para o ' + NOME[S.alvo] : CURTO[S.alvo] + ': ' + Math.round(Math.abs(dif)) + '° à ' + (dif > 0 ? 'direita' : 'esquerda');
  }

  function cone() {
    var c = eu && eu.getElement() && eu.getElement().querySelector('.cone');
    if (c && S.rumo != null) c.style.transform = 'rotate(' + S.rumo.toFixed(0) + 'deg)';
  }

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
  var D = window.DeviceOrientationEvent;
  if (D && toque) {
    addEventListener('deviceorientationabsolute', gira);
    addEventListener('deviceorientation', gira);
    if (typeof D.requestPermission === 'function') S.sensor = 'pedir';
  }
  function pede() {
    if (S.sensor !== 'pedir') return;
    D.requestPermission().then(function (r) {
      if (S.sensor !== 'ligado') S.sensor = r === 'granted' ? 'nada' : 'negada';
      guia();
    }).catch(function () { S.sensor = 'negada'; guia(); });
  }
  $('bussolaBtn').addEventListener('click', function () {
    S.bussola = !S.bussola;
    if (S.bussola) pede();
    guarda(); pintaRosa();
  });
  $('bussola').addEventListener('click', function () {
    if (S.sensor === 'pedir') { pede(); return; }
    S.alvo = S.alvo === 'nascer' ? 'por' : S.alvo === 'por' ? 'agora' : 'nascer';
    pintaRosa();
  });

  /* ---------- tempo e maré ---------- */

  var tempo = { chave: null, estado: 'nada', ar: null, mar: null }, espera = 0;

  function pega(url, fim) {
    fetch(url).then(function (r) { return r.json(); }).then(function (d) { fim(d && !d.error ? d : null); }).catch(function () { fim(null); });
  }

  function buscaTempo() {
    var k = S.pos.lat.toFixed(2) + ',' + S.pos.lng.toFixed(2);
    clearTimeout(espera);
    if (k === tempo.chave) return;
    espera = setTimeout(function () {
      var lat = S.pos.lat, lng = S.pos.lng, base = 'latitude=' + lat.toFixed(3) + '&longitude=' + lng.toFixed(3) + '&timeformat=unixtime&hourly=';
      tempo = { chave: k, estado: 'buscando', ar: null, mar: null };
      pintaTempo();
      pega('https://api.open-meteo.com/v1/forecast?forecast_days=16&' + base + 'temperature_2m,cloud_cover,visibility,wind_speed_10m,wind_direction_10m,precipitation_probability', function (d) {
        if (tempo.chave !== k) return;
        tempo.ar = d && d.hourly; tempo.estado = tempo.ar ? 'ok' : 'erro';
        pintaTempo();
      });
      pega('https://marine-api.open-meteo.com/v1/marine?' + base + 'wave_height,sea_level_height_msl,sea_surface_temperature', function (d) {
        if (tempo.chave !== k) return;
        var perto = d && d.hourly && L.latLng(d.latitude, d.longitude).distanceTo([lat, lng]) < 30000;
        tempo.mar = perto ? d.hourly : false;
        pintaTempo();
      });
    }, 700);
  }

  function em(h, nome, t) {
    var T = h.time, v = h[nome], s = t / 1000, i, f;
    if (!v || s < T[0] || s > T[T.length - 1]) return null;
    i = Math.min(T.length - 2, Math.floor((s - T[0]) / 3600));
    if (v[i] == null || v[i + 1] == null) return v[i] == null ? v[i + 1] : v[i];
    f = (s - T[i]) / 3600;
    return nome === 'wind_direction_10m' ? v[f < 0.5 ? i : i + 1] : v[i] + (v[i + 1] - v[i]) * f;
  }

  function mares(h, ini, fim) {
    var T = h.time, v = h.sea_level_height_msl, lista = [], i, a, b, c, den, d, alta;
    if (!v) return lista;
    for (i = 1; i < T.length - 1; i++) {
      a = v[i - 1]; b = v[i]; c = v[i + 1];
      if (a == null || b == null || c == null) continue;
      alta = b >= a && b > c;
      if (!alta && !(b <= a && b < c)) continue;
      den = a - 2 * b + c; d = den ? 0.5 * (a - c) / den : 0;
      var t = (T[i] + d * 3600) * 1000;
      if (t >= ini && t < fim) lista.push({ t: t, alta: alta, m: b - 0.25 * (a - c) * d });
    }
    return lista;
  }

  function ceu(n) { return n < 20 ? 'Céu limpo' : n < 50 ? 'Poucas nuvens' : n < 80 ? 'Nublado' : 'Encoberto'; }
  function chance(n, chuva) {
    if (chuva != null && chuva >= 60) return 'Deve chover nessa hora.';
    return (n < 50 ? 'Deve dar para ver o sol.' : n < 80 ? 'Pode dar para ver o sol.' : 'Difícil ver o sol.') + (chuva != null && chuva >= 35 ? ' Pode chover.' : '');
  }

  function quadroTempo(titulo, t) {
    var n = em(tempo.ar, 'cloud_cover', t);
    if (n == null) return '';
    return '<article class="vidro previsao"><header><b>' + titulo + '</b><time>' + hm(t) + '</time></header>' +
      '<p class="veredito">' + ceu(n) + '</p><p class="sub">' + chance(n, em(tempo.ar, 'precipitation_probability', t)) + '</p></article>';
  }

  function pintaTempo() {
    var cx = $('tempoCx'), e = S.ev, d = dataAtiva(), p = prefixo(), s = '', linhas = '';
    $('tempoSub').textContent = (p ? p + ', ' : '') + longa(d) + ' · ' + (S.manual ? 'no ponto marcado' : 'onde você está');
    if (!S.pos) { cx.innerHTML = '<p class="vazio">Sem localização ainda. Marque um ponto no mapa.</p>'; return; }
    if (tempo.estado === 'buscando' || tempo.estado === 'nada' || !e) { cx.innerHTML = '<p class="vazio">Buscando a previsão…</p>'; return; }
    function li(rot, txt) { linhas += '<li><b>' + rot + '</b><span>' + txt + '</span></li>'; }
    if (tempo.estado === 'erro') s = '<p class="vazio">Não consegui buscar a previsão do tempo agora. Confira a internet e abra de novo.</p>';
    else {
      if (e.nascer) s += quadroTempo('Nascer do sol', e.nascer.t);
      if (e.por) s += quadroTempo('Pôr do sol', e.por.t);
      if (!s) s = '<p class="vazio">Só existe previsão para os próximos 16 dias. Escolha uma data mais perto.</p>';
      else {
        var ref = e.nascer ? e.nascer.t : e.pino.t, vento = em(tempo.ar, 'wind_speed_10m', ref), dir = em(tempo.ar, 'wind_direction_10m', ref), vis = em(tempo.ar, 'visibility', ref);
        if (vento != null) li('Vento', (vento < 6 ? 'Calmo' : vento < 20 ? 'Fraco' : vento < 39 ? 'Moderado' : 'Forte') + ', ' + Math.round(vento) + ' km/h' + (dir == null ? '' : ' de ' + ponto(dir)));
        if (vis != null && vis < 5000) li('Névoa', 'Visibilidade de ' + virg(vis / 1000, 1) + ' km');
      }
    }
    if (tempo.mar) {
      var ini = new Date(d[0], d[1], d[2]).getTime(), lista = mares(tempo.mar, ini, ini + DIA);
      var onda = em(tempo.mar, 'wave_height', e.pino.t), agua = em(tempo.mar, 'sea_surface_temperature', e.pino.t), mar = [];
      if (onda != null) mar.push('Ondas de ' + virg(onda, 1) + ' m');
      if (agua != null) mar.push('água a ' + Math.round(agua) + '°');
      if (mar.length) li('Mar', mar.join(', '));
      if (lista.length) li('Maré', '<span class="mares">' + lista.map(function (m) { return '<i>' + hm(m.t) + '<small>' + (m.alta ? 'alta' : 'baixa') + '</small></i>'; }).join('') + '</span>');
    } else if (tempo.mar === false) li('Mar', 'Longe daqui. Marque uma praia no mapa para ver a maré.');
    cx.innerHTML = s + (linhas ? '<ul class="vidro linhas">' + linhas + '</ul>' : '');
  }

  /* ---------- feed ---------- */

  var API = 'https://vetor-sunhub.vetorsolutions.workers.dev';
  var F = { posts: [], mais: false, hora: 0, estado: 'nada', eu: null, foto: null };

  function aparelho() {
    if (F.eu) return F.eu;
    var v = null, a, i;
    try { v = localStorage.getItem('sunhub-eu'); } catch (e) {}
    if (!/^[A-Za-z0-9_-]{16,40}$/.test(v || '')) {
      a = new Uint8Array(20); crypto.getRandomValues(a); v = '';
      for (i = 0; i < a.length; i++) v += 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_'.charAt(a[i] % 64);
      try { localStorage.setItem('sunhub-eu', v); } catch (e) {}
    }
    return (F.eu = v);
  }
  function limpo(t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function manda(rota, corpo) {
    return fetch(API + rota, { method: 'POST', body: corpo instanceof FormData ? corpo : JSON.stringify(corpo) })
      .then(function (r) { return r.json().then(function (d) { d.status = r.status; return d; }); });
  }

  function carregaFeed(mais) {
    if (F.estado === 'buscando') return;
    var ultimo = mais && F.posts.length ? F.posts[F.posts.length - 1].criado : 0;
    if (!mais) F.estado = 'buscando';
    pintaFeed();
    fetch(API + '/feed?eu=' + aparelho() + (ultimo ? '&antes=' + ultimo : '')).then(function (r) { return r.json(); }).then(function (d) {
      if (!d.posts) throw 0;
      F.posts = mais ? F.posts.concat(d.posts) : d.posts; F.mais = d.mais; F.hora = Date.now(); F.estado = 'ok';
      pintaFeed();
    }).catch(function () { F.estado = F.posts.length ? 'ok' : 'erro'; pintaFeed(); });
  }

  function cartao(p) {
    var prop = Math.max(0.8, Math.min(1.91, p.w && p.h ? p.w / p.h : 1.5)), nasc = p.tipo === 'nascer', meta = nasc ? 'Nascer do sol' : 'Pôr do sol';
    if (p.lugar) meta += ' · ' + limpo(p.lugar);
    if (p.quando) meta += ' · ' + new Date(p.quando).toLocaleDateString('pt-BR', { day: 'numeric', month: 'short' }).replace('.', '').replace(' de ', ' ') + ', ' + hm(p.quando);
    return '<article class="vidro post" data-id="' + p.id + '">' +
      '<img loading="lazy" src="' + API + '/foto/' + p.id + '" style="aspect-ratio:' + prop.toFixed(3) + '" alt="Foto do ' + (nasc ? 'nascer' : 'pôr') + ' do sol">' +
      '<footer><span class="bola" style="background:hsl(' + (p.cor | 0) + ' 45% 42%)">' + limpo(p.apelido.charAt(0)) + '</span>' +
      '<div><b>' + limpo(p.apelido) + '</b><small>' + meta + '</small></div>' +
      '<button type="button" class="curtir' + (p.curti ? ' on' : '') + '" aria-pressed="' + !!p.curti + '" aria-label="Curtir"><svg viewBox="0 0 24 24"><path d="M12 20.5 4.6 13a4.6 4.6 0 0 1 6.5-6.5l.9.9.9-.9A4.6 4.6 0 0 1 19.4 13z"/></svg><i>' + p.curtidas + '</i></button>' +
      '<button type="button" class="acao">' + (p.meu ? 'Apagar minha foto' : 'Denunciar foto') + '</button></footer></article>';
  }

  function pintaFeed() {
    var cx = $('feedCx');
    $('maisFeed').hidden = !(F.estado === 'ok' && F.mais);
    if (F.estado === 'buscando' && !F.posts.length) cx.innerHTML = '<p class="vazio">Buscando as fotos…</p>';
    else if (F.estado === 'erro') cx.innerHTML = '<p class="vazio">Não consegui abrir o feed agora. Confira a internet e tente de novo.</p>';
    else if (F.estado === 'ok' && !F.posts.length) cx.innerHTML = '<p class="vazio">Ainda não tem foto por aqui. A primeira pode ser a sua.</p>';
    else if (F.estado === 'ok') cx.innerHTML = F.posts.map(cartao).join('');
  }

  $('maisFeed').addEventListener('click', function () { carregaFeed(true); });
  $('feedCx').addEventListener('click', function (e) {
    var b = e.target.closest('button'), art = b && b.closest('.post'), p, i;
    if (!art) return;
    for (i = 0; i < F.posts.length; i++) if (F.posts[i].id === art.dataset.id) p = F.posts[i];
    if (!p) return;
    if (b.classList.contains('curtir')) {
      p.curti = !p.curti; p.curtidas = Math.max(0, p.curtidas + (p.curti ? 1 : -1));
      b.classList.toggle('on', p.curti); b.setAttribute('aria-pressed', p.curti); b.querySelector('i').textContent = p.curtidas;
      manda('/curtir', { id: p.id, eu: aparelho() }).then(function (d) {
        if (d.curtidas == null) return;
        p.curtidas = d.curtidas; p.curti = d.curti; b.classList.toggle('on', p.curti); b.querySelector('i').textContent = p.curtidas;
      }).catch(function () {});
      return;
    }
    if (!b.classList.contains('certeza')) {
      b.classList.add('certeza'); b.textContent = p.meu ? 'Toque de novo para apagar' : 'Toque de novo para denunciar';
      setTimeout(function () { if (b.isConnected) { b.classList.remove('certeza'); b.textContent = p.meu ? 'Apagar minha foto' : 'Denunciar foto'; } }, 4000);
      return;
    }
    manda(p.meu ? '/apagar' : '/denunciar', { id: p.id, eu: aparelho() }).catch(function () {});
    F.posts = F.posts.filter(function (x) { return x !== p; });
    pintaFeed();
  });

  function encolhe(arq, fim) {
    var u = URL.createObjectURL(arq), im = new Image();
    im.onload = function () {
      var k = Math.min(1, 1280 / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement('canvas');
      c.width = Math.round(im.naturalWidth * k); c.height = Math.round(im.naturalHeight * k);
      c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
      URL.revokeObjectURL(u);
      (function tenta(q) {
        c.toBlob(function (b) { if (b && b.size > 430000 && q > 0.45) tenta(q - 0.12); else fim(b, c.width, c.height); }, 'image/jpeg', q);
      })(0.82);
    };
    im.onerror = function () { URL.revokeObjectURL(u); fim(null); };
    im.src = u;
  }

  function fotoEscolhida(b, w, h, quando) {
    F.foto = b ? { b: b, w: w, h: h, quando: quando } : null;
    $('publicar').disabled = !b;
    $('previa').hidden = !b; $('escolheTxt').hidden = !!b;
    if (b) $('previa').src = URL.createObjectURL(b);
  }
  $('novo').addEventListener('click', function () {
    fotoEscolhida(null); $('arq').value = ''; $('postErro').textContent = '';
    $('comLugar').checked = false; $('comLugar').disabled = !S.pos;
    $('postar').showModal();
  });
  $('cancelar').addEventListener('click', function () { $('postar').close(); });
  $('tipos').addEventListener('click', function (e) {
    var b = e.target.closest('button');
    if (b) [].forEach.call($('tipos').children, function (x) { x.classList.toggle('on', x === b); });
  });
  $('arq').addEventListener('change', function () {
    var arq = this.files && this.files[0];
    $('postErro').textContent = '';
    if (!arq) return;
    encolhe(arq, function (b, w, h) {
      if (!b || b.size > 450000) { fotoEscolhida(null); $('postErro').textContent = 'Não consegui usar essa foto. Tente outra.'; return; }
      fotoEscolhida(b, w, h, arq.lastModified);
    });
  });
  $('publicar').addEventListener('click', function () {
    var f = new FormData(), bt = this;
    if (!F.foto) return;
    f.append('foto', F.foto.b, 'foto.jpg'); f.append('eu', aparelho());
    f.append('tipo', $('tipos').querySelector('.on').dataset.tipo);
    f.append('w', F.foto.w); f.append('h', F.foto.h);
    if ($('comHora').checked && F.foto.quando) f.append('quando', F.foto.quando);
    if ($('comLugar').checked && S.pos) { f.append('lat', S.pos.lat.toFixed(2)); f.append('lng', S.pos.lng.toFixed(2)); }
    bt.disabled = true; bt.textContent = 'Publicando…'; $('postErro').textContent = '';
    manda('/postar', f).then(function (d) {
      bt.textContent = 'Publicar';
      if (d.ok) { $('postar').close(); F.estado = 'nada'; carregaFeed(); $('telaFeed').scrollTop = 0; return; }
      bt.disabled = false;
      $('postErro').textContent = d.erro === 'limite' ? 'O limite de fotos de hoje acabou. Tente amanhã.' : d.erro === 'foto' ? 'Não consegui usar essa foto. Tente outra.' : 'Não deu para publicar agora. Tente de novo.';
    }).catch(function () { bt.disabled = false; bt.textContent = 'Publicar'; $('postErro').textContent = 'Sem conexão. Confira a internet e tente de novo.'; });
  });

  function pintaDia() {
    var e = S.ev, d = dataAtiva(), ini = new Date(d[0], d[1], d[2]).getTime(), fim = new Date(d[0], d[1], d[2] + 1).getTime();
    if (!e) { $('diaSub').textContent = ''; return; }
    var sol = e.nascer && e.por ? e.por.t - e.nascer.t : e.semNoite ? DIA : 0, min = Math.round(sol / 6e4);
    $('diaSub').textContent = e.semNoite ? 'sol o dia inteiro' : e.semDia ? 'sem sol nesta data' : Math.floor(min / 60) + ' h ' + ('0' + min % 60).slice(-2) + ' min de sol';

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
      li(e.por && e.por.t, 'Pôr do sol', e.por ? grau(e.por.az) + ' · ' + ponto(e.por.az) : '', '', 'sol') +
      li(e.civil.fim, 'Escurece', 'fim do crepúsculo civil', 'FCVC') +
      li(e.nautico.fim, 'Noite fechada', 'fim do crepúsculo náutico', 'FCVN');
    $('fusoTxt').textContent = 'Horários no fuso deste aparelho.' + (S.manual ? ' Se o ponto marcado fica em outro fuso, faça a conversão.' : '');
  }

  function pinta() {
    pintaTopo(); pintaCartao(); desenha(); pintaRosa(); pintaTempo(); pintaDia();
  }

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

  function tela(nome) {
    if (['mapa', 'feed', 'tempo'].indexOf(nome) < 0) nome = 'mapa';
    corpo.dataset.tela = nome;
    [].forEach.call($('abas').children, function (b) { b.classList.toggle('on', b.dataset.tela === nome); });
    if (nome === 'mapa') mapa.invalidateSize();
    if (nome === 'feed' && Date.now() - F.hora > 60000) carregaFeed();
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

  if (largo()) $('luz').open = true;
  montaRosa();
  mede();
  tela(location.hash.slice(1));
  calcula();
  if (S.pos) centra(16);
  localiza();

  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(function () {});
})();
