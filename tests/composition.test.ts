import { describe, expect, it } from 'vitest';
import { grayLevel } from '../src/analysis';
import {
  COMPOSITION_GUIDES,
  DEFAULT_COMPOSITION,
  FRAME_FORMAT_LABELS,
  FRAME_FORMATS,
  FRAME_INSET,
  GOLDEN_RATIO,
  compositionSettingsEqual,
  fitFrameRect,
  formatColorSample,
  formatSegmentMeasure,
  freeStageRect,
  guideSegments,
  isFrameFormat,
  isGuideId,
  measureSegment,
  normalizeRgb,
  readCompositionSettings,
  rectsEqual,
  sampleStageBackground,
  type Rect,
} from '../src/composition';
import { SceneHistory, sceneValues, sceneValuesEqual, withSceneValues } from '../src/history';
import { viewControlsDisabled } from '../src/compositionPanel';
import { EXPORT_BACKGROUND, PHOTO_RATIOS, SILHOUETTE_BACKGROUND_COLOR, composeExportCanvas } from '../src/photoExport';
import {
  DESKTOP_QUALITY,
  TOUCH_QUALITY,
  ANALYSIS_TARGET_MAX_PIXELS,
  fitAnalysisTargetSize,
  resolveAnalysisTargetProfile,
} from '../src/quality';
import {
  STATE_VERSION,
  createDefaultState,
  parseSceneState,
  validateState,
  withAnalysisMode,
  withBackdrop,
  withCompositionFrame,
  withCompositionGuide,
  withCompositionReset,
  withCompositionSilhouette,
  withLightColor,
  withRotation,
  type SceneState,
} from '../src/state';

describe('настройки композиции: типы, перечисления, чтение', () => {
  it('исходные настройки: без направляющих, свободный кадр, силуэт выключен', () => {
    expect(DEFAULT_COMPOSITION).toEqual({ guide: 'none', frame: 'free', silhouette: false });
    expect(createDefaultState().composition).toEqual(DEFAULT_COMPOSITION);
    expect(createDefaultState().composition).not.toBe(DEFAULT_COMPOSITION);
  });

  it('перечисления направляющих и форматов заполнены русскими подписями в утверждённом порядке', () => {
    expect(COMPOSITION_GUIDES.map((item) => item.id)).toEqual(['none', 'thirds', 'golden', 'diagonals', 'grid']);
    expect(COMPOSITION_GUIDES.map((item) => item.label)).toEqual(['Нет', 'Трети', 'Золото', 'Диагонали', 'Сетка']);
    for (const guide of COMPOSITION_GUIDES) {
      expect(guide.label.length).toBeGreaterThan(1);
      expect(guide.ariaLabel.length).toBeGreaterThan(guide.label.length);
    }
    expect(FRAME_FORMATS.map((item) => item.id)).toEqual(['free', '1:1', '4:5', '2:3', '3:4', '16:9']);
    expect(FRAME_FORMATS.map((item) => item.label)).toEqual(['Свободно', '1:1', '4:5', '2:3', '3:4', '16:9']);
    for (const ratio of PHOTO_RATIOS) {
      expect(FRAME_FORMAT_LABELS[ratio.id]).toBe(ratio.label);
      expect(FRAME_FORMATS.find((item) => item.id === ratio.id)?.ariaLabel).toContain(ratio.label);
    }
    expect(FRAME_FORMAT_LABELS.free).toBe('Свободно');
  });

  it('isGuideId и isFrameFormat отклоняют чужие типы, регистр и неизвестные id', () => {
    for (const guide of ['none', 'thirds', 'golden', 'diagonals', 'grid']) expect(isGuideId(guide)).toBe(true);
    for (const bad of ['Thirds', 'rule', '', null, undefined, 0, {}, ['thirds'], 'grid ']) expect(isGuideId(bad)).toBe(false);
    for (const format of ['free', '1:1', '4:5', '2:3', '3:4', '16:9']) expect(isFrameFormat(format)).toBe(true);
    for (const bad of ['3:2', '9:16', '1/1', '', null, undefined, 0, {}, ['1:1'], ' 1:1']) {
      expect(isFrameFormat(bad)).toBe(false);
    }
  });

  it('readCompositionSettings принимает только полный корректный объект', () => {
    const valid = { guide: 'thirds', frame: '2:3', silhouette: true };
    expect(readCompositionSettings(valid)).toEqual(valid);
    expect(readCompositionSettings({ ...valid, extra: 1 })).toEqual(valid);
    expect(readCompositionSettings(DEFAULT_COMPOSITION)).toEqual(DEFAULT_COMPOSITION);
    for (const bad of [
      null,
      undefined,
      'none',
      [],
      ['thirds', 'free', false],
      {},
      { ...valid, guide: 'rule' },
      { ...valid, guide: 1 },
      { ...valid, frame: '3:2' },
      { ...valid, frame: '' },
      { ...valid, silhouette: 'true' },
      { ...valid, silhouette: 1 },
      { ...valid, silhouette: null },
      { guide: 'thirds', frame: '2:3' },
      { guide: 'thirds', silhouette: false },
      { frame: '2:3', silhouette: false },
    ]) {
      expect(readCompositionSettings(bad)).toBeNull();
    }
  });

  it('compositionSettingsEqual сравнивает все три поля по значению', () => {
    const a = { guide: 'grid' as const, frame: '16:9' as const, silhouette: true };
    expect(compositionSettingsEqual(a, { ...a })).toBe(true);
    expect(compositionSettingsEqual(a, { ...a, guide: 'golden' })).toBe(false);
    expect(compositionSettingsEqual(a, { ...a, frame: '1:1' })).toBe(false);
    expect(compositionSettingsEqual(a, { ...a, silhouette: false })).toBe(false);
  });
});

describe('геометрия направляющих', () => {
  const rect: Rect = { x: 10, y: 20, width: 300, height: 200 };

  it('none и невалидный прямоугольник не дают линий', () => {
    expect(guideSegments('none', rect)).toEqual([]);
    for (const bad of [
      { x: 0, y: 0, width: 0, height: 10 },
      { x: 0, y: 0, width: 10, height: -1 },
      { x: Number.NaN, y: 0, width: 10, height: 10 },
      { x: 0, y: 0, width: Number.POSITIVE_INFINITY, height: 10 },
    ]) {
      expect(guideSegments('thirds', bad)).toEqual([]);
    }
  });

  it('трети: две вертикали x = 1/3, 2/3 и две горизонтали y = 1/3, 2/3', () => {
    const segments = guideSegments('thirds', rect);
    expect(segments).toHaveLength(4);
    expect(segments[0].a).toEqual({ x: 110, y: 20 });
    expect(segments[0].b).toEqual({ x: 110, y: 220 });
    expect(segments[1].a.x).toBeCloseTo(210, 10);
    expect(segments[2].a.y).toBeCloseTo(20 + 200 / 3, 10);
    expect(segments[2].b.x).toBe(310);
    expect(segments[3].a.y).toBeCloseTo(20 + 400 / 3, 10);
    for (const segment of segments) expect(segment.emphasis).toBeUndefined();
  });

  it('золотое сечение: 0,381966… и 0,618034… по обеим осям, 4 линии', () => {
    const segments = guideSegments('golden', rect);
    expect(segments).toHaveLength(4);
    expect(GOLDEN_RATIO).toBeCloseTo(0.6180339887, 9);
    expect(segments[0].a.x).toBeCloseTo(10 + 300 * (1 - GOLDEN_RATIO), 9);
    expect(segments[1].a.x).toBeCloseTo(10 + 300 * GOLDEN_RATIO, 9);
    expect(segments[2].a.y).toBeCloseTo(20 + 200 * (1 - GOLDEN_RATIO), 9);
    expect(segments[3].a.y).toBeCloseTo(20 + 200 * GOLDEN_RATIO, 9);
    expect(segments[0].a.x + segments[1].a.x).toBeCloseTo(10 + 310, 9);
  });

  it('диагонали: две главные и четыре золотые из углов к точкам 0,618 / 0,382', () => {
    const segments = guideSegments('diagonals', rect);
    expect(segments).toHaveLength(6);
    expect(segments[0]).toEqual({ a: { x: 10, y: 20 }, b: { x: 310, y: 220 } });
    expect(segments[1]).toEqual({ a: { x: 310, y: 20 }, b: { x: 10, y: 220 } });
    expect(segments[2]).toEqual({
      a: { x: 10, y: 20 },
      b: { x: 310, y: 20 + 200 * GOLDEN_RATIO },
    });
    expect(segments[3]).toEqual({
      a: { x: 310, y: 20 },
      b: { x: 10, y: 20 + 200 * GOLDEN_RATIO },
    });
    expect(segments[4]).toEqual({
      a: { x: 10, y: 220 },
      b: { x: 310, y: 20 + 200 * (1 - GOLDEN_RATIO) },
    });
    expect(segments[5]).toEqual({
      a: { x: 310, y: 220 },
      b: { x: 10, y: 20 + 200 * (1 - GOLDEN_RATIO) },
    });
    // Симметрия относительно вертикальной середины прямоугольника.
    const mirrorX = (segment: { a: { x: number; y: number }; b: { x: number; y: number } }) => ({
      a: { x: 20 + 300 - segment.a.x, y: segment.a.y },
      b: { x: 20 + 300 - segment.b.x, y: segment.b.y },
    });
    expect(mirrorX(segments[2])).toEqual(segments[3]);
    expect(mirrorX(segments[4])).toEqual(segments[5]);
  });

  it('сетка 6×4: 5 внутренних вертикалей и 3 горизонтали; центральные оси отмечены, но не дублируются', () => {
    const segments = guideSegments('grid', rect);
    expect(segments).toHaveLength(8);
    for (let column = 1; column <= 5; column += 1) {
      expect(segments[column - 1].a.x).toBeCloseTo(10 + (300 * column) / 6, 10);
    }
    for (let row = 1; row <= 3; row += 1) {
      expect(segments[5 + row - 1].a.y).toBeCloseTo(20 + (200 * row) / 4, 10);
      expect(segments[5 + row - 1].b.x).toBe(310);
    }
    expect(segments.filter((segment) => segment.emphasis).length).toBe(2);
    expect(segments[2].emphasis).toBe(true);
    expect(segments[6].emphasis).toBe(true);
  });

  it('все отрезки всех направляющих лежат внутри переданного прямоугольника', () => {
    for (const guide of COMPOSITION_GUIDES) {
      for (const segment of guideSegments(guide.id, rect)) {
        for (const point of [segment.a, segment.b]) {
          expect(point.x).toBeGreaterThanOrEqual(rect.x - 1e-9);
          expect(point.x).toBeLessThanOrEqual(rect.x + rect.width + 1e-9);
          expect(point.y).toBeGreaterThanOrEqual(rect.y - 1e-9);
          expect(point.y).toBeLessThanOrEqual(rect.y + rect.height + 1e-9);
        }
      }
    }
  });
});

describe('рамка формата: fitFrameRect', () => {
  const areas: Rect[] = [
    { x: 0, y: 0, width: 1920, height: 1080 },
    { x: 40, y: 80, width: 320, height: 420 },
    { x: 16, y: 60, width: 300, height: 1600 },
    { x: 0, y: 0, width: 1000, height: 1000 },
  ];

  it('для free и неизвестного формата рамки нет', () => {
    expect(fitFrameRect('free', areas[0])).toBeNull();
    expect(fitFrameRect('3:2' as never, areas[0])).toBeNull();
    expect(fitFrameRect('1:1', { x: 0, y: 0, width: 0, height: 100 })).toBeNull();
    expect(fitFrameRect('1:1', areas[0], 600)).toBeNull();
  });

  it.each(PHOTO_RATIOS)('формат $id: точная пропорция, вложенность, центрирование и максимальный размер', (ratio) => {
    const expectedAspect = ratio.width / ratio.height;
    for (const area of areas) {
      for (const inset of [0, 12, 24]) {
        const frame = fitFrameRect(ratio.id, area, inset);
        expect(frame).not.toBeNull();
        if (!frame) continue;
        expect(Math.abs(frame.width / frame.height - expectedAspect)).toBeLessThan(1e-9);
        expect(frame.x).toBeGreaterThanOrEqual(area.x + inset - 1e-9);
        expect(frame.y).toBeGreaterThanOrEqual(area.y + inset - 1e-9);
        expect(frame.x + frame.width).toBeLessThanOrEqual(area.x + area.width - inset + 1e-9);
        expect(frame.y + frame.height).toBeLessThanOrEqual(area.y + area.height - inset + 1e-9);
        // Центр рамки совпадает с центром области.
        expect(frame.x + frame.width / 2).toBeCloseTo(area.x + area.width / 2, 9);
        expect(frame.y + frame.height / 2).toBeCloseTo(area.y + area.height / 2, 9);
        // Максимальность: рамка касается хотя бы одной пары границ доступной области.
        const touchesX =
          Math.abs(frame.x - (area.x + inset)) < 1e-9 ||
          Math.abs(frame.x + frame.width - (area.x + area.width - inset)) < 1e-9;
        const touchesY =
          Math.abs(frame.y - (area.y + inset)) < 1e-9 ||
          Math.abs(frame.y + frame.height - (area.y + area.height - inset)) < 1e-9;
        expect(touchesX || touchesY).toBe(true);
      }
    }
  });

  it('в широкой области портретный формат ограничен высотой, в узкой — шириной', () => {
    const wide = fitFrameRect('2:3', { x: 0, y: 0, width: 1000, height: 400 }, 10)!;
    expect(wide.height).toBeCloseTo(380, 9);
    expect(wide.width).toBeCloseTo(380 * (1572 / 2358), 9);
    const tall = fitFrameRect('16:9', { x: 0, y: 0, width: 300, height: 900 }, 10)!;
    expect(tall.width).toBeCloseTo(280, 9);
    expect(tall.height).toBeCloseTo(280 / (2368 / 1332), 9);
  });

  it('рамка с отступом FRAME_INSET остаётся внутри свободной области и не пересекает её края', () => {
    const area = freeStageRect(320, 568, 0);
    for (const ratio of PHOTO_RATIOS) {
      const frame = fitFrameRect(ratio.id, { x: 0, y: 0, width: area.width, height: area.height }, FRAME_INSET)!;
      expect(frame.x).toBeGreaterThanOrEqual(FRAME_INSET - 1e-9);
      expect(frame.y).toBeGreaterThanOrEqual(FRAME_INSET - 1e-9);
      expect(frame.x + frame.width).toBeLessThanOrEqual(area.width - FRAME_INSET + 1e-9);
      expect(frame.y + frame.height).toBeLessThanOrEqual(area.height - FRAME_INSET + 1e-9);
    }
  });
});

describe('свободная область freeStageRect', () => {
  const sizes: Array<[number, number]> = [
    [320, 568],
    [390, 844],
    [844, 390],
    [820, 1180],
    [1920, 1080],
    [1180, 820],
    [568, 320],
  ];

  it('использует layoutInfo: ширина без правой панели, высота без нижней и верхнего резерва', () => {
    for (const [width, height] of sizes) {
      for (const reserveTop of [0, 40, 120, 400]) {
        const rect = freeStageRect(width, height, reserveTop);
        expect(rect.x).toBe(0);
        expect(rect.y).toBeGreaterThanOrEqual(0);
        expect(rect.width).toBeGreaterThan(0);
        expect(rect.height).toBeGreaterThan(0);
        expect(rect.width + (width - rect.width)).toBe(width);
        expect(rect.y + rect.height).toBeLessThanOrEqual(height);
        expect(rect.width).toBeGreaterThanOrEqual(1);
      }
    }
  });

  it('320×568: телефонная нижняя раскладка, 844×390 — боковая телефонная, 1920×1080 — боковая', () => {
    expect(freeStageRect(320, 568)).toEqual({ x: 0, y: 0, width: 320, height: 568 - (202 + 12 + 24) });
    const landscape = freeStageRect(844, 390);
    expect(landscape.width).toBe(844 - (300 + 14 + 22));
    expect(landscape.height).toBe(390);
    const desktop = freeStageRect(1920, 1080);
    expect(desktop.width).toBe(1920 - (332 + 14 + 22));
    expect(desktop.height).toBe(1080);
  });

  it('reserveTop зажимается до положительной свободной высоты, нечисловые значения дают 0', () => {
    const normal = freeStageRect(820, 1180, 0);
    const lifted = freeStageRect(820, 1180, 120);
    expect(lifted.y).toBe(120);
    expect(lifted.height).toBe(normal.height - 120);
    expect(lifted.width).toBe(normal.width);
    expect(freeStageRect(820, 1180, Number.NaN).y).toBe(0);
    expect(freeStageRect(820, 1180, -50).y).toBe(0);
    expect(freeStageRect(820, 1180, 5000).height).toBeGreaterThanOrEqual(1);
  });

  it('rectsEqual сравнивает геометрию по значению', () => {
    const a = { x: 0, y: 0, width: 10, height: 10 };
    expect(rectsEqual(a, { ...a })).toBe(true);
    expect(rectsEqual(a, { ...a, y: 1 })).toBe(false);
    expect(rectsEqual(a, null)).toBe(false);
    expect(rectsEqual(null, null)).toBe(true);
  });
});

describe('визир: measureSegment и подпись результата', () => {
  it('нулевой отрезок, нечисловые координаты и неположительная высота кадра → null', () => {
    expect(measureSegment({ x: 10, y: 20 }, { x: 10, y: 20 }, 100)).toBeNull();
    expect(measureSegment({ x: 10, y: 20 }, { x: 10, y: 20.0000000001 }, 100)).toBeNull();
    expect(measureSegment({ x: Number.NaN, y: 0 }, { x: 1, y: 1 }, 100)).toBeNull();
    expect(measureSegment({ x: 0, y: 0 }, { x: 1, y: Infinity }, 100)).toBeNull();
    for (const height of [0, -10, Number.NaN, Number.POSITIVE_INFINITY]) {
      expect(measureSegment({ x: 0, y: 0 }, { x: 10, y: 10 }, height)).toBeNull();
    }
  });

  it('вертикаль: угол 0°, отношение ширины к высоте 0; горизонталь: 90° и бесконечное отношение', () => {
    const vertical = measureSegment({ x: 10, y: 10 }, { x: 10, y: 110 }, 200)!;
    expect(vertical.lengthPx).toBeCloseTo(100, 9);
    expect(vertical.lengthPctOfFrameHeight).toBeCloseTo(50, 9);
    expect(vertical.angleFromVerticalDeg).toBeCloseTo(0, 9);
    expect(vertical.widthToHeight).toBe(0);
    expect(formatSegmentMeasure(vertical)).toBe('0° к вертикали · 50% высоты · 0,00:1');

    const horizontal = measureSegment({ x: 10, y: 50 }, { x: 110, y: 50 }, 200)!;
    expect(horizontal.lengthPx).toBeCloseTo(100, 9);
    expect(horizontal.angleFromVerticalDeg).toBeCloseTo(90, 9);
    expect(horizontal.widthToHeight).toBe(Number.POSITIVE_INFINITY);
    expect(formatSegmentMeasure(horizontal)).toBe('90° к вертикали · 50% высоты · ∞:1');
  });

  it('наклон 45° и египетский треугольник 3-4-5 дают точные угол, длину и отношение', () => {
    const diagonal = measureSegment({ x: 0, y: 0 }, { x: 100, y: 100 }, 100)!;
    expect(diagonal.angleFromVerticalDeg).toBeCloseTo(45, 9);
    expect(diagonal.lengthPx).toBeCloseTo(Math.SQRT2 * 100, 9);
    expect(diagonal.lengthPctOfFrameHeight).toBeCloseTo(Math.SQRT2 * 100, 9);
    expect(diagonal.widthToHeight).toBeCloseTo(1, 9);
    expect(formatSegmentMeasure(diagonal)).toBe('45° к вертикали · 141% высоты · 1,00:1');

    const sloped = measureSegment({ x: 100, y: 100 }, { x: 70, y: 60 }, 100)!;
    expect(sloped.lengthPx).toBeCloseTo(50, 9);
    expect(sloped.lengthPctOfFrameHeight).toBeCloseTo(50, 9);
    expect(sloped.angleFromVerticalDeg).toBeCloseTo((Math.atan2(30, 40) * 180) / Math.PI, 9);
    expect(sloped.widthToHeight).toBeCloseTo(0.75, 9);
    expect(formatSegmentMeasure(sloped)).toBe('37° к вертикали · 50% высоты · 0,75:1');
  });

  it('направление A→B не влияет на результат; отрицательные и большие координаты не ломают формулу', () => {
    const forward = measureSegment({ x: 0, y: 0 }, { x: 30, y: 40 }, 80)!;
    const backward = measureSegment({ x: 30, y: 40 }, { x: 0, y: 0 }, 80)!;
    expect(backward).toEqual(forward);
    expect(forward.angleFromVerticalDeg).toBeGreaterThanOrEqual(0);
    expect(forward.angleFromVerticalDeg).toBeLessThanOrEqual(90);
    const huge = measureSegment({ x: -1e6, y: -1e6 }, { x: 1e6, y: 1e6 + 1e5 }, 1e7)!;
    expect(Number.isFinite(huge.lengthPx)).toBe(true);
    expect(huge.angleFromVerticalDeg).toBeGreaterThan(0);
    expect(huge.angleFromVerticalDeg).toBeLessThan(90);
    expect(huge.lengthPctOfFrameHeight).toBeGreaterThan(0);
  });
});

describe('пипетка: форматирование пробы и светлота Rec. 709', () => {
  it('белый, чёрный, серый и основные цвета дают корректные HEX и светлоту', () => {
    const white = formatColorSample({ r: 255, g: 255, b: 255 })!;
    expect(white).toMatchObject({ hex: '#ffffff', gray: 1, lightnessPct: 100, text: '#ffffff · светлота 100%' });
    const black = formatColorSample({ r: 0, g: 0, b: 0 })!;
    expect(black).toMatchObject({ hex: '#000000', gray: 0, lightnessPct: 0, text: '#000000 · светлота 0%' });
    const gray = formatColorSample({ r: 128, g: 128, b: 128 })!;
    expect(gray.hex).toBe('#808080');
    expect(gray.lightnessPct).toBe(Math.round(grayLevel(128 / 255, 128 / 255, 128 / 255) * 100));
    expect(gray.lightnessPct).toBe(50);
  });

  it('Rec. 709: зелёный светлее красного, синий тёмный, красный не равен среднему каналов', () => {
    const red = formatColorSample({ r: 255, g: 0, b: 0 })!;
    const green = formatColorSample({ r: 0, g: 255, b: 0 })!;
    const blue = formatColorSample({ r: 0, g: 0, b: 255 })!;
    expect(red.hex).toBe('#ff0000');
    expect(green.hex).toBe('#00ff00');
    expect(blue.hex).toBe('#0000ff');
    expect(green.gray).toBeGreaterThan(red.gray);
    expect(red.gray).toBeGreaterThan(blue.gray);
    expect(blue.lightnessPct).toBeLessThan(40);
    // Светлота — это grayLevel из analysis.ts, а не среднее арифметическое каналов.
    expect(red.gray).toBeCloseTo(grayLevel(1, 0, 0), 12);
    expect(green.gray).toBeCloseTo(grayLevel(0, 1, 0), 12);
    expect(blue.gray).toBeCloseTo(grayLevel(0, 0, 1), 12);
    expect(red.lightnessPct).not.toBe(85);
    expect(red.text).toBe('#ff0000 · светлота 50%');
  });

  it('normalizeRgb зажимает каналы в 0–255, округляет и отклоняет NaN/бесконечность', () => {
    expect(normalizeRgb(-10, 300, 127.6)).toEqual({ r: 0, g: 255, b: 128 });
    expect(normalizeRgb(Number.NaN, 0, 0)).toBeNull();
    expect(normalizeRgb(0, Number.POSITIVE_INFINITY, 0)).toBeNull();
    expect(formatColorSample({ r: 0, g: Number.NaN, b: 0 })).toBeNull();
    expect(formatColorSample(null as never)).toBeNull();
    const sample = formatColorSample({ r: 154, g: 149, b: 140 })!;
    expect(sample.hex).toBe('#9a958c');
    expect(sample.gray).toBeCloseTo(grayLevel(154 / 255, 149 / 255, 140 / 255), 12);
    expect(sample.lightnessPct).toBe(Math.round(sample.gray * 100));
    expect(sample.text).toBe(`#9a958c · светлота ${sample.lightnessPct}%`);
  });
});

describe('фон вне WebGL: sampleStageBackground', () => {
  const stops = EXPORT_BACKGROUND.stops.map((stop) => {
    const value = Number.parseInt(stop.color.slice(1), 16);
    return { r: (value >> 16) & 0xff, g: (value >> 8) & 0xff, b: value & 0xff };
  });

  it('в центре эллипса даёт первый stop #a4a6a8', () => {
    expect(sampleStageBackground(960, 540, 1920, 1080, 50, 50)).toEqual({ r: 164, g: 166, b: 168 });
    expect(sampleStageBackground(160, 284, 320, 568, 50, 50)).toEqual({ r: 164, g: 166, b: 168 });
  });

  it('на границе промежуточных stop-ов интерполирует цвета CSS-градиента', () => {
    // Точка на расстоянии 0.38 радиуса по горизонтали от центра (50%, 50%).
    const width = 1000;
    const height = 600;
    const x = 500 + width * 1.12 * 0.38;
    expect(sampleStageBackground(x, 300, width, height, 50, 50)).toEqual({ r: 144, g: 146, b: 148 });
    const x74 = 500 + width * 1.12 * 0.74;
    expect(sampleStageBackground(x74, 300, width, height, 50, 50)).toEqual({ r: 120, g: 122, b: 125 });
  });

  it('в углах экрана интерполирует по stop-ам, а за пределами эллипса возвращает последний stop #6a6c6f', () => {
    // Нормированное расстояние угла: sqrt((0.5/1.12)² + (0.5/1.06)²) ≈ 0.649 —
    // между stop 38% (#909294) и 74% (#787a7d), поэтому угол не чёрный и не крайний.
    expect(sampleStageBackground(0, 0, 1000, 600, 50, 50)).toEqual({ r: 126, g: 128, b: 131 });
    expect(sampleStageBackground(999, 599, 1000, 600, 50, 50)).toEqual({ r: 126, g: 128, b: 131 });
    expect(sampleStageBackground(5000, 5000, 1000, 600, 50, 50)).toEqual({ r: 106, g: 108, b: 111 });
  });

  it('цвет в любой точке лежит в диапазоне цветов EXPORT_BACKGROUND.stops (включая центр head)', () => {
    const min = { r: Math.min(...stops.map((c) => c.r)), g: Math.min(...stops.map((c) => c.g)), b: Math.min(...stops.map((c) => c.b)) };
    const max = { r: Math.max(...stops.map((c) => c.r)), g: Math.max(...stops.map((c) => c.g)), b: Math.max(...stops.map((c) => c.b)) };
    for (const cx of [50, 30, 65.593]) {
      for (const cy of [38, 50, 70]) {
        for (const [x, y] of [[0, 0], [160, 284], [319, 0], [10, 560], [160, 0], [300, 500], [500, 900]]) {
          const color = sampleStageBackground(x, y, 320, 568, cx, cy);
          for (const channel of ['r', 'g', 'b'] as const) {
            expect(Number.isInteger(color[channel])).toBe(true);
            expect(color[channel]).toBeGreaterThanOrEqual(min[channel]);
            expect(color[channel]).toBeLessThanOrEqual(max[channel]);
          }
        }
      }
    }
  });

  it('некорректные размеры и координаты не бросают исключение и дают первый stop', () => {
    expect(sampleStageBackground(0, 0, 0, 100, 50, 50)).toEqual({ r: 164, g: 166, b: 168 });
    expect(sampleStageBackground(Number.NaN, 0, 100, 100, 50, 50)).toEqual({ r: 164, g: 166, b: 168 });
  });
});

describe('png в режиме силуэта: светлое нейтральное поле', () => {
  it('константа фона совпадает с CSS-цветом data-silhouette и контрастирует с тёмной моделью', async () => {
    const fs = await import('node:fs');
    const path = await import('node:path');
    const { fileURLToPath } = await import('node:url');
    const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
    const css = fs.readFileSync(path.resolve(root, 'src', 'style.css'), 'utf8');
    expect(css).toContain(`.app[data-silhouette="true"] {\n  background: ${SILHOUETTE_BACKGROUND_COLOR};`);
    const bg = Number.parseInt(SILHOUETTE_BACKGROUND_COLOR.slice(1), 16);
    const background = { r: (bg >> 16) & 0xff, g: (bg >> 8) & 0xff, b: bg & 0xff };
    const bgSample = formatColorSample(background)!;
    const modelSample = formatColorSample({ r: 0x23, g: 0x27, b: 0x2c })!;
    // Контраст светлого поля и тёмного матового силуэта по WCAG — не ниже 7:1.
    const luminance = (sample: { r: number; g: number; b: number }) => {
      const lin = (v: number) => {
        const c = v / 255;
        return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
      };
      return 0.2126 * lin(sample.r) + 0.7152 * lin(sample.g) + 0.0722 * lin(sample.b);
    };
    const l1 = luminance(background);
    const l2 = luminance(modelSample);
    expect((Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05)).toBeGreaterThan(7);
    expect(bgSample.lightnessPct).toBeGreaterThan(80);
  });

  it('composeExportCanvas с вариантом silhouette заливает светлое поле и рисует сцену поверх', () => {
    const calls: string[] = [];
    const fakeContext = {
      fillStyle: '',
      fillRect: (...args: unknown[]) => calls.push(`fillRect:${args.join(',')}:${fakeContext.fillStyle}`),
      drawImage: (...args: unknown[]) => calls.push(`drawImage:${args.length}`),
      save: () => undefined,
      restore: () => undefined,
      translate: () => undefined,
      scale: () => undefined,
      createRadialGradient: () => ({ addColorStop: () => undefined }),
    };
    const previousDocument = globalThis.document;
    const fakeCanvas = { width: 100, height: 80, toDataURL: () => '' };
    (globalThis as { document?: unknown }).document = {
      createElement: () => ({
        width: 0,
        height: 0,
        getContext: () => fakeContext,
      }),
    };
    try {
      const sceneCanvas = fakeCanvas as unknown as HTMLCanvasElement;
      const placement = { centerXPercent: 50, centerYPercent: 50, radiusXPercent: 112, radiusYPercent: 106 };
      composeExportCanvas(sceneCanvas, placement, 'silhouette');
      expect(calls).toEqual([`fillRect:0,0,100,80:${SILHOUETTE_BACKGROUND_COLOR}`, 'drawImage:5']);
      calls.length = 0;
      composeExportCanvas(sceneCanvas, placement);
      expect(calls.some((call) => call.startsWith('createRadialGradient') === false && call.startsWith('fillRect:'))).toBe(true);
      expect(calls[calls.length - 1]).toBe('drawImage:5');
      // Без конечного размещения обычный фон не собирается.
      calls.length = 0;
      expect(() =>
        composeExportCanvas(sceneCanvas, { centerXPercent: Number.NaN, centerYPercent: 50, radiusXPercent: 112, radiusYPercent: 106 }),
      ).toThrow();
      expect(calls).toEqual([]);
    } finally {
      if (previousDocument === undefined) delete (globalThis as { document?: unknown }).document;
      else (globalThis as { document?: unknown }).document = previousDocument;
    }
  });
});

describe('состояние v8: композиция, миграции и строгая проверка', () => {
  function v7Snapshot(): Record<string, unknown> {
    return {
      version: 7,
      yaw: 48,
      pitch: 5,
      zoom: 1.37,
      panX: 0.2,
      panY: -0.1,
      azimuth: 100,
      elevation: 20,
      primaryLight: { enabled: true, intensity: 135, color: '#AABBCC', type: 'bulb', modifier: 'octabox' },
      secondLight: { enabled: true, intensity: 70, color: 'cool', azimuth: 210, elevation: -15, type: 'sun', modifier: 'none' },
      thirdLight: { enabled: false, intensity: 40, color: 'warm', azimuth: 240, elevation: 8, type: 'spot', modifier: 'beauty' },
      subject: 'david',
      backdrop: { id: 'paper', color: '#ECE5D8' },
      surface: { id: 'marble', color: '#34373C' },
      hasRotated: true,
      analysis: { mode: 'tones5', threshold: 63, squint: 35, mirrored: true },
    };
  }

  it('STATE_VERSION = 8; в состоянии по умолчанию ключи заканчиваются на hasRotated, analysis, composition', () => {
    expect(STATE_VERSION).toBe(8);
    const state = createDefaultState();
    expect(state.version).toBe(8);
    expect(state.composition).toEqual(DEFAULT_COMPOSITION);
    expect(Object.keys(state).slice(-3)).toEqual(['hasRotated', 'analysis', 'composition']);
    const json = JSON.stringify(state);
    expect(Object.keys(JSON.parse(json)).slice(-3)).toEqual(['hasRotated', 'analysis', 'composition']);
    for (const transient of ['panel', 'activeTool', 'sighting', 'sample', 'compositionTab', 'readout']) {
      expect(json).not.toContain(transient);
    }
  });

  it('v7 → v8: все поля v7 сохраняются без потерь, композиция дописывается исходной', () => {
    const legacy = v7Snapshot();
    const migrated = parseSceneState(JSON.stringify(legacy));
    expect(migrated).not.toBeNull();
    expect(migrated).toEqual({
      ...legacy,
      version: 8,
      primaryLight: { ...(legacy.primaryLight as object), color: '#aabbcc' },
      backdrop: { id: 'paper', color: '#ece5d8' },
      surface: { id: 'marble', color: '#34373c' },
      composition: DEFAULT_COMPOSITION,
    });
    expect(migrated?.analysis).toEqual({ mode: 'tones5', threshold: 63, squint: 35, mirrored: true });
    expect(migrated?.thirdLight?.color).toBe('warm');
    expect(validateState(migrated)).toEqual(migrated);
    expect(JSON.stringify(migrated)).toBe(JSON.stringify(validateState(JSON.parse(JSON.stringify(migrated)))));
  });

  it('v7 с отсутствующим или битым полем целиком отклоняется (null), а не получает тихую подмену', () => {
    const base = v7Snapshot();
    const broken: Array<Record<string, unknown>> = [
      { ...base, analysis: undefined },
      { ...base, analysis: { mode: 'original', threshold: 150, squint: 0, mirrored: false } },
      { ...base, analysis: { mode: 'tones2', threshold: 50, squint: 0, mirrored: 'no' } },
      { ...base, thirdLight: undefined },
      { ...base, backdrop: { id: 'no_such', color: '#ece5d8' } },
      { ...base, surface: { id: 'marble', color: '#zzzzzz' } },
      { ...base, subject: 'houdon_unknown' },
      { ...base, zoom: 99 },
      { ...base, yaw: Number.NaN },
      { ...base, hasRotated: 'yes' },
    ];
    for (const candidate of broken) {
      expect(parseSceneState(JSON.stringify(candidate))).toBeNull();
    }
    const { thirdLight: _third, ...withoutThird } = base;
    void _third;
    expect(parseSceneState(JSON.stringify(withoutThird))).toBeNull();
    // Композиция в самом снимке v7 не обязательна: даже битое поле перезаписывается дефолтом миграции.
    const withJunk = { ...base, composition: { guide: 'junk' } };
    expect(parseSceneState(JSON.stringify(withJunk))?.composition).toEqual(DEFAULT_COMPOSITION);
  });

  it('v8 без composition или с битым composition отклоняется', () => {
    const state = createDefaultState();
    const { composition: _composition, ...without } = state;
    void _composition;
    expect(validateState(without)).toBeNull();
    expect(parseSceneState(JSON.stringify(without))).toBeNull();
    for (const bad of [
      undefined,
      null,
      [],
      {},
      { ...DEFAULT_COMPOSITION, guide: 'rule-of-thirds' },
      { ...DEFAULT_COMPOSITION, frame: '3:2' },
      { ...DEFAULT_COMPOSITION, silhouette: 'false' },
      { ...DEFAULT_COMPOSITION, silhouette: 0 },
      { guide: 'thirds', frame: 'free' },
    ]) {
      expect(validateState({ ...state, composition: bad })).toBeNull();
      expect(parseSceneState(JSON.stringify({ ...state, composition: bad }))).toBeNull();
    }
    const valid = {
      ...state,
      composition: { guide: 'diagonals', frame: '2:3', silhouette: true },
    };
    expect(validateState(valid)).toEqual(valid);
    expect(parseSceneState(JSON.stringify(valid))).toEqual(valid);
  });

  it('старые снимки v1–v6 мигрируют в v8 с исходной композицией и сохранёнными полями', () => {
    const v1 = parseSceneState(
      JSON.stringify({ version: 1, yaw: 48, pitch: 5, zoom: 1.37, azimuth: 100, elevation: 20, hasRotated: true }),
    );
    expect(v1).toMatchObject({ version: 8, yaw: 48, azimuth: 100, composition: DEFAULT_COMPOSITION });
    const v4 = parseSceneState(
      JSON.stringify({
        version: 4,
        yaw: 48,
        pitch: 5,
        zoom: 1.37,
        panX: 0.2,
        panY: -0.1,
        azimuth: 100,
        elevation: 20,
        primaryLight: { enabled: false, intensity: 85, color: 'warm' },
        secondLight: { enabled: true, intensity: 70, color: 'cool', azimuth: 210, elevation: -15 },
        subject: 'david',
        hasRotated: true,
      }),
    );
    expect(v4).toMatchObject({ version: 8, subject: 'david', thirdLight: null, backdrop: null, surface: null });
    expect(v4?.composition).toEqual(DEFAULT_COMPOSITION);
    expect(v4?.analysis).toEqual({ mode: 'original', threshold: 50, squint: 0, mirrored: false });
    const v6 = parseSceneState(
      JSON.stringify({
        version: 6,
        yaw: 26,
        pitch: -3,
        zoom: 1,
        panX: 0,
        panY: 0,
        azimuth: 322,
        elevation: 36,
        primaryLight: { enabled: true, intensity: 100, color: 'white', type: 'sun', modifier: 'softbox' },
        secondLight: null,
        thirdLight: null,
        subject: 'apple',
        backdrop: { id: 'paper', color: '#ece5d8' },
        surface: null,
        hasRotated: false,
      }),
    );
    expect(v6).toMatchObject({ version: 8, subject: 'apple', composition: DEFAULT_COMPOSITION });
    expect(v6?.analysis).toEqual({ mode: 'original', threshold: 50, squint: 0, mirrored: false });
  });
});

describe('фабрики композиции: неизменность и сброс', () => {
  function sampleState(): SceneState {
    let state = createDefaultState();
    state = withRotation(withBackdrop(state, 'paper'), 30, 5);
    state = withLightColor(state, 'primary', '#A1B2C3');
    state = withAnalysisMode(state, 'tones3');
    return state;
  }

  it('withCompositionGuide: меняет только guide, повтор и чужие значения возвращают тот же объект', () => {
    const base = sampleState();
    const next = withCompositionGuide(base, 'thirds');
    expect(next).not.toBe(base);
    expect(next.composition).toEqual({ guide: 'thirds', frame: 'free', silhouette: false });
    expect(next.composition).not.toBe(base.composition);
    expect(base.composition).toEqual(DEFAULT_COMPOSITION);
    expect(withCompositionGuide(next, 'thirds')).toBe(next);
    for (const bad of ['rule', '', 'Thirds', 0, null, undefined, ['thirds'], {}]) {
      expect(withCompositionGuide(next, bad as never)).toBe(next);
    }
    expect(withCompositionGuide(next, 'grid').analysis).toEqual(base.analysis);
    expect(withCompositionGuide(next, 'grid').yaw).toBe(base.yaw);
  });

  it('withCompositionFrame: меняет только frame, повтор/free/чужие форматы не создают объект', () => {
    const base = withCompositionGuide(sampleState(), 'golden');
    const framed = withCompositionFrame(base, '16:9');
    expect(framed.composition).toEqual({ guide: 'golden', frame: '16:9', silhouette: false });
    expect(base.composition.frame).toBe('free');
    expect(withCompositionFrame(framed, '16:9')).toBe(framed);
    for (const bad of ['3:2', '9:16', '', null, undefined, 16, ['16:9'], {}]) {
      expect(withCompositionFrame(framed, bad as never)).toBe(framed);
    }
    const free = withCompositionFrame(framed, 'free');
    expect(free.composition).toEqual({ guide: 'golden', frame: 'free', silhouette: false });
    expect(withCompositionFrame(free, 'free')).toBe(free);
  });

  it('withCompositionSilhouette: только boolean, повтор возвращает тот же объект', () => {
    const base = sampleState();
    const on = withCompositionSilhouette(base, true);
    expect(on.composition).toEqual({ guide: 'none', frame: 'free', silhouette: true });
    expect(base.composition.silhouette).toBe(false);
    expect(withCompositionSilhouette(on, true)).toBe(on);
    for (const bad of [1, 0, 'true', null, undefined, {}, []]) {
      expect(withCompositionSilhouette(on, bad as never)).toBe(on);
    }
    expect(withCompositionSilhouette(on, false).composition).toEqual(DEFAULT_COMPOSITION);
  });

  it('withCompositionReset возвращает исходные настройки, а в исходном состоянии — тот же объект', () => {
    const clean = createDefaultState();
    expect(withCompositionReset(clean)).toBe(clean);
    const changed = withCompositionSilhouette(withCompositionFrame(withCompositionGuide(clean, 'diagonals'), '4:5'), true);
    const reset = withCompositionReset(changed);
    expect(reset).not.toBe(changed);
    expect(reset.composition).toEqual(DEFAULT_COMPOSITION);
    expect(reset.composition).not.toBe(changed.composition);
    // Остальные настройки сцены сброс композиции не трогает.
    expect(reset.analysis).toEqual(clean.analysis);
    expect(reset.primaryLight).toEqual(clean.primaryLight);
    expect(reset.hasRotated).toBe(clean.hasRotated);
    expect(reset.version).toBe(8);
  });
});

describe('история и отмена композиции', () => {
  it('sceneValuesEqual и sceneValues видят все три поля композиции', () => {
    const base = createDefaultState();
    const variants = [
      withCompositionGuide(base, 'thirds'),
      withCompositionFrame(base, '1:1'),
      withCompositionSilhouette(base, true),
    ];
    for (const variant of variants) {
      expect(sceneValuesEqual(base, variant)).toBe(false);
      expect(sceneValuesEqual(variant, { ...variant, hasRotated: !variant.hasRotated })).toBe(true);
    }
    const values = sceneValues(variants[0]);
    expect(values).not.toHaveProperty('hasRotated');
    expect(values.composition).toEqual({ guide: 'thirds', frame: 'free', silhouette: false });
  });

  it('копия значений независима: мутация снимка не меняет исходное состояние', () => {
    const state = withCompositionSilhouette(createDefaultState(), true);
    const values = sceneValues(state);
    values.composition.guide = 'grid';
    values.composition.silhouette = false;
    expect(state.composition).toEqual({ guide: 'none', frame: 'free', silhouette: true });
    const copy = withSceneValues(createDefaultState(), values);
    expect(copy.composition).toEqual({ guide: 'grid', frame: 'free', silhouette: false });
    expect(copy.hasRotated).toBe(createDefaultState().hasRotated);
  });

  it('withSceneValues сохраняет порядок ключей v8 (...hasRotated, analysis, composition)', () => {
    const state = withRotation(withCompositionGuide(createDefaultState(), 'grid'), 20, 3);
    const copied = withSceneValues(createDefaultState(), sceneValues(state));
    expect(Object.keys(copied)).toEqual(Object.keys(createDefaultState()));
    expect(JSON.stringify(copied)).toBe(JSON.stringify({ ...state, hasRotated: false }));
    expect(validateState(copied)).toEqual(copied);
  });

  it('Undo шага композиции возвращает прежние guide/frame/silhouette и не откатывает hasRotated', () => {
    const history = new SceneHistory();
    let state = withRotation(createDefaultState(), 12, 4); // hasRotated не выставляется withRotation
    const first = withCompositionGuide(state, 'thirds');
    expect(history.commit(state, first)).toBe(true);
    state = first;
    const second = withCompositionFrame(state, '2:3');
    expect(history.commit(state, second)).toBe(true);
    state = second;
    const third = withCompositionSilhouette(state, true);
    expect(history.commit(state, third)).toBe(true);
    state = third;
    // Повторный клик по активному значению — не шаг истории.
    expect(history.commit(state, withCompositionGuide(state, 'thirds'))).toBe(false);
    expect(history.size).toBe(3);

    const rotatedCurrent = withRotation(state, 30, 0);
    expect(rotatedCurrent.yaw).not.toBe(state.yaw);
    const afterFirstUndo = history.undo(rotatedCurrent)!;
    expect(afterFirstUndo.composition).toEqual({ guide: 'thirds', frame: '2:3', silhouette: false });
    expect(afterFirstUndo.hasRotated).toBe(false);
    expect(afterFirstUndo.yaw).toBe(state.yaw);
    const afterSecondUndo = history.undo(afterFirstUndo)!;
    expect(afterSecondUndo.composition).toEqual({ guide: 'thirds', frame: 'free', silhouette: false });
    const afterThirdUndo = history.undo(afterSecondUndo)!;
    expect(afterThirdUndo.composition).toEqual(DEFAULT_COMPOSITION);
    expect(history.undo(afterThirdUndo)).toBeNull();
    expect(history.canUndo).toBe(false);
  });

  it('сброс композиции — один шаг истории, повторный сброс шага не создаёт', () => {
    const history = new SceneHistory();
    const base = withRotation(createDefaultState(), 10, 2);
    const changed = withCompositionSilhouette(withCompositionFrame(withCompositionGuide(base, 'golden'), '4:5'), true);
    expect(history.commit(base, changed)).toBe(true);
    const reset = withCompositionReset(changed);
    expect(history.commit(changed, reset)).toBe(true);
    expect(withCompositionReset(reset)).toBe(reset);
    expect(history.commit(reset, withCompositionReset(reset))).toBe(false);
    expect(history.size).toBe(2);
    const back = history.undo(reset)!;
    expect(back.composition).toEqual({ guide: 'golden', frame: '4:5', silhouette: true });
  });
});

describe('D-08: профиль мишеней анализа и пиксельный бюджет', () => {
  it('half-float включается только при подтверждённой поддержке; fallback — 8 бит без MSAA', () => {
    expect(resolveAnalysisTargetProfile(true, 8, DESKTOP_QUALITY)).toEqual({ halfFloat: true, samples: 4 });
    expect(resolveAnalysisTargetProfile(true, 4, DESKTOP_QUALITY)).toEqual({ halfFloat: true, samples: 4 });
    expect(resolveAnalysisTargetProfile(true, 2, DESKTOP_QUALITY)).toEqual({ halfFloat: true, samples: 0 });
    expect(resolveAnalysisTargetProfile(true, 8, TOUCH_QUALITY)).toEqual({ halfFloat: true, samples: 0 });
    expect(resolveAnalysisTargetProfile(false, 8, DESKTOP_QUALITY)).toEqual({ halfFloat: false, samples: 0 });
    expect(resolveAnalysisTargetProfile(false, 0, TOUCH_QUALITY)).toEqual({ halfFloat: false, samples: 0 });
    expect(resolveAnalysisTargetProfile(true, Number.NaN, DESKTOP_QUALITY)).toEqual({ halfFloat: true, samples: 0 });
  });

  it('обычные размеры (включая PNG 2368×2368 и 3840×2160) не меняются, гигантский буфер вписывается в бюджет', () => {
    expect(fitAnalysisTargetSize(3840, 2160)).toEqual({ width: 3840, height: 2160 });
    expect(fitAnalysisTargetSize(2368, 2368)).toEqual({ width: 2368, height: 2368 });
    expect(fitAnalysisTargetSize(1600, 1200)).toEqual({ width: 1600, height: 1200 });
    const capped = fitAnalysisTargetSize(7680, 4320);
    expect(capped.width * capped.height).toBeLessThanOrEqual(ANALYSIS_TARGET_MAX_PIXELS);
    expect(capped.width * capped.height).toBeGreaterThan(ANALYSIS_TARGET_MAX_PIXELS * 0.98);
    expect(capped.width / capped.height).toBeCloseTo(7680 / 4320, 2);
    expect(Number.isInteger(capped.width) && Number.isInteger(capped.height)).toBe(true);
    const odd = fitAnalysisTargetSize(10000, 100, 1_000_000);
    expect(odd.width).toBeGreaterThanOrEqual(1);
    expect(odd.height).toBeGreaterThanOrEqual(1);
    expect(odd.width * odd.height).toBeLessThanOrEqual(1_000_000);
    expect(fitAnalysisTargetSize(0, 0)).toEqual({ width: 1, height: 1 });
  });
});

describe('кнопки кадрирования «По центру» и «Сброс масштаба»', () => {
  const viewState = (panX: number, panY: number, zoom: number): SceneState => ({
    ...createDefaultState(),
    panX,
    panY,
    zoom,
  });

  it('в исходном кадре обе кнопки неактивны', () => {
    expect(viewControlsDisabled(viewState(0, 0, 1))).toEqual({
      centerDisabled: true,
      zoomResetDisabled: true,
    });
  });

  it('«По центру» активна при любом ненулевом сдвиге и любом масштабе', () => {
    for (const zoom of [0.55, 1, 1.4, 1.9]) {
      expect(viewControlsDisabled(viewState(0.01, 0, zoom))).toEqual({
        centerDisabled: false,
        zoomResetDisabled: zoom === 1,
      });
      expect(viewControlsDisabled(viewState(0, -0.01, zoom))).toEqual({
        centerDisabled: false,
        zoomResetDisabled: zoom === 1,
      });
      expect(viewControlsDisabled(viewState(-2, 3, zoom)).centerDisabled).toBe(false);
    }
  });

  it('«Сброс масштаба» активна при приближении и уменьшении, даже если кадр в центре', () => {
    expect(viewControlsDisabled(viewState(0, 0, 0.55))).toEqual({
      centerDisabled: true,
      zoomResetDisabled: false,
    });
    expect(viewControlsDisabled(viewState(0, 0, 1.9))).toEqual({
      centerDisabled: true,
      zoomResetDisabled: false,
    });
    expect(viewControlsDisabled(viewState(-1.5, 2.25, 1.9))).toEqual({
      centerDisabled: false,
      zoomResetDisabled: false,
    });
  });

  it('предикат не зависит от ракурса, света и настроек композиции', () => {
    const base = viewState(1.25, -0.5, 1.6);
    const changed: SceneState = {
      ...base,
      yaw: 123,
      pitch: 18,
      azimuth: 42,
      elevation: 60,
      hasRotated: true,
      analysis: { ...base.analysis, mirrored: true, mode: 'tones5' },
      composition: { ...base.composition, guide: 'thirds', frame: '4:5', silhouette: true },
    };
    expect(viewControlsDisabled(changed)).toEqual(viewControlsDisabled(base));
  });

  it('после «По центру» гаснет только эта кнопка, после «Сброса масштаба» — только та', () => {
    const before = viewState(-2.25, 1.5, 1.9);
    expect(viewControlsDisabled(before)).toEqual({ centerDisabled: false, zoomResetDisabled: false });
    const centered = { ...before, panX: 0, panY: 0 };
    expect(viewControlsDisabled(centered)).toEqual({ centerDisabled: true, zoomResetDisabled: false });
    const reset = { ...before, zoom: 1 };
    expect(viewControlsDisabled(reset)).toEqual({ centerDisabled: false, zoomResetDisabled: true });
    const both = { ...before, panX: 0, panY: 0, zoom: 1 };
    expect(viewControlsDisabled(both)).toEqual({ centerDisabled: true, zoomResetDisabled: true });
  });
});
