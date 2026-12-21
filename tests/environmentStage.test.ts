import { describe, expect, it } from 'vitest';
import { BACKDROP_IDS, PEDESTAL_IDS, SURFACE_IDS } from '../src/environment';
import { ENV_WORLD, pedestalBlocks, surfaceApronZ, type Bounds3 } from '../src/environmentMath';
import {
  SURFACE_FOLD_AMPLITUDE,
  TEXTURE_TILE,
  createCycloramaGeometry,
  createSurfaceGeometry,
  foldsForBackdrop,
} from '../src/environmentStage';

const HOUDON: Bounds3 = { minX: -2.33, maxX: 2.33, minY: -4.12, maxY: 3.28, minZ: -2.71, maxZ: 2.71 };

interface MeshStats {
  positions: Float32Array;
  normals: Float32Array;
  uvs: Float32Array;
  count: number;
}

function stats(geometry: ReturnType<typeof createCycloramaGeometry>): MeshStats {
  const positions = geometry.getAttribute('position').array as Float32Array;
  const normals = geometry.getAttribute('normal').array as Float32Array;
  const uvs = geometry.getAttribute('uv').array as Float32Array;
  return { positions, normals, uvs, count: positions.length / 3 };
}

function allFinite(values: Float32Array): boolean {
  for (const value of values) if (!Number.isFinite(value)) return false;
  return true;
}

describe('геометрия циклорамы', () => {
  it('для каждого из 9 фонов строится конечная геометрия с UV и индексами', () => {
    for (const id of BACKDROP_IDS) {
      const geometry = createCycloramaGeometry(id, true);
      const s = stats(geometry);
      expect(s.count, id).toBeGreaterThan(100);
      expect(allFinite(s.positions), id).toBe(true);
      expect(allFinite(s.normals), id).toBe(true);
      expect(allFinite(s.uvs), id).toBe(true);
      expect(geometry.getIndex()?.count ?? 0).toBeGreaterThan(0);
      expect(geometry.boundingBox).not.toBeNull();
      geometry.dispose();
    }
  });

  it('стена смотрит в комнату (+Z), пол — вверх (+Y), скругление связывает их без дыр', () => {
    const geometry = createCycloramaGeometry('plaster', true);
    const s = stats(geometry);
    let wall = 0;
    let floor = 0;
    let arc = 0;
    for (let i = 0; i < s.count; i += 1) {
      const x = s.positions[i * 3] as number;
      const y = s.positions[i * 3 + 1] as number;
      const z = s.positions[i * 3 + 2] as number;
      const nx = s.normals[i * 3] as number;
      const ny = s.normals[i * 3 + 1] as number;
      const nz = s.normals[i * 3 + 2] as number;
      expect(Math.hypot(nx, ny, nz), `vertex ${i}`).toBeCloseTo(1, 4);
      if (Math.abs(z - ENV_WORLD.wallZ) < 1e-6 && y <= ENV_WORLD.floorY + ENV_WORLD.curveRadius + 0.01) {
        if (y > ENV_WORLD.floorY + 0.01) {
          // Стена над скруглением и юбка под полом.
          expect(nz, `стена vertex ${i}`).toBeGreaterThan(0.99);
          wall += 1;
        }
      }
      if (Math.abs(y - ENV_WORLD.floorY) < 1e-6 && z >= ENV_WORLD.wallZ + ENV_WORLD.curveRadius - 1e-6) {
        expect(ny, `пол vertex ${i}`).toBeGreaterThan(0.99);
        floor += 1;
      }
      if (x === undefined) arc += 1;
    }
    expect(wall).toBeGreaterThan(10);
    expect(floor).toBeGreaterThan(10);
    expect(arc).toBe(0);
    geometry.dispose();
  });

  it('геометрия циклорамы тянется от верха стены до farZ и на всю полуширину', () => {
    const geometry = createCycloramaGeometry('brick', true);
    const box = geometry.boundingBox!;
    expect(box.min.y).toBeLessThanOrEqual(ENV_WORLD.wallSkirtBottom + 1e-6);
    expect(box.max.y).toBeCloseTo(ENV_WORLD.wallTop, 5);
    expect(box.min.x).toBeCloseTo(-ENV_WORLD.halfWidth, 5);
    expect(box.max.x).toBeCloseTo(ENV_WORLD.halfWidth, 5);
    expect(box.min.z).toBeGreaterThanOrEqual(ENV_WORLD.wallZ - 1e-6);
    expect(box.max.z).toBeCloseTo(ENV_WORLD.farZ, 5);
    geometry.dispose();
  });

  it('гладкие фоны плоские (z стены = wallZ), а тканевые имеют объёмные складки', () => {
    for (const id of BACKDROP_IDS) {
      const spec = foldsForBackdrop(id);
      const geometry = createCycloramaGeometry(id, false);
      const s = stats(geometry);
      let minZ = Number.POSITIVE_INFINITY;
      let maxZ = Number.NEGATIVE_INFINITY;
      for (let i = 0; i < s.count; i += 1) {
        const z = s.positions[i * 3 + 2] as number;
        minZ = Math.min(minZ, z);
        maxZ = Math.max(maxZ, z);
      }
      if (spec.amplitude === 0) {
        expect(maxZ - minZ, `${id} должен быть плоским`).toBeLessThan(1e-6);
        expect(maxZ).toBeCloseTo(ENV_WORLD.wallZ, 5);
      } else {
        expect(maxZ - minZ, `${id} должен иметь складки`).toBeGreaterThan(spec.amplitude * 0.8);
        // Складки уходят и внутрь комнаты, и вглубь от плоскости стены, но не дальше амплитуды.
        expect(minZ).toBeGreaterThanOrEqual(ENV_WORLD.wallZ - spec.amplitude - 1e-5);
        expect(maxZ).toBeLessThanOrEqual(ENV_WORLD.wallZ + spec.amplitude + 1e-5);
        expect(maxZ).toBeGreaterThan(ENV_WORLD.wallZ + spec.amplitude * 0.8);
      }
      geometry.dispose();
    }
    // Штора — самые крупные складки, лён/бархат/атлас — мягкие небольшие.
    expect(foldsForBackdrop('curtain').amplitude).toBeGreaterThan(0.35);
    for (const id of ['linen', 'velvet', 'satin'] as const) {
      expect(foldsForBackdrop(id).amplitude).toBeGreaterThan(0.05);
      expect(foldsForBackdrop(id).amplitude).toBeLessThanOrEqual(0.15);
    }
  });

  it('складки шторы спадают к полу: внизу стены и на скруглении/полу смещения нет', () => {
    const geometry = createCycloramaGeometry('curtain', true);
    const s = stats(geometry);
    let maxArcZ = -Infinity;
    let arcVertices = 0;
    for (let i = 0; i < s.count; i += 1) {
      const y = s.positions[i * 3 + 1] as number;
      const z = s.positions[i * 3 + 2] as number;
      // Вершины скругления: между полом и началом дуги, впереди плоскости стены.
      if (
        y > ENV_WORLD.floorY + 0.01 &&
        y < ENV_WORLD.floorY + ENV_WORLD.curveRadius - 0.01 &&
        z > ENV_WORLD.wallZ + 0.001 &&
        z <= ENV_WORLD.wallZ + ENV_WORLD.curveRadius + 1e-4
      ) {
        maxArcZ = Math.max(maxArcZ, z);
        arcVertices += 1;
      }
    }
    expect(arcVertices).toBeGreaterThan(20);
    // На дуге складок нет: её z не выходит за геометрический радиус скругления.
    expect(maxArcZ).toBeLessThanOrEqual(ENV_WORLD.wallZ + ENV_WORLD.curveRadius + 1e-4);
    geometry.dispose();
  });

  it('без пола (поверхность не выбрана) циклорама — только стена с юбкой, без пола вперёд', () => {
    for (const id of BACKDROP_IDS) {
      const geometry = createCycloramaGeometry(id, false);
      const box = geometry.boundingBox!;
      const amplitude = foldsForBackdrop(id).amplitude;
      expect(box.max.z, id).toBeLessThanOrEqual(ENV_WORLD.wallZ + amplitude + 1e-5);
      if (amplitude === 0) expect(box.max.z, id).toBeCloseTo(ENV_WORLD.wallZ, 5);
      expect(box.min.y, id).toBeCloseTo(ENV_WORLD.wallSkirtBottom, 5);
      expect(box.max.y, id).toBeCloseTo(ENV_WORLD.wallTop, 5);
      geometry.dispose();
    }
  });
});

describe('геометрия поверхности', () => {
  it('каждая из 11 поверхностей строится без NaN и с корректным bounding box', () => {
    for (const id of SURFACE_IDS) {
      const geometry = createSurfaceGeometry(id, HOUDON.minY, HOUDON);
      const s = stats(geometry);
      expect(s.count, id).toBeGreaterThan(20);
      expect(allFinite(s.positions), id).toBe(true);
      expect(allFinite(s.normals), id).toBe(true);
      expect(allFinite(s.uvs), id).toBe(true);
      expect(geometry.boundingBox, id).not.toBeNull();
      const box = geometry.boundingBox!;
      const amplitude = SURFACE_FOLD_AMPLITUDE[id] ?? 0;
      expect(box.max.y, id).toBeLessThanOrEqual(HOUDON.minY + amplitude + 1e-5);
      expect(box.max.y, id).toBeGreaterThanOrEqual(HOUDON.minY - 1e-5);
      if (PEDESTAL_IDS.includes(id as never)) {
        expect(box.min.y, id).toBeCloseTo(ENV_WORLD.floorY, 5);
      } else {
        expect(box.min.y, id).toBeCloseTo(ENV_WORLD.apronBottom, 5);
        expect(box.max.x, id).toBeCloseTo(ENV_WORLD.halfWidth, 5);
        expect(box.min.z, id).toBeCloseTo(ENV_WORLD.wallZ, 5);
        expect(box.max.z, id).toBeCloseTo(ENV_WORLD.farZ, 5);
      }
      geometry.dispose();
    }
  });

  it('верх столешницы смотрит вверх, ровный у модели (seatY), а фартук — вперёд (+Z)', () => {
    for (const id of ['wood_light', 'marble', 'linen', 'velvet', 'satin', 'plaster', 'stone', 'wood_dark'] as const) {
      const geometry = createSurfaceGeometry(id, HOUDON.minY, HOUDON);
      const s = stats(geometry);
      const apronZ = surfaceApronZ(HOUDON);
      let top = 0;
      let apron = 0;
      let contactMin = Number.POSITIVE_INFINITY;
      let contactMax = Number.NEGATIVE_INFINITY;
      for (let i = 0; i < s.count; i += 1) {
        const x = s.positions[i * 3] as number;
        const y = s.positions[i * 3 + 1] as number;
        const z = s.positions[i * 3 + 2] as number;
        const ny = s.normals[i * 3 + 1] as number;
        const nz = s.normals[i * 3 + 2] as number;
        if (Math.abs(z - apronZ) < 1e-5 && y < HOUDON.minY - 0.01) {
          expect(nz, `${id} фартук vertex ${i}`).toBeGreaterThan(0.95);
          apron += 1;
        } else if (Math.abs(y - HOUDON.minY) < 1e-5 && z < apronZ - 0.01) {
          expect(ny, `${id} верх vertex ${i}`).toBeGreaterThan(0.95);
          top += 1;
          if (Math.hypot(x, z) < 3.2) {
            contactMin = Math.min(contactMin, y);
            contactMax = Math.max(contactMax, y);
          }
        }
      }
      expect(top, id).toBeGreaterThan(10);
      expect(apron, id).toBeGreaterThan(5);
      expect(contactMin, `${id}: под моделью ровно seatY`).toBeCloseTo(HOUDON.minY, 5);
      expect(contactMax, `${id}: под моделью нет бугров`).toBeCloseTo(HOUDON.minY, 5);
      // Над фартуком нет паразитного «потолка»: верхних граней выше seatY (плюс складки) нет.
      const box = geometry.boundingBox!;
      expect(box.max.y).toBeLessThanOrEqual(HOUDON.minY + (SURFACE_FOLD_AMPLITUDE[id] ?? 0) + 1e-5);
      geometry.dispose();
    }
  });

  it('тканевые плоскости имеют мягкие складки вне следа модели и не ниже seatY', () => {
    for (const id of ['linen', 'velvet', 'satin'] as const) {
      const amplitude = SURFACE_FOLD_AMPLITUDE[id]!;
      expect(amplitude).toBeGreaterThan(0.02);
      expect(amplitude).toBeLessThanOrEqual(0.06);
      const geometry = createSurfaceGeometry(id, HOUDON.minY, HOUDON);
      const s = stats(geometry);
      const apronZ = surfaceApronZ(HOUDON);
      let maxY = -Infinity;
      let lifted = 0;
      let minY = Infinity;
      for (let i = 0; i < s.count; i += 1) {
        const x = s.positions[i * 3] as number;
        const y = s.positions[i * 3 + 1] as number;
        const z = s.positions[i * 3 + 2] as number;
        if (Math.abs(z - apronZ) < 1e-5 && y < HOUDON.minY - 0.01) continue; // фартук
        minY = Math.min(minY, y);
        maxY = Math.max(maxY, y);
        if (y > HOUDON.minY + 0.01) lifted += 1;
        // В пределах следа модели (радиус 3.2) складок нет.
        if (Math.hypot(x, z) < 3.2) expect(y, `${id} след модели`).toBeCloseTo(HOUDON.minY, 5);
      }
      expect(maxY, id).toBeLessThanOrEqual(HOUDON.minY + amplitude + 1e-6);
      expect(maxY, id).toBeGreaterThan(HOUDON.minY + amplitude * 0.3);
      expect(lifted, id).toBeGreaterThan(50);
      expect(minY, id).toBeCloseTo(HOUDON.minY, 5);
      geometry.dispose();
    }
    // Нетканевые плоскости идеально плоские.
    for (const id of ['wood_light', 'marble', 'stone', 'plaster'] as const) {
      const geometry = createSurfaceGeometry(id, HOUDON.minY, HOUDON);
      const s = stats(geometry);
      const apronZ = surfaceApronZ(HOUDON);
      for (let i = 0; i < s.count; i += 1) {
        const z = s.positions[i * 3 + 2] as number;
        const y = s.positions[i * 3 + 1] as number;
        if (Math.abs(z - apronZ) < 1e-5 && y < HOUDON.minY - 0.01) continue;
        expect(y, id).toBeCloseTo(HOUDON.minY, 6);
      }
      geometry.dispose();
    }
  });

  it('постамент устойчив: ровно три бруса, низ на полу, верх на seatY, грани смотрят наружу', () => {
    for (const seatY of [HOUDON.minY, -4.39, -3.0, -3.6]) {
      const geometry = createSurfaceGeometry('pedestal_marble', seatY, HOUDON);
      const s = stats(geometry);
      const blocks = pedestalBlocks(seatY);
      expect(s.count).toBe(blocks.length * 24);
      const box = geometry.boundingBox!;
      expect(box.min.y).toBeCloseTo(ENV_WORLD.floorY, 5);
      expect(box.max.y).toBeCloseTo(seatY, 5);
      expect(box.max.x).toBeCloseTo(ENV_WORLD.pedestal.baseWidth / 2, 5);
      expect(box.min.x).toBeCloseTo(-ENV_WORLD.pedestal.baseWidth / 2, 5);
      // Нормали всех граней направлены от центра бруса наружу.
      for (let i = 0; i < s.count; i += 1) {
        expect(Math.hypot(s.normals[i * 3]!, s.normals[i * 3 + 1]!, s.normals[i * 3 + 2]!)).toBeCloseTo(1, 5);
      }
      // Верхняя грань карниза (нормаль +Y, y = seatY) имеет ширину карниза.
      let topVerts = 0;
      for (let i = 0; i < s.count; i += 1) {
        const y = s.positions[i * 3 + 1] as number;
        const ny = s.normals[i * 3 + 1] as number;
        if (Math.abs(y - seatY) < 1e-6 && ny > 0.99) topVerts += 1;
      }
      expect(topVerts).toBe(4);
      geometry.dispose();
    }
  });

  it('размеры тайлов текстур заданы для каждого семейства и положительны', () => {
    for (const value of Object.values(TEXTURE_TILE)) {
      expect(value).toBeGreaterThan(1);
      expect(value).toBeLessThanOrEqual(32);
    }
    expect(TEXTURE_TILE.brick).toBeGreaterThan(TEXTURE_TILE.plaster);
  });
});
