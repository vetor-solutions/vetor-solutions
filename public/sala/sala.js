(function () {
  'use strict';
  window.esc = function (t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); };

  // f: ver(v), aviso(t), caiu(t), sinal(on)
  window.criaSala = function (jogo, f) {
    var base = 'https://vetor-' + jogo + '.vetorsolutions.workers.dev';
    if (/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) base = localStorage.getItem('sala-' + jogo) || base;
    var CH = 'vetor-' + jogo + '-sala' + (/^tela\d$/.test(window.name) ? window.name : ''), M = null, ws = null, vivo = false, tent = 0, rel = 0, pong = 0, avisa = 0, desvio = 0, ant = '';
    try { M = JSON.parse(localStorage.getItem(CH)); } catch (e) {}
    function guarda() { try { if (M) localStorage.setItem(CH, JSON.stringify(M)); else localStorage.removeItem(CH); } catch (e) {} }
    function hex(n) { return Array.from(crypto.getRandomValues(new Uint8Array(n)), function (x) { return x.toString(16).padStart(2, '0'); }).join(''); }

    function liga() {
      clearTimeout(rel);
      if (!M || (ws && ws.readyState < 2)) return;
      var w = ws = new WebSocket(base.replace(/^http/, 'ws') + '/' + M.cod);
      w.onopen = function () { w.send(JSON.stringify({ t: 'oi', id: M.id, ch: M.ch, nome: M.nome })); };
      w.onmessage = function (e) {
        if (w !== ws) return;
        if (e.data === 'o') { clearTimeout(pong); return; }
        var d = JSON.parse(e.data);
        if (d.t === 'v') {
          desvio = d.agora - Date.now();
          tent = 0;
          if (!vivo) { vivo = true; M.dentro = true; guarda(); sinal(); }
          f.ver(d);
        } else if (d.t === 'aviso') f.aviso(d.x);
        else if (d.t === 'cheia') larga('Essa sala está cheia.');
        else if (d.t === 'outro') larga('O jogo foi aberto em outra aba.');
        else if (d.t === 'nome') larga('Escreva um nome.');
        else if (d.t === 'fim') larga(M && M.dentro ? 'A sala foi encerrada.' : 'Ninguém nessa sala. Confira o código.');
      };
      w.onclose = function () {
        if (w !== ws) return;
        ws = null; vivo = false; sinal();
        if (M) rel = setTimeout(liga, Math.min(8000, 600 * Math.pow(2, tent++)));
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
      pong = setTimeout(function () { if (w === ws) { var x = w.onclose; w.onclose = w.onmessage = null; try { w.close(); } catch (e) {} x(); } }, 3000);
    }
    function sinal() {
      clearTimeout(avisa);
      if (vivo || !M) return f.sinal(true);
      avisa = setTimeout(function () { f.sinal(false); }, 1200);
    }
    function larga(t) {
      var w = ws;
      ws = null; vivo = false; M = null; ant = '';
      clearTimeout(rel); clearTimeout(pong); guarda(); sinal();
      if (w) try { w.close(); } catch (e) {}
      f.caiu(t || '');
    }
    function entra(cod, nome) {
      if (M && M.cod !== cod) sai(true);
      if (!M) M = { cod: cod, id: hex(6), ch: hex(16), nome: nome };
      guarda(); liga();
    }
    function sai(quieto) {
      if (ws && vivo) try { ws.send('{"t":"sai"}'); } catch (e) {}
      if (quieto) { var w = ws; ws = null; vivo = false; M = null; guarda(); if (w) setTimeout(function () { w.close(); }, 300); } else { var x = ws; ws = null; larga(); if (x) setTimeout(function () { x.close(); }, 300); }
    }

    document.addEventListener('visibilitychange', function () { if (!document.hidden) acorda(); });
    addEventListener('online', acorda);
    addEventListener('pageshow', function (e) { if (e.persisted) acorda(); });
    setInterval(function () { if (!document.hidden && vivo) acorda(); }, 25000);

    var api = {
      cria: function (nome) {
        return fetch(base + '/', { method: 'POST' }).then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (r) { entra(r.cod, nome); });
      },
      entra: entra,
      sai: function () { sai(); },
      volta: function () { if (M) liga(); return M; },
      dados: function () { return M; },
      age: function (m) { if (!ws || !vivo) { f.sinal(false); acorda(); return false; } ws.send(JSON.stringify({ t: 'a', m: m })); return true; },
      falta: function (prazo) { return prazo ? Math.max(0, prazo - Date.now() - desvio) : 0; },
      link: function () { return 'https://vetorsolutions.dev.br/' + jogo + '/?sala=' + (M ? M.cod : ''); },
      manda: function (titulo) {
        var u = api.link(), t = titulo + ' Sala ' + M.cod + ':';
        if (navigator.share) navigator.share({ text: t, url: u }).catch(function () {});
        else open('https://wa.me/?text=' + encodeURIComponent(t + ' ' + u), '_blank', 'noopener');
      },
      qr: function (el) {
        function desenha() {
          if (!el.isConnected || !M) return;
          var q = qrcode(0, 'M'); q.addData(api.link()); q.make();
          el.innerHTML = q.createSvgTag({ cellSize: 4, margin: 8, scalable: true });
        }
        if (window.qrcode) return desenha();
        var s = document.createElement('script'); s.src = '/mesa/qr.js'; s.onload = desenha; document.head.appendChild(s);
      }
    };
    return api;
  };

  var trava = null;
  window.acesa = function (liga) {
    if (!navigator.wakeLock) return;
    if (!liga) { if (trava) trava.release().catch(function () {}); trava = null; return; }
    if (trava && !trava.released) return;
    navigator.wakeLock.request('screen').then(function (t) { trava = t; }).catch(function () {});
  };
})();
