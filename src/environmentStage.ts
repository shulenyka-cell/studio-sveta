/**
 * Геометрия сценического окружения «Студии света» (этап 7): циклорама-фон,
 * плоскость-столешница с передним фартуком и постамент. Всё параметрическое,
 * без внешних файлов; UV мировые (координата / размер тайла семейства), чтобы
 * карты фактур тайлились без растяжений, а нормали смотрели в комнату.
 *
 * Тонкости посадки и камеры (см. environmentMath.ts):
 *  - Стена циклорамы z = −9 с плавным скруглением R = 2.2 переходит в пол
 *    y = FLOOR_Y. Ниже пола у стены есть юбка до y = −80: изнутри её закрывает
 *    пол, а когда камера оказывается ниже пола (узкое портретное окно, zoom
 *    0.55), пол с изнанки не рисуется и кадр закрывает юбка.
 *  - Если поверхность не выбрана, пол циклорамы не строится: фон — бесконечная
 *    стена (модель не парит над далёким полом).
 *  - Верхняя грань столешницы (y = seatY) односторонняя (+Y) и тянется от
 *    стены до z = 300, поэтому при взгляде сверху закрывает низ кадра, а
 *    спереди скрывает фартук. При взгляде снизу (камера ниже seatY) верхняя
 *    грань не рисуется, и низ кадра закрывает передний фартук на z = apronZ
 *    (заведомо впереди модели): он читается как фронт плинта.
 */

import * as THREE from 'three';
import {
  BACKDROP_IDS,
  PEDESTAL_IDS,
  SURFACE_IDS,
  getBackdrop,
  getSurface,
  isBackdropId,
  isSurfaceId,
  type BackdropId,
  type MaterialFamily,
  type SurfaceId,
} from './environment';
import { ENV_WORLD, horizontalRadius, pedestalBlocks, surfaceApronZ, type Bounds3 } from './environmentMath';

/** Размер одного повтора текстуры в мировых единицах для каждого семейства. */
export const TEXTURE_TILE: Record<MaterialFamily, number> = {
  paper: 4,
  plaster: 6,
  concrete: 5,
  brick: 24,
  stone: 5,
  linen: 2.2,
  velvet: 3.5,
  satin: 4.5,
  curtain: 4.5,
  wood: 5,
  marble: 5,
};

/** Параметры объёмных складок фона: амплитуда (вдоль нормали) и тип рисунка. */
export interface FoldSpec {
  /** Максимальное смещение вдоль нормали к поверхности (0 — гладкая стена). */
  amplitude: number;
  kind: 'none' | 'curtain' | 'soft';
}

const FOLD_SPECS: Record<BackdropId, FoldSpec> = {
  paper: { amplitude: 0, kind: 'none' },
  plaster: { amplitude: 0, kind: 'none' },
  concrete: { amplitude: 0, kind: 'none' },
  brick: { amplitude: 0, kind: 'none' },
  stone: { amplitude: 0, kind: 'none' },
  linen: { amplitude: 0.13, kind: 'soft' },
  velvet: { amplitude: 0.1, kind: 'soft' },
  satin: { amplitude: 0.085, kind: 'soft' },
  curtain: { amplitude: 0.52, kind: 'curtain' },
};

/** Складки фона для выбранного id (неизвестный id даёт гладкую стену бумаги). */
export function foldsForBackdrop(id: BackdropId): FoldSpec {
  return isBackdropId(id) ? FOLD_SPECS[id] : FOLD_SPECS.paper;
}

/** Мягкие складки тканевых плоскостей (очень малые, только вне следа модели). */
export const SURFACE_FOLD_AMPLITUDE: Partial<Record<SurfaceId, number>> = {
  linen: 0.055,
  velvet: 0.045,
  satin: 0.04,
};

function clamp01(value: number): number {
  return value < 0 ? 0 : value > 1 ? 1 : value;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  if (edge0 === edge1) return x < edge0 ? 0 : 1;
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

const TAU = Math.PI * 2;

/** Рисунок складок вдоль X; результат примерно в [−1, 1]. */
function pleat(x: number, y: number, kind: FoldSpec['kind']): number {
  if (kind === 'curtain') {
    // Крупные вертикальные складки шторы: три несоразмерные волны + медленное дыхание по высоте.
    const main = Math.sin((TAU * x) / 2.7 + 0.4);
    const second = Math.sin((TAU * x) / 1.42 + 1.3);
    const third = Math.sin((TAU * x) / 0.9 + 2.1);
    const breathe = 0.84 + 0.16 * Math.sin((TAU * y) / 7.3 + x * 0.21);
    return (0.62 * main + 0.28 * second + 0.1 * third) * breathe;
  }
  if (kind === 'soft') {
    // Мягкие небольшие складки ткани: пологие волны и лёгкая диагональ.
    const main = Math.sin((TAU * x) / 3.4 + 0.6);
    const second = Math.sin((TAU * x) / 1.9 + 1.7 + y * 0.22);
    const third = Math.sin((TAU * x) / 1.15 + 2.6);
    return 0.55 * main + 0.3 * second + 0.15 * third;
  }
  return 0;
}

/** Затухание складок к полу/скруглению циклорамы: у пола ткань гладкая. */
function foldEnvelope(y: number): number {
  const start = ENV_WORLD.floorY + ENV_WORLD.curveRadius;
  return smoothstep(start, start + 2.6, y);
}

/* ------------------------------------------------------------------ */
/* Сборка буферов                                                       */
/* ------------------------------------------------------------------ */

interface MeshBuffers {
  positions: number[];
  uvs: number[];
  indices: number[];
}

function emptyBuffers(): MeshBuffers {
  return { positions: [], uvs: [], indices: [] };
}

/**
 * Добавляет сетку (cols+1)×(rows+1) с точкой point(i, j). Порядок обхода
 * треугольников [a, c, b], [b, c, d] даёт нормаль (c−a)×(b−a): для i → +X,
 * j → вниз по стене получается +Z, для j → +Z по полу — +Y, для j → вниз по
 * фартуку — +Z.
 */
function appendGrid(
  out: MeshBuffers,
  cols: number,
  rows: number,
  point: (i: number, j: number) => [number, number, number],
  uv: (i: number, j: number) => [number, number],
): void {
  const base = out.positions.length / 3;
  const rowLen = cols + 1;
  for (let j = 0; j <= rows; j += 1) {
    for (let i = 0; i <= cols; i += 1) {
      const [x, y, z] = point(i, j);
      out.positions.push(x, y, z);
      const [u, v] = uv(i, j);
      out.uvs.push(u, v);
    }
  }
  for (let j = 0; j < rows; j += 1) {
    for (let i = 0; i < cols; i += 1) {
      const a = base + j * rowLen + i;
      const b = a + 1;
      const c = a + rowLen;
      const d = c + 1;
      out.indices.push(a, c, b, b, c, d);
    }
  }
}

/** Добавляет выпуклый четырёхугольник (4 вершины против часовой от внешней стороны). */
function appendQuad(
  out: MeshBuffers,
  corners: ReadonlyArray<readonly [number, number, number]>,
  uvs: ReadonlyArray<readonly [number, number]>,
): void {
  const base = out.positions.length / 3;
  for (let k = 0; k < 4; k += 1) {
    const [x, y, z] = corners[k] as readonly [number, number, number];
    out.positions.push(x, y, z);
    const [u, v] = uvs[k] as readonly [number, number];
    out.uvs.push(u, v);
  }
  out.indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
}

function toGeometry(buffers: MeshBuffers, name: string): THREE.BufferGeometry {
  const geometry = new THREE.BufferGeometry();
  geometry.name = name;
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(buffers.positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(buffers.uvs, 2));
  geometry.setIndex(buffers.indices);
  geometry.computeVertexNormals();
  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();
  return geometry;
}

/** Вершины бруса шириной width (X), высотой height (Y), глубиной depth (Z), низ на y = bottom. */
function appendBox(
  out: MeshBuffers,
  width: number,
  height: number,
  depth: number,
  bottom: number,
  tile: number,
): void {
  const x0 = -width / 2;
  const x1 = width / 2;
  const z0 = -depth / 2;
  const z1 = depth / 2;
  const y0 = bottom;
  const y1 = bottom + height;
  const t = tile;
  const quad = (
    a: [number, number, number],
    b: [number, number, number],
    c: [number, number, number],
    d: [number, number, number],
    uvA: [number, number],
    uvB: [number, number],
    uvC: [number, number],
    uvD: [number, number],
  ): void => appendQuad(out, [a, b, c, d], [uvA, uvB, uvC, uvD]);
  // Передняя грань (+Z).
  quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], [x0 / t, y0 / t], [x1 / t, y0 / t], [x1 / t, y1 / t], [x0 / t, y1 / t]);
  // Задняя грань (−Z).
  quad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], [-x1 / t, y0 / t], [-x0 / t, y0 / t], [-x0 / t, y1 / t], [-x1 / t, y1 / t]);
  // Правая грань (+X).
  quad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [-z1 / t, y0 / t], [-z0 / t, y0 / t], [-z0 / t, y1 / t], [-z1 / t, y1 / t]);
  // Левая грань (−X).
  quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], [z0 / t, y0 / t], [z1 / t, y0 / t], [z1 / t, y1 / t], [z0 / t, y1 / t]);
  // Верхняя грань (+Y).
  quad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], [x0 / t, z1 / t], [x1 / t, z1 / t], [x1 / t, z0 / t], [x0 / t, z0 / t]);
  // Нижняя грань (−Y).
  quad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], [x0 / t, -z0 / t], [x1 / t, -z0 / t], [x1 / t, -z1 / t], [x0 / t, -z1 / t]);
}

/* ------------------------------------------------------------------ */
/* Циклорама (фон)                                                      */
/* ------------------------------------------------------------------ */

const FOLD_ROWS = 26;
const ARC_ROWS = 14;
const FLOOR_ROWS = 26;
const SKIRT_ROWS = 4;

/**
 * Строит циклораму для выбранного фона. `floor = true` добавляет пол и
 * скруглённый переход стена→пол (он нужен, когда выбрана поверхность —
 * постамент стоит на полу); без поверхности строится только стена с юбкой.
 * Объёмные складки тканевых фонов смещают стену вдоль нормали (+Z) и плавно
 * затухают к скруглению/полу.
 */
export function createCycloramaGeometry(backdrop: BackdropId, floor: boolean): THREE.BufferGeometry {
  const W = ENV_WORLD;
  const id: BackdropId = isBackdropId(backdrop) ? backdrop : 'paper';
  const folds = foldsForBackdrop(id);
  const tile = TEXTURE_TILE[getBackdrop(id).material];
  const half = W.halfWidth;
  const cols = folds.amplitude > 0 ? 160 : 32;
  const buffers = emptyBuffers();
  const wallBottom = floor ? W.floorY + W.curveRadius : W.wallSkirtBottom;
  const wallHeight = W.wallTop - wallBottom;
  const wallRows = floor ? FOLD_ROWS : FOLD_ROWS + 16;
  const xs = (i: number): number => -half + (2 * half * i) / cols;

  const displacedZ = (x: number, y: number): number => {
    if (folds.amplitude === 0) return W.wallZ;
    return W.wallZ + folds.amplitude * foldEnvelope(y) * pleat(x, y, folds.kind);
  };

  // Стена: j сверху вниз.
  appendGrid(
    buffers,
    cols,
    wallRows,
    (i, j) => {
      const x = xs(i);
      // Сгущаем строки к низу стены (там складки затухают и стык со скруглением).
      const t = j / wallRows;
      const y = W.wallTop - wallHeight * (1 - Math.pow(1 - t, 1.35));
      return [x, y, displacedZ(x, y)];
    },
    (i, j) => {
      const t = j / wallRows;
      const y = W.wallTop - wallHeight * (1 - Math.pow(1 - t, 1.35));
      return [xs(i) / tile, y / tile];
    },
  );

  if (floor) {
    // Скругление: дуга радиуса R от стены (нормаль +Z) к полу (нормаль +Y).
    appendGrid(
      buffers,
      cols,
      ARC_ROWS,
      (i, j) => {
        const x = xs(i);
        const theta = Math.PI + (Math.PI / 2) * (j / ARC_ROWS);
        const z = W.wallZ + W.curveRadius + W.curveRadius * Math.cos(theta);
        const y = W.floorY + W.curveRadius + W.curveRadius * Math.sin(theta);
        return [x, y, z];
      },
      (i, j) => {
        const theta = Math.PI + (Math.PI / 2) * (j / ARC_ROWS);
        const s = W.floorY - W.curveRadius * (theta - Math.PI);
        return [xs(i) / tile, s / tile];
      },
    );
    // Пол: от конца скругления до farZ, строки сгущены у стены.
    const floorStart = W.wallZ + W.curveRadius;
    appendGrid(
      buffers,
      cols,
      FLOOR_ROWS,
      (i, j) => {
        const s = j / FLOOR_ROWS;
        const z = floorStart + (W.farZ - floorStart) * Math.pow(s, 3.2);
        return [xs(i), W.floorY, z];
      },
      (i, j) => {
        const s = j / FLOOR_ROWS;
        const z = floorStart + (W.farZ - floorStart) * Math.pow(s, 3.2);
        return [xs(i) / tile, (W.floorY - (z - floorStart)) / tile];
      },
    );
    // Юбка ниже пола: видна только когда камера ниже пола и пол не рисуется с изнанки.
    appendGrid(
      buffers,
      cols,
      SKIRT_ROWS,
      (i, j) => {
        const x = xs(i);
        const y = W.floorY - (W.floorY - W.wallSkirtBottom) * (j / SKIRT_ROWS);
        return [x, y, W.wallZ];
      },
      (i, j) => {
        const y = W.floorY - (W.floorY - W.wallSkirtBottom) * (j / SKIRT_ROWS);
        return [xs(i) / tile, y / tile];
      },
    );
  }

  const geometry = toGeometry(buffers, `Cyclorama:${id}:${floor ? 'floor' : 'wall'}`);
  return geometry;
}

/* ------------------------------------------------------------------ */
/* Плоскость-столешница и постамент                                     */
/* ------------------------------------------------------------------ */

/** Узлы сетки столешницы по X: частая сетка вокруг модели, редкая на краях. */
function planeXNodes(): number[] {
  const core = [0.2, 0.6, 1.0, 1.4, 1.8, 2.2, 2.7, 3.2, 3.8, 4.5, 5.5, 7, 9, 12, 16, 22, 30];
  const xs = [...core.map((v) => -v).reverse(), 0, ...core];
  xs.unshift(-ENV_WORLD.halfWidth);
  xs.push(ENV_WORLD.halfWidth);
  return xs;
}

/** Узлы сетки столешницы по Z: от стены до farZ, сгущение у модели и у фартука. */
function planeZNodes(apronZ: number): number[] {
  const back = [-9, -8.2, -7.4, -6.6, -5.9, -5.2, -4.6, -4.0, -3.4, -2.9, -2.4, -1.9, -1.4, -0.9, -0.4, 0.1, 0.6, 1.1, 1.6, 2.1];
  const front = [apronZ - 2.4, apronZ - 1.6, apronZ - 1.0, apronZ - 0.55, apronZ - 0.25, apronZ];
  const tail = [5.6, 7, 9, 12, 16, 22, 30, 42, 60, 90, 130, 200, ENV_WORLD.farZ];
  const set = new Set<number>();
  for (const z of [...back, ...front, ...tail]) {
    if (z > -9 && z < apronZ && z < ENV_WORLD.farZ) set.add(Number(z.toFixed(3)));
  }
  set.add(-9);
  set.add(Number(apronZ.toFixed(3)));
  set.add(ENV_WORLD.farZ);
  return [...set].sort((a, b) => a - b);
}

/**
 * Строит поверхность под моделью.
 *  - plane (стол/плоскость): верхняя грань y = seatY от стены до farZ плюс
 *    передний фартук на z = apronZ вниз до apronBottom. Тканевые плоскости
 *    (лён, бархат, атлас) получают очень мягкие складки только вне следа
 *    модели — пятно контакта остаётся ровно на seatY.
 *  - pedestal: база + шейка + карниз (pedestalBlocks) с верхом ровно на seatY.
 */
export function createSurfaceGeometry(
  surface: SurfaceId,
  seatY: number,
  bounds: Bounds3,
): THREE.BufferGeometry {
  const id: SurfaceId = isSurfaceId(surface) ? surface : 'plaster';
  const info = getSurface(id);
  const tile = TEXTURE_TILE[info.material];
  const buffers = emptyBuffers();
  if (info.kind === 'pedestal') {
    for (const block of pedestalBlocks(seatY)) {
      appendBox(buffers, block.width, block.height, block.width, block.bottom, tile);
    }
    return toGeometry(buffers, `Pedestal:${id}`);
  }

  const apronZ = surfaceApronZ(bounds);
  const W = ENV_WORLD;
  const xs = planeXNodes();
  const zs = planeZNodes(apronZ);
  const amplitude = SURFACE_FOLD_AMPLITUDE[id] ?? 0;
  // Радиус следа — по углам габарита: при любом повороте вокруг вертикали модель
  // не выходит за эту окружность, и складки начинаются только за ней.
  const radius = horizontalRadius(bounds);
  const heightAt = (x: number, z: number): number => {
    if (amplitude === 0) return seatY;
    // Вне следа модели и вдали от фартука — мягкие невысокие складки вверх.
    const r = Math.hypot(x, z);
    const envelope =
      smoothstep(radius + 0.4, radius + 2.6, r) *
      (1 - smoothstep(apronZ - 1.4, apronZ - 0.2, z)) *
      smoothstep(W.wallZ, W.wallZ + 1.5, z);
    if (envelope <= 0) return seatY;
    const wave = 0.5 + 0.5 * pleat(x * 1.15 + z * 0.35, z, 'soft');
    return seatY + amplitude * envelope * wave;
  };

  // Верхняя грань: i → +X, j → +Z.
  appendGrid(
    buffers,
    xs.length - 1,
    zs.length - 1,
    (i, j) => {
      const x = xs[i] as number;
      const z = zs[j] as number;
      return [x, heightAt(x, z), z];
    },
    (i, j) => [xs[i]! / tile, zs[j]! / tile],
  );

  // Передний фартук: i → +X, j сверху вниз (нормаль +Z).
  const apronYs: number[] = [];
  const apronSteps = [0, 0.03, 0.08, 0.16, 0.28, 0.45, 0.7, 1.05, 1.5, 2.1, 3.0, 4.2, 6, 8.5, 12, 17, 24, 34, 48, 72];
  for (const s of apronSteps) {
    const y = seatY - (seatY - W.apronBottom) * (s / 72);
    if (y > W.apronBottom) apronYs.push(y);
  }
  apronYs.push(W.apronBottom);
  appendGrid(
    buffers,
    xs.length - 1,
    apronYs.length - 1,
    (i, j) => [xs[i] as number, apronYs[j] as number, apronZ],
    (i, j) => [xs[i]! / tile, apronYs[j]! / tile],
  );

  return toGeometry(buffers, `Surface:${id}`);
}

/** Все id каталога, для которых должна существовать геометрия (проверка в тестах). */
export const STAGE_IDS = {
  backdrops: [...BACKDROP_IDS],
  surfaces: [...SURFACE_IDS],
  pedestals: [...PEDESTAL_IDS],
} as const;
