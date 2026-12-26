/**
 * Учебный снимок этапа 24: перенос композиционных направляющих и визира в PNG.
 *
 * Чистый и тональный варианты этот модуль не трогают — они получают только
 * пиксели сцены и фон. Учебный вариант рисует поверх готового кадра те же
 * направляющие и линию визира, что художник видит на экране, но в координатах
 * самого PNG: направляющие — от прямоугольника 0…pngW × 0…pngH (то есть от
 * кадра будущего снимка, а не от всего окна), линия визира — уже переведённая
 * вызывающим кодом из CSS-пикселей свободной области в пиксели PNG.
 *
 * Толщины и цвета — зеркало SVG-оверлея из style.css: штрихи экрана заданы в
 * CSS-пикселях, поэтому в PNG они умножаются на scale = pngW / ширина кропа.
 * Чистая математика и 2D-контекст, без DOM и WebGL: модуль тестируется в Node
 * на записывающем контексте.
 */

import {
  formatSegmentMeasure,
  guideSegments,
  type GuideId,
  type Point,
  type SegmentMeasure,
} from './composition';

/** Линия визира, уже переведённая в пиксели PNG (0…pngW, 0…pngH). */
export interface StudySighting {
  a: Point;
  b: Point;
  measure: SegmentMeasure | null;
  /** Угол зафиксирован магнитом/Shift — акцентный штрих, как на экране. */
  snapped?: boolean;
}

export interface StudyOverlayInput {
  guide: GuideId;
  /** Размеры готового PNG в пикселях. */
  pngW: number;
  pngH: number;
  /** Во сколько раз пиксель PNG крупнее CSS-пикселя свободной области. */
  scale: number;
  sighting?: StudySighting | null;
}

/** Палитра и толщины — те же, что у `.composition-overlay` в style.css. */
const PALETTE = {
  guideUnderlay: 'rgba(8, 12, 17, 0.55)',
  guideUnderlayEmphasis: 'rgba(8, 12, 17, 0.6)',
  guideLine: 'rgba(244, 250, 255, 0.86)',
  guideLineEmphasis: '#8fd8fb',
  sightingUnderlay: 'rgba(7, 11, 16, 0.72)',
  sightingUnderlaySnapped: 'rgba(7, 11, 16, 0.82)',
  sightingLine: '#f8fcff',
  sightingLineSnapped: '#7ddcff',
  anchorFill: '#0f151c',
  anchorStroke: '#f8fcff',
  pointFill: '#38bdf8',
  pointStroke: '#0b1016',
  labelFill: '#f8fcff',
  labelStroke: '#0b1016',
} as const;

const GUIDE = {
  underlayWidth: 3.6,
  underlayWidthEmphasis: 3.8,
  lineWidth: 1.15,
  lineWidthEmphasis: 1.35,
} as const;

const SIGHTING = {
  underlayWidth: 5,
  underlayWidthSnapped: 6,
  lineWidth: 2,
  lineWidthSnapped: 2.4,
  anchorRadius: 7,
  anchorStrokeWidth: 1.6,
  anchorStrokeWidthSnapped: 1.8,
  pointRadius: 3.4,
  pointStrokeWidth: 1,
  pointStrokeWidthSnapped: 1.8,
  /** Подпись визира в CSS: 0.75rem и обводка 3px. */
  labelFont: 12,
  labelStroke: 3,
} as const;

function isPoint(point: Point | null | undefined): point is Point {
  return (
    point !== null &&
    typeof point === 'object' &&
    Number.isFinite(point.x) &&
    Number.isFinite(point.y)
  );
}

function strokeLine(
  context: CanvasRenderingContext2D,
  a: Point,
  b: Point,
  color: string,
  width: number,
  cap: CanvasLineCap,
): void {
  context.beginPath();
  context.moveTo(a.x, a.y);
  context.lineTo(b.x, b.y);
  context.strokeStyle = color;
  context.lineWidth = width;
  context.lineCap = cap;
  context.stroke();
}

function drawCircle(
  context: CanvasRenderingContext2D,
  center: Point,
  radius: number,
  fill: string,
  stroke: string,
  strokeWidth: number,
): void {
  context.beginPath();
  context.arc(center.x, center.y, radius, 0, Math.PI * 2);
  context.fillStyle = fill;
  context.fill();
  context.strokeStyle = stroke;
  context.lineWidth = strokeWidth;
  context.stroke();
}

/**
 * Рисует учебный оверлей поверх уже готового PNG. Контекст сохраняется и
 * восстанавливается; при нечисловых размерах PNG или масштабе не делает ничего.
 */
export function drawStudyOverlay(context: CanvasRenderingContext2D, input: StudyOverlayInput): void {
  const { guide, pngW, pngH, scale, sighting } = input;
  if (
    !Number.isFinite(pngW) ||
    !Number.isFinite(pngH) ||
    !(pngW > 0) ||
    !(pngH > 0) ||
    !Number.isFinite(scale) ||
    !(scale > 0)
  ) {
    return;
  }

  context.save();
  try {
    // Направляющие строятся от рамки будущего снимка — всего PNG, а не окна.
    const frame = { x: 0, y: 0, width: pngW, height: pngH };
    for (const segment of guideSegments(guide, frame)) {
      const emphasis = segment.emphasis === true;
      strokeLine(
        context,
        segment.a,
        segment.b,
        emphasis ? PALETTE.guideUnderlayEmphasis : PALETTE.guideUnderlay,
        (emphasis ? GUIDE.underlayWidthEmphasis : GUIDE.underlayWidth) * scale,
        'butt',
      );
      strokeLine(
        context,
        segment.a,
        segment.b,
        emphasis ? PALETTE.guideLineEmphasis : PALETTE.guideLine,
        (emphasis ? GUIDE.lineWidthEmphasis : GUIDE.lineWidth) * scale,
        'butt',
      );
    }

    if (!sighting || !isPoint(sighting.a) || !isPoint(sighting.b)) return;
    const { a, b } = sighting;
    const snapped = sighting.snapped === true;

    // Линия визира: тёмная подложка, светлый штрих, как в SVG-оверлее.
    strokeLine(
      context,
      a,
      b,
      snapped ? PALETTE.sightingUnderlaySnapped : PALETTE.sightingUnderlay,
      (snapped ? SIGHTING.underlayWidthSnapped : SIGHTING.underlayWidth) * scale,
      'round',
    );
    strokeLine(
      context,
      a,
      b,
      snapped ? PALETTE.sightingLineSnapped : PALETTE.sightingLine,
      (snapped ? SIGHTING.lineWidthSnapped : SIGHTING.lineWidth) * scale,
      'round',
    );

    // Концы отрезка: тёмный якорь со светлой обводкой и акцентная точка.
    for (const end of [a, b]) {
      drawCircle(
        context,
        end,
        SIGHTING.anchorRadius * scale,
        snapped ? PALETTE.anchorStroke : PALETTE.anchorFill,
        snapped ? PALETTE.pointFill : PALETTE.anchorStroke,
        (snapped ? SIGHTING.anchorStrokeWidthSnapped : SIGHTING.anchorStrokeWidth) * scale,
      );
    }
    for (const end of [a, b]) {
      drawCircle(
        context,
        end,
        SIGHTING.pointRadius * scale,
        snapped ? PALETTE.anchorStroke : PALETTE.pointFill,
        snapped ? PALETTE.pointFill : PALETTE.pointStroke,
        (snapped ? SIGHTING.pointStrokeWidthSnapped : SIGHTING.pointStrokeWidth) * scale,
      );
    }

    // Подпись замера — та же строка, что в readout визира на экране.
    const measure = sighting.measure;
    if (measure !== null && measure !== undefined) {
      const label = formatSegmentMeasure(measure);
      const fontSize = SIGHTING.labelFont * scale;
      context.font = `700 ${fontSize}px system-ui, -apple-system, "Segoe UI", sans-serif`;
      context.textAlign = 'center';
      context.textBaseline = 'middle';
      context.lineJoin = 'round';
      const metrics =
        typeof context.measureText === 'function' ? context.measureText(label) : null;
      const textWidth =
        metrics && Number.isFinite(metrics.width) && metrics.width > 0
          ? metrics.width
          : label.length * fontSize * 0.52;
      const pad = 12 * scale;
      const minX = textWidth / 2 + pad;
      const maxX = pngW - textWidth / 2 - pad;
      let x = (a.x + b.x) / 2;
      if (minX <= maxX) x = Math.min(maxX, Math.max(minX, x));
      else x = pngW / 2;
      const minY = fontSize / 2 + pad;
      const maxY = pngH - fontSize / 2 - pad;
      let y = (a.y + b.y) / 2 + fontSize * 1.6;
      if (minY <= maxY) y = Math.min(maxY, Math.max(minY, y));
      else y = pngH / 2;
      context.strokeStyle = PALETTE.labelStroke;
      context.lineWidth = SIGHTING.labelStroke * scale;
      context.strokeText(label, x, y);
      context.fillStyle = PALETTE.labelFill;
      context.fillText(label, x, y);
    }
  } finally {
    context.restore();
  }
}
