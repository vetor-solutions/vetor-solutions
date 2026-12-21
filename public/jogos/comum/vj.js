/* Vetor Jogos: casca comum (telas, placar, ranking online, som, pausa, laço de quadros).
   Cada jogo chama VJ.create({...}) e cuida só da própria regra e do próprio desenho. */
(function () {
'use strict';
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

/* ===== Ranking (cliente): mesmo protocolo dos jogos originais =====
   a=start pede o carimbo de tempo assinado, a=top lista, a=save grava (n, s, k).
   Sem conexão, o ranking mostrado é o deste aparelho (localStorage). */
function makeRank(o) {
  const R = { rows: null, state: 'local', name: '', best: 0, uid: '', tok: '', web: !!o.url };
  const pre = o.prefix;
  let tokGame = 0, lastRefresh = 0;
  const ls = { get(k) { try { return localStorage.getItem(pre + k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(pre + k, v); } catch (e) {} } };
  R.clean = v => String(v || '').replace(/[^\p{L}\p{N} ._\-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 12).toUpperCase();
  function uid() {
    let u = ''; try { u = localStorage.getItem(o.uidKey) || ''; } catch (e) {}
    if (!/^[a-z0-9]{12,32}$/.test(u)) {
      try { u = Array.from(crypto.getRandomValues(new Uint8Array(14)), b => (b % 36).toString(36)).join(''); }
      catch (e) { u = ''; while (u.length < 14) u += Math.floor(Math.random() * 36).toString(36); }
      try { localStorage.setItem(o.uidKey, u); } catch (e) {}
    }
    return u;
  }
  const tail = () => (o.jogo ? '&jogo=' + o.jogo : '') + '&id=' + R.uid + '&_=' + Date.now();
  function localBoard() { try { const r = JSON.parse(ls.get('board') || '[]'); return Array.isArray(r) ? r.filter(e => e && typeof e.n === 'string' && isFinite(e.s)) : []; } catch (e) { return []; } }
  function showLocal() { const b = localBoard().sort((a, b) => b.s - a.s).slice(0, 300); R.rows = b.map(e => ({ n: e.n, s: e.s, me: e.n === R.name })); }
  /* a última lista vista fica guardada: o ranking abre na hora e atualiza por trás */
  function keep() { try { ls.set('rows', JSON.stringify((R.rows || []).slice(0, 200))); } catch (e) {} }
  function kept() { try { const r = JSON.parse(ls.get('rows') || 'null'); return Array.isArray(r) ? r.filter(e => e && typeof e.n === 'string' && isFinite(e.s)).map(e => ({ n: e.n, s: e.s, me: !!e.me })) : null; } catch (e) { return null; } }
  function call(q) {
    const ctl = typeof AbortController === 'function' ? new AbortController() : null, tm = setTimeout(() => { if (ctl) ctl.abort(); }, 12000);
    return fetch(o.url + '?' + q + tail(), { signal: ctl ? ctl.signal : undefined }).then(r => r.json()).then(j => {
      clearTimeout(tm);
      if (!j || j.ok === false || !Array.isArray(j.rows)) throw new Error('resp');
      R.rows = j.rows.map(v => ({ n: R.clean(v.n) || 'ANÔNIMO', s: Math.max(0, Math.floor(Number(v.s) || 0)), me: !!v.me }));
      R.state = 'live'; keep(); return j;
    }).catch(e => { clearTimeout(tm); R.state = 'offline'; if (!R.rows) showLocal(); throw e; });
  }
  R.init = function () {
    R.uid = uid(); R.name = ls.get('name') || ''; R.best = parseInt(ls.get('best') || '0', 10) || 0;
    if (R.web) { R.rows = kept(); R.state = 'loading'; setTimeout(() => R.refresh(), 250); } else { R.state = 'local'; showLocal(); }
  };
  R.setBest = function (p) { if (p > R.best) { R.best = p; ls.set('best', String(p)); } };
  R.start = function () {
    if (!R.web) return; tokGame++; R.tok = ''; const g = tokGame;
    const get = retry => fetch(o.url + '?a=start' + tail()).then(r => r.json()).then(j => {
      if (!j || !j.ok || !j.k) throw new Error('tok'); if (g === tokGame) R.tok = j.k;
    }).catch(() => { if (!retry) setTimeout(() => { if (g === tokGame && !R.tok) get(true); }, 2000); });
    get(false);
  };
  R.refresh = function () {
    if (!R.web) { showLocal(); return Promise.resolve(); }
    const n = Date.now(); if (n - lastRefresh < 15000 && R.state === 'live') return Promise.resolve(); lastRefresh = n;
    R.state = 'loading';
    return call('a=top').catch(() => {});
  };
  R.save = function (raw, score) {
    const name = R.clean(raw) || 'JOGADOR'; R.name = name; ls.set('name', name);
    score = Math.max(0, Math.floor(score));
    const b = localBoard(), ex = b.find(e => e.n === name);
    if (ex) { if (score > ex.s) ex.s = score; } else b.push({ n: name, s: score });
    b.sort((a, c) => c.s - a.s); ls.set('board', JSON.stringify(b.slice(0, 300)));
    if (!R.web) { showLocal(); return Promise.resolve(); }
    /* a linha do jogador entra na lista na hora; a resposta do servidor confirma depois */
    const rows = (R.rows || []).slice(), mine = rows.find(r => r.me);
    if (mine) { mine.n = name; if (score > mine.s) mine.s = score; } else rows.push({ n: name, s: score, me: true });
    R.rows = rows.sort((a, c) => c.s - a.s); R.state = 'saving'; keep();
    lastRefresh = Date.now();
    return call('a=save&n=' + encodeURIComponent(name) + '&s=' + score + (R.tok ? '&k=' + encodeURIComponent(R.tok) : '')).catch(() => {});
  };
  return R;
}

/* ===== Som: Web Audio sintetizado, liberado no primeiro toque ===== */
function makeAudio(key) {
  const A = { on: true };
  let ac = null, master = null, bus = null, delayN = null;
  try { if (localStorage.getItem(key) === '0') A.on = false; } catch (e) {}
  A.save = () => { try { localStorage.setItem(key, A.on ? '1' : '0'); } catch (e) {} };
  A.init = function () {
    try {
      if (!ac) {
        const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
        ac = new AC(); master = ac.createGain(); master.gain.value = 0.55; master.connect(ac.destination);
        bus = ac.createGain(); bus.gain.value = 0.9; bus.connect(master);
        delayN = ac.createDelay(1.0); delayN.delayTime.value = 0.24;
        const fb = ac.createGain(); fb.gain.value = 0.28; const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2000;
        delayN.connect(lp); lp.connect(fb); fb.connect(delayN); lp.connect(master);
        const b = ac.createBuffer(1, 1, 22050), s = ac.createBufferSource(); s.buffer = b; s.connect(ac.destination); s.start(0);
      }
      if (ac.state !== 'running') ac.resume();
    } catch (e) {}
  };
  A.voice = function (o) {
    if (!ac || !A.on) return;
    try {
      const t = ac.currentTime + (o.at || 0), d = o.dur, os = ac.createOscillator(), g = ac.createGain();
      os.type = o.type || 'sine'; os.frequency.setValueAtTime(o.f1, t);
      if (o.f2) os.frequency.exponentialRampToValueAtTime(Math.max(20, o.f2), t + d);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(o.vol, t + (o.atk || 0.008)); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
      os.connect(g); g.connect(bus);
      if (o.send) { const s = ac.createGain(); s.gain.value = o.send; g.connect(s); s.connect(delayN); }
      os.start(t); os.stop(t + d + 0.05);
    } catch (e) {}
  };
  A.noise = function (o) {
    if (!ac || !A.on) return;
    try {
      const t = ac.currentTime + (o.at || 0), n = Math.floor(ac.sampleRate * o.dur), b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0);
      for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
      const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
      s.buffer = b; f.type = o.ft || 'lowpass'; f.frequency.value = o.freq || 1200; g.gain.value = o.vol;
      s.connect(f); f.connect(g); g.connect(bus); s.start(t);
    } catch (e) {}
  };
  A.ui = () => A.voice({ type: 'sine', f1: 660, f2: 880, dur: 0.06, vol: 0.08 });
  A.record = () => [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => A.voice({ type: 'sine', f1: f, dur: 0.42, vol: 0.14, at: i * 0.1, send: 0.4 }));
  return A;
}

window.VJ = { create(cfg) {
  const audio = makeAudio(cfg.rank.prefix + 'snd');
  /* cfg.modes: cada modo tem o próprio recorde e o próprio ranking. O modo `ranked` usa cfg.rank;
     os outros usam o placar online de `rank: { url, jogo }` ou, sem isso, um ranking guardado neste aparelho. */
  const modes = cfg.modes || null, ranks = {}, mainRank = makeRank(cfg.rank);
  let mode = null;
  if (modes) {
    modes.forEach(m => { ranks[m.id] = m.ranked ? mainRank : makeRank({ url: (m.rank && m.rank.url) || '', jogo: m.rank && m.rank.jogo, prefix: cfg.rank.prefix + m.id + '_', uidKey: cfg.rank.uidKey }); });
    try { mode = localStorage.getItem(cfg.rank.prefix + 'modo'); } catch (e) {}
    if (!ranks[mode]) mode = modes[0].id;
  }
  let Rank = modes ? ranks[mode] : mainRank, view = mode;
  const modeOf = id => modes.find(m => m.id === id);
  const seg = cls => '<div class="vj-seg ' + cls + '" role="radiogroup" aria-label="Modo de jogo">' + modes.map(m => '<button type="button" role="radio" data-m="' + m.id + '">' + esc(m.label) + '</button>').join('') + '</div>';
  const unit = n => n === 1 ? cfg.unit[0] : cfg.unit[1];
  document.documentElement.style.setProperty('--accent', cfg.accent);

  /* ----- marcação ----- */
  const IC = {
    rank: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 20v-8M12 20V4M19 20v-5" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round"/></svg>',
    home: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 11.5 12 4l8 7.5M6.5 10v9.5h11V10" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    snd: '<svg viewBox="0 0 24 24" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M4.5 9.75h3l4.5-3.75v12l-4.5-3.75h-3z"/><path class="on" d="M15.5 9.2a4.2 4.2 0 0 1 0 5.6M18.2 6.8a8 8 0 0 1 0 10.4"/><path class="off" d="m16 9.7 4.6 4.6m0-4.6L16 14.3"/></g></svg>',
  };
  const T_RANK = '<button type="button" class="vj-tool vj-openrank">' + IC.rank + '<span>Ranking</span></button>';
  const T_SND = '<button type="button" class="vj-tool vj-ico vj-snd">' + IC.snd + '</button>';
  const frame = el('div', 'vj-frame');
  frame.innerHTML =
    '<canvas class="vj-canvas"></canvas><div class="vj-fx"></div>' +
    '<div class="vj-hud"><div class="vj-score" role="status" aria-live="off">0</div><div class="vj-best"></div>' +
    '<button type="button" class="vj-pausebtn" aria-label="Pausar"><svg viewBox="0 0 16 16" aria-hidden="true"><rect x="3" y="2" width="3.4" height="12" rx="1.2" fill="currentColor"/><rect x="9.6" y="2" width="3.4" height="12" rx="1.2" fill="currentColor"/></svg></button></div>' +
    '<div class="vj-hint"></div>' +
    '<section class="vj-scr vj-start on" aria-label="Início"><div class="vj-top"><div class="vj-kicker">Vetor Jogos</div><h1>' + esc(cfg.title) + '</h1><p class="vj-tag">' + esc(cfg.tagline) + '</p></div>' +
    '<div class="vj-extra"></div>' +
    '<div class="vj-bottom">' + (modes ? '<div class="vj-modes">' + seg('vj-mseg') + '<div class="vj-mnote"></div></div>' : '') + '<div class="vj-rec"></div><button type="button" class="vj-go">Toque para começar</button>' +
    '<div class="vj-tools">' + T_RANK + T_SND + '</div>' +
    '<a class="vj-by" href="/">Vetor Solutions</a></div></section>' +
    '<section class="vj-scr vj-over" aria-label="Fim de jogo"><div class="vj-mid"><div class="vj-label"></div><div class="vj-final">0</div><div class="vj-unit"></div><div class="vj-msg"></div></div>' +
    '<div class="vj-bottom"><button type="button" class="vj-btn vj-again">Jogar de novo</button><div class="vj-tools">' + T_RANK + '<button type="button" class="vj-tool vj-ico vj-home" aria-label="Tela inicial">' + IC.home + '</button>' + T_SND + '</div></div></section>' +
    '<section class="vj-scr vj-pause" aria-label="Pausa"><div class="vj-mid"><div class="vj-label">Pausado</div><div class="vj-final vj-pscore">0</div><div class="vj-unit vj-punit"></div></div>' +
    '<div class="vj-bottom"><button type="button" class="vj-btn vj-resume">Continuar</button><div class="vj-tools"><button type="button" class="vj-tool vj-quit">' + IC.home + '<span>Sair</span></button>' + T_SND + '</div></div></section>' +
    '<div class="vj-veil"></div>' +
    '<div class="vj-sheet vj-rank" role="dialog" aria-label="Ranking"><h2>Ranking</h2>' + (modes ? seg('vj-rseg') : '') + '<p class="vj-sub"></p><ol class="vj-list"></ol><button type="button" class="vj-ghost vj-close">Fechar</button></div>' +
    '<div class="vj-sheet vj-name" role="dialog" aria-label="Novo recorde"><div class="vj-label rec">Novo recorde</div><div class="vj-final vj-nscore">0</div><div class="vj-unit vj-nunit"></div>' +
    '<div class="vj-field"><input id="vj-nm" aria-label="Seu nome no ranking" maxlength="12" autocomplete="off" autocapitalize="characters" autocorrect="off" spellcheck="false" enterkeyhint="done" placeholder="SEU NOME"></div>' +
    '<button type="button" class="vj-btn vj-save">Salvar</button><button type="button" class="vj-skip">Agora não</button><p class="vj-note"></p></div>';
  const probe = el('div', 'vj-probe');
  document.body.append(frame, probe);
  const $ = s => frame.querySelector(s), $$ = s => Array.from(frame.querySelectorAll(s));
  const canvas = $('.vj-canvas'), ctx = canvas.getContext('2d', { alpha: false });
  const hud = $('.vj-hud'), scoreEl = $('.vj-score'), bestEl = $('.vj-best'), hintEl = $('.vj-hint');
  const scr = { start: $('.vj-start'), over: $('.vj-over'), pause: $('.vj-pause') };
  const veil = $('.vj-veil'), rankSheet = $('.vj-rank'), nameSheet = $('.vj-name'), nmEl = $('#vj-nm');

  const vj = { state: 'start', score: 0, canvas, ctx, w: 300, h: 600, dpr: 1, safeT: 0, safeB: 0, audio, get rank() { return Rank; }, mode, extra: $('.vj-extra'), sheet: null, t: 0 };
  let overReady = 0, overTimer = 0, askTimer = 0, last = 0, saving = false, armed = false;
  try { vj.calm = matchMedia('(prefers-reduced-motion:reduce)').matches; } catch (e) { vj.calm = false; }

  function show(name) { for (const k in scr) { const on = k === name; scr[k].classList.toggle('on', on); scr[k].inert = !on; } }
  function sndLabel() { $$('.vj-snd').forEach(b => { b.classList.toggle('muted', !audio.on); b.setAttribute('aria-label', audio.on ? 'Som ligado' : 'Som desligado'); b.setAttribute('aria-pressed', audio.on ? 'true' : 'false'); }); }
  /* cfg.best, quando existe, troca o recorde mostrado (modo de jogo que não vale ranking) */
  const bestNow = () => { const b = cfg.best ? cfg.best() : null; return b == null ? Rank.best : b; };
  function bestLabel() { const b = bestNow(); bestEl.textContent = b > 0 ? 'Recorde ' + b : ''; $('.vj-rec').textContent = b > 0 ? 'Recorde ' + b : ''; }
  vj.refreshBest = bestLabel;
  function segSync() {
    if (!modes) return;
    $$('.vj-mseg button').forEach(b => b.setAttribute('aria-checked', b.dataset.m === mode ? 'true' : 'false'));
    $$('.vj-rseg button').forEach(b => b.setAttribute('aria-checked', b.dataset.m === view ? 'true' : 'false'));
    $('.vj-mnote').textContent = modeOf(mode).note || '';
  }
  function setMode(id) {
    if (!ranks[id] || vj.state !== 'start') return;
    mode = vj.mode = view = id; Rank = ranks[id];
    try { localStorage.setItem(cfg.rank.prefix + 'modo', id); } catch (e) {}
    segSync(); bestLabel(); if (cfg.onMode) cfg.onMode(id);
  }

  vj.setScore = function (n) {
    vj.score = n; scoreEl.textContent = n;
    scoreEl.classList.remove('pop'); void scoreEl.offsetWidth; scoreEl.classList.add('pop');
  };
  vj.hint = function (text) { if (text) hintEl.textContent = text; hintEl.classList.toggle('on', !!text); };
  vj.haptic = function (p) { try { if (navigator.vibrate) navigator.vibrate(p); } catch (e) {} };

  vj.start = function () {
    audio.init(); audio.ui();
    clearTimeout(overTimer); clearTimeout(askTimer); closeSheet();
    vj.state = 'play'; vj.score = 0; scoreEl.textContent = '0'; bestLabel();
    show(null); hud.classList.add('on'); vj.hint(null);
    Rank.start(); last = 0;
    cfg.onStart();
  };
  vj.pause = function () {
    if (armed) { armed = false; vj.hint(null); show('pause'); hud.classList.remove('on'); return; }
    if (vj.state !== 'play') return;
    vj.state = 'pause'; $('.vj-pscore').textContent = vj.score; $('.vj-punit').textContent = unit(vj.score);
    show('pause'); hud.classList.remove('on'); if (cfg.onPause) cfg.onPause();
  };
  /* com cfg.resumeTap a cena volta congelada e só anda no primeiro toque (que já vale como jogada) */
  function go() { armed = false; vj.state = 'play'; show(null); hud.classList.add('on'); vj.hint(null); last = 0; audio.init(); if (cfg.onResume) cfg.onResume(); }
  vj.resume = function () {
    if (vj.state !== 'pause' || armed) return;
    if (!cfg.resumeTap) { go(); return; }
    armed = true; show(null); hud.classList.add('on'); audio.init(); vj.hint(matchMedia('(pointer:coarse)').matches ? 'Toque para continuar' : 'Clique ou aperte espaço para continuar');
  };
  canvas.addEventListener('pointerdown', () => { if (armed) go(); });
  vj.home = function () {
    clearTimeout(overTimer); clearTimeout(askTimer); closeSheet();
    armed = false; vj.state = 'start'; hud.classList.remove('on'); vj.hint(null); bestLabel(); show('start'); if (cfg.onHome) cfg.onHome();
  };
  /* fim da partida: o jogo anima a queda e a casca mostra o resultado depois de `delay` ms */
  vj.over = function (score, o) {
    o = o || {}; vj.state = 'over'; vj.score = score; hud.classList.remove('on'); vj.hint(null);
    /* o.casual: partida fora do ranking; o jogo informa se foi recorde (o.rec) e qual é o recorde do modo (o.best) */
    const casual = !!o.casual, rec = casual ? !!o.rec : score > 0 && score > Rank.best; if (rec && !casual) Rank.setBest(score);
    const tag = o.tag || (modes ? 'modo ' + modeOf(mode).label.toLowerCase() : '');
    overReady = Infinity;
    overTimer = setTimeout(() => {
      const lb = $('.vj-over .vj-label'); lb.textContent = rec ? 'Novo recorde' : 'Fim de jogo'; lb.classList.toggle('rec', rec);
      $('.vj-over .vj-final').textContent = score;
      $('.vj-over .vj-unit').textContent = unit(score) + (rec ? '' : ' · recorde ' + (casual ? o.best : Rank.best)) + (tag ? ' · ' + tag : '');
      $('.vj-msg').textContent = o.msg || '';
      show('over'); overReady = performance.now() + 450;
      if (rec) { audio.record(); if (!casual) askTimer = setTimeout(askName, 900); }
    }, o.delay == null ? 900 : o.delay);
  };

  /* ----- folhas ----- */
  function openSheet(s) { vj.sheet = s; frame.classList.toggle('naming', s === nameSheet); s.style.transform = ''; lift(); veil.classList.add('on'); s.classList.add('on'); rankSheet.inert = s !== rankSheet; nameSheet.inert = s !== nameSheet; }
  function closeSheet() { if (!vj.sheet) return; frame.classList.remove('naming'); vj.sheet.style.transform = ''; vj.sheet.classList.remove('on'); veil.classList.remove('on'); vj.sheet = null; rankSheet.inert = nameSheet.inert = true; try { nmEl.blur(); } catch (e) {} }
  /* a folha de nome sobe junto com o teclado do celular */
  function lift() { const vv = window.visualViewport; nameSheet.style.bottom = vv ? Math.max(0, Math.round(window.innerHeight - vv.height - vv.offsetTop)) + 'px' : ''; }
  if (window.visualViewport) { window.visualViewport.addEventListener('resize', lift); window.visualViewport.addEventListener('scroll', lift); }
  /* as folhas descem com o dedo: fecham passando de 90 px ou num gesto rápido */
  [rankSheet, nameSheet].forEach(sh => {
    let d = null;
    sh.addEventListener('pointerdown', e => { if (vj.sheet !== sh || e.target.closest('button,input')) return; const li = e.target.closest('.vj-list'); if (li && li.scrollTop > 0) return; d = { y: e.clientY, t: performance.now(), dy: 0, on: false }; });
    sh.addEventListener('pointermove', e => {
      if (!d) return; d.dy = e.clientY - d.y;
      if (!d.on) { if (d.dy > 8) { d.on = true; sh.style.transition = veil.style.transition = 'none'; try { sh.setPointerCapture(e.pointerId); } catch (x) {} } else if (d.dy < -8) { d = null; return; } else return; }
      sh.style.transform = 'translateY(' + Math.max(0, d.dy) + 'px)'; veil.style.opacity = String(clamp(1 - d.dy / (sh.offsetHeight || 400), 0, 1));
    });
    const end = () => { if (!d) return; const close = d.on && (d.dy > 90 || d.dy / Math.max(1, performance.now() - d.t) > 0.5); sh.style.transition = veil.style.transition = ''; sh.style.transform = ''; veil.style.opacity = ''; d = null; if (close) closeSheet(); };
    sh.addEventListener('pointerup', end); sh.addEventListener('pointercancel', end);
  });
  function renderRank(toMe) {
    const R = modes ? ranks[view] : Rank, rows = R.rows, st = R.state, list = $('.vj-list'), n = rows && rows.length ? ' · ' + rows.length : '';
    $('.vj-sub').textContent = st === 'local' ? 'Neste aparelho' + n : !rows ? 'Carregando…' : st === 'offline' ? 'Sem conexão · última lista' : st === 'loading' ? 'Atualizando…' : st === 'saving' ? 'Salvando…' : 'Todos os jogadores' + n;
    if (!rows) { list.innerHTML = '<li class="vj-empty">Carregando…</li>'; return; }
    if (!rows.length) { list.innerHTML = '<li class="vj-empty">Ninguém pontuou ainda.<br>O primeiro lugar está vago.</li>'; return; }
    /* só redesenha quando a lista muda, para não perder a rolagem numa atualização */
    const sig = (modes ? view : '') + '|' + rows.map(r => r.n + ':' + r.s + (r.me ? '*' : '')).join(',');
    if (sig === list.dataset.sig && !toMe) return; list.dataset.sig = sig; const keepY = list.scrollTop;
    list.innerHTML = rows.map((r, i) => '<li' + (r.me ? ' class="me"' : '') + '><span class="p">' + (i + 1) + '</span><span class="n">' + esc(r.n) + '</span><span class="s">' + esc(r.s) + '</span></li>').join('');
    const me = toMe ? list.querySelector('.me') : null; list.scrollTop = me ? Math.max(0, me.offsetTop - list.offsetTop - list.clientHeight / 2 + 26) : toMe ? 0 : keepY;
  }
  function freshen() { const R = modes ? ranks[view] : Rank, p = R.refresh(); if (p && p.then) p.then(() => { if (vj.sheet === rankSheet) renderRank(); }); }
  function openRank() { audio.ui(); if (modes) { view = mode; segSync(); } renderRank(true); openSheet(rankSheet); freshen(); }
  function askName() {
    if (vj.state !== 'over') return;
    $('.vj-nscore').textContent = vj.score; $('.vj-nunit').textContent = unit(vj.score); nmEl.value = Rank.name || mainRank.name;
    $('.vj-note').textContent = ''; openSheet(nameSheet);
  }
  /* salvar não espera a rede: a lista abre já com o nome e a confirmação chega depois */
  function saveName() {
    if (saving) return; saving = true; const R = Rank, score = vj.score;
    const place = () => { const i = (R.rows || []).findIndex(r => r.me); if (i >= 0 && vj.state === 'over' && vj.score === score) $('.vj-over .vj-unit').textContent = unit(score) + ' · ' + (i + 1) + 'º ' + (R.web ? 'no ranking' : 'neste aparelho'); };
    const p = R.save(nmEl.value, score); if (!mainRank.name) mainRank.name = R.name;
    if (modes) { view = mode; segSync(); }
    closeSheet(); renderRank(true); openSheet(rankSheet); place();
    p.then(() => { saving = false; place(); if (vj.sheet === rankSheet) renderRank(true); }, () => { saving = false; });
  }

  /* ----- entrada da casca ----- */
  const tap = (sel, fn) => $$(sel).forEach(b => b.addEventListener('click', e => { e.stopPropagation(); fn(e); }));
  scr.start.addEventListener('click', e => { if (e.target.closest('.vj-tools,.vj-extra,.vj-by,.vj-modes')) return; if (vj.state === 'start' && !vj.sheet) vj.start(); });
  tap('.vj-again', () => { if (performance.now() >= overReady) vj.start(); });
  tap('.vj-home', () => { audio.ui(); vj.home(); });
  tap('.vj-quit', () => { audio.ui(); vj.home(); });
  tap('.vj-resume', () => vj.resume());
  tap('.vj-pausebtn', () => vj.pause());
  tap('.vj-openrank', openRank);
  tap('.vj-close', () => { audio.ui(); closeSheet(); });
  tap('.vj-snd', () => { audio.on = !audio.on; audio.save(); audio.init(); if (audio.on) audio.ui(); sndLabel(); });
  tap('.vj-save', saveName);
  tap('.vj-mseg button', e => { audio.init(); audio.ui(); setMode(e.currentTarget.dataset.m); });
  tap('.vj-rseg button', e => { audio.ui(); view = e.currentTarget.dataset.m; segSync(); renderRank(true); freshen(); });
  tap('.vj-skip', closeSheet);
  veil.addEventListener('click', () => { if (vj.sheet === rankSheet) closeSheet(); });
  nmEl.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') { e.preventDefault(); saveName(); } });
  document.addEventListener('keydown', e => {
    if (e.target === nmEl) return;
    const k = e.key;
    if (vj.sheet) { if (k === 'Escape' || ((k === 'Enter' || k === ' ') && vj.sheet === rankSheet && e.target.tagName !== 'BUTTON')) { e.preventDefault(); closeSheet(); } return; }
    if (k === 'm' || k === 'M') { audio.on = !audio.on; audio.save(); sndLabel(); return; }
    if (vj.state === 'play') { if (k === 'Escape' || k === 'p' || k === 'P') { e.preventDefault(); vj.pause(); } return; }
    if (e.target.tagName === 'BUTTON' && (k === 'Enter' || k === ' ')) return;
    if (armed) { if (k === 'Escape' || k === 'p' || k === 'P') { e.preventDefault(); vj.pause(); } else if (k === 'Enter' || k === ' ' || /^(Arrow|Key[WASD])/.test(e.code || '')) { e.preventDefault(); go(); } return; }
    if (vj.state === 'pause') { if (k === 'Escape' || k === 'p' || k === 'P' || k === 'Enter' || k === ' ') { e.preventDefault(); vj.resume(); } return; }
    if (k === 'r' || k === 'R') { openRank(); return; }
    if (k === 'Enter' || k === ' ') {
      e.preventDefault(); if (e.repeat) return;
      if (vj.state === 'start' || (vj.state === 'over' && performance.now() >= overReady)) vj.start();
    }
  });
  const inScroll = e => e.target && e.target.closest && e.target.closest('.vj-list,.vj-field');
  document.addEventListener('touchmove', e => { if (!inScroll(e) && e.cancelable) e.preventDefault(); }, { passive: false });
  ['gesturestart', 'gesturechange', 'gestureend', 'dblclick', 'contextmenu', 'selectstart', 'dragstart'].forEach(n => document.addEventListener(n, e => { if (!inScroll(e)) e.preventDefault(); }));
  window.addEventListener('pointerdown', () => audio.init(), { passive: true });
  document.addEventListener('visibilitychange', () => { if (document.hidden) vj.pause(); last = 0; });
  window.addEventListener('blur', () => vj.pause());
  window.addEventListener('pagehide', () => vj.pause());

  /* ----- tamanho e laço ----- */
  function resize() {
    const w = frame.clientWidth, h = frame.clientHeight; if (!w || !h) return;
    const dpr = clamp(window.devicePixelRatio || 1, 1, 2.5);
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    try { const cs = getComputedStyle(probe); vj.safeT = parseFloat(cs.paddingTop) || 0; vj.safeB = parseFloat(cs.paddingBottom) || 0; } catch (e) {}
    /* faixa livre da tela inicial, entre o texto de cima e os controles de baixo */
    const ex = vj.extra, lo = ex.childElementCount ? ex : $('.vj-start .vj-bottom'), tp = $('.vj-top');
    vj.free = { top: tp.offsetTop + tp.offsetHeight, bottom: lo.offsetTop };
    vj.w = w; vj.h = h; vj.dpr = dpr; cfg.resize(w, h);
  }
  window.addEventListener('resize', resize);
  window.addEventListener('orientationchange', () => setTimeout(resize, 150));
  function loop(ts) {
    requestAnimationFrame(loop);
    let dt = (ts - last) / 1000; if (!last || !(dt > 0) || dt > 0.25) dt = 1 / 60; last = ts; if (dt > 0.05) dt = 0.05;
    if (vj.state !== 'pause') { vj.t += dt; cfg.update(dt); }
    ctx.setTransform(vj.dpr, 0, 0, vj.dpr, 0, 0);
    cfg.draw(ctx);
  }

  if (modes) { const seen = []; modes.forEach(m => { const r = ranks[m.id]; if (seen.indexOf(r) < 0) { seen.push(r); r.init(); } }); segSync(); } else Rank.init();
  sndLabel(); bestLabel(); show('start'); rankSheet.inert = nameSheet.inert = true;
  resize();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(resize);
  requestAnimationFrame(loop);
  /* instalável: o service worker só guarda cópia para abrir sem rede */
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || /[?&]sw\b/.test(location.search))) {
    window.addEventListener('load', () => { navigator.serviceWorker.register('./sw.js').catch(() => {}); });
  }
  return vj;
} };
window.VJ.util = {
  clamp, lerp: (a, b, t) => a + (b - a) * t,
  easeOut: t => 1 - Math.pow(1 - clamp(t, 0, 1), 3),
  easeOutBack: t => { const c = 1.70158; t = clamp(t, 0, 1); return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); },
  hash(n) { n = n | 0; n = (n ^ 61) ^ (n >>> 16); n = (n + (n << 3)) | 0; n = n ^ (n >>> 4); n = Math.imul(n, 0x27d4eb2d); n = n ^ (n >>> 15); return n >>> 0; },
  hex: s => [parseInt(s.slice(1, 3), 16), parseInt(s.slice(3, 5), 16), parseInt(s.slice(5, 7), 16)],
  mix: (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t],
  rgb: (c, al) => al === undefined ? 'rgb(' + (c[0] | 0) + ',' + (c[1] | 0) + ',' + (c[2] | 0) + ')' : 'rgba(' + (c[0] | 0) + ',' + (c[1] | 0) + ',' + (c[2] | 0) + ',' + al + ')',
  rr(ctx, x, y, w, h, r) { r = Math.max(0, Math.min(r, w / 2, h / 2)); ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); },
};
})();
