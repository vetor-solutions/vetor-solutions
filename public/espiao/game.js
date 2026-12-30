(function () {
  'use strict';
  var CHAVE = 'vetor-espiao';
  var $ = function (id) { return document.getElementById(id); };
  var S = {
    grupo: [], temas: ['lugares', 'turismo', 'mundo', 'brasil', 'paises'], minhas: '',
    modo: 'classico', espioes: 1, tempo: 8, dica: false, conhecem: true, pontos: {}, usadas: [], fora: {}, R: null
  };
  var PAGAR = 'https://vetor-pagamentos.vetorsolutions.workers.dev', PRECO = 'R$ 4,90', COMPRA = /^VJ-[A-Z2-9]{8}$/;
  try {
    var antes = JSON.parse(localStorage.getItem(CHAVE));
    if (antes) { Object.assign(S, antes); if (!('completo' in antes)) S.completo = true; }
  } catch (e) {}
  S.completo = !!S.completo;
  function salvar() { if (MESA.convidado()) return; MESA.difunde(); try { localStorage.setItem(CHAVE, JSON.stringify(S)); } catch (e) {} }

  function esc(t) { return String(t).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function sorteio(n) {
    var a = new Uint32Array(1), lim = Math.floor(4294967296 / n) * n;
    do { crypto.getRandomValues(a); } while (a[0] >= lim);
    return a[0] % n;
  }
  function um(l) { return l[sorteio(l.length)]; }
  function embaralha(l) {
    l = l.slice();
    for (var i = l.length - 1; i > 0; i--) { var j = sorteio(i + 1), t = l[i]; l[i] = l[j]; l[j] = t; }
    return l;
  }
  function lista(n) { return n.length < 2 ? n.join('') : n.slice(0, -1).join(', ') + ' e ' + n[n.length - 1]; }
  function plural(n, s, p) { return n + ' ' + (n === 1 ? s : p); }
  var LACRE = '<svg class="lacre" viewBox="0 0 120 120" aria-hidden="true"><path d="M10 34h100v64H10z" fill="#e8d3a2" stroke="#1d1b18" stroke-width="4"/><path d="M10 34l50 38 50-38" fill="none" stroke="#1d1b18" stroke-width="4"/><circle cx="60" cy="70" r="17" fill="#c81e1e"/><path d="M60 60a6 6 0 0 1 3 11l3 9H54l3-9a6 6 0 0 1 3-11z" fill="#fff"/></svg>';

  var telas = ['inicio', 'montar', 'ver', 'rodada', 'acusar', 'palpite', 'fim', 'mesa'];
  function mostra(id) {
    $('b-cod').hidden = S.completo && !S.compra;
    $('b-cod').textContent = S.compra ? 'Minha compra' : 'Resgatar código';
    telas.forEach(function (t) { $(t).hidden = t !== id; });
    var cor = getComputedStyle($(id)).backgroundColor;
    document.body.style.background = cor;
    document.querySelector('meta[name=theme-color]').content = cor === 'rgba(0, 0, 0, 0)' ? '#ffffff' : cor;
    scrollTo(0, 0);
  }
  function cabe(el, min) {
    if (!el) return;
    var t = parseFloat(getComputedStyle(el).fontSize);
    while (t > min && (el.scrollWidth > el.clientWidth + 1)) { t -= 2; el.style.fontSize = t + 'px'; }
    if (el.scrollWidth > el.clientWidth + 1) { el.style.whiteSpace = 'normal'; el.style.overflowWrap = 'anywhere'; }
  }

  var FOTOS = [[100, 128], [322, 122], [90, 432], [338, 416], [214, 290]], alvo = 1;
  if (!matchMedia('(prefers-reduced-motion:reduce)').matches) setInterval(function () {
    if ($('inicio').hidden) return;
    alvo = (alvo + 1 + sorteio(4)) % 5;
    $('alvo').style.transform = 'translate(' + FOTOS[alvo][0] + 'px,' + FOTOS[alvo][1] + 'px)';
  }, 1800);

  function maxEsp() { return Math.max(1, Math.floor((S.grupo.length - 1) / 2)); }
  function proprias() {
    var v = {};
    return S.minhas.split('\n').map(function (t) { return t.trim().slice(0, 40); }).filter(function (t) {
      var k = t.toLowerCase(); if (!t || v[k]) return false; v[k] = 1; return true;
    });
  }
  function valendo(c) { var f = S.fora[c.id] || []; return c.palavras.filter(function (p) { return f.indexOf(p) < 0; }); }
  function conta(c) { var n = valendo(c).length; return n === c.palavras.length ? n + ' palavras' : n + ' de ' + c.palavras.length + ' palavras'; }
  function ativas() {
    if (!S.completo) return [GRATIS];
    var l = CATEGORIAS.filter(function (c) { return S.temas.indexOf(c.id) >= 0; }).map(function (c) {
      return { id: c.id, nome: c.nome, tipo: c.tipo, palavras: valendo(c) };
    }).filter(function (c) { return c.palavras.length; });
    var p = proprias();
    if (p.length) l.push({ id: 'minhas', nome: 'Palavras do grupo', tipo: 'coisa', palavras: p });
    return l;
  }
  function jogaveis() {
    return ativas().filter(function (c) { return S.modo === 'classico' || c.palavras.length > 1; });
  }

  function pintaGrupo() {
    $('n-grupo').textContent = S.grupo.length || '';
    $('m-cartao').innerHTML = MESA.cartao();
    $('lista').innerHTML = S.grupo.map(function (n, i) {
      var p = S.pontos[n];
      return '<li><span>' + esc(n) + (p ? '<i>' + plural(p, 'ponto', 'pontos') + '</i>' : '') + MESA.selo(n) + '</span><button class="ico" data-a="tira" data-i="' + i + '" aria-label="Tirar ' + esc(n) + '"><svg viewBox="0 0 14 14"><path d="M0 2 2 0l5 5 5-5 2 2-5 5 5 5-2 2-5-5-5 5-2-2 5-5z"/></svg></button></li>';
    }).join('');
    if (S.espioes > maxEsp()) S.espioes = maxEsp();
    pintaAjustes();
  }
  function jogadas() { return S.usadas.filter(function (u) { return u.indexOf('gratis:') === 0; }).length; }
  function pintaTemas() {
    var pago = S.completo, j = GRATIS.palavras.length - jogadas();
    $('gratis').hidden = pago; $('so-pago').hidden = !pago; $('marcar').hidden = !pago;
    $('gratis').innerHTML = pago ? '' : '<div class="oferta"><strong>' + (j ? (j === 5 ? '5 lugares grátis' : plural(j, 'lugar grátis restante', 'lugares grátis restantes')) : 'Vocês já jogaram os 5 lugares grátis') + '</strong><p>Libere os 13 temas e as palavras do seu grupo.</p><button class="btn btn--red" data-a="oferta">Liberar tudo por ' + PRECO + '</button></div>';
    $('temas').innerHTML = CATEGORIAS.map(function (c) {
      return '<div class="tema"><button class="op" data-a="tema" data-i="' + c.id + '" ' + (pago ? 'aria-pressed="' + (S.temas.indexOf(c.id) >= 0) + '"' : 'data-trava') + '>' + c.nome + '<small>' + conta(c) + '</small></button><button class="op ver-p" data-a="palavras" data-i="' + c.id + '" aria-label="Ver as palavras de ' + c.nome + '">Ver</button></div>';
    }).join('');
    pintaAviso();
  }
  function seg(ch, itens, m) {
    return '<div class="seg' + (m ? ' seg--m' : '') + '">' + itens.map(function (o) {
      return '<button class="op" data-a="aj" data-k="' + ch + '" data-v="' + o[0] + '" aria-pressed="' + (String(S[ch]) === String(o[0])) + '">' + o[1] + (o[2] ? '<small>' + o[2] + '</small>' : '') + '</button>';
    }).join('') + '</div>';
  }
  function sim(ch, t, d) {
    return '<button class="sim" role="switch" data-a="liga" data-k="' + ch + '" aria-checked="' + S[ch] + '"><span>' + t + '<small>' + d + '</small></span><i></i></button>';
  }
  function pintaAjustes() {
    var q = [];
    for (var i = 1; i <= Math.min(maxEsp(), 6); i++) q.push([i, i]);
    var h = '<div class="aj"><p class="campo">Modo</p>' + seg('modo', [
      ['classico', 'Clássico', 'O espião sabe que é o espião e não vê a palavra.'],
      ['infiltrado', 'Infiltrado', 'O espião recebe outra palavra do mesmo tema e não sabe que é ele.']], 1) + '</div>';
    h += '<div class="aj"><p class="campo">Espiões' + (S.grupo.length < 5 ? '<small>A partir de 5 pessoas dá para ter 2.</small>' : '') + '</p>' + seg('espioes', q) + '</div>';
    h += '<div class="aj"><p class="campo">Minutos por rodada</p>' + seg('tempo', [[3, 3], [5, 5], [8, 8], [12, 12], [0, 'Sem']]) + '</div>';
    if (S.modo === 'classico') {
      h += sim('dica', 'Dica para o espião', 'Ele vê o tema da palavra.');
      if (S.espioes > 1) h += sim('conhecem', 'Espiões se conhecem', 'Cada um vê quem são os outros.');
    }
    $('ajustes').innerHTML = h;
    pintaAviso();
  }
  function pintaAviso() {
    var f = 3 - S.grupo.length, c = jogaveis(), n = c.reduce(function (s, x) { return s + x.palavras.length; }, 0), t;
    $('n-temas').textContent = ativas().length || '';
    if (f > 0) t = f === 3 ? 'Adicione pelo menos 3 pessoas.' : 'Falta' + (f > 1 ? 'm ' : ' ') + plural(f, 'pessoa', 'pessoas') + ' para começar.';
    else if (!c.length) t = 'Escolha pelo menos um tema.';
    else t = plural(S.grupo.length, 'pessoa', 'pessoas') + ', ' + plural(S.espioes, 'espião', 'espiões') + ', ' + plural(n, 'palavra', 'palavras') + '.';
    $('aviso').textContent = t;
    document.querySelector('[data-a=sortear]').disabled = f > 0 || !c.length;
  }
  function aba(n) {
    document.querySelector('.paineis').dataset.aba = n;
    document.querySelectorAll('.abas button').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.aba === n); });
    scrollTo(0, 0);
  }
  function montar() { $('minhas').value = S.minhas; pintaGrupo(); pintaTemas(); mostra('montar'); }

  function adiciona(txt) {
    txt.split(/[,;\n]/).forEach(function (n) {
      n = n.replace(/[<>"]/g, '').trim().replace(/\s+/g, ' ').slice(0, 18);
      if (!n || S.grupo.length >= 20) return;
      var base = n, k = 2;
      while (S.grupo.some(function (x) { return x.toLowerCase() === n.toLowerCase(); })) n = base + ' ' + k++;
      S.grupo.push(n);
    });
    salvar(); pintaGrupo();
  }

  function sortear(repetir) {
    var cs = jogaveis();
    if (S.grupo.length < 3 || !cs.length) return montar();
    var c = um(cs), k = function (p) { return c.id + ':' + p; };
    var livres = c.palavras.filter(function (p) { return S.usadas.indexOf(k(p)) < 0; });
    if (!livres.length && !S.completo && repetir !== true) return oferta(true);
    if (!livres.length) {
      S.usadas = S.usadas.filter(function (u) { return u.indexOf(c.id + ':') !== 0; });
      livres = c.palavras;
    }
    var p = um(livres);
    S.usadas.push(k(p));
    S.R = {
      fase: 'ver', i: 0, visto: false, modo: S.modo, tema: c.nome, tipo: c.tipo, palavra: p,
      outra: S.modo === 'infiltrado' ? um(c.palavras.filter(function (x) { return x !== p; })) : '',
      grupo: S.grupo.slice(), espioes: embaralha(S.grupo).slice(0, S.espioes),
      dica: S.dica, conhecem: S.conhecem, tempo: S.tempo * 60, resta: S.tempo * 60, ate: 0, comeca: um(S.grupo), marcados: [], passo: Date.now(), prontos: []
    };
    salvar(); fase();
  }

  function fase() {
    var f = S.R && S.R.fase;
    if (f !== 'rodada') { clearInterval(tic); tela(false); } else tela(true);
    ({ ver: ver, rodada: rodada, acusar: acusar, palpite: palpite, fim: fim })[f]();
  }
  function vai(f) { S.R.fase = f; S.R.passo++; salvar(); fase(); }

  var feitos = [], dono = null;
  function pronto(n) {
    var R = S.R;
    if (R.fase !== 'ver' || R.prontos.indexOf(n) >= 0) return;
    R.prontos.push(n);
    if (R.prontos.length >= R.grupo.length) { if (R.tempo) R.ate = Date.now() + R.tempo * 1000; return vai('rodada'); }
    salvar(); ver();
  }
  function ver() {
    var R = S.R, on = MESA.on(), n, l = [], so = false;
    if (on) {
      l = MESA.meus(R.grupo).filter(function (x) { return R.prontos.indexOf(x) < 0 && feitos.indexOf(R.passo + x) < 0; }); n = l[0];
      so = MESA.meus(R.grupo).length === 1;
      if (!n) {
        dono = null;
        $('ver').innerHTML = '<div class="meio"><div class="passo"><span></span><button class="sair" data-a="sair">Sair</button></div>' + MESA.espera('Cada um vendo a sua carta', R.grupo.filter(function (x) { return R.prontos.indexOf(x) < 0; })) + '</div>';
        return mostra('ver');
      }
      if (dono === n && !$('ver').hidden && $('carta')) return;
    } else { while (R.i + 1 < R.grupo.length && R.prontos.indexOf(R.grupo[R.i]) >= 0) R.i++; n = R.grupo[R.i]; }
    dono = n;
    $('ver').innerHTML = '<div class="meio"><div class="passo"><span>' + (on ? (so ? 'Sua carta' : 'Cartas deste celular') : (R.i + 1) + ' de ' + R.grupo.length) + '</span><button class="sair" data-a="sair">Sair</button></div>' +
      '<div class="quem"><p>' + (so ? 'Só você pode ver' : 'Passe o celular para') + '</p><div class="tit" id="qn">' + esc(n) + '</div></div>' +
      '<button class="carta" id="carta"></button>' +
      '<button class="btn" data-a="passar" ' + (R.visto && !on ? '' : 'disabled') + '>' + (on ? (l.length > 1 ? 'Já vi, passar adiante' : 'Já vi') : R.i + 1 < R.grupo.length ? 'Já vi, passar adiante' : 'Já vi, começar a rodada') + '</button></div>';
    tampa(); mostra('ver'); cabe($('qn'), 20);
    var c = $('carta');
    c.addEventListener('pointerdown', function (e) { e.preventDefault(); abre(); });
    ['pointerup', 'pointercancel', 'lostpointercapture', 'blur'].forEach(function (ev) { c.addEventListener(ev, tampa); });
    c.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    c.addEventListener('keydown', function (e) { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); abre(); } });
    c.addEventListener('keyup', tampa);
  }
  function tampa() {
    var c = $('carta'); if (!c) return;
    c.innerHTML = LACRE + '<strong>Segure aqui para ver</strong><span>Solte para esconder</span>';
  }
  function carta(n) {
    var R = S.R, esp = R.espioes.indexOf(n) >= 0, a, b, d;
    if (R.cartas) return R.cartas[n] || ['', '', ''];
    if (esp && R.modo === 'classico') {
      a = 'Sua missão'; b = 'Você é o espião';
      var o = R.espioes.filter(function (x) { return x !== n; });
      d = R.dica ? 'Tema: ' + R.tema : 'Descubra a palavra';
      if (o.length && R.conhecem) d += '. Com você: ' + lista(o);
    } else { a = 'A palavra é'; b = esp ? R.outra : R.palavra; d = 'Tema: ' + R.tema; }
    return [a, b, d];
  }
  function abre() {
    var R = S.R, c = carta(dono);
    $('carta').innerHTML = '<div class="carimbo">Confidencial</div><strong>' + c[0] + '</strong><div class="tit">' + esc(c[1]) + '</div><span>' + esc(c[2]) + '</span>';
    cabe($('carta').querySelector('.tit'), 16);
    R.visto = true; salvar();
    document.querySelector('[data-a=passar]').disabled = false;
  }

  var tic = 0, trava = null, som = null, ultimo = -1;
  function tela(on) {
    if (on && !trava && navigator.wakeLock) navigator.wakeLock.request('screen').then(function (t) {
      trava = t; t.addEventListener('release', function () { trava = null; });
      if (!S.R || S.R.fase !== 'rodada') t.release();
    }).catch(function () {});
    if (!on && trava) trava.release();
  }
  function audio() {
    try { som = som || new (window.AudioContext || window.webkitAudioContext)(); som.resume(); } catch (e) {}
  }
  function bip(f, d, q) {
    if (!som || som.state !== 'running') return;
    var o = som.createOscillator(), g = som.createGain(), t = som.currentTime + (q || 0);
    o.type = 'square'; o.frequency.value = f; g.gain.setValueAtTime(.12, t); g.gain.setValueAtTime(0, t + d);
    o.connect(g).connect(som.destination); o.start(t); o.stop(t + d + .02);
  }
  function resta() { var R = S.R; return R.ate ? Math.max(0, (R.ate - Date.now()) / 1000) : R.resta; }
  function rodada() {
    var R = S.R, um1 = R.espioes.length === 1;
    $('rodada').innerHTML = '<div class="meio"><div class="passo" style="color:inherit"><span>' + plural(R.espioes.length, 'espião', 'espiões') + ' entre ' + R.grupo.length + '</span><button class="sair" data-a="sair">Sair</button></div>' +
      '<div class="centro">' + (R.tempo ? '<div class="rel" id="rel" role="timer"></div><div class="fita"><i id="fita"></i></div>' : '<div class="tit" style="font-size:34px;text-align:center;margin-bottom:22px">Valendo</div>') +
      '<p class="comeca" id="comeca"><b>' + esc(R.comeca) + '</b> faz a primeira pergunta.</p>' +
      (MESA.convidado() && !S.completo ? '' : '<button class="perg" data-a="perg" id="perg">' + (S.completo ? 'Sem ideia? Toque para uma pergunta' : 'Sem ideia? Perguntas prontas na versão completa') + '</button>') + '</div>' +
      '<div class="acoes acoes--2">' + (R.tempo ? '<button class="btn btn--ghost" data-a="pausa" id="pausa"></button>' : '') +
      (R.modo === 'classico' ? '<button class="btn btn--ghost" data-a="arriscar">' + (um1 ? 'O espião' : 'Um espião') + ' quer arriscar a palavra</button>' : '') +
      '<button class="btn btn--red" data-a="votar" style="grid-column:1/-1">Votar em quem é o espião</button></div></div>';
    mostra('rodada');
    clearInterval(tic); ultimo = -1;
    if (R.tempo) { bate(); tic = setInterval(bate, 200); }
  }
  function bate() {
    var R = S.R, s = Math.ceil(resta()), el = $('rel');
    if (!el) return;
    el.textContent = Math.floor(s / 60) + ':' + ('0' + s % 60).slice(-2);
    el.classList.toggle('fim', s <= 30);
    $('fita').style.width = 100 * resta() / R.tempo + '%';
    var p = $('pausa'); p.textContent = R.ate ? 'Pausar' : 'Continuar'; p.disabled = s === 0;
    if (s !== ultimo) {
      if (ultimo > 0 && s > 0 && s <= 10) bip(660, .07);
      if (ultimo > 0 && s === 0) { bip(880, .18); bip(880, .18, .28); bip(1175, .5, .56); if (navigator.vibrate) navigator.vibrate([250, 120, 250, 120, 600]); }
      ultimo = s;
    }
    if (s === 0) { R.resta = 0; R.ate = 0; salvar(); clearInterval(tic); $('comeca').innerHTML = '<b>Tempo esgotado.</b> Hora de votar.'; }
  }
  function para() { var R = S.R; R.resta = resta(); R.ate = 0; }

  function acusar() {
    var R = S.R, k = R.espioes.length;
    $('acusar').innerHTML = '<div class="meio"><h2>Quem é o espião?</h2><p class="info">Combinem em voz alta e marquem ' + (k > 1 ? 'os ' + k + ' suspeitos' : 'o mais votado') + '.</p><div class="nomes">' +
      R.grupo.map(function (n, i) { return '<button class="op" data-a="marca" data-i="' + i + '" aria-pressed="' + (R.marcados.indexOf(n) >= 0) + '">' + esc(n) + '</button>'; }).join('') +
      '</div><div class="acusar-b"><button class="btn btn--red" data-a="acusa" ' + (R.marcados.length === k ? '' : 'disabled') + '>Acusar</button><button class="btn btn--ghost" data-a="volta">Voltar à rodada</button></div></div>';
    mostra('acusar');
  }
  function acusa() {
    var R = S.R;
    if (R.marcados.every(function (n) { return R.espioes.indexOf(n) >= 0; })) { R.pego = true; R.aberta = false; vai('palpite'); }
    else termina('espiao', 'O grupo acusou ' + lista(R.marcados) + '.');
  }
  function palpite() {
    var R = S.R, k = R.espioes.length > 1;
    $('palpite').innerHTML = '<div class="meio"><h2>' + (R.pego ? (k ? 'Pegaram todos' : 'Pegaram o espião') : 'Tudo ou nada') + '</h2><p class="info">' +
      (R.pego ? esc(lista(R.espioes)) + (k ? ' ainda podem' : ' ainda pode') + ' virar o jogo com um palpite. ' : '') +
      (R.aberta ? 'O palpite foi certo?' : 'Diga a palavra em voz alta e só depois mostre a resposta.') + '</p><div class="centro">' +
      (R.aberta ? '<div class="pala"><div class="tit" id="pt">' + esc(R.palavra) + '</div></div>' : '') + '</div><div class="acoes">' +
      (R.aberta ? '<button class="btn btn--red" data-a="certo">Acertou</button><button class="btn" data-a="errado">Errou</button>'
        : '<button class="btn btn--red" data-a="resposta">Mostrar a palavra</button>' + (R.pego ? '' : '<button class="btn btn--ghost" data-a="volta">Voltar à rodada</button>')) + '</div></div>';
    mostra('palpite'); cabe($('pt'), 16);
  }
  function termina(q, m) {
    var R = S.R;
    R.venceu = q; R.motivo = m;
    R.grupo.forEach(function (n) {
      var e = R.espioes.indexOf(n) >= 0;
      if (q === 'espiao' && e) S.pontos[n] = (S.pontos[n] || 0) + 2;
      if (q === 'grupo' && !e) S.pontos[n] = (S.pontos[n] || 0) + 1;
    });
    vai('fim');
  }
  function oferta(acabou) {
    if (MESA.convidado()) return;
    dialogo('<h2>' + (acabou ? 'Acabaram os lugares grátis' : 'Espião completo') + '</h2><p class="preco"><b>' + PRECO + '</b> uma vez só. Vale para o grupo todo neste celular.</p>' +
      '<ul class="vem"><li>494 palavras em 13 temas</li><li>Países, cidades, comidas, praia, animais e mais</li><li>Perguntas prontas para quando faltar assunto</li><li>As palavras do seu grupo, sem limite</li></ul>' +
      '<div class="acoes"><button class="btn btn--red" data-a="pagar" id="pg">Pagar agora</button><p class="meios" id="pg-meios">Pix, Apple Pay, Google Pay ou cartão</p>' +
      '<div class="dupla"><button class="btn btn--ghost" data-a="resgate">Tenho um código</button>' + (acabou ? '<button class="btn btn--ghost" data-a="repetir">Repetir os 5 lugares</button>' : '<button class="btn btn--ghost" data-a="fecha">Agora não</button>') + '</div></div>' +
      '<p id="pg-aviso" role="status"></p>' +
      '<p class="miudo"><span id="pg-onde">Pagamento na página da InfinitePay.</span> Desistiu em até 7 dias? Devolvemos tudo, é só chamar no <a href="https://wa.me/5535984323278" target="_blank" rel="noopener">WhatsApp</a>. Vendido por Mauricio Pereira do Amaral Veiga, vetorsolutions@gmail.com. <a href="/comprar/vetorizacao/" target="_blank" rel="noopener">Dados do vendedor</a> e <a href="/privacidade/" target="_blank" rel="noopener">privacidade</a>.</p>');
    fetch(PAGAR + '/conta').then(function (r) { return r.json(); }).then(function (r) {
      if (!r.aqui || !$('pg-meios')) return;
      $('pg-meios').textContent = r.carteiras ? 'Pix, Apple Pay, Google Pay ou cartão' : 'Pix ou cartão de crédito';
      $('pg-onde').textContent = 'Pagamento seguro pelo Mercado Pago' + (r.carteiras ? ' ou pelo Stripe.' : '.');
    }).catch(function () {});
  }
  function avisa(t) { if ($('pg-aviso')) $('pg-aviso').textContent = t; }
  function resgate(b, cod) {
    dialogo('<h2>' + (S.compra ? 'Sua compra' : 'Resgatar código') + '</h2><p id="rs-t">Carregando...</p><div id="rs"></div><p id="pg-aviso" role="status"></p><button class="btn btn--ghost" data-a="fecha">Voltar</button>');
    fetch(PAGAR + '/conta').then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (r) { if (!$('rs')) return; (r.google ? comGoogle : semGoogle)(r.google); if (cod && $('cod')) $('cod').value = cod; }).catch(function () { if ($('rs-t')) $('rs-t').textContent = 'Sem conexão. Tente de novo.'; });
  }
  var CAMPO = '<input id="cod" placeholder="VR-XXXXXXXX" aria-label="Código" autocomplete="off" autocapitalize="characters" maxlength="11">';
  function aparelho() {
    if (!S.aparelho) { S.aparelho = Array.from(crypto.getRandomValues(new Uint8Array(16)), function (n) { return n.toString(16).padStart(2, '0'); }).join(''); salvar(); }
    return S.aparelho;
  }
  function envia(rota, d) {
    d.jogo = 'espiao'; d.aparelho = aparelho();
    return fetch(PAGAR + rota, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(d) }).then(function (r) { if (!r.ok) throw 0; return r.json(); });
  }
  var RECADO = { usado: 'Esse código já foi usado.', invalido: 'Código não encontrado. Confira as letras.', vazio: 'Essa conta ainda não tem o jogo completo.' };
  function semGoogle() {
    if (S.compra) {
      $('rs-t').innerHTML = recibo();
      if (COMPRA.test(S.compra)) $('rs').innerHTML = '<button class="btn" style="margin-bottom:14px" data-a="guardar">Guardar o código</button>';
      return;
    }
    $('rs-t').textContent = 'Digite o código que você ganhou ou o da sua compra.';
    $('rs').innerHTML = '<form id="tenho">' + CAMPO + '<button class="btn">Liberar</button></form>';
    $('tenho').addEventListener('submit', function (e) {
      e.preventDefault();
      var c = $('cod').value.trim().toUpperCase();
      if (!/^V[JR]-[A-Z2-9]{8}$/.test(c)) return avisa('O código tem VR- ou VJ- e mais 8 letras ou números.');
      avisa('Conferindo...');
      if (c[1] === 'J') return confere(c).then(function (ok) { if (ok === false) avisa('Código não encontrado. Se acabou de pagar, espere um minuto.'); if (ok === null) avisa('Sem conexão com o pagamento. Tente de novo.'); });
      envia('/resgatar', { codigo: c }).then(function (r) {
        if (r.situacao === 'pago') return libera(r.codigo);
        if (r.situacao === 'entrar') return resgate(null, c);
        avisa(RECADO[r.situacao]);
      }).catch(function () { avisa('Não deu para conferir. Tente de novo.'); });
    });
  }
  function comGoogle(id) {
    $('rs-t').textContent = S.compra ? 'Entre com o Google para usar a sua compra em outros aparelhos.' : 'Tem um código? Digite e entre com o Google. Ele vale uma vez e fica na sua conta. Se já resgatou ou salvou a compra, é só entrar.';
    $('rs').innerHTML = (S.compra ? '' : CAMPO) + '<button class="goo" id="g-bt" type="button" disabled><i><svg viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/><path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/></svg></i><span>Entrar com Google</span></button>';
    function pronto() {
      if (!$('g-bt')) return;
      var g = google.accounts.oauth2.initTokenClient({
        client_id: id, scope: 'openid', prompt: 'select_account',
        callback: function (r) { if (r.access_token) entra(r.access_token); else avisa('O login não foi concluído.'); },
        error_callback: function (e) { avisa(e.type === 'popup_failed_to_open' ? 'O navegador bloqueou a janela do Google. Libere e toque de novo.' : 'O login não foi concluído.'); }
      });
      $('g-bt').onclick = function () { avisa(''); g.requestAccessToken(); };
      $('g-bt').disabled = false;
    }
    if (window.google && google.accounts) return pronto();
    var g = document.createElement('script');
    g.src = 'https://accounts.google.com/gsi/client'; g.onload = pronto;
    g.onerror = function () { avisa('O login do Google não abriu. Tente pelo Safari ou pelo Chrome.'); };
    document.head.appendChild(g);
  }
  function entra(acesso) {
    var c = S.compra || ($('cod') ? $('cod').value.trim().toUpperCase() : '');
    if (c && !/^V[JR]-[A-Z2-9]{8}$/.test(c)) return avisa('Confira o código: são 8 letras ou números depois de VR-.');
    avisa('Conferindo...');
    envia('/conta', { acesso: acesso, codigo: c }).then(function (r) {
      if (r.situacao === 'pago') { S.google = true; return libera(r.codigo); }
      avisa(RECADO[r.situacao]);
    }).catch(function () { avisa('Não deu para conferir. Tente de novo.'); });
  }
  function pagar() {
    var b = $('pg'); b.disabled = true; b.textContent = 'Abrindo o pagamento...';
    fetch(PAGAR + '/pagar', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ jogo: 'dossie', aqui: true }) })
      .then(function (r) { if (!r.ok) throw 0; return r.json(); })
      .then(function (r) { S.pedido = r.pedido; delete S.pagamento; if (S.R && S.R.fase === 'rodada') para(); salvar(); if (r.por === 'mp') return caixa(r); location.href = r.url; })
      .catch(function () { b.disabled = false; b.textContent = 'Pagar agora'; $('pg-aviso').textContent = 'Não abriu. Confira a internet e tente de novo.'; });
  }
  var RECUSA = { cc_rejected_insufficient_amount: 'O cartão não tem limite ou saldo.', cc_rejected_bad_filled_security_code: 'Confira o código de segurança.', cc_rejected_bad_filled_date: 'Confira a validade do cartão.', cc_rejected_bad_filled_card_number: 'Confira o número do cartão.', cc_rejected_call_for_authorize: 'O banco pediu autorização. Libere no app do banco e tente de novo.', cc_rejected_card_disabled: 'Esse cartão ainda não está ativo.' };
  var CX = null, pecas = [];
  function desmonta() { pecas.forEach(function (p) { try { p.unmount(); } catch (e) {} }); pecas = []; }
  function carrega(src, nome) {
    if (window[nome]) return Promise.resolve();
    return new Promise(function (ok, erro) {
      var j = document.createElement('script');
      j.src = src; j.onload = ok; j.onerror = erro;
      document.head.appendChild(j);
    });
  }
  function posta(rota, d) {
    return fetch(PAGAR + rota, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(d) }).then(function (r) { if (!r.ok) throw 0; return r.json(); });
  }
  function caixa(d) {
    if (d && d.pedido) CX = d;
    desmonta();
    dialogo('<div class="cx"><h2>Como quer pagar?</h2><p class="cx-v">Espião completo <b>' + PRECO + '</b></p><div id="cx-exp"></div>' +
      '<button class="op-p" data-a="telapix"><i><svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#32bcad" d="M5.283 18.36a3.505 3.505 0 0 0 2.493-1.032l3.6-3.6a.684.684 0 0 1 .946 0l3.613 3.613a3.504 3.504 0 0 0 2.493 1.032h.71l-4.56 4.56a3.647 3.647 0 0 1-5.156 0L4.85 18.36ZM18.428 5.627a3.505 3.505 0 0 0-2.493 1.032l-3.613 3.614a.67.67 0 0 1-.946 0l-3.6-3.6A3.505 3.505 0 0 0 5.283 5.64h-.434l4.573-4.572a3.646 3.646 0 0 1 5.156 0l4.559 4.559ZM1.068 9.422 3.79 6.699h1.492a2.483 2.483 0 0 1 1.744.722l3.6 3.6a1.73 1.73 0 0 0 2.443 0l3.614-3.613a2.482 2.482 0 0 1 1.744-.723h1.767l2.737 2.737a3.646 3.646 0 0 1 0 5.156l-2.736 2.736h-1.768a2.482 2.482 0 0 1-1.744-.722l-3.613-3.613a1.77 1.77 0 0 0-2.444 0l-3.6 3.6a2.483 2.483 0 0 1-1.744.722H3.791l-2.723-2.723a3.646 3.646 0 0 1 0-5.156"/></svg></i><span><b>Pix</b><small>Libera na hora</small></span></button>' +
      '<button class="op-p" data-a="telacartao"><i><svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="#1d1b18" stroke-width="1.8" d="M3 5.5h18v13H3zM3 9.7h18M6 15h4"/></svg></i><span><b>Cartão de crédito</b><small>À vista, sem cadastro</small></span></button>' +
      (CX.conta ? '<a class="cx-l" href="' + CX.conta.replace(/"/g, '') + '">Usar minha conta do Mercado Pago</a>' : '') +
      '<p id="pg-aviso" role="status"></p><button class="btn btn--ghost" data-a="fecha">Agora não</button></div>');
    if (CX.stripe) carteiras();
  }
  function carteiras() {
    carrega('https://js.stripe.com/v3/', 'Stripe').then(function () {
      if (!$('cx-exp')) return;
      var st = Stripe(CX.stripe, { locale: 'pt-BR' });
      var el = st.elements({ mode: 'payment', amount: Math.round(CX.valor * 100), currency: 'brl', allowedPaymentMethodTypes: ['card'] });
      var bt = el.create('expressCheckout', { buttonHeight: 55, paymentMethods: { link: 'never' }, layout: { maxColumns: 1, maxRows: 2 } });
      bt.on('confirm', function () {
        avisa('Confirmando...');
        el.submit().then(function (r) {
          if (r.error) throw r.error;
          return posta('/carteira', { pedido: CX.pedido });
        }).then(function (r) {
          S.pagamento = r.pagamento; salvar();
          return st.confirmPayment({ elements: el, clientSecret: r.segredo, confirmParams: { return_url: location.origin + location.pathname }, redirect: 'if_required' });
        }).then(function (r) {
          if (r.error) throw r.error;
          avisa('Pagamento feito. Liberando...'); espia(20);
        }).catch(function (e) { avisa((e && e.message) || 'Não deu para concluir. Tente de novo ou pague com Pix.'); });
      });
      bt.mount('#cx-exp'); pecas.push(bt);
    }).catch(function () {});
  }
  var EMAIL = /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i;
  function campoEmail(dica) { return '<label class="cp"><span>Seu e-mail</span><input id="cx-mail" type="email" inputmode="email" autocomplete="email" autocapitalize="none" spellcheck="false" placeholder="nome@email.com" value="' + (S.email || '').replace(/[<>"&]/g, '') + '">' + (dica ? '<small>' + dica + '</small>' : '') + '</label>'; }
  function leEmail() {
    var v = $('cx-mail').value.trim();
    if (!EMAIL.test(v)) { avisa('Confira o e-mail.'); $('cx-mail').focus(); return ''; }
    S.email = v; salvar();
    return v;
  }
  function ocupa(t) { var b = $('cx-ok'); b.disabled = !!t; b.textContent = t || b.dataset.t; if (t) avisa(''); }
  function telapix() {
    desmonta();
    dialogo('<form class="cx" id="cx-f" novalidate><h2>Pagar com Pix</h2><p class="cx-v">Espião completo <b>' + PRECO + '</b></p>' + campoEmail('O Mercado Pago pede um e-mail para gerar o código.') +
      '<p id="pg-aviso" role="status"></p><button class="btn btn--red" id="cx-ok" data-t="Gerar código Pix">Gerar código Pix</button><button type="button" class="btn btn--ghost" data-a="caixa">Voltar</button></form>');
    if (!S.email) $('cx-mail').focus();
    $('cx-f').onsubmit = function (e) {
      e.preventDefault();
      var m = leEmail(); if (!m) return;
      ocupa('Gerando...');
      posta('/cobrar', { pedido: CX.pedido, dados: { payment_method_id: 'pix', payer: { email: m } } }).then(function (r) {
        S.pagamento = r.pagamento; salvar();
        if (!r.codigo) throw 0;
        pix(r);
      }).catch(function () { if ($('cx-ok')) { ocupa(); avisa('Não deu para gerar o Pix. Tente de novo ou use o cartão.'); } });
    };
  }
  function cpfOk(c) {
    if (c.length !== 11 || /^(\d)\1+$/.test(c)) return false;
    return [9, 10].every(function (n) {
      for (var i = 0, t = 0; i < n; i++) t += c[i] * (n + 1 - i);
      return (t * 10 % 11) % 10 === +c[n];
    });
  }
  function telacartao() {
    desmonta();
    dialogo('<form class="cx" id="cx-f" novalidate><h2>Cartão de crédito</h2><p class="cx-v">Espião completo <b>' + PRECO + '</b></p>' +
      '<div class="cp"><span>Número do cartão</span><div class="cp-i" id="cx-num"></div></div>' +
      '<div class="cx-2"><div class="cp"><span>Validade</span><div class="cp-i" id="cx-val"></div></div><div class="cp"><span>Código (CVV)</span><div class="cp-i" id="cx-cvv"></div></div></div>' +
      '<label class="cp"><span>Nome no cartão</span><input id="cx-nome" autocomplete="cc-name" autocapitalize="characters" spellcheck="false"></label>' +
      '<label class="cp"><span>CPF do titular</span><input id="cx-cpf" inputmode="numeric" maxlength="14" placeholder="000.000.000-00"></label>' + campoEmail('') +
      '<p id="pg-aviso" role="status"></p><button class="btn btn--red" id="cx-ok" data-t="Pagar ' + PRECO + '">Pagar ' + PRECO + '</button><button type="button" class="btn btn--ghost" data-a="caixa">Voltar</button><p class="cx-s">Os dados do cartão vão direto para o Mercado Pago. A Vetor não vê nem guarda.</p></form>');
    var mp, meio = null;
    $('cx-cpf').oninput = function () { this.value = this.value.replace(/\D/g, '').slice(0, 11).replace(/(\d{3})(?=\d)/, '$1.').replace(/(\.\d{3})(?=\d)/, '$1.').replace(/(\.\d{3}\.\d{3})(?=\d)/, '$1-'); };
    carrega('https://sdk.mercadopago.com/js/v2', 'MercadoPago').then(function () {
      if (!$('cx-num')) return;
      mp = new MercadoPago(CX.chave, { locale: 'pt-BR' });
      var estilo = { color: '#1d1b18', placeholderColor: '#77705f', fontSize: '18px', fontFamily: 'Arial, sans-serif', height: '100%' };
      [['cardNumber', 'cx-num', '0000 0000 0000 0000'], ['expirationDate', 'cx-val', 'MM/AA'], ['securityCode', 'cx-cvv', '123']].forEach(function (c) {
        var f = mp.fields.create(c[0], { placeholder: c[2], style: estilo }).mount(c[1]);
        f.on('focus', function () { if ($(c[1])) $(c[1]).classList.add('foco'); });
        f.on('blur', function () { if ($(c[1])) $(c[1]).classList.remove('foco'); });
        if (c[0] === 'cardNumber') f.on('binChange', function (e) {
          meio = e.bin ? mp.getPaymentMethods({ bin: e.bin }).then(function (r) {
            return r.results.filter(function (m) { return m.payment_type_id === 'credit_card'; })[0] || r.results[0];
          }) : null;
          if (meio) meio.catch(function () {});
        });
        pecas.push(f);
      });
    }).catch(function () { avisa('Não abriu. Confira a internet ou pague com Pix.'); });
    $('cx-f').onsubmit = function (e) {
      e.preventDefault();
      var nome = $('cx-nome').value.trim(), cpf = $('cx-cpf').value.replace(/\D/g, '');
      if (!mp || !meio) return avisa('Confira o número do cartão.');
      if (nome.length < 3) { avisa('Escreva o nome como está no cartão.'); return $('cx-nome').focus(); }
      if (!cpfOk(cpf)) { avisa('Confira o CPF.'); return $('cx-cpf').focus(); }
      var mail = leEmail(); if (!mail) return;
      ocupa('Pagando...');
      var doc = { type: 'CPF', number: cpf }, erro = 'Confira os dados do cartão.';
      meio.then(function (m) {
        if (!m) { erro = 'Esse cartão não é aceito aqui. Tente outro ou pague com Pix.'; throw 0; }
        return mp.fields.createCardToken({ cardholderName: nome, identificationType: doc.type, identificationNumber: doc.number }).then(function (t) {
          erro = 'Não deu para concluir. Se o valor saiu, espere um minuto: o jogo libera sozinho.';
          return posta('/cobrar', { pedido: CX.pedido, tipo: m.payment_type_id, sessao: window.MP_DEVICE_SESSION_ID, dados: { token: t.id, payment_method_id: m.id, payer: { email: mail, identification: doc } } });
        });
      }).then(function (r) {
        if (r.situacao === 'recusado') { erro = (RECUSA[r.motivo] || 'O pagamento não foi aprovado.') + ' Tente outro cartão ou pague com Pix.'; throw 0; }
        S.pagamento = r.pagamento; salvar(); desmonta();
        if (r.situacao === 'pago') return libera(CX.pedido);
        dialogo('<h2>Pagamento em análise</h2><p>O jogo libera sozinho assim que for aprovado.</p><button class="btn" data-a="fecha">Continuar</button>'); espia(60);
      }).catch(function () { if ($('cx-ok')) { ocupa(); avisa(erro); } });
    };
  }
  function pix(r) {
    desmonta();
    dialogo('<div class="cx"><h2>Falta só pagar</h2><ol class="cx-p"><li>Copie o código.</li><li>No app do banco, abra <b>Pix copia e cola</b>.</li><li>Pague e volte aqui.</li></ol><button class="btn btn--red" data-a="copiapix">Copiar código Pix</button>' +
      '<p class="cx-e" id="pg-aviso" role="status">Esperando o pagamento de ' + PRECO.replace(' ', '&nbsp;') + '. O jogo libera sozinho.</p>' +
      (/^[A-Za-z0-9+\/=]+$/.test(r.imagem || '') ? '<p class="cx-q">Ou aponte a câmera de outro celular</p><img class="qr" alt="QR code do Pix" src="data:image/png;base64,' + r.imagem + '">' : '') +
      '<button class="btn btn--ghost" data-a="fecha">Fechar</button></div>');
    copia = r.codigo; espia(150);
  }
  var copia = '';
  function copiapix(b) {
    navigator.clipboard.writeText(copia).then(function () { b.textContent = 'Código copiado'; setTimeout(function () { b.textContent = 'Copiar código Pix'; }, 2500); })
      .catch(function () { avisa('Copie à mão: ' + copia); });
  }
  function confere(pedido, t, f) {
    var q = 'pedido=' + pedido + (t && f ? '&transacao=' + encodeURIComponent(t) + '&fatura=' + encodeURIComponent(f) : '');
    if (S.pagamento && S.pedido === pedido) q += '&pagamento=' + S.pagamento;
    return fetch(PAGAR + '/conferir?' + q).then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (r) {
      if (r.situacao !== 'pago') return false;
      if (S.completo && S.compra === pedido) return true;
      libera(pedido);
      return true;
    }).catch(function () { return null; });
  }
  function libera(cod) {
    if (!S.completo) S.temas = CATEGORIAS.map(function (c) { return c.id; });
    S.completo = true; S.compra = cod; delete S.pedido; delete S.pagamento;
    salvar(); $('b-cod').textContent = 'Minha compra'; pintaTemas(); if (S.R && S.R.fase === 'rodada') rodada(); liberado();
  }
  function recibo() {
    if (S.google) return 'Está salvo na sua conta do Google.';
    if (COMPRA.test(S.compra)) return 'Seu código é <b>' + S.compra + '</b>. Guarde para usar em outro celular.';
    return 'O jogo completo está liberado neste celular. Não apague os dados do navegador, porque o código só vale uma vez.';
  }
  function liberado() {
    if ($('dlg').open) $('dlg').close();
dialogo('<h2>Tudo liberado</h2><p>Os 13 temas e as perguntas prontas já estão valendo.</p><p>' + recibo() + '</p>' + '<div class="acoes"><button class="btn btn--red" data-a="fecha">Jogar</button>' + (S.google || !COMPRA.test(S.compra) ? '' : '<button class="btn btn--ghost" data-a="guardar">Guardar o código</button>') + '</div>');
  }
  var olho = 0;
  function espia(n) {
    clearTimeout(olho);
    if (MESA.convidado() || !S.pedido || S.completo) return;
    confere(S.pedido).then(function (ok) { if (!ok && n > 1) olho = setTimeout(function () { espia(n - 1); }, 6000); });
  }
  function manda(d) {
    if (navigator.share) navigator.share(d).catch(function () {});
    else open('https://wa.me/?text=' + encodeURIComponent(d.text + ' ' + d.url), '_blank', 'noopener');
  }

  function fim() {
    var R = S.R, k = R.espioes.length > 1, e = R.venceu === 'espiao';
    $('fim').className = 'tela ' + (e ? 'verm' : 'escura');
    var pl = R.grupo.slice().sort(function (a, b) { return (S.pontos[b] || 0) - (S.pontos[a] || 0); });
    $('fim').innerHTML = '<div class="meio"><div class="carimbo">' + (e ? 'Caso arquivado' : 'Caso encerrado') + '</div><h1>' + (e ? (k ? 'Espiões venceram' : 'Espião venceu') : 'O grupo venceu') + '</h1><p style="margin-bottom:22px">' + esc(R.motivo) + '</p>' +
      '<div class="dado"><p>' + (k ? 'Os espiões' : 'O espião') + '</p><div class="tit">' + esc(lista(R.espioes)) + '</div></div>' +
      '<div class="dado"><p>A palavra</p><div class="tit">' + esc(R.palavra) + '</div>' + (R.outra ? '<p style="margin-top:4px">' + (k ? 'Eles receberam' : 'O espião recebeu') + ' ' + esc(R.outra) + '.</p>' : '') + '</div>' +
      '<div class="dado"><p>Placar</p><ul class="placar">' + pl.map(function (n) { return '<li><span>' + esc(n) + '</span><span>' + (S.pontos[n] || 0) + '</span></li>'; }).join('') + '</ul></div>' +
      '<div class="acoes acoes--2" style="margin-top:auto;padding-top:22px"><button class="btn" data-a="sortear">Nova rodada</button>' + (MESA.convidado() ? '' : '<button class="btn btn--ghost" data-a="mudar">Mudar grupo ou temas</button>') + '<button class="btn btn--ghost" data-a="convidar" style="grid-column:1/-1">Mandar o jogo para alguém</button></div></div>';
    mostra('fim');
  }

  function dialogo(h) { $('dlg-c').innerHTML = h; if (!$('dlg').open) $('dlg').showModal(); $('dlg').scrollTop = 0; }
  function categoria(id) { return CATEGORIAS.filter(function (c) { return c.id === id; })[0]; }
  function verPalavras(id) {
    var c = categoria(id), f = S.completo ? S.fora[id] || [] : [];
    dialogo('<h2>' + c.nome + '</h2><p id="dlg-n" role="status">' + conta(c) + '</p><div class="dupla"><button class="mini" data-a="tudo" data-c="' + id + '" data-v="1">Ligar todas</button><button class="mini" data-a="tudo" data-c="' + id + '" data-v="0">Desligar todas</button></div><div class="pals">' +
      c.palavras.map(function (p, i) { return '<button class="sim" role="switch" data-a="palavra" data-c="' + id + '" data-i="' + i + '" aria-checked="' + (f.indexOf(p) < 0) + '"><span>' + p + '</span><i></i></button>'; }).join('') +
      '</div><div class="pe-dlg"><button class="btn" data-a="fecha">Pronto</button></div>');
  }
  function regras() {
    dialogo('<h2>Como se joga</h2><ol><li>O celular passa de mão em mão. Cada um segura a carta e vê a palavra, sem mostrar a ninguém. Com vários celulares, cada um vê no seu.</li><li>O espião não vê a palavra: só fica sabendo que é ele.</li><li>Um pergunta a outro sobre a palavra. Quem respondeu faz a próxima pergunta.</li><li>Seja vago: óbvio demais entrega a palavra ao espião, estranho demais faz de você o suspeito.</li><li>Votem. Se pegarem o espião, ele ainda tem um palpite para virar o jogo.</li></ol><p>Vitória do grupo vale 1 ponto para cada um. Vitória do espião vale 2.</p><button class="btn" data-a="fecha">Entendi</button>');
  }

  // o que cada celular pode saber da rodada
  function recorta(meus) {
    var R = S.R, o = {}, acabou = R.fase === 'fim';
    'fase passo modo tipo grupo tempo resta comeca marcados prontos pego aberta venceu motivo'.split(' ').forEach(function (k) { o[k] = R[k]; });
    o.ate = MESA.servidor(R.ate);
    o.espioes = acabou || (R.fase === 'palpite' && R.pego) ? R.espioes : R.espioes.map(function () { return ''; });
    o.palavra = acabou || (R.fase === 'palpite' && R.aberta) ? R.palavra : '';
    o.outra = acabou ? R.outra : '';
    o.cartas = {};
    meus.forEach(function (n) { if (R.grupo.indexOf(n) >= 0) o.cartas[n] = carta(n); });
    return o;
  }
  var REMOTAS = ['marca', 'acusa', 'votar', 'arriscar', 'volta', 'resposta', 'certo', 'errado', 'pausa', 'sortear'], MINHA = null, vista = '';
  var CABE = { rodada: /^(votar|arriscar|pausa)$/, acusar: /^(marca|acusa|volta)$/, palpite: /^(resposta|certo|errado|volta)$/, fim: /^sortear$/ };
  var MESA = criaMesa('espiao', {
    $: $, esc: esc, lista: lista, dialogo: dialogo, mostra: mostra, montar: montar, adiciona: adiciona,
    grupo: function () { return S.grupo; }, jogando: function () { return S.R && S.R.fase !== 'fim' ? S.R.grupo : []; },
    pinta: function () { if (!$('montar').hidden) pintaGrupo(); },
    fase: function () { if (S.R) fase(); },
    monta: function (id) {
      var m = MESA.de(id), R = S.R, joga = R && m.some(function (n) { return R.grupo.indexOf(n) >= 0; });
      return { meus: m, completo: S.completo, pontos: S.pontos, emjogo: !!R && !joga && R.fase !== 'fim', R: joga ? recorta(m) : null };
    },
    recebe: function (v) {
      if (!MINHA) MINHA = S;
      var k = JSON.stringify([v.R, v.pontos, v.meus]), y = scrollY, antes = S.R && S.R.passo;
      if (v.R && k === vista) return;
      if (v.R) v.R.ate = MESA.daqui(v.R.ate);
      S = Object.assign({}, MINHA, { R: v.R, pontos: v.pontos || {}, completo: !!v.completo });
      if (!v.R) { vista = ''; clearInterval(tic); tela(false); dono = null; $('ver').innerHTML = ''; return MESA.saguao(); }
      vista = k;
      fase();
      if (antes === v.R.passo) scrollTo(0, y);
    },
    acao: function (m, de) {
      var R = S.R, i = +m.i || 0;
      if (!R || m.p !== R.passo) return MESA.difunde();
      if (m.a === 'pronto') { if (MESA.dono(m.n) === de && R.grupo.indexOf(m.n) >= 0) pronto(m.n); return; }
      if (!CABE[R.fase] || !CABE[R.fase].test(m.a) || (m.a === 'marca' && !R.grupo[i]) || (m.a === 'acusa' && R.marcados.length !== R.espioes.length)) return;
      if (/^(certo|errado)$/.test(m.a) && !R.aberta) return;
      acoes[m.a]({ dataset: { i: String(i) } });
    },
    sair: function () { if (MINHA) { S = MINHA; MINHA = null; } vista = ''; dono = null; clearInterval(tic); tela(false); $('ver').innerHTML = ''; if (S.R) fase(); else mostra('inicio'); }
  });

  var acoes = {
    inicio: function () { mostra('inicio'); },
    montar: montar, regras: regras, sortear: function () { audio(); sortear(); },
    repetir: function () { $('dlg').close(); sortear(true); }, oferta: function () { oferta(false); }, resgate: function () { resgate(); }, pagar: pagar,
    guardar: function () { manda({ text: 'Meu código do jogo Espião: ' + S.compra, url: 'https://vetorsolutions.dev.br/espiao/?compra=' + S.compra }); },
    convidar: function () { manda({ text: 'Espião: todos sabem a palavra, menos um. Joguem aí:', url: 'https://vetorsolutions.dev.br/espiao/' }); },
    copiapix: copiapix, caixa: function () { caixa(); }, telapix: telapix, telacartao: telacartao, fecha: function () { $('dlg').close(); },
    tira: function (b) { var n = S.grupo.splice(+b.dataset.i, 1)[0]; delete S.pontos[n]; MESA.esquece(n); salvar(); pintaGrupo(); },
    tema: function (b) {
      if (!S.completo) return oferta(false);
      var i = S.temas.indexOf(b.dataset.i);
      if (i < 0) S.temas.push(b.dataset.i); else S.temas.splice(i, 1);
      b.setAttribute('aria-pressed', i < 0); salvar(); pintaAviso();
    },
    palavras: function (b) { verPalavras(b.dataset.i); },
    palavra: function (b) {
      if (!S.completo) return oferta(false);
      var c = categoria(b.dataset.c), f = S.fora[c.id] = S.fora[c.id] || [], p = c.palavras[+b.dataset.i], i = f.indexOf(p);
      if (i < 0) f.push(p); else f.splice(i, 1);
      b.setAttribute('aria-checked', i >= 0); salvar(); $('dlg-n').textContent = conta(c); pintaTemas();
    },
    tudo: function (b) {
      if (!S.completo) return oferta(false);
      var c = categoria(b.dataset.c);
      S.fora[c.id] = b.dataset.v === '1' ? [] : c.palavras.slice(); salvar(); pintaTemas(); verPalavras(c.id);
    },
    todos: function () { S.temas = CATEGORIAS.map(function (c) { return c.id; }); salvar(); pintaTemas(); },
    nenhum: function () { S.temas = []; salvar(); pintaTemas(); },
    aj: function (b) { var v = b.dataset.v; S[b.dataset.k] = b.dataset.k === 'modo' ? v : +v; salvar(); pintaAjustes(); },
    liga: function (b) { S[b.dataset.k] = !S[b.dataset.k]; salvar(); pintaAjustes(); },
    passar: function () {
      var R = S.R, n = dono; audio();
      if (MESA.on()) { if (MESA.convidado()) { if (!MESA.age({ a: 'pronto', n: n, p: R.passo })) return; feitos.push(R.passo + n); dono = null; ver(); } else { dono = null; pronto(n); } return; }
      if (!R.visto) return;
      R.prontos.push(n);
      if (R.i + 1 < R.grupo.length) { R.i++; R.visto = false; salvar(); ver(); }
      else { if (R.tempo) R.ate = Date.now() + R.tempo * 1000; vai('rodada'); }
    },
    pausa: function () { var R = S.R; audio(); if (R.ate) para(); else R.ate = Date.now() + R.resta * 1000; salvar(); bate(); },
    perg: function () {
      if (!S.completo) return oferta(false);
      var R = S.R, l = PERGUNTAS[R.tipo], f = R.feitas || [], n = l.filter(function (p) { return f.indexOf(p) < 0; });
      if (!n.length) { f = []; n = l; }
      var p = um(n); R.feitas = f.concat(p); salvar(); $('perg').textContent = p;
    },
    votar: function () { para(); S.R.marcados = []; vai('acusar'); },
    arriscar: function () { para(); S.R.pego = false; S.R.aberta = false; vai('palpite'); },
    volta: function () { var R = S.R; if (R.tempo && R.resta > 0) R.ate = Date.now() + R.resta * 1000; vai('rodada'); },
    marca: function (b) {
      var R = S.R, n = R.grupo[+b.dataset.i], i = R.marcados.indexOf(n);
      if (i >= 0) R.marcados.splice(i, 1);
      else { if (R.marcados.length >= R.espioes.length) R.marcados.shift(); R.marcados.push(n); }
      salvar(); acusar();
    },
    acusa: acusa,
    resposta: function () { S.R.aberta = true; salvar(); palpite(); },
    certo: function () { termina('espiao', 'O palpite foi certeiro.'); },
    errado: function () { termina('grupo', S.R.pego ? 'Espião descoberto e palpite errado.' : 'O espião arriscou e errou.'); },
    mudar: function () { S.R = null; salvar(); montar(); },
    sair: function () { if (MESA.convidado()) return MESA.sai(); dialogo('<h2>Sair da rodada?</h2><p>Esta rodada será descartada. O grupo e o placar continuam.</p><div class="acoes"><button class="btn btn--red" data-a="descarta">Sair</button><button class="btn btn--ghost" data-a="fecha">Continuar jogando</button></div>'); },
    descarta: function () { $('dlg').close(); clearInterval(tic); tela(false); S.R = null; salvar(); montar(); }
  };
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-a],.abas [data-aba]');
    if (!b || b.disabled) return;
    if (MESA.convidado() && REMOTAS.indexOf(b.dataset.a) >= 0) { audio(); return MESA.age({ a: b.dataset.a, i: b.dataset.i, p: S.R.passo }); }
    if (b.dataset.a) acoes[b.dataset.a](b); else aba(b.dataset.aba);
  });
  $('novo').addEventListener('submit', function (e) { e.preventDefault(); adiciona($('nome').value); $('nome').value = ''; $('nome').focus(); });
  $('minhas').addEventListener('input', function () { S.minhas = this.value; salvar(); pintaAviso(); });
  $('dlg').addEventListener('close', desmonta);
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) tampa();
    else { espia(12); if (S.R && S.R.fase === 'rodada') tela(true); }
  });
  addEventListener('blur', tampa);

  if (S.R) { S.R.passo = S.R.passo || Date.now(); S.R.prontos = S.R.prontos || (S.R.fase === 'ver' ? S.R.grupo.slice(0, S.R.i) : []); }
  if (!MESA.volta() || !MESA.convidado()) { if (S.R) fase(); else mostra('inicio'); }
  (function () {
    var q = new URLSearchParams(location.search), c = q.get('order_nsu') || q.get('external_reference') || q.get('compra') || '';
    if (!COMPRA.test(c)) {
      if (/^[A-Za-z]{4}$/.test(q.get('mesa') || '')) { history.replaceState(null, '', location.pathname); return MESA.entra(q.get('mesa').toUpperCase()); }
      if (q.get('payment_intent')) history.replaceState(null, '', location.pathname);
      if (/^VR-[A-Z2-9]{8}$/.test(q.get('codigo') || '')) { history.replaceState(null, '', location.pathname); if (!S.compra) resgate(null, q.get('codigo')); }
      return espia(12);
    }
    history.replaceState(null, '', location.pathname);
    if (S.completo && S.compra === c) return;
    if (q.get('external_reference') && !/^\d+$/.test(q.get('payment_id') || '')) return espia(12);
    if (q.get('order_nsu') || q.get('external_reference')) S.pedido = c;
    if (q.get('external_reference')) S.pagamento = q.get('payment_id');
    salvar();
    dialogo('<h2>Conferindo o pagamento</h2><p>Leva alguns segundos.</p>');
    confere(c, q.get('transaction_nsu'), q.get('slug')).then(function (ok) {
      if (ok) return;
      $('dlg').close();
      dialogo('<h2>Ainda não confirmou</h2><p>Se você já pagou, o jogo libera sozinho assim que o pagamento cair. Pedido <b>' + c + '</b>.</p><p>Demorou? Chame no <a href="https://wa.me/5535984323278?text=' + encodeURIComponent('Paguei o jogo Espião e não liberou. Pedido ' + c) + '" target="_blank" rel="noopener">WhatsApp</a>.</p><button class="btn" data-a="fecha">Continuar</button>');
      espia(12);
    });
  })();
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(function () {});
})();
