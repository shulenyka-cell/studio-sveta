/**
 * Чистая математика сценического окружения «Студии света» (этап 7): мировые
 * константы, посадка модели при наклоне, профиль постамента, отражённый свет
 * от фона/поверхности и проверка покрытия кадра. Никакого WebGL и DOM — всё
 * считается в Node и покрыто юнит-тестами (tests/environmentMath.test.ts).
 *
 * Мировые координаты: X — вправо от зрителя, Y — вверх, Z — на зрителя.
 * Камера смотрит строго вдоль −Z из (cameraX, cameraY, cameraZ) и может
 * оказаться ниже столешницы (нижняя панель в узком портретном окне поднимает
 * центр кадра над центром окна). Поэтому у плоскости-столешницы, кроме
 * верхней грани, есть передний фартук: сверху он скрыт верхней гранью, а при
 * взгляде снизу становится видимым фронтом плинта (см. planeSurfaceCoverage).
 */

import { computeFrame, computePhotoFrame, clampViewPan } from './framing';

/**
 * Мировые размеры сцены. Стена циклорамы стоит за моделями (z = −9), пол
 * циклорамы — на FLOOR_Y: ниже самой низкой опоры моделей (Давид, −4.39),
 * чтобы постаменты получились полноценными (2.4–4.0 условной единицы высоты),
 * а не тонкой подставкой.
 */
export const ENV_WORLD = {
  /** Уровень пола циклорамы (и основание постамента). */
  floorY: -6.8,
  /** Задняя стена циклорамы. */
  wallZ: -9,
  /**
   * Верх стены: заведомо выше кадра при любом допустимом zoom/pan. После
   * введения свободного кадрирования при zoom 0.55 и panY = +4 верхний луч
   * на стене доходит до y ≈ 26 (телефон 390×844 с reserveTop 140), поэтому
   * 24 недостаточно; 28 даёт запас и проверяется свипом environmentMath.test.
   */
  wallTop: 28,
  /** Нижний край юбки стены: при взгляде снизу она заменяет пол и закрывает кадр. */
  wallSkirtBottom: -80,
  /** Радиус плавного перехода стены в пол. */
  curveRadius: 2.2,
  /** Полуширина фона и поверхностей. */
  halfWidth: 40,
  /** Дальний край пола, столешницы и юбки: заведомо дальше камеры при zoom 0.55. */
  farZ: 300,
  /** Нижний край переднего фартука столешницы. */
  apronBottom: -80,
  /** Минимальное расстояние от оси модели до переднего фартука. */
  apronMinZ: 2.6,
  /** Запас фартука за габарит модели по горизонтали. */
  apronGap: 0.2,
  /** Ширины трёх ступеней постамента (условные единицы). */
  pedestal: {
    baseWidth: 5.2,
    shaftWidth: 4.5,
    capWidth: 4.9,
  },
} as const;

/** Осевой габарит в системе координат pivot (restBounds). */
export interface Bounds3 {
  minX: number;
  minY: number;
  minZ: number;
  maxX: number;
  maxY: number;
  maxZ: number;
}

/**
 * Насколько поднять pivot (по Y), чтобы при наклоне pitch модель не вошла в
 * столешницу/постамент. Модель вращается вокруг pivot с порядком YXZ: сначала
 * наклон вокруг X, затем поворот вокруг Y. Поворот вокруг Y не меняет Y точек,
 * поэтому достаточно восьми углов габарита после наклона:
 *   y' = y·cos(p) − z·sin(p).
 * Нижняя точка повёрнутого габарита должна остаться на уровне seatY = restBounds.minY
 * (на плоскости сидит именно он); при pitch = 0 подъём равен нулю.
 */
export function supportLift(bounds: Bounds3, pitchRad: number): number {
  if (!Number.isFinite(pitchRad) || pitchRad === 0) return 0;
  const c = Math.cos(pitchRad);
  const s = Math.sin(pitchRad);
  // Минимум y·c − z·s по прямоугольнику y∈[minY,maxY], z∈[minZ,maxZ].
  const yAt = bounds.minY;
  const zAt = s >= 0 ? bounds.maxZ : bounds.minZ;
  const lowestRotated = yAt * c - zAt * s;
  return Math.max(0, bounds.minY - lowestRotated);
}

/** Радиус горизонтальной проекции габарита вокруг оси pivot (для фартука и проверок). */
export function horizontalRadius(bounds: Bounds3): number {
  const xs = [bounds.minX, bounds.maxX];
  const zs = [bounds.minZ, bounds.maxZ];
  let radius = 0;
  for (const x of xs) for (const z of zs) radius = Math.max(radius, Math.hypot(x, z));
  return radius;
}

/**
 * Куда ставится передний фартук столешницы: заведомо впереди любой точки
 * модели при любом её повороте вокруг вертикали (радиус горизонтальной
 * проекции + зазор), но не ближе apronMinZ.
 */
export function surfaceApronZ(bounds: Bounds3): number {
  return Math.max(ENV_WORLD.apronMinZ, horizontalRadius(bounds) + ENV_WORLD.apronGap);
}

export type PedestalPartName = 'base' | 'shaft' | 'cap';

export interface PedestalBlock {
  name: PedestalPartName;
  /** Ширина и глубина квадратного бруса. */
  width: number;
  /** Высота бруса (по Y). */
  height: number;
  /** Мировой Y нижней грани. */
  bottom: number;
  /** Мировой Y верхней грани. */
  top: number;
}

/**
 * Профиль устойчивого постамента: широкая база на полу, более узкая шейка и
 * карниз под моделью. Общая высота ровно seatY − floorY; верх карниза
 * совпадает с seatY (модель садится без зазора и провала). Если модель стоит
 * низко (высота меньше минимальной), профиль вырождается в один брус — верх
 * всё равно точно на seatY.
 */
export function pedestalBlocks(seatY: number, floorY: number = ENV_WORLD.floorY): PedestalBlock[] {
  const height = seatY - floorY;
  if (!(height > 0) || !Number.isFinite(height)) return [];
  const { baseWidth, shaftWidth, capWidth } = ENV_WORLD.pedestal;
  const minBase = Math.min(0.12, height * 0.2);
  let baseH = Math.min(0.6, Math.max(minBase, height * 0.16));
  let capH = Math.min(0.42, Math.max(Math.min(0.08, height * 0.14), height * 0.11));
  if (baseH + capH > height * 0.7) {
    const k = (height * 0.7) / (baseH + capH);
    baseH *= k;
    capH *= k;
  }
  const shaftH = height - baseH - capH;
  const blocks: PedestalBlock[] = [
    { name: 'base', width: baseWidth, height: baseH, bottom: floorY, top: floorY + baseH },
  ];
  if (shaftH > 1e-6) {
    blocks.push({
      name: 'shaft',
      width: shaftWidth,
      height: shaftH,
      bottom: floorY + baseH,
      top: floorY + baseH + shaftH,
    });
  }
  blocks.push({
    name: 'cap',
    width: shaftH > 1e-6 ? capWidth : baseWidth,
    height: capH,
    bottom: seatY - capH,
    top: seatY,
  });
  return blocks;
}

/* ------------------------------------------------------------------ */
/* Линейное пространство и отражённый свет                              */
/* ------------------------------------------------------------------ */

/** sRGB-канал (0…1) → линейный. */
export function srgbToLinear(value: number): number {
  if (!(value > 0)) return 0;
  return value <= 0.04045 ? value / 12.92 : Math.pow((value + 0.055) / 1.055, 2.4);
}

/** Линейный канал (0…1) → sRGB (для тестов и отладочных подписей). */
export function linearToSrgb(value: number): number {
  if (!(value > 0)) return 0;
  return value <= 0.0031308 ? value * 12.92 : 1.055 * Math.pow(value, 1 / 2.4) - 0.055;
}

/** Цвет `#rrggbb` → линейные RGB-компоненты [r, g, b] в диапазоне 0…1. */
export function hexToLinearRgb(hex: string): [number, number, number] {
  const match = /^#([0-9a-fA-F]{6})$/.exec(hex);
  if (!match) return [0, 0, 0];
  const n = parseInt(match[1] as string, 16);
  return [
    srgbToLinear(((n >> 16) & 255) / 255),
    srgbToLinear(((n >> 8) & 255) / 255),
    srgbToLinear((n & 255) / 255),
  ];
}

/** Яркость линейного цвета по Rec. 709 (0…1). */
export function linearLuminance(rgb: readonly [number, number, number]): number {
  return 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2];
}

/** Вклад одной лампы для расчёта отражённого света. */
export interface BounceLamp {
  enabled: boolean;
  /** Яркость в процентах (10…200). */
  intensity: number;
  /** Цвет лампы `#rrggbb`. */
  color: string;
}

/**
 * Параметры отражённого света от окружения. Это отдельные мягкие источники
 * (PointLight без теней), не заменяющие и не меняющие прежние BounceFill и
 * AmbientFill: при backdrop = null и surface = null они выключены целиком.
 */
export const ENV_BOUNCE = {
  /** Освещённость у головы от белой поверхности при лампах 100% (условные единицы). */
  surfaceGain: 0.58,
  /** То же для белого фона. */
  backdropGain: 0.44,
  /**
   * Степень сжатия альбедо: тёмный бархат отражает слабее светлого гипса, но
   * не в 20 раз (иначе цветной рефлекс от тёмных тканей был бы неразличим).
   * Цвет при этом берётся из линейного альбедо без искажений.
   */
  albedoExponent: 0.6,
  /** Где стоит источник отражения от поверхности относительно seatY/оси модели. */
  surfaceLift: 1.6,
  surfaceForward: 6.4,
  /** Где стоит источник отражения от фона (спереди-справа-сверху, мягкое заполнение). */
  backdropX: 5.2,
  backdropY: 4.8,
  backdropZ: 5.6,
} as const;

/** Один канал отражённого света: цвет-хроматика (линейный, max = 1) и освещённость. */
export interface BounceChannel {
  r: number;
  g: number;
  b: number;
  /** Освещённость, которую источник должен дать в центре модели (0…~1). */
  intensity: number;
}

export interface EnvBounce {
  surface: BounceChannel | null;
  backdrop: BounceChannel | null;
}

function bounceChannel(
  albedoHex: string,
  weighted: readonly [number, number, number],
  lampLum: number,
  gain: number,
): BounceChannel | null {
  if (!(lampLum > 0)) return null;
  const albedo = hexToLinearRgb(albedoHex);
  const radiance: [number, number, number] = [
    albedo[0] * weighted[0],
    albedo[1] * weighted[1],
    albedo[2] * weighted[2],
  ];
  const peak = Math.max(radiance[0], radiance[1], radiance[2]);
  if (!(peak > 0)) return null;
  const albedoLum = linearLuminance(albedo);
  const intensity = gain * Math.pow(Math.max(0, albedoLum), ENV_BOUNCE.albedoExponent) * lampLum;
  if (!(intensity > 0) || !Number.isFinite(intensity)) return null;
  return { r: radiance[0] / peak, g: radiance[1] / peak, b: radiance[2] / peak, intensity };
}

/**
 * Отражённый свет от выбранных фона и поверхности.
 *
 * 1. Суммарный свет ламп в линейном пространстве: W = Σ (яркость/100)·цвет_i
 *    по включённым лампам (выключенные и нулевые не входят). Поэтому при
 *    выключенных лампах или без окружения каналы равны null (свет 0).
 * 2. Цвет канала — нормированное произведение альбедо (цвет поверхности или
 *    фона, sRGB → линейный) на W: красный бархат даёт красный рефлекс, зелёный
 *    стол — зеленоватый, тёплый ключ — тёплый оттенок, холодная вторая лампа
 *    подмешивает холод.
 * 3. Освещённость в центре модели = gain · (яркость альбедо)^0.6 · яркость(W):
 *    линейна по яркости/числу включённых ламп, монотонна по альбедо и не
 *    зависит от хроматики W (она уходит в цвет).
 *
 * Возвращает каналы для поверхности и фона; канал равен null, если
 * соответствующее окружение не выбрано или света нет.
 */
export function computeEnvBounce(
  lamps: readonly BounceLamp[],
  backdropColor: string | null,
  surfaceColor: string | null,
): EnvBounce {
  let wr = 0;
  let wg = 0;
  let wb = 0;
  for (const lamp of lamps) {
    if (!lamp || !lamp.enabled) continue;
    const intensity = Number.isFinite(lamp.intensity) ? Math.max(0, lamp.intensity) / 100 : 0;
    if (!(intensity > 0)) continue;
    const rgb = hexToLinearRgb(lamp.color);
    wr += rgb[0] * intensity;
    wg += rgb[1] * intensity;
    wb += rgb[2] * intensity;
  }
  const weighted: [number, number, number] = [wr, wg, wb];
  const lampLum = linearLuminance(weighted);
  return {
    surface:
      surfaceColor === null
        ? null
        : bounceChannel(surfaceColor, weighted, lampLum, ENV_BOUNCE.surfaceGain),
    backdrop:
      backdropColor === null
        ? null
        : bounceChannel(backdropColor, weighted, lampLum, ENV_BOUNCE.backdropGain),
  };
}

/**
 * Во сколько раз нужно умножить освещённость канала, чтобы PointLight с
 * затуханием decay = 2 (интенсивность в канделах) дал её в центре модели:
 * E = I / d², значит I = E · d². Расстояние берётся до центра головы (0, 0, 0).
 */
export function bounceLightIntensity(illuminance: number, x: number, y: number, z: number): number {
  if (!(illuminance > 0)) return 0;
  return illuminance * (x * x + y * y + z * z);
}

/* ------------------------------------------------------------------ */
/* Покрытие кадра: проверка геометрии без WebGL                         */
/* ------------------------------------------------------------------ */

export interface CoverageCamera {
  x: number;
  y: number;
  z: number;
  fovDeg: number;
  /** width / height. */
  aspect: number;
  /**
   * Подкадр внутри полного кадра (например, кроп снимка «В Фото»): сдвиг его
   * центра в NDC полного кадра (−1…1). Нет — центр совпадает с оптической осью.
   */
  offsetX?: number;
  offsetY?: number;
  /** Полуразмеры подкадра в долях полного кадра (1 — весь кадр). */
  halfWidth?: number;
  halfHeight?: number;
}

export interface CoverageRay {
  origin: [number, number, number];
  direction: [number, number, number];
  /** Вертикальная координата луча в NDC (−1 — низ кадра, +1 — верх). */
  ndcY: number;
}

/** Сетка лучей через весь кадр (включая самый край): NDC от −1 до 1. */
export function coverageRays(camera: CoverageCamera, grid = 9): CoverageRay[] {
  const g = Math.max(2, Math.floor(grid));
  const tan = Math.tan((camera.fovDeg * Math.PI) / 360);
  // Подкадр (кроп) адресуется в NDC полного кадра: центр offset + локальный
  // NDC × полуразмер. Без этих полей offset = 0, полуразмеры = 1 — прежние
  // лучи всего кадра от −1 до 1.
  const offsetX = camera.offsetX ?? 0;
  const offsetY = camera.offsetY ?? 0;
  const halfWidth = camera.halfWidth ?? 1;
  const halfHeight = camera.halfHeight ?? 1;
  const rays: CoverageRay[] = [];
  for (let iy = 0; iy < g; iy += 1) {
    for (let ix = 0; ix < g; ix += 1) {
      const localX = (ix / (g - 1)) * 2 - 1;
      const localY = (iy / (g - 1)) * 2 - 1;
      const ndcX = offsetX + localX * halfWidth;
      const ndcY = offsetY + localY * halfHeight;
      rays.push({
        origin: [camera.x, camera.y, camera.z],
        direction: [ndcX * tan * camera.aspect, ndcY * tan, -1],
        ndcY,
      });
    }
  }
  return rays;
}

/** Попадает ли луч в циклораму: стену с юбкой или (если есть пол) в пол. */
function rayHitsBackdrop(ray: CoverageRay, floor: boolean): boolean {
  const W = ENV_WORLD;
  const [ox, oy, oz] = ray.origin;
  const [dx, dy, dz] = ray.direction;
  // Стена z = wallZ (включая юбку ниже пола: изнутри её закрывает пол, а при
  // взгляде снизу, когда пол не виден с изнанки, именно юбка закрывает кадр).
  if (dz < 0) {
    const t = (W.wallZ - oz) / dz;
    if (t > 0) {
      const x = ox + dx * t;
      const y = oy + dy * t;
      if (Math.abs(x) <= W.halfWidth && y >= W.wallSkirtBottom && y <= W.wallTop) return true;
    }
  }
  if (floor && dy < 0) {
    const t = (W.floorY - oy) / dy;
    if (t > 0) {
      const x = ox + dx * t;
      const z = oz + dz * t;
      if (Math.abs(x) <= W.halfWidth && z >= W.wallZ && z <= W.farZ) return true;
    }
  }
  return false;
}

/**
 * Попадает ли луч в плоскость-столешницу: верхнюю грань (y = seatY, от стены
 * до farZ) при взгляде сверху или передний фартук (z = apronZ, вниз до
 * apronBottom) при взгляде снизу. Верхняя грань односторонняя (+Y): снизу
 * она не рисуется, и кадр закрывает фартук.
 */
function rayHitsPlaneSurface(ray: CoverageRay, seatY: number, apronZ: number): boolean {
  const W = ENV_WORLD;
  const [ox, oy, oz] = ray.origin;
  const [dx, dy, dz] = ray.direction;
  if (dy < 0) {
    const t = (seatY - oy) / dy;
    if (t > 0) {
      const x = ox + dx * t;
      const z = oz + dz * t;
      if (Math.abs(x) <= W.halfWidth && z >= W.wallZ && z <= W.farZ) return true;
    }
  }
  if (dz < 0) {
    const t = (apronZ - oz) / dz;
    if (t > 0) {
      const x = ox + dx * t;
      const y = oy + dy * t;
      if (Math.abs(x) <= W.halfWidth && y >= W.apronBottom && y <= seatY) return true;
    }
  }
  return false;
}

export interface CoverageOptions {
  /** Есть ли пол циклорамы (он строится, когда выбрана поверхность). */
  floor: boolean;
  /** Уровень столешницы; null/undefined — поверхности нет. */
  seatY?: number | null;
  /** Куда вынесен передний фартук (см. surfaceApronZ). */
  apronZ?: number;
  grid?: number;
}

export interface CoverageReport {
  /** Доля лучей, попавших в циклораму. */
  backdrop: number;
  /** Доля лучей, попавших в плоскость-столешницу (или её фартук). */
  surface: number;
  /** Доля лучей, закрытых хотя бы чем-то из окружения (не должно быть серых дыр). */
  combined: number;
  /** Доля лучей самого низа кадра (NDC Y ≤ −0.75), закрытых поверхностью. */
  surfaceBottom: number;
}

/**
 * Сводный отчёт покрытия кадра окружением: фон, поверхность, их объединение и
 * отдельно низ кадра. Используется юнит-тестами, чтобы расчётом (без WebGL)
 * подтвердить: циклорама закрывает кадр целиком, а столешница с фартуком —
 * низ кадра при любом положении камеры.
 */
export function coverageReport(camera: CoverageCamera, options: CoverageOptions): CoverageReport {
  const rays = coverageRays(camera, options.grid ?? 9);
  const hasSurface = options.seatY !== null && options.seatY !== undefined && options.apronZ !== undefined;
  let backdrop = 0;
  let surface = 0;
  let combined = 0;
  let bottomTotal = 0;
  let bottomSurface = 0;
  for (const ray of rays) {
    const inBackdrop = rayHitsBackdrop(ray, options.floor);
    const inSurface = hasSurface ? rayHitsPlaneSurface(ray, options.seatY as number, options.apronZ as number) : false;
    if (inBackdrop) backdrop += 1;
    if (inSurface) surface += 1;
    if (inBackdrop || inSurface) combined += 1;
    if (ray.ndcY <= -0.75) {
      bottomTotal += 1;
      if (inSurface) bottomSurface += 1;
    }
  }
  const total = rays.length;
  return {
    backdrop: backdrop / total,
    surface: surface / total,
    combined: combined / total,
    surfaceBottom: bottomTotal > 0 ? bottomSurface / bottomTotal : 0,
  };
}

/** Доля лучей, упирающихся только в циклораму (для проверок «фон без поверхности»). */
export function backdropCoverage(camera: CoverageCamera, options: { floor: boolean; grid?: number }): number {
  const rays = coverageRays(camera, options.grid ?? 9);
  return rays.filter((ray) => rayHitsBackdrop(ray, options.floor)).length / rays.length;
}

/** Доля лучей, упирающихся только в плоскость-столешницу (или её фартук). */
export function planeSurfaceCoverage(camera: CoverageCamera, seatY: number, apronZ: number, grid = 9): number {
  const rays = coverageRays(camera, grid);
  return rays.filter((ray) => rayHitsPlaneSurface(ray, seatY, apronZ)).length / rays.length;
}

/** Камера экранного кадра из framing.ts (то же, что ставит StudioScene.updateCamera). */
export function screenCoverageCamera(
  width: number,
  height: number,
  zoom: number,
  reserveTop = 0,
  panX = 0,
  panY = 0,
): CoverageCamera {
  const frame = computeFrame(width, height, zoom, reserveTop, panX, panY);
  return {
    x: frame.cameraX,
    y: frame.cameraY,
    z: frame.cameraZ,
    fovDeg: frame.fovDeg,
    aspect: frame.width / frame.height,
  };
}

/**
 * Камера взгляда снимка «В Фото»: та же экранная камера (позиция, fov, aspect
 * и pan из computeFrame), но лучи идут только по прямоугольнику crop (CSS px
 * окна) — ровно так setViewOffset вырезает область из полного экранного
 * кадра. В отличие от photoCoverageCamera (старый центрированный снимок) это
 * подкадр текущего кадра: перспектива и положение модели те же, что видит
 * художник. Поля offset/half* — в NDC полного кадра.
 */
export function cropCoverageCamera(
  width: number,
  height: number,
  zoom: number,
  reserveTop = 0,
  panX = 0,
  panY = 0,
  crop: { x: number; y: number; width: number; height: number } = {
    x: 0,
    y: 0,
    width,
    height,
  },
): CoverageCamera {
  const frame = computeFrame(width, height, zoom, reserveTop, panX, panY);
  const w = Math.max(1, width);
  const h = Math.max(1, height);
  return {
    x: frame.cameraX,
    y: frame.cameraY,
    z: frame.cameraZ,
    fovDeg: frame.fovDeg,
    aspect: frame.width / frame.height,
    offsetX: (2 * (crop.x + crop.width / 2)) / w - 1,
    offsetY: 1 - (2 * (crop.y + crop.height / 2)) / h,
    halfWidth: crop.width / w,
    halfHeight: crop.height / h,
  };
}

/** Камера снимка «В Фото» из framing.ts (renderPhoto): центр (0,0,0), pan — как на экране. */
export function photoCoverageCamera(
  width: number,
  height: number,
  zoom: number,
  screenWidth: number,
  screenHeight: number,
  reserveTop = 0,
  panX = 0,
  panY = 0,
): CoverageCamera {
  const frame = computePhotoFrame(width, height, zoom);
  const pan = clampViewPan(screenWidth, screenHeight, zoom, panX, panY, reserveTop);
  return {
    x: -pan.x,
    y: pan.y,
    z: frame.distance,
    fovDeg: frame.fovDeg,
    aspect: width / height,
  };
}
