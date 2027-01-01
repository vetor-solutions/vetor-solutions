(function () {
  'use strict';
  var $ = function (i) { return document.getElementById(i); };
  var DIAS = ['Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta'];
  var CLIMA = {
    sol: ['Sol', 'Dia normal, sem regra extra.'],
    neblina: ['Neblina', 'As pistas só aparecem quando todo mundo tiver escrito.'],
    garoa: ['Garoa', 'Pista com uma palavra só.'],
    ventania: ['Ventania', 'Pendurou, não muda mais de lugar.'],
    temporal: ['Temporal', 'Depois da última pista, 2 minutos para pendurar tudo.']
  };
  var REGRAS = [
    ['Seu número é segredo', 'Cada peça de roupa traz um número de 1 a 100. Só você vê o seu.', 0, '68'],
    ['Dê uma pista no tema', 'O tema tem duas pontas, do 1 ao 100. Se o tema for "Susto" e você tirou 90, escreva algo de arrepiar.', 1, 'sogra na janela'],
    ['Pendurem do menor ao maior', 'Conversem e escolham onde cada peça fica. Só não vale falar número. A peça da vizinha já vem com o número à vista.', 9, '43'],
    ['O vento confere', 'Peça fora de ordem voa e leva um pregador. Varal perfeito devolve um.', 3, ''],
    ['Cheguem até sexta', 'São cinco dias, e o tempo muda a regra de cada um. Se os pregadores acabarem, acabou.', 2, '']
  ];
  var V = null, sel = '', mover = false, escreve = false, visto = '', anim = [], passo = 0, mudo = localStorage.getItem('varal-mudo') === '1', pressa = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var Q = new URLSearchParams(location.search);

  var ac = null;
  function toca(q) {
    if (mudo) return;
    try {
      ac = ac || new (window.AudioContext || window.webkitAudioContext)();
      if (ac.state === 'suspended') ac.resume();
      var t = ac.currentTime;
      var nota = function (f, d, a, tipo, f2, em) {
        var o = ac.createOscillator(), g = ac.createGain();
        o.type = tipo; o.frequency.setValueAtTime(f, t + (em || 0));
        if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + (em || 0) + d);
        g.gain.setValueAtTime(a, t + (em || 0)); g.gain.exponentialRampToValueAtTime(0.001, t + (em || 0) + d);
        o.connect(g).connect(ac.destination); o.start(t + (em || 0)); o.stop(t + (em || 0) + d);
      };
      if (q === 'poe') { nota(1900, .04, .12, 'square'); nota(1300, .05, .1, 'square', 0, .05); }
      if (q === 'fica') nota(520 + passo * 38, .16, .14, 'triangle');
      if (q === 'cai') nota(420, .45, .16, 'sawtooth', 90);
      if (q === 'bom') [523, 659, 784, 1047].forEach(function (f, i) { nota(f, .3, .12, 'triangle', 0, i * .1); });
      if (q === 'fim') [392, 330, 262].forEach(function (f, i) { nota(f, .4, .12, 'triangle', 0, i * .18); });
      if (q === 'vento') {
        var b = ac.createBuffer(1, ac.sampleRate * 1.6, ac.sampleRate), d = b.getChannelData(0);
        for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
        var s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
        s.buffer = b; f.type = 'bandpass'; f.Q.value = 1.2;
        f.frequency.setValueAtTime(250, t); f.frequency.linearRampToValueAtTime(900, t + .7); f.frequency.linearRampToValueAtTime(200, t + 1.6);
        g.gain.setValueAtTime(.001, t); g.gain.linearRampToValueAtTime(.35, t + .6); g.gain.linearRampToValueAtTime(.001, t + 1.6);
        s.connect(f).connect(g).connect(ac.destination); s.start();
      }
    } catch (e) {}
  }

  var S = criaSala('varal', { ver: ver, aviso: aviso, sinal: function (on) { $('sinal').hidden = on; }, caiu: function (t) { V = null; acesa(false); fecha(); tela('inicio'); document.body.dataset.clima = 'sol'; if (t) aviso(t, 4000); } });
  function G() { return V.g; }
  function pessoa(id) { return V.j.find(function (x) { return x.id === id; }) || { nome: 'Alguém', cor: 0, on: false }; }
  function nome(id) { return esc(pessoa(id).nome); }
  function cor(id) { return CORES[pessoa(id).cor % CORES.length]; }
  function dono() { return V.anf === V.eu; }
  function lista(l) { l = l.map(nome); return l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' e ' + l[l.length - 1]; }
  function minhas() { return Object.keys(G().pecas).filter(function (p) { return G().pecas[p].d === V.eu; }); }
  function naLinha(p) { return G().linha.indexOf(p) >= 0; }
  function clima() { return G().climas[G().dia - 1]; }

  function ver(v) {
    var antes = V && V.g;
    V = v;
    tela('jogo');
    acesa(v.g.f !== 'saguao');
    if (v.g.f === 'varal') {
      var m = minhas();
      if (!antes || antes.dia !== v.g.dia || antes.f !== 'varal') { sel = m[0] || ''; mover = escreve = false; }
      if (m.indexOf(sel) < 0) sel = m[0] || '';
      if (antes && antes.f === 'varal' && v.g.linha.length > antes.linha.length) toca('poe');
    }
    if (v.g.f !== 'vento') { anim.forEach(clearTimeout); anim = []; }
    pinta();
  }

  function tela(t) { ['inicio', 'jogo'].forEach(function (i) { $(i).hidden = i !== t; }); }
  function troca(el, h) { if (el && el._h !== h) { el._h = h; el.innerHTML = h; return true; } return false; }
  function palco(cl, h) {
    var p = $('palco');
    if (p.className !== cl) { p.className = cl; p._h = ''; }
    return troca(p, h);
  }

  function pinta() {
    if (!V) return;
    var g = G();
    document.body.dataset.clima = g.f === 'saguao' || g.f === 'fim' ? 'sol' : clima();
    topo();
    ({ saguao: saguao, tema: tema, varal: varal, vento: vento, fim: fim })[g.f]();
  }

  function topo() {
    var g = G(), h;
    if (g.f === 'saguao' || g.f === 'fim') h = '<b class="marca">Varal</b><span class="vao"></span>';
    else {
      h = '<ol class="semana" aria-label="Previsão da semana">' + g.climas.map(function (c, i) {
        return '<li class="' + (i + 1 === g.dia ? 'hoje' : i + 1 < g.dia ? 'foi' : '') + '" title="' + DIAS[i] + ': ' + CLIMA[c][0] + '">' + tempoIco(c) + '<small>' + DIAS[i].slice(0, 3) + '</small></li>';
      }).join('') + '</ol><span class="vao"></span><span class="pregs" aria-label="' + g.peg + ' pregadores">' + pregador + '<b id="n-peg">' + (g.f === 'vento' && visto !== marca() ? g.res.antes : g.peg) + '</b></span>';
    }
    troca($('topo'), h + '<button class="ico" data-a="menu" aria-label="Menu"><svg viewBox="0 0 20 20"><path d="M2 4h16v3H2zM2 9h16v3H2zM2 14h16v3H2z"/></svg></button>');
  }

  function saguao() {
    var n = V.j.length;
    var mudou = palco('saguao', '<div class="cv"><p>Código da sala</p><div class="cod" aria-label="Código da sala">' + V.cod.split('').map(function (l, i) { return '<span>' + roupa([3, 9, 3, 9][i], ['#e5432d', '#fff', '#f7b51e', '#fff'][i]) + '<b class="' + (i % 2 ? 'az' : '') + '">' + l + '</b></span>'; }).join('') + '</div>' +
      '<div class="qr" id="qr"></div><button class="bt bt--p" data-a="manda">Mandar o convite</button></div>' +
      '<div class="gente"><h2>Quem está na sala <small>' + n + '</small></h2><ul>' + V.j.map(function (x) {
        return '<li class="' + (x.on ? '' : 'off') + '"><i style="background:' + cor(x.id) + '"></i>' + esc(x.nome) + (x.id === V.eu ? ' <small>você</small>' : '') + (x.on ? '' : '<small>sem sinal</small>') + (!x.on && dono() ? '<button class="x" data-a="tirar" data-i="' + x.id + '" aria-label="Tirar ' + esc(x.nome) + '">Tirar</button>' : '') + '</li>';
      }).join('') + '</ul>' + (dono() ? '<button class="bt bt--p" data-a="comeca"' + (n < 2 ? ' disabled' : '') + '>' + (n < 2 ? 'Falta mais uma pessoa' : 'Começar') + '</button>' : '<p class="nota">' + nome(V.anf) + ' começa quando todos chegarem.</p>') + '</div>');
    if (mudou) S.qr($('qr'));
  }

  function dia() {
    var g = G(), c = clima();
    return '<div class="dia">' + tempoIco(c) + '<div><h2>' + DIAS[g.dia - 1] + ', dia de ' + CLIMA[c][0].toLowerCase() + '</h2><p>' + CLIMA[c][1] + '</p></div></div>';
  }

  function tema() {
    var g = G(), meu = g.quem === V.eu || (dono() && !pessoa(g.quem).on);
    palco('tema', dia() + (meu
      ? '<h3>Escolha o tema</h3><div class="ops">' + g.ops.map(function (o) { return '<button data-a="tema" data-i="' + o.i + '"><b>' + esc(o.t[0]) + '</b><span><em>1</em> ' + esc(o.t[1]) + '</span><span><em>100</em> ' + esc(o.t[2]) + '</span></button>'; }).join('') + '</div><button class="bt bt--l" data-a="inventa">Inventar um tema</button>'
      : '<p class="espera"><i style="background:' + cor(g.quem) + '"></i>' + nome(g.quem) + ' está escolhendo o tema.</p>'));
  }

  function tempo() {
    var g = G();
    if (!g.prazo) return '';
    var s = Math.ceil(S.falta(g.prazo) / 1000);
    return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
  }

  function varal() {
    var g = G(), t = g.tema;
    if ($('palco').className !== 'varal') palco('varal', '<div class="faixa" id="faixa"></div><div class="corda" id="corda"></div><div class="cesto" id="cesto"></div>');
    troca($('faixa'), '<h2>' + esc(t[0]) + '</h2><p><span><em>1</em> ' + esc(t[1]) + '</span><span>' + esc(t[2]) + ' <em>100</em></span></p>' + (clima() === 'sol' ? '' : '<p class="regra">' + tempoIco(clima()) + CLIMA[clima()][1] + (g.prazo ? ' <b id="rel">' + tempo() + '</b>' : '') + '</p>'));
    corda(g, null);
    cesto();
  }

  function podePor() {
    var g = G(), p = g.pecas && g.pecas[sel];
    return g.f === 'varal' && p && p.p && !g.cego && !escreve && (!naLinha(sel) || mover);
  }

  function corda(g, r) {
    var c = $('corda'), pode = podePor(), vale = pode ? g.linha.filter(function (p) { return p !== sel; }) : g.linha;
    var antes = {};
    [].forEach.call(c.children, function (e) { antes[e.dataset.p] = e.getBoundingClientRect(); });
    [].slice.call(c.children).forEach(function (e) { if (g.linha.indexOf(e.dataset.p) < 0) e.remove(); });
    g.linha.forEach(function (p, i) {
      var x = g.pecas[p], e = c.querySelector('[data-p="' + p + '"]'), novo = !e;
      if (novo) { e = document.createElement('div'); e.dataset.p = p; e.style.setProperty('--d', -(i * .7 % 3) + 's'); }
      if (c.children[i] !== e) c.insertBefore(e, c.children[i] || null);
      var k = vale.indexOf(p), viz = p === 'v';
      var aberto = r ? i < r.ate : x.n > 0;
      var cai = r && r.caiu.indexOf(p) >= 0 && i < r.ate;
      e.className = 'pc' + (viz ? ' viz' : '') + (x.d === V.eu ? ' meu' : '') + (p === sel && pode ? ' sel' : '') + (cai ? ' cai' : r && i < r.ate ? ' fica' : '') + (r && !r.ate ? ' sopra' : '');
      troca(e, '<div class="pano">' + roupa(viz ? 9 : x.r, viz ? '#fff' : cor(x.d)) + (aberto ? '<b class="num">' + x.n + '</b>' : '') + '</div><p class="et"><span>' + (viz ? 'Peça da vizinha' : esc(x.p) || '...') + '</span><small>' + (viz ? '' : x.d === V.eu ? 'sua' : nome(x.d)) + '</small></p>' +
        (pode && k >= 0 ? '<button class="aq" data-a="por" data-b="' + p + '" aria-label="Pendurar antes de ' + (viz ? 'peça da vizinha' : esc(x.p)) + '"></button>' + (k === vale.length - 1 ? '<button class="aq aq--f" data-a="por" data-b="" aria-label="Pendurar no fim"></button>' : '') : ''));
      if (!pressa && e.animate) {
        var b = antes[p], a = e.getBoundingClientRect();
        if (novo) e.animate([{ transform: 'translateY(-40px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 260, easing: 'ease-out' });
        else if (b && (Math.abs(b.left - a.left) > 2 || Math.abs(b.top - a.top) > 2)) e.animate([{ transform: 'translate(' + (b.left - a.left) + 'px,' + (b.top - a.top) + 'px)' }, { transform: 'none' }], { duration: 280, easing: 'ease-out' });
      }
    });
    mede();
  }

  var olho = window.ResizeObserver && new ResizeObserver(function (l) {
    var c = l[l.length - 1].target, t = c.offsetWidth + 'x' + c.offsetHeight;
    if (c.isConnected && t !== c.dataset.t) mede();
  });

  function mede() {
    var c = $('corda');
    if (!c) return;
    if (olho && !c.dataset.t) { olho.disconnect(); olho.observe(c); }
    c.dataset.t = c.offsetWidth + 'x' + c.offsetHeight;
    var n = c.children.length, W = c.clientWidth - 24, H = c.clientHeight - 12, best = 0, col = 3;
    for (var k = 2; k <= Math.max(3, n); k++) {
      var w = Math.min(W / k, (H / Math.ceil(n / k) - (innerWidth > 899 ? 72 : 54)) / .96, innerWidth > 899 ? 270 : 210);
      if (w > best + .5) { best = w; col = k; }
    }
    if (best < 92) { col = Math.max(2, Math.floor(W / 100)); best = Math.min(W / col, 120); }
    [].forEach.call(c.children, function (e, i) { e.classList.toggle('ini', i % col === 0); e.classList.toggle('fim', i % col === col - 1 || i === n - 1); });
    c.style.setProperty('--col', col);
    c.style.setProperty('--w', Math.floor(best) + 'px');
  }

  function cesto() {
    var g = G(), m = minhas(), h = '', p = g.pecas[sel], el = $('cesto');
    if (!m.length) {
      troca(el, '<p class="nota">' + (g.part.indexOf(V.eu) < 0 ? 'O dia já começou. Você pendura a partir de amanhã.' : '') + '</p>');
      return;
    }
    if (m.length > 1) h += '<div class="abas">' + m.map(function (x) { return '<button data-a="sel" data-p="' + x + '" aria-pressed="' + (x === sel) + '">' + roupa(g.pecas[x].r, cor(V.eu), '', true) + '<b>' + g.pecas[x].n + '</b>' + (naLinha(x) ? '<svg viewBox="0 0 12 12"><path d="M1 6l3 4 7-8" fill="none" stroke="currentColor" stroke-width="2.500"/></svg>' : '') + '</button>'; }).join('') + '</div>';
    var faltam = Object.keys(g.pecas).filter(function (x) { return x !== 'v' && !g.pecas[x].ok; }).map(function (x) { return g.pecas[x].d; }).filter(function (x, i, l) { return l.indexOf(x) === i; });
    var tudo = m.every(naLinha), pronto = g.pronto.indexOf(V.eu) >= 0, trava = clima() === 'ventania';
    if (!p.p || escreve) h += '<form data-f="pista" class="pista"><div class="meunum">' + roupa(p.r, cor(V.eu), '', true) + '<b>' + p.n + '</b></div><label><span>Sua pista para o ' + p.n + '</span><input id="i-pista" maxlength="32" value="' + esc(p.p) + '" autocomplete="off" autocapitalize="sentences" enterkeyhint="done" placeholder="' + (clima() === 'garoa' ? 'Uma palavra' : 'Sem falar número') + '"></label><button class="bt bt--p">Pôr</button></form>';
    else if (pronto) h += '<p class="nota">' + (g.part.length === g.pronto.length ? 'Lá vem o vento.' : 'Falta ' + lista(g.part.filter(function (x) { return g.pronto.indexOf(x) < 0; })) + '.') + '</p><button class="bt" data-a="pronto">Espera, quero mexer</button>';
    else {
      var diz = g.cego ? 'Esperando a pista de ' + lista(faltam) + '.' : !naLinha(sel) || mover ? 'Toque no ' + '<i class="aqi"></i>' + ' onde a peça entra.' : 'Pendurada.';
      var botoes = (naLinha(sel) && !trava && !mover ? '<button data-a="mover">Mudar lugar</button>' : '') + (naLinha(sel) && trava ? '' : '<button data-a="escreve">Mudar pista</button>');
      if (tudo && !mover && innerWidth < 900) h += botoes ? '<div class="mini so">' + botoes + '</div>' : '';
      else h += '<div class="peca"><div class="meunum">' + roupa(p.r, cor(V.eu), '', true) + '<b>' + p.n + '</b></div><div class="diz"><b>' + esc(p.p) + '</b><p>' + diz + '</p></div><div class="mini">' + botoes + '</div></div>';
      if (tudo && !mover) h += '<button class="bt bt--p" data-a="pronto">Pode soltar o vento</button>';
    }
    var off = g.part.filter(function (x) { return !pessoa(x).on; });
    if (dono() && off.length) h += off.map(function (x) { return '<p class="off">' + nome(x) + ' está sem sinal. <button data-a="pula" data-i="' + x + '">Seguir o dia sem ' + nome(x) + '</button></p>'; }).join('');
    var i = $('i-pista'), val = i && i.value, foco = i && document.activeElement === i, k = i && i.dataset.k;
    if (troca(el, h)) {
      i = $('i-pista');
      if (i) { i.dataset.k = sel; if (k === sel && val) i.value = val; if (foco) i.focus(); }
    }
    requestAnimationFrame(mede);
  }

  function marca() { return V.cod + G().dia + ':' + G().total; }
  function vento() {
    var g = G();
    if ($('palco').className !== 'vento') {
      palco('vento', '<div class="faixa" id="faixa"></div><div class="corda" id="corda"></div><div class="cesto" id="cesto"></div>');
      troca($('faixa'), '<h2>' + esc(g.tema[0]) + '</h2><p><span><em>1</em> ' + esc(g.tema[1]) + '</span><span>' + esc(g.tema[2]) + ' <em>100</em></span></p>');
      sel = '';
      if (visto === marca()) { passo = g.linha.length; }
      else {
        passo = 0;
        toca('vento');
        var ritmo = pressa ? 250 : Math.min(750, 6000 / g.linha.length);
        g.linha.forEach(function (p, i) {
          anim.push(setTimeout(function () {
            passo = i + 1;
            var caiu = g.res.caiu.indexOf(p) >= 0;
            toca(caiu ? 'cai' : 'fica');
            pinta();
            var e = $('corda') && $('corda').children[i];
            if (e && e.scrollIntoView) e.scrollIntoView({ block: 'nearest' });
          }, 1500 + i * ritmo));
        });
        anim.push(setTimeout(function () { visto = marca(); passo = g.linha.length; toca(g.res.caiu.length ? '' : 'bom'); pinta(); }, 1900 + g.linha.length * ritmo));
      }
    }
    corda(g, { ate: passo, caiu: g.res.caiu });
    if (visto !== marca()) { troca($('cesto'), '<p class="nota grande">O vento está conferindo...</p>'); return; }
    var n = g.res.caiu.length, ult = !g.peg || g.dia >= 5;
    troca($('cesto'), '<div class="laudo"><h2>' + (n ? (n === 1 ? 'O vento levou 1 peça' : 'O vento levou ' + n + ' peças') : 'Varal perfeito') + '</h2><p>' + (n ? (n === 1 ? 'Foi um pregador junto.' : 'Foram ' + n + ' pregadores junto.') : g.peg > g.res.antes ? 'Vocês ganharam um pregador.' : 'Nenhum pregador perdido.') + ' ' + (g.peg ? 'Restam ' + g.peg + '.' : 'Não sobrou nenhum.') + '</p></div><button class="bt bt--p" data-a="segue">' + (ult ? 'Ver como foi a semana' : 'Ir para ' + DIAS[g.dia].toLowerCase()) + '</button>');
    topo();
  }

  function fim() {
    var g = G(), ok = g.peg > 0, pc = g.total ? g.secas / g.total : 0;
    var frase = !ok ? 'Acabaram os pregadores na ' + DIAS[g.dia - 1].toLowerCase() + '.' : pc === 1 ? 'Nem uma meia no chão. Podem abrir lavanderia.' : pc > .85 ? 'A vizinha está morrendo de inveja.' : pc > .7 ? 'Chegou roupa no armário. Um pouco amassada.' : 'Passou raspando, com roupa no telhado do vizinho.';
    var nova = palco('fim', '<div class="cv"><h1>' + (ok ? 'Roupa seca!' : 'Foi tudo pelo ar') + '</h1><p>' + frase + '</p><p class="soma"><b>' + g.secas + '</b> de ' + g.total + ' peças secaram</p></div><ol class="hist">' + g.hist.map(function (x) {
      return '<li>' + tempoIco(g.climas[x.dia - 1]) + '<span><small>' + DIAS[x.dia - 1] + '</small>' + esc(x.tema) + '</span><b>' + (x.caiu ? x.caiu + (x.caiu > 1 ? ' caíram' : ' caiu') : 'Perfeito') + '</b></li>';
    }).join('') + '</ol><div class="ac">' + (dono() ? '<button class="bt bt--p" data-a="comeca">Jogar outra semana</button><button class="bt" data-a="saguao">Mudar o grupo</button>' : '<p class="nota">' + nome(V.anf) + ' pode começar outra semana.</p>') + '</div>');
    if (nova) toca(ok ? 'bom' : 'fim');
  }

  function abre(h, cl) { $('dlg').className = cl || ''; $('dlg-c').innerHTML = h; if (!$('dlg').open) $('dlg').showModal(); }
  function fecha() { if ($('dlg').open) $('dlg').close(); }
  function aviso(t, ms) { var a = $('aviso'); a.textContent = t; a.className = 'on'; clearTimeout(a.t); a.t = setTimeout(function () { a.className = ''; }, ms || 2600); }

  function porta(cod) {
    var nom = ''; try { nom = localStorage.getItem('vetor-nome') || ''; } catch (e) {}
    abre('<form data-f="' + (cod === null ? 'criar' : 'entrar') + '" class="porta"><h2>' + (cod === null ? 'Criar uma sala' : cod ? 'Entrar na sala ' + esc(cod) : 'Entrar na sala') + '</h2>' +
      (cod === '' ? '<label><span>Código</span><input id="i-cod" maxlength="4" class="ccod" autocomplete="off" autocapitalize="characters" autocorrect="off" spellcheck="false" placeholder="ABCD"></label>' : '<input type="hidden" id="i-cod" value="' + esc(cod || '') + '">') +
      '<label><span>Seu nome</span><input id="i-nome" maxlength="14" value="' + esc(nom) + '" autocomplete="off" autocapitalize="words" enterkeyhint="go"></label><p class="erro" id="erro" role="status"></p><button class="bt bt--p">' + (cod === null ? 'Criar' : 'Entrar') + '</button><button type="button" class="bt bt--l" data-a="fecha">Voltar</button></form>');
    var i = $(cod === '' ? 'i-cod' : 'i-nome'); i.focus();
  }

  var pag = 0;
  function regras(i) {
    pag = i;
    var r = REGRAS[i], ult = i === REGRAS.length - 1;
    abre('<div class="regras"><div class="fig" aria-hidden="true">' + (i === 3 ? '<span class="voa">' + roupa(3, CORES[3]) + '</span>' : i === 4 ? '<div class="climas">' + Object.keys(CLIMA).map(function (c) { return '<p>' + tempoIco(c) + '<span><b>' + CLIMA[c][0] + '</b> ' + CLIMA[c][1] + '</span></p>'; }).join('') + '</div>' : '<span>' + roupa(r[2], r[2] === 9 ? '#fff' : CORES[i]) + (i === 1 ? '<em>' + r[3] + '</em>' : '<b class="num">' + r[3] + '</b>') + '</span>') + '</div><h2>' + r[0] + '</h2><p>' + r[1] + '</p><div class="pe"><button class="bt" data-a="regra" data-i="' + (i - 1) + '"' + (i ? '' : ' disabled') + '>Antes</button><span>' + (i + 1) + ' de ' + REGRAS.length + '</span>' + (ult ? '<button class="bt bt--p" data-a="fecha">Entendi</button>' : '<button class="bt bt--p" data-a="regra" data-i="' + (i + 1) + '">Próxima</button>') + '</div></div>', 'larga');
  }

  function menu() {
    var off = V.j.filter(function (x) { return !x.on; });
    abre('<div class="menu"><p>Sala</p><div class="mcod">' + V.cod + '</div><div class="qr" id="qr2"></div><button class="bt" data-a="manda">Mandar o convite</button><button class="bt" data-a="regras">Como se joga</button><button class="bt" data-a="som">' + (mudo ? 'Ligar o som' : 'Desligar o som') + '</button>' +
      (dono() ? off.map(function (x) { return '<button class="bt" data-a="tirar" data-i="' + x.id + '">Tirar ' + esc(x.nome) + ' da sala</button>'; }).join('') + (G().f === 'saguao' ? '' : '<button class="bt" data-a="saguao">Parar e mudar o grupo</button>') : '') +
      '<button class="bt bt--v" data-a="sair">Sair da sala</button><button class="bt bt--l" data-a="fecha">Voltar ao jogo</button></div>');
    S.qr($('qr2'));
  }

  var toque = {
    criar: function () { porta(null); },
    entrar: function () { porta(''); },
    regras: function () { regras(0); },
    regra: function (b) { regras(+b.dataset.i); },
    fecha: fecha, menu: menu,
    manda: function () { S.manda('Vem jogar Varal comigo.'); },
    som: function () { mudo = !mudo; localStorage.setItem('varal-mudo', mudo ? '1' : '0'); menu(); },
    sair: function () { abre('<div class="menu"><h2>Sair da sala?</h2><p>Suas peças saem do varal.</p><button class="bt bt--v" data-a="saiu">Sair</button><button class="bt" data-a="fecha">Ficar</button></div>'); },
    saiu: function () { S.sai(); },
    tirar: function (b) { S.age({ a: 'tirar', id: b.dataset.i }); fecha(); },
    pula: function (b) { S.age({ a: 'pula', id: b.dataset.i }); },
    comeca: function () { toca('poe'); S.age({ a: 'comeca' }); },
    saguao: function () { S.age({ a: 'saguao' }); fecha(); },
    tema: function (b) { S.age({ a: 'tema', i: +b.dataset.i }); },
    inventa: function () { abre('<form data-f="inventa" class="porta"><h2>Inventar um tema</h2><label><span>Tema</span><input id="t0" maxlength="60" placeholder="Apelido do pessoal do grupo"></label><label><span>O que vale 1</span><input id="t1" maxlength="24" placeholder="sem graça"></label><label><span>O que vale 100</span><input id="t2" maxlength="24" placeholder="pegou para sempre"></label><button class="bt bt--p">Usar este tema</button><button type="button" class="bt bt--l" data-a="fecha">Voltar</button></form>'); },
    sel: function (b) { sel = b.dataset.p; mover = escreve = false; pinta(); },
    mover: function () { mover = true; pinta(); },
    escreve: function () { escreve = true; pinta(); var i = $('i-pista'); if (i) { i.focus(); i.select(); } },
    por: function (b) {
      var q = sel, m = minhas();
      if (S.age({ a: 'pendura', p: q, b: b.dataset.b })) {
        mover = false;
        var prox = m.find(function (x) { return x !== q && !naLinha(x); });
        if (prox) sel = prox;
      }
    },
    pronto: function () { S.age({ a: 'pronto' }); },
    segue: function () { S.age({ a: 'segue' }); }
  };
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-a]');
    if (b && !b.disabled) toque[b.dataset.a](b);
    else if (e.target === $('dlg')) fecha();
  });
  document.addEventListener('submit', function (e) {
    var f = e.target.dataset.f;
    if (!f) return;
    e.preventDefault();
    if (f === 'pista') {
      var t = $('i-pista').value.trim();
      if (!t) return aviso('Escreva a pista.');
      if (/\d/.test(t)) return aviso('Sem números na pista.');
      if (clima() === 'garoa' && /\s/.test(t)) return aviso('Dia de garoa: uma palavra só.');
      if (S.age({ a: 'pista', p: sel, x: t })) { escreve = false; $('i-pista').blur(); }
      return;
    }
    if (f === 'inventa') {
      var l = [0, 1, 2].map(function (i) { return $('t' + i).value.trim(); });
      if (l.some(function (x) { return !x; })) return aviso('Preencha os três campos.');
      S.age({ a: 'tema', t: l }); fecha();
      return;
    }
    var n = $('i-nome').value.trim(), c = $('i-cod').value.toUpperCase().replace(/[^A-Z]/g, '');
    if (f === 'entrar' && c.length !== 4) { $('erro').textContent = 'O código tem 4 letras.'; return; }
    if (!n) { $('erro').textContent = 'Escreva o seu nome.'; $('i-nome').focus(); return; }
    try { localStorage.setItem('vetor-nome', n); } catch (x) {}
    var bt = e.target.querySelector('button'); bt.disabled = true;
    if (f === 'entrar') { S.entra(c, n); fecha(); aviso('Entrando...'); } else S.cria(n).then(fecha, function () { bt.disabled = false; $('erro').textContent = 'Não abriu. Confira a internet e tente de novo.'; });
  });
  addEventListener('resize', function () { mede(); });
  setInterval(function () { if (V && V.g.prazo && $('rel')) { var t = tempo(); if ($('rel').textContent !== t) $('rel').textContent = t; } }, 250);

  $('letras').innerHTML = [[0, '#e5432d', 'V'], [5, '#f7b51e', 'A'], [2, '#2c7a4b', 'R'], [3, '#e86a9a', 'A'], [6, '#2f5fc4', 'L']].map(function (x, i) { return '<span style="--d:-' + i * .6 + 's">' + roupa(x[0], x[1]) + '<b>' + x[2] + '</b></span>'; }).join('');
  var volta = S.volta(), cod = (Q.get('sala') || '').toUpperCase();
  if (/^[A-Z]{4}$/.test(cod) && (!volta || volta.cod !== cod)) porta(cod);
  if (Q.get('sala')) try { history.replaceState(null, '', location.pathname); } catch (e) {}
})();
