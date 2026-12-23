// app/settings.js — Configurações persistidas do Afinador (modo, instrumento, afinação, A4, sensibilidade, tolerância, tema)
import { getInstrument, getTuning } from './instruments.js';

export const STORAGE_KEY = 'afinador-vetor-settings-v2';

export const A4_MIN = 430;
export const A4_MAX = 450;
export const TOLERANCE_MIN = 2;
export const TOLERANCE_MAX = 10;

export const SENSITIVITY_PRESETS = {
  low: {
    id: 'low',
    label: 'Baixa',
    desc: 'Ambiente barulhento — filtra mais ruído de fundo',
    snrGate: 2.4,
    minRms: 0.0012,
    minClarity: 0.54,
  },
  normal: {
    id: 'normal',
    label: 'Normal',
    desc: 'Equilibrada para uso diário com violão de nylon',
    snrGate: 1.8,
    minRms: 0.0005,
    minClarity: 0.48,
  },
  high: {
    id: 'high',
    label: 'Alta',
    desc: 'Capta toques bem suaves ou celular mais distante',
    snrGate: 1.35,
    minRms: 0.00025,
    minClarity: 0.44,
  },
};

export const DEFAULT_SETTINGS = Object.freeze({
  mode: 'strings',       // 'strings' | 'chromatic'
  instrument: 'guitar',  // 'guitar' | 'electric' | 'bass' | 'ukulele' | 'cavaquinho' | 'viola' | 'mandolin'
  tuning: 'standard',    // id da afinação dentro do instrumento
  guitarTimbre: 'nylon', // 'nylon' | 'steel' — tipo do violão: leitura do toque e "Ouvir a nota"
  chromaticFlats: false, // P2-1: preferência explícita ♯ / ♭ no modo cromático
  diagnostic: false,     // v3.0: modo diagnóstico (nível, freq bruta, clareza, confiança, janela)
  strobe: false,         // v3.5: estroboscópio visual opcional
  history: false,        // v3.5: gráfico de histórico de cents em tempo real
  haptics: true,         // v3.5: vibração háptica ao travar afinado (quando suportada)
  wakeLock: true,        // v3.5: manter tela sempre acesa enquanto afina
  a4: 440,
  sensitivity: 'normal',
  toleranceCents: 4, // Precisão Normal do Cifra Club: afinada até ±4 cents (±2 exigente, ±7 fácil)
  theme: 'auto',         // 'auto' | 'light' | 'dark'
  micDeviceId: 'default', // v4.0: microfone selecionado ('default' = padrão do sistema)
});

function clampInt(value, min, max, fallback) {
  const n = Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, Math.round(n)));
}

export function sanitizeSettings(raw = {}) {
  const src = raw && typeof raw === 'object' ? raw : {};
  const mode = src.mode === 'chromatic' ? 'chromatic' : 'strings';
  const inst = getInstrument(src.instrument);
  const tuningObj = getTuning(inst.id, src.tuning);
  const a4 = clampInt(src.a4, A4_MIN, A4_MAX, DEFAULT_SETTINGS.a4);
  const toleranceCents = clampInt(
    src.toleranceCents,
    TOLERANCE_MIN,
    TOLERANCE_MAX,
    DEFAULT_SETTINGS.toleranceCents
  );
  const sensitivity = Object.prototype.hasOwnProperty.call(SENSITIVITY_PRESETS, src.sensitivity)
    ? src.sensitivity
    : DEFAULT_SETTINGS.sensitivity;
  const theme = ['auto', 'light', 'dark'].includes(src.theme)
    ? src.theme
    : DEFAULT_SETTINGS.theme;
  const guitarTimbre = src.guitarTimbre === 'steel' ? 'steel' : 'nylon';
  const chromaticFlats = Boolean(src.chromaticFlats);
  const diagnostic = Boolean(src.diagnostic);
  const strobe = Boolean(src.strobe);
  const history = src.history === undefined ? DEFAULT_SETTINGS.history : Boolean(src.history);
  const haptics = src.haptics === undefined ? DEFAULT_SETTINGS.haptics : Boolean(src.haptics);
  const wakeLock = src.wakeLock === undefined ? DEFAULT_SETTINGS.wakeLock : Boolean(src.wakeLock);
  const micDeviceId =
    typeof src.micDeviceId === 'string' && src.micDeviceId.trim().length > 0 && src.micDeviceId.length <= 256
      ? src.micDeviceId.trim()
      : DEFAULT_SETTINGS.micDeviceId;

  return {
    mode,
    instrument: inst.id,
    tuning: tuningObj.id,
    guitarTimbre,
    chromaticFlats,
    diagnostic,
    strobe,
    history,
    haptics,
    wakeLock,
    a4,
    sensitivity,
    toleranceCents,
    theme,
    micDeviceId,
  };
}

export function getSensitivityParams(sensitivity) {
  return SENSITIVITY_PRESETS[sensitivity] ?? SENSITIVITY_PRESETS.normal;
}

export function loadSettings(storage = null) {
  const st = storage ?? (typeof globalThis.localStorage !== 'undefined' ? globalThis.localStorage : null);
  if (!st) return { ...DEFAULT_SETTINGS };
  try {
    const text = st.getItem(STORAGE_KEY);
    if (!text) return { ...DEFAULT_SETTINGS };
    return sanitizeSettings(JSON.parse(text));
  } catch (_) {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSettings(settings, storage = null) {
  const clean = sanitizeSettings(settings);
  const st = storage ?? (typeof globalThis.localStorage !== 'undefined' ? globalThis.localStorage : null);
  if (st) {
    try {
      st.setItem(STORAGE_KEY, JSON.stringify(clean));
    } catch (_) {
      // Modo privado / quota cheia: segue operando em memória
    }
  }
  return clean;
}
