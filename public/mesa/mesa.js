(function () {
  'use strict';
  var BASE = 'https://vetor-mesas.vetorsolutions.workers.dev', LOCAL = /^(localhost|127\.0\.0\.1)$/.test(location.hostname) && localStorage.getItem('mesas');
  if (LOCAL) BASE = LOCAL;

  // f: $, esc, lista, dialogo, mostra, grupo(), jogando(), adiciona(txt), monta(v), recebe(v), acao(m, de), pinta(), fase(), sair()
  window.criaMesa = function (jogo, f) {
    var CH = 'vetor-' + jogo + '-mesa', M = null, ws = null, vivo = false, tent = 0, rel = 0, pong = 0, idos = {}, adia = 0, V = null;
    var $ = f.$, esc = f.esc;
    try { M = JSON.parse(localStorage.getItem(CH)); } catch (e) {}
    function guarda() { try { if (M) localStorage.setItem(CH, JSON.stringify(M)); else localStorage.removeItem(CH); } catch (e) {} }
    function hex(n) { return Array.from(crypto.getRandomValues(new Uint8Array(n)), function (x) { return x.toString(16).padStart(2, '0'); }).join(''); }
    // o que vem de outro celular nunca vira HTML
    function limpo(v) {
      if (typeof v === 'string') return v.replace(/[<>"]/g, '').slice(0, 400);
      if (Array.isArray(v)) return v.map(limpo);
      if (v && typeof v === 'object') { var o = {}; Object.keys(v).forEach(function (k) { o[limpo(k)] = limpo(v[k]); }); return o; }
      return v;
    }

    function liga() {
      clearTimeout(rel);
      if (!M || (ws && ws.readyState < 2)) return;
      var w = ws = new WebSocket(BASE.replace(/^http/, 'ws') + '/' + jogo + '/' + M.codigo);
      w.onopen = function () { w.send(JSON.stringify({ t: 'oi', id: M.id, ch: M.ch })); };
      w.onmessage = function (e) {
        if (w !== ws || !M) return;
        if (e.data === 'o') { clearTimeout(pong); return; }
        var d = JSON.parse(e.data);
        if (d.t === 'entrou') { vivo = true; tent = 0; M.desvio = d.agora - Date.now(); guarda(); sinal(); }
        else if (d.t === 'mesa') { M.ap = d.ap; M.anfOn = d.anf; guarda(); if (M.anf) { idos = {}; difunde(); f.pinta(); } else sinal(); }
        else if (d.t === 'visao' && !M.anf) { V = limpo(d.v); M.meus = V.meus || []; f.recebe(V); }
        else if (d.t === 'acao' && M.anf) recebeAcao(d.m || {}, d.de);
        else if (d.t === 'fim') larga('A mesa foi encerrada.');
        else if (d.t === 'cheia') larga('Essa mesa já está cheia.');
      };
      w.onclose = function () {
        if (w !== ws) return;
        ws = null; vivo = false; sinal();
        if (M) rel = setTimeout(liga, Math.min(8000, 700 * Math.pow(2, tent++)));
      };
    }
    function acorda() {
      if (!M) return;
      tent = 0;
      if (!ws || ws.readyState > 1) return liga();
      if (ws.readyState !== 1) return;
      var w = ws;
      try { w.send('p'); } catch (e) {}
      clearTimeout(pong);
      pong = setTimeout(function () { if (w === ws) { w.onclose(); w.onmessage = null; try { w.close(); } catch (e) {} } }, 3000);
    }
    function sinal() {
      var b = $('m-sinal'), t = !M || document.hidden ? '' : !vivo ? 'Sem conexão. Voltando para a mesa...' : !M.anf && M.anfOn === false ? 'Esperando o celular que criou a mesa voltar.' : '';
      if (!b) { b = document.createElement('div'); b.id = 'm-sinal'; b.setAttribute('role', 'status'); document.body.appendChild(b); }
      clearTimeout(b.t);
      if (!t) { b.hidden = true; return; }
      b.t = setTimeout(function () { b.textContent = t; b.hidden = false; }, 1500);
    }
    function poe(d) { if (ws && vivo) { ws.send(JSON.stringify(d)); return true; } return false; }

    // ---------- quem criou
    function dono(n) { return (M.dono && M.dono[n]) || ''; }
    function de(id) { return f.grupo().filter(function (n) { return dono(n) === id; }); }
    function ligado(id) { return !id || (M.ap || []).some(function (a) { return a.id === id && a.on; }); }
    function difunde() {
      if (!M || !M.anf) return;
      clearTimeout(adia);
      adia = setTimeout(function () {
        if (!M) return;
        guarda();
        (M.ap || []).forEach(function (a) {
          var v = f.monta(a.id), j;
          v.saguao = f.grupo().map(function (n) { return { n: n, q: dono(n) === a.id ? 'eu' : dono(n) ? 'outro' : 'livre' }; });
          j = JSON.stringify(v);
          if (idos[a.id] !== j && poe({ t: 'visao', para: a.id, v: v })) idos[a.id] = j;
        });
      }, 40);
    }
    function recebeAcao(m, id) {
      var n = String(m.n || '').slice(0, 120), g = f.grupo().slice(), preso = f.jogando();
      M.dono = M.dono || {};
      if (m.a === 'quero') { if (g.indexOf(n) >= 0 && !dono(n) && preso.indexOf(n) < 0) M.dono[n] = id; }
      else if (m.a === 'solto') { if (dono(n) === id && preso.indexOf(n) < 0) delete M.dono[n]; }
      else if (m.a === 'nome') { f.adiciona(n); f.grupo().forEach(function (x) { if (g.indexOf(x) < 0) M.dono[x] = id; }); }
      else if (m.a === 'saiu') { assume(id); return; }
      else { f.acao(m, id); return; }
      guarda(); f.pinta(); difunde();
    }
    function assume(id) {
      Object.keys(M.dono || {}).forEach(function (n) { if (M.dono[n] === id) delete M.dono[n]; });
      guarda(); f.pinta(); f.fase(); difunde();
    }

    // ---------- telas
    function abre(erro) {
      f.dialogo('<div class="cx"><h2>Vários celulares</h2><p>Cada pessoa vê a própria carta no seu celular. Quem está sem celular divide com alguém.</p><button class="btn btn--red" data-m="cria">Criar uma mesa</button><p class="m-ou"><span>ou entre com o código</span></p><form id="m-f" class="m-f"><input id="m-cod" maxlength="4" placeholder="ABCD" aria-label="Código da mesa" autocomplete="off" autocapitalize="characters" autocorrect="off" spellcheck="false" enterkeyhint="go"><button class="btn">Entrar</button></form><p id="m-av" role="status">' + (erro || '') + '</p><button class="btn btn--ghost" data-m="fecha">Voltar</button></div>');
      $('m-f').onsubmit = function (e) {
        e.preventDefault();
        var c = $('m-cod').value.toUpperCase().replace(/[^A-Z]/g, '');
        if (c.length !== 4) { $('m-av').textContent = 'O código tem 4 letras.'; $('m-cod').focus(); return; }
        entra(c);
      };
    }
    function cria(b) {
      b.disabled = true; b.textContent = 'Criando...';
      fetch(BASE + '/' + jogo, { method: 'POST' }).then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (r) {
        M = { codigo: r.codigo, ch: r.ch, id: hex(6), anf: true, dono: {}, ap: [] };
        guarda(); liga(); f.montar(); convite();
      }).catch(function () { b.disabled = false; b.textContent = 'Criar uma mesa'; $('m-av').textContent = 'Não abriu. Confira a internet e tente de novo.'; });
    }
    function entra(c) {
      if (M && M.codigo === c) return;
      if (M) desliga();
      M = { codigo: c, ch: hex(16), id: hex(6), anf: false, ap: [], meus: [] };
      V = null; guarda(); liga(); fecha(); saguao();
      setTimeout(function () { if (M && !M.anf && !V) saguao(true); }, 6000);
    }
    function fecha() { if ($('dlg').open) $('dlg').close(); }
    function desliga() { var w = ws; ws = null; vivo = false; clearTimeout(rel); clearTimeout(adia); if (w) try { w.close(); } catch (e) {} }
    function larga(t) { desliga(); M = null; V = null; guarda(); sinal(); f.sair(); if (t) abre(t); }

    function link() { return 'https://vetorsolutions.dev.br/' + jogo + '/?mesa=' + M.codigo; }
    function convite() {
      f.dialogo('<div class="cx"><h2>Chame o grupo</h2><p>Aponte a câmera ou digite o código em <b>Vários celulares</b>.</p><div class="m-qr" id="m-qr"></div><div class="m-cod" aria-label="Código da mesa">' + M.codigo + '</div><button class="btn btn--red" data-m="manda">Mandar o link</button><button class="btn btn--ghost" data-m="fecha">Pronto</button></div>');
      function desenha() {
        if (!$('m-qr') || !M) return;
        var q = qrcode(0, 'M'); q.addData(link()); q.make();
        $('m-qr').innerHTML = q.createSvgTag({ cellSize: 4, margin: 8, scalable: true });
      }
      if (window.qrcode) return desenha();
      var s = document.createElement('script'); s.src = '/mesa/qr.js'; s.onload = desenha; document.head.appendChild(s);
    }
    function cartao() {
      if (!M || !M.anf) return '<button class="mini m-b" data-m="abre">Jogar com vários celulares</button>';
      var n = (M.ap || []).filter(function (a) { return a.on; }).length + 1;
      return '<div class="m-c"><div><small>Mesa</small><b>' + M.codigo + '</b></div><span>' + (n > 1 ? n + ' celulares' : 'Só este celular') + '</span><button class="mini" data-m="convite">Convidar</button><button class="mini" data-m="encerra">Encerrar</button></div>';
    }
    function selo(n) {
      if (!M || !M.anf || !(M.ap || []).length) return '';
      var d = dono(n), i = 0;
      M.ap.forEach(function (a, k) { if (a.id === d) i = k + 2; });
      return '<i class="m-s">' + (!d ? 'Neste celular' : (ligado(d) ? 'Celular ' : 'Fora: celular ') + i) + '</i>';
    }
    function saguao(demora) {
      var s = V && V.saguao, e = $('mesa'), ini = $('m-nome'), txt = ini ? ini.value : '', foco = ini && document.activeElement === ini;
      e.innerHTML = '<div class="meio m-g"><div class="passo"><b>Mesa ' + M.codigo + '</b><span><button class="sair" data-m="sai">Sair</button></span></div>' +
        (!s ? '<div class="centro" style="text-align:center"><h2 style="display:block">' + (demora ? 'Ninguém nessa mesa' : 'Entrando...') + '</h2><p class="info">' + (demora ? 'Confira o código com quem criou a mesa.' : '') + '</p></div>'
          : '<h2>Quem joga neste celular?</h2><p class="info">Toque no seu nome ou escreva. Se dividir o celular com alguém, marque todos.</p><div class="nomes">' +
          s.map(function (x) { return '<button class="op" data-m="nome" data-n="' + esc(x.n) + '" aria-pressed="' + (x.q === 'eu') + '" ' + (x.q === 'outro' ? 'disabled' : '') + '>' + esc(x.n) + (x.q === 'outro' ? '<small>Em outro celular</small>' : '') + '</button>'; }).join('') +
          '</div><form id="m-novo" class="m-f"><input id="m-nome" maxlength="18" placeholder="Outro nome" aria-label="Outro nome" autocomplete="off" autocapitalize="words" enterkeyhint="done"><button class="btn">Pôr</button></form><p class="m-e" role="status">' +
          (V.emjogo ? 'A partida já começou. Vocês entram na próxima.' : s.some(function (x) { return x.q === 'eu'; }) ? 'Tudo certo. Quem criou a mesa começa o jogo.' : 'Falta marcar quem joga aqui.') + '</p>') + '</div>';
      if ($('mesa').hidden) f.mostra('mesa');
      if ($('m-novo')) {
        $('m-nome').value = txt; if (foco) $('m-nome').focus();
        $('m-novo').onsubmit = function (ev) { ev.preventDefault(); var v = $('m-nome').value.trim(); if (v) { age({ a: 'nome', n: v }); $('m-nome').value = ''; } };
      }
    }
    function espera(titulo, faltam) {
      var fora = {};
      var li = faltam.map(function (n) {
        var d = M.anf ? dono(n) : '', off = M.anf && !ligado(d);
        if (off) fora[d] = (fora[d] || []).concat(n);
        return '<li>' + esc(n) + (off ? '<small>celular fora do ar</small>' : '') + '</li>';
      }).join('');
      return '<div class="centro m-w"><h1>' + titulo + '</h1><p class="info">' + (faltam.length ? 'Falta' + (faltam.length > 1 ? 'm' : '') + ':' : 'Só um instante.') + '</p><ul class="elenco">' + li + '</ul>' +
        Object.keys(fora).map(function (d) { return '<button class="btn btn--ghost" data-m="assume" data-n="' + d + '">Trazer ' + esc(f.lista(fora[d])) + ' para este celular</button>'; }).join('') + '</div>';
    }
    function age(m) { if (!poe({ t: 'acao', m: m })) { sinal(); acorda(); return false; } return true; }

    var toques = {
      abre: function () { abre(); }, cria: cria, fecha: fecha, convite: convite,
      manda: function () {
        var d = { text: 'Entra na mesa ' + M.codigo + ':', url: link() };
        if (navigator.share) navigator.share(d).catch(function () {}); else open('https://wa.me/?text=' + encodeURIComponent(d.text + ' ' + d.url), '_blank', 'noopener');
      },
      nome: function (b) { age({ a: b.getAttribute('aria-pressed') === 'true' ? 'solto' : 'quero', n: b.dataset.n }); },
      assume: function (b) { assume(b.dataset.n); },
      sai: function () { f.dialogo('<h2>Sair da mesa?</h2><p>As pessoas deste celular passam para quem criou a mesa.</p><div class="acoes"><button class="btn btn--red" data-m="saiu">Sair</button><button class="btn btn--ghost" data-m="fecha">Continuar</button></div>'); },
      saiu: function () { poe({ t: 'sai' }); fecha(); larga(); },
      encerra: function () { f.dialogo('<h2>Encerrar a mesa?</h2><p>Os outros celulares saem. O grupo e os pontos continuam neste.</p><div class="acoes"><button class="btn btn--red" data-m="encerrou">Encerrar</button><button class="btn btn--ghost" data-m="fecha">Continuar</button></div>'); },
      encerrou: function () { poe({ t: 'fecha' }); fecha(); desliga(); M = null; guarda(); sinal(); f.pinta(); }
    };
    document.addEventListener('click', function (e) { var b = e.target.closest('[data-m]'); if (b && !b.disabled) toques[b.dataset.m](b); });
    document.addEventListener('visibilitychange', function () { if (!document.hidden) acorda(); });
    addEventListener('online', acorda);

    return {
      on: function () { return !!M && (!M.anf || Object.keys(M.dono || {}).length > 0); },
      convidado: function () { return !!M && !M.anf; },
      meus: function (l) { return l.filter(function (n) { return M.anf ? !dono(n) : (M.meus || []).indexOf(n) >= 0; }); },
      de: de, dono: function (n) { return M ? dono(n) : ''; }, ligado: ligado,
      // quem manda na tela: o celular de um destes nomes, ou quem criou a mesa se ele caiu
      pode: function (l) { return !M || !this.on() || this.meus(l).length > 0 || (M.anf && l.every(function (n) { return !ligado(dono(n)); })); },
      servidor: function (t) { return t ? t + (M.desvio || 0) : t; }, daqui: function (t) { return t ? t - (M.desvio || 0) : t; },
      difunde: difunde, age: age, espera: espera, saguao: saguao, cartao: cartao, selo: selo, abre: abre, entra: entra, sai: toques.sai,
      esquece: function (n) { if (M && M.dono) { delete M.dono[n]; guarda(); } },
      volta: function () { if (M) { liga(); if (!M.anf) saguao(); } return !!M; }
    };
  };
})();
