/**
 * Кадрирование фиксированной перспективной камеры.
 *
 * Кадр зависит только от размеров окна и масштаба (zoom). Он не зависит от
 * положения лампы и от того, открыта ли панель: место под панель резервируется
 * всегда, поэтому при её открытии голова не сдвигается и не перекрывается.
 *
 * Запас по ширине (полуширина 6.15 условных единиц при высоте головы 8)
 * выбран так, чтобы даже при крайних поворотах и наклонах в пределах
 * этапа 1 силуэт головы с шеей оставался в свободной области.
 */

import { LIMITS, clamp } from './state';

export const FRAME = {
  /** Вертикальный угол обзора, градусы. */
  fovDeg: 28,
  /** Полуширина и полувысота свободной области в условных единицах модели (высота головы = 8). */
  halfWidth: 6.15,
  halfHeight: 4.85,
  /** Небольшой запас, чтобы силуэт не упирался в край свободной области. */
  padding: 0.93,
  /** Боковая панель: ширина, отступ от края и воздух между панелью и свободной областью. */
  sideMinWidth: 900,
  sidePanelWidth: 332,
  sideInset: 14,
  sideGap: 22,
  /** Нижняя панель: высота, отступ от края и воздух над панелью. */
  bottomInset: 12,
  bottomHeight: 292,
  bottomGap: 24,
  bottomNarrowHeight: 376,
  narrowMaxWidth: 639,
  /**
   * Телефон: портрет до 480 px шириной; альбом — короткий экран (высота до
   * 500 px), достаточно широкий для телефона (соотношение сторон ≥ 1.6), но
   * не шире 960 px — 1180×430 и 1920×500 остаются настольными окнами.
   */
  phoneMaxWidth: 480,
  phoneShortHeight: 500,
  phoneLandscapeMaxWidth: 960,
  phoneLandscapeMinAspect: 1.6,
  /** Предел высоты нижней панели телефона и ширина боковой колонки телефона. */
  bottomPhoneHeight: 340,
  /**
   * Какую долю высоты (за вычетом нижнего отступа и зазора) занимает нижняя
   * панель телефона. 0.45 не проходит проверку короткого экрана 320×568 при
   * reserveTop = 120: низ силуэта оказывается в 13.7 px над панелью (< 16).
   * При 0.38 зазор 16.6 px, а высота над панелью остаётся ≥ 40%.
   */
  phoneShortPanelShare: 0.38,
  sidePhonePanelWidth: 300,
  /** Доля свободной области, на которую можно сдвинуть кадр при максимальном приближении. */
  panRange: 0.5,
} as const;

/**
 * Самая низкая опора моделей линейки в системе pivot (Давид, −4.39). Нижняя
 * граница силуэта в кадре: height/2 − (SILHOUETTE_BOTTOM − cameraY) × pxPerUnit.
 * По ней main.ts ограничивает высоту панели «Сцена», а тесты — зазор кадра.
 */
export const SILHOUETTE_BOTTOM = -4.39;

export type LayoutMode = 'side' | 'bottom';

export interface LayoutInfo {
  mode: LayoutMode;
  narrow: boolean;
  /** Телефонный уровень: включаются компактные правила интерфейса. */
  phone: boolean;
  /** Сколько CSS-пикселей справа занято будущей панелью вместе с отступами. */
  reserveRight: number;
  /** Сколько CSS-пикселей снизу занято будущей панелью вместе с отступами. */
  reserveBottom: number;
}

/** Панель справа на широком альбомном экране или телефоне в альбоме, иначе снизу. */
export function layoutInfo(width: number, height: number): LayoutInfo {
  // Телефон в альбомной ориентации: короткий экран с соотношением сторон
  // заметно шире 4:3. Предел по ширине не даёт захватить 1180×430 и 1920×500,
  // минимальное соотношение сторон — окна 640×480 и 700×500 (остаются снизу).
  const phoneLandscape =
    height <= FRAME.phoneShortHeight &&
    width > height &&
    width <= FRAME.phoneLandscapeMaxWidth &&
    width >= height * FRAME.phoneLandscapeMinAspect;
  if (phoneLandscape) {
    return {
      mode: 'side',
      narrow: false,
      phone: true,
      reserveRight: FRAME.sidePhonePanelWidth + FRAME.sideInset + FRAME.sideGap,
      reserveBottom: 0,
    };
  }
  // Телефон в портрете: компактная нижняя раскладка. narrow остаётся true —
  // на нём держатся правила сеток, карточек и подсказок для узких окон.
  if (width <= FRAME.phoneMaxWidth && width < height) {
    const free = Math.max(0, height - FRAME.bottomInset - FRAME.bottomGap);
    const panelHeight = Math.min(
      FRAME.bottomPhoneHeight,
      Math.floor(free * FRAME.phoneShortPanelShare),
    );
    return {
      mode: 'bottom',
      narrow: true,
      phone: true,
      reserveRight: 0,
      reserveBottom: panelHeight + FRAME.bottomInset + FRAME.bottomGap,
    };
  }
  if (width >= FRAME.sideMinWidth && width > height) {
    return {
      mode: 'side',
      narrow: false,
      phone: false,
      reserveRight: FRAME.sidePanelWidth + FRAME.sideInset + FRAME.sideGap,
      reserveBottom: 0,
    };
  }
  const narrow = width <= FRAME.narrowMaxWidth;
  const panelHeight = narrow ? FRAME.bottomNarrowHeight : FRAME.bottomHeight;
  return {
    mode: 'bottom',
    narrow,
    phone: false,
    reserveRight: 0,
    reserveBottom: panelHeight + FRAME.bottomInset + FRAME.bottomGap,
  };
}

export interface CameraFrame {
  layout: LayoutInfo;
  width: number;
  height: number;
  /** Экранная точка (CSS-пиксели), в которой находится центр головы. */
  centerX: number;
  centerY: number;
  /** Масштаб при zoom = 1: CSS-пикселей на условную единицу модели на плоскости центра головы. */
  baseScale: number;
  /** Итоговый масштаб с учётом zoom (на плоскости центра головы). */
  pxPerUnit: number;
  fovDeg: number;
  /** Положение камеры в мире: она смотрит строго вдоль −Z. */
  cameraX: number;
  cameraY: number;
  cameraZ: number;
  /** Расстояние от камеры до плоскости центра головы. */
  distance: number;
  /** Действительный (ограниченный) сдвиг кадра в мировых единицах. */
  panX: number;
  panY: number;
}

export interface ViewPan {
  x: number;
  y: number;
}

/** Базовые метрики свободной области без учёта сдвига кадра. */
function freeViewMetrics(width: number, height: number, reserveTop = 0) {
  const w = Math.max(1, width);
  const h = Math.max(1, height);
  const layout = layoutInfo(w, h);
  const safeTop = Number.isFinite(reserveTop)
    ? clamp(reserveTop, 0, Math.max(0, h - layout.reserveBottom - 1))
    : 0;
  const usableWidth = Math.max(1, w - layout.reserveRight);
  const usableHeight = Math.max(1, h - layout.reserveBottom - safeTop);
  const baseScale =
    Math.min(usableWidth / (2 * FRAME.halfWidth), usableHeight / (2 * FRAME.halfHeight)) * FRAME.padding;
  const centerX = usableWidth / 2;
  const centerY = safeTop + Math.max(usableHeight / 2, 0.5);
  return { w, h, layout, safeTop, usableWidth, usableHeight, baseScale, centerX, centerY };
}

/**
 * Допустимый сдвиг увеличенного кадра. При zoom ≤ 1 кадр всегда центрирован;
 * при приближении можно отвести взгляд в сторону тем сильнее, чем крупнее
 * изображение. Возвращает мировые единицы (не пиксели), чтобы сдвиг пережил
 * поворот экрана и изменение раскладки.
 */
export function clampViewPan(
  width: number,
  height: number,
  zoom: number,
  panX: number,
  panY: number,
  reserveTop = 0,
): ViewPan {
  const m = freeViewMetrics(width, height, reserveTop);
  const z = Number.isFinite(zoom) ? clamp(zoom, LIMITS.zoomMin, LIMITS.zoomMax) : 1;
  if (z <= 1) return { x: 0, y: 0 };
  const pxPerUnit = m.baseScale * z;
  if (!(pxPerUnit > 0)) return { x: 0, y: 0 };
  const maxPxX = (z - 1) * (m.usableWidth / 2) * FRAME.panRange;
  const maxPxY = (z - 1) * (m.usableHeight / 2) * FRAME.panRange;
  const rawX = Number.isFinite(panX) ? panX : 0;
  const rawY = Number.isFinite(panY) ? panY : 0;
  const maxX = Math.min(LIMITS.panMax, maxPxX / pxPerUnit);
  const maxY = Math.min(LIMITS.panMax, maxPxY / pxPerUnit);
  return { x: clamp(rawX, -maxX, maxX), y: clamp(rawY, -maxY, maxY) };
}

/** Сдвигает кадр за пальцем/мышью на dx,dy CSS-пикселей и ограничивает его. */
export function panViewByPixels(
  width: number,
  height: number,
  zoom: number,
  panX: number,
  panY: number,
  dxPx: number,
  dyPx: number,
  reserveTop = 0,
): ViewPan {
  const m = freeViewMetrics(width, height, reserveTop);
  const z = Number.isFinite(zoom) ? clamp(zoom, LIMITS.zoomMin, LIMITS.zoomMax) : 1;
  if (z <= 1) return { x: 0, y: 0 };
  const pxPerUnit = m.baseScale * z;
  if (!(pxPerUnit > 0)) return { x: 0, y: 0 };
  const current = clampViewPan(width, height, z, panX, panY, reserveTop);
  const safeDx = Number.isFinite(dxPx) ? dxPx : 0;
  const safeDy = Number.isFinite(dyPx) ? dyPx : 0;
  return clampViewPan(
    width,
    height,
    z,
    current.x + safeDx / pxPerUnit,
    current.y + safeDy / pxPerUnit,
    reserveTop,
  );
}

export interface PinchViewInput {
  width: number;
  height: number;
  zoom: number;
  panX: number;
  panY: number;
  factor: number;
  /** Точка между пальцами до события (CSS-пиксели холста). */
  fromX: number;
  fromY: number;
  /** Точка между пальцами после события (CSS-пиксели холста). */
  toX: number;
  toY: number;
  reserveTop?: number;
}

/**
 * Двухпальцевый жест: точка между пальцами остаётся под пальцами, а расстояние
 * между ними задаёт новый масштаб. Если пальцы только сдвинулись вместе
 * (factor = 1), это чистое перемещение увеличенного кадра. Результат всегда
 * ограничен допустимыми границами; при zoom ≤ 1 сдвиг равен нулю.
 */
export function transformPinchView(input: PinchViewInput): { zoom: number; panX: number; panY: number } {
  const m = freeViewMetrics(input.width, input.height, input.reserveTop ?? 0);
  const z0 = Number.isFinite(input.zoom) ? clamp(input.zoom, LIMITS.zoomMin, LIMITS.zoomMax) : 1;
  const factor = Number.isFinite(input.factor) && input.factor > 0 ? input.factor : 1;
  const z1 = clamp(z0 * factor, LIMITS.zoomMin, LIMITS.zoomMax);
  const current = clampViewPan(input.width, input.height, z0, input.panX, input.panY, input.reserveTop ?? 0);
  if (z1 <= 1) return { zoom: z1, panX: 0, panY: 0 };

  const px0 = m.baseScale * z0;
  const px1 = m.baseScale * z1;
  if (!(px0 > 0) || !(px1 > 0)) return { zoom: z1, panX: current.x, panY: current.y };

  const fromX = Number.isFinite(input.fromX) ? input.fromX : m.centerX;
  const fromY = Number.isFinite(input.fromY) ? input.fromY : m.centerY;
  const toX = Number.isFinite(input.toX) ? input.toX : fromX;
  const toY = Number.isFinite(input.toY) ? input.toY : fromY;

  // Мировая точка под серединой пальцев до жеста.
  const worldX = (fromX - m.centerX) / px0 - current.x;
  const worldY = (fromY - m.centerY) / px0 - current.y;
  // После жеста та же точка должна оказаться под новой серединой пальцев.
  const next = clampViewPan(
    input.width,
    input.height,
    z1,
    (toX - m.centerX) / px1 - worldX,
    (toY - m.centerY) / px1 - worldY,
    input.reserveTop ?? 0,
  );
  return { zoom: z1, panX: next.x, panY: next.y };
}

/**
 * Кадр камеры. reserveTop — необязательный дополнительный отступ сверху: он
 * нужен только в тесных раскладках с очень крупным текстом, когда верхние
 * кнопки переносятся на вторую строку и иначе зашли бы на голову. По умолчанию
 * его нет (0), поэтому обычные размеры этапа 1 считаются как прежде. От
 * открытой панели reserveTop не зависит: панель лишь резервирует место.
 */
export function computeFrame(
  width: number,
  height: number,
  zoom: number,
  reserveTop = 0,
  panX = 0,
  panY = 0,
): CameraFrame {
  const m = freeViewMetrics(width, height, reserveTop);
  const { w, h, layout, baseScale, centerX, centerY } = m;
  const z = Number.isFinite(zoom) ? clamp(zoom, LIMITS.zoomMin, LIMITS.zoomMax) : 1;
  const pxPerUnit = baseScale * z;
  const tanHalfFov = Math.tan((FRAME.fovDeg * Math.PI) / 360);
  const baseDistance = h / baseScale / (2 * tanHalfFov);
  const distance = baseDistance / z;
  const pan = clampViewPan(w, h, z, panX, panY, reserveTop);
  // Камера сдвинута относительно центра головы так, чтобы центр проецировался
  // в нужную точку свободной области. pan — дополнительный сдвиг кадра:
  // +X двигает изображение вправо, +Y — вниз.
  const cameraX = (w / 2 - centerX) / pxPerUnit - pan.x;
  const cameraY = (centerY - h / 2) / pxPerUnit + pan.y;

  return {
    layout,
    width: w,
    height: h,
    centerX,
    centerY,
    baseScale,
    pxPerUnit,
    fovDeg: FRAME.fovDeg,
    cameraX,
    cameraY,
    cameraZ: distance,
    distance,
    panX: pan.x,
    panY: pan.y,
  };
}

/**
 * Рамка фотографии для кнопки «В Фото»: снимок не зависит от раскладки окна и
 * открытой панели, а пересобирается под выбранные пропорции. Габариты с запасом
 * покрывают весь бюст при любом допустимом повороте и наклоне: проверено
 * перебором углов (yaw 0…359°, pitch −24°…+24°) — крайние точки силуэта
 * занимают не больше 97,3% высоты и 90,4% ширины кадра.
 */
export const PHOTO_FRAME = {
  fovDeg: 28,
  halfWidth: 4.5,
  halfHeight: 4.9,
  padding: 0.93,
} as const;

export interface PhotoFrame {
  fovDeg: number;
  /** Расстояние от камеры до плоскости центра бюста (мировые единицы). */
  distance: number;
}

/**
 * Кадр фотографии заданного размера (в пикселях PNG) при текущем масштабе
 * zoom. Камера смотрит строго на центр (0, 0, 0), поэтому бюст оказывается
 * по центру выбранного формата. Чем больше zoom, тем ближе камера — ровно как
 * на экране; при zoom = 1 весь бюст целиком помещается в кадр с полями.
 */
export function computePhotoFrame(width: number, height: number, zoom: number): PhotoFrame {
  const w = Math.max(1, width);
  const h = Math.max(1, height);
  const z = Number.isFinite(zoom) ? clamp(zoom, LIMITS.zoomMin, LIMITS.zoomMax) : 1;
  const baseScale =
    Math.min(w / (2 * PHOTO_FRAME.halfWidth), h / (2 * PHOTO_FRAME.halfHeight)) * PHOTO_FRAME.padding;
  const tanHalfFov = Math.tan((PHOTO_FRAME.fovDeg * Math.PI) / 360);
  const distance = h / baseScale / (2 * tanHalfFov) / z;
  return { fovDeg: PHOTO_FRAME.fovDeg, distance };
}
