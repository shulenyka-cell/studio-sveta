/**
 * Профиль качества рендера для сенсорного iPad и обычного компьютера.
 *
 * На iPad Safari держит canvas, MSAA-буфер и карты теней в общей памяти
 * устройства. Две карты 2048² вместе с Retina-буфером 2× и сглаживанием
 * могут привести к остановке WebGL. Поэтому для основного сенсорного
 * указателя (iPad) включается облегчённый профиль: плотность 1.5 вместо 2,
 * canvas без MSAA и карты теней 1024² вместо 2048². Внешний вид, пропорции,
 * свет, камера и экспорт PNG при этом не меняются — только внутреннее
 * разрешение экранного холста и размер карт теней.
 */

export interface SceneQuality {
  /** Максимальная плотность пикселей экранного холста. */
  readonly pixelRatioCap: number;
  /** Сглаживание краёв средствами WebGL (MSAA). */
  readonly antialias: boolean;
  /** Ширина и высота квадратной карты теней каждой включённой лампы. */
  readonly shadowMapSize: number;
}

/** Настольный браузер: максимальная чёткость. */
export const DESKTOP_QUALITY: SceneQuality = Object.freeze({
  pixelRatioCap: 2,
  antialias: true,
  shadowMapSize: 2048,
});

/** iPad и другие устройства с основным сенсорным указателем: меньше нагрузка на GPU. */
export const TOUCH_QUALITY: SceneQuality = Object.freeze({
  pixelRatioCap: 1.5,
  antialias: false,
  shadowMapSize: 1024,
});

export function qualityFor(touchFirst: boolean): SceneQuality {
  return touchFirst ? TOUCH_QUALITY : DESKTOP_QUALITY;
}

/**
 * Основной указатель сенсорный? На iPad Safari `(pointer: coarse)` истинно;
 * на компьютере с мышью ложно. Ошибки или отсутствие matchMedia не должны
 * ломать запуск — тогда остаётся настольный профиль.
 */
export function prefersTouchQuality(
  matcher: (query: string) => boolean = (query) =>
    typeof window !== 'undefined' && typeof window.matchMedia === 'function'
      ? window.matchMedia(query).matches
      : false,
): boolean {
  try {
    return matcher('(pointer: coarse)') === true;
  } catch {
    return false;
  }
}

/**
 * Пиксельный бюджет мишеней «Анализа» (D-08): 3840×2160 ≈ 8,3 млн пикселей.
 * Half-float RGBA-мишень такого размера занимает ≈ 66 МБ; на экранах с
 * большим drawing buffer (4K при DPR 2) сцена «Анализа» рендерится в
 * уменьшенную мишень и растягивается финальным проходом на весь холст.
 */
export const ANALYSIS_TARGET_MAX_PIXELS = 3840 * 2160;

/** Выбранный формат мишеней «Анализа»: half-float + MSAA или 8-битный fallback. */
export interface AnalysisTargetProfile {
  /** Можно ли рендерить в half-float RGBA (иначе UnsignedByteType). */
  readonly halfFloat: boolean;
  /** Число выборок MSAA сцены анализа (0 — без сглаживания). */
  readonly samples: number;
}

/**
 * D-08: без расширения color-buffer half-float (или float) мишень
 * HalfFloatType даёт чёрный кадр «Анализа». Поэтому half-float включается
 * только при подтверждённой поддержке, а MSAA — только если драйвер
 * сообщает MAX_SAMPLES ≥ 4. В fallback — 8-битные мишени без MSAA.
 */
export function resolveAnalysisTargetProfile(
  halfFloatSupported: boolean,
  maxSamples: number,
  quality: SceneQuality,
): AnalysisTargetProfile {
  const samples = Number.isFinite(maxSamples) ? Math.max(0, Math.floor(maxSamples)) : 0;
  if (!halfFloatSupported) return { halfFloat: false, samples: 0 };
  return { halfFloat: true, samples: quality.antialias && samples >= 4 ? 4 : 0 };
}

/**
 * Вписывает размер мишени анализа в пиксельный бюджет с сохранением
 * пропорций. Возвращает целые ширину и высоту ≥ 1; если площадь уже в
 * бюджете — исходные значения без изменений.
 */
export function fitAnalysisTargetSize(
  width: number,
  height: number,
  maxPixels: number = ANALYSIS_TARGET_MAX_PIXELS,
): { width: number; height: number } {
  const w = Math.max(1, Math.round(Number.isFinite(width) ? width : 1));
  const h = Math.max(1, Math.round(Number.isFinite(height) ? height : 1));
  const budget = Number.isFinite(maxPixels) && maxPixels > 0 ? Math.floor(maxPixels) : 1;
  if (w * h <= budget) return { width: w, height: h };
  const scale = Math.sqrt(budget / (w * h));
  return {
    width: Math.max(1, Math.min(w, Math.floor(w * scale))),
    height: Math.max(1, Math.min(h, Math.floor(h * scale))),
  };
}
