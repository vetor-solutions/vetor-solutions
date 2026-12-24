// app/app.js — Interface Vetor v4.0 (Robustez):
// - Correções revisão v3.5: P1-4 (fidelidade agulha/estroboscópio/histerese), P1-5 (Guiada sem flash vermelho, Pular honesto e sincronia A4/tol),
//   P1-8 (Retina devicePixelRatio + zero redraw ocioso no histórico + paisagem compacta), P2-9 (Wake Lock iOS retry + release em pausa);
// - Robustez v4.0: AudioWorklet com fallback AnalyserNode, seleção de microfone + devicechange, calibração do ambiente (2 s),
//   autoteste acústico, bateria baixa (modo ECO), atualização segura do SW e zero alocação no laço de áudio.

import { VERSAO } from './versao.js';
import {
  INSTRUMENTS,
  getInstrument,
  getTuning,
  buildInstrumentStrings,
  getFrequencyRange,
  freqToChromaticNote,
  splitNoteName,
  midiToFreq,
} from './instruments.js';
import {
  RECOMMENDED_BUFFER_SIZE,
  CLOSE_CENTS,
  cents,
  matchStringTarget,
  freqToNote,
  PitchTracker,
  AmbientCalibrator,
} from './pitch.js';
import {
  DEFAULT_SETTINGS,
  A4_MIN,
  A4_MAX,
  TOLERANCE_MIN,
  TOLERANCE_MAX,
  getSensitivityParams,
  loadSettings,
  saveSettings,
} from './settings.js';
import { Rastreador } from './rastreador.js';
import { AudioController, BatteryMonitor, describeMicError } from './audio-controller.js';
import {
  NeedlePhysics,
  StrobeEngine,
  CentsHistory,
  GuidedTuner,
  WakeLockManager,
  StableReading,
  triggerHaptic,
} from './experience.js';

function formatHz(val) {
  return val.toFixed(1).replace('.', ',');
}

function formatHzSigned(diff) {
  const rounded = Number(diff.toFixed(1));
  const sign = rounded > 0 ? '+' : '';
  return `${sign}${rounded.toFixed(1).replace('.', ',')} Hz`;
}

const NOMES_NOTA = { C: 'Dó', D: 'Ré', E: 'Mi', F: 'Fá', G: 'Sol', A: 'Lá', B: 'Si' };

function renderNoteMarkup(name, oct) {
  const { letter, accidental } = splitNoteName(name);
  const accHtml = accidental ? `<sup class="acc">${accidental}</sup>` : '';
  const octHtml = oct !== null && oct !== undefined ? `<sub>${oct}</sub>` : '';
  return `${letter}${accHtml}${octHtml}`;
}

function renderPegNoteLabel(name) {
  const { letter, accidental } = splitNoteName(name);
  return accidental ? `${letter}${accidental}` : letter;
}

// P2-2 CORRIGIDO: evita duplicação "Corda 5º par" / "5º par corda A2" em instrumentos em pares
function isPairLabel(label) {
  return typeof label === 'string' && /\bpar\b/i.test(label);
}

function formatStringAriaLabel(s) {
  const noteStr = `${s.name}${s.oct}`;
  return isPairLabel(s.label) ? `${s.label} ${noteStr}` : `${s.label} corda ${noteStr}`;
}

function formatStringTipLabel(s) {
  const pairInfo = s.pairHint ? ` · ${s.pairHint}` : '';
  return isPairLabel(s.label)
    ? `${s.label} (${s.name}${s.oct}${pairInfo}) travado`
    : `Corda ${s.label} (${s.name}${s.oct}${pairInfo}) travada`;
}

// P2-2 CORRIGIDO: converte acidentes ASCII/Unicode para leitura natural em pt-BR no leitor de tela
function formatNoteForSpeech(noteName, oct) {
  const { letter, accidental } = splitNoteName(noteName);
  const accWord = accidental === '♯' ? ' sustenido' : accidental === '♭' ? ' bemol' : '';
  const octStr = oct !== null && oct !== undefined ? ` ${oct}` : '';
  return `${letter}${accWord}${octStr}`;
}

export function initTunerApp(env = {}) {
  const doc = env.document ?? (typeof document !== 'undefined' ? document : null);
  const win = env.window ?? (typeof window !== 'undefined' ? window : null);
  const nav = env.navigator ?? (typeof navigator !== 'undefined' ? navigator : null);
  const storage = env.storage ?? (typeof localStorage !== 'undefined' ? localStorage : null);
  if (!doc) return null;

  const $ = (id) => doc.getElementById(id);
  const root = doc.documentElement;
  const raf = env.requestAnimationFrame ?? (win && win.requestAnimationFrame ? win.requestAnimationFrame.bind(win) : (fn) => setTimeout(() => fn(Date.now()), 16));
  const caf = env.cancelAnimationFrame ?? (win && win.cancelAnimationFrame ? win.cancelAnimationFrame.bind(win) : (id) => clearTimeout(id));

  // ---------- Estado inicial de ajustes, instrumento e cordas ----------
  let settings = loadSettings(storage);
  let currentInstrument = getInstrument(settings.instrument);
  let currentTuning = getTuning(settings.instrument, settings.tuning);
  let currentStrings = buildInstrumentStrings(settings.instrument, settings.tuning, settings.a4);

  // ---------- Versão única de versao.js no cantinho da tela ----------
  const verEl = $('verBadge');
  if (verEl) verEl.textContent = `v${VERSAO}`;
  const setVerEl = $('settingsVersion');
  if (setVerEl) setVerEl.textContent = `Afinaí v${VERSAO}`;
  const helpVerEl = $('helpVersion');
  if (helpVerEl) helpVerEl.textContent = `Afinaí v${VERSAO}`;

  // Preferência do sistema de movimento reduzido (acessibilidade v3.5)
  const motionMedia =
    win && win.matchMedia ? win.matchMedia('(prefers-reduced-motion: reduce)') : null;
  const isReducedMotion = () => Boolean(motionMedia && motionMedia.matches);

  // ---------- Tema claro / escuro ----------
  const darkMedia =
    win && win.matchMedia ? win.matchMedia('(prefers-color-scheme: dark)') : null;

  function resolveTheme(pref) {
    if (pref === 'light' || pref === 'dark') return pref;
    return darkMedia && darkMedia.matches ? 'dark' : 'light';
  }

  function applyTheme(pref) {
    const effective = resolveTheme(pref);
    if (root && root.setAttribute) {
      root.setAttribute('data-theme', effective);
    }
    const meta = $('themeColorMeta');
    if (meta && meta.setAttribute) {
      meta.setAttribute('content', effective === 'dark' ? '#111111' : '#f3eee2');
    }
    drawDial();
    highlight();
  }

  if (darkMedia && darkMedia.addEventListener) {
    darkMedia.addEventListener('change', () => {
      if (settings.theme === 'auto') applyTheme('auto');
    });
  }

  // ---------- Service Worker clássico com atualização segura (v4.0: só recarrega quando o usuário confirma) ----------
  let waitingWorker = null;
  let swRegistration = null;
  let userRequestedSwReload = false;
  let lastSwUpdateCheckMs = Date.now();

  function showSwUpdate(worker) {
    waitingWorker = worker;
    const banner = $('swUpdate');
    if (banner) banner.hidden = false;
  }

  const swReloadBtn = $('swReloadBtn');
  if (swReloadBtn) {
    swReloadBtn.onclick = () => {
      userRequestedSwReload = true;
      if (waitingWorker) {
        waitingWorker.postMessage({ type: 'SKIP_WAITING' });
      } else if (win && win.location) {
        win.location.reload();
      }
    };
  }

  function checkSwUpdateSafely() {
    if (!swRegistration || typeof swRegistration.update !== 'function') return;
    const now = Date.now();
    if (now - lastSwUpdateCheckMs < 300000) return;
    lastSwUpdateCheckMs = now;
    swRegistration.update().catch(() => {});
  }

  if (
    !env.skipServiceWorker &&
    nav &&
    'serviceWorker' in nav &&
    win &&
    win.location &&
    win.location.protocol !== 'file:'
  ) {
    nav.serviceWorker
      .register(`./sw.js?v=${VERSAO}`, { updateViaCache: 'none' })
      .then((reg) => {
        swRegistration = reg;
        if (reg.waiting) showSwUpdate(reg.waiting);
        reg.addEventListener('updatefound', () => {
          const nw = reg.installing;
          if (!nw) return;
          nw.addEventListener('statechange', () => {
            if (nw.state === 'installed' && nav.serviceWorker.controller) {
              showSwUpdate(nw);
            }
          });
        });
      })
      .catch((err) => {
        console.warn('Service Worker indisponível:', err && err.message ? err.message : err);
      });

    let refreshing = false;
    if (nav.serviceWorker.addEventListener) {
      nav.serviceWorker.addEventListener('controllerchange', () => {
        if (!userRequestedSwReload || refreshing) return;
        refreshing = true;
        win.location.reload();
      });
    }
  }

  // ---------- Geometria do mostrador em arco ----------
  const CX = 160;
  const CY = 176;
  const R = 138;
  const SPAN = 68; // ±50 cents -> ±68°

  const pt = (deg, r) => {
    const a = (deg * Math.PI) / 180;
    return [CX + r * Math.sin(a), CY - r * Math.cos(a)];
  };
  const c2deg = (c) => (Math.max(-50, Math.min(50, c)) / 50) * SPAN;

  function drawDial() {
    const arcsEl = $('arcs');
    const ticksEl = $('ticks');
    if (!arcsEl || !ticksEl) return;

    const tol = settings.toleranceCents;
    const closeLim = Math.max(tol + 6, CLOSE_CENTS);
    const dark = root && root.getAttribute && root.getAttribute('data-theme') === 'dark';

    const trackCol = dark ? 'rgba(255,255,255,0.08)' : 'rgba(20,20,20,0.08)';
    const okCol = dark ? '#34d399' : '#159957';
    const warnCol = dark ? '#f59e0b' : '#d97706';
    const badCol = '#db3833';
    const tickCol = dark ? 'rgba(255,255,255,0.24)' : 'rgba(20,20,20,0.22)';
    const labelCol = dark ? '#a3a3a8' : '#5c5c5c';

    const arc = (c1, c2, r, col, w, op) => {
      const [x1, y1] = pt(c2deg(c1), r);
      const [x2, y2] = pt(c2deg(c2), r);
      return `<path d="M${x1.toFixed(2)} ${y1.toFixed(2)} A${r} ${r} 0 0 1 ${x2.toFixed(2)} ${y2.toFixed(2)}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round" opacity="${op}"/>`;
    };

    let h = arc(-50, 50, R, trackCol, 14, 1);
    h += arc(-50, -closeLim, R, badCol, 4.5, 0.42) + arc(closeLim, 50, R, badCol, 4.5, 0.42);
    h += arc(-closeLim, -tol, R, warnCol, 4.5, 0.55) + arc(tol, closeLim, R, warnCol, 4.5, 0.55);
    h += `<g id="okArc">${arc(-tol, tol, R, okCol, 6.5, 0.95)}</g>`;
    arcsEl.innerHTML = h;

    let t = '';
    for (let c = -50; c <= 50; c += 5) {
      const big = c % 25 === 0;
      const [x1, y1] = pt(c2deg(c), R - (big ? 25 : 19));
      const [x2, y2] = pt(c2deg(c), R - 11);
      t += `<line x1="${x1.toFixed(2)}" y1="${y1.toFixed(2)}" x2="${x2.toFixed(2)}" y2="${y2.toFixed(2)}" stroke="${
        c === 0 ? okCol : tickCol
      }" stroke-width="${c === 0 ? 3 : big ? 2.2 : 1.4}" stroke-linecap="round"/>`;
      if (big && c !== 0) {
        const [xt, yt] = pt(c2deg(c), R + 19);
        t += `<text x="${xt.toFixed(2)}" y="${(yt + 4).toFixed(2)}" fill="${labelCol}" font-size="11" font-weight="600" font-family="Inter, sans-serif" text-anchor="middle">${
          c > 0 ? '+' : ''
        }${c}</text>`;
      }
    }
    const [xl, yl] = pt(-SPAN - 4, R + 18);
    const [xr, yr] = pt(SPAN + 4, R + 18);
    t += `<text x="${xl.toFixed(2)}" y="${(yl + 18).toFixed(2)}" fill="${labelCol}" font-size="18" font-weight="600" text-anchor="middle">♭</text>`;
    t += `<text x="${xr.toFixed(2)}" y="${(yr + 18).toFixed(2)}" fill="${labelCol}" font-size="18" font-weight="600" text-anchor="middle">♯</text>`;
    ticksEl.innerHTML = t;
  }

  // ---------- Mão do instrumento adaptável (4, 5 ou 6 cordas) ----------
  let pegBtns = [];

  function computeHeadLayout(count) {
    if (count === 4) {
      return {
        left: [1, 0],
        right: [2, 3],
        postYL: [92, 184],
        postYR: [92, 184],
      };
    }
    if (count === 5) {
      return {
        left: [2, 1, 0],
        right: [3, 4],
        postYL: [60, 138, 214],
        postYR: [96, 178],
      };
    }
    return {
      left: [2, 1, 0],
      right: [3, 4, 5],
      postYL: [60, 138, 214],
      postYR: [60, 138, 214],
    };
  }

  function drawHead() {
    const pegsL = $('pegsL');
    const pegsR = $('pegsR');
    const postsEl = $('posts');
    const linesEl = $('lines');
    if (!pegsL || !pegsR || !postsEl || !linesEl) return;

    const count = currentStrings.length;
    const { left, right, postYL, postYR } = computeHeadLayout(count);
    const nutSpan = 64;
    const nutX = (i) => 34 + (count > 1 ? (i * nutSpan) / (count - 1) : nutSpan / 2);

    const isPairsLayout = currentInstrument.layout === 'head-5-pairs' || currentStrings.some((s) => Boolean(s.pairHint));
    let posts = '';
    let lines = '';
    [
      [left, 34, postYL],
      [right, 98, postYR],
    ].forEach(([ids, x, ys]) =>
      ids.forEach((si, k) => {
        const w = 1 + (count - 1 - si) * 0.25;
        posts += `<circle cx="${x}" cy="${ys[k]}" r="9" fill="#c9cdd6"/><circle cx="${x}" cy="${ys[k]}" r="4" fill="#5c5c5c"/>`;
        if (isPairsLayout) {
          // P2-4: renderiza par duplo de cordas na Viola Caipira e no Bandolim
          const nx = nutX(si);
          const wPair = Math.max(0.85, w * 0.62);
          lines += `<line class="str-line" id="sl${si}" x1="${(x - 1.4).toFixed(1)}" y1="${ys[k]}" x2="${(nx - 1.4).toFixed(1)}" y2="258" stroke="var(--str-idle)" stroke-width="${wPair.toFixed(2)}" opacity=".7"/>`;
          lines += `<line class="str-line" id="slb${si}" x1="${(x + 1.4).toFixed(1)}" y1="${ys[k]}" x2="${(nx + 1.4).toFixed(1)}" y2="258" stroke="var(--str-idle)" stroke-width="${(wPair * 0.85).toFixed(2)}" opacity=".6"/>`;
          lines += `<line class="str-line" id="sn${si}" x1="${(nx - 1.4).toFixed(1)}" y1="258" x2="${(nx - 1.4).toFixed(1)}" y2="296" stroke="var(--str-idle)" stroke-width="${wPair.toFixed(2)}" opacity=".7"/>`;
          lines += `<line class="str-line" id="snb${si}" x1="${(nx + 1.4).toFixed(1)}" y1="258" x2="${(nx + 1.4).toFixed(1)}" y2="296" stroke="var(--str-idle)" stroke-width="${(wPair * 0.85).toFixed(2)}" opacity=".6"/>`;
        } else {
          lines += `<line class="str-line" id="sl${si}" x1="${x}" y1="${ys[k]}" x2="${nutX(si).toFixed(1)}" y2="258" stroke="var(--str-idle)" stroke-width="${w.toFixed(2)}" opacity=".7"/>`;
          lines += `<line class="str-line" id="sn${si}" x1="${nutX(si).toFixed(1)}" y1="258" x2="${nutX(si).toFixed(1)}" y2="296" stroke="var(--str-idle)" stroke-width="${w.toFixed(2)}" opacity=".7"/>`;
        }
      })
    );
    postsEl.innerHTML = posts;
    linesEl.innerHTML = lines;

    pegsL.innerHTML = '';
    pegsR.innerHTML = '';
    pegBtns = new Array(count);

    [
      [left, pegsL],
      [right, pegsR],
    ].forEach(([ids, container]) =>
      ids.forEach((si) => {
        const s = currentStrings[si];
        const b = doc.createElement('button');
        b.type = 'button';
        b.className = 'peg';
        if (doneSet.has(si)) b.classList.add('done');
        else if (isHalfDonePair(si)) b.classList.add('done-half');
        if (locked === si) b.classList.add('locked');
        if (target === si) b.classList.add('target');
        b.setAttribute('aria-label', formatStringAriaLabel(s));
        b.innerHTML = `${renderPegNoteLabel(s.name)}<small>${s.label}</small>`;
        b.onclick = () => {
          if (guided.active) stopGuided();
          setLock(locked === si ? null : si);
        };
        container.appendChild(b);
        pegBtns[si] = b;
      })
    );
  }

  // ---------- Estado do afinador ----------
  const sensInit = getSensitivityParams(settings.sensitivity);
  const tracker =
    env.tracker ??
    new Rastreador({
      a4: settings.a4,
      mode: settings.mode,
      strings: currentStrings,
      preferFlats: settings.mode === 'chromatic' ? settings.chromaticFlats : currentTuning.preferFlats,
      holdMs: 1200,
      attackHoldMs: 25,
      medianSize: 3,
      snrGate: sensInit.snrGate,
      minRms: sensInit.minRms,
      minClarity: sensInit.minClarity,
      reuseResult: true,
    });

  let locked = null;
  let lockedOctavePref = 'auto'; // 'auto' | 'base' | 'octave' (Viola Caipira — P1-7)
  let target = null;
  let targetIsOctave = false;
  let lastChromaticNote = null;
  // P1-5 CORRIGIDO: preserva última nota/corda detectada mesmo após hold de 1,2s expirar para "Ouvir a nota"
  let lastRefStringIdx = null;
  let lastRefOctave = false;
  let lastRefChromaticNote = null;
  let lastShownNoteKey = '';
  let lastRenderedNoteKey = ''; // P1-7: reseta wasInTune ao mudar nota no Cromático ou bordão/requinta na Viola
  const doneSet = new Set();
  const doneSubSet = new Set(); // P1-7: rastreia bordão (:base) e corda fina (:oct) nos pares oitavados da Viola

  const stableReading = new StableReading();
  let wasInTune = false;
  let inTuneSinceMs = null;
  let tuneLockedVisual = false;
  let lastHapticMs = -Infinity;
  let outOfTuneStreak = 0;

  let lastSwitchTimes = [];
  let lastAutoString = null;

  // Motores de experiência v3.5 e robustez v4.0
  const needlePhysics = new NeedlePhysics();
  const strobeEngine = new StrobeEngine();
  const centsHistory = new CentsHistory(140, 4500);
  const guided = new GuidedTuner(currentStrings, { confirmHoldMs: 750 });
  const calibrator = new AmbientCalibrator({ durationMs: 2000 });
  const wakeLock = new WakeLockManager({
    navigator: nav,
    document: doc,
    onChange: () => updateWakeLockDesc(),
  });
  let lowPowerMode = false;
  let calibrating = false;
  let lastCalibration = null;
  let availableMics = [{ deviceId: 'default', label: 'Microfone padrão (automático)', isDefault: true }];
  let guidedGrace = null; // P1-5: ignora sustentação residual da corda recém-afinada ao avançar na Guiada
  let historyCanvasClean = false; // P1-8: suspende clearRect() quando o histórico está vazio em idle
  let lastCentsVal = null;
  let lastActiveSignal = false;
  let lastFrameMs = 0;
  let lastClockMs = 0;
  let pausedSinceMs = null;

  function currentClockMs() {
    if (lastClockMs > 0) return lastClockMs;
    if (win && win.performance && typeof win.performance.now === 'function') {
      return win.performance.now();
    }
    return 0;
  }

  function applyBatteryState(batStatus) {
    lowPowerMode = Boolean(batStatus && batStatus.lowBattery);
    const badge = $('batteryBadge');
    if (badge) badge.hidden = !lowPowerMode;
    updateWakeLockDesc();
  }

  const batteryMonitor =
    env.batteryMonitor ??
    new BatteryMonitor({
      navigator: nav,
      onChange: (st) => applyBatteryState(st),
    });
  if (batteryMonitor && typeof batteryMonitor.start === 'function') {
    batteryMonitor.start();
  }

  function isHalfDonePair(si) {
    const s = currentStrings[si];
    if (!s || !Number.isFinite(s.octaveF)) return false;
    const hasBase = doneSubSet.has(`${si}:base`);
    const hasOct = doneSubSet.has(`${si}:oct`);
    return (hasBase || hasOct) && !(hasBase && hasOct);
  }

  function syncPegDoneClasses(si) {
    const btn = pegBtns[si];
    if (!btn) return;
    btn.classList.toggle('done', doneSet.has(si));
    btn.classList.toggle('done-half', !doneSet.has(si) && isHalfDonePair(si));
  }

  function updateWakeLockDesc() {
    const el = $('wakeLockDesc');
    if (!el) return;
    const ecoHint = lowPowerMode ? ' (Bateria baixa: modo economia ativo)' : '';
    if (!wakeLock.isSupported()) {
      el.textContent = `Seu navegador não oferece bloqueio de tela — o app segue normal.${ecoHint}`;
    } else if (!settings.wakeLock) {
      el.textContent = `Desligado — a tela segue o tempo de bloqueio do aparelho.${ecoHint}`;
    } else if (wakeLock.isLocked()) {
      el.textContent = `Ativo — a tela permanece acesa enquanto você afina.${ecoHint}`;
    } else {
      el.textContent = `Impede o aparelho de apagar a tela enquanto você afina.${ecoHint}`;
    }
  }

  function updateHapticsDesc() {
    const el = $('hapticsDesc');
    if (!el) return;
    const supported = Boolean(nav && typeof nav.vibrate === 'function');
    el.textContent = supported
      ? 'Pulso curto quando a corda trava afinada'
      : 'Vibração indisponível neste navegador (o retorno visual segue ativo)';
  }

  // Memoização de DOM (P2-5 + painel de Modo Diagnóstico + v3.5)
  const domCache = {
    micState: '',
    micLabel: '',
    micLevelPct: '',
    micGatePct: '',
    micClipped: false,
    centsText: '',
    targetMetaText: '',
    statusText: '',
    statusHidden: true,
    stateColor: '',
    stateTxtColor: '',
    tipText: '',
    needleDeg: '',
    strobePx: '',
    chromaMidi: null,
    chromaFlats: null,
    diagLevel: '',
    diagRawFreq: '',
    diagClarity: '',
    diagWindow: '',
  };

  function isModalOpen() {
    const s = $('settingsView');
    const inst = $('instrumentView');
    const help = $('helpView');
    const start = $('start');
    const startOpen = Boolean(start && start.style && start.style.display !== 'none' && !audio.started);
    return Boolean((s && !s.hidden) || (inst && !inst.hidden) || (help && !help.hidden) || startOpen);
  }

  function syncAppInert() {
    const appEl = $('app');
    if (appEl) appEl.inert = isModalOpen();
  }

  // Leitor de tela com throttle ~1 s e silenciado quando modal está aberto (P2-3 / P0-1 relógio unificado)
  let lastSrMsg = '';
  let lastSrMs = -Infinity;
  function announceSr(msg, nowMs, { force = false } = {}) {
    if (isModalOpen()) return;
    if (!msg) return;
    const t = Number.isFinite(nowMs) ? nowMs : currentClockMs();
    if (t < lastSrMs || t - lastSrMs > 600000) {
      lastSrMs = -Infinity;
    }
    if (!force && msg === lastSrMsg && t - lastSrMs < 2500) return;
    if (!force && t - lastSrMs < 1000) return;
    lastSrMsg = msg;
    lastSrMs = t;
    const el = $('srStatus');
    if (el) el.textContent = msg;
  }

  function setTip(text) {
    if (domCache.tipText === text) return;
    domCache.tipText = text;
    const el = $('tipText');
    if (el) el.textContent = text;
  }

  function setTargetMeta(text) {
    if (domCache.targetMetaText === text) return;
    domCache.targetMetaText = text;
    const el = $('targetMeta');
    if (el) el.textContent = text;
  }

  function clearDoneMarks() {
    doneSet.clear();
    doneSubSet.clear();
    wasInTune = false;
    inTuneSinceMs = null;
    tuneLockedVisual = false;
    outOfTuneStreak = 0;
    const stageEl = $('tunerStage');
    if (stageEl) stageEl.classList.remove('locked-tune');
    pegBtns.forEach((b) => b && b.classList.remove('done', 'done-half'));
  }

  function syncPairSubUI() {
    const row = $('pairSubRow');
    if (!row) return;
    const s = locked !== null ? currentStrings[locked] : null;
    const show = Boolean(settings.mode === 'strings' && !guided.active && s && Number.isFinite(s.octaveF));
    row.hidden = !show;
    if (!show) return;
    doc.querySelectorAll('#pairSubGroup .seg-btn').forEach((btn) => {
      const active = btn.dataset.sub === lockedOctavePref;
      btn.classList.toggle('on', active);
      btn.setAttribute('aria-checked', active ? 'true' : 'false');
    });
  }

  function setLock(i, octavePref = 'auto') {
    if (settings.mode !== 'strings') return;
    const valid = i !== null && i !== undefined && i >= 0 && i < currentStrings.length ? i : null;
    const pref = valid !== null && (octavePref === 'base' || octavePref === 'octave') ? octavePref : 'auto';
    locked = valid;
    lockedOctavePref = pref;
    wasInTune = false;
    inTuneSinceMs = null;
    tuneLockedVisual = false;
    outOfTuneStreak = 0;
    lastRenderedNoteKey = '';
    const stageEl = $('tunerStage');
    if (stageEl) stageEl.classList.remove('locked-tune');
    tracker.setLockedString(valid, pref);

    const autoBtn = $('auto');
    if (autoBtn) {
      autoBtn.classList.toggle('on', valid === null && !guided.active);
      autoBtn.setAttribute('aria-pressed', valid === null && !guided.active ? 'true' : 'false');
    }
    pegBtns.forEach((b, j) => b && b.classList.toggle('locked', j === valid));
    syncPairSubUI();

    if (valid !== null) {
      target = valid;
      const s = currentStrings[valid];
      const useOct = pref === 'octave' && Number.isFinite(s.octaveF);
      targetIsOctave = useOct;
      lastRefStringIdx = valid;
      lastRefOctave = useOct;
      highlight();
      showTarget();
      const targetHz = useOct ? s.octaveF : s.f;
      const subTxt = useOct
        ? ` · corda fina ${s.name}${s.octaveOct ?? (s.oct + 1)}`
        : pref === 'base' && Number.isFinite(s.octaveF)
          ? ` · bordão ${s.name}${s.oct}`
          : s.pairHint
            ? ` · ${s.pairHint}`
            : '';
      if (!guided.active) {
        setTip(`${formatStringTipLabel(s)}. Toque novamente para soltar.`);
      }
      setTargetMeta(`Alvo ${formatHz(targetHz)} Hz · ${s.label}${subTxt}`);
    } else {
      targetIsOctave = false;
      setTip('Toque numa tarraxa para travar o afinador nessa corda.');
    }
  }

  // ---------- Afinação Guiada corda a corda (v3.5) ----------
  function syncGuidedUI({ announce = false, nowMs = currentClockMs() } = {}) {
    const btn = $('guidedBtn');
    const card = $('guidedCard');
    const promptEl = $('guidedPrompt');
    const badgeEl = $('guidedStepBadge');
    const progEl = $('guidedProgress');
    const progFill = $('guidedProgressFill');
    const holdFill = $('guidedHoldFill');
    const prevBtn = $('guidedPrev');
    const skipBtn = $('guidedSkip');
    const restartBtn = $('guidedRestart');

    const sum = guided.getSummary();
    if (btn) {
      btn.classList.toggle('on', sum.active);
      btn.setAttribute('aria-pressed', sum.active ? 'true' : 'false');
    }
    if (card) {
      card.hidden = !sum.active || settings.mode !== 'strings';
      card.classList.toggle('done', sum.completed);
    }
    if (!sum.active) {
      syncPairSubUI();
      return;
    }

    const total = Math.max(1, sum.total);
    const doneCount = sum.doneCount;
    const pct = `${((doneCount / total) * 100).toFixed(1)}%`;
    if (progEl) {
      progEl.setAttribute('aria-valuemax', String(total));
      progEl.setAttribute('aria-valuenow', String(doneCount));
    }
    if (progFill) progFill.style.width = pct;
    if (holdFill) holdFill.style.width = `${(sum.holdProgress * 100).toFixed(1)}%`;

    if (sum.completed) {
      if (promptEl) promptEl.textContent = '✓ Instrumento afinado!';
      if (badgeEl) badgeEl.textContent = `${total} de ${total}`;
      if (prevBtn) prevBtn.hidden = true;
      if (skipBtn) skipBtn.hidden = true;
      if (restartBtn) {
        restartBtn.hidden = false;
        restartBtn.textContent = 'Afinar de novo';
      }
      setTip('Todas as cordas passaram pela afinação guiada.');
      if (announce) announceSr('Instrumento afinado! Todas as cordas concluídas.', nowMs, { force: true });
    } else if (sum.hasPendingSkipped) {
      const rem = sum.pendingCount;
      const pendMsg = rem === 1 ? 'Falta 1 corda pulada' : `Faltam ${rem} cordas puladas`;
      if (promptEl) promptEl.textContent = pendMsg;
      if (badgeEl) badgeEl.textContent = `${doneCount} de ${total}`;
      if (prevBtn) {
        prevBtn.hidden = false;
        prevBtn.disabled = false;
      }
      if (skipBtn) skipBtn.hidden = true;
      if (restartBtn) {
        restartBtn.hidden = false;
        restartBtn.textContent = 'Afinar pendentes';
      }
      setTip('Algumas cordas foram puladas. Toque em Afinar pendentes para concluí-las.');
      if (announce) announceSr(`${pendMsg}. ${doneCount} de ${total} afinadas.`, nowMs, { force: true });
    } else if (sum.step) {
      if (promptEl) promptEl.textContent = sum.step.prompt;
      if (badgeEl) badgeEl.textContent = `${sum.index + 1} de ${total}`;
      if (prevBtn) {
        prevBtn.hidden = false;
        prevBtn.disabled = sum.index === 0;
      }
      if (skipBtn) skipBtn.hidden = false;
      if (restartBtn) restartBtn.hidden = true;
      setTip('Segure a nota no verde por um instante para avançar automaticamente.');
      if (announce) {
        announceSr(
          `${sum.step.prompt}. Passo ${sum.index + 1} de ${total}.`,
          nowMs,
          { force: true }
        );
      }
    }
    syncPairSubUI();
  }

  function applyGuidedStepLock(step, { announce = true, nowMs = currentClockMs() } = {}) {
    if (!step) {
      setLock(null);
      syncGuidedUI({ announce, nowMs });
      return;
    }
    setLock(step.stringIndex, step.octavePref);
    syncGuidedUI({ announce, nowMs });
  }

  function startGuided() {
    if (settings.mode !== 'strings') return;
    guidedGrace = null;
    clearDoneMarks();
    guided.setStrings(currentStrings);
    const step = guided.start();
    applyGuidedStepLock(step, { announce: true });
  }

  function stopGuided() {
    if (!guided.active) return;
    guidedGrace = null;
    guided.stop();
    setLock(null);
    syncGuidedUI({ announce: false });
  }

  const autoBtnEl = $('auto');
  if (autoBtnEl) {
    autoBtnEl.onclick = () => {
      if (guided.active) stopGuided();
      else setLock(null);
    };
  }
  const guidedBtnEl = $('guidedBtn');
  if (guidedBtnEl) {
    guidedBtnEl.onclick = () => {
      if (guided.active) stopGuided();
      else startGuided();
    };
  }
  const guidedPrevEl = $('guidedPrev');
  if (guidedPrevEl) {
    guidedPrevEl.onclick = () => {
      guidedGrace = null;
      const step = guided.prev();
      applyGuidedStepLock(step, { announce: true });
    };
  }
  const guidedSkipEl = $('guidedSkip');
  if (guidedSkipEl) {
    guidedSkipEl.onclick = () => {
      guidedGrace = null;
      const step = guided.next();
      applyGuidedStepLock(step, { announce: true });
    };
  }
  const guidedRestartEl = $('guidedRestart');
  if (guidedRestartEl) {
    guidedRestartEl.onclick = () => {
      guidedGrace = null;
      if (guided.hasPendingSkipped) {
        const step = guided.goToFirstPending();
        applyGuidedStepLock(step, { announce: true });
      } else {
        startGuided();
      }
    };
  }
  const guidedExitEl = $('guidedExit');
  if (guidedExitEl) {
    guidedExitEl.onclick = () => stopGuided();
  }

  doc.querySelectorAll('#pairSubGroup .seg-btn').forEach((btn) => {
    btn.onclick = () => {
      if (locked !== null) {
        setLock(locked, btn.dataset.sub);
      }
    };
  });

  function desenhaFios() {
    const cx = $('fios');
    if (!cx || !doc || !doc.createElement) return;
    const cromatico = settings.mode !== 'strings';
    const n = cromatico ? 6 : currentStrings.length;
    if (cx.childElementCount !== n) {
      cx.textContent = '';
      for (let j = 0; j < n; j++) cx.appendChild(doc.createElement('i'));
    }
    const fios = cx.children;
    for (let j = 0; j < n; j++) {
      fios[j].className = !cromatico && n - 1 - j === target ? 'on' : '';
    }
  }

  function highlight() {
    desenhaFios();
    if (settings.mode !== 'strings') return;
    pegBtns.forEach((b, j) => b && b.classList.toggle('target', j === target));
    for (let j = 0; j < currentStrings.length; j++) {
      ['sl', 'sn', 'slb', 'snb'].forEach((p) => {
        const el = $(p + j);
        if (!el) return;
        el.setAttribute('stroke', j === target ? 'var(--vetor-red)' : 'var(--str-idle)');
        el.setAttribute('opacity', j === target ? '1' : '.55');
      });
    }
  }

  function showNoteDisplay(name, oct) {
    const key = `${name || ''}:${oct ?? ''}`;
    if (key === lastShownNoteKey) return;
    lastShownNoteKey = key;
    const noteEl = $('note');
    if (!noteEl) return;
    const nomeEl = $('noteNome');
    if (!name) {
      noteEl.textContent = '–';
      if (nomeEl) nomeEl.textContent = '';
      return;
    }
    noteEl.innerHTML = renderNoteMarkup(name, oct);
    if (nomeEl) nomeEl.textContent = NOMES_NOTA[String(name).charAt(0)] ?? '';
  }

  function showTarget() {
    if (settings.mode === 'chromatic') {
      if (!lastChromaticNote) {
        showNoteDisplay(null, null);
      } else {
        showNoteDisplay(lastChromaticNote.name, lastChromaticNote.octave);
      }
      return;
    }
    if (target === null || !currentStrings[target]) {
      showNoteDisplay(null, null);
      return;
    }
    const s = currentStrings[target];
    const oct = targetIsOctave && Number.isFinite(s.octaveOct) ? s.octaveOct : s.oct;
    showNoteDisplay(s.name, oct);
  }

  function updateChromaStrip(midi) {
    const strip = $('chromaStrip');
    if (!strip) return;
    if (domCache.chromaMidi === midi && domCache.chromaFlats === settings.chromaticFlats) return;
    domCache.chromaMidi = midi;
    domCache.chromaFlats = settings.chromaticFlats;

    if (midi === null || midi === undefined) {
      strip.innerHTML = '<span class="chroma-note">–</span><span class="chroma-note">–</span><span class="chroma-note cur">–</span><span class="chroma-note">–</span><span class="chroma-note">–</span>';
      return;
    }
    let html = '';
    for (let d = -2; d <= 2; d++) {
      const m = midi + d;
      const n = freqToChromaticNote(midiToFreq(m, settings.a4), settings.a4, {
        preferFlats: settings.chromaticFlats,
      });
      html += `<span class="chroma-note${d === 0 ? ' cur' : ''}">${renderPegNoteLabel(n.name)}${n.octave}</span>`;
    }
    strip.innerHTML = html;
  }

  // Modo Diagnóstico v3.0: atualiza painel técnico com memoização (zero trabalho no DOM quando desligado)
  function updateDiagPanel(res) {
    if (!settings.diagnostic || !res) return;
    const dbStr = Number.isFinite(res.db) && res.db > -119 ? `${res.db.toFixed(1).replace('.', ',')} dB` : '−∞ dB';
    const nfStr = Number.isFinite(res.noiseDb) && res.noiseDb > -119 ? `${res.noiseDb.toFixed(0)} dB` : '–';
    const lvlText = `${dbStr} · piso ${nfStr}`;
    if (domCache.diagLevel !== lvlText) {
      domCache.diagLevel = lvlText;
      const el = $('diagLevel');
      if (el) el.textContent = lvlText;
    }

    const rawText = Number.isFinite(res.rawFreq)
      ? `${res.rawFreq.toFixed(2).replace('.', ',')} Hz`
      : '–';
    if (domCache.diagRawFreq !== rawText) {
      domCache.diagRawFreq = rawText;
      const el = $('diagRawFreq');
      if (el) el.textContent = rawText;
    }

    const clarPct = Math.round((res.clarity ?? 0) * 100);
    const confPct = Math.round((res.confidence ?? 0) * 100);
    const clarText = res.rawFreq ? `${clarPct}% · conf ${confPct}%` : '–';
    if (domCache.diagClarity !== clarText) {
      domCache.diagClarity = clarText;
      const el = $('diagClarity');
      if (el) el.textContent = clarText;
    }

    // P2-9 + v4.0: durante holding sem sinal novo exibe "segurando"; quando ativo inclui motor de captura (Worklet/Analyser) e ECO
    const winSamples = res.windowSize ?? RECOMMENDED_BUFFER_SIZE;
    const backendTag = audio && audio.captureBackend === 'worklet' ? ' · Worklet' : ' · Analyser';
    const ecoTag = lowPowerMode ? ' · ECO' : '';
    let winText;
    if (res.holding && !res.rawFreq) {
      winText = `${winSamples} smp · segurando`;
    } else {
      const method = res.estimators && res.estimators.method ? ` · ${res.estimators.method}` : '';
      const rampTag = res.isRamp ? ' · rampa' : '';
      winText = `${winSamples} smp${method}${rampTag}${backendTag}${ecoTag}`;
    }
    if (domCache.diagWindow !== winText) {
      domCache.diagWindow = winText;
      const el = $('diagWindow');
      if (el) el.textContent = winText;
    }
  }

  // ---------- Desenho leve do gráfico de histórico de cents (P1-8: devicePixelRatio + contraste AA) ----------
  let lastCanvasCssW = 0;
  let lastCanvasCssH = 0;
  let lastCanvasDpr = 0;

  function drawHistoryChart(nowMs) {
    if (!settings.history) return;
    const canvas = $('historyCanvas');
    if (!canvas || typeof canvas.getContext !== 'function') return;
    const ctx2d = canvas.getContext('2d');
    if (!ctx2d) return;

    const dpr = Math.max(1, Math.min(3, (win && Number(win.devicePixelRatio)) || 1));
    const cssW = canvas.clientWidth && canvas.clientWidth > 0 ? canvas.clientWidth : 380;
    const cssH = canvas.clientHeight && canvas.clientHeight > 0 ? canvas.clientHeight : 54;
    const targetW = Math.round(cssW * dpr);
    const targetH = Math.round(cssH * dpr);
    if (canvas.width !== targetW || canvas.height !== targetH || lastCanvasDpr !== dpr) {
      canvas.width = targetW;
      canvas.height = targetH;
      lastCanvasCssW = cssW;
      lastCanvasCssH = cssH;
      lastCanvasDpr = dpr;
    }
    if (typeof ctx2d.setTransform === 'function') {
      ctx2d.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    const w = lastCanvasCssW || cssW;
    const h = lastCanvasCssH || cssH;
    const dark = root && root.getAttribute && root.getAttribute('data-theme') === 'dark';
    const tol = settings.toleranceCents;

    ctx2d.clearRect(0, 0, w, h);

    const yForCents = (c) => h * 0.5 - (Math.max(-50, Math.min(50, c)) / 50) * (h * 0.44);
    const yTopTol = yForCents(tol);
    const yBotTol = yForCents(-tol);

    // Faixa verde de tolerância
    ctx2d.fillStyle = dark ? 'rgba(52, 211, 153, 0.14)' : 'rgba(21, 153, 87, 0.11)';
    ctx2d.fillRect(0, yTopTol, w, yBotTol - yTopTol);

    // Linha central 0 cents (P1-7: contraste AA >= 3.0:1 no claro e no escuro)
    ctx2d.strokeStyle = dark ? 'rgba(52, 211, 153, 0.72)' : 'rgba(14, 111, 61, 0.75)';
    ctx2d.lineWidth = 1.25;
    ctx2d.beginPath();
    ctx2d.moveTo(0, h * 0.5);
    ctx2d.lineTo(w, h * 0.5);
    ctx2d.stroke();

    // Curva de histórico colorida por segmento
    const colOk = dark ? '#34d399' : '#0e6f3d';
    const colWarn = dark ? '#fbbf24' : '#9a4d00';
    const colBad = dark ? '#ff6b66' : '#b82520';
    const colorOf = (st) => (st === 3 ? colOk : st === 2 ? colWarn : colBad);

    let prevX = null;
    let prevY = null;
    let prevSt = 0;
    let lastX = null;
    let lastY = null;
    let lastSt = 0;

    ctx2d.lineWidth = 2.2;
    ctx2d.lineCap = 'round';
    ctx2d.lineJoin = 'round';

    centsHistory.forEachVisible(nowMs, (normX, val, st) => {
      if (st === 0 || !Number.isFinite(val)) {
        prevX = null;
        prevY = null;
        prevSt = 0;
        return;
      }
      const x = normX * (w - 6) + 3;
      const y = yForCents(val);
      if (prevX !== null && prevSt !== 0) {
        ctx2d.strokeStyle = colorOf(st);
        ctx2d.beginPath();
        ctx2d.moveTo(prevX, prevY);
        ctx2d.lineTo(x, y);
        ctx2d.stroke();
      }
      prevX = x;
      prevY = y;
      prevSt = st;
      lastX = x;
      lastY = y;
      lastSt = st;
    });

    if (lastX !== null && lastSt !== 0) {
      ctx2d.fillStyle = colorOf(lastSt);
      ctx2d.beginPath();
      ctx2d.arc(lastX, lastY, 3.2, 0, Math.PI * 2);
      ctx2d.fill();
    }
  }

  // ---------- Medidor de microfone e Diagnóstico ----------
  function setMicBar(state, label, levelNorm = 0, gateNorm = 0.15, clipped = false) {
    const bar = $('micBar');
    if (!bar) return;
    if (domCache.micState !== state || domCache.micClipped !== clipped) {
      domCache.micState = state;
      domCache.micClipped = clipped;
      bar.classList.remove('live', 'warn', 'err', 'clipped');
      if (state) bar.classList.add(state);
      if (clipped) bar.classList.add('clipped');
    }
    if (domCache.micLabel !== label) {
      domCache.micLabel = label;
      const lbl = $('micLabel');
      if (lbl) lbl.textContent = label;
    }
    const pct = `${Math.max(0, Math.min(100, levelNorm * 100)).toFixed(1)}%`;
    if (domCache.micLevelPct !== pct) {
      domCache.micLevelPct = pct;
      const fill = $('meterFill');
      if (fill) fill.style.width = pct;
    }
    const gatePct = `${Math.max(4, Math.min(92, gateNorm * 100)).toFixed(1)}%`;
    if (domCache.micGatePct !== gatePct) {
      domCache.micGatePct = gatePct;
      const gate = $('meterGate');
      if (gate) gate.style.left = gatePct;
    }
  }

  let activeDiagKey = '';
  function showDiag(key, message, kind = 'err') {
    if (activeDiagKey === key) return;
    activeDiagKey = key;
    const el = $('diag');
    if (!el) return;
    el.classList.remove('warn');
    if (kind === 'warn') el.classList.add('warn');
    const msgEl = $('diagMsg');
    if (msgEl) msgEl.textContent = message;
    el.classList.add('show');
  }

  function clearDiag(onlyKey = null) {
    if (!activeDiagKey) return;
    if (onlyKey && activeDiagKey !== onlyKey) return;
    activeDiagKey = '';
    const el = $('diag');
    if (el) el.classList.remove('show', 'warn');
  }

  // ---------- Controlador de áudio ----------
  let rafId = null;
  let lastAnalyzeMs = 0;

  function startLoop() {
    if (!rafId && !(doc && doc.hidden)) {
      lastFrameMs = 0;
      rafId = raf(loop);
    }
  }

  function stopLoop() {
    if (rafId) {
      caf(rafId);
      rafId = null;
    }
  }

  function renderMicDeviceList(devices = availableMics) {
    availableMics = Array.isArray(devices) && devices.length
      ? devices
      : [{ deviceId: 'default', label: 'Microfone padrão (automático)', isDefault: true }];
    const sel = $('micSelect');
    if (!sel) return;
    sel.innerHTML = '';
    for (const d of availableMics) {
      const opt = doc.createElement('option');
      opt.value = d.deviceId;
      opt.textContent = d.label;
      if (d.deviceId === settings.micDeviceId) opt.selected = true;
      sel.appendChild(opt);
    }
    sel.value = availableMics.some((d) => d.deviceId === settings.micDeviceId)
      ? settings.micDeviceId
      : 'default';
  }

  const initRange = getFrequencyRange(currentStrings, settings.mode);
  const audio =
    env.audioController ??
    new AudioController({
      bufferSize: RECOMMENDED_BUFFER_SIZE,
      highpassHz: initRange.highpassHz,
      deviceId: settings.micDeviceId,
      onMicBar: (state, label, level, gate, clip) => setMicBar(state, label, level, gate, clip),
      onDiag: (key, msg, kind) => showDiag(key, msg, kind),
      onClearDiag: (key) => clearDiag(key),
      onTrackerReset: () => tracker.reset(),
      onDevicesChanged: (list) => renderMicDeviceList(list),
      onDeviceFallback: (fallbackId, msg) => {
        if (settings.micDeviceId !== fallbackId) {
          settings = saveSettings({ ...settings, micDeviceId: fallbackId }, storage);
        }
        const desc = $('micDeviceDesc');
        if (desc && msg) desc.textContent = msg;
        renderMicDeviceList(availableMics);
      },
      onAudioStateChange: (state) => {
        // P2-9 (rev3.5): libera Wake Lock quando o áudio pausa/desconecta/erro e readquire ao voltar running
        if (state === 'paused' || state === 'disconnected' || state === 'error') {
          wakeLock.release({ keepWant: true });
        } else if (state === 'running' && settings.wakeLock && !(doc && doc.hidden)) {
          wakeLock.acquire();
        }
      },
      onRefState: (playing, strObj) => {
        const refBtn = $('ref');
        const refTxt = $('refTxt');
        if (refBtn) refBtn.classList.toggle('playing', playing);
        if (refTxt) {
          refTxt.textContent =
            playing && strObj
              ? `Parar som · ${renderPegNoteLabel(strObj.name)}${strObj.oct ?? ''}`
              : 'Ouvir a nota';
        }
      },
      onStarted: () => {
        const st = $('start');
        if (st) st.style.display = 'none';
        syncAppInert();
        if (settings.wakeLock) wakeLock.acquire();
        startLoop();
      },
    });

  async function startApp() {
    const goBtn = $('go');
    const errEl = $('err');
    if (goBtn) goBtn.disabled = true;
    if (errEl) errEl.textContent = '';

    // P2-9 (rev3.5): tenta adquirir Wake Lock ainda dentro do gesto de clique antes do await getUserMedia no iOS Safari
    if (settings.wakeLock) wakeLock.acquire();

    try {
      await audio.start();
    } catch (e) {
      wakeLock.release({ keepWant: false });
      const isSec = win && 'isSecureContext' in win ? Boolean(win.isSecureContext) : true;
      if (errEl) errEl.textContent = describeMicError(e, nav ? nav.mediaDevices : null, isSec);
      if (goBtn) goBtn.textContent = 'Tentar de novo';
    } finally {
      if (goBtn) goBtn.disabled = false;
    }
  }

  async function retryAudio() {
    const btn = $('retryBtn');
    if (btn) btn.disabled = true;
    if (settings.wakeLock) wakeLock.acquire();
    try {
      await audio.retryAudio();
    } catch (_) {
      // Diagnóstico já exibido pelo controlador
    } finally {
      if (btn) btn.disabled = false;
    }
  }

  const goEl = $('go');
  if (goEl) goEl.onclick = startApp;
  const retryEl = $('retryBtn');
  if (retryEl) retryEl.onclick = retryAudio;

  // P2-9 (rev3.5): retry oportunista de Wake Lock em qualquer gesto se a 1ª tentativa pós-permissão expirou no iOS
  if (doc.addEventListener) {
    doc.addEventListener('pointerdown', () => {
      if (audio.started && audio.ctx && audio.ctx.state === 'running' && settings.wakeLock && !wakeLock.isLocked()) {
        wakeLock.tryReacquireOnGesture();
      }
    });
    doc.addEventListener('visibilitychange', () => {
      wakeLock.handleVisibilityChange();
      if (doc.hidden) {
        stopLoop();
      } else {
        if (audio.started) startLoop();
        audio.handleResumeOnWake();
        checkSwUpdateSafely();
      }
    });
  }
  if (win && win.addEventListener) {
    win.addEventListener('pagehide', () => {
      stopLoop();
      wakeLock.release({ keepWant: true });
    });
    win.addEventListener('pageshow', () => {
      if (audio.started && !doc.hidden) startLoop();
      audio.handleResumeOnWake();
    });
    win.addEventListener('focus', () => audio.handleResumeOnWake());
  }
  if (nav && nav.mediaDevices && nav.mediaDevices.addEventListener) {
    nav.mediaDevices.addEventListener('devicechange', () => {
      if (typeof audio.handleDeviceChange === 'function') {
        audio.handleDeviceChange();
      } else if (audio.started && !audio.playingRef && !doc.hidden) {
        audio.handleResumeOnWake();
      }
    });
  }

  // ---------- Controles v4.0: Seleção de microfone, Calibração (2 s) e Autoteste ----------
  const micSelectEl = $('micSelect');
  if (micSelectEl) {
    micSelectEl.onchange = async () => {
      const nextDev = micSelectEl.value || 'default';
      applySettings({ ...settings, micDeviceId: nextDev });
      if (typeof audio.setDeviceId === 'function') {
        await audio.setDeviceId(nextDev);
      }
      const desc = $('micDeviceDesc');
      if (desc) desc.textContent = 'Microfone atualizado.';
    };
  }
  const micRefreshEl = $('micRefreshBtn');
  if (micRefreshEl) {
    micRefreshEl.onclick = async () => {
      if (typeof audio.enumerateAudioInputs === 'function') {
        const list = await audio.enumerateAudioInputs();
        renderMicDeviceList(list);
      }
    };
  }

  function finishCalibration(cal, nowMs = currentClockMs()) {
    calibrating = false;
    lastCalibration = cal;
    const calBtn = $('calibrateBtn');
    const calBar = $('calibrateBar');
    const calFill = $('calibrateFill');
    const calStatus = $('calibrateStatus');
    const calClear = $('calibrateClearBtn');
    if (calBtn) {
      calBtn.disabled = false;
      calBtn.textContent = 'Calibrar ambiente (2 s)';
    }
    if (calBar) calBar.hidden = true;
    if (calFill) calFill.style.width = '0%';
    if (cal.quality !== 'no_signal' && typeof tracker.applyCalibration === 'function') {
      tracker.applyCalibration(cal);
      if (calClear) calClear.hidden = false;
    }
    if (calStatus) calStatus.textContent = cal.summary;
    announceSr(`Calibração concluída. ${cal.summary}`, nowMs, { force: true });
  }

  // P0-1 (rev4.0): padrão startMs = 0 para ancorar no primeiro quadro do laço (mesmo relógio rAF)
  function startCalibration(nowMs = 0) {
    const calStatus = $('calibrateStatus');
    if (!audio.started || !audio.ctx || audio.ctx.state !== 'running') {
      if (calStatus) calStatus.textContent = 'Ative o microfone antes de calibrar o ambiente.';
      return false;
    }
    if (audio.playingRef && audio.stopRefPlayback) {
      audio.stopRefPlayback({ restoreMic: true });
    }
    calibrator.reset(nowMs);
    calibrating = true;
    const calBtn = $('calibrateBtn');
    const calBar = $('calibrateBar');
    const calFill = $('calibrateFill');
    if (calBtn) {
      calBtn.disabled = true;
      calBtn.textContent = 'Calibrando… fique em silêncio';
    }
    if (calBar) calBar.hidden = false;
    if (calFill) calFill.style.width = '0%';
    if (calStatus) calStatus.textContent = 'Mantenha silêncio por 2 segundos…';
    return true;
  }

  function clearCalibration() {
    calibrating = false;
    lastCalibration = null;
    if (typeof tracker.clearCalibration === 'function') {
      tracker.clearCalibration();
    }
    const calStatus = $('calibrateStatus');
    const calClear = $('calibrateClearBtn');
    const calBar = $('calibrateBar');
    if (calStatus) calStatus.textContent = 'Calibração limpa — usando ajuste automático contínuo.';
    if (calClear) calClear.hidden = true;
    if (calBar) calBar.hidden = true;
  }

  const calBtnEl = $('calibrateBtn');
  if (calBtnEl) calBtnEl.onclick = () => startCalibration();
  const calClearEl = $('calibrateClearBtn');
  if (calClearEl) calClearEl.onclick = () => clearCalibration();

  async function runSelfTestUI() {
    const btn = $('selfTestBtn');
    const stEl = $('selfTestStatus');
    if (!audio || typeof audio.runSelfTest !== 'function') {
      if (stEl) stEl.textContent = 'Autoteste indisponível neste ambiente.';
      return null;
    }
    if (btn) {
      btn.disabled = true;
      btn.textContent = 'Testando som e microfone…';
    }
    if (stEl) stEl.textContent = 'Emitindo tom de 440 Hz e escutando pelo microfone…';
    try {
      const res = await audio.runSelfTest({ targetHz: settings.a4 });
      if (stEl && res && res.message) stEl.textContent = res.message;
      if (res && res.message) announceSr(res.message, currentClockMs(), { force: true });
      return res;
    } finally {
      if (btn) {
        btn.disabled = false;
        btn.textContent = 'Testar microfone e som';
      }
    }
  }

  const selfTestBtnEl = $('selfTestBtn');
  if (selfTestBtnEl) selfTestBtnEl.onclick = () => runSelfTestUI();

  // P1-5 + P0-3: "Ouvir a nota" respeita corda travada, lembra última nota após idle,
  // respeita requinta oitavada na Viola Caipira e SEMPRE para o som se já estiver tocando ("Parar som · ...")!
  function getReferenceTarget() {
    if (settings.mode === 'chromatic') {
      const cn = lastChromaticNote ?? lastRefChromaticNote;
      if (cn) {
        return {
          name: cn.name,
          oct: cn.octave,
          f: cn.freq,
        };
      }
      return { name: 'A', oct: 4, f: settings.a4 };
    }
    const si =
      locked !== null
        ? locked
        : target !== null
          ? target
          : lastRefStringIdx !== null && currentStrings[lastRefStringIdx]
            ? lastRefStringIdx
            : 0;
    if (target === null && locked === null) {
      target = si;
      highlight();
      showTarget();
    }
    const s = currentStrings[si] ?? currentStrings[0];
    const useOct =
      Number.isFinite(s.octaveF) &&
      ((locked === si && lockedOctavePref === 'octave') ||
        (locked === si && lockedOctavePref === 'auto' && targetIsOctave) ||
        (locked !== si && target === si && targetIsOctave) ||
        (target === null && lastRefStringIdx === si && lastRefOctave));
    if (useOct) {
      return {
        ...s,
        oct: s.octaveOct ?? (s.oct + 1),
        f: s.octaveF,
      };
    }
    return s;
  }

  function getActiveTimbre() {
    if (settings.mode === 'chromatic') return 'nylon';
    if (currentInstrument.id === 'guitar') return settings.guitarTimbre;
    return currentInstrument.timbre;
  }

  const refEl = $('ref');
  if (refEl) {
    refEl.onclick = () => {
      // P1-5 CORRIGIDO: quando o botão diz "Parar som · ...", clicar SEMPRE para o som (nunca toca outra nota)!
      if (audio.playingRef) {
        if (audio.stopRefPlayback) {
          audio.stopRefPlayback({ restoreMic: true });
          return false;
        }
      }
      const refObj = getReferenceTarget();
      return audio.playReference(refObj, { timbre: getActiveTimbre() });
    };
  }

  // ---------- Modal de Instrumento e Afinação (P2-2: preserva foco ao trocar instrumento) ----------
  let instOptionButtons = null;

  function renderInstrumentModal({ preserveFocus = false } = {}) {
    const instList = $('instrumentList');
    const tuningList = $('tuningList');
    const tuningTitle = $('tuningListTitle');
    if (!instList || !tuningList) return;

    if (!instOptionButtons || instList.children.length !== INSTRUMENTS.length) {
      instList.innerHTML = '';
      instOptionButtons = [];
      for (const inst of INSTRUMENTS) {
        const btn = doc.createElement('button');
        btn.type = 'button';
        btn.dataset.instId = inst.id;
        btn.setAttribute('role', 'radio');
        btn.innerHTML = `<strong>${inst.name}</strong><small>${inst.subtitle}</small>`;
        btn.onclick = () => {
          const nextInst = getInstrument(inst.id);
          applySettings({
            ...settings,
            mode: 'strings',
            instrument: nextInst.id,
            tuning: nextInst.tunings[0].id,
          });
          renderInstrumentModal({ preserveFocus: true });
        };
        instList.appendChild(btn);
        instOptionButtons.push(btn);
      }
    }

    let activeBtn = null;
    for (const btn of instOptionButtons) {
      const isSelected = btn.dataset.instId === settings.instrument;
      btn.className = `inst-opt${isSelected ? ' on' : ''}`;
      btn.setAttribute('aria-checked', isSelected ? 'true' : 'false');
      if (isSelected) activeBtn = btn;
    }
    if (preserveFocus && activeBtn && activeBtn.focus) {
      activeBtn.focus();
    }

    if (tuningTitle) {
      tuningTitle.textContent = `Afinação — ${currentInstrument.name}`;
    }

    tuningList.innerHTML = '';
    for (const tun of currentInstrument.tunings) {
      const btn = doc.createElement('button');
      btn.type = 'button';
      btn.className = `tuning-opt${tun.id === settings.tuning ? ' on' : ''}`;
      btn.setAttribute('role', 'radio');
      btn.setAttribute('aria-checked', tun.id === settings.tuning ? 'true' : 'false');
      btn.innerHTML = `<strong>${tun.name}</strong><span>${tun.notesLabel}</span>`;
      btn.onclick = () => {
        applySettings({
          ...settings,
          mode: 'strings',
          tuning: tun.id,
        });
        closeInstrumentModal();
      };
      tuningList.appendChild(btn);
    }
  }

  function openInstrumentModal() {
    renderInstrumentModal();
    const v = $('instrumentView');
    if (v) v.hidden = false;
    syncAppInert();
    const closeBtn = $('instrumentClose');
    if (closeBtn && closeBtn.focus) closeBtn.focus();
  }

  function closeInstrumentModal() {
    const v = $('instrumentView');
    if (v) v.hidden = true;
    syncAppInert();
    const opener = $('instrumentBtn');
    if (opener && opener.focus) opener.focus();
  }

  function openHelpModal() {
    const v = $('helpView');
    if (v) v.hidden = false;
    syncAppInert();
    const closeBtn = $('helpClose');
    if (closeBtn && closeBtn.focus) closeBtn.focus();
  }

  function closeHelpModal() {
    const v = $('helpView');
    if (v) v.hidden = true;
    syncAppInert();
    const opener = $('helpBtn');
    if (opener && opener.focus) opener.focus();
  }

  const helpBtnEl = $('helpBtn');
  if (helpBtnEl) helpBtnEl.onclick = openHelpModal;
  const helpCloseEl = $('helpClose');
  if (helpCloseEl) helpCloseEl.onclick = closeHelpModal;
  const helpViewEl = $('helpView');
  if (helpViewEl) {
    helpViewEl.onclick = (e) => {
      if (e.target === helpViewEl) closeHelpModal();
    };
  }

  const instBtnEl = $('instrumentBtn');
  if (instBtnEl) instBtnEl.onclick = openInstrumentModal;
  const instCloseEl = $('instrumentClose');
  if (instCloseEl) instCloseEl.onclick = closeInstrumentModal;
  const instViewEl = $('instrumentView');
  if (instViewEl) {
    instViewEl.onclick = (e) => {
      if (e.target === instViewEl) closeInstrumentModal();
    };
  }

  // ---------- Aplicação de Configurações e Modos ----------
  function applySettings(next, { persist = true } = {}) {
    const prev = settings;
    const saved = persist ? saveSettings(next, storage) : next;
    settings = saved;

    const instrumentChanged =
      prev.instrument !== settings.instrument || prev.tuning !== settings.tuning;
    const modeChanged = prev.mode !== settings.mode;
    const a4Changed = prev.a4 !== settings.a4;
    const tolChanged = prev.toleranceCents !== settings.toleranceCents;

    currentInstrument = getInstrument(settings.instrument);
    currentTuning = getTuning(settings.instrument, settings.tuning);
    currentStrings = buildInstrumentStrings(settings.instrument, settings.tuning, settings.a4);

    // P1-5: para som de referência se mudar modo, instrumento, afinação ou A4
    if ((a4Changed || instrumentChanged || modeChanged) && audio && audio.playingRef && audio.stopRefPlayback) {
      audio.stopRefPlayback({ restoreMic: Boolean(audio.started) });
    }

    // P2-1 + P1-5 (rev3.5) CORRIGIDO: limpa selos ✓ e sincroniza Afinação Guiada quando mudar A4, tolerância, modo, instrumento ou afinação
    if (a4Changed || tolChanged || instrumentChanged || modeChanged) {
      clearDoneMarks();
      guidedGrace = null;
      if (!instrumentChanged && !modeChanged) {
        const wasGuidedActive = guided.active;
        guided.setStrings(currentStrings);
        if (wasGuidedActive && settings.mode === 'strings') {
          const step = guided.start();
          applyGuidedStepLock(step, { announce: false });
        } else {
          syncGuidedUI({ announce: false });
        }
      }
    }

    if (instrumentChanged || modeChanged) {
      if (guided.active) guided.stop();
      guided.setStrings(currentStrings);
      centsHistory.clear();
      locked = null;
      lockedOctavePref = 'auto';
      target = null;
      targetIsOctave = false;
      lastChromaticNote = null;
      lastRefStringIdx = null;
      lastRefOctave = false;
      lastRefChromaticNote = null;
      lastShownNoteKey = '';
      lastRenderedNoteKey = '';
      domCache.chromaMidi = null;
      const autoBtn = $('auto');
      if (autoBtn) {
        autoBtn.classList.add('on');
        autoBtn.setAttribute('aria-pressed', 'true');
      }
      syncGuidedUI({ announce: false });
    }

    // Atualiza PitchTracker e filtro passa-alta do AudioController
    // P2-1 CORRIGIDO: no modo cromático usa settings.chromaticFlats (nunca herda preferFlats oculto de afinação!)
    const effectiveFlats = settings.mode === 'chromatic' ? settings.chromaticFlats : currentTuning.preferFlats;
    tracker.setReferenceA4(settings.a4);
    tracker.setMode(settings.mode);
    tracker.setStrings(currentStrings, { preferFlats: effectiveFlats });
    if (tracker.setPreferFlats) tracker.setPreferFlats(effectiveFlats);
    if (instrumentChanged || modeChanged) {
      tracker.setLockedString(null);
    }

    const sp = getSensitivityParams(settings.sensitivity);
    tracker.setSensitivity(sp);

    const range = getFrequencyRange(currentStrings, settings.mode);
    if (audio && audio.setHighpassFrequency) {
      audio.setHighpassFrequency(range.highpassHz);
    }

    // Painel de Modo Diagnóstico (v3.0) e visuais v3.5 (Estroboscópio, Histórico, Wake Lock)
    const diagPanel = $('diagPanel');
    if (diagPanel) diagPanel.hidden = !settings.diagnostic;
    const strobeBar = $('strobeBar');
    if (strobeBar) strobeBar.hidden = !settings.strobe;
    const historyBox = $('historyBox');
    if (historyBox) historyBox.hidden = !settings.history;
    wakeLock.setEnabled(settings.wakeLock);

    // Atualiza textos de topo, boas-vindas, botão de instrumento e seções de modo
    const isChromatic = settings.mode === 'chromatic';
    const subEl = $('tuningSub');
    if (subEl) {
      subEl.textContent = isChromatic
        ? `CROMÁTICO · A4 ${settings.a4} Hz`
        : `${currentInstrument.shortName.toUpperCase()} · ${currentTuning.shortName.toUpperCase()} · A4 ${settings.a4} Hz`;
    }
    const startSubEl = $('startSub');
    if (startSubEl) {
      startSubEl.textContent = isChromatic
        ? `Modo cromático · Qualquer nota (A4 ${settings.a4} Hz)`
        : `${currentInstrument.name} · ${currentTuning.name} · ${currentTuning.notesLabel}`;
    }
    const instTxt = $('instrumentBtnTxt');
    if (instTxt) {
      instTxt.textContent = `${currentInstrument.shortName} · ${currentTuning.shortName}`;
    }
    if (instBtnEl) {
      instBtnEl.hidden = isChromatic;
    }

    const notesLbl = $('tuningNotesLabel');
    if (notesLbl) notesLbl.textContent = currentTuning.notesLabel;

    const strSec = $('stringsSection');
    const chrSec = $('chromaticSection');
    if (strSec) strSec.hidden = isChromatic;
    if (chrSec) chrSec.hidden = !isChromatic;

    doc.querySelectorAll('#modeGroup .mode-btn').forEach((btn) => {
      const active = btn.dataset.mode === settings.mode;
      btn.classList.toggle('on', active);
      btn.setAttribute('aria-checked', active ? 'true' : 'false');
    });

    doc.querySelectorAll('#chromaAccGroup .seg-btn').forEach((btn) => {
      const active = (btn.dataset.flats === 'true') === settings.chromaticFlats;
      btn.classList.toggle('on', active);
      btn.setAttribute('aria-checked', active ? 'true' : 'false');
    });

    if (!isChromatic) {
      drawHead();
    } else {
      updateChromaStrip(lastChromaticNote ? lastChromaticNote.midi : null);
    }

    applyTheme(settings.theme);
    syncSettingsUI();
    showTarget();
  }

  function syncSettingsUI() {
    const a4Range = $('a4Range');
    const a4Val = $('a4Value');
    const a4Desc = $('a4Desc');
    if (a4Range) a4Range.value = String(settings.a4);
    if (a4Val) a4Val.textContent = `${settings.a4} Hz`;
    if (a4Desc && currentStrings[0]) {
      const s0 = currentStrings[0];
      const f0 = s0.f.toFixed(2).replace('.', ',');
      a4Desc.textContent =
        settings.a4 === 440
          ? `Padrão de concerto · ${s0.label} (${s0.name}${s0.oct}) = ${f0} Hz`
          : `Referência personalizada · ${s0.label} (${s0.name}${s0.oct}) = ${f0} Hz`;
    }

    const sp = getSensitivityParams(settings.sensitivity);
    const sensDesc = $('sensDesc');
    if (sensDesc) sensDesc.textContent = sp.desc;
    doc.querySelectorAll('#sensGroup .seg-btn').forEach((btn) => {
      const active = btn.dataset.sens === settings.sensitivity;
      btn.classList.toggle('on', active);
      btn.setAttribute('aria-checked', active ? 'true' : 'false');
    });

    const tolRange = $('tolRange');
    const tolVal = $('tolValue');
    if (tolRange) tolRange.value = String(settings.toleranceCents);
    if (tolVal) tolVal.textContent = `±${settings.toleranceCents} cents`;

    doc.querySelectorAll('#themeGroup .seg-btn').forEach((btn) => {
      const active = btn.dataset.theme === settings.theme;
      btn.classList.toggle('on', active);
      btn.setAttribute('aria-checked', active ? 'true' : 'false');
    });

    doc.querySelectorAll('#guitarTimbreGroup .seg-btn').forEach((btn) => {
      const active = btn.dataset.timbre === settings.guitarTimbre;
      btn.classList.toggle('on', active);
      btn.setAttribute('aria-checked', active ? 'true' : 'false');
    });

    const diagBtn = $('diagToggleBtn');
    if (diagBtn) {
      diagBtn.classList.toggle('on', settings.diagnostic);
      diagBtn.setAttribute('aria-checked', settings.diagnostic ? 'true' : 'false');
      diagBtn.textContent = settings.diagnostic ? 'Ligado' : 'Desligado';
    }

    const syncSwitch = (id, on) => {
      const el = $(id);
      if (!el) return;
      el.classList.toggle('on', on);
      el.setAttribute('aria-checked', on ? 'true' : 'false');
      el.textContent = on ? 'Ligado' : 'Desligado';
    };
    syncSwitch('strobeToggleBtn', settings.strobe);
    syncSwitch('historyToggleBtn', settings.history);
    syncSwitch('hapticsToggleBtn', settings.haptics);
    syncSwitch('wakeLockToggleBtn', settings.wakeLock);
    updateHapticsDesc();
    updateWakeLockDesc();
  }

  // P2-3 CORRIGIDO: containment de foco via inert no <main id="app">
  function openSettings() {
    syncSettingsUI();
    renderMicDeviceList(availableMics);
    if (audio && typeof audio.enumerateAudioInputs === 'function') {
      audio.enumerateAudioInputs().then((list) => renderMicDeviceList(list)).catch(() => {});
    }
    const v = $('settingsView');
    if (v) v.hidden = false;
    syncAppInert();
    const closeBtn = $('settingsClose');
    if (closeBtn && closeBtn.focus) closeBtn.focus();
  }

  function closeSettings() {
    const v = $('settingsView');
    if (v) v.hidden = true;
    syncAppInert();
    const opener = $('settingsBtn');
    if (opener && opener.focus) opener.focus();
  }

  const settingsBtnEl = $('settingsBtn');
  if (settingsBtnEl) settingsBtnEl.onclick = openSettings;
  const settingsCloseEl = $('settingsClose');
  if (settingsCloseEl) settingsCloseEl.onclick = closeSettings;
  const settingsViewEl = $('settingsView');
  if (settingsViewEl) {
    settingsViewEl.onclick = (e) => {
      if (e.target === settingsViewEl) closeSettings();
    };
  }

  if (doc.addEventListener) {
    doc.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        if ($('settingsView') && !$('settingsView').hidden) closeSettings();
        if ($('instrumentView') && !$('instrumentView').hidden) closeInstrumentModal();
        if ($('helpView') && !$('helpView').hidden) closeHelpModal();
      }
    });
  }

  doc.querySelectorAll('#modeGroup .mode-btn').forEach((btn) => {
    btn.onclick = () => {
      applySettings({ ...settings, mode: btn.dataset.mode });
    };
  });

  const themeToggleEl = $('themeToggle');
  if (themeToggleEl) {
    themeToggleEl.onclick = () => {
      const cur = resolveTheme(settings.theme);
      applySettings({ ...settings, theme: cur === 'dark' ? 'light' : 'dark' });
    };
  }

  const a4RangeEl = $('a4Range');
  if (a4RangeEl) a4RangeEl.oninput = (e) => applySettings({ ...settings, a4: Number(e.target.value) });
  const a4DecEl = $('a4Dec');
  if (a4DecEl) a4DecEl.onclick = () => applySettings({ ...settings, a4: Math.max(A4_MIN, settings.a4 - 1) });
  const a4IncEl = $('a4Inc');
  if (a4IncEl) a4IncEl.onclick = () => applySettings({ ...settings, a4: Math.min(A4_MAX, settings.a4 + 1) });
  const a4ResetEl = $('a4Reset440');
  if (a4ResetEl) a4ResetEl.onclick = () => applySettings({ ...settings, a4: 440 });

  doc.querySelectorAll('#sensGroup .seg-btn').forEach((btn) => {
    btn.onclick = () => applySettings({ ...settings, sensitivity: btn.dataset.sens });
  });

  const tolRangeEl = $('tolRange');
  if (tolRangeEl) tolRangeEl.oninput = (e) => applySettings({ ...settings, toleranceCents: Number(e.target.value) });
  const tolDecEl = $('tolDec');
  if (tolDecEl) tolDecEl.onclick = () => applySettings({ ...settings, toleranceCents: Math.max(TOLERANCE_MIN, settings.toleranceCents - 1) });
  const tolIncEl = $('tolInc');
  if (tolIncEl) tolIncEl.onclick = () => applySettings({ ...settings, toleranceCents: Math.min(TOLERANCE_MAX, settings.toleranceCents + 1) });

  doc.querySelectorAll('#themeGroup .seg-btn').forEach((btn) => {
    btn.onclick = () => applySettings({ ...settings, theme: btn.dataset.theme });
  });

  doc.querySelectorAll('#chromaAccGroup .seg-btn').forEach((btn) => {
    btn.onclick = () => applySettings({ ...settings, chromaticFlats: btn.dataset.flats === 'true' });
  });

  doc.querySelectorAll('#guitarTimbreGroup .seg-btn').forEach((btn) => {
    btn.onclick = () => applySettings({ ...settings, guitarTimbre: btn.dataset.timbre });
  });

  const diagToggleEl = $('diagToggleBtn');
  if (diagToggleEl) {
    diagToggleEl.onclick = () => applySettings({ ...settings, diagnostic: !settings.diagnostic });
  }
  const strobeToggleEl = $('strobeToggleBtn');
  if (strobeToggleEl) {
    strobeToggleEl.onclick = () => applySettings({ ...settings, strobe: !settings.strobe });
  }
  const historyToggleEl = $('historyToggleBtn');
  if (historyToggleEl) {
    historyToggleEl.onclick = () => applySettings({ ...settings, history: !settings.history });
  }
  const hapticsToggleEl = $('hapticsToggleBtn');
  if (hapticsToggleEl) {
    hapticsToggleEl.onclick = () => applySettings({ ...settings, haptics: !settings.haptics });
  }
  const wakeLockToggleEl = $('wakeLockToggleBtn');
  if (wakeLockToggleEl) {
    wakeLockToggleEl.onclick = () => applySettings({ ...settings, wakeLock: !settings.wakeLock });
  }

  const resetEl = $('resetSettings');
  if (resetEl) resetEl.onclick = () => applySettings({ ...DEFAULT_SETTINGS });

  // ---------- Atualização visual ----------
  function setStateColors(colorVar, txtVar) {
    if (domCache.stateColor !== colorVar) {
      domCache.stateColor = colorVar;
      if (root && root.style) root.style.setProperty('--state', colorVar);
    }
    if (domCache.stateTxtColor !== txtVar) {
      domCache.stateTxtColor = txtVar;
      if (root && root.style) root.style.setProperty('--state-txt', txtVar);
    }
  }

  function setCentsText(text) {
    if (domCache.centsText === text) return;
    domCache.centsText = text;
    const el = $('cents');
    if (el) el.textContent = text;
  }

  function setStatusPill(text, hidden = false) {
    const st = $('status');
    if (!st) return;
    if (domCache.statusHidden !== hidden) {
      domCache.statusHidden = hidden;
      st.classList.toggle('hide', hidden);
    }
    if (!hidden && domCache.statusText !== text) {
      domCache.statusText = text;
      st.textContent = text;
    }
  }

  function render(res, now) {
    const tol = settings.toleranceCents;
    const closeLim = Math.max(tol + 6, CLOSE_CENTS);
    const isChromatic = settings.mode === 'chromatic';

    // P1-7 CORRIGIDO: reseta histerese wasInTune ao mudar nota no Cromático ou alternar bordão/requinta na Viola!
    const nextNoteKey = isChromatic
      ? `c:${res.note ? res.note.midi : 'x'}`
      : `s:${target}:${res.isOctaveTarget ? 1 : 0}`;
    if (nextNoteKey !== lastRenderedNoteKey) {
      lastRenderedNoteKey = nextNoteKey;
      wasInTune = false;
      inTuneSinceMs = null;
      tuneLockedVisual = false;
      outOfTuneStreak = 0;
      centsHistory.pushGap(now);
    }

    // Leitura do toque, no mesmo espírito do Cifra Club: o número não persegue
    // a corda enquanto ela soa. Giro de tarraxa e toque novo continuam valendo.
    const readProfile = currentInstrument.timbre === 'steel' || (currentInstrument.id === 'guitar' && settings.guitarTimbre === 'steel')
      ? 'steel'
      : 'nylon';
    const nylonThird = readProfile === 'nylon'
      && currentInstrument.id === 'guitar'
      && !isChromatic
      && target === 3;
    const stable = stableReading.update({
      cents: res.cents,
      rms: res.rms,
      isRamp: Boolean(res.isRamp),
      now,
      tol,
      noteKey: nextNoteKey,
      holding: Boolean(res.holding),
      profile: readProfile,
      settleMs: nylonThird ? 420 : 0,
    });
    const c = stable.cents;
    const targetF0 = res.targetFreq ?? (res.string ? res.string.f : res.note ? res.note.freq : res.freq);
    const f = Number.isFinite(targetF0)
      ? targetF0 * Math.pow(2, c / 1200)
      : res.freq;
    const ac = Math.abs(c);
    const inTune = stable.inTune;
    const strictInTune = inTune;
    const deadzoneCents = Math.min(1.5, tol * 0.45);
    const deadzoneDeg = (deadzoneCents / 50) * SPAN;
    wasInTune = inTune;

    // Estabilidade na faixa verde para "travar" visual + háptica
    if (inTune && !res.holding) {
      if (inTuneSinceMs === null) inTuneSinceMs = now;
      const tuneElapsed = now - inTuneSinceMs;
      const lockStrength = Math.min(1, tuneElapsed / 350);
      needlePhysics.setTarget(c2deg(c), { inTune: true, lockStrength, deadzoneDeg });
      if (tuneElapsed >= 240 && !tuneLockedVisual) {
        tuneLockedVisual = true;
        const stageEl = $('tunerStage');
        if (stageEl) stageEl.classList.add('locked-tune');
        if (now - lastHapticMs >= 1200) {
          lastHapticMs = now;
          triggerHaptic(nav, 25, settings.haptics);
        }
      }
    } else {
      inTuneSinceMs = null;
      if (tuneLockedVisual) {
        tuneLockedVisual = false;
        const stageEl = $('tunerStage');
        if (stageEl) stageEl.classList.remove('locked-tune');
      }
      needlePhysics.setTarget(c2deg(c), { inTune: false, lockStrength: 0, deadzoneDeg });
    }

    lastCentsVal = c;
    lastActiveSignal = !res.holding;

    const stateCode = inTune ? 3 : ac <= closeLim ? 2 : 1;
    if (!res.holding) {
      centsHistory.push(now, c, stateCode);
      historyCanvasClean = false;
      drawHistoryChart(now);
    } else if (centsHistory.hasVisible(now)) {
      // P1-8: mantém o eixo temporal do histórico correndo suavemente durante holding
      historyCanvasClean = false;
      drawHistoryChart(now);
    }

    if (inTune) {
      setStateColors('var(--ok)', 'var(--ok-txt)');
    } else if (ac <= closeLim) {
      setStateColors('var(--warn)', 'var(--warn-txt)');
    } else {
      setStateColors('var(--bad)', 'var(--bad-txt)');
    }

    const appEl = $('app');
    if (appEl) {
      appEl.classList.toggle('in', inTune);
      appEl.classList.toggle('holding', res.holding);
      appEl.classList.toggle('soando', !res.holding);
      appEl.classList.remove('ocioso');
    }

    if (isChromatic && res.note) {
      lastChromaticNote = res.note;
      lastRefChromaticNote = res.note;
      showNoteDisplay(res.note.name, res.note.octave);
      updateChromaStrip(res.note.midi);
    } else {
      targetIsOctave = Boolean(res.isOctaveTarget);
      if (target !== null) {
        lastRefStringIdx = target;
        lastRefOctave = targetIsOctave;
      }
      showTarget();
    }

    const sign = c > 0 ? '+' : '';
    setCentsText(`${sign}${c.toFixed(0)} cents · ${formatHz(f)} Hz`);

    const targetF = res.targetFreq ?? (res.string ? res.string.f : res.note ? res.note.freq : f);
    const hzDiff = res.hzDiff ?? (f - targetF);
    if (isChromatic) {
      setTargetMeta(`Alvo ${formatHz(targetF)} Hz (${formatHzSigned(hzDiff)})`);
    } else if (target !== null && currentStrings[target]) {
      const s = currentStrings[target];
      const subHint =
        res.isOctaveTarget && Number.isFinite(s.octaveF)
          ? ` · corda fina ${s.name}${s.octaveOct ?? (s.oct + 1)}`
          : s.pairHint
            ? ` · ${s.pairHint}`
            : '';
      setTargetMeta(`Alvo ${formatHz(targetF)} Hz (${formatHzSigned(hzDiff)}) · ${s.label}${subHint}`);
    }

    let statusMsg;
    let isWrongString = false;
    const lockedTargetF =
      !isChromatic && locked !== null && currentStrings[locked]
        ? (targetIsOctave && Number.isFinite(currentStrings[locked].octaveF)
            ? currentStrings[locked].octaveF
            : currentStrings[locked].f)
        : null;
    const rawFreqForWrongCheck = Number.isFinite(res.freq) ? res.freq : f;
    const distFromLocked =
      lockedTargetF !== null && Number.isFinite(rawFreqForWrongCheck)
        ? Math.abs(cents(rawFreqForWrongCheck, lockedTargetF))
        : ac;
    if (!isChromatic && locked !== null && (ac > 250 || distFromLocked > 250)) {
      isWrongString = true;
      // P1-7 + P2-8: usa matchStringTarget(rawFreq, currentStrings, null) e só sugere corda se distCents <= 120!
      const nearMatch = matchStringTarget(rawFreqForWrongCheck, currentStrings, null);
      const isDifferentValidTarget =
        nearMatch.distCents <= 120 &&
        (nearMatch.index !== locked || Boolean(nearMatch.isOctave) !== Boolean(res.isOctaveTarget));
      const nearNote = isDifferentValidTarget
        ? `${nearMatch.noteName}${nearMatch.noteOct}`
        : (() => {
            const n = freqToNote(rawFreqForWrongCheck, settings.a4, { preferFlats: currentTuning.preferFlats });
            return `${n.name}${n.octave}`;
          })();
      statusMsg = `Parece ser outra corda (${nearNote})`;
    } else if (inTune) {
      statusMsg = 'Aí sim!';
      outOfTuneStreak = 0;
      if (!isChromatic && !res.holding && res.stableCount >= 4 && target !== null) {
        const s = currentStrings[target];
        if (s && Number.isFinite(s.octaveF)) {
          // P1-7 CORRIGIDO: par oitavado da Viola exige bordão E corda fina para marcar ✓ completo!
          const subKey = `${target}:${res.isOctaveTarget ? 'oct' : 'base'}`;
          doneSubSet.add(subKey);
          const bothDone = doneSubSet.has(`${target}:base`) && doneSubSet.has(`${target}:oct`);
          if (bothDone) {
            doneSet.add(target);
          } else if (!guided.active) {
            const missingTxt = res.isOctaveTarget
              ? `Corda fina afinada — agora toque o bordão ${s.name}${s.oct}.`
              : `Bordão afinado — agora toque a corda fina ${s.name}${s.octaveOct ?? (s.oct + 1)}.`;
            setTip(missingTxt);
          }
          syncPegDoneClasses(target);
        } else if (!doneSet.has(target)) {
          doneSet.add(target);
          syncPegDoneClasses(target);
        }
      }
    } else {
      statusMsg =
        c < 0
          ? ac > 30
            ? '↑ Aperta mais'
            : '↑ Aperta um tiquinho'
          : ac > 30
            ? '↓ Afrouxa mais'
            : '↓ Passou! Volta um tiquinho';

      if (!isChromatic && !res.holding && target !== null && ac > Math.max(15, tol * 3)) {
        const s = currentStrings[target];
        const subKey = `${target}:${res.isOctaveTarget ? 'oct' : 'base'}`;
        if (doneSet.has(target) || doneSubSet.has(subKey)) {
          outOfTuneStreak++;
          if (outOfTuneStreak >= 3) {
            doneSubSet.delete(subKey);
            doneSet.delete(target);
            syncPegDoneClasses(target);
            outOfTuneStreak = 0;
          }
        }
      } else {
        outOfTuneStreak = 0;
      }
    }

    setStatusPill(statusMsg, false);

    // Atualiza progresso da Afinação Guiada (v3.5)
    if (!isChromatic && guided.active && !guided.completed) {
      const curStep = guided.getCurrentStep();
      const matchesStep =
        Boolean(curStep) &&
        target === curStep.stringIndex &&
        Boolean(res.isOctaveTarget) === Boolean(curStep.isOctave);
      const gRes = guided.update({
        nowMs: now,
        matchesStep,
        inTune: strictInTune,
        holding: res.holding,
      });
      if (gRes.event === 'step_done') {
        const fin = gRes.finishedStep;
        if (fin) {
          doneSubSet.add(fin.key);
          const sFin = currentStrings[fin.stringIndex];
          if (sFin && Number.isFinite(sFin.octaveF)) {
            if (doneSubSet.has(`${fin.stringIndex}:base`) && doneSubSet.has(`${fin.stringIndex}:oct`)) {
              doneSet.add(fin.stringIndex);
            }
          } else {
            doneSet.add(fin.stringIndex);
          }
          syncPegDoneClasses(fin.stringIndex);
          // P1-5 (rev3.5) CORRIGIDO: ignora sustentação residual da corda recém-afinada por até 1,8 s
          guidedGrace = {
            freq: fin.freq,
            untilMs: now + 1800,
            refRms: res.rms || 0.05,
          };
        }
        lastHapticMs = now;
        triggerHaptic(nav, 30, settings.haptics);
        applyGuidedStepLock(gRes.step, { announce: true, nowMs: now });
        renderIdle(false, now);
        return;
      }
      if (gRes.event === 'all_done') {
        const fin = gRes.finishedStep;
        if (fin) {
          doneSubSet.add(fin.key);
          doneSet.add(fin.stringIndex);
          syncPegDoneClasses(fin.stringIndex);
        }
        lastHapticMs = now;
        triggerHaptic(nav, [25, 50, 35], settings.haptics);
        setLock(null);
        syncGuidedUI({ announce: true, nowMs: now });
        return;
      }
      syncGuidedUI({ announce: false, nowMs: now });
    }

    if (!res.holding) {
      if (isChromatic && res.note) {
        announceSr(`${formatNoteForSpeech(res.note.name, res.note.octave)}, ${statusMsg}`, now);
      } else if (isWrongString) {
        announceSr(statusMsg, now);
      } else if (target !== null && currentStrings[target]) {
        const s = currentStrings[target];
        const oct = res.isOctaveTarget && Number.isFinite(s.octaveOct) ? s.octaveOct : s.oct;
        announceSr(`${formatNoteForSpeech(s.name, oct)}, ${statusMsg}`, now);
      }
    }
  }

  function renderIdle(lowSignal, nowMs = currentClockMs()) {
    needlePhysics.setTarget(0, { inTune: false, lockStrength: 0 });
    lastActiveSignal = false;
    lastCentsVal = null;
    wasInTune = false;
    inTuneSinceMs = null;
    tuneLockedVisual = false;
    outOfTuneStreak = 0;
    lastRenderedNoteKey = '';
    if (Number.isFinite(nowMs) && nowMs > 0) {
      centsHistory.pushGap(nowMs);
    }
    // P1-8 (rev3.5) CORRIGIDO: suspende redesenho do canvas em idle assim que não houver amostras visíveis!
    if (centsHistory.hasVisible(nowMs)) {
      historyCanvasClean = false;
      drawHistoryChart(nowMs);
    } else if (!historyCanvasClean) {
      drawHistoryChart(nowMs);
      historyCanvasClean = true;
    }
    if (guided.active && !guided.completed) {
      guided.update({ nowMs, matchesStep: false, inTune: false, holding: false });
      syncGuidedUI({ announce: false, nowMs });
    }
    setStateColors('var(--mut)', 'var(--mut)');
    const appEl = $('app');
    if (appEl) {
      appEl.classList.remove('in', 'holding', 'soando');
      appEl.classList.add('ocioso');
    }
    const stageEl = $('tunerStage');
    if (stageEl) stageEl.classList.remove('locked-tune');
    setStatusPill('', true);
    setCentsText(
      lowSignal
        ? 'Som baixo — aproxime o celular do instrumento'
        : settings.mode === 'chromatic'
          ? 'Toque qualquer nota'
          : guided.active && guided.getCurrentStep()
            ? guided.getCurrentStep().prompt
            : 'Toca uma corda aí'
    );

    if (settings.mode === 'chromatic') {
      lastChromaticNote = null;
      showTarget();
      updateChromaStrip(null);
      setTargetMeta(`Referência A4 = ${settings.a4} Hz`);
    } else if (locked === null) {
      target = null;
      highlight();
      showTarget();
      setTargetMeta('');
    } else {
      // P1-2 CORRIGIDO: garante sincronia entre target e locked ao voltar para idle
      target = locked;
      const s = currentStrings[locked];
      targetIsOctave = Boolean(s && Number.isFinite(s.octaveF) && lockedOctavePref === 'octave');
      highlight();
      showTarget();
      if (s) {
        const targetHz = targetIsOctave ? s.octaveF : s.f;
        const pairInfo = targetIsOctave
          ? ` · corda fina ${s.name}${s.octaveOct ?? (s.oct + 1)}`
          : s.pairHint
            ? ` · ${s.pairHint}`
            : '';
        setTargetMeta(`Alvo ${formatHz(targetHz)} Hz · ${s.label}${pairInfo}`);
      }
    }
  }

  function handleTrackerResult(res, now) {
    if (Number.isFinite(now) && now > 0) lastClockMs = now;
    updateDiagPanel(res);
    if (res.status === 'no_signal') {
      if (res.silentMs >= 1600) {
        setMicBar('err', 'Sem sinal', 0, res.gateNorm, false);
        showDiag(
          'no_signal',
          'Microfone ligado, mas sem sinal de áudio. Toque em Tentar de novo.',
          'err'
        );
      } else {
        setMicBar('live', 'Ouvindo', 0, res.gateNorm, false);
      }
    } else {
      clearDiag('no_signal');
      if (res.status === 'low_signal') {
        setMicBar('warn', 'Som baixo', res.levelNorm, res.gateNorm, res.clipped);
        if (res.lowSignalMs >= 5000) {
          showDiag(
            'low_signal_long',
            'Volume muito baixo. Aproxime o instrumento ou aumente a sensibilidade nos Ajustes.',
            'warn'
          );
        }
      } else {
        if (res.status === 'detected') clearDiag('low_signal_long');
        setMicBar('live', 'Ouvindo', res.levelNorm, res.gateNorm, res.clipped);
      }
    }

    if (res.status === 'detected' || res.status === 'holding' || (res.status === 'attack' && res.holding)) {
      // P1-5 (rev3.5): após avançar na Afinação Guiada, ignora em estado neutro a sustentação residual
      // da corda recém-concluída para não disparar flash vermelho "-500 cents / Parece ser outra corda"!
      if (settings.mode === 'strings' && guided.active && !guided.completed && guidedGrace) {
        if (now > guidedGrace.untilMs) {
          guidedGrace = null;
        } else if (Number.isFinite(res.freq) && Math.abs(cents(res.freq, guidedGrace.freq)) < 55) {
          const strongerNewPluck = Number.isFinite(res.rms) && guidedGrace.refRms > 0 && res.rms > guidedGrace.refRms * 1.45;
          if (!strongerNewPluck) {
            renderIdle(false, now);
            return;
          }
          guidedGrace = null;
        } else if (res.status === 'detected') {
          guidedGrace = null;
        }
      }

      if (settings.mode === 'strings') {
        // P1-2 CORRIGIDO: se travado manualmente, NUNCA sobrescreve target com res.stringIndex antigo
        const nextTarget = locked !== null ? locked : res.stringIndex;
        if (nextTarget !== null && nextTarget !== target) {
          if (locked === null && lastAutoString !== null && nextTarget !== lastAutoString) {
            lastSwitchTimes.push(now);
            lastSwitchTimes = lastSwitchTimes.filter((t) => now - t < 2500);
            if (lastSwitchTimes.length >= 3) {
              setTip('Travou na corda errada? Toque numa tarraxa para fixar.');
            }
          }
          lastAutoString = nextTarget;
          target = nextTarget;
          wasInTune = false;
          outOfTuneStreak = 0;
          highlight();
        }
      }
      render(res, now);
    } else {
      renderIdle(res.status === 'low_signal', now);
    }
  }

  // ---------- Laço principal (60 fps na agulha com física + estroboscópio + ~30 Hz na análise de áudio) ----------
  function loop(now) {
    if (doc && doc.hidden) {
      rafId = null;
      return;
    }
    rafId = raf(loop);

    const dt = lastFrameMs ? Math.min(50, Math.max(1, now - lastFrameMs)) : 16.6;
    lastFrameMs = now;
    if (Number.isFinite(now) && now > 0) lastClockMs = now;
    const reduced = isReducedMotion();

    const degVal = needlePhysics.step(dt, { reducedMotion: reduced });
    // P2-5 CORRIGIDO: só toca no DOM quando o ângulo muda!
    const degStr = degVal.toFixed(2);
    if (domCache.needleDeg !== degStr) {
      domCache.needleDeg = degStr;
      const needleEl = $('needle');
      if (needleEl && needleEl.style) {
        needleEl.style.transform = `rotate(${degStr}deg)`;
      }
      const bolaEl = $('bola');
      if (bolaEl && bolaEl.style) bolaEl.style.setProperty('--d', (degVal / 72).toFixed(4));
    }

    if (settings.strobe) {
      const deadzoneCents = Math.min(1.5, settings.toleranceCents * 0.45);
      const phase = strobeEngine.step(dt, lastCentsVal, {
        active: lastActiveSignal,
        inTune: wasInTune,
        locked: tuneLockedVisual,
        deadzoneCents,
        reducedMotion: reduced,
      });
      const pxStr = (phase * 24).toFixed(1);
      if (domCache.strobePx !== pxStr) {
        domCache.strobePx = pxStr;
        const trackEl = $('strobeTrack');
        if (trackEl && trackEl.style) {
          trackEl.style.transform = `translate3d(${pxStr}px, 0, 0)`;
        }
      }
    }

    if (!audio.started || audio.playingRef || audio.selfTesting || (!audio.analyser && !audio.workletNode) || !audio.ctx) {
      pausedSinceMs = null;
      return;
    }

    if (audio.ctx.state !== 'running') {
      setMicBar('warn', 'Pausado', 0);
      if (pausedSinceMs === null) pausedSinceMs = now;
      if (now - pausedSinceMs >= 500 && !activeDiagKey) {
        showDiag('ctx_paused', 'Áudio pausado após interrupção. Toque em Tentar de novo.', 'warn');
      }
      return;
    }
    pausedSinceMs = null;

    // Modo economia de bateria (v4.0): 55 ms em bateria baixa vs 33 ms normal
    const analyzeInterval = lowPowerMode ? 55 : 33;
    if (now - lastAnalyzeMs < analyzeInterval) return;
    lastAnalyzeMs = now;

    if (typeof audio.readTimeDomain === 'function') {
      audio.readTimeDomain(audio.buf);
    } else if (audio.analyser && audio.analyser.getFloatTimeDomainData) {
      audio.analyser.getFloatTimeDomainData(audio.buf);
    }

    // Calibração de ambiente (2 s de silêncio — v4.0)
    if (calibrating) {
      const st = calibrator.addFrame(audio.buf, audio.ctx.sampleRate, now);
      const fillEl = $('calibrateFill');
      if (fillEl) fillEl.style.width = `${(st.progress * 100).toFixed(1)}%`;
      setMicBar('warn', 'Calibrando…', Math.max(0, Math.min(1, (st.db + 70) / 64)), 0.15, false);
      if (st.done) {
        finishCalibration(calibrator.finalize(), now);
      }
      return;
    }

    const res = tracker.process(audio.buf, audio.ctx.sampleRate, now);
    handleTrackerResult(res, now);
  }

  // Inicialização visual (P2-8: #app inicia inert enquanto #start está visível)
  applySettings(settings, { persist: false });
  renderIdle(false, 0);
  syncAppInert();
  if (root && root.classList) {
    // Ativa transições suaves de cor somente após o primeiro pintado (P2-6: zero FOUC)
    setTimeout(() => root.classList.add('theme-ready'), 0);
  }

  return {
    getState: () => ({
      settings: { ...settings },
      locked,
      lockedOctavePref,
      target,
      targetIsOctave,
      doneSet: new Set(doneSet),
      doneSubSet: new Set(doneSubSet),
      guided: guided.getSummary(),
      wakeLockActive: wakeLock.isLocked(),
      currentInstrument,
      currentTuning,
      currentStrings,
      activeDiagKey,
      lastChromaticNote,
      lowPowerMode,
      calibrating,
      lastCalibration,
      captureBackend: audio ? audio.captureBackend : 'analyser',
    }),
    applySettings,
    setLock,
    startGuided,
    stopGuided,
    startCalibration,
    clearCalibration,
    runSelfTestUI,
    handleTrackerResult,
    openSettings,
    closeSettings,
    openInstrumentModal,
    closeInstrumentModal,
    openHelpModal,
    closeHelpModal,
    getReferenceTarget,
    tracker,
    audio,
    calibrator,
    batteryMonitor,
    needlePhysics,
    strobeEngine,
    centsHistory,
    guided,
    wakeLock,
    loop,
    stopLoop,
  };
}

// Auto-boot no navegador (ignorado quando importado em testes Node sem DOM)
if (typeof document !== 'undefined' && document.getElementById('app')) {
  initTunerApp();
}
