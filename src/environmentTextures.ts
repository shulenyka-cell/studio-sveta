/**
 * Процедурные PBR-фактуры окружения «Студии света» (этап 7).
 *
 * Всё строится в коде, без внешних файлов и Math.random: детерминированные
 * хеш-шум и fBm дают тайлящиеся карты высот, из них — нормали, детальную карту
 * (светло-серый множитель к цвету материала) и карту шероховатости. Сами карты
 * серые: цвет задаёт только `material.color`, поэтому смена цвета в палитре не
 * перегенерирует ни буферы, ни GPU-текстуры — меняются лишь color и sheenColor.
 *
 * Чистые генераторы (generateMaterialField, heightToNormal, упаковщики) не
 * требуют DOM/WebGL и проверяются в Node (tests/environmentTextures.test.ts).
 * Three.js нужен только для DataTexture/материалов и кэша библиотеки.
 */

import * as THREE from 'three';
import type { MaterialFamily } from './environment';

/** Размер карт по умолчанию (настольный профиль). */
export const TEXTURE_SIZE = 512;
/** Размер карт облегчённого профиля (сенсорный iPad). */
export const TEXTURE_SIZE_LOW = 256;

/** Вид рецепта материала: обычный или один из двух оттенков дерева. */
export type MaterialVariant = 'default' | 'wood_light' | 'wood_dark';

export interface MaterialField {
  size: number;
  /** Детальная карта (яркость-множитель к цвету), значения 0…1. */
  detail: Float32Array;
  /** Карта высот для нормалей, значения 0…1. */
  height: Float32Array;
  /** Множитель шероховатости 0…1 (умножается на roughness рецепта). */
  roughness: Float32Array;
}

const SEEDS: Record<MaterialFamily, number> = {
  paper: 11,
  plaster: 23,
  concrete: 37,
  brick: 53,
  stone: 71,
  linen: 89,
  velvet: 101,
  satin: 113,
  curtain: 131,
  wood: 149,
  marble: 163,
};

function clamp01(value: number): number {
  return value < 0 ? 0 : value > 1 ? 1 : value;
}

function mix(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  if (edge0 === edge1) return x < edge0 ? 0 : 1;
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

/** Целочисленный хеш → [0, 1). Детерминирован для любых платформ (32-битные операции). */
function hashCell(x: number, y: number, seed: number): number {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(seed | 0, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

/**
 * Тайлящийся value-noise: x, y ∈ [0, 1); px, py — целое число ячеек по осям.
 * На границе тайла значение и производная совпадают (соседние ячейки
 * заворачиваются по модулю), поэтому карта бесшовна при повторе.
 */
export function valueNoise(
  x: number,
  y: number,
  px: number,
  py: number,
  seed: number,
): number {
  const fx = x * px;
  const fy = y * py;
  const ix = Math.floor(fx);
  const iy = Math.floor(fy);
  const tx = fx - ix;
  const ty = fy - iy;
  const sx = tx * tx * (3 - 2 * tx);
  const sy = ty * ty * (3 - 2 * ty);
  const x0 = ((ix % px) + px) % px;
  const y0 = ((iy % py) + py) % py;
  const x1 = (x0 + 1) % px;
  const y1 = (y0 + 1) % py;
  const a = hashCell(x0, y0, seed);
  const b = hashCell(x1, y0, seed);
  const c = hashCell(x0, y1, seed);
  const d = hashCell(x1, y1, seed);
  return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
}

/** Тайлящийся fBm из октав value-noise; результат нормирован в [0, 1]. */
export function fbmNoise(
  x: number,
  y: number,
  px: number,
  py: number,
  octaves: number,
  gain: number,
  seed: number,
): number {
  let amplitude = 1;
  let sum = 0;
  let norm = 0;
  let fx = px;
  let fy = py;
  for (let octave = 0; octave < octaves; octave += 1) {
    sum += amplitude * valueNoise(x, y, fx, fy, seed + octave * 131);
    norm += amplitude;
    amplitude *= gain;
    fx *= 2;
    fy *= 2;
  }
  return sum / norm;
}

/** Мягкий профиль поры: 1 в центре, 0 на радиусе r. */
function pore(du: number, dv: number, radius: number): number {
  const d = Math.sqrt(du * du + dv * dv);
  return 1 - smoothstep(radius * 0.35, radius, d);
}

interface Sample {
  detail: number;
  height: number;
  roughness: number;
}

/** Генераторы семейств: u, v — координаты тайла [0, 1). */
const GENERATORS: Record<MaterialFamily, (u: number, v: number) => Sample> = {
  paper: (u, v) => {
    // Продольные волокна: медленно поперёк, быстро вдоль V, плюс слабые поперечные.
    const along = valueNoise(u, v, 5, 96, 11);
    const cross = valueNoise(u, v, 84, 4, 17);
    const cloud = fbmNoise(u, v, 3, 3, 4, 0.5, 31);
    const detail = 0.94 + (along - 0.5) * 0.04 + (cross - 0.5) * 0.012 + (cloud - 0.5) * 0.04;
    const height = 0.5 + (along - 0.5) * 0.2 + (cross - 0.5) * 0.06 + (cloud - 0.5) * 0.12;
    const roughness = 0.95 + (cloud - 0.5) * 0.05;
    return { detail, height, roughness };
  },
  plaster: (u, v) => {
    // Крупные мягкие натёки + мелкая зернистость.
    const flow = fbmNoise(u, v, 2, 2, 5, 0.55, 23);
    const fine = fbmNoise(u, v, 24, 24, 2, 0.5, 41);
    const detail = 0.87 + flow * 0.13 + (fine - 0.5) * 0.035;
    const height = 0.3 + flow * 0.45 + (fine - 0.5) * 0.28;
    const roughness = 0.95 + (flow - 0.5) * 0.07;
    return { detail, height, roughness };
  },
  concrete: (u, v) => {
    const cloud = fbmNoise(u, v, 3, 3, 5, 0.55, 37);
    const speck = fbmNoise(u, v, 32, 32, 2, 0.5, 43);
    // Редкие поры: ячейки 48×48, в части ячеек — круглое углубление.
    const cells = 48;
    const cx = Math.floor(u * cells);
    const cy = Math.floor(v * cells);
    const fx = u * cells - cx;
    const fy = v * cells - cy;
    let holes = 0;
    for (let oy = -1; oy <= 1; oy += 1) {
      for (let ox = -1; ox <= 1; ox += 1) {
        const nx = (cx + ox + cells) % cells;
        const ny = (cy + oy + cells) % cells;
        const chance = hashCell(nx, ny, 51);
        if (chance > 0.045) continue;
        const px = ox + 0.2 + hashCell(nx, ny, 59) * 0.6;
        const py = oy + 0.2 + hashCell(nx, ny, 61) * 0.6;
        const radius = 0.1 + hashCell(nx, ny, 67) * 0.2;
        holes = Math.max(holes, pore(fx - px, fy - py, radius));
      }
    }
    const detail = 0.89 + (cloud - 0.5) * 0.2 + (speck - 0.5) * 0.05 - holes * 0.2;
    const height = 0.55 + (cloud - 0.5) * 0.3 + (speck - 0.5) * 0.12 - holes * 0.35;
    const roughness = 0.94 + (cloud - 0.5) * 0.06 + holes * 0.05;
    return { detail, height, roughness };
  },
  brick: (u, v) => {
    const rows = 8;
    const cols = 4;
    const rowF = v * rows;
    const row = Math.floor(rowF);
    const fv = rowF - row;
    const offset = (row & 1) * 0.5;
    const colF = u * cols + offset;
    const col = ((Math.floor(colF) % cols) + cols) % cols;
    const fu = colF - Math.floor(colF);
    const dv = Math.min(fv, 1 - fv);
    const du = Math.min(fu, 1 - fu);
    // Растворные швы: горизонтальные шире, вертикальные уже; скруглённые края.
    const mortarH = 1 - smoothstep(0.03, 0.075, dv);
    const mortarV = 1 - smoothstep(0.02, 0.055, du);
    const brickMask = (1 - mortarH) * (1 - mortarV);
    const tone = hashCell(col, row, 53);
    const grain = fbmNoise(u, v, 16, 16, 3, 0.55, 77);
    const mortarGrit = fbmNoise(u, v, 64, 64, 2, 0.5, 83);
    const bevel = smoothstep(0.03, 0.12, dv) * smoothstep(0.02, 0.1, du);
    const brickDetail = 0.8 + tone * 0.1 + (grain - 0.5) * 0.14;
    const mortarDetail = 0.95 + (mortarGrit - 0.5) * 0.1;
    const detail = mix(mortarDetail, brickDetail, brickMask);
    const height =
      0.16 + mortarGrit * 0.08 + brickMask * (0.58 + bevel * 0.1 + (grain - 0.5) * 0.16);
    const roughness = mix(0.98, 0.9 + (tone - 0.5) * 0.06 + (grain - 0.5) * 0.05, brickMask);
    return { detail, height, roughness };
  },
  stone: (u, v) => {
    const mottle = fbmNoise(u, v, 3, 3, 5, 0.58, 71);
    const grain = fbmNoise(u, v, 36, 36, 2, 0.5, 73);
    const ridgeSource = fbmNoise(u, v, 2, 2, 4, 0.55, 79);
    const vein = Math.pow(clamp01(1 - Math.abs(ridgeSource * 2 - 1) * 2.2), 3);
    const detail = 0.85 + mottle * 0.13 + (grain - 0.5) * 0.06 - vein * 0.07;
    const height = 0.35 + mottle * 0.4 + (grain - 0.5) * 0.3 - vein * 0.1;
    const roughness = 0.93 + (mottle - 0.5) * 0.08;
    return { detail, height, roughness };
  },
  linen: (u, v) => {
    // Полотняное переплетение: нити по U и V поочерёдно выходят наверх.
    const threads = 44;
    const tu = u * threads;
    const tv = v * threads;
    const wobbleU = 0.22 * Math.sin(2 * Math.PI * tv + 0.7);
    const wobbleV = 0.22 * Math.sin(2 * Math.PI * tu + 1.9);
    const warp = 0.5 + 0.5 * Math.cos(2 * Math.PI * (tu + wobbleU));
    const weft = 0.5 + 0.5 * Math.cos(2 * Math.PI * (tv + wobbleV));
    const over = 0.5 + 0.5 * Math.sin(Math.PI * tu) * Math.sin(Math.PI * tv);
    const weave = clamp01(0.5 + (warp - 0.5) * 0.55 * (0.6 + over) + (weft - 0.5) * 0.55 * (1.4 - over));
    const slub = fbmNoise(u, v, 4, 4, 4, 0.55, 89);
    const fibre = fbmNoise(u, v, 64, 64, 2, 0.5, 97);
    const detail = 0.82 + weave * 0.13 + (slub - 0.5) * 0.09 + (fibre - 0.5) * 0.03;
    const height = 0.2 + weave * 0.6 + (slub - 0.5) * 0.2 + (fibre - 0.5) * 0.08;
    const roughness = 0.96 + (slub - 0.5) * 0.05;
    return { detail, height, roughness };
  },
  velvet: (u, v) => {
    const nap = fbmNoise(u, v, 72, 72, 3, 0.55, 101);
    const pile = fbmNoise(u, v, 5, 5, 4, 0.55, 103);
    const detail = 0.86 + nap * 0.1 + (pile - 0.5) * 0.07;
    const height = 0.5 + (nap - 0.5) * 0.5 + (pile - 0.5) * 0.25;
    const roughness = 0.95 + (pile - 0.5) * 0.06;
    return { detail, height, roughness };
  },
  satin: (u, v) => {
    // Атлас — гладкая ткань с мягким вытянутым бликом (его даёт анизотропия
    // материала). Частые продольные полосы в картах сильно ослаблены: раньше
    // они читались как штриховка металла/вельвета.
    const streak = valueNoise(u, v, 2, 110, 113);
    const streak2 = valueNoise(u, v, 5, 180, 127);
    const soft = fbmNoise(u, v, 3, 3, 3, 0.5, 131);
    const detail = 0.93 + (streak - 0.5) * 0.032 + (streak2 - 0.5) * 0.012 + (soft - 0.5) * 0.035;
    const height = 0.5 + (streak - 0.5) * 0.08 + (streak2 - 0.5) * 0.028 + (soft - 0.5) * 0.08;
    const roughness = 0.95 + (streak - 0.5) * 0.03 + (soft - 0.5) * 0.04;
    return { detail, height, roughness };
  },
  curtain: (u, v) => {
    // Плотная ткань: мелкое переплетение (заметно слабее, чем у льна) и мягкие неровности,
    // чтобы главным объёмом шторы оставались крупные геометрические складки.
    const threads = 64;
    const tu = u * threads;
    const tv = v * threads;
    const warp = 0.5 + 0.5 * Math.cos(2 * Math.PI * (tu + 0.18 * Math.sin(2 * Math.PI * tv)));
    const weft = 0.5 + 0.5 * Math.cos(2 * Math.PI * (tv + 0.18 * Math.sin(2 * Math.PI * tu)));
    const weave = clamp01(0.5 + (warp - 0.5) * 0.6 + (weft - 0.5) * 0.45);
    const soft = fbmNoise(u, v, 3, 3, 4, 0.55, 137);
    const fibre = fbmNoise(u, v, 56, 56, 2, 0.5, 139);
    const detail = 0.89 + weave * 0.06 + (soft - 0.5) * 0.08 + (fibre - 0.5) * 0.04;
    const height = 0.35 + weave * 0.32 + (soft - 0.5) * 0.3 + (fibre - 0.5) * 0.1;
    const roughness = 0.96 + (soft - 0.5) * 0.05;
    return { detail, height, roughness };
  },
  wood: (u, v) => {
    // Волокна и годовые кольца вдоль V: кольца медленно меняются по U и изгибаются.
    const warp = fbmNoise(u, v, 2, 2, 4, 0.55, 151);
    const rings = 0.5 + 0.5 * Math.sin(2 * Math.PI * (u * 5 + warp * 1.35));
    const longGrain = valueNoise(u, v, 7, 150, 149);
    const broad = valueNoise(u, v, 3, 36, 157);
    const pores = fbmNoise(u, v, 60, 90, 2, 0.5, 163);
    const detail = 0.79 + rings * 0.11 + (longGrain - 0.5) * 0.08 + (broad - 0.5) * 0.06 + (pores - 0.5) * 0.03;
    const height = 0.42 + rings * 0.24 + (longGrain - 0.5) * 0.28 + (broad - 0.5) * 0.14 - (pores > 0.68 ? 0.1 : 0);
    const roughness = 0.95 + (longGrain - 0.5) * 0.08 + (rings - 0.5) * 0.04;
    return { detail, height, roughness };
  },
  marble: (u, v) => {
    const cloud = fbmNoise(u, v, 2, 2, 4, 0.55, 167);
    const turbulence = fbmNoise(u, v, 3, 3, 5, 0.6, 173);
    const ridge = Math.abs(turbulence * 2 - 1);
    const vein = Math.exp(-Math.pow(ridge * 10.5, 2));
    const vein2Source = fbmNoise(u, v, 5, 4, 4, 0.55, 179);
    const vein2 = Math.exp(-Math.pow(Math.abs(vein2Source * 2 - 1) * 13, 2));
    const fine = fbmNoise(u, v, 48, 48, 2, 0.5, 181);
    const detail = 0.93 + (cloud - 0.5) * 0.075 - vein * 0.2 - vein2 * 0.08 + (fine - 0.5) * 0.025;
    const height = 0.5 + (cloud - 0.5) * 0.12 - vein * 0.14 + (fine - 0.5) * 0.06;
    const roughness = 0.9 + (cloud - 0.5) * 0.08 + vein * 0.08;
    return { detail, height, roughness };
  },
};

/**
 * Генерирует карты фактуры семейства (детальную, высот и шероховатости).
 * Детерминированно: тот же family/size/seed даёт те же буферы; значения
 * ограничены [0, 1], NaN/бесконечностей нет.
 */
export function generateMaterialField(
  family: MaterialFamily,
  size: number = TEXTURE_SIZE,
  seedOffset = 0,
): MaterialField {
  const n = Math.max(2, Math.floor(size));
  const detail = new Float32Array(n * n);
  const height = new Float32Array(n * n);
  const roughness = new Float32Array(n * n);
  const generator = GENERATORS[family];
  const baseSeed = SEEDS[family] + seedOffset;
  // Свой seed на семейство: сдвигаем хеш-константу через значение шума.
  const seedInfluence = (hashCell(baseSeed, seedOffset, 9973) - 0.5) * 0.002;
  for (let y = 0; y < n; y += 1) {
    const v = (y + 0.5) / n;
    for (let x = 0; x < n; x += 1) {
      const u = (x + 0.5) / n;
      const sample = generator(u, v);
      const i = y * n + x;
      detail[i] = clamp01(sample.detail + seedInfluence * 0.05);
      height[i] = clamp01(sample.height + seedInfluence);
      roughness[i] = clamp01(sample.roughness);
    }
  }
  return { size: n, detail, height, roughness };
}

/**
 * Нормали из карты высот (центральные разности с заворотом по краям — карта
 * остаётся тайлящейся). Возвращает unit-векторы XYZ в тангенсном пространстве
 * (X — вдоль U, Y — вдоль V, Z — наружу). `strength` — безразмерный масштаб
 * наклона: 1 соответствует разнице высот 0.5 на шаг пикселя.
 */
export function heightToNormal(height: Float32Array, size: number, strength = 1): Float32Array {
  const n = Math.max(2, Math.floor(size));
  const normals = new Float32Array(n * n * 3);
  const wrap = (value: number): number => ((value % n) + n) % n;
  for (let y = 0; y < n; y += 1) {
    for (let x = 0; x < n; x += 1) {
      const left = height[y * n + wrap(x - 1)] as number;
      const right = height[y * n + wrap(x + 1)] as number;
      const down = height[wrap(y - 1) * n + x] as number;
      const up = height[wrap(y + 1) * n + x] as number;
      // Высота растёт к +U/+V → поверхность наклонена к −U/−V.
      const dx = -(right - left) * 0.5 * strength;
      const dy = -(up - down) * 0.5 * strength;
      const inv = 1 / Math.sqrt(dx * dx + dy * dy + 1);
      const i = (y * n + x) * 3;
      normals[i] = dx * inv;
      normals[i + 1] = dy * inv;
      normals[i + 2] = inv;
    }
  }
  return normals;
}

/** Упаковка серой карты (деталь или шероховатость) в RGBA Uint8 для DataTexture. */
export function packGrayscale(values: Float32Array, size: number): Uint8Array {
  const n = Math.max(2, Math.floor(size));
  const data = new Uint8Array(n * n * 4);
  for (let i = 0; i < n * n; i += 1) {
    const value = clamp01(values[i] as number);
    const byte = Math.round(value * 255);
    const o = i * 4;
    data[o] = byte;
    data[o + 1] = byte;
    data[o + 2] = byte;
    data[o + 3] = 255;
  }
  return data;
}

/** Упаковка нормалей (unit XYZ → [0, 255]) в RGBA Uint8; альфа = 255. */
export function packNormalMap(normals: Float32Array, size: number): Uint8Array {
  const n = Math.max(2, Math.floor(size));
  const data = new Uint8Array(n * n * 4);
  for (let i = 0; i < n * n; i += 1) {
    const o = i * 4;
    for (let c = 0; c < 3; c += 1) {
      const value = Math.max(-1, Math.min(1, normals[i * 3 + c] as number));
      data[o + c] = Math.round((value * 0.5 + 0.5) * 255);
    }
    data[o + 3] = 255;
  }
  return data;
}

/* ------------------------------------------------------------------ */
/* Three.js: текстуры, материалы и кэш библиотеки                       */
/* ------------------------------------------------------------------ */

export interface EnvironmentTextureSet {
  detail: THREE.DataTexture;
  normal: THREE.DataTexture;
  roughness: THREE.DataTexture;
}

function makeDataTexture(
  data: Uint8Array,
  size: number,
  name: string,
  colorSpace: THREE.ColorSpace,
  anisotropy: number,
): THREE.DataTexture {
  const texture = new THREE.DataTexture(data, size, size, THREE.RGBAFormat, THREE.UnsignedByteType);
  texture.name = name;
  texture.colorSpace = colorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.flipY = false;
  texture.anisotropy = Math.max(1, Math.floor(anisotropy));
  texture.needsUpdate = true;
  return texture;
}

/** Строит набор из трёх карт семейства (sRGB-деталь, нормали, шероховатость). */
export function buildEnvironmentTextures(
  family: MaterialFamily,
  size: number = TEXTURE_SIZE,
  anisotropy = 4,
): EnvironmentTextureSet {
  const field = generateMaterialField(family, size);
  const normals = heightToNormal(field.height, field.size, NORMAL_STRENGTH[family]);
  return {
    detail: makeDataTexture(
      packGrayscale(field.detail, field.size),
      field.size,
      `${family}:detail`,
      THREE.SRGBColorSpace,
      anisotropy,
    ),
    normal: makeDataTexture(
      packNormalMap(normals, field.size),
      field.size,
      `${family}:normal`,
      THREE.NoColorSpace,
      anisotropy,
    ),
    roughness: makeDataTexture(
      packGrayscale(field.roughness, field.size),
      field.size,
      `${family}:roughness`,
      THREE.NoColorSpace,
      anisotropy,
    ),
  };
}

/** Сила карты высот для нормалей: у гладких фактур меньше, у кладки и плетения больше. */
export const NORMAL_STRENGTH: Record<MaterialFamily, number> = {
  paper: 2,
  plaster: 5,
  concrete: 7,
  brick: 16,
  stone: 9,
  linen: 10,
  velvet: 4,
  satin: 1.2,
  curtain: 5,
  wood: 8,
  marble: 4,
};

interface Recipe {
  roughness: number;
  normalScale: number;
  specularIntensity: number;
  sheen: number;
  sheenRoughness: number;
  /** Насколько осветлить базовый цвет для sheenColor (0 — sheen выключен). */
  sheenLighten: number;
  anisotropy: number;
  anisotropyRotation: number;
  clearcoat: number;
  clearcoatRoughness: number;
}

const BASE_RECIPE: Recipe = {
  roughness: 0.9,
  normalScale: 0.4,
  specularIntensity: 0.5,
  sheen: 0,
  sheenRoughness: 0.8,
  sheenLighten: 0,
  anisotropy: 0,
  anisotropyRotation: 0,
  clearcoat: 0,
  clearcoatRoughness: 0.3,
};

/**
 * Рецепты PBR-материалов по семействам (и оттенкам дерева). Значения — из
 * плана этапа 7: матовые бумага/штукатурка/бетон/камень, выраженная кладка,
 * матовый лён с мягким sheen, глубокий бархат, вытянутый атласный блик,
 * дерево с лёгким лаком, полированный мрамор и спокойный гипс.
 */
const RECIPES: Record<string, Recipe> = {
  paper: { ...BASE_RECIPE, roughness: 0.92, normalScale: 0.14, specularIntensity: 0.32 },
  plaster: { ...BASE_RECIPE, roughness: 0.9, normalScale: 0.36, specularIntensity: 0.48 },
  concrete: { ...BASE_RECIPE, roughness: 0.88, normalScale: 0.55, specularIntensity: 0.46 },
  brick: { ...BASE_RECIPE, roughness: 0.88, normalScale: 1.0, specularIntensity: 0.42 },
  stone: { ...BASE_RECIPE, roughness: 0.82, normalScale: 0.55, specularIntensity: 0.5 },
  linen: {
    ...BASE_RECIPE,
    roughness: 0.93,
    normalScale: 0.5,
    specularIntensity: 0.35,
    sheen: 0.3,
    sheenRoughness: 0.8,
    sheenLighten: 0.22,
  },
  velvet: {
    ...BASE_RECIPE,
    roughness: 0.9,
    normalScale: 0.26,
    specularIntensity: 0.3,
    sheen: 0.95,
    sheenRoughness: 0.58,
    sheenLighten: 0.45,
  },
  satin: {
    ...BASE_RECIPE,
    roughness: 0.32,
    normalScale: 0.32,
    specularIntensity: 0.72,
    sheen: 0.4,
    sheenRoughness: 0.42,
    sheenLighten: 0.3,
    anisotropy: 0.72,
    anisotropyRotation: 0,
  },
  curtain: {
    ...BASE_RECIPE,
    roughness: 0.95,
    normalScale: 0.55,
    specularIntensity: 0.25,
    sheen: 0.22,
    sheenRoughness: 0.85,
    sheenLighten: 0.14,
  },
  wood: {
    ...BASE_RECIPE,
    roughness: 0.62,
    normalScale: 0.5,
    specularIntensity: 0.6,
    clearcoat: 0.08,
    clearcoatRoughness: 0.45,
  },
  wood_light: {
    ...BASE_RECIPE,
    roughness: 0.64,
    normalScale: 0.44,
    specularIntensity: 0.55,
    clearcoat: 0.07,
    clearcoatRoughness: 0.5,
  },
  wood_dark: {
    ...BASE_RECIPE,
    roughness: 0.58,
    normalScale: 0.5,
    specularIntensity: 0.65,
    clearcoat: 0.11,
    clearcoatRoughness: 0.4,
  },
  marble: {
    ...BASE_RECIPE,
    roughness: 0.42,
    normalScale: 0.24,
    specularIntensity: 0.8,
    clearcoat: 0.32,
    clearcoatRoughness: 0.2,
  },
};

/** Ключ рецепта: «wood_light»/«wood_dark» для дерева, иначе просто семейство. */
export function recipeKey(family: MaterialFamily, variant: MaterialVariant = 'default'): string {
  if (family === 'wood' && variant !== 'default') return variant;
  return family;
}

export function recipeFor(family: MaterialFamily, variant: MaterialVariant = 'default'): Recipe {
  return RECIPES[recipeKey(family, variant)] ?? BASE_RECIPE;
}

const WHITE = new THREE.Color(0xffffff);

/**
 * Применяет цвет к материалу окружения без пересоздания карт: меняются только
 * color и производный sheenColor (для тканей с ворсом). Никаких needsUpdate.
 */
export function applyEnvironmentColor(
  material: THREE.MeshPhysicalMaterial,
  family: MaterialFamily,
  colorHex: string,
): void {
  material.color.set(colorHex);
  const recipe = RECIPES[recipeKey(family, 'default')];
  if (material.sheen > 0) {
    const lighten = recipe?.sheenLighten ?? 0.25;
    material.sheenColor.copy(material.color).lerp(WHITE, lighten);
  }
}

/**
 * Создаёт физический материал семейства с переданным набором карт. Цвет
 * задаётся здесь же (и может меняться позже через applyEnvironmentColor).
 */
export function buildEnvironmentMaterial(
  family: MaterialFamily,
  variant: MaterialVariant,
  colorHex: string,
  textures: EnvironmentTextureSet,
): THREE.MeshPhysicalMaterial {
  const recipe = recipeFor(family, variant);
  const material = new THREE.MeshPhysicalMaterial({
    name: `Env:${recipeKey(family, variant)}`,
    color: new THREE.Color(colorHex),
    metalness: 0,
    ior: 1.46,
    envMapIntensity: 0,
    dithering: true,
    roughness: recipe.roughness,
    roughnessMap: textures.roughness,
    map: textures.detail,
    normalMap: textures.normal,
    normalScale: new THREE.Vector2(recipe.normalScale, recipe.normalScale),
    specularIntensity: recipe.specularIntensity,
    sheen: recipe.sheen,
    sheenRoughness: recipe.sheenRoughness,
    sheenColor: new THREE.Color(0xffffff),
    anisotropy: recipe.anisotropy,
    anisotropyRotation: recipe.anisotropyRotation,
    clearcoat: recipe.clearcoat,
    clearcoatRoughness: recipe.clearcoatRoughness,
  });
  if (material.sheen > 0) {
    material.sheenColor.copy(material.color).lerp(WHITE, recipe.sheenLighten);
  }
  return material;
}

function disposeTextureSet(set: EnvironmentTextureSet): void {
  set.detail.dispose();
  set.normal.dispose();
  set.roughness.dispose();
}

export type EnvironmentSlot = 'backdrop' | 'surface';

/**
 * Кэш материалов окружения на два слота (фон и поверхность).
 *
 * Материал держится, пока семейство и оттенок слота не изменились (смена
 * цвета его не пересоздаёт). После смены слота прежний материал освобождается;
 * карты семейства разделяются слотами по счётчику ссылок и освобождаются,
 * когда исчезает последний материал этого семейства — GPU-память не копится.
 */
export class EnvironmentMaterialLibrary {
  private readonly textureCache = new Map<MaterialFamily, { set: EnvironmentTextureSet; refs: number }>();
  private readonly slots = new Map<EnvironmentSlot, { material: THREE.MeshPhysicalMaterial; family: MaterialFamily }>();

  constructor(
    private readonly size: number = TEXTURE_SIZE,
    private readonly anisotropy = 4,
  ) {}

  /** Материал слота; при смене семейства/оттенка старый освобождается. */
  acquire(
    slot: EnvironmentSlot,
    family: MaterialFamily,
    variant: MaterialVariant,
    colorHex: string,
  ): THREE.MeshPhysicalMaterial {
    const key = `Env:${recipeKey(family, variant)}`;
    const existing = this.slots.get(slot);
    if (existing && existing.material.name === key) {
      applyEnvironmentColor(existing.material, family, colorHex);
      return existing.material;
    }
    if (existing) this.releaseSlot(slot);
    const textures = this.acquireTextures(family);
    const material = buildEnvironmentMaterial(family, variant, colorHex, textures);
    this.slots.set(slot, { material, family });
    return material;
  }

  /** Освобождает материал слота и, если на семейство больше нет ссылок, его карты. */
  releaseSlot(slot: EnvironmentSlot): void {
    const current = this.slots.get(slot);
    if (!current) return;
    this.slots.delete(slot);
    current.material.dispose();
    const textures = this.textureCache.get(current.family);
    if (!textures) return;
    textures.refs -= 1;
    if (textures.refs <= 0) {
      disposeTextureSet(textures.set);
      this.textureCache.delete(current.family);
    }
  }

  private acquireTextures(family: MaterialFamily): EnvironmentTextureSet {
    const cached = this.textureCache.get(family);
    if (cached) {
      cached.refs += 1;
      return cached.set;
    }
    const set = buildEnvironmentTextures(family, this.size, this.anisotropy);
    this.textureCache.set(family, { set, refs: 1 });
    return set;
  }

  /** Сколько семейств держат карты в кэше (для тестов и проверок утечек). */
  get cachedFamilies(): number {
    return this.textureCache.size;
  }

  /** Сколько материалов сейчас в слотах. */
  get activeMaterials(): number {
    return this.slots.size;
  }

  /** Полностью освобождает материалы и карты (dispose сцены). */
  dispose(): void {
    for (const slot of [...this.slots.keys()]) this.releaseSlot(slot);
    for (const entry of this.textureCache.values()) disposeTextureSet(entry.set);
    this.textureCache.clear();
  }
}
