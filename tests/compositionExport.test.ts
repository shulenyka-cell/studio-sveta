import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import {
  FRAME_FORMATS,
  FRAME_INSET,
  fitFrameRect,
  formatSegmentMeasure,
  freeStageRect,
  guideSegments,
  measureSegment,
  type FrameFormat,
  type GuideId,
  type Rect,
} from '../src/composition';
import { drawStudyOverlay, type StudySighting } from '../src/compositionExport';
import { computeFrame } from '../src/framing';
import { PHOTO_RATIOS, freePngSize } from '../src/photoExport';

interface StrokeRecord {
  points: Array<[number, number]>;
  arc: { x: number; y: number; r: number } | null;
  color: string;
  width: number;
  cap: string;
  fill: string;
}

interface FillRecord {
  arc: { x: number; y: number; r: number };
  color: string;
}

interface TextRecord {
  kind: 'fillText' | 'strokeText';
  text: string;
  x: number;
  y: number;
  color: string;
  width: number;
  font: string;
  align: string;
  baseline: string;
}

/** Записывающий 2D-контекст: запоминает штрихи, заливки кругов и подписи. */
function recordingContext() {
  const strokes: StrokeRecord[] = [];
  const fills: FillRecord[] = [];
  const texts: TextRecord[] = [];
  const state = {
    strokeStyle: '',
    fillStyle: '',
    lineWidth: 1,
    lineCap: 'butt',
    lineJoin: 'miter',
    font: '',
    textAlign: 'start',
    textBaseline: 'alphabetic',
  };
  let stack: Array<typeof state> = [];
  let points: Array<[number, number]> = [];
  let arc: { x: number; y: number; r: number } | null = null;
  const snapshot = () => ({
    points: points.map((point) => [point[0], point[1]] as [number, number]),
    arc: arc ? { ...arc } : null,
    color: state.strokeStyle,
    width: state.lineWidth,
    cap: state.lineCap,
    fill: state.fillStyle,
  });
  const context = {
    get strokeStyle() {
      return state.strokeStyle;
    },
    set strokeStyle(value: string) {
      state.strokeStyle = value;
    },
    get fillStyle() {
      return state.fillStyle;
    },
    set fillStyle(value: string) {
      state.fillStyle = value;
    },
    get lineWidth() {
      return state.lineWidth;
    },
    set lineWidth(value: number) {
      state.lineWidth = value;
    },
    get lineCap() {
      return state.lineCap;
    },
    set lineCap(value: string) {
      state.lineCap = value;
    },
    get lineJoin() {
      return state.lineJoin;
    },
    set lineJoin(value: string) {
      state.lineJoin = value;
    },
    get font() {
      return state.font;
    },
    set font(value: string) {
      state.font = value;
    },
    get textAlign() {
      return state.textAlign;
    },
    set textAlign(value: string) {
      state.textAlign = value;
    },
    get textBaseline() {
      return state.textBaseline;
    },
    set textBaseline(value: string) {
      state.textBaseline = value;
    },
    save() {
      stack.push({ ...state });
    },
    restore() {
      const previous = stack.pop();
      if (previous) Object.assign(state, previous);
    },
    beginPath() {
      points = [];
      arc = null;
    },
    moveTo(x: number, y: number) {
      points.push([x, y]);
    },
    lineTo(x: number, y: number) {
      points.push([x, y]);
    },
    arc(x: number, y: number, r: number) {
      arc = { x, y, r };
    },
    stroke() {
      strokes.push(snapshot());
    },
    fill() {
      if (arc) fills.push({ arc: { ...arc }, color: state.fillStyle });
    },
    strokeText(text: string, x: number, y: number) {
      texts.push({
        kind: 'strokeText',
        text,
        x,
        y,
        color: state.strokeStyle,
        width: state.lineWidth,
        font: state.font,
        align: state.textAlign,
        baseline: state.textBaseline,
      });
    },
    fillText(text: string, x: number, y: number) {
      texts.push({
        kind: 'fillText',
        text,
        x,
        y,
        color: state.fillStyle,
        width: state.lineWidth,
        font: state.font,
        align: state.textAlign,
        baseline: state.textBaseline,
      });
    },
    measureText(text: string) {
      return { width: text.length * 7 };
    },
    depth: () => stack.length,
  };
  return {
    context: context as unknown as CanvasRenderingContext2D,
    raw: context,
    strokes,
    fills,
    texts,
  };
}

function linesOnly(strokes: StrokeRecord[]): StrokeRecord[] {
  return strokes.filter((stroke) => stroke.arc === null && stroke.points.length === 2);
}

function circlesOnly(strokes: StrokeRecord[]): StrokeRecord[] {
  return strokes.filter((stroke) => stroke.arc !== null);
}

describe('учебный оверлей: направляющие считаются от кадра PNG', () => {
  const PNG = { pngW: 1572, pngH: 2358 };
  const GUIDES: GuideId[] = ['thirds', 'golden', 'diagonals', 'grid'];

  it('каждый отрезок guideSegments(guide, 0…pngW×0…pngH) нарисован парой подложка+штрих', () => {
    for (const guide of GUIDES) {
      for (const scale of [2, 3, 4.5]) {
        const { context, raw, strokes } = recordingContext();
        drawStudyOverlay(context, { guide, ...PNG, scale, sighting: null });
        const lines = linesOnly(strokes);
        const expected = guideSegments(guide, { x: 0, y: 0, width: PNG.pngW, height: PNG.pngH });
        expect(lines.length, `${guide} ×${scale}`).toBe(expected.length * 2);
        expected.forEach((segment, index) => {
          const underlay = lines[index * 2];
          const line = lines[index * 2 + 1];
          for (const stroke of [underlay, line]) {
            expect(stroke.points[0][0]).toBeCloseTo(segment.a.x, 9);
            expect(stroke.points[0][1]).toBeCloseTo(segment.a.y, 9);
            expect(stroke.points[1][0]).toBeCloseTo(segment.b.x, 9);
            expect(stroke.points[1][1]).toBeCloseTo(segment.b.y, 9);
            expect(stroke.cap).toBe('butt');
          }
          const emphasis = segment.emphasis === true;
          expect(underlay.color).toBe(emphasis ? 'rgba(8, 12, 17, 0.6)' : 'rgba(8, 12, 17, 0.55)');
          expect(underlay.width).toBeCloseTo((emphasis ? 3.8 : 3.6) * scale, 9);
          expect(line.color).toBe(emphasis ? '#8fd8fb' : 'rgba(244, 250, 255, 0.86)');
          expect(line.width).toBeCloseTo((emphasis ? 1.35 : 1.15) * scale, 9);
        });
        expect(raw.depth()).toBe(0);
      }
    }
  });

  it('доли направляющих — от PNG: трети 1/3 и 2/3, золото 0.382/0.618, сетка 6×4', () => {
    const { context, strokes } = recordingContext();
    drawStudyOverlay(context, { guide: 'thirds', ...PNG, scale: 1 });
    const thirds = linesOnly(strokes).filter((_, index) => index % 2 === 1);
    expect(thirds[0].points[0][0] / PNG.pngW).toBeCloseTo(1 / 3, 9);
    expect(thirds[1].points[0][0] / PNG.pngW).toBeCloseTo(2 / 3, 9);
    expect(thirds[2].points[0][1] / PNG.pngH).toBeCloseTo(1 / 3, 9);
    expect(thirds[3].points[0][1] / PNG.pngH).toBeCloseTo(2 / 3, 9);

    const golden = recordingContext();
    drawStudyOverlay(golden.context, { guide: 'golden', ...PNG, scale: 1 });
    const goldenLines = linesOnly(golden.strokes).filter((_, index) => index % 2 === 1);
    expect(goldenLines[0].points[0][0] / PNG.pngW).toBeCloseTo(0.3819660112501051, 9);
    expect(goldenLines[1].points[0][0] / PNG.pngW).toBeCloseTo(0.6180339887498949, 9);
    expect(goldenLines[2].points[0][1] / PNG.pngH).toBeCloseTo(0.3819660112501051, 9);
    expect(goldenLines[3].points[0][1] / PNG.pngH).toBeCloseTo(0.6180339887498949, 9);

    const grid = recordingContext();
    drawStudyOverlay(grid.context, { guide: 'grid', ...PNG, scale: 1 });
    const gridLines = linesOnly(grid.strokes).filter((_, index) => index % 2 === 1);
    expect(gridLines).toHaveLength(8);
    for (let column = 1; column <= 5; column += 1) {
      expect(gridLines[column - 1].points[0][0] / PNG.pngW).toBeCloseTo(column / 6, 9);
    }
    for (let row = 1; row <= 3; row += 1) {
      expect(gridLines[5 + row - 1].points[0][1] / PNG.pngH).toBeCloseTo(row / 4, 9);
    }
    // Центральные оси сетки — акцентные (третья вертикаль и вторая горизонталь).
    expect(gridLines[2].color).toBe('#8fd8fb');
    expect(gridLines[6].color).toBe('#8fd8fb');
    expect(gridLines[0].color).toBe('rgba(244, 250, 255, 0.86)');
  });

  it('диагонали идут из углов кадра PNG, а не окна', () => {
    const { context, strokes } = recordingContext();
    drawStudyOverlay(context, { guide: 'diagonals', ...PNG, scale: 1 });
    const lines = linesOnly(strokes).filter((_, index) => index % 2 === 1);
    expect(lines).toHaveLength(6);
    expect(lines[0].points).toEqual([
      [0, 0],
      [PNG.pngW, PNG.pngH],
    ]);
    expect(lines[1].points).toEqual([
      [PNG.pngW, 0],
      [0, PNG.pngH],
    ]);
  });

  it('«Нет» без визира не рисует ничего; размеры и масштаб обязаны быть конечными', () => {
    const empty = recordingContext();
    drawStudyOverlay(empty.context, { guide: 'none', ...PNG, scale: 1 });
    expect(empty.strokes).toEqual([]);
    expect(empty.texts).toEqual([]);
    expect(empty.raw.depth()).toBe(0);

    for (const bad of [
      { guide: 'thirds' as GuideId, pngW: 0, pngH: 100, scale: 1 },
      { guide: 'thirds' as GuideId, pngW: 100, pngH: Number.NaN, scale: 1 },
      { guide: 'thirds' as GuideId, pngW: 100, pngH: 100, scale: 0 },
      { guide: 'thirds' as GuideId, pngW: 100, pngH: 100, scale: Number.NaN },
    ]) {
      const badContext = recordingContext();
      drawStudyOverlay(badContext.context, { ...bad, sighting: null });
      expect(badContext.strokes).toEqual([]);
      expect(badContext.texts).toEqual([]);
    }
  });
});

describe('учебный оверлей: линия визира, концы и подпись замера', () => {
  const PNG = { pngW: 1572, pngH: 2358 };
  const scale = 3;
  const a = { x: 393, y: 300 };
  const b = { x: 786, y: 1200 };
  const measure = measureSegment(a, b, PNG.pngH)!;
  const sighting: StudySighting = { a, b, measure };

  it('рисует подложку и светлый штрих с круглыми концами точно по координатам PNG', () => {
    const { context, strokes } = recordingContext();
    drawStudyOverlay(context, { guide: 'none', ...PNG, scale, sighting });
    const lines = linesOnly(strokes);
    expect(lines).toHaveLength(2);
    expect(lines[0].points).toEqual([
      [a.x, a.y],
      [b.x, b.y],
    ]);
    expect(lines[0].color).toBe('rgba(7, 11, 16, 0.72)');
    expect(lines[0].width).toBeCloseTo(5 * scale, 9);
    expect(lines[0].cap).toBe('round');
    expect(lines[1].color).toBe('#f8fcff');
    expect(lines[1].width).toBeCloseTo(2 * scale, 9);
    expect(lines[1].cap).toBe('round');
  });

  it('концы отрезка: тёмный якорь со светлой обводкой и акцентная точка', () => {
    const { context, strokes, fills } = recordingContext();
    drawStudyOverlay(context, { guide: 'none', ...PNG, scale, sighting });
    const circles = circlesOnly(strokes);
    expect(circles).toHaveLength(4);
    for (const index of [0, 1]) {
      expect(circles[index].arc).toEqual({ x: [a, b][index].x, y: [a, b][index].y, r: 7 * scale });
      expect(circles[index].fill).toBe('#0f151c');
      expect(circles[index].color).toBe('#f8fcff');
      expect(circles[index].width).toBeCloseTo(1.6 * scale, 9);
    }
    for (const index of [2, 3]) {
      expect(circles[index].arc).toEqual({ x: [a, b][index - 2].x, y: [a, b][index - 2].y, r: 3.4 * scale });
      expect(circles[index].fill).toBe('#38bdf8');
      expect(circles[index].color).toBe('#0b1016');
      expect(circles[index].width).toBeCloseTo(1 * scale, 9);
    }
    expect(fills.map((fill) => fill.color)).toEqual(['#0f151c', '#0f151c', '#38bdf8', '#38bdf8']);
    expect(fills.map((fill) => fill.arc.r)).toEqual([7 * scale, 7 * scale, 3.4 * scale, 3.4 * scale]);
  });

  it('подпись — ровно formatSegmentMeasure(measure): обводка #0b1016, заливка #f8fcff, шрифт × scale', () => {
    const { context, raw, texts } = recordingContext();
    drawStudyOverlay(context, { guide: 'none', ...PNG, scale, sighting });
    const label = formatSegmentMeasure(measure);
    expect(label).toContain('% высоты');
    expect(texts.map((entry) => entry.kind)).toEqual(['strokeText', 'fillText']);
    for (const entry of texts) {
      expect(entry.text).toBe(label);
      expect(entry.x).toBeCloseTo((a.x + b.x) / 2, 9);
      // Подпись — под серединой отрезка, внутри кадра.
      expect(entry.y).toBeGreaterThan((a.y + b.y) / 2);
      expect(entry.y).toBeLessThanOrEqual(PNG.pngH);
      expect(entry.font).toContain(`${12 * scale}px`);
      expect(entry.font).toContain('700');
    }
    expect(texts[0].color).toBe('#0b1016');
    expect(texts[0].width).toBeCloseTo(3 * scale, 9);
    expect(texts[1].color).toBe('#f8fcff');
    expect(texts[1].align).toBe('center');
    expect(texts[1].baseline).toBe('middle');
    expect(raw.textAlign).toBe('start');
    expect(raw.textBaseline).toBe('alphabetic');
    expect(raw.depth()).toBe(0);
  });

  it('подпись у края кадра прижимается внутрь PNG, а не обрезается', () => {
    const edge: StudySighting = {
      a: { x: 10, y: 30 },
      b: { x: 1560, y: 30 },
      measure: measureSegment({ x: 10, y: 30 }, { x: 1560, y: 30 }, PNG.pngH)!,
    };
    const { context, texts } = recordingContext();
    drawStudyOverlay(context, { guide: 'none', ...PNG, scale, sighting: edge });
    const label = formatSegmentMeasure(edge.measure!);
    const half = (label.length * 7) / 2;
    for (const entry of texts) {
      expect(entry.x).toBeGreaterThanOrEqual(half);
      expect(entry.x).toBeLessThanOrEqual(PNG.pngW - half);
      expect(entry.y).toBeGreaterThanOrEqual(0);
      expect(entry.y).toBeLessThanOrEqual(PNG.pngH);
    }
  });

  it('зафиксированный угол (snapped) — акцентный штрих и светлые точки, как в SVG', () => {
    const { context, strokes, texts } = recordingContext();
    drawStudyOverlay(context, { guide: 'none', ...PNG, scale, sighting: { ...sighting, snapped: true } });
    const lines = linesOnly(strokes);
    expect(lines[0].color).toBe('rgba(7, 11, 16, 0.82)');
    expect(lines[0].width).toBeCloseTo(6 * scale, 9);
    expect(lines[1].color).toBe('#7ddcff');
    expect(lines[1].width).toBeCloseTo(2.4 * scale, 9);
    const circles = circlesOnly(strokes);
    expect(circles[0].fill).toBe('#f8fcff');
    expect(circles[0].color).toBe('#38bdf8');
    expect(circles[0].width).toBeCloseTo(1.8 * scale, 9);
    expect(circles[2].fill).toBe('#f8fcff');
    expect(circles[2].color).toBe('#38bdf8');
    expect(texts).toHaveLength(2);
  });

  it('без замера подписи нет, но линия и концы рисуются; нечисловые точки пропускаются', () => {
    const noMeasure = recordingContext();
    drawStudyOverlay(noMeasure.context, {
      guide: 'none',
      ...PNG,
      scale,
      sighting: { a, b, measure: null },
    });
    expect(linesOnly(noMeasure.strokes)).toHaveLength(2);
    expect(circlesOnly(noMeasure.strokes)).toHaveLength(4);
    expect(noMeasure.texts).toEqual([]);

    const broken = recordingContext();
    drawStudyOverlay(broken.context, {
      guide: 'none',
      ...PNG,
      scale,
      sighting: { a: { x: Number.NaN, y: 0 }, b, measure },
    });
    expect(broken.strokes).toEqual([]);
    expect(broken.texts).toEqual([]);
    expect(broken.raw.depth()).toBe(0);
  });

  it('направляющие и визир вместе: сначала направляющие, затем линия, концы и подпись', () => {
    const { context, strokes, texts } = recordingContext();
    drawStudyOverlay(context, { guide: 'thirds', ...PNG, scale, sighting });
    const lines = linesOnly(strokes);
    expect(lines).toHaveLength(8 + 2);
    expect(lines[8].points).toEqual([
      [a.x, a.y],
      [b.x, b.y],
    ]);
    expect(texts.map((entry) => entry.kind)).toEqual(['strokeText', 'fillText']);
  });
});

describe('рамка композиции = кадр экспорта', () => {
  const WINDOWS: Array<[number, number, number]> = [
    [1180, 820, 0],
    [820, 1180, 0],
    [540, 900, 0],
    [390, 844, 0],
    [390, 844, 140],
    [1920, 1080, 0],
    [640, 480, 0],
    [320, 568, 120],
    [1024, 1366, 0],
    [1180, 430, 0],
  ];

  it('пять фиксированных форматов: пропорция PNG совпадает с рамкой до 1e-9', () => {
    for (const [W, H, reserveTop] of WINDOWS) {
      const stage = freeStageRect(W, H, reserveTop);
      for (const ratio of PHOTO_RATIOS) {
        const crop = fitFrameRect(ratio.id, stage, FRAME_INSET);
        expect(crop, `${ratio.id} ${W}×${H} top=${reserveTop}`).not.toBeNull();
        const c = crop!;
        expect(Math.abs(ratio.width / ratio.height - c.width / c.height)).toBeLessThan(1e-9);
        expect(c.width).toBeGreaterThan(0);
        expect(c.height).toBeGreaterThan(0);
        // Кадр целиком внутри свободной области и окна.
        expect(c.x).toBeGreaterThanOrEqual(stage.x);
        expect(c.y).toBeGreaterThanOrEqual(stage.y);
        expect(c.x + c.width).toBeLessThanOrEqual(stage.x + stage.width + 1e-9);
        expect(c.y + c.height).toBeLessThanOrEqual(stage.y + stage.height + 1e-9);
        expect(c.x).toBeGreaterThanOrEqual(0);
        expect(c.y).toBeGreaterThanOrEqual(0);
        expect(c.x + c.width).toBeLessThanOrEqual(W + 1e-9);
        expect(c.y + c.height).toBeLessThanOrEqual(H + 1e-9);
        // Ровно тот прямоугольник, который рисует SVG-оверлей: его viewBox —
        // свободная область, а рамка вписывается с тем же FRAME_INSET.
        const local = fitFrameRect(ratio.id, { x: 0, y: 0, width: stage.width, height: stage.height }, FRAME_INSET)!;
        expect(c.x).toBeCloseTo(stage.x + local.x, 9);
        expect(c.y).toBeCloseTo(stage.y + local.y, 9);
        expect(c.width).toBeCloseTo(local.width, 9);
        expect(c.height).toBeCloseTo(local.height, 9);
      }
    }
  });

  it('рамка вписана в свободную область с отступом FRAME_INSET и центрирована', () => {
    const stage = freeStageRect(1180, 820);
    // 1180×820: боковая раскладка резервирует справа 332+14+22=368 px → 812×820.
    expect(stage).toEqual({ x: 0, y: 0, width: 812, height: 820 });
    const crop = fitFrameRect('2:3', stage, FRAME_INSET)!;
    expect(crop.y).toBeCloseTo(FRAME_INSET, 9);
    expect(crop.height).toBeCloseTo(820 - 2 * FRAME_INSET, 9);
    expect(crop.x).toBeCloseTo((812 - crop.width) / 2, 9);
    expect(crop.y + crop.height).toBeCloseTo(820 - FRAME_INSET, 9);
    // Верхняя точка отсчёта — центр свободной области, а не центра окна.
    expect(crop.x + crop.width / 2).toBeCloseTo(stage.x + stage.width / 2, 9);
    expect(crop.y + crop.height / 2).toBeCloseTo(stage.y + stage.height / 2, 9);
  });

  it('«Свободно»: кадр — вся свободная область, PNG по её пропорциям с чётным округлением', () => {
    for (const [W, H, reserveTop] of WINDOWS) {
      const crop: Rect = freeStageRect(W, H, reserveTop);
      expect(fitFrameRect('free', crop, FRAME_INSET)).toBeNull();
      const png = freePngSize(crop.width, crop.height);
      expect(png.width % 2).toBe(0);
      expect(png.height % 2).toBe(0);
      expect(Math.max(png.width, png.height)).toBe(2360);
      const relative = Math.abs(png.width / png.height / (crop.width / crop.height) - 1);
      expect(relative, `${W}×${H} top=${reserveTop}: ${png.width}×${png.height}`).toBeLessThanOrEqual(
        1 / (Math.min(png.width, png.height) - 1) + 1e-12,
      );
      // Окно повёрнуто/изменено — рамка и PNG пересчитываются от новой области.
      expect(crop).toEqual(freeStageRect(W, H, reserveTop));
    }
  });

  it('доля рамки от свободной области не зависит от окна: формат задаёт пропорцию, а не пиксели', () => {
    for (const format of FRAME_FORMATS.map((option) => option.id)) {
      if (format === 'free') continue;
      const ratios = WINDOWS.map(([W, H, reserveTop]) => {
        const crop = fitFrameRect(format, freeStageRect(W, H, reserveTop), FRAME_INSET)!;
        return crop.width / crop.height;
      });
      for (const value of ratios) expect(value).toBeCloseTo(ratios[0], 9);
    }
  });

  it('смена направляющей не меняет прямоугольник кропа: его задаёт только формат и свободная область', () => {
    const stage = fitFrameRect('4:5', freeStageRect(820, 1180), FRAME_INSET)!;
    for (const guide of ['none', 'thirds', 'golden', 'diagonals', 'grid'] as GuideId[]) {
      // guideSegments — единственный потребитель направляющей; прямоугольник
      // кадра от неё не зависит и для учебного оверлея строится по PNG.
      const segments = guideSegments(guide, stage);
      expect(Array.isArray(segments)).toBe(true);
      expect(fitFrameRect('4:5', freeStageRect(820, 1180), FRAME_INSET)).toEqual(stage);
    }
  });

  it('все шесть форматов перечисления допустимы; «Свободно» — не формат PHOTO_RATIOS', () => {
    const ids: FrameFormat[] = FRAME_FORMATS.map((option) => option.id);
    expect(ids).toEqual(['free', '1:1', '4:5', '2:3', '3:4', '16:9']);
  });
});

describe('камера снимка: setViewOffset вырезает ровно рамку экранного кадра', () => {
  /**
   * Повторяет то, что делает StudioScene.updateCamera и renderPhoto: экранная
   * камера из computeFrame (position, lookAt на ту же ось, fov, aspect окна),
   * затем клон с setViewOffset(this.width, this.height, crop…). Проверяем
   * математику Three.js без WebGL: точка мира проецируется в PNG туда же,
   * где она видна на экране внутри рамки, — без центрирования и смены ракурса.
   */
  function screenCamera(W: number, H: number, zoom: number, panX: number, panY: number, reserveTop = 0) {
    const frame = computeFrame(W, H, zoom, reserveTop, panX, panY);
    const camera = new THREE.PerspectiveCamera(frame.fovDeg, W / H, 0.5, 220);
    camera.position.set(frame.cameraX, frame.cameraY, frame.cameraZ);
    camera.lookAt(frame.cameraX, frame.cameraY, 0);
    camera.updateMatrixWorld(true);
    camera.updateProjectionMatrix();
    return camera;
  }

  function photoCameraFor(
    screen: THREE.PerspectiveCamera,
    W: number,
    H: number,
    crop: Rect,
  ): THREE.PerspectiveCamera {
    const photo = screen.clone();
    photo.setViewOffset(W, H, crop.x, crop.y, crop.width, crop.height);
    photo.updateProjectionMatrix();
    photo.updateMatrixWorld(true);
    return photo;
  }

  it('углы рамки экрана становятся углами PNG: (−1..1) ↔ crop в полном кадре', () => {
    for (const [W, H, zoom, panX, panY, format] of [
      [1180, 820, 1.3, 0.8, -0.6, '2:3'],
      [820, 1180, 0.7, -1.2, 1.1, '16:9'],
      [540, 900, 1.9, 4, 4, '1:1'],
      [390, 844, 0.55, -4, -4, '4:5'],
    ] as const) {
      const screen = screenCamera(W, H, zoom, panX, panY);
      const stage = freeStageRect(W, H);
      const crop = fitFrameRect(format, stage, FRAME_INSET)!;
      const photo = photoCameraFor(screen, W, H, crop);
      const ndc = {
        left: (2 * crop.x) / W - 1,
        right: (2 * (crop.x + crop.width)) / W - 1,
        top: 1 - (2 * crop.y) / H,
        bottom: 1 - (2 * (crop.y + crop.height)) / H,
      };
      // Мировая точка на луче через угол кропа в экранной камере.
      const corner = new THREE.Vector3(ndc.left, ndc.top, 0.5).unproject(screen);
      const inPhoto = corner.clone().project(photo);
      expect(inPhoto.x, `${format} ${W}×${H} левый`).toBeCloseTo(-1, 9);
      expect(inPhoto.y, `${format} ${W}×${H} верх`).toBeCloseTo(1, 9);
      const opposite = new THREE.Vector3(ndc.right, ndc.bottom, 0.5).unproject(screen);
      const inPhotoOpposite = opposite.clone().project(photo);
      expect(inPhotoOpposite.x, `${format} ${W}×${H} правый`).toBeCloseTo(1, 9);
      expect(inPhotoOpposite.y, `${format} ${W}×${H} низ`).toBeCloseTo(-1, 9);
      // Луч через центр рамки — центр PNG: снимок не центрирует модель заново,
      // он лишь показывает среднюю точку той области, которую выбрал художник.
      const center = new THREE.Vector3((ndc.left + ndc.right) / 2, (ndc.top + ndc.bottom) / 2, 0.5).unproject(screen);
      const centerInPhoto = center.clone().project(photo);
      expect(centerInPhoto.x).toBeCloseTo(0, 9);
      expect(centerInPhoto.y).toBeCloseTo(0, 9);
    }
  });

  it('пиксель PNG = экранный пиксель внутри crop, пересчитанный в размеры PNG', () => {
    const W = 1180;
    const H = 820;
    const crop = fitFrameRect('4:5', freeStageRect(W, H), FRAME_INSET)!;
    const png = { width: 1888, height: 2360 };
    const screen = screenCamera(W, H, 1.15, 0.4, -0.35);
    const photo = photoCameraFor(screen, W, H, crop);
    const inside: Array<[number, number, number]> = [];
    for (const x of [-2, -1, 0, 1, 2]) {
      for (const y of [-3, -1, 0, 1, 2, 3]) {
        for (const z of [-1, 0, 1]) {
          const point = new THREE.Vector3(x, y, z);
          const onScreen = point.clone().project(screen);
          const sx = ((onScreen.x + 1) / 2) * W;
          const sy = ((1 - onScreen.y) / 2) * H;
          if (
            sx > crop.x &&
            sx < crop.x + crop.width &&
            sy > crop.y &&
            sy < crop.y + crop.height
          ) {
            inside.push([x, y, z]);
          }
        }
      }
    }
    expect(inside.length).toBeGreaterThan(3);
    for (const [x, y, z] of inside) {
      const point = new THREE.Vector3(x, y, z);
      const onScreen = point.clone().project(screen);
      const onPhoto = point.clone().project(photo);
      const sx = ((onScreen.x + 1) / 2) * W;
      const sy = ((1 - onScreen.y) / 2) * H;
      const px = ((onPhoto.x + 1) / 2) * png.width;
      const py = ((1 - onPhoto.y) / 2) * png.height;
      expect(px).toBeCloseTo((sx - crop.x) * (png.width / crop.width), 5);
      expect(py).toBeCloseTo((sy - crop.y) * (png.height / crop.height), 5);
    }
  });

  it('без view offset клон экранной камеры даёт тот же кадр (tone не двигает камеру)', () => {
    const W = 820;
    const H = 1180;
    const screen = screenCamera(W, H, 1.4, 0.6, 0.9, 40);
    const clone = screen.clone();
    clone.updateMatrixWorld(true);
    for (const [x, y, z] of [
      [0, 0, 0],
      [1.2, -2, 0.5],
      [-1.5, 3, -1],
    ]) {
      const point = new THREE.Vector3(x, y, z);
      const a = point.clone().project(screen);
      const b = point.clone().project(clone);
      expect(b.x).toBeCloseTo(a.x, 12);
      expect(b.y).toBeCloseTo(a.y, 12);
    }
  });
});
