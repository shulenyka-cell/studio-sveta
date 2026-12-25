/**
 * Настройки и чистая математика режима «Анализ».
 *
 * Здесь нет DOM и WebGL: состояние анализа (режим, граница света и тени,
 * прищур, зеркало) хранится в снимке сцены и истории, а renderer.ts переносит
 * эти же формулы в шейдеры. Светлота считается по линейной яркости sRGB:
 * сначала каналы переводятся в линейный свет, затем складываются с весами
 * Rec. 709 (0.2126, 0.7152, 0.0722) и результат возвращается в sRGB.
 * Поэтому насыщенный синий остаётся тёмным, а зелёный — светлым, как их
 * воспринимает глаз, а не как усредняет каналы компьютер.
 */

export type AnalysisModeId =
  | 'original'
  | 'bw'
  | 'tones2'
  | 'tones3'
  | 'tones5'
  | 'tones7'
  | 'tones9';

export interface AnalysisSettings {
  /** Режим отображения: оригинал, ч/б или 2/3/5/7/9 тонов. */
  mode: AnalysisModeId;
  /** Граница света и тени для двух тонов, проценты [0, 100]. */
  threshold: number;
  /** Степень «прищура», проценты [0, 100]; 0 — без размытия. */
  squint: number;
  /** Горизонтальное отражение готовой картинки. */
  mirrored: boolean;
}

export interface AnalysisModeOption {
  id: AnalysisModeId;
  label: string;
  /** Сколько ступеней оставляет режим; null — не квантует. */
  tones: number | null;
}

/** Порядок кнопок в панели «Анализ». */
export const ANALYSIS_MODES: readonly AnalysisModeOption[] = [
  { id: 'original', label: 'Оригинал', tones: null },
  { id: 'bw', label: 'Ч/Б', tones: null },
  { id: 'tones2', label: '2 тона', tones: 2 },
  { id: 'tones3', label: '3 тона', tones: 3 },
  { id: 'tones5', label: '5 тонов', tones: 5 },
  { id: 'tones7', label: '7 тонов', tones: 7 },
  { id: 'tones9', label: '9 тонов', tones: 9 },
];

export const ANALYSIS_MODE_LABELS: Readonly<Record<AnalysisModeId, string>> = {
  original: 'Оригинал',
  bw: 'Ч/Б',
  tones2: '2 тона',
  tones3: '3 тона',
  tones5: '5 тонов',
  tones7: '7 тонов',
  tones9: '9 тонов',
};

export const DEFAULT_ANALYSIS: AnalysisSettings = {
  mode: 'original',
  threshold: 50,
  squint: 0,
  mirrored: false,
};

/** Максимальный σ «прищура» в долях высоты кадра (при squint = 100). */
export const SQUINT_MAX_SIGMA_RATIO = 0.04;

export function isAnalysisModeId(value: unknown): value is AnalysisModeId {
  return (
    value === 'original' ||
    value === 'bw' ||
    value === 'tones2' ||
    value === 'tones3' ||
    value === 'tones5' ||
    value === 'tones7' ||
    value === 'tones9'
  );
}

function isPercent(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 && value <= 100;
}

/**
 * Строго читает настройки анализа: все четыре поля обязательны, диапазоны
 * 0–100 и логический тип зеркала проверяются. null — снимок невалиден.
 */
export function readAnalysisSettings(raw: unknown): AnalysisSettings | null {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) return null;
  const value = raw as Record<string, unknown>;
  if (!isAnalysisModeId(value.mode)) return null;
  if (!isPercent(value.threshold) || !isPercent(value.squint)) return null;
  if (typeof value.mirrored !== 'boolean') return null;
  return {
    mode: value.mode,
    threshold: value.threshold,
    squint: value.squint,
    mirrored: value.mirrored,
  };
}

export function analysisSettingsEqual(a: AnalysisSettings, b: AnalysisSettings): boolean {
  return (
    a.mode === b.mode &&
    a.threshold === b.threshold &&
    a.squint === b.squint &&
    a.mirrored === b.mirrored
  );
}

/**
 * Нужна ли пост-обработка кадра. В «Оригинале» без прищура и зеркала
 * рендерер идёт прежним прямым путём без промежуточной мишени.
 */
export function isAnalysisActive(settings: AnalysisSettings): boolean {
  return settings.mode !== 'original' || settings.squint > 0 || settings.mirrored;
}

/** Сколько тонов оставляет режим; null — режим не квантует светлоту. */
export function analysisTones(mode: AnalysisModeId): number | null {
  return ANALYSIS_MODES.find((option) => option.id === mode)?.tones ?? null;
}

/** sRGB → линейный свет (та же передаточная функция, что у браузера). */
export function srgbToLinear(channel: number): number {
  const value = Math.min(1, Math.max(0, channel));
  return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
}

/** Линейный свет → sRGB. */
export function linearToSrgb(channel: number): number {
  const value = Math.min(1, Math.max(0, channel));
  if (value <= 0.0031308) return value * 12.92;
  const encoded = 1.055 * value ** (1 / 2.4) - 0.055;
  // При value = 1 IEEE-754 даёт 1.055·1 − 0.055 = 0.9999999999999999;
  // фиксируем точные концы шкалы, не задевая средний диапазон.
  if (encoded >= 1 - 1e-9) return 1;
  return encoded;
}

/**
 * Светлота цветного sRGB-пикселя в шкале 0–1 (перцептуальная, как у серого
 * после sRGB-кодирования). Входные каналы — sRGB в диапазоне 0–1.
 */
export function grayLevel(r: number, g: number, b: number): number {
  const lr = srgbToLinear(r);
  const lg = srgbToLinear(g);
  const lb = srgbToLinear(b);
  const luminance = 0.2126 * lr + 0.7152 * lg + 0.0722 * lb;
  return linearToSrgb(luminance);
}

/** Равномерное квантование светлоты на N ступеней от чёрного до белого. */
export function quantizeTones(level: number, count: number): number {
  const steps = Math.max(2, Math.floor(count));
  const clamped = Math.min(1, Math.max(0, Number.isFinite(level) ? level : 0));
  return Math.round(clamped * (steps - 1)) / (steps - 1);
}

/**
 * Два тона: светлота не ниже границы (threshold/100) — белый, иначе чёрный.
 * Граница 0 делает весь кадр белым, 100 — чёрным, кроме чисто белого.
 */
export function twoTone(level: number, threshold: number): number {
  const boundary = Math.min(100, Math.max(0, Number.isFinite(threshold) ? threshold : 50)) / 100;
  return level >= boundary ? 1 : 0;
}

/**
 * σ гауссова размытия «прищура» в долях высоты кадра: 0 при 0 и
 * SQUINT_MAX_SIGMA_RATIO при 100. Некорректные значения трактуются как 0.
 */
export function squintToSigma(squint: number): number {
  if (!Number.isFinite(squint) || squint <= 0) return 0;
  return (Math.min(100, squint) / 100) * SQUINT_MAX_SIGMA_RATIO;
}
