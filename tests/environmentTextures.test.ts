import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { BACKDROPS, SURFACES, type MaterialFamily } from '../src/environment';
import {
  EnvironmentMaterialLibrary,
  NORMAL_STRENGTH,
  applyEnvironmentColor,
  buildEnvironmentMaterial,
  buildEnvironmentTextures,
  fbmNoise,
  generateMaterialField,
  heightToNormal,
  packGrayscale,
  packNormalMap,
  recipeFor,
  recipeKey,
  valueNoise,
} from '../src/environmentTextures';

const ALL_FAMILIES: MaterialFamily[] = [
  'paper',
  'plaster',
  'concrete',
  'brick',
  'stone',
  'linen',
  'velvet',
  'satin',
  'curtain',
  'wood',
  'marble',
];

function stats(values: Float32Array): { min: number; max: number; mean: number; variance: number; finite: boolean } {
  let min = Number.POSITIVE_INFINITY;
  let max = Number.NEGATIVE_INFINITY;
  let sum = 0;
  let finite = true;
  for (const value of values) {
    if (!Number.isFinite(value)) finite = false;
    min = Math.min(min, value);
    max = Math.max(max, value);
    sum += value;
  }
  const mean = sum / values.length;
  let sq = 0;
  for (const value of values) sq += (value - mean) ** 2;
  return { min, max, mean, variance: sq / values.length, finite };
}

describe('чистые генераторы шума', () => {
  it('valueNoise детерминирован, ограничен [0,1] и бесшовен по тайлу', () => {
    for (const [x, y] of [[0, 0], [0.1, 0.2], [0.5, 0.5], [0.999, 0.001], [0.37, 0.81]]) {
      const a = valueNoise(x, y, 7, 5, 42);
      const b = valueNoise(x, y, 7, 5, 42);
      expect(a).toBe(b);
      expect(a).toBeGreaterThanOrEqual(0);
      expect(a).toBeLessThan(1);
    }
    // Точка за правым краем тайла совпадает с точкой у левого (заворот ячеек).
    expect(valueNoise(1.25, 0.3, 6, 4, 7)).toBeCloseTo(valueNoise(0.25, 0.3, 6, 4, 7), 12);
    expect(valueNoise(0.3, 1.4, 6, 4, 7)).toBeCloseTo(valueNoise(0.3, 0.4, 6, 4, 7), 12);
    // Разные seed дают разные значения, а шум не константа.
    const samples = new Set<number>();
    for (let i = 0; i < 50; i += 1) samples.add(valueNoise(i / 50, i / 37, 8, 8, 3));
    expect(samples.size).toBeGreaterThan(30);
  });

  it('fbmNoise ограничен [0,1], детерминирован и не зависит от числа октав в крайних точках', () => {
    for (const octaves of [1, 2, 4, 6]) {
      for (const [x, y] of [[0, 0], [0.2, 0.7], [0.99, 0.01], [0.5, 0.5]]) {
        const v = fbmNoise(x, y, 3, 5, octaves, 0.5, 99);
        expect(v).toBe(fbmNoise(x, y, 3, 5, octaves, 0.5, 99));
        expect(v).toBeGreaterThanOrEqual(0);
        expect(v).toBeLessThanOrEqual(1);
      }
    }
    expect(fbmNoise(0.3, 0.6, 4, 4, 1, 0.5, 1)).toBe(valueNoise(0.3, 0.6, 4, 4, 1));
  });
});

describe('карты фактур: детерминизм, диапазоны, вариативность', () => {
  const SIZE = 32;

  it.each(ALL_FAMILIES)('%s: карты детерминированы, конечны, в [0,1] и различаются', (family) => {
    const a = generateMaterialField(family, SIZE);
    const b = generateMaterialField(family, SIZE);
    expect(a.size).toBe(SIZE);
    expect(a.detail.length).toBe(SIZE * SIZE);
    expect(a.height.length).toBe(SIZE * SIZE);
    expect(a.roughness.length).toBe(SIZE * SIZE);
    expect(Array.from(a.detail)).toEqual(Array.from(b.detail));
    expect(Array.from(a.height)).toEqual(Array.from(b.height));
    expect(Array.from(a.roughness)).toEqual(Array.from(b.roughness));
    for (const name of ['detail', 'height', 'roughness'] as const) {
      const s = stats(a[name]);
      expect(s.finite, `${family}.${name} finite`).toBe(true);
      expect(s.min, `${family}.${name} min`).toBeGreaterThanOrEqual(0);
      expect(s.max, `${family}.${name} max`).toBeLessThanOrEqual(1);
      expect(s.variance, `${family}.${name} variance`).toBeGreaterThan(1e-5);
    }
    // Детальные карты светло-серые: множитель к цвету не затемняет материал ниже ~0.7.
    const detail = stats(a.detail);
    expect(detail.mean, `${family} detail mean`).toBeGreaterThan(0.75);
    expect(detail.max, `${family} detail max`).toBeLessThanOrEqual(1);
  });

  it('разные семейства дают разные фактуры, а размер 64 согласован с 32 по смыслу', () => {
    const paper = generateMaterialField('paper', SIZE);
    const brick = generateMaterialField('brick', SIZE);
    expect(Array.from(paper.detail)).not.toEqual(Array.from(brick.detail));
    expect(Array.from(paper.height)).not.toEqual(Array.from(brick.height));
    const big = generateMaterialField('marble', 64);
    expect(big.size).toBe(64);
    expect(stats(big.height).variance).toBeGreaterThan(1e-5);
    expect(stats(big.detail).finite).toBe(true);
  });

  it('карты тайлятся: разница на стыке краёв не больше типичной разницы соседних пикселей', () => {
    for (const family of ['plaster', 'linen', 'wood', 'marble', 'brick'] as const) {
      const field = generateMaterialField(family, 48);
      const n = field.size;
      let typical = 0;
      let count = 0;
      for (let y = 0; y < n; y += 1) {
        for (let x = 0; x < n - 1; x += 1) {
          typical += Math.abs(field.height[y * n + x + 1]! - field.height[y * n + x]!);
          count += 1;
        }
      }
      typical /= count;
      let seam = 0;
      for (let y = 0; y < n; y += 1) seam += Math.abs(field.height[y * n]! - field.height[y * n + n - 1]!);
      seam /= n;
      // На стыке нет скачка больше, чем в 3 раза от типичного шага фактуры.
      expect(seam, family).toBeLessThan(Math.max(0.02, typical * 3));
    }
  });

  it('brick рисует кладку: в швах высота ниже, раствор светлее, а кирпичи различаются тоном', () => {
    const n = 128;
    const field = generateMaterialField('brick', n);
    const mortarHeight: number[] = [];
    const brickHeight: number[] = [];
    const mortarDetail: number[] = [];
    const brickDetail: number[] = [];
    for (let y = 0; y < n; y += 1) {
      const v = (y + 0.5) / n;
      const rowF = v * 8;
      const row = Math.floor(rowF);
      const fv = rowF - row;
      const dv = Math.min(fv, 1 - fv);
      for (let x = 0; x < n; x += 1) {
        const u = (x + 0.5) / n;
        const colF = u * 4 + (row & 1) * 0.5;
        const fu = colF - Math.floor(colF);
        const du = Math.min(fu, 1 - fu);
        const i = y * n + x;
        if (dv < 0.03 || du < 0.02) {
          mortarHeight.push(field.height[i]!);
          mortarDetail.push(field.detail[i]!);
        } else if (dv > 0.1 && du > 0.08) {
          brickHeight.push(field.height[i]!);
          brickDetail.push(field.detail[i]!);
        }
      }
    }
    const mean = (a: number[]) => a.reduce((s, v) => s + v, 0) / a.length;
    expect(mortarHeight.length).toBeGreaterThan(200);
    expect(brickHeight.length).toBeGreaterThan(1000);
    expect(mean(brickHeight)).toBeGreaterThan(mean(mortarHeight) + 0.3);
    // Деталь шва светлее (раствор), кладка темнее (цвет-множитель).
    expect(mean(mortarDetail)).toBeGreaterThan(mean(brickDetail) + 0.05);
    const s = stats(Float32Array.from(brickDetail));
    expect(s.variance).toBeGreaterThan(1e-4);
  });

  it('heightToNormal даёт единичные нормали с Z>0, ровная высота → (0,0,1), подъём к +U даёт X<0', () => {
    const flat = new Float32Array(16).fill(0.5);
    const flatNormals = heightToNormal(flat, 4, 5);
    for (let i = 0; i < 16; i += 1) {
      expect(flatNormals[i * 3]).toBeCloseTo(0, 6);
      expect(flatNormals[i * 3 + 1]).toBeCloseTo(0, 6);
      expect(flatNormals[i * 3 + 2]).toBeCloseTo(1, 6);
    }
    // Периодический подъём к +U (синус тайлится по краю, в отличие от линейного скачка).
    const ramp = new Float32Array(16);
    for (let y = 0; y < 4; y += 1) {
      for (let x = 0; x < 4; x += 1) ramp[y * 4 + x] = 0.5 + 0.25 * Math.sin((2 * Math.PI * x) / 4);
    }
    const rampNormals = heightToNormal(ramp, 4, 1);
    // В точке x=0 высота растёт к +U → нормаль наклонена к −U.
    expect(rampNormals[0]).toBeLessThan(0);
    expect(rampNormals[1]).toBeCloseTo(0, 6);
    expect(rampNormals[2]).toBeGreaterThan(0.9);
    for (const family of ALL_FAMILIES) {
      const field = generateMaterialField(family, 32);
      const normals = heightToNormal(field.height, 32, NORMAL_STRENGTH[family]);
      expect(normals.length).toBe(32 * 32 * 3);
      let nonFlat = 0;
      for (let i = 0; i < 32 * 32; i += 1) {
        const x = normals[i * 3] as number;
        const y = normals[i * 3 + 1] as number;
        const z = normals[i * 3 + 2] as number;
        expect(Number.isFinite(x) && Number.isFinite(y) && Number.isFinite(z), family).toBe(true);
        expect(Math.hypot(x, y, z), family).toBeCloseTo(1, 5);
        expect(z, family).toBeGreaterThan(0);
        if (Math.abs(x) + Math.abs(y) > 0.02) nonFlat += 1;
      }
      expect(nonFlat, `${family} normal variety`).toBeGreaterThan(10);
    }
  });

  it('упаковщики дают RGBA-буферы корректной длины и значений', () => {
    const field = generateMaterialField('plaster', 16);
    const gray = packGrayscale(field.detail, 16);
    expect(gray.length).toBe(16 * 16 * 4);
    for (let i = 0; i < 16 * 16; i += 1) {
      expect(gray[i * 4]).toBe(gray[i * 4 + 1]);
      expect(gray[i * 4 + 1]).toBe(gray[i * 4 + 2]);
      expect(gray[i * 4 + 3]).toBe(255);
      expect(gray[i * 4]).toBe(Math.round(Math.max(0, Math.min(1, field.detail[i]!)) * 255));
    }
    const rough = packGrayscale(field.roughness, 16);
    expect(rough.length).toBe(gray.length);
    // Выход за диапазон ограничивается.
    const clamped = packGrayscale(new Float32Array([-1, 0, 1, 2]), 2);
    expect(clamped[0]).toBe(0);
    expect(clamped[8]).toBe(255);
    const normals = heightToNormal(field.height, 16, 8);
    const packed = packNormalMap(normals, 16);
    expect(packed.length).toBe(16 * 16 * 4);
    for (let i = 0; i < 16 * 16; i += 1) {
      expect(packed[i * 4 + 3]).toBe(255);
      // Восстановленная нормаль снова единичная.
      const x = (packed[i * 4]! / 255) * 2 - 1;
      const y = (packed[i * 4 + 1]! / 255) * 2 - 1;
      const z = (packed[i * 4 + 2]! / 255) * 2 - 1;
      expect(Math.hypot(x, y, z)).toBeCloseTo(1, 1.5);
    }
  });
});

describe('PBR-рецепты материалов окружения', () => {
  const size = 16;
  const textures = new Map<MaterialFamily, ReturnType<typeof buildEnvironmentTextures>>();
  const getTextures = (family: MaterialFamily) => {
    let set = textures.get(family);
    if (!set) {
      set = buildEnvironmentTextures(family, size, 2);
      textures.set(family, set);
    }
    return set;
  };

  it('все семейства материалов покрыты рецептами и каталог ссылается только на них', () => {
    for (const item of [...BACKDROPS, ...SURFACES]) {
      expect(ALL_FAMILIES).toContain(item.material);
      expect(() => recipeFor(item.material)).not.toThrow();
      expect(recipeFor(item.material).roughness).toBeGreaterThan(0.2);
      expect(recipeFor(item.material).roughness).toBeLessThanOrEqual(1);
    }
    expect(recipeKey('wood', 'wood_light')).toBe('wood_light');
    expect(recipeKey('wood', 'wood_dark')).toBe('wood_dark');
    expect(recipeKey('marble', 'wood_dark')).toBe('marble');
    expect(recipeKey('wood', 'default')).toBe('wood');
  });

  it('buildEnvironmentTextures делает три DataTexture с повторением, мипмапами и анизотропией', () => {
    const set = buildEnvironmentTextures('linen', 64, 3);
    expect(set.detail.image.width).toBe(64);
    expect(set.normal.image.width).toBe(64);
    expect(set.roughness.image.width).toBe(64);
    for (const texture of [set.detail, set.normal, set.roughness]) {
      expect(texture.wrapS).toBe(1000); // THREE.RepeatWrapping
      expect(texture.wrapT).toBe(1000);
      expect(texture.generateMipmaps).toBe(true);
      expect(texture.anisotropy).toBe(3);
      expect(texture.version).toBeGreaterThan(0);
      expect(texture.image.data.length).toBe(64 * 64 * 4);
    }
    expect(set.detail.colorSpace).toBe('srgb');
    expect(set.normal.colorSpace).toBe('');
    expect(set.roughness.colorSpace).toBe('');
    // Анизотропия не меньше единицы даже при нуле на входе.
    expect(buildEnvironmentTextures('paper', 32, 0).detail.anisotropy).toBe(1);
    set.detail.dispose();
    set.normal.dispose();
    set.roughness.dispose();
  });

  it.each(ALL_FAMILIES)('%s: рецепт — физический материал с metalness 0, ior 1.45–1.5, envMapIntensity 0, dithering', (family) => {
    const material = buildEnvironmentMaterial(family, 'default', '#c8a472', getTextures(family));
    expect(material).toBeInstanceOf(THREE.MeshPhysicalMaterial);
    expect(material.metalness).toBe(0);
    expect(material.ior).toBeGreaterThanOrEqual(1.45);
    expect(material.ior).toBeLessThanOrEqual(1.5);
    expect(material.envMapIntensity).toBe(0);
    expect(material.dithering).toBe(true);
    expect(material.map).toBe(getTextures(family).detail);
    expect(material.normalMap).toBe(getTextures(family).normal);
    expect(material.roughnessMap).toBe(getTextures(family).roughness);
    expect(material.normalScale.x).toBeGreaterThan(0);
    expect(material.normalScale.x).toBe(recipeFor(family).normalScale);
    const recipe = recipeFor(family);
    expect(material.roughness).toBe(recipe.roughness);
    material.dispose();
  });

  it('рецепты соответствуют требованиям: матовые фактуры, бархат, атлас, дерево, мрамор, гипс', () => {
    // Бумага/штукатурка/бетон/кирпич/камень — матовые.
    expect(recipeFor('paper').roughness).toBeGreaterThanOrEqual(0.88);
    expect(recipeFor('plaster').roughness).toBeGreaterThanOrEqual(0.85);
    expect(recipeFor('concrete').roughness).toBeGreaterThanOrEqual(0.85);
    expect(recipeFor('brick').roughness).toBeGreaterThanOrEqual(0.85);
    expect(recipeFor('brick').normalScale).toBeGreaterThanOrEqual(0.8);
    expect(recipeFor('stone').roughness).toBeGreaterThanOrEqual(0.8);
    expect(recipeFor('stone').roughness).toBeLessThanOrEqual(0.86);
    expect(recipeFor('paper').normalScale).toBeLessThanOrEqual(0.2);
    // Лён — матовый, мягкий sheen.
    expect(recipeFor('linen').roughness).toBeGreaterThanOrEqual(0.9);
    expect(recipeFor('linen').sheen).toBeGreaterThan(0.2);
    expect(recipeFor('linen').sheen).toBeLessThanOrEqual(0.4);
    expect(recipeFor('linen').sheenRoughness).toBeGreaterThanOrEqual(0.75);
    // Бархат — высокий sheen и мягкая шероховатость ворса.
    expect(recipeFor('velvet').sheen).toBeGreaterThanOrEqual(0.8);
    expect(recipeFor('velvet').sheen).toBeLessThanOrEqual(1.0);
    expect(recipeFor('velvet').sheenRoughness).toBeGreaterThanOrEqual(0.5);
    expect(recipeFor('velvet').sheenRoughness).toBeLessThanOrEqual(0.65);
    expect(recipeFor('velvet').roughness).toBeGreaterThanOrEqual(0.88);
    // Атлас — гладкий, с выраженной анизотропией.
    expect(recipeFor('satin').roughness).toBeGreaterThanOrEqual(0.25);
    expect(recipeFor('satin').roughness).toBeLessThanOrEqual(0.35);
    expect(recipeFor('satin').anisotropy).toBeGreaterThanOrEqual(0.6);
    expect(recipeFor('satin').anisotropy).toBeLessThanOrEqual(0.85);
    // Дерево — лёгкий лак, светлое и тёмное отличаются рецептами.
    const wood = recipeFor('wood', 'wood_light');
    const dark = recipeFor('wood', 'wood_dark');
    for (const recipe of [wood, dark]) {
      expect(recipe.roughness).toBeGreaterThanOrEqual(0.55);
      expect(recipe.roughness).toBeLessThanOrEqual(0.68);
      expect(recipe.clearcoat).toBeGreaterThanOrEqual(0.05);
      expect(recipe.clearcoat).toBeLessThanOrEqual(0.12);
    }
    expect(wood.clearcoat).not.toBe(dark.clearcoat);
    expect(dark.roughness).not.toBe(wood.roughness);
    // Мрамор — мягкий полированный блеск через clearcoat.
    expect(recipeFor('marble').roughness).toBeGreaterThanOrEqual(0.35);
    expect(recipeFor('marble').roughness).toBeLessThanOrEqual(0.5);
    expect(recipeFor('marble').clearcoat).toBeGreaterThanOrEqual(0.25);
    expect(recipeFor('marble').clearcoat).toBeLessThanOrEqual(0.4);
    expect(recipeFor('marble').clearcoatRoughness).toBeGreaterThanOrEqual(0.15);
    expect(recipeFor('marble').clearcoatRoughness).toBeLessThanOrEqual(0.3);
    // Гипс — спокойная матовая фактура.
    expect(recipeFor('plaster').roughness).toBeGreaterThanOrEqual(0.85);
    expect(recipeFor('plaster').roughness).toBeLessThanOrEqual(0.92);
    // Штора — плотная матовая ткань без пластикового блеска.
    expect(recipeFor('curtain').roughness).toBeGreaterThanOrEqual(0.92);
    expect(recipeFor('curtain').specularIntensity).toBeLessThanOrEqual(0.3);
  });

  it('sheenColor бархата и атласа осветляется от базового цвета, а смена цвета не пересоздаёт карты', () => {
    const lib = new EnvironmentMaterialLibrary(16, 2);
    const velvetRed = lib.acquire('backdrop', 'velvet', 'default', '#6d2733');
    const redSheen = velvetRed.sheenColor.clone();
    expect(velvetRed.sheenColor.r).toBeGreaterThan(velvetRed.color.r);
    expect(velvetRed.sheenColor.getHSL({ h: 0, s: 0, l: 0 }).l).toBeGreaterThan(
      velvetRed.color.getHSL({ h: 0, s: 0, l: 0 }).l,
    );
    const map = velvetRed.map;
    const normalMap = velvetRed.normalMap;
    const version = velvetRed.version;
    velvetRed.color.set('#2f5a48');
    applyEnvironmentColor(velvetRed, 'velvet', '#2f5a48');
    expect(velvetRed.map).toBe(map);
    expect(velvetRed.normalMap).toBe(normalMap);
    expect(velvetRed.version).toBe(version); // needsUpdate не выставлялся
    expect(velvetRed.sheenColor.g).toBeGreaterThan(velvetRed.sheenColor.r);
    expect(velvetRed.sheenColor.g).toBeGreaterThan(velvetRed.color.g);
    expect(velvetRed.sheenColor).not.toEqual(redSheen);

    const satin = lib.acquire('backdrop', 'satin', 'default', '#2e4d7c');
    expect(satin.anisotropy).toBeGreaterThan(0.6);
    expect(satin.sheen).toBeGreaterThan(0);
    expect(satin.sheenColor.b).toBeGreaterThan(satin.color.b);

    const linen = lib.acquire('backdrop', 'linen', 'default', '#d8cbb4');
    expect(linen.sheen).toBeGreaterThan(0);
    const wood = lib.acquire('surface', 'wood', 'wood_dark', '#6b452c');
    expect(wood.sheen).toBe(0);
    expect(wood.clearcoat).toBeGreaterThan(0);
    lib.dispose();
  });

  it('кэш библиотеки переиспользует материал при смене цвета и делит карты между слотами', () => {
    const lib = new EnvironmentMaterialLibrary(16, 2);
    expect(lib.activeMaterials).toBe(0);
    expect(lib.cachedFamilies).toBe(0);
    const a = lib.acquire('backdrop', 'plaster', 'default', '#e6dfd2');
    expect(lib.activeMaterials).toBe(1);
    expect(lib.cachedFamilies).toBe(1);
    const map = a.map;
    // Повторный выбор того же семейства с другим цветом — тот же материал и карты, новый цвет.
    const a2 = lib.acquire('backdrop', 'plaster', 'default', '#c07a5e');
    expect(a2).toBe(a);
    expect(a.color.getHexString()).toBe('c07a5e');
    expect(a.map).toBe(map);
    // Второй слот того же семейства делит карты, но получает свой материал.
    const table = lib.acquire('surface', 'plaster', 'default', '#e2ded6');
    expect(table).not.toBe(a);
    expect(table.map).toBe(map);
    expect(lib.activeMaterials).toBe(2);
    expect(lib.cachedFamilies).toBe(1);
    // Смена семейства фона освобождает старый материал, но карты plaster ещё нужны поверхности.
    const velvet = lib.acquire('backdrop', 'velvet', 'default', '#6d2733');
    expect(velvet).not.toBe(a);
    expect(lib.activeMaterials).toBe(2);
    expect(lib.cachedFamilies).toBe(2);
    // Смена семейства поверхности освобождает plaster полностью.
    const marble = lib.acquire('surface', 'marble', 'default', '#e4e0d8');
    expect(marble).not.toBe(table);
    expect(lib.activeMaterials).toBe(2);
    expect(lib.cachedFamilies).toBe(2);
    // Дерево-вариант: смена wood_light → wood_dark пересоздаёт материал (другой рецепт).
    const light = lib.acquire('surface', 'wood', 'wood_light', '#c8a472');
    const dark = lib.acquire('surface', 'wood', 'wood_dark', '#6b452c');
    expect(dark).not.toBe(light);
    expect(dark.name).toBe('Env:wood_dark');
    expect(lib.activeMaterials).toBe(2);
    expect(lib.cachedFamilies).toBe(2);
    // Отпускание слота без замены и полный dispose очищают кэш.
    lib.dispose();
    expect(lib.activeMaterials).toBe(0);
    expect(lib.cachedFamilies).toBe(0);
  });
});
