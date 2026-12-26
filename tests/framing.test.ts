import { describe, expect, it } from 'vitest';
import {
  FRAME,
  PHOTO_FRAME,
  SILHOUETTE_BOTTOM,
  clampViewPan,
  computeFrame,
  computePhotoFrame,
  layoutInfo,
  panViewByPixels,
  transformPinchView,
  type CameraFrame,
} from '../src/framing';
import { PHOTO_RATIOS } from '../src/photoExport';
import { LIMITS } from '../src/state';

// Полуразмеры бюста после центрирования и масштабирования до высоты 8.
// Размеры взяты из GLB (Poly Haven Marble Bust 01): ширина 0.27175, глубина 0.29971,
// высота 0.51494 в единицах файла → после масштаба 15.5357: 4.2218 × 8 × 4.6563.
const MODEL = {
  halfX: 2.1109094216645428,
  halfY: 4,
  halfZ: 2.328129925024279,
};

function rad(degrees: number): number {
  return (degrees * Math.PI) / 180;
}

/** Проекция точки модели (после поворота Ry(yaw)·Rx(pitch)) в CSS-пиксели кадра. */
function project(frame: CameraFrame, local: [number, number, number], yawDeg: number, pitchDeg: number) {
  const [lx, ly, lz] = local;
  const cp = Math.cos(rad(pitchDeg));
  const sp = Math.sin(rad(pitchDeg));
  const pitchedY = ly * cp - lz * sp;
  const pitchedZ = ly * sp + lz * cp;
  const cy = Math.cos(rad(yawDeg));
  const sy = Math.sin(rad(yawDeg));
  const worldX = lx * cy + pitchedZ * sy;
  const worldZ = -lx * sy + pitchedZ * cy;
  const worldY = pitchedY;

  const focal = frame.height / (2 * Math.tan(rad(frame.fovDeg) / 2));
  const depth = frame.cameraZ - worldZ;
  return {
    x: frame.width / 2 + ((worldX - frame.cameraX) * focal) / depth,
    y: frame.height / 2 - ((worldY - frame.cameraY) * focal) / depth,
    depth,
  };
}

function corners(): Array<[number, number, number]> {
  const result: Array<[number, number, number]> = [];
  for (const sx of [-1, 1]) {
    for (const sy of [-1, 1]) {
      for (const sz of [-1, 1]) {
        result.push([sx * MODEL.halfX, sy * MODEL.halfY, sz * MODEL.halfZ]);
      }
    }
  }
  return result;
}

describe('раскладка', () => {
  it('iPad 1180×820: панель справа, под неё резервируется 368 px', () => {
    const info = layoutInfo(1180, 820);
    expect(info.mode).toBe('side');
    expect(info.phone).toBe(false);
    expect(info.reserveRight).toBe(FRAME.sidePanelWidth + FRAME.sideInset + FRAME.sideGap);
    expect(info.reserveRight).toBe(368);
    expect(info.reserveBottom).toBe(0);
  });

  it('iPad 820×1180: панель снизу, под неё резервируется 328 px', () => {
    const info = layoutInfo(820, 1180);
    expect(info.mode).toBe('bottom');
    expect(info.narrow).toBe(false);
    expect(info.phone).toBe(false);
    expect(info.reserveRight).toBe(0);
    expect(info.reserveBottom).toBe(FRAME.bottomHeight + FRAME.bottomInset + FRAME.bottomGap);
    expect(info.reserveBottom).toBe(328);
  });

  it('широкий портретный экран тоже ставит панель снизу', () => {
    expect(layoutInfo(1024, 1366).mode).toBe('bottom');
    expect(layoutInfo(900, 900).mode).toBe('bottom');
  });

  it('телефон 390×844: нижняя компактная раскладка с телефонным уровнем', () => {
    expect(layoutInfo(390, 844)).toEqual({
      mode: 'bottom',
      narrow: true,
      phone: true,
      reserveRight: 0,
      reserveBottom: 343,
    });
  });

  it.each([
    [360, 800, 326],
    [320, 568, 238],
    [480, 854, 346],
  ])('телефон %i×%i: нижняя панель, narrow и phone, резерв %i', (width, height, reserveBottom) => {
    expect(layoutInfo(width, height)).toEqual({
      mode: 'bottom',
      narrow: true,
      phone: true,
      reserveRight: 0,
      reserveBottom,
    });
  });

  it('нижняя панель телефона = min(340, floor((h − 36) × 0.38)) + 36, высокий телефон упирается в 340', () => {
    for (const [width, height] of [
      [390, 844],
      [360, 800],
      [480, 854],
      [320, 568],
    ]) {
      const info = layoutInfo(width, height);
      const panel = Math.min(
        FRAME.bottomPhoneHeight,
        Math.floor((height - FRAME.bottomInset - FRAME.bottomGap) * FRAME.phoneShortPanelShare),
      );
      expect(info.reserveBottom).toBe(panel + FRAME.bottomInset + FRAME.bottomGap);
      expect(panel).toBeLessThanOrEqual(FRAME.bottomPhoneHeight);
    }
    expect(layoutInfo(390, 1000)).toEqual({
      mode: 'bottom',
      narrow: true,
      phone: true,
      reserveRight: 0,
      reserveBottom: 376,
    });
  });

  it.each([
    [844, 390],
    [740, 360],
    [932, 430],
  ])('телефон в альбоме %i×%i: боковая панель 300 px, резерв 336', (width, height) => {
    expect(layoutInfo(width, height)).toEqual({
      mode: 'side',
      narrow: false,
      phone: true,
      reserveRight: 336,
      reserveBottom: 0,
    });
  });

  it('481×854 — уже не телефон: прежняя узкая нижняя раскладка', () => {
    expect(layoutInfo(481, 854)).toEqual({
      mode: 'bottom',
      narrow: true,
      phone: false,
      reserveRight: 0,
      reserveBottom: 412,
    });
  });

  it('регрессия: 540×900 и iPad сохраняют все прежние поля', () => {
    expect(layoutInfo(540, 900)).toEqual({
      mode: 'bottom',
      narrow: true,
      phone: false,
      reserveRight: 0,
      reserveBottom: 412,
    });
    expect(layoutInfo(820, 1180)).toEqual({
      mode: 'bottom',
      narrow: false,
      phone: false,
      reserveRight: 0,
      reserveBottom: 328,
    });
    expect(layoutInfo(1180, 820)).toEqual({
      mode: 'side',
      narrow: false,
      phone: false,
      reserveRight: 368,
      reserveBottom: 0,
    });
    expect(layoutInfo(900, 900)).toEqual({
      mode: 'bottom',
      narrow: false,
      phone: false,
      reserveRight: 0,
      reserveBottom: 328,
    });
    expect(layoutInfo(1024, 1366)).toEqual({
      mode: 'bottom',
      narrow: false,
      phone: false,
      reserveRight: 0,
      reserveBottom: 328,
    });
  });

  it('регрессия: короткие широкие настольные окна не становятся телефоном', () => {
    for (const [width, height] of [
      [1180, 430],
      [1280, 430],
      [1366, 500],
      [1180, 500],
      [1920, 500],
    ]) {
      expect(layoutInfo(width, height)).toEqual({
        mode: 'side',
        narrow: false,
        phone: false,
        reserveRight: 368,
        reserveBottom: 0,
      });
    }
  });

  it('регрессия: окна 4:3 в альбоме остаются прежней нижней раскладкой', () => {
    for (const [width, height] of [
      [640, 480],
      [700, 500],
    ]) {
      expect(layoutInfo(width, height)).toEqual({
        mode: 'bottom',
        narrow: false,
        phone: false,
        reserveRight: 0,
        reserveBottom: 328,
      });
    }
    // 480×360 — ещё не телефон в альбоме (соотношение сторон 1.33 < 1.6).
    expect(layoutInfo(480, 360)).toEqual({
      mode: 'bottom',
      narrow: true,
      phone: false,
      reserveRight: 0,
      reserveBottom: 412,
    });
  });

  it('раскладка не зависит от положения света и панели — только от размеров окна', () => {
    expect(layoutInfo(1180, 820)).toEqual(layoutInfo(1180, 820));
  });
});

describe('кадр камеры', () => {
  it('1180×820: центр головы в середине свободной области слева от панели', () => {
    const frame = computeFrame(1180, 820, 1);
    expect(frame.centerX).toBe(406);
    expect(frame.centerY).toBe(410);
    expect(frame.baseScale).toBeCloseTo(61.395, 2);
    expect(frame.pxPerUnit).toBeCloseTo(frame.baseScale, 12);
    const origin = project(frame, [0, 0, 0], 0, 0);
    expect(origin.x).toBeCloseTo(406, 9);
    expect(origin.y).toBeCloseTo(410, 9);
    // Свободная область не пересекается с будущей панелью.
    expect(frame.centerX + 370).toBeLessThan(1180 - 368 + 1);
  });

  it('820×1180: центр головы в середине свободной области над панелью', () => {
    const frame = computeFrame(820, 1180, 1);
    expect(frame.centerX).toBe(410);
    expect(frame.centerY).toBe(426);
    expect(frame.baseScale).toBeCloseTo(62.0, 2);
    const origin = project(frame, [0, 0, 0], 0, 0);
    expect(origin.x).toBeCloseTo(410, 9);
    expect(origin.y).toBeCloseTo(426, 9);
  });

  it('при любом масштабе центр головы остаётся на том же месте экрана', () => {
    for (const [w, h] of [
      [1180, 820],
      [820, 1180],
    ]) {
      const base = computeFrame(w, h, 1);
      for (const zoom of [LIMITS.zoomMin, 0.8, 1, 1.35, LIMITS.zoomMax]) {
        const frame = computeFrame(w, h, zoom);
        const origin = project(frame, [0, 0, 0], 0, 0);
        expect(origin.x).toBeCloseTo(base.centerX, 9);
        expect(origin.y).toBeCloseTo(base.centerY, 9);
        expect(frame.pxPerUnit).toBeCloseTo(frame.baseScale * zoom, 9);
        expect(frame.cameraZ).toBeCloseTo(frame.distance, 12);
        // Масштаб на плоскости центра головы совпадает с baseScale × zoom.
        const atCenter = project(frame, [1, 0, 0], 0, 0);
        expect(atCenter.x - origin.x).toBeCloseTo(frame.baseScale * zoom, 9);
      }
    }
  });

  it('масштаб в пределах допустимого и защищён от мусора', () => {
    const normal = computeFrame(1180, 820, 1.2);
    expect(computeFrame(1180, 820, 99)).toEqual(computeFrame(1180, 820, LIMITS.zoomMax));
    expect(computeFrame(1180, 820, -5)).toEqual(computeFrame(1180, 820, LIMITS.zoomMin));
    expect(computeFrame(1180, 820, Number.NaN)).toEqual(computeFrame(1180, 820, 1));
    expect(normal.pxPerUnit).toBeGreaterThan(computeFrame(1180, 820, 1).pxPerUnit);
  });

  it('вертикальный угол обзора 28° и корректный aspect', () => {
    const frame = computeFrame(820, 1180, 1);
    expect(frame.fovDeg).toBe(28);
    // Видимая высота мира на плоскости центра = 2·d·tan(fov/2); в пикселях это высота окна.
    const visibleHeightWorld = 2 * frame.distance * Math.tan(rad(frame.fovDeg) / 2);
    expect(visibleHeightWorld * frame.pxPerUnit).toBeCloseTo(1180, 6);
  });

  it('размеры окна не могут быть нулевыми или отрицательными', () => {
    const frame = computeFrame(0, 0, 1);
    expect(frame.width).toBe(1);
    expect(frame.height).toBe(1);
    expect(Number.isFinite(frame.cameraZ)).toBe(true);
  });
});

describe('кадр фотографии «В Фото»', () => {
  /**
   * Проекция углов габарита бюста в кадр фотографии: камера в (0,0,distance)
   * смотрит в начало координат, fov = 28°, размер кадра w×h пикселей.
   * Возвращает максимальные |u| и |v| в долях полуширины/полувысоты кадра.
   */
  function worstExtent(width: number, height: number, zoom: number): { u: number; v: number; distance: number } {
    const frame = computePhotoFrame(width, height, zoom);
    const focal = height / (2 * Math.tan(rad(frame.fovDeg) / 2));
    let worstU = 0;
    let worstV = 0;
    for (let yaw = 0; yaw < 360; yaw += 3) {
      for (let pitch = -24; pitch <= 24; pitch += 3) {
        for (const sx of [-1, 1]) {
          for (const sy of [-1, 1]) {
            for (const sz of [-1, 1]) {
              const lx = sx * MODEL.halfX;
              const ly = sy * MODEL.halfY;
              const lz = sz * MODEL.halfZ;
              const cy = Math.cos(rad(yaw));
              const syw = Math.sin(rad(yaw));
              const cp = Math.cos(rad(pitch));
              const sp = Math.sin(rad(pitch));
              const pitchedY = ly * cp - lz * sp;
              const pitchedZ = ly * sp + lz * cp;
              const wx = lx * cy + pitchedZ * syw;
              const wz = -lx * syw + pitchedZ * cy;
              const depth = frame.distance - wz;
              const px = width / 2 + (wx * focal) / depth;
              const py = height / 2 - (pitchedY * focal) / depth;
              worstU = Math.max(worstU, Math.abs((px - width / 2) / (width / 2)));
              worstV = Math.max(worstV, Math.abs((py - height / 2) / (height / 2)));
            }
          }
        }
      }
    }
    return { u: worstU, v: worstV, distance: frame.distance };
  }

  it('при zoom = 1 весь бюст целиком в каждом из пяти форматов и при любом повороте/наклоне', () => {
    for (const ratio of PHOTO_RATIOS) {
      const extent = worstExtent(ratio.width, ratio.height, 1);
      expect(extent.distance).toBeGreaterThan(5);
      expect(Number.isFinite(extent.distance)).toBe(true);
      expect(extent.u).toBeLessThan(0.92);
      expect(extent.v).toBeLessThan(0.98);
    }
  });

  it('центр бюста проецируется точно в центр каждого формата', () => {
    for (const ratio of PHOTO_RATIOS) {
      const frame = computePhotoFrame(ratio.width, ratio.height, 1);
      expect(frame.fovDeg).toBe(28);
      const focal = ratio.height / (2 * Math.tan(rad(frame.fovDeg) / 2));
      // Камера в (0, 0, distance) смотрит в начало координат.
      const project = (x: number, y: number, z: number) => [
        ratio.width / 2 + (x * focal) / (frame.distance - z),
        ratio.height / 2 - (y * focal) / (frame.distance - z),
      ];
      expect(project(0, 0, 0)).toEqual([ratio.width / 2, ratio.height / 2]);
      // Симметричные точки слева/справа от центра остаются симметричными.
      const left = project(-0.5, 0.4, 0.2);
      const right = project(0.5, 0.4, 0.2);
      expect(left[0] + right[0]).toBeCloseTo(ratio.width, 9);
      expect(left[1]).toBeCloseTo(right[1], 9);
      // Точка ближе к камере кажется крупнее (перспектива, а не плоская проекция).
      const far = project(0.5, 0, -1);
      const nearPoint = project(0.5, 0, 1);
      expect(Math.abs(nearPoint[0] - ratio.width / 2)).toBeGreaterThan(
        Math.abs(far[0] - ratio.width / 2),
      );
    }
  });

  it('масштаб zoom приближает или отдаляет камеру ровно обратно пропорционально', () => {
    const base = computePhotoFrame(1888, 2360, 1);
    const near = computePhotoFrame(1888, 2360, 1.9);
    const far = computePhotoFrame(1888, 2360, 0.55);
    expect(near.distance).toBeCloseTo(base.distance / 1.9, 9);
    expect(far.distance).toBeCloseTo(base.distance / 0.55, 9);
    expect(far.distance).toBeGreaterThan(base.distance);
    expect(near.distance).toBeLessThan(base.distance);
  });

  it('кадр зависит только от размеров PNG и zoom; nan/мусор дают обычный zoom = 1', () => {
    expect(computePhotoFrame(2360, 2360, 1)).toEqual(computePhotoFrame(2360, 2360, 1));
    expect(computePhotoFrame(2360, 2360, Number.NaN)).toEqual(computePhotoFrame(2360, 2360, 1));
    expect(computePhotoFrame(2360, 2360, 100)).toEqual(computePhotoFrame(2360, 2360, 1.9));
    expect(computePhotoFrame(2360, 2360, 0.01)).toEqual(computePhotoFrame(2360, 2360, 0.55));
    expect(PHOTO_FRAME.padding).toBeGreaterThan(0.9);
    expect(PHOTO_FRAME.padding).toBeLessThan(1);
  });
});

describe('силуэт при крайних поворотах не заходит под панель (zoom = 1)', () => {
  const viewports: Array<[number, number]> = [
    [1180, 820],
    [820, 1180],
    [900, 820],
    [1024, 768],
    [1180, 820 + 0.1],
    [390, 844],
    [360, 800],
    [320, 568],
    [480, 854],
    [844, 390],
    [740, 360],
    [932, 430],
  ];

  it.each(viewports)('%i×%i: все углы и наклоны головы помещаются в свободную область', (w, h) => {
    const frame = computeFrame(w, h, 1);
    const info = layoutInfo(w, h);
    const left = 1;
    const top = 1;
    const right = w - info.reserveRight - 1;
    const bottom = h - info.reserveBottom - 1;
    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;
    for (let yaw = 0; yaw < 360; yaw += 2) {
      for (const pitch of [LIMITS.pitchMin, -12, 0, 12, LIMITS.pitchMax]) {
        for (const corner of corners()) {
          const p = project(frame, corner, yaw, pitch);
          expect(p.depth).toBeGreaterThan(0);
          minX = Math.min(minX, p.x);
          maxX = Math.max(maxX, p.x);
          minY = Math.min(minY, p.y);
          maxY = Math.max(maxY, p.y);
        }
      }
    }
    expect(minX).toBeGreaterThan(left);
    expect(maxX).toBeLessThan(right);
    expect(minY).toBeGreaterThan(top);
    expect(maxY).toBeLessThan(bottom);
  });

  it('на iPad-размерах остаётся заметный воздух до панели и краёв', () => {
    for (const [w, h] of [
      [1180, 820],
      [820, 1180],
    ]) {
      const frame = computeFrame(w, h, 1);
      const info = layoutInfo(w, h);
      let halfWidth = 0;
      let halfHeight = 0;
      for (let yaw = 0; yaw < 360; yaw += 2) {
        for (const pitch of [LIMITS.pitchMin, 0, LIMITS.pitchMax]) {
          for (const corner of corners()) {
            const p = project(frame, corner, yaw, pitch);
            halfWidth = Math.max(halfWidth, Math.abs(p.x - frame.centerX));
            halfHeight = Math.max(halfHeight, Math.abs(p.y - frame.centerY));
          }
        }
      }
      const freeHalfWidth = (w - info.reserveRight) / 2;
      const freeHalfHeight = (h - info.reserveBottom) / 2;
      // Самый тесный случай — 1180×820 при yaw ≈ 156° и наклоне −24°: слева остаётся ~24 px.
      expect(freeHalfWidth - halfWidth).toBeGreaterThan(20);
      expect(freeHalfHeight - halfHeight).toBeGreaterThan(20);
    }
  });
});

describe('телефон: над панелью остаётся место для силуэта при запасе сверху', () => {
  const PHONES: Array<[number, number]> = [
    [390, 844],
    [360, 800],
    [480, 854],
    [320, 568],
  ];
  const RESERVES = [56, 120];

  it.each(PHONES.flatMap(([w, h]) => RESERVES.map((reserveTop) => [w, h, reserveTop] as const)))(
    '%i×%i, reserveTop = %i: ≥40% высоты над панелью и зазор ≥16 px до её верхней границы',
    (width, height, reserveTop) => {
      const info = layoutInfo(width, height);
      const frame = computeFrame(width, height, 1, reserveTop);
      expect(info.phone).toBe(true);
      expect(frame.layout).toEqual(info);
      expect(frame.layout.phone).toBe(true);
      // Высота свободной области над панелью — доля от высоты над панелью
      // (height − reserveBottom), а не от полной высоты экрана.
      const usableHeight = height - info.reserveBottom - reserveTop;
      expect(usableHeight).toBeGreaterThanOrEqual(0.4 * (height - info.reserveBottom));
      // Низ силуэта считается так же, как в src/main.ts (SILHOUETTE_BOTTOM):
      // y = height/2 − (SILHOUETTE_BOTTOM − cameraY) × pxPerUnit. Верхняя
      // граница резерва (height − reserveBottom) на 24 px выше реальной панели
      // (bottomGap), поэтому зазор здесь консервативнее фактического.
      const silhouetteBottom = height / 2 - (SILHOUETTE_BOTTOM - frame.cameraY) * frame.pxPerUnit;
      const reserveTopEdge = height - info.reserveBottom;
      expect(reserveTopEdge - silhouetteBottom).toBeGreaterThanOrEqual(16);
      expect(silhouetteBottom).toBeGreaterThan(frame.centerY);
      expect(silhouetteBottom).toBeLessThan(reserveTopEdge);
      expect(Number.isFinite(frame.baseScale) && frame.baseScale > 0).toBe(true);
    },
  );

  it('резерв 120 px на 360×800 не упирается в предел main.ts (height − reserveBottom − 140)', () => {
    const info = layoutInfo(360, 800);
    const maxReserve = Math.max(0, 800 - info.reserveBottom - 140);
    expect(maxReserve).toBeGreaterThan(120);
  });
});

describe('верхний отступ кадра для крупного текста (reserveTop, этап 2)', () => {
  it('без аргумента и с reserveTop = 0 кадр совпадает с этапом 1', () => {
    for (const [w, h] of [
      [1180, 820],
      [820, 1180],
      [540, 900],
    ]) {
      const oldFrame = computeFrame(w, h, 1);
      expect(computeFrame(w, h, 1, 0)).toEqual(oldFrame);
    }
  });

  it('отступ только опускает центр и уменьшает масштаб, не сдвигая по горизонтали', () => {
    const base = computeFrame(540, 900, 1);
    const frame = computeFrame(540, 900, 1, 90);
    expect(frame.centerX).toBe(base.centerX);
    expect(frame.centerY).toBeGreaterThan(base.centerY);
    expect(frame.centerY).toBeCloseTo(90 + (900 - base.layout.reserveBottom - 90) / 2, 9);
    expect(frame.baseScale).toBeLessThan(base.baseScale);
    expect(frame.centerY + base.layout.reserveBottom).toBeLessThan(900);
    // Центр головы по-прежнему проецируется в центр свободной области.
    const origin = project(frame, [0, 0, 0], 0, 0);
    expect(origin.x).toBeCloseTo(frame.centerX, 9);
    expect(origin.y).toBeCloseTo(frame.centerY, 9);
    expect(frame.baseScale).toBeCloseTo(frame.pxPerUnit, 9);
  });

  it('верх головы при reserveTop оказывается ниже запрошенной границы', () => {
    const frame = computeFrame(540, 900, 1, 140);
    // Расчётная вершина модели (высота 8, центр в начале координат) — centerY − 4·pxPerUnit.
    expect(frame.centerY - 4 * frame.pxPerUnit).toBeGreaterThan(140);
  });

  it('мусор и слишком большой reserveTop безопасно ограничиваются', () => {
    const frame = computeFrame(820, 1180, 1, 10_000);
    expect(Number.isFinite(frame.centerY)).toBe(true);
    expect(Number.isFinite(frame.baseScale)).toBe(true);
    expect(frame.baseScale).toBeGreaterThan(0);
    expect(frame.centerY).toBeLessThan(1180);
    expect(computeFrame(820, 1180, 1, Number.NaN)).toEqual(computeFrame(820, 1180, 1, 0));
    expect(computeFrame(820, 1180, 1, -50)).toEqual(computeFrame(820, 1180, 1, 0));
  });

  it('на обычных размерах этапа 1 верх головы остаётся ниже верхних кнопок (≥ 12 px запаса)', () => {
    const normalChromeBottom = 14 + 50; // top + высота кнопок при обычном тексте
    for (const [w, h] of [
      [820, 1180],
      [1180, 820],
      [540, 900],
    ]) {
      const frame = computeFrame(w, h, 1, 0);
      const headTop = frame.centerY - 4 * frame.pxPerUnit;
      expect(headTop).toBeGreaterThan(normalChromeBottom + 12);
    }
  });
});

describe('свободное кадрирование: кадр можно перемещать при любом масштабе', () => {
  const IPAD = [820, 1180] as const;

  it('clampViewPan ограничивает сдвиг ±panMax одинаково при любом масштабе и не зависит от размера окна', () => {
    for (const zoom of [LIMITS.zoomMin, 0.8, 1, 1.2, LIMITS.zoomMax]) {
      // Сдвиг достижим при любом масштабе, включая исходный и уменьшенный.
      expect(clampViewPan(...IPAD, zoom, 2, -3)).toEqual({ x: 2, y: -3 });
      // Граница одна для всех масштабов — ±panMax.
      expect(clampViewPan(...IPAD, zoom, 99, -99)).toEqual({ x: LIMITS.panMax, y: -LIMITS.panMax });
      expect(clampViewPan(320, 568, zoom, -99, 99)).toEqual({ x: -LIMITS.panMax, y: LIMITS.panMax });
    }
    // Мусорные значения не ломают сдвиг: нечисловое и бесконечность → 0.
    expect(clampViewPan(...IPAD, 1, Number.NaN, Number.POSITIVE_INFINITY)).toEqual({ x: 0, y: 0 });
    expect(clampViewPan(Number.NaN, Number.POSITIVE_INFINITY, 1, 99, -99)).toEqual({
      x: LIMITS.panMax,
      y: -LIMITS.panMax,
    });
    // Прежний зум-зависимый бюджет снят.
    expect(FRAME).not.toHaveProperty('panRange');
  });

  it('computeFrame сдвигает камеру так, что центр головы уходит на pan × масштаб', () => {
    const frame = computeFrame(...IPAD, 1.9, 0, 0.8, -0.6);
    expect(frame.panX).toBeCloseTo(0.8, 9);
    expect(frame.panY).toBeCloseTo(-0.6, 9);
    const origin = project(frame, [0, 0, 0], 0, 0);
    expect(origin.x).toBeCloseTo(frame.centerX + frame.panX * frame.pxPerUnit, 6);
    expect(origin.y).toBeCloseTo(frame.centerY + frame.panY * frame.pxPerUnit, 6);
    // Слишком большой сдвиг молча ограничивается, кадр не улетает.
    const clamped = computeFrame(...IPAD, 1.9, 0, 100, 100);
    expect(clamped.panX).toBe(LIMITS.panMax);
    expect(clamped.panY).toBe(LIMITS.panMax);
    expect(Number.isFinite(clamped.cameraX)).toBe(true);
    // При zoom = 1 сдвиг тоже полноценный.
    const unit = computeFrame(...IPAD, 1, 0, 1, -1);
    expect(unit.panX).toBe(1);
    expect(unit.panY).toBe(-1);
  });

  it('panViewByPixels ведёт кадр за пальцем при любом масштабе, включая zoom = 1 и 0.55', () => {
    for (const zoom of [LIMITS.zoomMin, 1, LIMITS.zoomMax]) {
      const base = computeFrame(...IPAD, zoom);
      const moved = panViewByPixels(...IPAD, zoom, 0, 0, 80, -60);
      expect(moved.x * base.pxPerUnit).toBeCloseTo(80, 6);
      expect(moved.y * base.pxPerUnit).toBeCloseTo(-60, 6);
    }
    // Упор в границу ±panMax: повторный сдвиг в ту же сторону не уводит кадр дальше.
    for (const zoom of [LIMITS.zoomMin, 1, LIMITS.zoomMax]) {
      const edge = panViewByPixels(...IPAD, zoom, 0, 0, 100000, 100000);
      expect(edge).toEqual({ x: LIMITS.panMax, y: LIMITS.panMax });
      const again = panViewByPixels(...IPAD, zoom, edge.x, edge.y, 1000, 1000);
      expect(again).toEqual(edge);
    }
  });

  it('при zoom = 1 голова Давида уводится в левую треть кадра без изменения ориентации', () => {
    const base = computeFrame(...IPAD, 1, 0, 0, 0);
    const origin = project(base, [0, 0, 0], 0, 0);
    // Треть ширины кадра левее центра: 820 / 3 ≈ 273.3 px вместо 410 px.
    const dxPx = IPAD[0] / 3 - base.centerX;
    const shifted = panViewByPixels(...IPAD, 1, 0, 0, dxPx, 0);
    const panned = computeFrame(...IPAD, 1, 0, shifted.x, shifted.y);
    const movedOrigin = project(panned, [0, 0, 0], 0, 0);
    expect(movedOrigin.x).toBeCloseTo(IPAD[0] / 3, 1);
    expect(movedOrigin.y).toBeCloseTo(origin.y, 6);
    expect(movedOrigin.x - origin.x).toBeCloseTo(dxPx, 6);
    // Сдвиг — чистый перенос: масштаб тот же, ось +X модели по-прежнему смотрит вправо,
    // а разность проекций точек на плоскости лица не меняется (ориентация не тронута).
    expect(panned.pxPerUnit).toBe(base.pxPerUnit);
    expect(panned.cameraZ).toBe(base.cameraZ);
    expect(panned.cameraY).toBe(base.cameraY);
    const rightBase = project(base, [1, 0, 0], 0, 0);
    const rightPanned = project(panned, [1, 0, 0], 0, 0);
    const upBase = project(base, [0, 1, 0], 0, 0);
    const upPanned = project(panned, [0, 1, 0], 0, 0);
    expect(rightPanned.x - rightBase.x).toBeCloseTo(dxPx, 6);
    expect(rightPanned.y - rightBase.y).toBeCloseTo(0, 6);
    expect(upPanned.x - upBase.x).toBeCloseTo(dxPx, 6);
    expect(upPanned.y - upBase.y).toBeCloseTo(0, 6);
    expect(rightPanned.x - upPanned.x).toBeCloseTo(rightBase.x - upBase.x, 6);
    // И на уменьшенном масштабе тот же сдвиг тоже достижим (левый край).
    const small = computeFrame(...IPAD, LIMITS.zoomMin, 0, -LIMITS.panMax, 0);
    expect(small.panX).toBe(-LIMITS.panMax);
    expect(project(small, [0, 0, 0], 0, 0).x).toBeLessThan(project(base, [0, 0, 0], 0, 0).x);
  });

  it('pinch на месте (два пальца вместе) двигает кадр при zoom = 1 и в пределах границ', () => {
    const px = computeFrame(...IPAD, 1).pxPerUnit;
    const moved = transformPinchView({
      width: IPAD[0],
      height: IPAD[1],
      zoom: 1,
      panX: 0,
      panY: 0,
      factor: 1,
      fromX: 410,
      fromY: 500,
      toX: 470,
      toY: 560,
    });
    expect(moved.zoom).toBe(1);
    expect(moved.panX * px).toBeCloseTo(60, 6);
    expect(moved.panY * px).toBeCloseTo(60, 6);
    // Сдвиг за границу ограничивается ±panMax.
    const edge = transformPinchView({
      width: IPAD[0],
      height: IPAD[1],
      zoom: 1,
      panX: 3.9,
      panY: -3.9,
      factor: 1,
      fromX: 0,
      fromY: 0,
      toX: 100000,
      toY: -100000,
    });
    expect(edge.panX).toBe(LIMITS.panMax);
    expect(edge.panY).toBe(-LIMITS.panMax);
  });

  it('pinch удерживает точку между пальцами под ними при изменении масштаба', () => {
    const width = IPAD[0];
    const height = IPAD[1];
    const base = computeFrame(width, height, 1);
    const fromX = 520;
    const fromY = 330;
    const worldX = (fromX - base.centerX) / base.pxPerUnit;
    const worldY = (fromY - base.centerY) / base.pxPerUnit;
    const next = transformPinchView({
      width,
      height,
      zoom: 1,
      panX: 0,
      panY: 0,
      factor: 1.5,
      fromX,
      fromY,
      toX: fromX,
      toY: fromY,
    });
    expect(next.zoom).toBeCloseTo(1.5, 9);
    const pxAfter = base.baseScale * next.zoom;
    const screenAfterX = base.centerX + (next.panX + worldX) * pxAfter;
    const screenAfterY = base.centerY + (next.panY + worldY) * pxAfter;
    expect(screenAfterX).toBeCloseTo(fromX, 6);
    expect(screenAfterY).toBeCloseTo(fromY, 6);
    expect(next.panX).toBeLessThan(0); // приближали справа от центра — кадр ушёл влево
  });

  it('уменьшение масштаба ниже 1 сохраняет накопленный сдвиг кадра', () => {
    const before = transformPinchView({
      width: IPAD[0],
      height: IPAD[1],
      zoom: 1.9,
      panX: 0,
      panY: 0,
      factor: 1,
      fromX: 410,
      fromY: 500,
      toX: 470,
      toY: 560,
    });
    const px = computeFrame(...IPAD, 1.9).pxPerUnit;
    expect(before.panX * px).toBeCloseTo(60, 6);
    expect(before.panY * px).toBeCloseTo(60, 6);
    // Возврат к zoom = 1 вокруг центра кадра (410, 426) не сбрасывает сдвиг.
    const back = transformPinchView({
      width: IPAD[0],
      height: IPAD[1],
      zoom: 1.9,
      panX: before.panX,
      panY: before.panY,
      factor: 1 / 1.9,
      fromX: 410,
      fromY: 426,
      toX: 410,
      toY: 426,
    });
    expect(back.zoom).toBeCloseTo(1, 9);
    expect(back.panX).toBeCloseTo(before.panX, 9);
    expect(back.panY).toBeCloseTo(before.panY, 9);
    // Дальше вниз до 0.55 — сдвиг тоже сохраняется (в мировых единицах).
    const smaller = transformPinchView({
      width: IPAD[0],
      height: IPAD[1],
      zoom: back.zoom,
      panX: back.panX,
      panY: back.panY,
      factor: LIMITS.zoomMin / back.zoom,
      fromX: 410,
      fromY: 426,
      toX: 410,
      toY: 426,
    });
    expect(smaller.zoom).toBeCloseTo(LIMITS.zoomMin, 9);
    expect(smaller.panX).toBeCloseTo(before.panX, 9);
    expect(smaller.panY).toBeCloseTo(before.panY, 9);
  });

  it('мусорные аргументы pinch не ломают кадр', () => {
    const next = transformPinchView({
      width: IPAD[0],
      height: IPAD[1],
      zoom: Number.NaN,
      panX: Number.NaN,
      panY: Number.POSITIVE_INFINITY,
      factor: -5,
      fromX: Number.NaN,
      fromY: Number.NaN,
      toX: Number.NaN,
      toY: Number.NaN,
    });
    expect(next.zoom).toBe(1);
    expect(next.panX).toBe(0);
    expect(next.panY).toBe(0);
  });
});
