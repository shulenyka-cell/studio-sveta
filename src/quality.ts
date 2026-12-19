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
