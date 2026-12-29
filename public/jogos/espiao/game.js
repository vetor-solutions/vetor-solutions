(function () {
  'use strict';
  var CHAVE = 'vetor-espiao';
  var $ = function (id) { return document.getElementById(id); };
  var S = {
    grupo: [], temas: ['lugares', 'turismo', 'mundo', 'brasil', 'paises'], minhas: '',
    modo: 'classico', espioes: 1, tempo: 8, dica: false, conhecem: true, pontos: {}, usadas: [], R: null
  };
  try { Object.assign(S, JSON.parse(localStorage.getItem(CHAVE) || '{}')); } catch (e) {}
  function salvar() { try { localStorage.setItem(CHAVE, JSON.stringify(S)); } catch (e) {} }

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
  function cursor() { return '<svg class="cur" viewBox="0 0 12 19" aria-hidden="true"><use href="#cur"/></svg>'; }

  var telas = ['inicio', 'montar', 'ver', 'rodada', 'acusar', 'palpite', 'fim'];
  function mostra(id) {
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

  var N = 20, alvo = 7;
  $('multidao').innerHTML = Array(N + 1).join('<i>' + cursor() + '</i>');
  function troca() {
    var c = $('multidao').children, novo;
    c[alvo].className = '';
    do { novo = sorteio(N); } while (novo === alvo);
    alvo = novo; c[alvo].className = 'e';
  }
  troca();
  if (!matchMedia('(prefers-reduced-motion:reduce)').matches) setInterval(function () { if (!$('inicio').hidden) troca(); }, 1800);

  function maxEsp() { return Math.max(1, Math.floor((S.grupo.length - 1) / 2)); }
  function proprias() {
    var v = {};
    return S.minhas.split('\n').map(function (t) { return t.trim().slice(0, 40); }).filter(function (t) {
      var k = t.toLowerCase(); if (!t || v[k]) return false; v[k] = 1; return true;
    });
  }
  function ativas() {
    var l = CATEGORIAS.filter(function (c) { return S.temas.indexOf(c.id) >= 0; });
    var p = proprias();
    if (p.length) l.push({ id: 'minhas', nome: 'Palavras do grupo', tipo: 'coisa', palavras: p });
    return l;
  }
  function jogaveis() {
    return ativas().filter(function (c) { return S.modo === 'classico' || c.palavras.length > 1; });
  }

  function pintaGrupo() {
    $('n-grupo').textContent = S.grupo.length || '';
    $('lista').innerHTML = S.grupo.map(function (n, i) {
      var p = S.pontos[n];
      return '<li><span>' + esc(n) + (p ? '<i>' + plural(p, 'ponto', 'pontos') + '</i>' : '') + '</span><button class="ico" data-a="tira" data-i="' + i + '" aria-label="Tirar ' + esc(n) + '"><svg viewBox="0 0 14 14"><path d="M0 2 2 0l5 5 5-5 2 2-5 5 5 5-2 2-5-5-5 5-2-2 5-5z"/></svg></button></li>';
    }).join('');
    if (S.espioes > maxEsp()) S.espioes = maxEsp();
    pintaAjustes();
  }
  function pintaTemas() {
    $('temas').innerHTML = CATEGORIAS.map(function (c) {
      return '<button class="op" data-a="tema" data-i="' + c.id + '" aria-pressed="' + (S.temas.indexOf(c.id) >= 0) + '">' + c.nome + '<small>' + c.palavras.length + ' palavras</small></button>';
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
      n = n.trim().replace(/\s+/g, ' ').slice(0, 18);
      if (!n || S.grupo.length >= 20) return;
      var base = n, k = 2;
      while (S.grupo.some(function (x) { return x.toLowerCase() === n.toLowerCase(); })) n = base + ' ' + k++;
      S.grupo.push(n);
    });
    salvar(); pintaGrupo();
  }

  function sortear() {
    var cs = jogaveis();
    if (S.grupo.length < 3 || !cs.length) return montar();
    var c = um(cs), k = function (p) { return c.id + ':' + p; };
    var livres = c.palavras.filter(function (p) { return S.usadas.indexOf(k(p)) < 0; });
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
      dica: S.dica, conhecem: S.conhecem, tempo: S.tempo * 60, resta: S.tempo * 60, ate: 0, comeca: um(S.grupo), marcados: []
    };
    salvar(); fase();
  }

  function fase() {
    var f = S.R && S.R.fase;
    if (f !== 'rodada') { clearInterval(tic); tela(false); } else tela(true);
    ({ ver: ver, rodada: rodada, acusar: acusar, palpite: palpite, fim: fim })[f]();
  }
  function vai(f) { S.R.fase = f; salvar(); fase(); }

  function ver() {
    var R = S.R, n = R.grupo[R.i];
    $('ver').innerHTML = '<div class="meio"><div class="passo"><span>' + (R.i + 1) + ' de ' + R.grupo.length + '</span><button class="sair" data-a="sair">Sair</button></div>' +
      '<div class="quem"><p>Passe o celular para</p><div class="tit" id="qn">' + esc(n) + '</div></div>' +
      '<button class="carta" id="carta"></button>' +
      '<button class="btn" data-a="passar" ' + (R.visto ? '' : 'disabled') + '>' + (R.i + 1 < R.grupo.length ? 'Já vi, passar adiante' : 'Já vi, começar a rodada') + '</button></div>';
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
    c.innerHTML = cursor() + '<strong>Segure aqui para ver</strong><span>Solte para esconder</span>';
  }
  function abre() {
    var R = S.R, n = R.grupo[R.i], esp = R.espioes.indexOf(n) >= 0, a, b, d;
    if (esp && R.modo === 'classico') {
      a = 'Sua missão'; b = 'Você é o espião';
      var o = R.espioes.filter(function (x) { return x !== n; });
      d = R.dica ? 'Tema: ' + R.tema : 'Descubra a palavra';
      if (o.length && R.conhecem) d += '. Com você: ' + lista(o);
    } else { a = 'A palavra é'; b = esp ? R.outra : R.palavra; d = 'Tema: ' + R.tema; }
    $('carta').innerHTML = '<strong>' + a + '</strong><div class="tit">' + esc(b) + '</div><span>' + esc(d) + '</span>';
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
      '<button class="perg" data-a="perg" id="perg">Sem ideia? Toque para uma pergunta</button></div>' +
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
  function fim() {
    var R = S.R, k = R.espioes.length > 1, e = R.venceu === 'espiao';
    $('fim').className = 'tela ' + (e ? 'verm' : 'escura');
    var pl = R.grupo.slice().sort(function (a, b) { return (S.pontos[b] || 0) - (S.pontos[a] || 0); });
    $('fim').innerHTML = '<div class="meio"><h1>' + (e ? (k ? 'Espiões venceram' : 'Espião venceu') : 'O grupo venceu') + '</h1><p style="margin-bottom:22px">' + esc(R.motivo) + '</p>' +
      '<div class="dado"><p>' + (k ? 'Os espiões' : 'O espião') + '</p><div class="tit">' + esc(lista(R.espioes)) + '</div></div>' +
      '<div class="dado"><p>A palavra</p><div class="tit">' + esc(R.palavra) + '</div>' + (R.outra ? '<p style="margin-top:4px">' + (k ? 'Eles receberam' : 'O espião recebeu') + ' ' + esc(R.outra) + '.</p>' : '') + '</div>' +
      '<div class="dado"><p>Placar</p><ul class="placar">' + pl.map(function (n) { return '<li><span>' + esc(n) + '</span><span>' + (S.pontos[n] || 0) + '</span></li>'; }).join('') + '</ul></div>' +
      '<div class="acoes acoes--2" style="margin-top:auto;padding-top:22px"><button class="btn" data-a="sortear">Nova rodada</button><button class="btn btn--ghost" data-a="mudar">Mudar grupo ou temas</button></div></div>';
    mostra('fim');
  }

  function dialogo(h) { $('dlg-c').innerHTML = h; $('dlg').showModal(); }
  function regras() {
    dialogo('<h2>Como se joga</h2><ol><li>O celular passa de mão em mão. Cada um segura a carta e vê a palavra, sem mostrar a ninguém.</li><li>O espião não vê a palavra: só fica sabendo que é ele.</li><li>Um pergunta a outro sobre a palavra. Quem respondeu faz a próxima pergunta.</li><li>Seja vago: óbvio demais entrega a palavra ao espião, estranho demais faz de você o suspeito.</li><li>Votem. Se pegarem o espião, ele ainda tem um palpite para virar o jogo.</li></ol><p>Vitória do grupo vale 1 ponto para cada um. Vitória do espião vale 2.</p><button class="btn" data-a="fecha">Entendi</button>');
  }

  var acoes = {
    inicio: function () { mostra('inicio'); },
    montar: montar, regras: regras, sortear: function () { audio(); sortear(); },
    fecha: function () { $('dlg').close(); },
    tira: function (b) { var n = S.grupo.splice(+b.dataset.i, 1)[0]; delete S.pontos[n]; salvar(); pintaGrupo(); },
    tema: function (b) {
      var i = S.temas.indexOf(b.dataset.i);
      if (i < 0) S.temas.push(b.dataset.i); else S.temas.splice(i, 1);
      b.setAttribute('aria-pressed', i < 0); salvar(); pintaAviso();
    },
    todos: function () { S.temas = CATEGORIAS.map(function (c) { return c.id; }); salvar(); pintaTemas(); },
    nenhum: function () { S.temas = []; salvar(); pintaTemas(); },
    aj: function (b) { var v = b.dataset.v; S[b.dataset.k] = b.dataset.k === 'modo' ? v : +v; salvar(); pintaAjustes(); },
    liga: function (b) { S[b.dataset.k] = !S[b.dataset.k]; salvar(); pintaAjustes(); },
    passar: function () {
      var R = S.R; audio();
      if (!R.visto) return;
      if (R.i + 1 < R.grupo.length) { R.i++; R.visto = false; salvar(); ver(); }
      else { if (R.tempo) R.ate = Date.now() + R.tempo * 1000; vai('rodada'); }
    },
    pausa: function () { var R = S.R; audio(); if (R.ate) para(); else R.ate = Date.now() + R.resta * 1000; salvar(); bate(); },
    perg: function () { var l = PERGUNTAS[S.R.tipo], a = $('perg').textContent, p; do { p = um(l); } while (p === a); $('perg').textContent = p; },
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
    sair: function () { dialogo('<h2>Sair da rodada?</h2><p>Esta rodada será descartada. O grupo e o placar continuam.</p><div class="acoes"><button class="btn btn--red" data-a="descarta">Sair</button><button class="btn btn--ghost" data-a="fecha">Continuar jogando</button></div>'); },
    descarta: function () { $('dlg').close(); clearInterval(tic); tela(false); S.R = null; salvar(); montar(); }
  };
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-a],.abas [data-aba]');
    if (!b || b.disabled) return;
    if (b.dataset.a) acoes[b.dataset.a](b); else aba(b.dataset.aba);
  });
  $('novo').addEventListener('submit', function (e) { e.preventDefault(); adiciona($('nome').value); $('nome').value = ''; $('nome').focus(); });
  $('minhas').addEventListener('input', function () { S.minhas = this.value; salvar(); pintaAviso(); });
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) tampa();
    else if (S.R && S.R.fase === 'rodada') tela(true);
  });
  addEventListener('blur', tampa);

  if (S.R) fase(); else mostra('inicio');
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(function () {});
})();
