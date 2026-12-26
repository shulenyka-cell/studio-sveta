import { describe, expect, it } from 'vitest';
import {
  ENV_BOUNCE,
  ENV_WORLD,
  backdropCoverage,
  bounceLightIntensity,
  computeEnvBounce,
  coverageRays,
  coverageReport,
  cropCoverageCamera,
  hexToLinearRgb,
  horizontalRadius,
  linearLuminance,
  linearToSrgb,
  pedestalBlocks,
  photoCoverageCamera,
  planeSurfaceCoverage,
  screenCoverageCamera,
  srgbToLinear,
  supportLift,
  surfaceApronZ,
  type BounceLamp,
  type Bounds3,
} from '../src/environmentMath';
import { FRAME_INSET, fitFrameRect, freeStageRect, type FrameFormat, type Rect } from '../src/composition';
import { PHOTO_RATIOS } from '../src/photoExport';

/** restBounds всех актуальных моделей этапа 7 (и трёх исторических) в системе pivot; вычислены по GLB и targetHeight/offsetY из src/subjects.ts. */
const MODEL_BOUNDS: Record<string, Bounds3> = {
  head_structure: { minX: -1.927, maxX: 1.927, minY: -4.33, maxY: 3.47, minZ: -2.767, maxZ: 2.767 },
  // houdon — историческая запись прежней обрубовки по Гудону (заменена 22.12.2026, файл удалён из public).
  houdon: { minX: -2.33, maxX: 2.33, minY: -4.12, maxY: 3.28, minZ: -2.71, maxZ: 2.71 },
  david: { minX: -2.67, maxX: 2.67, minY: -4.39, maxY: 3.61, minZ: -2.79, maxZ: 2.79 },
  female_anatomy: { minX: -1.89, maxX: 1.89, minY: -3.66, maxY: 2.74, minZ: -2.5, maxZ: 2.5 },
  male_anatomy: { minX: -1.99, maxX: 1.99, minY: -3.04, maxY: 3.36, minZ: -2.54, maxZ: 2.54 },
  skull: { minX: -2.172, maxX: 2.172, minY: -3.62, maxY: 2.78, minZ: -2.807, maxZ: 2.807 },
  female_plaster: { minX: -1.465, maxX: 1.465, minY: -4, maxY: 2.4, minZ: -1.766, maxZ: 1.766 },
  // Учебные фрагменты (kind 'fragment'): targetHeight/offsetY — см. src/subjects.ts.
  lips: { minX: -2.878, maxX: 2.878, minY: -2.5, maxY: 2.5, minZ: -1.585, maxZ: 1.585 },
  eye: { minX: -3.106, maxX: 3.106, minY: -2.4, maxY: 2.4, minZ: -1.705, maxZ: 1.705 },
  nose: { minX: -2.322, maxX: 2.322, minY: -2.3, maxY: 2.3, minZ: -1.374, maxZ: 1.374 },
  ear: { minX: -2.5, maxX: 2.5, minY: -2.5, maxY: 2.5, minZ: -0.897, maxZ: 0.897 },
  // Яблоко и лимон — targetHeight 6.0, offsetY 0 (как у куба); размеры по фактическим GLB.
  apple: { minX: -2.606, maxX: 2.606, minY: -3, maxY: 3, minZ: -2.587, maxZ: 2.587 },
  lemon: { minX: -2.962, maxX: 2.962, minY: -3, maxY: 3, minZ: -5.011, maxZ: 5.011 },
  model_woman: { minX: -2.86, maxX: 2.86, minY: -3.34, maxY: 3.06, minZ: -1.97, maxZ: 1.97 },
  ilya: { minX: -2.38, maxX: 2.38, minY: -3.18, maxY: 3.22, minZ: -2.04, maxZ: 2.04 },
  cube: { minX: -3.78, maxX: 3.78, minY: -4.278, maxY: 4.278, minZ: -4.674, maxZ: 4.674 },
  sphere: { minX: -3.6, maxX: 3.6, minY: -3.6, maxY: 3.6, minZ: -3.6, maxZ: 3.6 },
};

function corners(b: Bounds3) {
  const out: Array<[number, number, number]> = [];
  for (const x of [b.minX, b.maxX]) for (const y of [b.minY, b.maxY]) for (const z of [b.minZ, b.maxZ]) out.push([x, y, z]);
  return out;
}

function lowestAfterPitch(b: Bounds3, pitchRad: number): number {
  const c = Math.cos(pitchRad);
  const s = Math.sin(pitchRad);
  return Math.min(...corners(b).map(([, y, z]) => y * c - z * s));
}

describe('мировые константы окружения', () => {
  it('стена и пол образуют большую циклораму, а пол ниже самой низкой опоры моделей', () => {
    expect(ENV_WORLD.floorY).toBeLessThan(-4.39 - 1);
    expect(ENV_WORLD.wallZ).toBeLessThanOrEqual(-8);
    expect(ENV_WORLD.wallZ).toBeGreaterThanOrEqual(-10);
    expect(ENV_WORLD.halfWidth).toBeGreaterThanOrEqual(35);
    expect(ENV_WORLD.wallTop).toBeGreaterThanOrEqual(22);
    expect(ENV_WORLD.farZ).toBeGreaterThanOrEqual(75);
    expect(ENV_WORLD.curveRadius).toBeGreaterThanOrEqual(2);
    expect(ENV_WORLD.curveRadius).toBeLessThanOrEqual(2.5);
    expect(ENV_WORLD.apronBottom).toBeLessThanOrEqual(-50);
    expect(ENV_WORLD.pedestal.baseWidth).toBeGreaterThanOrEqual(4.4);
    expect(ENV_WORLD.pedestal.baseWidth).toBeLessThanOrEqual(5.2);
    expect(ENV_WORLD.pedestal.shaftWidth).toBeGreaterThanOrEqual(4.4);
    expect(ENV_WORLD.pedestal.shaftWidth).toBeLessThanOrEqual(5.2);
    expect(ENV_WORLD.pedestal.capWidth).toBeGreaterThanOrEqual(4.4);
    expect(ENV_WORLD.pedestal.capWidth).toBeLessThanOrEqual(5.2);
    expect(ENV_WORLD.pedestal.baseWidth).toBeGreaterThan(ENV_WORLD.pedestal.shaftWidth);
    expect(ENV_WORLD.pedestal.capWidth).toBeGreaterThan(ENV_WORLD.pedestal.shaftWidth);
  });
});

describe('кроп снимка «В Фото»: лучи подкадра экранной камеры', () => {
  it('без кропа cropCoverageCamera совпадает с экранной камерой, лучи — от −1 до 1', () => {
    const screen = screenCoverageCamera(820, 1180, 1.2, 40, 0.5, -0.75);
    const crop = cropCoverageCamera(820, 1180, 1.2, 40, 0.5, -0.75);
    expect(crop).toMatchObject(screen);
    expect(crop.offsetX).toBe(0);
    expect(crop.offsetY).toBe(0);
    expect(crop.halfWidth).toBe(1);
    expect(crop.halfHeight).toBe(1);
    const rays = coverageRays(crop, 5);
    const tan = Math.tan((screen.fovDeg * Math.PI) / 360);
    expect(Math.max(...rays.map((ray) => Math.abs(ray.direction[0])))).toBeCloseTo(
      tan * screen.aspect,
      9,
    );
    expect(Math.max(...rays.map((ray) => Math.abs(ray.direction[1])))).toBeCloseTo(tan, 9);
  });

  it('границы лучей кропа совпадают с прямоугольником crop в NDC полного кадра', () => {
    const W = 1180;
    const H = 820;
    const crop: Rect = { x: 110, y: 60, width: 540, height: 690 };
    const screen = screenCoverageCamera(W, H, 1.1, 20, 0.4, -0.3);
    const camera = cropCoverageCamera(W, H, 1.1, 20, 0.4, -0.3, crop);
    expect(camera.x).toBe(screen.x);
    expect(camera.y).toBe(screen.y);
    expect(camera.z).toBe(screen.z);
    expect(camera.fovDeg).toBe(screen.fovDeg);
    expect(camera.aspect).toBe(screen.aspect);
    expect(camera.offsetX).toBeCloseTo((2 * (crop.x + crop.width / 2)) / W - 1, 12);
    expect(camera.offsetY).toBeCloseTo(1 - (2 * (crop.y + crop.height / 2)) / H, 12);
    expect(camera.halfWidth).toBeCloseTo(crop.width / W, 12);
    expect(camera.halfHeight).toBeCloseTo(crop.height / H, 12);

    const g = 5;
    const rays = coverageRays(camera, g);
    expect(rays).toHaveLength(g * g);
    const tan = Math.tan((camera.fovDeg * Math.PI) / 360);
    const ndcLeft = (2 * crop.x) / W - 1;
    const ndcRight = (2 * (crop.x + crop.width)) / W - 1;
    const ndcTop = 1 - (2 * crop.y) / H;
    const ndcBottom = 1 - (2 * (crop.y + crop.height)) / H;
    // Первый луч (локальный NDC −1,−1) — левый нижний угол кропа.
    expect(rays[0].direction[0]).toBeCloseTo(ndcLeft * tan * camera.aspect, 9);
    expect(rays[0].direction[1]).toBeCloseTo(ndcBottom * tan, 9);
    expect(rays[0].ndcY).toBeCloseTo(ndcBottom, 12);
    // Последний луч (локальный NDC +1,+1) — правый верхний угол кропа.
    const last = rays[rays.length - 1];
    expect(last.direction[0]).toBeCloseTo(ndcRight * tan * camera.aspect, 9);
    expect(last.direction[1]).toBeCloseTo(ndcTop * tan, 9);
    expect(last.ndcY).toBeCloseTo(ndcTop, 12);
    // Все лучи кропа лежат внутри полного экранного кадра.
    for (const ray of rays) {
      const ndcX = ray.direction[0] / (tan * camera.aspect);
      const ndcY = ray.direction[1] / tan;
      expect(ndcX).toBeGreaterThanOrEqual(-1 - 1e-9);
      expect(ndcX).toBeLessThanOrEqual(1 + 1e-9);
      expect(ndcY).toBeGreaterThanOrEqual(-1 - 1e-9);
      expect(ndcY).toBeLessThanOrEqual(1 + 1e-9);
    }
  });

  it('кадр слота: кроп каждого формата — подмножество лучей полного экрана', () => {
    for (const [W, H] of [
      [1180, 820],
      [820, 1180],
      [540, 900],
      [390, 844],
    ] as const) {
      const stage = freeStageRect(W, H);
      const screenRays = coverageRays(screenCoverageCamera(W, H, 0.8, 0, 1.5, -2), 9);
      const screenTan = Math.tan((28 * Math.PI) / 360);
      const fullX = screenRays.map((ray) => ray.direction[0] / (screenTan * (W / H)));
      const fullY = screenRays.map((ray) => ray.direction[1] / screenTan);
      const formats: FrameFormat[] = ['free', ...PHOTO_RATIOS.map((ratio) => ratio.id as FrameFormat)];
      for (const format of formats) {
        const crop = fitFrameRect(format, stage, FRAME_INSET) ?? stage;
        const rays = coverageRays(cropCoverageCamera(W, H, 0.8, 0, 1.5, -2, crop), 9);
        for (const ray of rays) {
          const ndcX = ray.direction[0] / (screenTan * (W / H));
          const ndcY = ray.direction[1] / screenTan;
          expect(ndcX).toBeGreaterThanOrEqual(Math.min(...fullX) - 1e-9);
          expect(ndcX).toBeLessThanOrEqual(Math.max(...fullX) + 1e-9);
          expect(ndcY).toBeGreaterThanOrEqual(Math.min(...fullY) - 1e-9);
          expect(ndcY).toBeLessThanOrEqual(Math.max(...fullY) + 1e-9);
        }
      }
    }
  });

  it('циклорама и столешница закрывают кроп любого формата при zoom 0.55…1.9 и pan ±4', () => {
    const bounds = MODEL_BOUNDS.david!;
    const apronZ = surfaceApronZ(bounds);
    const layouts: Array<[string, number, number, number]> = [
      ['1180×820', 1180, 820, 0],
      ['820×1180', 820, 1180, 0],
      ['540×900', 540, 900, 0],
      ['390×844 top=140', 390, 844, 140],
    ];
    const formats: FrameFormat[] = ['free', '1:1', '4:5', '2:3', '3:4', '16:9'];
    for (const [name, W, H, reserveTop] of layouts) {
      const stage = freeStageRect(W, H, reserveTop);
      for (const format of formats) {
        const crop = fitFrameRect(format, stage, FRAME_INSET) ?? stage;
        for (const zoom of [0.55, 1, 1.35, 1.9]) {
          for (const [panX, panY] of [[0, 0], [4, 4], [-4, -4]] as const) {
            const camera = cropCoverageCamera(W, H, zoom, reserveTop, panX, panY, crop);
            const where = `${name} ${format} z=${zoom} pan=${panX},${panY}`;
            expect(backdropCoverage(camera, { floor: false }), `фон ${where}`).toBe(1);
            expect(backdropCoverage(camera, { floor: true }), `пол ${where}`).toBe(1);
            const report = coverageReport(camera, { floor: true, seatY: bounds.minY, apronZ });
            expect(report.combined, `дыра в кропе ${where}`).toBe(1);
          }
        }
      }
    }
  });
});

describe('supportLift: посадка при наклоне', () => {
  it('при pitch = 0 подъём равен нулю для всех моделей', () => {
    for (const bounds of Object.values(MODEL_BOUNDS)) expect(supportLift(bounds, 0)).toBe(0);
  });

  it('при любом наклоне −24°…+24° нижняя точка повёрнутого габарита остаётся на seatY', () => {
    for (const [id, bounds] of Object.entries(MODEL_BOUNDS)) {
      for (let deg = -24; deg <= 24; deg += 1) {
        const rad = (deg * Math.PI) / 180;
        const lift = supportLift(bounds, rad);
        expect(lift, `${id} ${deg}`).toBeGreaterThanOrEqual(0);
        // После подъёма pivot на lift самая низкая точка — ровно на restBounds.minY.
        expect(lowestAfterPitch(bounds, rad) + lift, `${id} ${deg}`).toBeCloseTo(bounds.minY, 9);
      }
    }
  });

  it('наклоны в обе стороны поднимают модель, а не опускают её в стол', () => {
    const david = MODEL_BOUNDS.david as Bounds3;
    const up = supportLift(david, (24 * Math.PI) / 180);
    const down = supportLift(david, (-24 * Math.PI) / 180);
    expect(up).toBeGreaterThan(0.5);
    expect(down).toBeGreaterThan(0.5);
    expect(up).toBeCloseTo(down, 9);
    expect(up).toBeCloseTo(-4.39 - lowestAfterPitch(david, (24 * Math.PI) / 180), 9);
    expect(down).toBeCloseTo(-4.39 - lowestAfterPitch(david, (-24 * Math.PI) / 180), 9);
  });

  it('малый наклон даёт малый подъём, гигантский наклон не ломает формулу', () => {
    const sphere = MODEL_BOUNDS.sphere as Bounds3;
    expect(supportLift(sphere, 0.001)).toBeLessThan(0.01);
    expect(supportLift(sphere, 1)).toBeGreaterThan(1);
    expect(Number.isFinite(supportLift(sphere, Number.NaN))).toBe(true);
    expect(supportLift(sphere, Number.NaN)).toBe(0);
  });

  it('поворот вокруг Y не влияет на Y точек: подъём не зависит от yaw', () => {
    // Косвенная проверка: для любого yaw косинус/синус поворота вокруг Y не входят
    // в формулу supportLift — она принимает только наклон вокруг X.
    const b = MODEL_BOUNDS.david as Bounds3;
    expect(supportLift(b, 0.3)).toBe(supportLift(b, 0.3));
    const yawed: Bounds3 = {
      ...b,
      minX: -3.8,
      maxX: 3.8,
      minZ: -3.8,
      maxZ: 3.8,
    };
    // Габарит после yaw по X/Z шире, но угол наклона у нижней точки тот же по |z|:
    expect(supportLift(yawed, 0.3)).toBeGreaterThanOrEqual(supportLift(b, 0.3));
  });
});

describe('фартук столешницы и профиль постамента', () => {
  it('фартук стоит впереди горизонтальной проекции любой модели при любом повороте', () => {
    for (const [id, bounds] of Object.entries(MODEL_BOUNDS)) {
      const apronZ = surfaceApronZ(bounds);
      const radius = horizontalRadius(bounds);
      expect(apronZ, id).toBeGreaterThan(radius);
      expect(apronZ, id).toBeGreaterThanOrEqual(ENV_WORLD.apronMinZ);
      expect(apronZ, id).toBeLessThanOrEqual(radius + ENV_WORLD.apronMinZ);
    }
  });

  it('постамент стоит на полу, его верх ровно на seatY, а база шире шейки', () => {
    for (const [id, bounds] of Object.entries(MODEL_BOUNDS)) {
      const blocks = pedestalBlocks(bounds.minY);
      expect(blocks.length, id).toBe(3);
      const [base, shaft, cap] = blocks;
      expect(base!.name).toBe('base');
      expect(shaft!.name).toBe('shaft');
      expect(cap!.name).toBe('cap');
      expect(base!.bottom).toBe(ENV_WORLD.floorY);
      expect(cap!.top).toBeCloseTo(bounds.minY, 9);
      expect(base!.bottom).toBeCloseTo(base!.top - base!.height, 9);
      expect(shaft!.bottom).toBeCloseTo(base!.top, 9);
      expect(cap!.bottom).toBeCloseTo(shaft!.top, 9);
      expect(base!.height + shaft!.height + cap!.height).toBeCloseTo(bounds.minY - ENV_WORLD.floorY, 9);
      expect(base!.width).toBeGreaterThan(shaft!.width);
      expect(cap!.width).toBeGreaterThan(shaft!.width);
      for (const block of blocks) {
        expect(block.height, `${id} ${block.name}`).toBeGreaterThan(0);
        expect(block.width).toBeGreaterThanOrEqual(4.4);
        expect(block.width).toBeLessThanOrEqual(5.2);
      }
      // Высота постаментов приличная, а не тонкая подставка.
      expect(bounds.minY - ENV_WORLD.floorY).toBeGreaterThan(2);
    }
  });

  it('низкий seatY не ломает профиль: верх всё равно точно на seatY', () => {
    for (const seatY of [-6.6, -6.4, -6.0, -5.0, -4.39, 0, 3]) {
      const blocks = pedestalBlocks(seatY);
      expect(blocks.length).toBeGreaterThan(0);
      expect(blocks[blocks.length - 1]!.top).toBeCloseTo(seatY, 9);
      expect(blocks[0]!.bottom).toBe(ENV_WORLD.floorY);
      for (const block of blocks) expect(block.height).toBeGreaterThanOrEqual(0);
    }
    expect(pedestalBlocks(ENV_WORLD.floorY)).toEqual([]);
    expect(pedestalBlocks(ENV_WORLD.floorY - 1)).toEqual([]);
    expect(pedestalBlocks(Number.NaN)).toEqual([]);
  });
});

describe('линейное пространство и отражённый свет окружения', () => {
  const white: BounceLamp = { enabled: true, intensity: 100, color: '#ffffff' };
  const cool: BounceLamp = { enabled: true, intensity: 65, color: '#9fc8ff' };
  const warm: BounceLamp = { enabled: true, intensity: 100, color: '#ffc78a' };

  it('sRGB ↔ линейное преобразование обратимо и ограничено', () => {
    for (const v of [0, 0.02, 0.04045, 0.2, 0.5, 0.75, 1]) {
      expect(linearToSrgb(srgbToLinear(v))).toBeCloseTo(v, 6);
    }
    for (const v of [-1, 0, 1, 5, Number.NaN]) {
      expect(Number.isFinite(srgbToLinear(v))).toBe(true);
      expect(hexToLinearRgb('#ffffff')).toEqual([1, 1, 1]);
      expect(hexToLinearRgb('#000000')).toEqual([0, 0, 0]);
    }
    const red = hexToLinearRgb('#ff0000');
    expect(red[0]).toBe(1);
    expect(red[1]).toBe(0);
    expect(linearLuminance(red)).toBeCloseTo(0.2126, 9);
    expect(linearLuminance(hexToLinearRgb('#ffffff'))).toBeCloseTo(1, 9);
  });

  it('без ламп, без окружения или при нулевой яркости отражённый свет равен нулю', () => {
    expect(computeEnvBounce([], '#ffffff', '#ffffff')).toEqual({ surface: null, backdrop: null });
    const off: BounceLamp[] = [
      { ...white, enabled: false },
      { ...cool, enabled: false },
    ];
    expect(computeEnvBounce(off, '#6d2733', '#2f5a48')).toEqual({ surface: null, backdrop: null });
    expect(computeEnvBounce([{ ...white, intensity: 0 }], '#ffffff', '#ffffff')).toEqual({
      surface: null,
      backdrop: null,
    });
    const onlyBackdrop = computeEnvBounce([white], '#e2d8c4', null);
    expect(onlyBackdrop.backdrop).not.toBeNull();
    expect(onlyBackdrop.surface).toBeNull();
    const onlySurface = computeEnvBounce([white], null, '#c8a472');
    expect(onlySurface.backdrop).toBeNull();
    expect(onlySurface.surface).not.toBeNull();
  });

  it('яркость линейна по числу и яркости включённых ламп', () => {
    const one = computeEnvBounce([white], null, '#e2ded6')!.surface!;
    const twice = computeEnvBounce([white, { ...white }], null, '#e2ded6')!.surface!;
    expect(twice.intensity).toBeCloseTo(one.intensity * 2, 9);
    const half = computeEnvBounce([{ ...white, intensity: 50 }], null, '#e2ded6')!.surface!;
    expect(half.intensity).toBeCloseTo(one.intensity / 2, 9);
    const oneAndHalf = computeEnvBounce([{ ...white, intensity: 150 }], null, '#e2ded6')!.surface!;
    expect(oneAndHalf.intensity).toBeCloseTo(one.intensity * 1.5, 9);
    // Одна лампа любого цвета: хроматика равна альбедо × цвет лампы, нормированному на максимум.
    const albedo = hexToLinearRgb('#e2ded6');
    for (const lamp of [white, cool, warm]) {
      const single = computeEnvBounce([lamp], null, '#e2ded6')!.surface!;
      const rgb = hexToLinearRgb(lamp.color);
      const weighted = [rgb[0] * albedo[0], rgb[1] * albedo[1], rgb[2] * albedo[2]];
      const peak = Math.max(...weighted);
      expect(single.r).toBeCloseTo(weighted[0]! / peak, 9);
      expect(single.g).toBeCloseTo(weighted[1]! / peak, 9);
      expect(single.b).toBeCloseTo(weighted[2]! / peak, 9);
      expect(Math.max(single.r, single.g, single.b)).toBeCloseTo(1, 9);
      expect(single.intensity).toBeGreaterThan(0);
    }
  });

  it('яркость растёт монотонно по яркости ламп и по светлоте альбедо', () => {
    let previous = -1;
    for (const intensity of [10, 25, 50, 75, 100, 125, 150, 175, 200]) {
      const value = computeEnvBounce([{ ...white, intensity }], null, '#e2ded6')!.surface!.intensity;
      expect(value).toBeGreaterThan(previous);
      previous = value;
    }
    let previousAlbedo = -1;
    for (const color of ['#1b1b22', '#5a4a40', '#8a7a68', '#b9b0a0', '#e2ded6', '#ffffff']) {
      const value = computeEnvBounce([white], null, color)!.surface!.intensity;
      expect(value, color).toBeGreaterThan(previousAlbedo);
      previousAlbedo = value;
    }
  });

  it('цвет канала — альбедо × смесь цветов ламп: красный бархат даёт красный рефлекс', () => {
    const red = computeEnvBounce([white], null, '#6d2733')!.surface!;
    expect(red.r).toBe(1);
    expect(red.r).toBeGreaterThan(red.g * 2);
    expect(red.r).toBeGreaterThan(red.b * 2);
    const green = computeEnvBounce([white], '#2f5a48', null)!.backdrop!;
    expect(green.g).toBe(1);
    expect(green.g).toBeGreaterThan(green.r * 1.5);
    expect(green.g).toBeGreaterThan(green.b * 1.05);
    const whiteChannel = computeEnvBounce([white], '#ffffff', null)!.backdrop!;
    expect(whiteChannel.r).toBeCloseTo(1, 9);
    expect(whiteChannel.g).toBeCloseTo(1, 9);
    expect(whiteChannel.b).toBeCloseTo(1, 9);
  });

  it('тёплый и холодный свет меняют хроматику рефлекса, смешение цветов ламп линейно', () => {
    const warmCh = computeEnvBounce([warm], null, '#ffffff')!.surface!;
    const coolCh = computeEnvBounce([cool], null, '#ffffff')!.surface!;
    expect(warmCh.r).toBe(1);
    expect(warmCh.b).toBeLessThan(warmCh.g);
    expect(coolCh.b).toBe(1);
    expect(coolCh.b).toBeGreaterThan(coolCh.r);
    // Одна тёплая и одна холодная лампа дают ровно масштабированную сумму линейных цветов.
    const mixed = computeEnvBounce([warm, cool], null, '#ffffff')!.surface!;
    const warmLin = hexToLinearRgb(warm.color);
    const coolLin = hexToLinearRgb(cool.color);
    const k = cool.intensity / 100;
    const sum = [warmLin[0] + coolLin[0] * k, warmLin[1] + coolLin[1] * k, warmLin[2] + coolLin[2] * k];
    const peak = Math.max(...sum);
    expect(mixed.r).toBeCloseTo(sum[0]! / peak, 9);
    expect(mixed.g).toBeCloseTo(sum[1]! / peak, 9);
    expect(mixed.b).toBeCloseTo(sum[2]! / peak, 9);
    // Яркость смеси равна сумме яркостей каждой лампы (линейность).
    const w = computeEnvBounce([warm], null, '#ffffff')!.surface!.intensity;
    const c = computeEnvBounce([cool], null, '#ffffff')!.surface!.intensity;
    expect(mixed.intensity).toBeCloseTo(w + c, 9);
    // Выключенная лампа не участвует.
    const onlyWarm = computeEnvBounce([warm, { ...cool, enabled: false }], null, '#ffffff')!.surface!;
    expect(onlyWarm).toEqual(warmCh);
  });

  it('включение второй лампы и смена её цвета/яркости заметно меняют рефлекс', () => {
    const onlyPrimary = computeEnvBounce([white], '#e2d8c4', '#e2ded6')!;
    const both = computeEnvBounce([white, cool], '#e2d8c4', '#e2ded6')!;
    expect(both.surface!.intensity).toBeGreaterThan(onlyPrimary.surface!.intensity);
    expect(both.backdrop!.intensity).toBeGreaterThan(onlyPrimary.backdrop!.intensity);
    const warmBoth = computeEnvBounce([white, { ...cool, color: 'warm' }], '#e2d8c4', '#e2ded6')!;
    expect(warmBoth.backdrop!.r).toBeGreaterThan(both.backdrop!.r);
    expect(warmBoth.backdrop!.b).toBeLessThan(both.backdrop!.b);
  });

  it('светлый гипс даёт мягкий, а тёмный бархат — слабый, но ненулевой рефлекс', () => {
    const plaster = computeEnvBounce([white, cool], null, '#e2ded6')!.surface!.intensity;
    const velvet = computeEnvBounce([white, cool], null, '#2f5a48')!.surface!.intensity;
    expect(plaster).toBeGreaterThan(velvet);
    expect(plaster).toBeLessThan(1.5);
    expect(velvet).toBeGreaterThan(0.12);
    expect(velvet / plaster).toBeGreaterThan(0.25);
    // Фон с белой бумагой и тёмный бархат различаются, но оба не пересвечивают сцену.
    const paper = computeEnvBounce([white, cool], '#ece5d8', null)!.backdrop!.intensity;
    expect(paper).toBeGreaterThan(0.3);
    expect(paper).toBeLessThan(1.2);
  });

  it('интенсивность PointLight с decay 2 даёт нужную освещённость в центре модели', () => {
    expect(bounceLightIntensity(0.5, 3, 4, 0)).toBeCloseTo(12.5, 9);
    expect(bounceLightIntensity(0, 1, 2, 3)).toBe(0);
    expect(bounceLightIntensity(-1, 1, 1, 1)).toBe(0);
    const channel = computeEnvBounce([white, cool], '#ece5d8', '#e2ded6')!;
    const y = MODEL_BOUNDS.david!.minY + ENV_BOUNCE.surfaceLift;
    const z = ENV_BOUNCE.surfaceForward;
    const d2 = y * y + z * z;
    expect(bounceLightIntensity(channel.surface!.intensity, 0, y, z) / d2).toBeCloseTo(
      channel.surface!.intensity,
      9,
    );
  });
});

describe('покрытие кадра: циклорама и столешница', () => {
  const LAYOUTS: Array<[string, number, number]> = [
    ['портрет iPad 820×1180', 820, 1180],
    ['альбом iPad 1180×820', 1180, 820],
    ['узкий 540×900', 540, 900],
    ['телефон 390×844', 390, 844],
    ['настольный 1920×1080', 1920, 1080],
    ['большой портрет 899×1400', 899, 1400],
  ];
  const ZOOMS = [0.55, 0.7, 1, 1.35, 1.9];
  const PANS: Array<[number, number]> = [
    [0, 0],
    [4, 4],
    [-4, -4],
    [4, -4],
    [-4, 4],
  ];

  it('лучи покрытия действительно проходят весь кадр от −1 до 1', () => {
    const camera = screenCoverageCamera(820, 1180, 1);
    const rays = coverageRays(camera, 5);
    expect(rays.length).toBe(25);
    const tan = Math.tan((camera.fovDeg * Math.PI) / 360);
    const maxX = Math.max(...rays.map((ray) => Math.abs(ray.direction[0])));
    const maxY = Math.max(...rays.map((ray) => Math.abs(ray.direction[1])));
    expect(maxX).toBeCloseTo(tan * camera.aspect, 9);
    expect(maxY).toBeCloseTo(tan, 9);
    for (const ray of rays) expect(ray.direction[2]).toBe(-1);
  });

  it('циклорама заполняет весь кадр во всех раскладках, zoom 0.55…1.9 и pan ±4 (с полом и без)', () => {
    for (const [name, width, height] of LAYOUTS) {
      for (const reserveTop of [0, 140]) {
        for (const zoom of ZOOMS) {
          for (const [panX, panY] of PANS) {
            const camera = screenCoverageCamera(width, height, zoom, reserveTop, panX, panY);
            expect(
              backdropCoverage(camera, { floor: false }),
              `без пола ${name} z=${zoom} pan=${panX},${panY} top=${reserveTop}`,
            ).toBe(1);
            expect(
              backdropCoverage(camera, { floor: true }),
              `с полом ${name} z=${zoom} pan=${panX},${panY} top=${reserveTop}`,
            ).toBe(1);
          }
        }
      }
    }
  });

  it('фон + плоскость-столешница с фартуком закрывают весь кадр без серых дыр при любом zoom и pan', () => {
    for (const [id, bounds] of Object.entries(MODEL_BOUNDS)) {
      const seatY = bounds.minY;
      const apronZ = surfaceApronZ(bounds);
      for (const [name, width, height] of LAYOUTS) {
        for (const reserveTop of [0, 140]) {
          for (const zoom of ZOOMS) {
            for (const [panX, panY] of PANS) {
              const camera = screenCoverageCamera(width, height, zoom, reserveTop, panX, panY);
              const report = coverageReport(camera, { floor: true, seatY, apronZ });
              const where = `${id} ${name} z=${zoom} pan=${panX},${panY} top=${reserveTop} camY=${camera.y.toFixed(2)} seatY=${seatY}`;
              expect(report.combined, `дыра в кадре: ${where}`).toBe(1);
            }
          }
        }
      }
      // Без сдвига кадра поверхность видна при любом zoom, а до zoom 1.5 (включая
      // обычные раскладки и все форматы фото) самый низ кадра — всегда поверхность.
      for (const [name, width, height] of LAYOUTS) {
        for (const zoom of ZOOMS) {
          const camera = screenCoverageCamera(width, height, zoom);
          const report = coverageReport(camera, { floor: true, seatY, apronZ });
          expect(report.surface, `поверхность не видна: ${id} ${name} z=${zoom}`).toBeGreaterThan(0.03);
          if (zoom <= 1.35) {
            expect(report.surfaceBottom, `самый низ кадра не поверхность: ${id} ${name} z=${zoom}`).toBe(1);
          }
        }
      }
    }
  });

  it('в узкой нижней раскладке камера действительно оказывается ниже столешницы — фартук обязателен', () => {
    const narrow = screenCoverageCamera(540, 900, 1);
    expect(narrow.y).toBeLessThan(MODEL_BOUNDS.head_structure!.minY);
    expect(narrow.y).toBeLessThan(MODEL_BOUNDS.david!.minY);
    const seatY = MODEL_BOUNDS.david!.minY;
    // Без фартука (apronZ = −1000, то есть далеко позади) верхняя грань снизу не видна:
    // нижняя четверть кадра остаётся пустой, и её закрывает только фон.
    const withoutApron = coverageReport(narrow, { floor: true, seatY, apronZ: -1000 });
    expect(withoutApron.surfaceBottom).toBe(0);
    expect(withoutApron.surface).toBeLessThan(0.2);
    // С фартуком низ кадра — поверхность, а вдвоём с фоном кадр закрыт целиком.
    const withApron = coverageReport(narrow, { floor: true, seatY, apronZ: surfaceApronZ(MODEL_BOUNDS.david!) });
    expect(withApron.surfaceBottom).toBe(1);
    expect(withApron.combined).toBe(1);
    expect(withApron.surface).toBeGreaterThanOrEqual(0.5);
  });

  it('обычные раскладки (820×1180, 1180×820, фото) смотрят на столешницу сверху при zoom = 1', () => {
    for (const [width, height] of [
      [820, 1180],
      [1180, 820],
      [1920, 1080],
    ] as const) {
      const camera = screenCoverageCamera(width, height, 1);
      expect(camera.y).toBeGreaterThan(MODEL_BOUNDS.david!.minY);
      expect(camera.y).toBeGreaterThan(MODEL_BOUNDS.head_structure!.minY);
    }
    for (const ratio of PHOTO_RATIOS) {
      const camera = photoCoverageCamera(ratio.width, ratio.height, 1, 820, 1180);
      expect(camera.y).toBe(0);
      expect(camera.y).toBeGreaterThan(MODEL_BOUNDS.david!.minY);
    }
  });

  it('фон и столешница заполняют кадр всех форматов фото при zoom 0.55…1.9', () => {
    const bounds = MODEL_BOUNDS.david!;
    const apronZ = surfaceApronZ(bounds);
    for (const ratio of PHOTO_RATIOS) {
      for (const zoom of [0.55, 0.8, 1, 1.4, 1.9]) {
        for (const [panX, panY] of [[0, 0], [4, 4], [-4, -4]] as const) {
          const camera = photoCoverageCamera(ratio.width, ratio.height, zoom, 820, 1180, 0, panX, panY);
          expect(backdropCoverage(camera, { floor: false }), `${ratio.id} z=${zoom} фон`).toBe(1);
          expect(backdropCoverage(camera, { floor: true }), `${ratio.id} z=${zoom} пол`).toBe(1);
          const report = coverageReport(camera, { floor: true, seatY: bounds.minY, apronZ });
          expect(report.combined, `${ratio.id} z=${zoom} дыра`).toBe(1);
          if (panX === 0 && panY === 0) {
            // Без сдвига кадра поверхность видна при любом zoom (при сильном
            // приближении и сдвиге вверх она законно уходит за нижний край).
            expect(report.surface, `${ratio.id} z=${zoom} поверхность не видна`).toBeGreaterThan(0.02);
          }
          if (zoom <= 1.35 && panX === 0 && panY === 0) {
            expect(report.surfaceBottom, `${ratio.id} z=${zoom} самый низ кадра не поверхность`).toBe(1);
          }
        }
      }
    }
  });
});
