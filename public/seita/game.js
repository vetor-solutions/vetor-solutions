(function () {
  'use strict';
  var CHAVE = 'vetor-seita', MIN = 4, MAX = 10;
  var PAGAR = 'https://vetor-pagamentos.vetorsolutions.workers.dev', PRECO = 'R$ 4,90', COMPRA = /^SJ-[A-Z2-9]{8}$/, LIVRES = ['vidente', 'avo'];
  var $ = function (id) { return document.getElementById(id); };
  var S = { grupo: [], auto: true, papeis: [], aprova: true, conta: true, pontos: {}, R: null };
  try {
    var g = JSON.parse(localStorage.getItem(CHAVE));
    if (g) { Object.assign(S, g); if (!('completo' in g)) S.completo = true; }
    else S.grupo = ((JSON.parse(localStorage.getItem('vetor-espiao')) || {}).grupo || []).slice(0, MAX);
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

  var V = '?v=1.1';
  function rosto(id) { return '<img class="r" src="./vitrais/' + id + '.svg' + V + '" alt="" width="340" height="440" draggable="false">'; }
  Object.keys(PAPEIS).concat('fechada').forEach(function (id) { new Image().src = './vitrais/' + id + '.svg' + V; });
  var CADEADO = '<svg viewBox="0 0 26 28"><path d="M5 12V9a8 8 0 0 1 16 0v3h3v16H2V12zm4 0h8V9a4 4 0 0 0-8 0z"/></svg>';
  var SIM = '<svg viewBox="0 0 16 16"><path d="M1 8l3-3 3 3 6-6 3 3-9 9z"/></svg>', NAO = '<svg viewBox="0 0 14 14"><path d="M0 2 2 0l5 5 5-5 2 2-5 5 5 5-2 2-5-5-5 5-2-2 5-5z"/></svg>';

  var telas = ['inicio', 'montar', 'ver', 'missao', 'aprovar', 'votar', 'resultado', 'acusar', 'fim', 'rever', 'mesa'];
  function mostra(id) {
    $('b-cod').hidden = S.completo && !S.compra;
    $('b-cod').textContent = S.compra ? 'Minha compra' : 'Resgatar código';
    telas.forEach(function (t) { $(t).hidden = t !== id; });
    var cor = getComputedStyle($(id)).backgroundColor;
    if (cor === 'rgba(0, 0, 0, 0)') cor = '#17142a';
    document.body.style.background = cor;
    document.querySelector('meta[name=theme-color]').content = cor;
    scrollTo(0, 0);
  }
  function cabe(el, min) {
    if (!el) return;
    var t = parseFloat(getComputedStyle(el).fontSize);
    while (t > min && el.scrollWidth > el.clientWidth + 1) { t -= 2; el.style.fontSize = t + 'px'; }
  }

  function vagas() { var n = S.grupo.length, s = TIMES[n] || 0; return { seita: s, aldeia: n - s }; }
  function escolhidos() {
    var l = S.auto ? SUGESTAO[Math.min(MAX, Math.max(MIN, S.grupo.length))] : S.papeis;
    return S.completo ? l : l.filter(function (p) { return LIVRES.indexOf(p) >= 0; });
  }
  function usa(time) {
    return escolhidos().reduce(function (s, p) { return s + (PAPEIS[p].time === time ? PAPEIS[p].vagas || 1 : 0); }, 0);
  }
  function pintaGrupo() {
    $('n-grupo').textContent = S.grupo.length || '';
    $('m-cartao').innerHTML = MESA.cartao();
    $('lista').innerHTML = S.grupo.map(function (n, i) {
      var p = S.pontos[n];
      return '<li><span>' + esc(n) + (p ? '<i>' + plural(p, 'ponto', 'pontos') + '</i>' : '') + MESA.selo(n) + '</span><button class="ico" data-a="tira" data-i="' + i + '" aria-label="Tirar ' + esc(n) + '">' + NAO + '</button></li>';
    }).join('');
    pintaPapeis();
  }
  function pintaPapeis() {
    var v = vagas(), e = escolhidos(), h = '<h2>Personagens</h2>' + (S.completo ? '' : '<div class="oferta"><strong>Versão grátis</strong><p>Com Vidente e Avó ranzinza. Libere os outros seis personagens.</p><button class="btn btn--red" data-a="oferta">Liberar tudo por ' + PRECO + '</button></div>') + '<button class="mini" style="width:100%" data-a="sugerir" ' + (S.auto ? 'disabled' : '') + '>' + (S.auto ? 'Sugestão para o tamanho do grupo' : 'Voltar à sugestão') + '</button>';
    [['aldeia', 'Aldeia', 'aldeões'], ['seita', 'Seita', 'capangas']].forEach(function (t) {
      var livre = v[t[0]] - usa(t[0]);
      h += '<div class="vagas">' + t[1] + '<span>' + (S.grupo.length < MIN ? '' : livre < 0 ? 'Passou ' + -livre : livre === 0 ? 'Completa' : 'Mais ' + plural(livre, t[0] === 'aldeia' ? 'aldeão' : 'capanga', t[2])) + '</span></div><div class="papeis">';
      Object.keys(PAPEIS).forEach(function (p) {
        var x = PAPEIS[p];
        var tr = !S.completo && LIVRES.indexOf(p) < 0;
        if (x.time === t[0] && !x.base) h += '<button class="pp" data-a="papel" data-i="' + p + '" ' + (tr ? 'data-trava aria-label="' + x.nome + ', na versão completa"' : 'aria-pressed="' + (e.indexOf(p) >= 0) + '"') + '>' + rosto(p) + '<span><strong>' + x.nome + '</strong><small>' + x.faz + '</small></span><i>' + (tr ? CADEADO : '') + '</i></button>';
      });
      h += '</div>';
    });
    $('p-papeis').innerHTML = h;
    pintaAviso();
  }
  function sim(ch, t, d) {
    return '<button class="sim" role="switch" data-a="liga" data-k="' + ch + '" aria-checked="' + S[ch] + '"><span>' + t + '<small>' + d + '</small></span><i></i></button>';
  }
  function pintaAjustes() {
    $('ajustes').innerHTML = sim('aprova', 'Votar a equipe', 'O grupo aprova ou recusa quem o líder escolheu. Cinco recusas seguidas dão a vitória à seita.') +
      sim('conta', 'Mostrar quantas sabotagens', 'Desligado, aparece só se a missão deu certo ou errado.');
  }
  function pintaAviso() {
    var n = S.grupo.length, v = vagas(), t, ok = false, a = usa('aldeia') - v.aldeia, s = usa('seita') - v.seita;
    if (n < MIN) t = n ? 'Falta' + (MIN - n > 1 ? 'm ' : ' ') + plural(MIN - n, 'pessoa', 'pessoas') + ' para começar.' : 'Adicione de 4 a 10 pessoas.';
    else if (a > 0) t = 'Personagens demais na aldeia. Tire ' + a + '.';
    else if (s > 0) t = 'Personagens demais na seita. Tire ' + s + '.';
    else { ok = true; t = v.aldeia + ' da aldeia contra ' + v.seita + ' da seita.'; }
    $('aviso').textContent = t;
    document.querySelector('[data-a=distribuir]').disabled = !ok;
    return ok;
  }
  function aba(n) {
    document.querySelector('.paineis').dataset.aba = n;
    document.querySelectorAll('.abas button').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.aba === n); });
    scrollTo(0, 0);
  }
  function montar() { pintaGrupo(); pintaAjustes(); mostra('montar'); }
  function adiciona(txt) {
    txt.split(/[,;\n]/).forEach(function (n) {
      n = n.replace(/[<>"]/g, '').trim().replace(/\s+/g, ' ').slice(0, 18);
      if (!n || S.grupo.length >= MAX) return;
      var base = n, k = 2;
      while (S.grupo.some(function (x) { return x.toLowerCase() === n.toLowerCase(); })) n = base + ' ' + k++;
      S.grupo.push(n);
    });
    salvar(); pintaGrupo();
  }

  function distribuir() {
    if (!pintaAviso()) return montar();
    var v = vagas(), m = { aldeia: [], seita: [] };
    escolhidos().forEach(function (p) { for (var i = 0; i < (PAPEIS[p].vagas || 1); i++) m[PAPEIS[p].time].push(p); });
    while (m.aldeia.length < v.aldeia) m.aldeia.push('aldeao');
    while (m.seita.length < v.seita) m.seita.push('capanga');
    var sorte = embaralha(m.aldeia.concat(m.seita)), quem = {};
    S.grupo.forEach(function (n, i) { quem[n] = sorte[i]; });
    var R = S.R = {
      fase: 'ver', i: 0, visto: false, grupo: S.grupo.slice(), quem: quem, fofoca: [], ordem: embaralha(S.grupo),
      equipes: EQUIPES[S.grupo.length], placar: [], lider: sorteio(S.grupo.length), recusas: 0, equipe: [], votos: [], vi: 0,
      bengala: false, aprova: S.aprova, conta: S.conta, passo: Date.now(), prontos: [], votaram: []
    };
    R.fofoca = embaralha([um(da('seita')), um(da('aldeia').filter(function (n) { return quem[n] !== 'fofoqueira'; }))]);
    salvar(); fase();
  }
  function da(time) { return S.R.grupo.filter(function (n) { return PAPEIS[S.R.quem[n]].time === time; }); }
  function com(l) { return S.R.ordem.filter(function (n) { return l.indexOf(S.R.quem[n]) >= 0; }); }
  function sabe(n) {
    if (S.R.sabe) return S.R.sabe[n] || '';
    var R = S.R, p = R.quem[n], l;
    if (p === 'vidente') { l = R.ordem.filter(function (x) { return PAPEIS[R.quem[x]].time === 'seita' && R.quem[x] !== 'sombra'; }); return l.length ? 'Da seita: ' + lista(l) + (com(['sombra']).length ? '. Falta alguém.' : '') : 'A seita está escondida de você.'; }
    if (p === 'guardiao') { l = com(['vidente', 'farsante']); return l.length > 1 ? 'O vidente é um destes: ' + l.join(' ou ') : 'O vidente é ' + l[0]; }
    if (p === 'gemeas') return 'Sua irmã: ' + com(['gemeas']).filter(function (x) { return x !== n; })[0];
    if (p === 'fofoqueira') return 'Um dos dois é da seita: ' + R.fofoca.join(' ou ');
    if (p === 'solitario') return 'Você não conhece os parceiros.';
    if (PAPEIS[p].time === 'seita') { l = R.ordem.filter(function (x) { return x !== n && PAPEIS[R.quem[x]].time === 'seita' && R.quem[x] !== 'solitario'; }); return (l.length ? 'Com você: ' + lista(l) : 'Você está por conta própria') + (com(['solitario']).length ? '. Há mais um, desconhecido.' : ''); }
    return 'Você não sabe de nada.';
  }

  function fase() { ({ ver: ver, missao: missao, aprovar: aprovar, votar: votar, resultado: resultado, acusar: acusar, fim: fim })[S.R.fase](); }
  function vai(f) { S.R.fase = f; S.R.passo++; salvar(); fase(); }
  function topo(t, r) { return '<div class="passo"><b>' + t + '</b><span>' + (r ? '<button class="sair" data-a="rever">Rever papel</button>' : '') + '<button class="sair" data-a="sair">Sair</button></span></div>'; }

  var dono = null, aoVer = null;
  function tampa() {
    var c = $('carta'); if (!c) return;
    c.innerHTML = rosto('fechada') + '<strong>Segure aqui para ver</strong><span>Solte para esconder</span>';
  }
  function abre() {
    var p = S.R.quem[dono], x = PAPEIS[p];
    $('carta').innerHTML = rosto(p) + '<div class="tit">' + (p === 'gemeas' ? 'Gêmea' : x.nome) + '</div><strong>' + (x.time === 'seita' ? 'Você é da seita' : 'Você é da aldeia') + '</strong><span>' + (p === 'gemeas' ? 'Vocês são duas e uma confia na outra.' : x.faz) + '</span><div class="sabe">' + esc(sabe(dono)) + '</div>';
    cabe($('carta').querySelector('.tit'), 18);
    if (aoVer) aoVer();
  }
  function ligaCarta(n, f) {
    dono = n; aoVer = f; tampa();
    var c = $('carta');
    c.addEventListener('pointerdown', function (e) { e.preventDefault(); abre(); });
    ['pointerup', 'pointercancel', 'blur', 'keyup'].forEach(function (ev) { c.addEventListener(ev, tampa); });
    c.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    c.addEventListener('keydown', function (e) { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); abre(); } });
  }
  function limpa() { dono = null; ['ver', 'rever'].forEach(function (t) { $(t).innerHTML = ''; }); }
  var feitos = [];
  function falta(l, j) { return MESA.meus(l).filter(function (n) { return j.indexOf(n) < 0 && feitos.indexOf(S.R.passo + n) < 0; }); }
  function aguarda(id, t, l, j) { limpa(); $(id).innerHTML = '<div class="meio">' + topo('Missão ' + (S.R.placar.length + 1) + ' de 5') + MESA.espera(t, l.filter(function (n) { return j.indexOf(n) < 0; })) + '</div>'; mostra(id); }
  function pronto(n) {
    var R = S.R;
    if (R.fase !== 'ver' || R.prontos.indexOf(n) >= 0) return;
    R.prontos.push(n);
    if (R.prontos.length >= R.grupo.length) return vai('missao');
    salvar(); ver();
  }
  function verMesa() {
    var R = S.R, l = falta(R.grupo, R.prontos), n = l[0], eu = MESA.meus(R.grupo).length === 1;
    if (!n) return aguarda('ver', 'Cada um vendo a sua carta', R.grupo, R.prontos);
    if (dono === n && !$('ver').hidden && $('carta')) return;
    limpa();
    $('ver').innerHTML = '<div class="meio">' + topo(eu ? 'Sua carta' : 'Cartas deste celular') + '<div class="quem"><p>' + (eu ? 'Só você pode ver' : 'Passe o celular para') + '</p><div class="tit" id="qn">' + esc(n) + '</div></div><button class="carta" id="carta"></button><button class="btn" data-a="passar" disabled>' + (l.length > 1 ? 'Já vi, passar adiante' : 'Já vi') + '</button></div>';
    ligaCarta(n, function () { document.querySelector('[data-a=passar]').disabled = false; });
    mostra('ver'); cabe($('qn'), 20);
  }
  function ver() {
    if (MESA.on()) return verMesa();
    var R = S.R; while (R.i + 1 < R.grupo.length && R.prontos.indexOf(R.grupo[R.i]) >= 0) R.i++;
    var n = R.grupo[R.i], fim = R.i + 1 === R.grupo.length;
    limpa();
    $('ver').innerHTML = '<div class="meio">' + topo((R.i + 1) + ' de ' + R.grupo.length) + '<div class="quem"><p>Passe o celular para</p><div class="tit" id="qn">' + esc(n) + '</div></div><button class="carta" id="carta"></button><button class="btn" data-a="passar" ' + (R.visto ? '' : 'disabled') + '>' + (fim ? 'Já vi, começar' : 'Já vi, passar adiante') + '</button></div>';
    ligaCarta(n, function () { R.visto = true; salvar(); document.querySelector('[data-a=passar]').disabled = false; });
    mostra('ver'); cabe($('qn'), 20);
  }
  function rever(n) {
    var quais = MESA.on() ? MESA.meus(S.R.grupo) : S.R.grupo;
    if (!n && MESA.on() && quais.length === 1) n = quais[0];
    limpa();
    $('rever').innerHTML = '<div class="meio">' + (n ? '<div class="quem"><p>Só pode olhar</p><div class="tit" id="qn">' + esc(n) + '</div></div><button class="carta" id="carta"></button>'
      : '<h1>Quem esqueceu?</h1><p class="info">Pegue o celular e toque no seu nome.</p><div class="nomes">' + quais.map(function (x) { return '<button class="op" data-a="revernome" data-i="' + S.R.grupo.indexOf(x) + '">' + esc(x) + '</button>'; }).join('') + '</div>') +
      '<div class="acusar-b"><button class="btn btn--ghost" data-a="voltar">Voltar ao jogo</button></div></div>';
    if (n) ligaCarta(n, null);
    mostra('rever'); cabe($('qn'), 20);
  }

  function precisa(i) { return i === 3 && S.R.grupo.length >= 7 ? 2 : 1; }
  function trilha() {
    var R = S.R;
    return '<ol class="trilha" style="list-style:none;padding:0">' + R.equipes.map(function (q, i) {
      var p = R.placar[i];
      return '<li class="' + (p === true ? 'ok' : p === false ? 'no' : i === R.placar.length ? 'a' : '') + '"><b>' + q + '</b>' + (p === true ? 'Cumprida' : p === false ? 'Sabotada' : plural(q, 'pessoa', 'pessoas').replace(/^\d+ /, '')) + '</li>';
    }).join('') + '</ol>';
  }
  function missao() {
    var R = S.R, i = R.placar.length, q = R.equipes[i], eu = MESA.pode([R.grupo[R.lider]]);
    limpa();
    $('missao').innerHTML = '<div class="meio">' + topo('Missão ' + (i + 1) + ' de 5', true) + trilha() +
      '<h1>' + MISSOES[i] + '</h1><p class="info"><b style="color:#fff">' + esc(R.grupo[R.lider]) + '</b> lidera e escolhe ' + q + ' pessoas. Discutam antes.' + (precisa(i) === 2 ? ' Esta missão só falha com 2 sabotagens.' : '') + '</p>' +
      (R.recusas ? '<p class="alerta">' + (R.recusas === 4 ? 'Quatro recusas seguidas. Mais uma e a seita vence.' : plural(R.recusas, 'recusa seguida', 'recusas seguidas') + '. Com cinco, a seita vence.') + '</p>' : '') +
      '<div class="nomes">' + R.grupo.map(function (n, k) { return '<button class="op" data-a="escala" data-i="' + k + '" aria-pressed="' + (R.equipe.indexOf(n) >= 0) + '" ' + (eu ? '' : 'data-olha') + '>' + esc(n) + '</button>'; }).join('') + '</div>' +
      '<div class="acusar-b"><button class="btn btn--red" data-a="propor" ' + (eu && R.equipe.length === q ? '' : 'disabled') + '>' + (!eu ? esc(R.grupo[R.lider]) + ' está escolhendo' : R.equipe.length === q ? (R.aprova ? 'Levar ao grupo' : 'Partir em missão') : 'Escolhidos: ' + R.equipe.length + ' de ' + q) + '</button></div></div>';
    mostra('missao');
  }
  function aprovar() {
    var R = S.R, l = R.grupo[R.lider], eu = MESA.pode([l]);
    $('aprovar').innerHTML = '<div class="meio">' + topo('Missão ' + (R.placar.length + 1) + ' de 5', true) + '<div class="centro"><h1>Essa equipe vai?</h1><p class="info">No três, todos mostram o polegar para cima ou para baixo ao mesmo tempo. Empate é recusa.</p><ul class="elenco">' + R.equipe.map(function (n) { return '<li>' + esc(n) + '</li>'; }).join('') + '</ul></div>' +
      (eu ? '<div class="acoes"><button class="btn btn--red" data-a="aprova">Aprovada</button><button class="btn btn--ghost" data-a="recusa">Recusada</button><button class="sair" style="padding:12px" data-a="reescala">Trocar a equipe</button></div>' : '<p class="m-e">O resultado é marcado no celular de ' + esc(l) + '.</p>') + '</div>';
    mostra('aprovar');
  }
  function partir() { var R = S.R; R.recusas = 0; R.votos = []; R.votaram = []; R.vi = 0; vai('votar'); }

  var opcao = null, vez = null, urna = '';
  function votar(forca) {
    var R = S.R, n, on = MESA.on();
    if (on) {
      n = falta(R.equipe, R.votaram)[0];
      if (!n) { vez = null; return aguarda('votar', 'Votando em segredo', R.equipe, R.votaram); }
      if (forca !== true && vez === n && urna === R.passo + n && !$('votar').hidden) return;
    } else { while (R.vi + 1 < R.equipe.length && R.votaram.indexOf(R.equipe[R.vi]) >= 0) R.vi++; n = R.equipe[R.vi]; }
    vez = n; urna = R.passo + n; opcao = null;
    if (on && forca !== true && MESA.meus(R.grupo).length === 1) { cedula(); return mostra('votar'); }
    $('votar').innerHTML = '<div class="meio">' + topo(on ? 'Voto secreto' : 'Voto ' + (R.vi + 1) + ' de ' + R.equipe.length) + '<div class="centro"><div class="quem"><p>Passe o celular para</p><div class="tit" id="qn">' + esc(n) + '</div></div><p class="info">O voto é secreto. Ninguém mais olha a tela.</p></div><button class="btn" data-a="cedula">Sou eu, pode mostrar</button></div>';
    mostra('votar'); cabe($('qn'), 20);
  }
  function cedula() {
    var R = S.R, n = vez, p = R.quem[n], o = [['c', 'Cumprir a missão', ''], ['s', 'Sabotar', '', PAPEIS[p].time === 'aldeia']];
    if (p === 'avo' && !R.bengala) o.push(['b', 'Cumprir e bater a bengala', 'Desfaz uma sabotagem. Só uma vez na partida.']);
    $('votar').innerHTML = '<div class="meio">' + topo(esc(n)) + '<div class="centro"><h1>' + MISSOES[R.placar.length] + '</h1><p class="info">Quem é da aldeia só pode cumprir.</p><div class="esc">' +
      embaralha(o).map(function (x) { return '<button class="op" data-a="opcao" data-i="' + x[0] + '" aria-pressed="false" ' + (x[3] ? 'disabled' : '') + '>' + x[1] + (x[2] ? '<small>' + x[2] + '</small>' : '') + '</button>'; }).join('') +
      '</div></div><button class="btn btn--red" data-a="deposita" id="dep" disabled>Confirmar voto</button></div>';
  }
  function deposita() {
    var R = S.R;
    if (!opcao) return;
    if (MESA.convidado()) { if (!MESA.age({ a: 'voto', n: vez, o: opcao, p: R.passo })) return; feitos.push(R.passo + vez); return votar(); }
    voto(vez, opcao);
  }
  function voto(n, o) {
    var R = S.R, p = R.quem[n];
    if (R.fase !== 'votar' || R.equipe.indexOf(n) < 0 || R.votaram.indexOf(n) >= 0) return;
    if (o === 's' ? PAPEIS[p].time !== 'seita' : o === 'b' ? p !== 'avo' || R.bengala : o !== 'c') return;
    R.votos.push(o); R.votaram.push(n);
    if (R.votaram.length < R.equipe.length) { salvar(); return votar(); }
    var s = R.votos.filter(function (v) { return v === 's'; }).length, b = R.votos.indexOf('b') >= 0;
    if (b) R.bengala = true;
    var i = R.placar.length;
    R.res = { s: s, b: b, ok: s - (b ? 1 : 0) < precisa(i), cartas: embaralha(R.votos.map(function (v) { return v === 's'; })), aberto: false };
    R.votos = []; R.votaram = []; R.placar.push(R.res.ok);
    vai('resultado');
  }

  var fila = 0;
  function resultado() {
    var R = S.R, r = R.res;
    clearTimeout(fila);
    $('resultado').innerHTML = '<div class="meio">' + topo('Missão ' + R.placar.length + ' de 5') + '<div class="centro" style="text-align:center"><p class="info">' + MISSOES[R.placar.length - 1] + '</p><ul class="cv">' + (R.conta ? r.cartas.map(function () { return '<li>?</li>'; }).join('') : '<li>?</li>') + '</ul><div id="veredito" role="status" style="min-height:170px"></div></div><div class="acoes"><button class="btn btn--red" id="segue" data-a="segue" disabled>Continuar</button></div></div>';
    mostra('resultado');
    if (r.aberto) return conclui();
    var l = $('resultado').querySelectorAll('.cv li'), k = 0;
    (function vira() {
      if (!S.R || S.R.fase !== 'resultado') return;
      if (k === l.length) { r.aberto = true; salvar(); return conclui(); }
      fila = setTimeout(function () { carta(l[k], R.conta ? r.cartas[k] : !r.ok); k++; vira(); }, 900);
    })();
  }
  function carta(li, mal) { li.className = mal ? 'no' : 'ok'; li.innerHTML = mal ? NAO : SIM; }
  function conclui() {
    var R = S.R, r = R.res, l = $('resultado').querySelectorAll('.cv li');
    l.forEach(function (li, k) { carta(li, R.conta ? r.cartas[k] : !r.ok); });
    var t = R.conta ? (r.s ? plural(r.s, 'sabotagem', 'sabotagens') + '.' : 'Nenhuma sabotagem.') : '';
    if (r.b) t += (R.conta && !r.s) ? ' A avó bateu a bengala à toa.' : ' A avó bateu a bengala' + (R.conta ? ' e desfez uma.' : '.');
    if (R.conta && r.ok && r.s && !r.b) t += ' Precisava de duas para falhar.';
    $('veredito').innerHTML = '<div class="tit" style="font-size:36px;margin-bottom:12px">' + (r.ok ? 'Missão cumprida' : 'Missão sabotada') + '</div><p>' + t + '</p>';
    $('segue').disabled = false;
  }
  function segue() {
    var R = S.R, ok = R.placar.filter(function (x) { return x; }).length, no = R.placar.length - ok;
    if (no === 3) return termina('seita', 'Três missões sabotadas.');
    if (ok === 3) {
      if (com(['vidente']).length) { R.alvo = null; return vai('acusar'); }
      return termina('aldeia', 'Três missões cumpridas.');
    }
    proximo(); R.equipe = []; vai('missao');
  }
  function proximo() { S.R.lider = (S.R.lider + 1) % S.R.grupo.length; }

  function acusar() {
    var R = S.R, s = da('seita'), eu = MESA.pode(s);
    $('acusar').innerHTML = '<div class="meio"><h1>A última chance</h1><p class="info">A aldeia cumpriu três missões, mas a seita ainda vence se achar o vidente. <b style="color:#fff">' + esc(lista(s)) + '</b>, ' + (s.length > 1 ? 'conversem e apontem' : 'aponte') + ' um nome. O vidente não se entrega.</p><div class="nomes">' +
      da('aldeia').map(function (n) { return '<button class="op" data-a="alvo" data-i="' + R.grupo.indexOf(n) + '" aria-pressed="' + (R.alvo === n) + '" ' + (eu ? '' : 'data-olha') + '>' + esc(n) + '</button>'; }).join('') +
      '</div><div class="acusar-b"><button class="btn btn--red" data-a="aponta" ' + (eu && R.alvo ? '' : 'disabled') + '>' + (eu ? 'É o vidente' : 'A seita está apontando') + '</button></div></div>';
    mostra('acusar');
  }
  function termina(t, m) {
    var R = S.R; R.venceu = t; R.motivo = m;
    da(t).forEach(function (n) { S.pontos[n] = (S.pontos[n] || 0) + 1; });
    vai('fim');
  }
  function fim() {
    var R = S.R, s = R.venceu === 'seita';
    $('fim').className = 'tela ' + (s ? 'verm' : 'claro');
    $('fim').innerHTML = '<div class="meio"><h1>' + (s ? 'A seita venceu' : 'A aldeia venceu') + '</h1><p style="margin-bottom:18px">' + esc(R.motivo) + '</p><ul class="elenco">' +
      da('seita').concat(da('aldeia')).map(function (n) { var p = R.quem[n]; return '<li>' + rosto(p) + '<span>' + esc(n) + '<small>' + (p === 'gemeas' ? 'Gêmea' : PAPEIS[p].nome) + (PAPEIS[p].time === 'seita' ? ', da seita' : '') + '</small></span><span>' + plural(S.pontos[n] || 0, 'ponto', 'pontos') + '</span></li>'; }).join('') +
      '</ul><div class="acoes acoes--2" style="margin-top:auto;padding-top:24px"><button class="btn" data-a="distribuir">Nova partida</button>' + (MESA.convidado() ? '' : '<button class="btn btn--ghost" data-a="mudar">Mudar grupo ou personagens</button>') + (S.completo || MESA.convidado() ? '' : '<button class="btn btn--ghost" data-a="oferta">Jogar com os dez personagens</button>') + '<button class="btn btn--ghost" data-a="convidar">Mandar o jogo para alguém</button></div></div>';
    mostra('fim');
  }

  function dialogo(h) { $('dlg-c').innerHTML = h; if (!$('dlg').open) $('dlg').showModal(); $('dlg').scrollTop = 0; }
  function oferta() {
    if (MESA.convidado()) return;
    dialogo('<h2>Seita completo</h2><p class="preco"><b>' + PRECO + '</b> uma vez só. Vale para o grupo todo neste celular.</p>' +
      '<ul class="vem"><li>Os dez personagens, sem limite de partidas</li><li>Guardião, Gêmeas e Fofoqueira na aldeia</li><li>Sombra, Farsante e Solitário na seita</li><li>Você escolhe quem entra em cada partida</li></ul>' +
      '<div class="acoes"><button class="btn btn--red" data-a="pagar" id="pg">Pagar agora</button><p class="meios" id="pg-meios">Pix, Apple Pay, Google Pay ou cartão</p>' +
      '<div class="dupla"><button class="btn btn--ghost" data-a="resgate">Tenho um código</button><button class="btn btn--ghost" data-a="fecha">Agora não</button></div></div>' +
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
  var CAMPO = '<input id="cod" placeholder="SR-XXXXXXXX" aria-label="Código" autocomplete="off" autocapitalize="characters" maxlength="11">';
  function aparelho() {
    if (!S.aparelho) { S.aparelho = Array.from(crypto.getRandomValues(new Uint8Array(16)), function (n) { return n.toString(16).padStart(2, '0'); }).join(''); salvar(); }
    return S.aparelho;
  }
  function envia(rota, d) {
    d.jogo = 'seita'; d.aparelho = aparelho();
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
      if (!/^S[JR]-[A-Z2-9]{8}$/.test(c)) return avisa('O código tem SR- ou SJ- e mais 8 letras ou números.');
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
    if (c && !/^S[JR]-[A-Z2-9]{8}$/.test(c)) return avisa('Confira o código: são 8 letras ou números depois de SR-.');
    avisa('Conferindo...');
    envia('/conta', { acesso: acesso, codigo: c }).then(function (r) {
      if (r.situacao === 'pago') { S.google = true; return libera(r.codigo); }
      avisa(RECADO[r.situacao]);
    }).catch(function () { avisa('Não deu para conferir. Tente de novo.'); });
  }
  function pagar() {
    var b = $('pg'); b.disabled = true; b.textContent = 'Abrindo o pagamento...';
    fetch(PAGAR + '/pagar', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ jogo: 'seita', aqui: true }) })
      .then(function (r) { if (!r.ok) throw 0; return r.json(); })
      .then(function (r) { S.pedido = r.pedido; delete S.pagamento; salvar(); if (r.por === 'mp') return caixa(r); location.href = r.url; })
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
    dialogo('<div class="cx"><h2>Como quer pagar?</h2><p class="cx-v">Seita completo <b>' + PRECO + '</b></p><div id="cx-exp"></div>' +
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
    dialogo('<form class="cx" id="cx-f" novalidate><h2>Pagar com Pix</h2><p class="cx-v">Seita completo <b>' + PRECO + '</b></p>' + campoEmail('O Mercado Pago pede um e-mail para gerar o código.') +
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
    dialogo('<form class="cx" id="cx-f" novalidate><h2>Cartão de crédito</h2><p class="cx-v">Seita completo <b>' + PRECO + '</b></p>' +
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
      var estilo = { color: '#ffffff', placeholderColor: '#a9a2c8', fontSize: '18px', fontFamily: 'Arial, sans-serif', height: '100%' };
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
    S.completo = true; S.compra = cod; delete S.pedido; delete S.pagamento;
    salvar(); $('b-cod').textContent = 'Minha compra'; pintaPapeis(); liberado();
  }
  function recibo() {
    if (S.google) return 'Está salvo na sua conta do Google.';
    if (COMPRA.test(S.compra)) return 'Seu código é <b>' + S.compra + '</b>. Guarde para usar em outro celular.';
    return 'O jogo completo está liberado neste celular. Não apague os dados do navegador, porque o código só vale uma vez.';
  }
  function liberado() {
    if ($('dlg').open) $('dlg').close();
dialogo('<h2>Tudo liberado</h2><p>Os dez personagens já estão valendo.</p><p>' + recibo() + '</p>' + '<div class="acoes"><button class="btn btn--red" data-a="fecha">Jogar</button>' + (S.google || !COMPRA.test(S.compra) ? '' : '<button class="btn btn--ghost" data-a="guardar">Guardar o código</button>') + '</div>');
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

  function troca(p) {
    if (!S.completo && LIVRES.indexOf(p) < 0) return oferta();
    var e = escolhidos().slice(), i = e.indexOf(p);
    S.auto = false;
    if (i < 0) { for (var q = p; q; q = PAPEIS[q].pede) if (e.indexOf(q) < 0) e.push(q); }
    else { e.splice(i, 1); for (var k = 0; k < 2; k++) e = e.filter(function (x) { return !PAPEIS[x].pede || e.indexOf(PAPEIS[x].pede) >= 0; }); }
    S.papeis = e; salvar(); var y = scrollY; pintaPapeis(); scrollTo(0, y);
  }

  // o que cada celular pode saber da partida
  function recorta(meus) {
    var R = S.R, o = {};
    'fase passo grupo equipes placar lider recusas equipe bengala aprova conta prontos votaram venceu motivo alvo'.split(' ').forEach(function (k) { o[k] = R[k]; });
    o.quem = {}; o.sabe = {}; o.ordem = R.grupo;
    if (R.fase === 'fim') o.quem = R.quem;
    else {
      if (R.fase === 'acusar') R.grupo.forEach(function (n) { o.quem[n] = PAPEIS[R.quem[n]].time === 'seita' ? 'capanga' : 'aldeao'; });
      meus.forEach(function (n) { if (R.quem[n]) { o.quem[n] = R.quem[n]; o.sabe[n] = sabe(n); } });
    }
    if (R.fase === 'resultado') o.res = { ok: R.res.ok, b: R.res.b, s: R.conta ? R.res.s : 0, cartas: R.conta ? R.res.cartas : [], aberto: false };
    return o;
  }
  var REMOTAS = ['escala', 'propor', 'aprova', 'recusa', 'reescala', 'segue', 'alvo', 'aponta', 'distribuir'], MINHA = null, vista = '';
  var MESA = criaMesa('seita', {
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
      S = Object.assign({}, MINHA, { R: v.R, pontos: v.pontos || {}, completo: !!v.completo });
      if (!v.R) { vista = ''; clearTimeout(fila); limpa(); return MESA.saguao(); }
      if (k === vista) return;
      vista = k;
      if (antes === v.R.passo && !$('rever').hidden) return;
      fase();
      if (antes === v.R.passo) scrollTo(0, y);
    },
    acao: function (m, de) {
      var R = S.R, seu = MESA.dono(m.n) === de;
      if (!R || m.p !== R.passo) return MESA.difunde();
      if (m.a === 'pronto') { if (seu && R.grupo.indexOf(m.n) >= 0) pronto(m.n); return; }
      if (m.a === 'voto') { if (seu) voto(m.n, m.o); return; }
      var f = R.fase, i = +m.i || 0, tem = function (l) { return l.some(function (n) { return MESA.dono(n) === de; }); }, lider = function () { return tem([R.grupo[R.lider]]); };
      var vale = f === 'missao' ? ((m.a === 'escala' && R.grupo[i]) || (m.a === 'propor' && R.equipe.length === R.equipes[R.placar.length])) && lider()
        : f === 'aprovar' ? /^(aprova|recusa|reescala)$/.test(m.a) && lider()
        : f === 'resultado' ? m.a === 'segue'
        : f === 'acusar' ? ((m.a === 'alvo' && da('aldeia').indexOf(R.grupo[i]) >= 0) || (m.a === 'aponta' && R.alvo)) && tem(da('seita'))
        : f === 'fim' && m.a === 'distribuir';
      if (vale) { clearTimeout(fila); acoes[m.a]({ dataset: { i: String(i) } }); }
    },
    sair: function () { if (MINHA) { S = MINHA; MINHA = null; } vista = ''; clearTimeout(fila); limpa(); if (S.R) fase(); else mostra('inicio'); }
  });

  var acoes = {
    inicio: function () { mostra('inicio'); }, montar: montar, distribuir: distribuir, oferta: oferta, pagar: pagar, resgate: function () { resgate(); },
    guardar: function () { manda({ text: 'Meu código do jogo Seita: ' + S.compra, url: 'https://vetorsolutions.dev.br/seita/?compra=' + S.compra }); },
    convidar: function () { manda({ text: 'Seita: tem gente infiltrada na aldeia. Joguem aí:', url: 'https://vetorsolutions.dev.br/seita/' }); },
    regras: function () {
      dialogo('<h2>Como se joga</h2><ol><li>O celular passa de mão em mão e cada um vê, em segredo, o seu personagem: da aldeia ou da seita. Com vários celulares, cada um vê no seu.</li><li>São até cinco missões. A cada uma, um líder diferente escolhe quem vai, e o grupo aprova ou recusa.</li><li>Quem foi escolhido vota em segredo. A aldeia só pode cumprir. A seita pode cumprir ou sabotar.</li><li>Uma sabotagem basta para a missão falhar. Com 7 pessoas ou mais, a quarta missão precisa de duas.</li><li>Três sabotadas: a seita vence. Três cumpridas: a seita ainda tem uma chance de apontar o vidente. Se acertar, vira o jogo.</li></ol><p>O vidente sabe quem é da seita. Ele precisa guiar a aldeia sem deixar ninguém perceber.</p><button class="btn btn--red" data-a="fecha">Entendi</button>');
    },
    galeria: function () {
      dialogo('<h2>Personagens</h2>' + ['aldeia', 'seita'].map(function (t) {
        return '<div class="vagas">' + (t === 'aldeia' ? 'Aldeia' : 'Seita') + '</div><div class="papeis">' + Object.keys(PAPEIS).filter(function (p) { return PAPEIS[p].time === t; }).map(function (p) { return '<div class="pp" style="margin:0">' + rosto(p) + '<span><strong>' + PAPEIS[p].nome + '</strong><small>' + PAPEIS[p].faz + ' ' + PAPEIS[p].dica + '</small></span></div>'; }).join('') + '</div>';
      }).join('') + '<button class="btn btn--red" style="margin-top:24px" data-a="fecha">Fechar</button>');
    },
    copiapix: copiapix, caixa: function () { caixa(); }, telapix: telapix, telacartao: telacartao, fecha: function () { $('dlg').close(); },
    tira: function (b) { var n = S.grupo.splice(+b.dataset.i, 1)[0]; delete S.pontos[n]; MESA.esquece(n); salvar(); pintaGrupo(); },
    papel: function (b) { troca(b.dataset.i); },
    sugerir: function () { S.auto = true; salvar(); pintaPapeis(); },
    liga: function (b) { S[b.dataset.k] = !S[b.dataset.k]; salvar(); pintaAjustes(); },
    passar: function () {
      var R = S.R, n = dono;
      if (MESA.on()) { if (MESA.convidado()) { if (!MESA.age({ a: 'pronto', n: n, p: R.passo })) return; feitos.push(R.passo + n); limpa(); ver(); } else { limpa(); pronto(n); } return; }
      if (!R.visto) return; R.prontos.push(n); if (R.i + 1 < R.grupo.length) { R.i++; R.visto = false; salvar(); ver(); } else vai('missao'); },
    rever: function () { rever(); }, revernome: function (b) { rever(S.R.grupo[+b.dataset.i]); }, voltar: function () { limpa(); fase(); },
    escala: function (b) {
      var R = S.R, n = R.grupo[+b.dataset.i], i = R.equipe.indexOf(n), y = scrollY;
      if (i >= 0) R.equipe.splice(i, 1);
      else { if (R.equipe.length >= R.equipes[R.placar.length]) R.equipe.shift(); R.equipe.push(n); }
      salvar(); missao(); scrollTo(0, y);
    },
    propor: function () { if (S.R.aprova) vai('aprovar'); else partir(); },
    aprova: partir, reescala: function () { vai('missao'); },
    recusa: function () { var R = S.R; R.recusas++; if (R.recusas === 5) return termina('seita', 'O grupo recusou cinco equipes seguidas.'); proximo(); R.equipe = []; vai('missao'); },
    cedula: cedula,
    opcao: function (b) { opcao = b.dataset.i; b.parentNode.querySelectorAll('.op').forEach(function (x) { x.setAttribute('aria-pressed', x === b); }); $('dep').disabled = false; },
    deposita: deposita, segue: segue,
    alvo: function (b) { S.R.alvo = S.R.grupo[+b.dataset.i]; salvar(); acusar(); },
    aponta: function () { var R = S.R, v = com(['vidente'])[0]; if (R.alvo === v) termina('seita', 'O vidente era ' + v + ', e a seita acertou.'); else termina('aldeia', 'A seita apontou ' + R.alvo + ', mas o vidente era ' + v + '.'); },
    mudar: function () { S.R = null; salvar(); montar(); },
    sair: function () { if (MESA.convidado()) return MESA.sai(); dialogo('<h2>Sair da partida?</h2><p>Esta partida será descartada. O grupo e os pontos continuam.</p><div class="acoes"><button class="btn btn--red" data-a="descarta">Sair</button><button class="btn btn--ghost" data-a="fecha">Continuar jogando</button></div>'); },
    descarta: function () { $('dlg').close(); clearTimeout(fila); limpa(); S.R = null; salvar(); montar(); }
  };
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-a],.abas [data-aba]');
    if (!b || b.disabled || 'olha' in b.dataset) return;
    if (MESA.convidado() && REMOTAS.indexOf(b.dataset.a) >= 0) return MESA.age({ a: b.dataset.a, i: b.dataset.i, p: S.R.passo });
    if (b.dataset.a) acoes[b.dataset.a](b); else aba(b.dataset.aba);
  });
  $('novo').addEventListener('submit', function (e) { e.preventDefault(); adiciona($('nome').value); $('nome').value = ''; $('nome').focus(); });
  $('dlg').addEventListener('close', desmonta);
  document.addEventListener('visibilitychange', function () {
    if (!document.hidden) return espia(12);
    tampa();
    if (S.R && S.R.fase === 'votar' && !$('votar').hidden) votar(true);
  });
  addEventListener('blur', tampa);
  addEventListener('pointerup', tampa);

  if (S.R) { S.R.passo = S.R.passo || Date.now(); S.R.prontos = S.R.prontos || (S.R.fase === 'ver' ? S.R.grupo.slice(0, S.R.i) : []); S.R.votaram = S.R.votaram || S.R.equipe.slice(0, S.R.vi); }
  if (!MESA.volta() || !MESA.convidado()) { if (S.R) fase(); else mostra('inicio'); }
  (function () {
    var q = new URLSearchParams(location.search), c = q.get('order_nsu') || q.get('external_reference') || q.get('compra') || '';
    if (!COMPRA.test(c)) {
      if (/^[A-Za-z]{4}$/.test(q.get('mesa') || '')) { history.replaceState(null, '', location.pathname); return MESA.entra(q.get('mesa').toUpperCase()); }
      if (q.get('payment_intent')) history.replaceState(null, '', location.pathname);
      if (/^SR-[A-Z2-9]{8}$/.test(q.get('codigo') || '')) { history.replaceState(null, '', location.pathname); if (!S.compra) resgate(null, q.get('codigo')); }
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
      dialogo('<h2>Ainda não confirmou</h2><p>Se você já pagou, o jogo libera sozinho assim que o pagamento cair. Pedido <b>' + c + '</b>.</p><p>Demorou? Chame no <a href="https://wa.me/5535984323278?text=' + encodeURIComponent('Paguei o jogo Seita e não liberou. Pedido ' + c) + '" target="_blank" rel="noopener">WhatsApp</a>.</p><button class="btn" data-a="fecha">Continuar</button>');
      espia(12);
    });
  })();
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(function () {});
})();
