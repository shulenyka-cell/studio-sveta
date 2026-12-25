/**
 * Чистая математика этапа 23 «Композиция и визирование».
 *
 * Здесь нет DOM, WebGL и импортов из main.ts/renderer.ts: только типы и
 * формулы, которые одинаково работают в браузере и в Node-тестах.
 * Направляющие и рамка формата задаются в CSS-пикселях переданного
 * прямоугольника (свободной области кадра), визир измеряет отрезок по двум
 * точкам, пипетка форматирует sRGB-пробу и считает светлоту через
 * `grayLevel` из analysis.ts (Rec. 709), а фон вне WebGL — по тем же stop-ам
 * EXPORT_BACKGROUND, что CSS и PNG.
 */

import { grayLevel } from './analysis';
import { layoutInfo } from './framing';
import { EXPORT_BACKGROUND, PHOTO_RATIOS, findPhotoRatio, type PhotoRatioId } from './photoExport';

export type GuideId = 'none' | 'thirds' | 'golden' | 'diagonals' | 'grid';
export type FrameFormat = 'free' | PhotoRatioId;

export interface CompositionSettings {
  /** Направляющие; 'none' по умолчанию. */
  guide: GuideId;
  /** Рамка формата-ориентира; 'free' по умолчанию. */
  frame: FrameFormat;
  /** Режим силуэта; false по умолчанию. */
  silhouette: boolean;
}

export const DEFAULT_COMPOSITION: CompositionSettings = {
  guide: 'none',
  frame: 'free',
  silhouette: false,
};

export interface CompositionGuideOption {
  id: GuideId;
  /** Короткая подпись на чипе. */
  label: string;
  /** Полное описание для VoiceOver. */
  ariaLabel: string;
}

/** Порядок чипов направляющих в панели «Композиция». */
export const COMPOSITION_GUIDES: readonly CompositionGuideOption[] = [
  { id: 'none', label: 'Нет', ariaLabel: 'Без направляющих' },
  { id: 'thirds', label: 'Трети', ariaLabel: 'Направляющие: правило третей' },
  { id: 'golden', label: 'Золото', ariaLabel: 'Направляющие: золотое сечение' },
  { id: 'diagonals', label: 'Диагонали', ariaLabel: 'Направляющие: диагонали и золотые диагонали' },
  { id: 'grid', label: 'Сетка', ariaLabel: 'Направляющие: модульная сетка шесть на четыре' },
];

export interface FrameFormatOption {
  id: FrameFormat;
  label: string;
  ariaLabel: string;
}

/** Порядок кнопок рамки: свободный кадр и пять форматов снимка из photoExport.ts. */
export const FRAME_FORMATS: readonly FrameFormatOption[] = [
  { id: 'free', label: 'Свободно', ariaLabel: 'Свободная рамка без формата' },
  ...PHOTO_RATIOS.map((ratio) => ({
    id: ratio.id as FrameFormat,
    label: ratio.label,
    ariaLabel: `Рамка-ориентир формата ${ratio.label} (${ratio.description})`,
  })),
];

/** Подписи форматов для озвучки: «Свободно», «1:1», … */
export const FRAME_FORMAT_LABELS: Readonly<Record<FrameFormat, string>> = {
  free: 'Свободно',
  '1:1': '1:1',
  '4:5': '4:5',
  '2:3': '2:3',
  '3:4': '3:4',
  '16:9': '16:9',
};

/** Доля золотого сечения (большая часть): (√5 − 1) / 2 ≈ 0.618034. */
export const GOLDEN_RATIO = (Math.sqrt(5) - 1) / 2;

/** Отступ рамки ориентира от границ свободной области (CSS px). */
export const FRAME_INSET = 12;

export interface Point {
  x: number;
  y: number;
}

export interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface GuideSegment {
  a: Point;
  b: Point;
  /** Центральные оси модульной сетки 6×4 (вертикаль x = 1/2 и горизонталь y = 1/2). */
  emphasis?: boolean;
}

export function isGuideId(value: unknown): value is GuideId {
  return (
    value === 'none' ||
    value === 'thirds' ||
    value === 'golden' ||
    value === 'diagonals' ||
    value === 'grid'
  );
}

export function isFrameFormat(value: unknown): value is FrameFormat {
  return value === 'free' || findPhotoRatio(value as string | null | undefined) !== undefined;
}

/**
 * Строго читает настройки композиции: объект (не массив), guide из
 * перечисления, frame — 'free' или id из PHOTO_RATIOS, silhouette — boolean.
 * Любое нарушение → null (снимок невалиден).
 */
export function readCompositionSettings(raw: unknown): CompositionSettings | null {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) return null;
  const value = raw as Record<string, unknown>;
  if (!isGuideId(value.guide)) return null;
  if (!isFrameFormat(value.frame)) return null;
  if (typeof value.silhouette !== 'boolean') return null;
  return { guide: value.guide, frame: value.frame, silhouette: value.silhouette };
}

export function compositionSettingsEqual(a: CompositionSettings, b: CompositionSettings): boolean {
  return a.guide === b.guide && a.frame === b.frame && a.silhouette === b.silhouette;
}

function isValidRect(rect: Rect | null | undefined): rect is Rect {
  return (
    rect !== null &&
    typeof rect === 'object' &&
    Number.isFinite(rect.x) &&
    Number.isFinite(rect.y) &&
    Number.isFinite(rect.width) &&
    Number.isFinite(rect.height) &&
    rect.width > 0 &&
    rect.height > 0
  );
}

function vertical(x: number, rect: Rect, emphasis = false): GuideSegment {
  const segment: GuideSegment = { a: { x, y: rect.y }, b: { x, y: rect.y + rect.height } };
  if (emphasis) segment.emphasis = true;
  return segment;
}

function horizontal(y: number, rect: Rect, emphasis = false): GuideSegment {
  const segment: GuideSegment = { a: { x: rect.x, y }, b: { x: rect.x + rect.width, y } };
  if (emphasis) segment.emphasis = true;
  return segment;
}

/**
 * Отрезки направляющих в координатах переданного прямоугольника (CSS px).
 * Порядок стабилен: сначала вертикали, затем горизонтали (для diagonals —
 * две главные диагонали, затем четыре золотые). nil/невалидный прямоугольник → [].
 *
 * - thirds: вертикали x = 1/3, 2/3 и горизонтали y = 1/3, 2/3;
 * - golden: вертикали и горизонтали на 0.381966… и 0.618034…;
 * - diagonals: обе главные диагонали и четыре золотые из углов к точкам
 *   0.618 / 0.382 на противоположных боковых сторонах (симметрично по обеим осям);
 * - grid: сетка 6×4 — 5 внутренних вертикалей и 3 внутренние горизонтали;
 *   центральные оси отмечены emphasis (совпадают с линиями сетки, не дублируются).
 */
export function guideSegments(guide: GuideId, rect: Rect): GuideSegment[] {
  if (!isValidRect(rect)) return [];
  if (guide === 'none') return [];
  const { x, y, width: w, height: h } = rect;

  if (guide === 'thirds') {
    return [
      vertical(x + w / 3, rect),
      vertical(x + (2 * w) / 3, rect),
      horizontal(y + h / 3, rect),
      horizontal(y + (2 * h) / 3, rect),
    ];
  }

  if (guide === 'golden') {
    const near = 1 - GOLDEN_RATIO;
    return [
      vertical(x + w * near, rect),
      vertical(x + w * GOLDEN_RATIO, rect),
      horizontal(y + h * near, rect),
      horizontal(y + h * GOLDEN_RATIO, rect),
    ];
  }

  if (guide === 'diagonals') {
    return [
      { a: { x, y }, b: { x: x + w, y: y + h } },
      { a: { x: x + w, y }, b: { x, y: y + h } },
      { a: { x, y }, b: { x: x + w, y: y + h * GOLDEN_RATIO } },
      { a: { x: x + w, y }, b: { x, y: y + h * GOLDEN_RATIO } },
      { a: { x, y: y + h }, b: { x: x + w, y: y + h * (1 - GOLDEN_RATIO) } },
      { a: { x: x + w, y: y + h }, b: { x, y: y + h * (1 - GOLDEN_RATIO) } },
    ];
  }

  // guide === 'grid': 6 колонок × 4 ряда.
  const segments: GuideSegment[] = [];
  for (let column = 1; column <= 5; column += 1) {
    segments.push(vertical(x + (w * column) / 6, rect, column === 3));
  }
  for (let row = 1; row <= 3; row += 1) {
    segments.push(horizontal(y + (h * row) / 4, rect, row === 2));
  }
  return segments;
}

/**
 * Наибольший прямоугольник с пропорцией формата, центрированный в `area`
 * с отступом `inset` со всех сторон. 'free' и неизвестный формат → null.
 * Пропорция берётся из фактических размеров PNG в PHOTO_RATIOS.
 */
export function fitFrameRect(format: FrameFormat, area: Rect, inset = 0): Rect | null {
  if (format === 'free' || !isFrameFormat(format)) return null;
  if (!isValidRect(area)) return null;
  const ratio = findPhotoRatio(format);
  if (!ratio) return null;
  const safeInset = Number.isFinite(inset) ? Math.max(0, inset) : 0;
  const availableWidth = area.width - 2 * safeInset;
  const availableHeight = area.height - 2 * safeInset;
  if (!(availableWidth > 0) || !(availableHeight > 0)) return null;
  const aspect = ratio.width / ratio.height;
  let width: number;
  let height: number;
  if (availableWidth / availableHeight > aspect) {
    height = availableHeight;
    width = height * aspect;
  } else {
    width = availableWidth;
    height = width / aspect;
  }
  return {
    x: area.x + (area.width - width) / 2,
    y: area.y + (area.height - height) / 2,
    width,
    height,
  };
}

export interface SegmentMeasure {
  /** Длина отрезка в CSS px. */
  lengthPx: number;
  /** Длина в процентах высоты кадра. */
  lengthPctOfFrameHeight: number;
  /** Угол к вертикали, 0–90°: 0° — строго вертикально, 90° — строго горизонтально. */
  angleFromVerticalDeg: number;
  /** Отношение |dx| / |dy| (ширина к высоте); у горизонтали — Infinity, у вертикали — 0. */
  widthToHeight: number;
}

/**
 * Измеряет отрезок A→B относительно высоты кадра. Направление не важно:
 * берутся модули dx и dy, поэтому угол всегда 0–90°. Нулевая длина,
 * нечисловые координаты или неположительная высота кадра → null.
 */
export function measureSegment(a: Point, b: Point, frameHeight: number): SegmentMeasure | null {
  if (
    !a ||
    !b ||
    !Number.isFinite(a.x) ||
    !Number.isFinite(a.y) ||
    !Number.isFinite(b.x) ||
    !Number.isFinite(b.y) ||
    !Number.isFinite(frameHeight) ||
    !(frameHeight > 0)
  ) {
    return null;
  }
  const dx = Math.abs(b.x - a.x);
  const dy = Math.abs(b.y - a.y);
  const lengthPx = Math.hypot(dx, dy);
  if (!(lengthPx > 1e-9)) return null;
  const angleFromVerticalDeg = (Math.atan2(dx, dy) * 180) / Math.PI;
  const widthToHeight = dy > 1e-12 ? dx / dy : Number.POSITIVE_INFINITY;
  return {
    lengthPx,
    lengthPctOfFrameHeight: (lengthPx / frameHeight) * 100,
    angleFromVerticalDeg: Math.min(90, Math.max(0, angleFromVerticalDeg)),
    widthToHeight,
  };
}

function formatRatio(widthToHeight: number): string {
  if (!Number.isFinite(widthToHeight)) return '∞:1';
  return `${widthToHeight.toFixed(2).replace('.', ',')}:1`;
}

/**
 * Однострочная подпись визира для readout: угол к вертикали, длина в
 * процентах высоты свободной области и отношение ширины к высоте.
 * Пример: «18° к вертикали · 62% высоты · 0,33:1».
 */
export function formatSegmentMeasure(measure: SegmentMeasure): string {
  const angle = Math.round(measure.angleFromVerticalDeg);
  const percent = Math.round(measure.lengthPctOfFrameHeight);
  return `${angle}° к вертикали · ${percent}% высоты · ${formatRatio(measure.widthToHeight)}`;
}

export interface RgbColor {
  r: number;
  g: number;
  b: number;
}

export interface ColorSample extends RgbColor {
  /** Строка `#rrggbb` в нижнем регистре. */
  hex: string;
  /** Светлота sRGB по Rec. 709, 0–1 (та же формула grayLevel, что у анализа). */
  gray: number;
  /** Светлота в процентах, округлённая до целого. */
  lightnessPct: number;
  /** Однострочная подпись: «#9a958c · светлота 63%». */
  text: string;
}

/** Ограничивает канал sRGB диапазоном 0–255 и округляет до целого. */
export function normalizeRgb(r: number, g: number, b: number): RgbColor | null {
  if (!Number.isFinite(r) || !Number.isFinite(g) || !Number.isFinite(b)) return null;
  const channel = (value: number): number => Math.min(255, Math.max(0, Math.round(value)));
  return { r: channel(r), g: channel(g), b: channel(b) };
}

function hexByte(value: number): string {
  return Math.min(255, Math.max(0, Math.round(value))).toString(16).padStart(2, '0');
}

/**
 * Форматирует sRGB-пробу (каналы 0–255): HEX в нижнем регистре, светлоту
 * Rec. 709 через grayLevel (не среднее арифметическое каналов) и готовую
 * строку для readout. Некорректные каналы → null.
 */
export function formatColorSample(color: RgbColor | { r: number; g: number; b: number }): ColorSample | null {
  if (!color || typeof color !== 'object') return null;
  const normalized = normalizeRgb(color.r, color.g, color.b);
  if (!normalized) return null;
  const { r, g, b } = normalized;
  const gray = grayLevel(r / 255, g / 255, b / 255);
  const lightnessPct = Math.round(gray * 100);
  const hex = `#${hexByte(r)}${hexByte(g)}${hexByte(b)}`;
  return {
    r,
    g,
    b,
    hex,
    gray,
    lightnessPct,
    text: `${hex} · светлота ${lightnessPct}%`,
  };
}

function parseHexColor(hex: string): RgbColor {
  const value = Number.parseInt(hex.slice(1), 16);
  return { r: (value >> 16) & 0xff, g: (value >> 8) & 0xff, b: value & 0xff };
}

const BACKGROUND_STOPS: readonly { offset: number; rgb: RgbColor }[] = EXPORT_BACKGROUND.stops.map(
  (stop) => ({ offset: stop.offset, rgb: parseHexColor(stop.color) }),
);

/**
 * Цвет фона страницы в точке (x, y) — CSS-координаты в пределах сцены
 * width×height. Повторяет elliptical radial-gradient из `.app`:
 * `radial-gradient(112% 106% at centerXPercent centerYPercent, stop0 … stop3)`.
 * Каналы интерполируются линейно в sRGB (как CSS для непрозрачных цветов).
 * Некорректные размеры → исходный первый stop; точка вне эллипса → последний.
 */
export function sampleStageBackground(
  x: number,
  y: number,
  width: number,
  height: number,
  centerXPercent: number,
  centerYPercent: number,
): RgbColor {
  const first = BACKGROUND_STOPS[0].rgb;
  const last = BACKGROUND_STOPS[BACKGROUND_STOPS.length - 1].rgb;
  if (
    !Number.isFinite(x) ||
    !Number.isFinite(y) ||
    !Number.isFinite(width) ||
    !Number.isFinite(height) ||
    !(width > 0) ||
    !(height > 0) ||
    !Number.isFinite(centerXPercent) ||
    !Number.isFinite(centerYPercent)
  ) {
    return { ...first };
  }
  const cx = (width * centerXPercent) / 100;
  const cy = (height * centerYPercent) / 100;
  const rx = (width * EXPORT_BACKGROUND.radiusXPercent) / 100;
  const ry = (height * EXPORT_BACKGROUND.radiusYPercent) / 100;
  const nx = (x - cx) / rx;
  const ny = (y - cy) / ry;
  const distance = Math.sqrt(nx * nx + ny * ny);
  const t = Math.min(1, Math.max(0, distance));
  if (t <= BACKGROUND_STOPS[0].offset) return { ...first };
  for (let index = 1; index < BACKGROUND_STOPS.length; index += 1) {
    const right = BACKGROUND_STOPS[index];
    const left = BACKGROUND_STOPS[index - 1];
    if (t <= right.offset) {
      const local = (t - left.offset) / (right.offset - left.offset);
      return {
        r: Math.round(left.rgb.r + (right.rgb.r - left.rgb.r) * local),
        g: Math.round(left.rgb.g + (right.rgb.g - left.rgb.g) * local),
        b: Math.round(left.rgb.b + (right.rgb.b - left.rgb.b) * local),
      };
    }
  }
  return { ...last };
}

/**
 * Свободная область сцены — те же числа, что использует computeFrame:
 * rect = { x: 0, y: safeTop, width: width − reserveRight,
 * height: height − reserveBottom − safeTop }. reserveTop зажимается так же,
 * как в framing.ts. Оверлей позиционируется ровно по этому прямоугольнику.
 */
export function freeStageRect(width: number, height: number, reserveTop = 0): Rect {
  const w = Math.max(1, Number.isFinite(width) ? width : 1);
  const h = Math.max(1, Number.isFinite(height) ? height : 1);
  const layout = layoutInfo(w, h);
  const safeTop = Number.isFinite(reserveTop)
    ? Math.min(Math.max(reserveTop, 0), Math.max(0, h - layout.reserveBottom - 1))
    : 0;
  return {
    x: 0,
    y: safeTop,
    width: Math.max(1, w - layout.reserveRight),
    height: Math.max(1, h - layout.reserveBottom - safeTop),
  };
}

/** Совпадают ли размеры/позиция двух прямоугольников (для перерисовки оверлея). */
export function rectsEqual(a: Rect | null, b: Rect | null): boolean {
  if (!a || !b) return a === b;
  return a.x === b.x && a.y === b.y && a.width === b.width && a.height === b.height;
}
