// app/audio-controller.js — Controlador de áudio e ciclo de vida do microfone (v4.0 — testável em Node).
// v4.0 — Robustez:
// - AudioWorklet (./audio-worklet.js) com ring buffer pré-alocado zero-alloc e fallback automático para AnalyserNode;
// - Seleção de microfone (enumerateAudioInputs, setDeviceId, fallback seguro em dispositivo removido);
// - Tratamento completo de todos os erros (sem mic, permissão negada, ocupado, contexto inseguro, dispositivo trocado,
//   interrupção por ligação/iOS, aba em segundo plano, bateria baixa via BatteryMonitor);
// - Autoteste acústico de ponta a ponta (emite tom e confere o caminho de captação sem vazar nós Web Audio).

import { RECOMMENDED_BUFFER_SIZE, detectPitch, cents } from './pitch.js';

export const MIC_RAW_CONSTRAINTS = {
  audio: {
    echoCancellation: false,
    noiseSuppression: false,
    autoGainControl: false,
  },
};

export function buildMicConstraints(deviceId = 'default', raw = true) {
  const base = raw
    ? {
        echoCancellation: false,
        noiseSuppression: false,
        autoGainControl: false,
      }
    : {};
  if (deviceId && deviceId !== 'default') {
    base.deviceId = { exact: deviceId };
  }
  return { audio: Object.keys(base).length > 0 ? base : true };
}

export function classifyMicError(err, mediaDevices, isSecureContext = true) {
  const name = err && err.name ? err.name : '';
  if (isSecureContext === false) return 'insecure_context';
  if (!mediaDevices || !mediaDevices.getUserMedia) return 'unsupported';
  if (name === 'NotAllowedError' || name === 'PermissionDeniedError' || name === 'SecurityError') {
    return 'permission_denied';
  }
  if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
    return 'not_found';
  }
  if (name === 'NotReadableError' || name === 'TrackStartError') {
    return 'in_use';
  }
  if (name === 'OverconstrainedError' || name === 'ConstraintNotSatisfiedError') {
    return 'overconstrained';
  }
  if (name === 'AbortError' || name === 'TimeoutError') {
    return 'interrupted';
  }
  return 'unknown';
}

export function describeMicError(err, mediaDevices, isSecureContext = true) {
  const kind = classifyMicError(err, mediaDevices, isSecureContext);
  const name = err && err.name ? err.name : '';
  if (kind === 'insecure_context' || kind === 'unsupported') {
    return 'Microfone indisponível aqui. Abra o afinador em HTTPS (ou localhost).';
  }
  if (kind === 'permission_denied') {
    return 'Permissão do microfone negada. Libere o microfone nos ajustes do navegador e toque em Tentar de novo.';
  }
  if (kind === 'not_found') {
    return 'Nenhum microfone encontrado neste aparelho. Conecte um microfone e toque em Tentar de novo.';
  }
  if (kind === 'in_use') {
    return 'O microfone está ocupado por outro aplicativo ou ligação. Feche o outro app e toque em Tentar de novo.';
  }
  if (kind === 'overconstrained') {
    return 'O microfone escolhido não está disponível. Selecione outro microfone nos Ajustes ou toque em Tentar de novo.';
  }
  if (kind === 'interrupted') {
    return 'A ativação do microfone foi interrompida. Toque em Tentar de novo.';
  }
  return `Não foi possível ativar o microfone (${err && err.message ? err.message : name || 'erro'}).`;
}

// Monitor leve de bateria baixa (usa navigator.getBattery() quando disponível; degrada silenciosamente no iOS/Safari)
export class BatteryMonitor {
  constructor(deps = {}) {
    this.nav = deps.navigator ?? (typeof navigator !== 'undefined' ? navigator : null);
    this.lowThreshold = deps.lowThreshold ?? 0.15;
    this.onChange = deps.onChange ?? (() => {});
    this.battery = null;
    this.supported = false;
    this.level = 1;
    this.charging = true;
    this.lowBattery = false;
    this._onUpdate = () => this._sync();
  }

  _sync() {
    if (!this.battery) return;
    const lvl = Number.isFinite(this.battery.level) ? this.battery.level : 1;
    const chg = Boolean(this.battery.charging);
    const low = !chg && lvl <= this.lowThreshold;
    const changed = lvl !== this.level || chg !== this.charging || low !== this.lowBattery;
    this.level = lvl;
    this.charging = chg;
    this.lowBattery = low;
    if (changed) {
      this.onChange(this.getStatus());
    }
  }

  getStatus() {
    return {
      supported: this.supported,
      level: this.level,
      charging: this.charging,
      lowBattery: this.lowBattery,
    };
  }

  async start() {
    if (!this.nav || typeof this.nav.getBattery !== 'function') {
      this.supported = false;
      return this.getStatus();
    }
    try {
      const bat = await this.nav.getBattery();
      if (!bat) return this.getStatus();
      this.battery = bat;
      this.supported = true;
      this.level = Number.isFinite(bat.level) ? bat.level : 1;
      this.charging = Boolean(bat.charging);
      this.lowBattery = !this.charging && this.level <= this.lowThreshold;
      if (bat.addEventListener) {
        bat.addEventListener('levelchange', this._onUpdate);
        bat.addEventListener('chargingchange', this._onUpdate);
      }
      this.onChange(this.getStatus());
      return this.getStatus();
    } catch (_) {
      this.supported = false;
      return this.getStatus();
    }
  }

  stop() {
    if (this.battery && this.battery.removeEventListener) {
      this.battery.removeEventListener('levelchange', this._onUpdate);
      this.battery.removeEventListener('chargingchange', this._onUpdate);
    }
    this.battery = null;
  }
}

export function withTimeout(promise, ms, label = 'timeout') {
  let timer = null;
  const timeoutPromise = new Promise((_, reject) => {
    timer = setTimeout(() => {
      const err = new Error(label);
      err.name = 'TimeoutError';
      reject(err);
    }, ms);
  });
  return Promise.race([Promise.resolve(promise), timeoutPromise]).finally(() => {
    if (timer !== null) clearTimeout(timer);
  });
}

// Aplica biquad peaking/bandpass/lowpass in-place em Float32Array
function applyBiquad(buf, sr, type, fc, Q, gainDb = 0) {
  if (fc <= 10 || fc >= sr * 0.45) return;
  const w0 = (2 * Math.PI * fc) / sr;
  const cosW = Math.cos(w0);
  const sinW = Math.sin(w0);
  const alpha = sinW / (2 * Q);
  const A = Math.pow(10, gainDb / 40);

  let b0, b1, b2, a0, a1, a2;
  if (type === 'peaking') {
    b0 = 1 + alpha * A;
    b1 = -2 * cosW;
    b2 = 1 - alpha * A;
    a0 = 1 + alpha / A;
    a1 = -2 * cosW;
    a2 = 1 - alpha / A;
  } else if (type === 'lowpass') {
    b0 = (1 - cosW) * 0.5;
    b1 = 1 - cosW;
    b2 = (1 - cosW) * 0.5;
    a0 = 1 + alpha;
    a1 = -2 * cosW;
    a2 = 1 - alpha;
  } else {
    // bandpass
    b0 = alpha;
    b1 = 0;
    b2 = -alpha;
    a0 = 1 + alpha;
    a1 = -2 * cosW;
    a2 = 1 - alpha;
  }

  const nb0 = b0 / a0, nb1 = b1 / a0, nb2 = b2 / a0;
  const na1 = a1 / a0, na2 = a2 / a0;
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  for (let i = 0; i < buf.length; i++) {
    const x0 = buf[i];
    const y0 = nb0 * x0 + nb1 * x1 + nb2 * x2 - na1 * y1 - na2 * y2;
    x2 = x1; x1 = x0;
    y2 = y1; y1 = y0;
    buf[i] = y0;
  }
}

// Síntese acústica realista de corda dedilhada para "Ouvir a nota" (v3.0: timbre nylon/aço + baixo audível em falante de celular)
export function synthPluck(freq, sr, secs = 2.4, opts = {}) {
  const timbre = opts.timbre ?? 'nylon';
  const n = Math.max(256, Math.floor(sr * secs));
  const out = new Float32Array(n);

  const isBass = timbre === 'bass' || freq < 75;
  const isSteel = timbre === 'steel';
  const maxH = isSteel ? 14 : isBass ? 12 : 11;
  // Posição de toque realista (borda da boca ~22% do comprimento)
  const pluckPos = isSteel ? 0.16 : isBass ? 0.21 : 0.22;
  // Leve inarmonicidade física (mantendo fundamental exata para referência fiel!)
  const B = isSteel ? 0.00012 : isBass ? 0.00008 : 0.00014;
  // Base de decaimento: nylon mais aveludado, agudos morrem mais rápido (h²); baixo preserva médios audíveis (>180 Hz)
  const baseDecay = isBass ? 0.78 : isSteel ? 0.95 : 1.05;

  for (let h = 1; h <= maxH; h++) {
    const fh = freq * h * Math.sqrt(1 + B * (h * h - 1));
    if (fh > sr * 0.44) break;

    // Envelope espectral físico Young-Helmholtz suavizado pela largura do dedo/unha
    const sinPos = Math.abs(Math.sin(Math.PI * h * pluckPos));
    const fingerRoll = isSteel
      ? 1 / (1 + 0.03 * h * h)
      : isBass
        ? 1 / (1 + 0.016 * h * h)
        : 1 / (1 + 0.11 * h * h);
    let amp = (0.35 + 0.65 * sinPos) * (1 / Math.pow(h, isSteel ? 0.85 : isBass ? 0.68 : 1.08)) * fingerRoll;

    // Reforço psicoacústico de harmônicos médios (180–700 Hz) para audibilidade real em alto-falante de celular (P1-5)
    if (isBass) {
      if (h === 1) amp = Math.max(0.68, amp * 0.85);
      else if (h === 2) amp *= 1.15;
      else if (fh >= 175 && fh <= 720) amp *= 2.85;
      else if (h >= 3 && h <= 10) amp *= 1.95;
    } else {
      if (freq < 130 && h === 1) amp *= 1.15;
      if (freq < 130 && h === 2) amp *= 1.35;
      if (freq < 130 && h === 3) amp *= 1.1;
      if (h === 1) amp = Math.max(amp, 0.82);
    }

    const hDecay = isBass
      ? baseDecay + h * 0.14 + h * h * 0.005
      : baseDecay + h * (isSteel ? 0.42 : 0.58) + h * h * (isSteel ? 0.02 : 0.065);
    const w0 = (2 * Math.PI * fh) / sr;
    const ph = ((h * 1.6180339) % 1) * Math.PI * 2;

    // Micro-variação de fase do ataque (bend de +4.5 cents decaindo em 18 ms)
    const bendCents = isBass ? 3.0 : 4.5;
    const bendFactor = (Math.pow(2, bendCents / 1200) - 1);
    const tauBend = 0.018 * sr;

    let phase = ph;
    for (let i = 0; i < n; i++) {
      const bend = i < tauBend * 5 ? bendFactor * Math.exp(-i / tauBend) : 0;
      phase += w0 * (1 + bend);
      const env = Math.exp((-hDecay * i) / sr);
      out[i] += amp * Math.sin(phase) * env;
    }
  }

  // Transiente suave de ataque (unha/polpa tocando a corda nos primeiros ~8 ms)
  const clickLen = Math.min(n, Math.floor(sr * (isSteel ? 0.006 : 0.009)));
  if (clickLen > 16) {
    const clickBuf = new Float32Array(clickLen);
    let seed = Math.round(freq * 137) >>> 0;
    for (let i = 0; i < clickLen; i++) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      const white = (seed / 4294967296) * 2 - 1;
      const env = Math.sin((Math.PI * i) / clickLen) * Math.exp((-i) / (clickLen * 0.35));
      clickBuf[i] = white * env;
    }
    applyBiquad(clickBuf, sr, 'bandpass', isSteel ? 2400 : isBass ? 750 : 1250, 2.2);
    const clickGain = isSteel ? 0.24 : isBass ? 0.18 : 0.19;
    for (let i = 0; i < clickLen; i++) {
      out[i] += clickBuf[i] * clickGain;
    }
  }

  // Ressonância acústica de corpo (biquads suaves de caixa de violão de nylon) e filtro de calor
  if (isBass) {
    applyBiquad(out, sr, 'peaking', 290, 1.4, 7.2);  // presença de harmônicos 180–550 Hz p/ falante de celular (>= 25%)
    applyBiquad(out, sr, 'lowpass', 2600, 0.707);
  } else if (timbre === 'nylon') {
    applyBiquad(out, sr, 'peaking', 102, 4.5, 3.2);  // modo de ar A0
    applyBiquad(out, sr, 'peaking', 204, 4.0, 2.6);  // modo de tampo T1
    applyBiquad(out, sr, 'lowpass', 3600, 0.707);    // calor natural do nylon
  } else {
    applyBiquad(out, sr, 'peaking', 180, 3.5, 1.8);
    applyBiquad(out, sr, 'lowpass', 5400, 0.707);
  }

  // presença na faixa em que o falante do celular rende, e saturação suave para ganhar volume
  applyBiquad(out, sr, 'peaking', 1500, 0.9, 5);
  let pico0 = 0;
  for (let i = 0; i < n; i++) {
    const a = Math.abs(out[i]);
    if (a > pico0) pico0 = a;
  }
  if (pico0 > 1e-9) {
    const k = 2.4 / pico0;
    for (let i = 0; i < n; i++) out[i] = Math.tanh(out[i] * k);
  }

  // Normalização segura com fade-in (4 ms) e fade-out (220 ms) sem cliques
  let peak = 0;
  for (let i = 0; i < n; i++) {
    const a = Math.abs(out[i]);
    if (a > peak) peak = a;
  }
  const atk = Math.max(1, Math.floor(sr * 0.004));
  const rel = Math.max(1, Math.floor(sr * 0.22));
  const norm = peak > 1e-9 ? 0.92 / peak : 1;
  for (let i = 0; i < n; i++) {
    let g = norm;
    if (i < atk) g *= i / atk;
    if (i > n - rel) g *= (n - i) / rel;
    out[i] *= g;
  }
  return out;
}

function makeRefId(stringObj, timbre) {
  if (!stringObj) return '';
  return `${stringObj.name ?? ''}${stringObj.oct ?? ''}:${Math.round((stringObj.f ?? 0) * 10)}:${timbre}`;
}

export class AudioController {
  constructor(deps = {}) {
    this.AudioContextCtor =
      deps.AudioContextCtor ??
      (typeof window !== 'undefined' ? window.AudioContext || window.webkitAudioContext : null);
    this.AudioWorkletNodeCtor =
      deps.AudioWorkletNodeCtor ??
      (typeof window !== 'undefined' && typeof window.AudioWorkletNode === 'function'
        ? window.AudioWorkletNode
        : typeof AudioWorkletNode === 'function'
          ? AudioWorkletNode
          : null);
    this.workletModuleUrl = deps.workletModuleUrl ?? './audio-worklet.js';
    this.enableWorklet = deps.enableWorklet ?? true;
    this.isSecureContext =
      deps.isSecureContext ??
      (typeof window !== 'undefined' && 'isSecureContext' in window ? Boolean(window.isSecureContext) : true);
    this.mediaDevices =
      deps.mediaDevices ??
      (typeof navigator !== 'undefined' ? navigator.mediaDevices : null);
    this.audioSession =
      deps.audioSession !== undefined
        ? deps.audioSession
        : typeof navigator !== 'undefined'
          ? navigator.audioSession
          : null;
    this.isDocumentHidden =
      deps.isDocumentHidden ?? (() => (typeof document !== 'undefined' ? !!document.hidden : false));

    this.resumeTimeoutMs = deps.resumeTimeoutMs ?? 1500;
    this.bufferSize = deps.bufferSize ?? RECOMMENDED_BUFFER_SIZE;
    this.highpassHz = deps.highpassHz ?? 50;
    this.selectedDeviceId = deps.deviceId ?? 'default';

    // Callbacks para a UI / tracker
    this.onMicBar = deps.onMicBar ?? (() => {});
    this.onDiag = deps.onDiag ?? (() => {});
    this.onClearDiag = deps.onClearDiag ?? (() => {});
    this.onRefState = deps.onRefState ?? (() => {});
    this.onTrackerReset = deps.onTrackerReset ?? (() => {});
    this.onStarted = deps.onStarted ?? (() => {});
    this.onAudioStateChange = deps.onAudioStateChange ?? (() => {});
    this.onDevicesChanged = deps.onDevicesChanged ?? (() => {});
    this.onDeviceFallback = deps.onDeviceFallback ?? (() => {});

    this.ctx = null;
    this.analyser = null;
    this.workletNode = null;
    this.workletMuteGain = null;
    this.captureBackend = 'analyser'; // 'worklet' | 'analyser'
    this.hp = null;
    this.src = null;
    this.stream = null;
    this.buf = null;

    // Ring buffer pré-alocado para captura zero-alloc via AudioWorklet (v4.0)
    this.ringBuf = new Float32Array(this.bufferSize);
    this.ringWritePos = 0;
    this.workletFramesReceived = 0;
    this._workletTransfer = [null];

    this.started = false;
    this.playingRef = false;
    this.selfTesting = false;
    this.activeRefId = null;
    this.recovering = false;
    this.activeRefNode = null;
    this.activeRefNodes = null;
    this.refFallbackTimer = null;

    // Controle de concorrência contra corridas (opGen para grafo/mic, refOpId para playReference — P1-2)
    this.opGen = 0;
    this.refOpId = 0;
    this.micPromise = null;
    this.lastActiveDeviceId = null;
  }

  _pushWorkletChunk(chunk) {
    if (!(chunk instanceof Float32Array) || chunk.length === 0) return;
    const ring = this.ringBuf;
    const cap = ring.length;
    const len = chunk.length;
    let wp = this.ringWritePos;
    if (len >= cap) {
      ring.set(chunk.subarray(len - cap), 0);
      this.ringWritePos = 0;
    } else {
      const firstPart = Math.min(len, cap - wp);
      ring.set(chunk.subarray(0, firstPart), wp);
      const rest = len - firstPart;
      if (rest > 0) {
        ring.set(chunk.subarray(firstPart), 0);
        this.ringWritePos = rest;
      } else {
        this.ringWritePos = (wp + firstPart) % cap;
      }
    }
    this.workletFramesReceived++;
  }

  // Lê os últimos `outBuf.length` samples sem alocar objetos (usa AudioWorklet ring buffer ou fallback AnalyserNode)
  readTimeDomain(outBuf = this.buf) {
    if (!outBuf) return false;
    if (this.captureBackend === 'worklet' && this.workletFramesReceived > 0) {
      const ring = this.ringBuf;
      const cap = ring.length;
      const wp = this.ringWritePos;
      if (outBuf.length === cap) {
        const tailLen = cap - wp;
        outBuf.set(ring.subarray(wp, cap), 0);
        if (wp > 0) {
          outBuf.set(ring.subarray(0, wp), tailLen);
        }
        return true;
      }
    }
    if (this.analyser && this.analyser.getFloatTimeDomainData) {
      this.analyser.getFloatTimeDomainData(outBuf);
      return true;
    }
    return false;
  }

  async _setupWorklet(localCtx, gen) {
    this.captureBackend = 'analyser';
    this.workletFramesReceived = 0;
    this.ringWritePos = 0;
    this.ringBuf.fill(0);

    if (
      !this.enableWorklet ||
      !this.AudioWorkletNodeCtor ||
      !localCtx.audioWorklet ||
      typeof localCtx.audioWorklet.addModule !== 'function'
    ) {
      return false;
    }

    try {
      await withTimeout(localCtx.audioWorklet.addModule(this.workletModuleUrl), 1200, 'audioWorklet.addModule timeout');
      if (gen !== this.opGen || this.ctx !== localCtx || localCtx.state === 'closed') {
        return false;
      }
      const node = new this.AudioWorkletNodeCtor(localCtx, 'afinador-capture', {
        numberOfInputs: 1,
        numberOfOutputs: 1,
        channelCount: 1,
        processorOptions: { chunkSize: 1024 },
      });
      // Conecta a um ganho 0 no destination para manter o worklet ativo em todos os navegadores (Chrome/Safari)
      const muteGain = localCtx.createGain();
      muteGain.gain.value = 0;
      this.hp.connect(node);
      node.connect(muteGain);
      muteGain.connect(localCtx.destination);

      if (node.port) {
        node.port.onmessage = (ev) => {
          if (this.workletNode !== node) return;
          const chunk = ev.data;
          if (chunk instanceof Float32Array) {
            this._pushWorkletChunk(chunk);
            // Devolve o buffer transferível para o pool reciclável do worklet (zero alocação!)
            try {
              this._workletTransfer[0] = chunk.buffer;
              node.port.postMessage(chunk, this._workletTransfer);
              this._workletTransfer[0] = null;
            } catch (_) {
              this._workletTransfer[0] = null;
            }
          }
        };
      }
      this.workletNode = node;
      this.workletMuteGain = muteGain;
      this.captureBackend = 'worklet';
      return true;
    } catch (_) {
      // Fallback silencioso e transparente para AnalyserNode
      this._teardownWorklet();
      this.captureBackend = 'analyser';
      return false;
    }
  }

  _teardownWorklet() {
    if (this.workletNode) {
      if (this.workletNode.port) {
        try { this.workletNode.port.postMessage('stop'); } catch (_) {}
        this.workletNode.port.onmessage = null;
      }
      try { this.workletNode.disconnect(); } catch (_) {}
      this.workletNode = null;
    }
    if (this.workletMuteGain) {
      try { this.workletMuteGain.disconnect(); } catch (_) {}
      this.workletMuteGain = null;
    }
    this.workletFramesReceived = 0;
    this.ringWritePos = 0;
    this.captureBackend = 'analyser';
  }

  async enumerateAudioInputs() {
    if (!this.mediaDevices || typeof this.mediaDevices.enumerateDevices !== 'function') {
      return [{ deviceId: 'default', label: 'Microfone padrão', isDefault: true }];
    }
    try {
      const devices = await this.mediaDevices.enumerateDevices();
      const inputs = (devices || []).filter((d) => d && d.kind === 'audioinput');
      const list = [{ deviceId: 'default', label: 'Microfone padrão (automático)', isDefault: true }];
      let unnamedCount = 0;
      const seen = new Set(['default', '']);
      for (const d of inputs) {
        const id = d.deviceId || '';
        if (!id || seen.has(id)) continue;
        seen.add(id);
        unnamedCount++;
        const lbl = d.label && d.label.trim() ? d.label.trim() : `Microfone ${unnamedCount}`;
        list.push({ deviceId: id, label: lbl, isDefault: false });
      }
      return list;
    } catch (_) {
      return [{ deviceId: 'default', label: 'Microfone padrão (automático)', isDefault: true }];
    }
  }

  async setDeviceId(deviceId) {
    const nextId = typeof deviceId === 'string' && deviceId.trim() ? deviceId.trim() : 'default';
    if (nextId === this.selectedDeviceId && this.getActiveTrack()?.readyState === 'live') {
      return true;
    }
    this.selectedDeviceId = nextId;
    if (!this.started || !this.ctx || this.ctx.state === 'closed') {
      return true;
    }
    if (this.playingRef) {
      this.stopRefPlayback({ restoreMic: false });
    }
    try {
      await this.openMic(this.opGen);
      return true;
    } catch (e) {
      this.onMicBar('err', 'Sem microfone', 0);
      this.onDiag('device_switch_err', describeMicError(e, this.mediaDevices, this.isSecureContext), 'err');
      this.onAudioStateChange('error');
      return false;
    }
  }

  async handleDeviceChange() {
    const inputs = await this.enumerateAudioInputs();
    this.onDevicesChanged(inputs);
    if (!this.started || this.playingRef || this.selfTesting || this.isDocumentHidden()) {
      return false;
    }
    // Se o dispositivo selecionado desapareceu, volta para o padrão automaticamente
    if (this.selectedDeviceId !== 'default' && !inputs.some((d) => d.deviceId === this.selectedDeviceId)) {
      this.selectedDeviceId = 'default';
      this.onDeviceFallback('default', 'Microfone anterior desconectado — voltando para o microfone padrão.');
      try {
        await this.openMic(this.opGen);
        return true;
      } catch (e) {
        this.onMicBar('err', 'Sem microfone', 0);
        this.onDiag('device_removed', describeMicError(e, this.mediaDevices, this.isSecureContext), 'err');
        this.onAudioStateChange('error');
        return false;
      }
    }
    const track = this.getActiveTrack();
    if (!track || track.readyState !== 'live' || track.muted) {
      return this.handleResumeOnWake();
    }
    return true;
  }

  _setSession(type) {
    try {
      if (this.audioSession) this.audioSession.type = type;
    } catch (_) {}
  }

  setHighpassFrequency(hz) {
    if (!Number.isFinite(hz) || hz < 15 || hz > 200) return;
    this.highpassHz = hz;
    if (this.hp && this.hp.frequency) {
      try {
        this.hp.frequency.value = hz;
      } catch (_) {}
    }
  }

  getActiveTrack() {
    if (!this.stream || !this.stream.getAudioTracks) return null;
    const tracks = this.stream.getAudioTracks();
    return tracks && tracks.length ? tracks[0] : null;
  }

  _stopStream(st) {
    if (!st || !st.getTracks) return;
    st.getTracks().forEach((t) => {
      t.onended = null;
      t.onmute = null;
      t.onunmute = null;
      try { t.stop(); } catch (_) {}
    });
  }

  // P1-6 (rev3.0) CORRIGIDO: desconecta node, compressor e gain para zerar vazamento em ctx.destination
  _disconnectRefNodes({ stopSource = false } = {}) {
    const bundle = this.activeRefNodes;
    const node = bundle ? bundle.node : this.activeRefNode;
    this.activeRefNode = null;
    this.activeRefNodes = null;
    if (node) {
      node.onended = null;
      if (stopSource) {
        try { node.stop(); } catch (_) {}
      }
      try { node.disconnect(); } catch (_) {}
    }
    if (bundle) {
      if (bundle.comp) {
        try { bundle.comp.disconnect(); } catch (_) {}
      }
      if (bundle.gain) {
        try { bundle.gain.disconnect(); } catch (_) {}
      }
    }
  }

  stopRefPlayback({ restoreMic = false } = {}) {
    // P1-2 CORRIGIDO: invalida qualquer playReference() aguardando await ctx.resume()
    this.refOpId++;
    if (this.refFallbackTimer !== null) {
      clearTimeout(this.refFallbackTimer);
      this.refFallbackTimer = null;
    }
    this._disconnectRefNodes({ stopSource: true });
    const wasPlaying = this.playingRef;
    this.playingRef = false;
    this.activeRefId = null;
    if (wasPlaying) {
      this.onRefState(false, null);
    }
    if (restoreMic) {
      this._restoreMicAfterRef(this.opGen);
    }
  }

  _restoreMicAfterRef(gen) {
    if (gen !== this.opGen) return;
    this._setSession('play-and-record');

    // P1-1 CORRIGIDO: se o AudioContext foi interrompido/suspenso durante "Ouvir a nota",
    // sempre mostra o estado Pausado e o banner #diag com botão "Tentar de novo"!
    if (!this.ctx || this.ctx.state !== 'running') {
      this.onMicBar('warn', 'Pausado', 0);
      this.onDiag('ctx_paused', 'Áudio pausado após interrupção. Toque em Tentar de novo.', 'warn');
      this.onAudioStateChange('paused');
      return;
    }

    const curTrack = this.getActiveTrack();
    if (curTrack && curTrack.readyState === 'live') {
      curTrack.enabled = true;
      this.onMicBar('live', 'Ouvindo', 0, 0.15, false);
      this.onAudioStateChange('running');
    } else {
      this.openMic(gen).catch((e) => {
        if (gen === this.opGen) {
          this.onMicBar('err', 'Sem microfone', 0);
          this.onDiag('ref_reopen', describeMicError(e, this.mediaDevices, this.isSecureContext), 'err');
          this.onAudioStateChange('error');
        }
      });
    }
  }

  closeMic() {
    if (this.src) {
      try { this.src.disconnect(); } catch (_) {}
      this.src = null;
    }
    if (this.stream) {
      this._stopStream(this.stream);
      this.stream = null;
    }
  }

  closeAudioContext() {
    this.stopRefPlayback({ restoreMic: false });
    this._teardownWorklet();
    this.closeMic();
    if (this.ctx) {
      this.ctx.onstatechange = null;
      try { this.ctx.close(); } catch (_) {}
      this.ctx = null;
    }
    this.analyser = null;
    this.hp = null;
  }

  async openMic(expectedGen = this.opGen) {
    if (this.micPromise) {
      return this.micPromise;
    }

    const run = (async () => {
      this.closeMic();
      this._setSession('play-and-record');
      if (!this.mediaDevices || !this.mediaDevices.getUserMedia) {
        throw new Error('getUserMedia indisponível');
      }

      const targetDev = this.selectedDeviceId || 'default';
      let newStream = null;
      try {
        newStream = await this.mediaDevices.getUserMedia(buildMicConstraints(targetDev, true));
      } catch (err) {
        const name = err && err.name ? err.name : '';
        if (name === 'OverconstrainedError' || name === 'TypeError' || (targetDev !== 'default' && name === 'NotFoundError')) {
          if (targetDev !== 'default') {
            this.selectedDeviceId = 'default';
            this.onDeviceFallback('default', 'Microfone salvo indisponível — usando microfone padrão.');
            try {
              newStream = await this.mediaDevices.getUserMedia(MIC_RAW_CONSTRAINTS);
            } catch (_) {
              newStream = await this.mediaDevices.getUserMedia({ audio: true });
            }
          } else {
            newStream = await this.mediaDevices.getUserMedia({ audio: true });
          }
        } else {
          throw err;
        }
      }

      if (expectedGen !== this.opGen || !this.ctx || this.ctx.state === 'closed' || !this.hp) {
        this._stopStream(newStream);
        return;
      }

      if (this.stream) {
        this._stopStream(this.stream);
      }
      this.stream = newStream;
      this.ringBuf.fill(0);
      this.ringWritePos = 0;

      const track = this.getActiveTrack();
      if (track) {
        track.enabled = true;
        if (track.getSettings) {
          try {
            const st = track.getSettings();
            if (st && st.deviceId) this.lastActiveDeviceId = st.deviceId;
          } catch (_) {}
        }
        track.onended = () => {
          if (this.started && !this.playingRef && track === this.getActiveTrack()) {
            this.onMicBar('err', 'Desconectado', 0);
            this.onDiag('track_ended', 'O microfone foi interrompido ou desconectado. Toque em Tentar de novo.', 'err');
            this.onAudioStateChange('disconnected');
          }
        };
        track.onmute = () => {
          if (this.started && !this.playingRef && track === this.getActiveTrack()) {
            this.onMicBar('warn', 'Sem sinal', 0);
            this.onDiag('track_muted', 'Microfone silenciado pelo sistema ou ligação. Toque em Tentar de novo.', 'warn');
            this.onAudioStateChange('paused');
          }
        };
        track.onunmute = () => {
          if (this.started && !this.playingRef && track === this.getActiveTrack()) {
            this.onClearDiag('track_muted');
            this.onAudioStateChange('running');
          }
        };
      }

      this.src = this.ctx.createMediaStreamSource(this.stream);
      this.src.connect(this.hp);
      this.onTrackerReset();
      this.onClearDiag();
      this.onMicBar('live', 'Ouvindo', 0, 0.15, false);
      this.onAudioStateChange('running');

      // Atualiza lista de microfones agora que a permissão foi concedida (rótulos reais aparecem pós-permissão)
      this.enumerateAudioInputs().then((inputs) => {
        if (expectedGen === this.opGen) this.onDevicesChanged(inputs);
      });
    })();

    this.micPromise = run;
    try {
      await run;
    } finally {
      if (this.micPromise === run) {
        this.micPromise = null;
      }
    }
  }

  async initAudioGraph(gen = ++this.opGen) {
    this.closeAudioContext();
    if (!this.AudioContextCtor) {
      throw new Error('AudioContext indisponível neste navegador');
    }
    const localCtx = new this.AudioContextCtor();
    this.ctx = localCtx;

    // Interrupção por ligação / iOS mesmo durante playingRef encerra a referência, libera Wake Lock e exibe "Tentar de novo"
    localCtx.onstatechange = () => {
      if (!this.started || this.ctx !== localCtx) return;
      if (localCtx.state === 'interrupted' || localCtx.state === 'suspended') {
        if (this.playingRef) {
          this.stopRefPlayback({ restoreMic: false });
        }
        this.onMicBar('warn', 'Pausado', 0);
        this.onDiag('ctx_paused', 'Áudio pausado após interrupção. Toque em Tentar de novo.', 'warn');
        this.onAudioStateChange('paused');
      } else if (localCtx.state === 'running' && !this.playingRef) {
        this.onClearDiag('ctx_paused');
        this.onAudioStateChange('running');
      }
    };

    await withTimeout(localCtx.resume(), this.resumeTimeoutMs, 'AudioContext.resume timeout');

    if (gen !== this.opGen || this.ctx !== localCtx) {
      try { localCtx.close(); } catch (_) {}
      return;
    }

    this.hp = localCtx.createBiquadFilter();
    this.hp.type = 'highpass';
    this.hp.frequency.value = this.highpassHz;
    this.hp.Q.value = 0.707;

    this.analyser = localCtx.createAnalyser();
    this.analyser.fftSize = this.bufferSize;
    this.analyser.smoothingTimeConstant = 0;

    this.hp.connect(this.analyser);
    this.buf = new Float32Array(this.analyser.fftSize);
    if (this.ringBuf.length !== this.analyser.fftSize) {
      this.ringBuf = new Float32Array(this.analyser.fftSize);
    }

    // Tenta ativar AudioWorklet com fallback automático e transparente para AnalyserNode (v4.0)
    await this._setupWorklet(localCtx, gen);
    if (gen !== this.opGen || this.ctx !== localCtx) {
      return;
    }

    await this.openMic(gen);
  }

  async start() {
    const gen = ++this.opGen;
    this.recovering = false;
    await this.initAudioGraph(gen);
    if (gen !== this.opGen) return false;
    this.started = true;
    this.onStarted();
    return true;
  }

  async retryAudio() {
    const gen = ++this.opGen;
    this.recovering = false;
    this.stopRefPlayback({ restoreMic: false });
    this.micPromise = null;
    this.onMicBar('warn', 'Religando…', 0);

    try {
      await this.initAudioGraph(gen);
      if (gen !== this.opGen) return false;
      this.started = true;
      this.onClearDiag();
      this.onStarted();
      return true;
    } catch (e) {
      if (gen === this.opGen) {
        this.onMicBar('err', 'Sem microfone', 0);
        this.onDiag('retry_err', describeMicError(e, this.mediaDevices, this.isSecureContext), 'err');
        this.onAudioStateChange('error');
      }
      throw e;
    }
  }

  async handleResumeOnWake() {
    if (!this.started || this.recovering || this.isDocumentHidden()) return false;

    // P1-1 CORRIGIDO: se voltou ao app durante "Ouvir a nota" mas o contexto foi interrompido pelo iOS,
    // encerra a reprodução imediatamente e prossegue para retomar ou abrir o diagnóstico.
    if (this.playingRef) {
      if (this.ctx && this.ctx.state === 'running') {
        return false;
      }
      this.stopRefPlayback({ restoreMic: false });
    }

    const gen = this.opGen;
    this.recovering = true;
    try {
      if (!this.ctx || this.ctx.state === 'closed') {
        this.onMicBar('warn', 'Pausado', 0);
        this.onDiag('wake_need_tap', 'Microfone pausado. Toque em Tentar de novo para continuar.', 'warn');
        return false;
      }

      if (this.ctx.state === 'suspended' || this.ctx.state === 'interrupted') {
        await withTimeout(this.ctx.resume(), this.resumeTimeoutMs, 'resume sem gesto expirou');
      }

      if (gen !== this.opGen) return false;

      const track = this.getActiveTrack();
      if (!track || track.readyState !== 'live' || track.muted) {
        if (this.ctx.state === 'running') {
          await withTimeout(this.openMic(gen), 3000, 'reabertura do mic expirou');
        } else {
          this.onMicBar('warn', 'Pausado', 0);
          this.onDiag('wake_need_tap', 'Microfone pausado. Toque em Tentar de novo para continuar.', 'warn');
          return false;
        }
      } else if (this.ctx.state === 'running') {
        track.enabled = true;
        this.onClearDiag();
        this.onMicBar('live', 'Ouvindo', 0, 0.15, false);
      } else {
        this.onMicBar('warn', 'Pausado', 0);
        this.onDiag('wake_need_tap', 'Microfone pausado. Toque em Tentar de novo para continuar.', 'warn');
        return false;
      }
      return true;
    } catch (_) {
      if (gen === this.opGen) {
        this.onMicBar('warn', 'Pausado', 0);
        this.onDiag('wake_need_tap', 'Microfone pausado. Toque em Tentar de novo para continuar.', 'warn');
      }
      return false;
    } finally {
      this.recovering = false;
    }
  }

  // Reproduz nota de referência mantendo stream vivo.
  // P2-4 CORRIGIDO: clicar na mesma nota para o som; clicar em outra nota troca imediatamente.
  async playReference(stringObj, opts = {}) {
    if (!this.ctx || this.ctx.state === 'closed' || !stringObj || !Number.isFinite(stringObj.f)) return false;

    const timbre = opts.timbre ?? 'nylon';
    const refId = makeRefId(stringObj, timbre);

    if (this.playingRef) {
      if (this.activeRefId === refId && !opts.forceRestart) {
        this.stopRefPlayback({ restoreMic: true });
        return false;
      }
      this.stopRefPlayback({ restoreMic: false });
    }

    const gen = this.opGen;
    const myRefOp = ++this.refOpId;
    this.playingRef = true;
    this.activeRefId = refId;
    this.onRefState(true, stringObj);
    this.onMicBar('warn', 'Tocando', 0);

    const track = this.getActiveTrack();
    if (track) track.enabled = false;
    this._setSession('playback');

    const finishRef = () => {
      if (this.refFallbackTimer !== null) {
        clearTimeout(this.refFallbackTimer);
        this.refFallbackTimer = null;
      }
      if (gen !== this.opGen || myRefOp !== this.refOpId) return;
      this._disconnectRefNodes({ stopSource: false });
      this.playingRef = false;
      this.activeRefId = null;
      this.onRefState(false, null);
      this._restoreMicAfterRef(gen);
    };

    try {
      await withTimeout(this.ctx.resume(), this.resumeTimeoutMs, 'resume playRef expirou');
      // P1-2 CORRIGIDO: aborta imediatamente se stopRefPlayback() ou outra chamada ocorreu durante await resume()
      if (gen !== this.opGen || myRefOp !== this.refOpId || !this.playingRef || !this.ctx || this.ctx.state === 'closed') {
        return false;
      }

      const secs = opts.secs ?? 2.3;
      const data = synthPluck(stringObj.f, this.ctx.sampleRate, secs, { timbre });
      const ab = this.ctx.createBuffer(1, data.length, this.ctx.sampleRate);
      if (ab.copyToChannel) ab.copyToChannel(data, 0);
      else ab.getChannelData(0).set(data);

      const node = this.ctx.createBufferSource();
      node.buffer = ab;
      const comp = this.ctx.createDynamicsCompressor();
      comp.threshold.value = -18;
      comp.ratio.value = 6;
      const gain = this.ctx.createGain();
      gain.gain.value = 2.2;
      node.connect(comp);
      comp.connect(gain);
      gain.connect(this.ctx.destination);

      this.activeRefNode = node;
      this.activeRefNodes = { node, comp, gain };
      node.onended = () => finishRef();
      this.refFallbackTimer = setTimeout(() => finishRef(), Math.round((secs + 0.5) * 1000));
      node.start();
      return true;
    } catch (_) {
      finishRef();
      if (gen === this.opGen) {
        this.onDiag('ref_err', 'Não foi possível tocar a referência agora.', 'warn');
      }
      return false;
    }
  }

  // Autoteste acústico de ponta a ponta (v4.0):
  // Emite um tom curto (padrão 440 Hz) mantendo o microfone aberto e confere se o caminho
  // alto-falante -> microfone -> AudioWorklet/AnalyserNode -> detector de pitch está saudável.
  async runSelfTest(opts = {}) {
    const targetHz = Number.isFinite(opts.targetHz) ? opts.targetHz : 440;
    const durationMs = Math.max(300, Math.min(2500, Number(opts.durationMs) || 1000));
    const sampleStepMs = Math.max(20, Math.min(100, Number(opts.sampleStepMs) || 50));
    const onProgress = opts.onProgress ?? (() => {});

    if (!this.started || !this.ctx || this.ctx.state !== 'running' || !this.buf) {
      return {
        ok: false,
        status: 'unavailable',
        targetHz,
        detectedHz: null,
        centsError: null,
        maxRms: 0,
        backend: this.captureBackend,
        message: 'Ative o microfone antes de rodar o autoteste.',
      };
    }

    if (this.selfTesting) {
      return {
        ok: false,
        status: 'busy',
        targetHz,
        detectedHz: null,
        centsError: null,
        maxRms: 0,
        backend: this.captureBackend,
        message: 'Autoteste já está em andamento.',
      };
    }

    if (this.playingRef) {
      this.stopRefPlayback({ restoreMic: false });
    }

    const track = this.getActiveTrack();
    if (track) track.enabled = true;

    this.selfTesting = true;
    const gen = this.opGen;
    const sr = this.ctx.sampleRate || 48000;
    let node = null;
    let gain = null;

    try {
      // Gera tom limpo com leve 2º/3º harmônico para passar bem em alto-falante de celular
      const secs = durationMs / 1000;
      const nSamples = Math.max(256, Math.floor(sr * secs));
      const tone = new Float32Array(nSamples);
      const atk = Math.floor(sr * 0.025);
      const rel = Math.floor(sr * 0.06);
      for (let i = 0; i < nSamples; i++) {
        const t = i / sr;
        let env = 1;
        if (i < atk) env = i / atk;
        else if (i > nSamples - rel) env = (nSamples - i) / rel;
        tone[i] =
          env *
          (0.65 * Math.sin(2 * Math.PI * targetHz * t) +
            0.22 * Math.sin(2 * Math.PI * targetHz * 2 * t) +
            0.08 * Math.sin(2 * Math.PI * targetHz * 3 * t));
      }

      const ab = this.ctx.createBuffer(1, tone.length, sr);
      if (ab.copyToChannel) ab.copyToChannel(tone, 0);
      else ab.getChannelData(0).set(tone);

      node = this.ctx.createBufferSource();
      node.buffer = ab;
      gain = this.ctx.createGain();
      gain.gain.value = 0.55;
      node.connect(gain);
      gain.connect(this.ctx.destination);
      node.start();

      let maxRms = 0;
      let nonZeroFrames = 0;
      let totalFrames = 0;
      const matchedFreqs = [];
      const steps = Math.max(4, Math.floor(durationMs / sampleStepMs));

      for (let s = 0; s < steps; s++) {
        await new Promise((r) => setTimeout(r, sampleStepMs));
        if (gen !== this.opGen || !this.ctx || this.ctx.state !== 'running') {
          return {
            ok: false,
            status: 'interrupted',
            targetHz,
            detectedHz: null,
            centsError: null,
            maxRms,
            backend: this.captureBackend,
            message: 'Autoteste interrompido.',
          };
        }
        onProgress((s + 1) / steps);
        if (!this.readTimeDomain(this.buf)) continue;
        totalFrames++;
        let sq = 0;
        let peak = 0;
        for (let i = 0; i < this.buf.length; i++) {
          const v = this.buf[i];
          sq += v * v;
          const av = Math.abs(v);
          if (av > peak) peak = av;
        }
        const rms = Math.sqrt(sq / this.buf.length);
        if (rms > maxRms) maxRms = rms;
        if (peak >= 1e-7) nonZeroFrames++;

        // Ignora os primeiros ~120 ms (latência acústica + ataque)
        if (s * sampleStepMs < 120) continue;
        const det = detectPitch(this.buf, sr, {
          minF: targetHz * 0.6,
          maxF: targetHz * 1.6,
          minRms: 0.0003,
          snrGate: 1.4,
          minClarity: 0.45,
          checkAttack: false,
        });
        if (det && Math.abs(cents(det.freq, targetHz)) <= 30) {
          matchedFreqs.push(det.freq);
        }
      }

      const backendLabel = this.captureBackend === 'worklet' ? 'AudioWorklet' : 'AnalyserNode';
      if (nonZeroFrames === 0) {
        return {
          ok: false,
          status: 'no_mic_signal',
          targetHz,
          detectedHz: null,
          centsError: null,
          maxRms: 0,
          backend: this.captureBackend,
          message: `Microfone sem sinal (${backendLabel}). Verifique permissões ou troque o microfone nos Ajustes.`,
        };
      }

      if (matchedFreqs.length >= 2) {
        matchedFreqs.sort((a, b) => a - b);
        const medFreq = matchedFreqs[matchedFreqs.length >> 1];
        const errC = cents(medFreq, targetHz);
        const sign = errC > 0 ? '+' : '';
        return {
          ok: true,
          status: 'pass',
          targetHz,
          detectedHz: medFreq,
          centsError: errC,
          maxRms,
          backend: this.captureBackend,
          message: `✓ Microfone e captação OK (${medFreq.toFixed(1).replace('.', ',')} Hz · ${sign}${errC.toFixed(1).replace('.', ',')} c · ${backendLabel}).`,
        };
      }

      return {
        ok: false,
        status: 'not_heard',
        targetHz,
        detectedHz: null,
        centsError: null,
        maxRms,
        backend: this.captureBackend,
        message: `Captação ativa (${backendLabel}), mas o microfone não ouviu o tom. Verifique volume/fones e toque uma corda.`,
      };
    } catch (_) {
      return {
        ok: false,
        status: 'error',
        targetHz,
        detectedHz: null,
        centsError: null,
        maxRms: 0,
        backend: this.captureBackend,
        message: 'Não foi possível concluir o autoteste neste navegador.',
      };
    } finally {
      if (node) {
        try { node.stop(); } catch (_) {}
        try { node.disconnect(); } catch (_) {}
      }
      if (gain) {
        try { gain.disconnect(); } catch (_) {}
      }
      this.selfTesting = false;
      this.onTrackerReset();
    }
  }
}
