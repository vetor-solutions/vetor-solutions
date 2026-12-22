/* Aberto/fechado e horários do cardápio. Lê o que a equipe grava no Trem; sem horário preenchido não mostra nada. */
(function () {
  var eu = document.currentScript, banco = eu.dataset.banco, local = eu.dataset.local || 'trem:hallum:db';
  var DIAS = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'], SEM = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
  var cfg = null;

  function agora() {
    var p = {};
    new Intl.DateTimeFormat('en-US', { timeZone: 'America/Sao_Paulo', year: 'numeric', month: '2-digit', day: '2-digit', weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date()).forEach(function (x) { p[x.type] = x.value; });
    return { data: p.year + '-' + p.month + '-' + p.day, dia: SEM[p.weekday], h: (+p.hour % 24) + +p.minute / 60 };
  }
  function soma(data, n) { return new Date(Date.parse(data + 'T12:00:00Z') + n * 864e5).toISOString().slice(0, 10); }
  function regra(h, data, dia) { return (h.feriados && h.feriados[data]) || h.semana['d' + dia] || null; }
  function vale(r) { return !!r && !r.fechado && r.abre != null && r.fecha != null; }
  function aberto(s) {
    if (s.blocked) return false;
    if (s.manualOpen) return true;
    var h = s.hours, t = agora(), hoje = regra(h, t.data, t.dia), ontem = regra(h, soma(t.data, -1), (t.dia + 6) % 7);
    if (vale(ontem) && ontem.fecha < ontem.abre && t.h < ontem.fecha) return true;
    if (!vale(hoje)) return false;
    return hoje.abre <= hoje.fecha ? t.h >= hoje.abre && t.h < hoje.fecha : t.h >= hoje.abre;
  }
  function hm(v) { return ('0' + Math.floor(v)).slice(-2) + ':' + (v % 1 ? '30' : '00'); }
  function texto(r) { return !vale(r) ? 'Fechado' : r.abre === 0 && r.fecha === 24 ? '24 horas' : hm(r.abre) + ' às ' + hm(r.fecha); }
  function no(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }

  var estilo = no('style', '', '.ab-btn{display:inline-flex;align-items:center;gap:9px;min-height:44px;margin-top:16px;padding:8px 16px;border-radius:999px;border:1px solid rgba(245,238,221,.4);background:rgba(20,51,39,.45);color:#F5EEDD;font:inherit;font-size:14px;cursor:pointer}' +
    '.ab-btn i{width:9px;height:9px;border-radius:50%;background:#8FCB81;flex:0 0 auto}.ab-btn.fechado i{background:#E58A7B}.ab-btn u{text-underline-offset:3px;opacity:.8}' +
    '.ab-cx{border:0;border-radius:18px;padding:0;width:min(400px,92vw);max-height:86vh;background:#FBF6E9;color:#1F2B26;margin:auto}.ab-cx::backdrop{background:rgba(10,25,19,.65)}' +
    '.ab-cx div.ab-m{padding:22px}.ab-cx h3{margin:0 0 12px;font-size:19px;color:#1E4634}.ab-cx h4{margin:18px 0 6px;font-size:15px;color:#1E4634}' +
    '.ab-l{display:flex;justify-content:space-between;gap:14px;padding:7px 0;border-bottom:1px solid #E2D6BA;font-size:15px}.ab-l.hoje{font-weight:700}' +
    '.ab-x{margin-top:18px;width:100%;min-height:46px;border:0;border-radius:999px;background:#1E4634;color:#F5EEDD;font:inherit;font-weight:700;cursor:pointer}');
  var botao = no('button', 'ab-btn'); botao.type = 'button'; botao.hidden = true;
  var caixa = no('dialog', 'ab-cx');

  function linha(a, b, hoje) { var l = no('div', 'ab-l' + (hoje ? ' hoje' : '')); l.appendChild(no('span', '', a)); l.appendChild(no('span', '', b)); return l; }
  function montarCaixa() {
    var h = cfg.hours, t = agora(), m = no('div', 'ab-m');
    m.appendChild(no('h3', '', 'Horário de funcionamento'));
    [1, 2, 3, 4, 5, 6, 0].forEach(function (d) { m.appendChild(linha(DIAS[d], texto(h.semana['d' + d]), d === t.dia && !(h.feriados && h.feriados[t.data]))); });
    var datas = Object.keys(h.feriados || {}).filter(function (d) { return d >= t.data; }).sort();
    if (datas.length) {
      m.appendChild(no('h4', '', 'Feriados e datas especiais'));
      datas.forEach(function (d) { var r = h.feriados[d], br = d.slice(8) + '/' + d.slice(5, 7); m.appendChild(linha(r.nome ? br + ' · ' + r.nome : br, texto(r), d === t.data)); });
    }
    var x = no('button', 'ab-x', 'Fechar'); x.type = 'button'; x.onclick = function () { caixa.close(); }; m.appendChild(x);
    caixa.replaceChildren(m);
  }
  function pintar() {
    if (!cfg || !cfg.hours || !cfg.hours.semana) { botao.hidden = true; if (caixa.open) caixa.close(); return; }
    var a = aberto(cfg);
    botao.hidden = false; botao.classList.toggle('fechado', !a);
    botao.replaceChildren(no('i'), no('span', '', a ? 'Aberto agora' : 'Fechado agora'), no('u', '', 'ver horários'));
  }

  function doAparelho() { try { return (JSON.parse(localStorage.getItem(local)).config || {}).settings || null; } catch (e) { return null; } }
  function buscar() {
    var aqui = doAparelho();
    if (aqui) { cfg = aqui; pintar(); return; }
    if (!banco) return;
    var c = new AbortController(), t = setTimeout(function () { c.abort(); }, 6000);
    fetch(banco, { signal: c.signal, cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; })
      .then(function (s) { cfg = s; }, function () { cfg = null; }).then(function () { clearTimeout(t); pintar(); });
  }

  botao.onclick = function () { montarCaixa(); caixa.showModal(); };
  caixa.onclick = function (e) { if (e.target === caixa) caixa.close(); };
  var onde = document.querySelector('.hero-acoes');
  if (!onde) return;
  document.head.appendChild(estilo); onde.appendChild(botao); document.body.appendChild(caixa);
  botao.style.marginTop = '0';
  window.addEventListener('storage', function (e) { if (e.key === local) buscar(); });
  document.addEventListener('visibilitychange', function () { if (!document.hidden) buscar(); });
  setInterval(function () { if (!document.hidden) buscar(); }, 60000);
  buscar();
})();
