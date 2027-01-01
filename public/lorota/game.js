(function () {
  'use strict';
  var $ = function (i) { return document.getElementById(i); };
  var ORDEM = ['boto', 'garca', 'jacare', 'iara', 'tartaruga', 'piranha'];
  var B = {
    boto: ['Boto', 'O Boto chamou o cardume para a minha canoa.', 'Pega 3 peixes do rio. As duas canoas vizinhas pegam 1 cada.', '+3 peixes, vizinhos +1'],
    garca: ['Garça', 'A Garça viu lá de cima quem tinha peixe sobrando.', 'Tira 3 da canoa mais cheia: 2 ficam com quem contou e 1 vai para a mais vazia.', 'Tira 3 da mais cheia'],
    jacare: ['Jacaré', 'O Jacaré bateu o rabo na', 'A canoa escolhida entrega 2 peixes ou perde uma tábua.', '2 peixes ou 1 tábua'],
    iara: ['Iara', 'A Iara cantou e confundiu a', 'Troca uma carta com a canoa escolhida, sem ver qual vem.', 'Troca carta com alguém'],
    tartaruga: ['Tartaruga', 'A Tartaruga remendou a minha canoa.', 'Paga 2 peixes ao rio e conserta uma tábua.', 'Conserta 1 tábua por 2 peixes'],
    piranha: ['Piranha', 'A Piranha ferveu a água toda.', 'Cada outra canoa perde 1 peixe para o rio. Quem contou pega 1.', 'Os outros perdem 1, você +1']
  };
  var ALVO = { jacare: 1, iara: 1 };
  var REGRAS = [
    ['Todo pescador mente', 'Você tem uma canoa de 3 tábuas e duas companhias secretas, que só aparecem no seu celular.', 'cena'],
    ['Na sua vez, conte uma história', 'Diga que um bicho ajudou e ganhe o efeito dele. Não precisa ter a carta. Só não vale repetir a última história.', 'boto'],
    ['Acredita ou duvida?', 'Todos respondem em segredo, juntos. Era lorota: quem contou perde uma tábua e quem duvidou pega 1 peixe. Era verdade: quem duvidou perde a tábua.', 'jacare'],
    ['Aumente, se tiver coragem', 'Aumentar a história vale 2 peixes a mais. Se for pego mentindo, são 2 tábuas.', 'piranha'],
    ['Como se ganha', 'Sendo a última canoa boiando. Ou, quando o rio secar, somando peixes, 1 por tábua e 2 por lorota que ninguém pegou.', 'tartaruga'],
    ['As companhias', '', 'lista']
  ];
  var PEIXE = '<svg class="pxe" viewBox="0 0 30 18" aria-hidden="true"><path d="M1 9C6 1 16 0 22 7l7-5-2 7 2 7-7-5C16 18 6 17 1 9z" fill="currentColor"/><circle cx="8" cy="8" r="1.600" fill="var(--p,#fff)"/></svg>';
  var V = null, vi = 0, mudo = localStorage.getItem('lorota-mudo') === '1', conta = null, some = 0;
  var Q = new URLSearchParams(location.search);

  var ac = null;
  function toca(q) {
    if (mudo) return;
    try {
      ac = ac || new (window.AudioContext || window.webkitAudioContext)();
      if (ac.state === 'suspended') ac.resume();
      var t = ac.currentTime;
      var corda = function (f, em, d, a, f2) {
        var o = ac.createOscillator(), g = ac.createGain(), p = ac.createBiquadFilter();
        o.type = 'sawtooth'; o.frequency.setValueAtTime(f, t + em);
        if (f2) o.frequency.linearRampToValueAtTime(f2, t + em + d);
        p.type = 'lowpass'; p.frequency.setValueAtTime(f * 7, t + em); p.frequency.exponentialRampToValueAtTime(f * 1.5, t + em + d);
        g.gain.setValueAtTime(a || .12, t + em); g.gain.exponentialRampToValueAtTime(.001, t + em + d);
        o.connect(p).connect(g).connect(ac.destination); o.start(t + em); o.stop(t + em + d);
      };
      if (q === 'vez') { corda(294, 0, .5); corda(440, .12, .6); }
      if (q === 'conta') { corda(220, 0, .3); corda(277, .1, .3); corda(330, .2, .5); }
      if (q === 'mentira') { corda(233, 0, .3, .14); corda(220, .28, .3, .14); corda(208, .56, .9, .16, 165); }
      if (q === 'verdade') { corda(330, 0, .25); corda(415, .12, .25); corda(494, .24, .7); }
      if (q === 'passou') corda(262, 0, .35, .08);
      if (q === 'fim') [294, 370, 440, 587].forEach(function (f, i) { corda(f, i * .14, .8); });
    } catch (e) {}
  }

  var S = criaSala('lorota', { ver: ver, aviso: aviso, sinal: function (on) { $('sinal').hidden = on; }, caiu: function (t) { V = null; vi = 0; acesa(false); fecha(); $('folheto').hidden = true; tela('inicio'); if (t) aviso(t, 4000); } });
  function G() { return V.g; }
  function pessoa(id) { return V.j.find(function (x) { return x.id === id; }) || { nome: 'Alguém', on: false }; }
  function nome(id) { return id === V.eu ? 'você' : esc(pessoa(id).nome); }
  function Nome(id) { return id === V.eu ? 'Você' : esc(pessoa(id).nome); }
  function dono() { return V.anf === V.eu; }
  function junta(l) { l = l.slice().sort(function (a, b) { return (b === V.eu) - (a === V.eu); }).map(nome); var s = l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' e ' + l[l.length - 1]; return s.charAt(0).toUpperCase() + s.slice(1); }
  function n(q, um, mais) { return q + ' ' + (q === 1 ? um : mais); }
  function verbo(l, um, varios) { return l.length > 1 ? varios : um; }
  function falta(l) { return l.length > 2 ? 'Faltam ' + l.length + ' pessoas.' : verbo(l, 'Falta ', 'Faltam ') + junta(l) + '.'; }
  function eu() { return G().j && G().j[V.eu]; }
  function dentro() { var x = eu(); return x && !x.fora; }

  function ver(v) {
    var antes = V && V.g;
    V = v;
    tela('jogo');
    acesa(v.g.f !== 'saguao');
    var g = v.g;
    if (g.f !== 'vez' || g.vez !== v.eu) { conta = null; if ($('dlg').className === 'papel') fecha(); }
    if (!g.ult || g.ult.n < vi) vi = 0;
    if (g.ult && g.ult.n > vi) {
      if (antes && antes.f !== 'saguao') mostra(g.ult);
      vi = g.ult.n;
    }
    if (antes) {
      if (g.f === 'duvida' && antes.f !== 'duvida') toca('conta');
      if (g.f === 'vez' && g.vez === v.eu && (antes.f !== 'vez' || antes.turno !== g.turno)) { setTimeout(function () { toca('vez'); }, 300); if (navigator.vibrate) navigator.vibrate(60); }
      if (g.f === 'fim' && antes.f !== 'fim') setTimeout(function () { toca('fim'); }, 1200);
    }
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
    topo();
    ({ saguao: saguao, fim: fim }[G().f] || mesa)();
  }

  function topo() {
    var g = G(), jogo = g.f !== 'saguao' && g.f !== 'fim', h;
    if (!jogo) h = '<b class="marca">Lorota</b><span class="vao"></span>';
    else h = '<div class="rio" aria-label="O rio tem ' + g.rio + ' peixes"><i style="width:' + Math.max(0, Math.min(100, g.rio / g.cheio * 100)) + '%"></i><span>' + PEIXE + '<b>' + g.rio + '</b> no rio</span></div>';
    troca($('topo'), h + '<button class="ico" data-a="menu" aria-label="Menu"><svg viewBox="0 0 20 20"><path d="M2 3h16v3H2zM2 8.500h16v3H2zM2 14h16v3H2z"/></svg></button>');
  }

  function saguao() {
    var g = G(), q = V.j.length, on = V.j.filter(function (x) { return x.on; }).length;
    var mudou = palco('saguao', '<div class="cv"><p>Código da sala</p><div class="cod">' + V.cod + '</div><div class="qr" id="qr"></div><button class="bt bt--p" data-a="manda">Mandar o convite</button></div>' +
      '<div class="gente"><h2>Na beira do rio <small>' + q + '</small></h2><ul>' + V.j.map(function (x) {
        return '<li class="' + (x.on ? '' : 'off') + '">' + esc(x.nome) + (x.id === V.eu ? ' <small>você</small>' : '') + (x.on ? '' : ' <small>sem sinal</small>') + (!x.on && dono() ? '<button class="x" data-a="tirar" data-i="' + x.id + '">Tirar</button>' : '') + '</li>';
      }).join('') + '</ul>' + (dono()
        ? '<button class="chave" data-a="relogio" aria-pressed="' + g.relogio + '"><i></i>Relógio para ninguém enrolar</button><button class="bt bt--p" data-a="comeca"' + (on < 3 ? ' disabled' : '') + '>' + (on < 3 ? (on === 1 ? 'Faltam mais duas pessoas' : 'Falta mais uma pessoa') : 'Começar') + '</button>'
        : '<p class="nota">' + esc(pessoa(V.anf).nome) + ' começa quando todos chegarem.</p>') + '</div>');
    if (mudou) S.qr($('qr'));
  }

  function tabuas(q) { var h = '<span class="tb" aria-label="' + n(q, 'tábua', 'tábuas') + '">'; for (var i = 0; i < 3; i++) h += '<i class="' + (i < q ? '' : 'furo') + '"></i>'; return h + '</span>'; }

  function mesa() {
    var g = G();
    if ($('palco').className !== 'mesa') palco('mesa', '<div id="canoas"></div><div id="meio"></div><div id="mao"></div>');
    var k = g.ordem.indexOf(V.eu), l = k < 0 ? g.ordem : g.ordem.slice(k + 1).concat(g.ordem.slice(0, k));
    troca($('canoas'), l.map(function (i) {
      var x = g.j[i], p = pessoa(i), ativo = g.f === 'vez' ? g.vez === i : g.f === 'duvida' ? g.hist.q === i : g.f === 'escolha' && g.hist.alvo === i;
      var fez = g.f === 'duvida' && g.votou.indexOf(i) >= 0;
      return '<div class="canoa' + (x.fora ? ' fora' : '') + (ativo ? ' ativo' : '') + '"><b>' + esc(p.nome) + '</b>' + (x.fora ? '<small>afundou</small>' : '<span class="px">' + PEIXE + x.px + '</span>' + tabuas(x.tb) + (!p.on ? '<small>sem sinal</small>' : fez ? '<small>decidiu</small>' : '')) + '</div>';
    }).join(''));
    $('palco').dataset.cheio = l.length > 4 || innerHeight < 720 ? 1 : 0;
    mao();
    meio();
  }

  function carta(c, cl) { return '<div class="carta ' + (cl || '') + '" style="--p:' + PAPEL[c] + '">' + bicho(c) + '<b>' + B[c][0] + '</b></div>'; }

  function mao() {
    var g = G(), x = eu(), h;
    if (!x) h = '<p class="nota">Você entra na próxima partida.</p>';
    else if (x.fora) h = '<p class="nota">Sua canoa afundou. Agora é só assistir.</p>';
    else h = '<div class="cartas">' + g.cartas.map(function (c) { return carta(c, 'mini'); }).join('') + '</div><div class="meu"><p>Sua canoa</p><span class="px">' + PEIXE + x.px + '</span>' + tabuas(x.tb) + '</div>';
    troca($('mao'), h);
  }

  function historia(h) { return B[h.carta][1] + (h.alvo ? (h.alvo === V.eu ? ' sua canoa.' : ' canoa de ' + esc(pessoa(h.alvo).nome) + '.') : ''); }
  function relogio() { return G().prazo ? '<div class="rel"><i id="rel"></i></div>' : ''; }

  function folha(h) {
    return '<div class="folha" style="--p:' + PAPEL[h.carta] + '">' + bicho(h.carta) + '<div><p class="jura">' + Nome(h.q) + (h.q === V.eu ? ' jurou:' : ' jura:') + '</p><h2>' + historia(h) + '</h2><p>' + B[h.carta][2] + '</p>' + (h.mais ? '<p class="mais">E aumentou a história: 2 peixes a mais.</p>' : '') + '</div></div>';
  }

  function meio() {
    var g = G(), h = '', preso = [];
    if (g.f === 'vez') {
      preso = [g.vez];
      if (g.vez === V.eu && dentro()) {
        var x = eu();
        h = '<h2 class="tit">Sua vez. Que história vai ser?</h2><div class="conta">' + ORDEM.map(function (c) {
          var tem = g.cartas.indexOf(c) >= 0, nao = g.ja === c ? 'Acabou de contar' : c === 'tartaruga' && x.tb >= 3 ? 'Canoa inteira' : c === 'tartaruga' && x.px < 2 ? 'Faltam peixes' : '';
          return '<button data-a="abreconta" data-c="' + c + '" style="--p:' + PAPEL[c] + '"' + (nao ? ' disabled' : '') + '>' + bicho(c) + '<b>' + B[c][0] + '</b><small>' + (nao || B[c][3]) + '</small>' + (tem ? '<em>você tem</em>' : '') + '</button>';
        }).join('') + '</div><div class="quieto"><button class="bt" data-a="pesca">Pescar quieto: +1</button><button class="bt" data-a="abretroca">Trocar uma carta</button></div>';
      } else h = '<div class="calma"><div class="cenap">' + capaLorota + '</div><h2>Vez de ' + esc(pessoa(g.vez).nome) + '</h2><p>Lá vem história. Fique de olho na cara.</p></div>';
    } else if (g.f === 'duvida') {
      var vivos = g.ordem.filter(function (i) { return !g.j[i].fora && i !== g.hist.q; }), resta = vivos.filter(function (i) { return g.votou.indexOf(i) < 0; });
      preso = resta;
      h = folha(g.hist);
      if (g.hist.q === V.eu) h += '<p class="nota forte">Segura a cara séria. ' + falta(resta) + '</p>';
      else if (!dentro()) h += '<p class="nota">Os outros estão decidindo.</p>';
      else if (g.meu) h += '<p class="nota forte">' + (g.meu === 'd' ? 'Você duvidou.' : 'Você acreditou.') + (resta.length ? ' ' + falta(resta) : '') + '</p>';
      else h += '<div class="voto"><button class="bt" data-a="creio">Acredito</button><button class="bt bt--p" data-a="duvido">Duvido!</button></div><p class="nota">Se for verdade, quem duvidou perde uma tábua.</p>';
    } else if (g.f === 'escolha') {
      preso = [g.hist.alvo];
      h = folha(g.hist);
      if (g.hist.alvo === V.eu) h += '<div class="voto"><button class="bt" data-a="paga">Entregar 2 peixes</button><button class="bt bt--p" data-a="fura">Perder uma tábua</button></div>';
      else h += '<p class="nota forte">' + esc(pessoa(g.hist.alvo).nome) + ' decide: 2 peixes ou uma tábua.</p>';
    }
    if (dono() && preso.length && preso.every(function (i) { return !pessoa(i).on; })) h += '<button class="bt" data-a="anda">Seguir sem esperar ' + junta(preso) + '</button>';
    troca($('meio'), relogio() + h);
    corre();
  }

  function efeito(r) {
    var l = [];
    if (r.carta === 'boto' && r.px !== undefined) l.push(Nome(r.q) + (r.q === V.eu ? ' pegou ' : ' pegou ') + n(r.px, 'peixe', 'peixes') + (r.viz && r.viz.length ? '. ' + junta(r.viz) + ' ' + verbo(r.viz, 'pegou', 'pegaram') + ' 1' + (r.viz.length > 1 ? ' cada' : '') : '') + '.');
    if (r.carta === 'garca' && r.de) l.push(r.px ? Nome(r.q) + ' tirou ' + n(r.px, 'peixe', 'peixes') + ' de ' + nome(r.de) + (r.para ? ' e 1 foi para ' + nome(r.para) : '') + '.' : 'Não havia peixe para tirar.');
    if (r.carta === 'piranha' && r.viz) l.push((r.viz.length ? junta(r.viz) + ' ' + verbo(r.viz, 'perdeu', 'perderam') + ' 1 peixe. ' : '') + Nome(r.q) + ' pegou ' + r.px + '.');
    if (r.carta === 'tartaruga' && !r.mentiu) l.push(Nome(r.q) + ' consertou uma tábua.');
    if (r.carta === 'iara' && !r.mentiu && r.alvo) l.push(Nome(r.q) + ' e ' + nome(r.alvo) + ' trocaram uma carta às cegas.');
    if (r.carta === 'jacare' && r.paga) l.push(Nome(r.alvo) + ' entregou 2 peixes.');
    if (r.mais) l.push('Mais ' + n(r.mais, 'peixe', 'peixes') + ' por ter aumentado.');
    return l;
  }

  function mostra(r) {
    if (r.carta === 'vara') return aviso(Nome(r.q) + ' pescou quieto: +1.');
    if (r.carta === 'troca') return aviso(Nome(r.q) + ' trocou uma carta.');
    if (r.carta === 'foi') return aviso(esc(pessoa(r.q).nome) + ' saiu do rio.');
    var l = [], t = r.mentiu === true ? 'Era lorota!' : r.mentiu === false ? 'Era verdade!' : r.paga !== undefined ? (r.paga ? 'Pagou o Jacaré' : 'O Jacaré mordeu') : 'Ninguém duvidou';
    r.furos.forEach(function (f) { l.push(Nome(f[0]) + ' perdeu ' + n(f[1], 'tábua', 'tábuas') + '.'); });
    if (r.mentiu) l.push(junta(r.duvidou) + ' ' + verbo(r.duvidou, 'pegou', 'pegaram') + ' 1 peixe' + (r.duvidou.length > 1 ? ' cada' : '') + '.');
    else l = l.concat(efeito(r));
    r.afundou.forEach(function (i) { l.push(i === V.eu ? 'Sua canoa afundou.' : 'A canoa de ' + nome(i) + ' afundou.'); });
    var f = $('folheto');
    f.style.setProperty('--p', PAPEL[r.carta]);
    f.className = r.mentiu ? 'mentira' : '';
    f.innerHTML = '<div>' + bicho(r.carta) + '<h2>' + t + '</h2>' + l.map(function (x) { return '<p>' + x + '</p>'; }).join('') + '</div>';
    f.hidden = false;
    toca(r.mentiu === true ? 'mentira' : r.mentiu === false ? 'verdade' : 'passou');
    clearTimeout(some);
    some = setTimeout(function () { f.hidden = true; }, r.mentiu === null ? 3200 : 4600);
  }

  function pontos(x) { return x.px + x.tb + 2 * (x.lorotas - x.pegas); }
  function fim() {
    var g = G(), l = g.ordem.slice().sort(function (a, b) { return (g.venceu.indexOf(b) >= 0) - (g.venceu.indexOf(a) >= 0) || (g.j[a].fora - g.j[b].fora) || pontos(g.j[b]) - pontos(g.j[a]); });
    var w = g.venceu, mm = l.slice().sort(function (a, b) { return (g.j[b].lorotas - g.j[b].pegas) - (g.j[a].lorotas - g.j[a].pegas); })[0], q = g.j[mm].lorotas - g.j[mm].pegas;
    palco('fim', '<div class="cv">' + capaLorota + '<h1>' + (w.length > 1 ? 'Empate' : w[0] === V.eu ? 'Você venceu' : w[0] ? 'Venceu ' + esc(pessoa(w[0]).nome) : 'Ninguém boiou') + '</h1><p>' + (g.motivo === 'sobrou' ? 'Última canoa boiando.' : 'O rio secou, hora de contar.') + (q > 0 ? ' Quem mais enganou: ' + nome(mm) + ', com ' + n(q, 'lorota que colou', 'lorotas que colaram') + '.' : '') + '</p></div>' +
      '<div class="tab"><table><thead><tr><th></th><th>Peixes</th><th>Tábuas</th><th>Lorotas</th><th>Total</th></tr></thead><tbody>' + l.map(function (i) {
        var x = g.j[i];
        return '<tr class="' + (w.indexOf(i) >= 0 ? 'top' : '') + (x.fora ? ' fora' : '') + '"><th>' + esc(pessoa(i).nome) + '</th>' + (x.fora ? '<td colspan="2">afundou</td>' : '<td>' + x.px + '</td><td>' + x.tb + '</td>') + '<td>' + (x.lorotas - x.pegas) + ' de ' + x.lorotas + '</td><td><b>' + (x.fora ? '0' : pontos(x)) + '</b></td></tr>';
      }).join('') + '</tbody></table><p class="nota">Lorotas: quantas colaram, de quantas foram contadas. Cada uma que colou vale 2.</p></div><div class="ac">' + (dono() ? '<button class="bt bt--p" data-a="comeca">Jogar de novo</button><button class="bt" data-a="saguao">Mudar o grupo</button>' : '<p class="nota">' + esc(pessoa(V.anf).nome) + ' pode começar outra.</p>') + '</div>');
  }

  function abre(h, cl) { $('dlg').className = cl || ''; $('dlg').style.removeProperty('--p'); $('dlg-c').innerHTML = h; if (!$('dlg').open) $('dlg').showModal(); }
  function fecha() { if ($('dlg').open) $('dlg').close(); }
  function aviso(t, ms) { var a = $('aviso'); a.textContent = t.replace(/&#(\d+);/g, function (_, c) { return String.fromCharCode(c); }); a.className = 'on'; clearTimeout(a.t); a.t = setTimeout(function () { a.className = ''; }, ms || 2600); }

  function pintaConta() {
    var g = G(), c = conta.c, tem = g.cartas.indexOf(c) >= 0, outros = g.ordem.filter(function (i) { return i !== V.eu && !g.j[i].fora; });
    abre('<div class="contar">' + bicho(c) + '<h2>' + B[c][0] + '</h2><p>' + B[c][2] + '</p>' +
      (ALVO[c] ? '<h3>Com quem?</h3><div class="pil">' + outros.map(function (i) { return '<button data-a="alvo" data-i="' + i + '" aria-pressed="' + (conta.alvo === i) + '">' + esc(pessoa(i).nome) + ' <small>' + g.j[i].px + PEIXE + '</small></button>'; }).join('') + '</div>' : '') +
      (c === 'iara' ? '<h3>Qual carta você dá?</h3><div class="pil">' + g.cartas.map(function (x, k) { return '<button data-a="minha" data-i="' + k + '" aria-pressed="' + (conta.k === k) + '">' + B[x][0] + '</button>'; }).join('') + '</div>' : '') +
      '<button class="chave" data-a="mais" aria-pressed="' + conta.mais + '"><i></i><span>Aumentar a história<small>2 peixes a mais. Se pegarem a mentira, 2 tábuas.</small></span></button>' +
      '<button class="bt bt--p" data-a="conta"' + (ALVO[c] && !conta.alvo ? ' disabled' : '') + '>Contar essa</button><p class="nota">' + (tem ? 'Você tem essa carta. É verdade.' : 'Você não tem essa carta. É lorota.') + '</p><button class="bt bt--l" data-a="desiste">Escolher outra</button></div>', 'papel');
    $('dlg').style.setProperty('--p', PAPEL[c]);
  }

  function porta(cod) {
    var nom = ''; try { nom = localStorage.getItem('vetor-nome') || ''; } catch (e) {}
    abre('<form data-f="' + (cod === null ? 'criar' : 'entrar') + '" class="porta"><h2>' + (cod === null ? 'Criar uma sala' : cod ? 'Entrar na sala ' + esc(cod) : 'Entrar na sala') + '</h2>' +
      (cod === '' ? '<label><span>Código</span><input id="i-cod" maxlength="4" class="ccod" autocomplete="off" autocapitalize="characters" autocorrect="off" spellcheck="false" placeholder="ABCD"></label>' : '<input type="hidden" id="i-cod" value="' + esc(cod || '') + '">') +
      '<label><span>Seu nome</span><input id="i-nome" maxlength="14" value="' + esc(nom) + '" autocomplete="off" autocapitalize="words" enterkeyhint="go"></label><p class="erro" id="erro" role="status"></p><button class="bt bt--p">' + (cod === null ? 'Criar' : 'Entrar') + '</button><button type="button" class="bt bt--l" data-a="fecha">Voltar</button></form>');
    $(cod === '' ? 'i-cod' : 'i-nome').focus();
  }

  function regras(i) {
    var r = REGRAS[i], ult = i === REGRAS.length - 1;
    abre('<div class="regras">' + (r[2] === 'lista' ? '<h2>' + r[0] + '</h2><ul class="bichos">' + ORDEM.map(function (c) { return '<li style="--p:' + PAPEL[c] + '">' + bicho(c) + '<span><b>' + B[c][0] + '</b>' + B[c][2] + '</span></li>'; }).join('') + '</ul>'
      : '<div class="fig" style="--p:' + (PAPEL[r[2]] || '#f6cf3e') + '">' + (r[2] === 'cena' ? capaLorota : bicho(r[2])) + '</div><h2>' + r[0] + '</h2><p>' + r[1] + '</p>') +
      '<div class="pe"><button class="bt" data-a="regra" data-i="' + (i - 1) + '"' + (i ? '' : ' disabled') + '>Antes</button><span>' + (i + 1) + ' de ' + REGRAS.length + '</span>' + (ult ? '<button class="bt bt--p" data-a="fecha">Entendi</button>' : '<button class="bt bt--p" data-a="regra" data-i="' + (i + 1) + '">Próxima</button>') + '</div></div>', 'larga');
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
    manda: function () { S.manda('Vem jogar Lorota comigo.'); },
    som: function () { mudo = !mudo; localStorage.setItem('lorota-mudo', mudo ? '1' : '0'); menu(); },
    sair: function () { abre('<div class="menu"><h2>Sair da sala?</h2><p>Sua canoa sai do rio.</p><button class="bt bt--v" data-a="saiu">Sair</button><button class="bt" data-a="fecha">Ficar</button></div>'); },
    saiu: function () { S.sai(); },
    tirar: function (b) { S.age({ a: 'tirar', id: b.dataset.i }); fecha(); },
    comeca: function () { toca('conta'); S.age({ a: 'comeca' }); },
    saguao: function () { S.age({ a: 'saguao' }); fecha(); },
    relogio: function () { S.age({ a: 'relogio' }); },
    abreconta: function (b) { conta = { c: b.dataset.c, alvo: '', k: 0, mais: false }; pintaConta(); },
    alvo: function (b) { if (!conta) return; conta.alvo = b.dataset.i; pintaConta(); },
    minha: function (b) { if (!conta) return; conta.k = +b.dataset.i; pintaConta(); },
    mais: function () { if (!conta) return; conta.mais = !conta.mais; pintaConta(); },
    desiste: function () { conta = null; fecha(); },
    conta: function () { if (conta && S.age({ a: 'conta', c: conta.c, alvo: conta.alvo, k: conta.k, mais: conta.mais })) { conta = null; fecha(); } },
    pesca: function () { S.age({ a: 'pesca' }); },
    abretroca: function () { abre('<div class="contar"><h2>Trocar qual?</h2><p>Vai uma, vem outra sorteada. Ninguém vê.</p><div class="duas">' + G().cartas.map(function (c, k) { return '<button data-a="troca" data-i="' + k + '">' + carta(c) + '</button>'; }).join('') + '</div><button class="bt bt--l" data-a="fecha">Voltar</button></div>', 'papel'); },
    troca: function (b) { S.age({ a: 'troca', k: +b.dataset.i }); fecha(); },
    creio: function () { S.age({ a: 'creio' }); },
    duvido: function () { S.age({ a: 'duvido' }); },
    paga: function () { S.age({ a: 'paga' }); },
    fura: function () { S.age({ a: 'fura' }); },
    anda: function () { S.age({ a: 'anda' }); }
  };
  document.addEventListener('click', function (e) {
    if (e.target.closest('#folheto')) { $('folheto').hidden = true; return; }
    var b = e.target.closest('[data-a]');
    if (b && !b.disabled) toque[b.dataset.a](b);
    else if (e.target === $('dlg')) { conta = null; fecha(); }
  });
  document.addEventListener('submit', function (e) {
    var f = e.target.dataset.f;
    if (!f) return;
    e.preventDefault();
    var m = $('i-nome').value.trim(), c = $('i-cod').value.toUpperCase().replace(/[^A-Z]/g, '');
    if (f === 'entrar' && c.length !== 4) { $('erro').textContent = 'O código tem 4 letras.'; return; }
    if (!m) { $('erro').textContent = 'Escreva o seu nome.'; $('i-nome').focus(); return; }
    try { localStorage.setItem('vetor-nome', m); } catch (x) {}
    var bt = e.target.querySelector('button'); bt.disabled = true;
    if (f === 'entrar') { S.entra(c, m); fecha(); aviso('Entrando...'); } else S.cria(m).then(fecha, function () { bt.disabled = false; $('erro').textContent = 'Não abriu. Confira a internet e tente de novo.'; });
  });
  function corre() {
    var i = $('rel');
    if (!i || !V || !V.g.prazo) return;
    var tot = { vez: 90e3, duvida: 30e3, escolha: 25e3 }[V.g.f], f = S.falta(V.g.prazo);
    i.style.width = Math.min(100, f / tot * 100) + '%';
    i.className = f < 8000 ? 'pouco' : '';
  }
  setInterval(corre, 250);

  $('arte').innerHTML = capaLorota;
  var volta = S.volta(), cod = (Q.get('sala') || '').toUpperCase();
  if (/^[A-Z]{4}$/.test(cod) && (!volta || volta.cod !== cod)) porta(cod);
  if (Q.get('sala')) try { history.replaceState(null, '', location.pathname); } catch (e) {}
})();
