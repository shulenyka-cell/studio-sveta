import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it, vi } from 'vitest';
import {
  EXPORT_BACKGROUND,
  FREE_PNG_LONG_SIDE,
  PNG_MIME_TYPE,
  PHOTO_RATIOS,
  PHOTO_VARIANTS,
  canSharePngFile,
  canvasToPngBlob,
  classifyShareFailure,
  cropBackgroundPlacement,
  findPhotoVariant,
  findPhotoRatio,
  formatPhotoFileName,
  freePngSize,
  paintSceneBackground,
  readPercent,
} from '../src/photoExport';

const HERE = path.dirname(fileURLToPath(import.meta.url));

function fakeContext() {
  const calls: unknown[][] = [];
  const stops: Array<[number, string]> = [];
  const gradient = {
    addColorStop(offset: number, color: string) {
      stops.push([offset, color]);
    },
  };
  const context = {
    fillStyle: '',
    save: vi.fn(() => calls.push(['save'])),
    restore: vi.fn(() => calls.push(['restore'])),
    translate: vi.fn((x: number, y: number) => calls.push(['translate', x, y])),
    scale: vi.fn((x: number, y: number) => calls.push(['scale', x, y])),
    createRadialGradient: vi.fn((...args: number[]) => {
      calls.push(['createRadialGradient', ...args]);
      return gradient;
    }),
    fillRect: vi.fn((x: number, y: number, w: number, h: number) => calls.push(['fillRect', x, y, w, h])),
  };
  return { context: context as unknown as CanvasRenderingContext2D, calls, stops, raw: context };
}

describe('имя PNG для «Файлов»', () => {
  it('содержит понятные дату и время с ведущими нулями и расширение .png', () => {
    expect(formatPhotoFileName(new Date(2026, 11, 17, 9, 5, 7))).toBe(
      'Студия света — 17.12.2026 09-05-07.png',
    );
    expect(formatPhotoFileName(new Date(2027, 0, 2, 23, 59, 1))).toBe(
      'Студия света — 02.01.2027 23-59-01.png',
    );
  });

  it('не содержит знаков, недопустимых в именах файлов Windows и iPad', () => {
    const name = formatPhotoFileName(new Date(2026, 5, 1, 12, 30, 0));
    expect(name).not.toMatch(/[<>:"/\\|?*\u0000-\u001f]/);
    expect(name.endsWith('.png')).toBe(true);
    expect(name.startsWith('Студия света — ')).toBe(true);
  });
});

describe('форматы снимка «В Фото»', () => {
  const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));

  it('ровно пять форматов в порядке кнопок: 1:1, 4:5, 2:3, 3:4, 16:9', () => {
    expect(PHOTO_RATIOS.map((ratio) => ratio.id)).toEqual(['1:1', '4:5', '2:3', '3:4', '16:9']);
    expect(PHOTO_RATIOS.map((ratio) => ratio.label)).toEqual(['1:1', '4:5', '2:3', '3:4', '16:9']);
  });

  it('размеры PNG целые, чётные и точно соответствуют заявленной пропорции', () => {
    for (const ratio of PHOTO_RATIOS) {
      const [rw, rh] = ratio.id.split(':').map(Number);
      expect(Number.isInteger(ratio.width) && ratio.width > 0).toBe(true);
      expect(Number.isInteger(ratio.height) && ratio.height > 0).toBe(true);
      expect(ratio.width % 2).toBe(0);
      expect(ratio.height % 2).toBe(0);
      const divisor = gcd(ratio.width, ratio.height);
      expect([ratio.width / divisor, ratio.height / divisor]).toEqual([rw, rh]);
    }
  });

  it('длинная сторона около 2360 px: портретные выше ширины, 16:9 — альбомный', () => {
    for (const ratio of PHOTO_RATIOS) {
      expect(Math.max(ratio.width, ratio.height)).toBeGreaterThanOrEqual(2358);
      expect(Math.max(ratio.width, ratio.height)).toBeLessThanOrEqual(2368);
      expect(Math.min(ratio.width, ratio.height)).toBeGreaterThan(1300);
      if (ratio.id === '16:9') expect(ratio.width).toBeGreaterThan(ratio.height);
      else if (ratio.id !== '1:1') expect(ratio.height).toBeGreaterThan(ratio.width);
    }
    expect(PHOTO_RATIOS[0].width).toBe(PHOTO_RATIOS[0].height);
  });

  it('подписи и пояснения для VoiceOver заполнены', () => {
    for (const ratio of PHOTO_RATIOS) {
      expect(ratio.description.length).toBeGreaterThan(3);
      expect(ratio.label.length).toBeGreaterThanOrEqual(3);
      expect(ratio.width).toBeGreaterThan(44);
    }
  });

  it('findPhotoRatio находит формат по подписи и отклоняет чужие значения', () => {
    expect(findPhotoRatio('4:5')?.width).toBe(1888);
    expect(findPhotoRatio('16:9')?.height).toBe(1332);
    for (const bad of ['', '3:2', '9:16', '4/5', ' 4:5', null, undefined]) {
      expect(findPhotoRatio(bad)).toBeUndefined();
    }
  });

});

describe('формат «Свободно»: размеры PNG по пропорциям области', () => {
  it('длинная сторона по умолчанию 2360, стороны — чётные целые ≥ 2', () => {
    expect(FREE_PNG_LONG_SIDE).toBe(2360);
    const sizes = [
      freePngSize(1180, 820),
      freePngSize(820, 1180),
      freePngSize(540, 900),
      freePngSize(390, 844),
      freePngSize(1920, 1080),
      freePngSize(600, 600),
      freePngSize(333, 777),
      freePngSize(2360, 1),
    ];
    for (const size of sizes) {
      expect(Number.isInteger(size.width) && Number.isInteger(size.height)).toBe(true);
      expect(size.width % 2).toBe(0);
      expect(size.height % 2).toBe(0);
      expect(size.width).toBeGreaterThanOrEqual(2);
      expect(size.height).toBeGreaterThanOrEqual(2);
      expect(Math.max(size.width, size.height)).toBe(FREE_PNG_LONG_SIDE);
    }
  });

  it('относительная ошибка пропорции от чётного округления ≤ 1/(короткая сторона − 1)', () => {
    const crops: Array<[number, number]> = [
      [1180, 820],
      [820, 1180],
      [540, 900],
      [390, 844],
      [1920, 1080],
      [1013, 777],
      [777, 1013],
      [599.5, 901.25],
      [333, 777],
      [120, 1000],
      [1000, 120],
      [320, 568],
      [430, 1180],
    ];
    for (const [cropW, cropH] of crops) {
      const { width, height } = freePngSize(cropW, cropH);
      const relative = Math.abs(width / height / (cropW / cropH) - 1);
      expect(relative, `${cropW}×${cropH} → ${width}×${height}`).toBeLessThanOrEqual(
        1 / (Math.min(width, height) - 1) + 1e-12,
      );
    }
  });

  it('портрет/альбом/квадрат и произвольная длинная сторона', () => {
    const portrait = freePngSize(600, 800);
    expect(portrait.height).toBe(2360);
    expect(portrait.width).toBeLessThan(portrait.height);
    const landscape = freePngSize(800, 600);
    expect(landscape.width).toBe(2360);
    expect(landscape.height).toBeLessThan(landscape.width);
    expect(freePngSize(500, 500)).toEqual({ width: 2360, height: 2360 });
    expect(freePngSize(600, 800, 1000)).toEqual({ width: 750, height: 1000 });
    // Нечётная длинная сторона приводится к чётной; стороны остаются ≥ 2.
    expect(freePngSize(600, 800, 1001)).toEqual({ width: 750, height: 1000 });
    expect(freePngSize(1, 5000, 2360).width).toBeGreaterThanOrEqual(2);
  });

  it('отклоняет неположительные и нечисловые размеры области', () => {
    for (const [w, h] of [
      [0, 100],
      [100, 0],
      [-1, 100],
      [Number.NaN, 100],
      [100, Number.POSITIVE_INFINITY],
    ] as const) {
      expect(() => freePngSize(w, h)).toThrow();
    }
  });
});

describe('варианты снимка: чистый, с тоном, учебный', () => {
  it('ровно три варианта в порядке кнопок; тон — off/on/auto', () => {
    expect(PHOTO_VARIANTS.map((variant) => variant.id)).toEqual(['clean', 'tonal', 'study']);
    expect(PHOTO_VARIANTS.map((variant) => variant.label)).toEqual(['Чистый', 'С тоном', 'Учебный']);
    expect(PHOTO_VARIANTS.map((variant) => variant.tone)).toEqual(['off', 'on', 'auto']);
  });

  it('«С тоном» честно описывает семантику: текущий анализ, в «Оригинале» — как чистый', () => {
    const tonal = PHOTO_VARIANTS.find((variant) => variant.id === 'tonal')!;
    expect(tonal.hint).toContain('Оригинал');
    expect(tonal.hint).toMatch(/совпадает с чистым/i);
    expect(tonal.ariaLabel).toMatch(/текущ/i);
    for (const variant of PHOTO_VARIANTS) {
      expect(variant.hint.length).toBeGreaterThan(10);
      expect(variant.ariaLabel.length).toBeGreaterThan(10);
    }
  });

  it('findPhotoVariant находит вариант и отклоняет чужие значения', () => {
    expect(findPhotoVariant('study')?.tone).toBe('auto');
    for (const bad of ['', 'clean ', 'raw', null, undefined]) {
      expect(findPhotoVariant(bad)).toBeUndefined();
    }
  });
});

describe('проценты центра фона', () => {
  it('читает запись CSS-переменной вида «65.593%»', () => {
    expect(readPercent('65.593%')).toBe(65.593);
    expect(readPercent('50%')).toBe(50);
    expect(readPercent('-2.5%')).toBe(-2.5);
    expect(readPercent('0%')).toBe(0);
  });

  it('принимает готовое число и отклоняет мусор', () => {
    expect(readPercent(36.1)).toBe(36.1);
    expect(Number.isNaN(readPercent('50'))).toBe(true);
    expect(Number.isNaN(readPercent(''))).toBe(true);
    expect(Number.isNaN(readPercent(null))).toBe(true);
    expect(Number.isNaN(readPercent(Number.NaN))).toBe(true);
  });
});

describe('фон снимка совпадает с фоном страницы', () => {
  it('те же размеры градиента и цвета, что в style.css', () => {
    const css = fs.readFileSync(path.resolve(HERE, '..', 'src', 'style.css'), 'utf8');
    expect(css).toMatch(new RegExp(`radial-gradient\\(\\s*${EXPORT_BACKGROUND.radiusXPercent}%\\s+${EXPORT_BACKGROUND.radiusYPercent}%\\s+at`));
    for (const stop of EXPORT_BACKGROUND.stops) {
      expect(css).toContain(`${stop.color} ${Math.round(stop.offset * 100)}%`);
    }
  });

  it('рисует эллипс по центру головы в физических пикселях холста', () => {
    const { context, calls, stops, raw } = fakeContext();
    paintSceneBackground(context, 1640, 2360, {
      centerXPercent: 50,
      centerYPercent: 36,
      radiusXPercent: 112,
      radiusYPercent: 106,
    });
    const cx = 1640 * 0.5;
    const cy = 2360 * 0.36;
    const rx = 1640 * 1.12;
    const ry = 2360 * 1.06;
    expect(raw.translate).toHaveBeenCalledWith(cx, cy);
    const scaled = raw.scale.mock.calls[0] as [number, number];
    expect(scaled[0]).toBeCloseTo(rx, 8);
    expect(scaled[1]).toBeCloseTo(ry, 8);
    expect(raw.createRadialGradient).toHaveBeenCalledWith(0, 0, 0, 0, 0, 1);
    expect(stops).toEqual([
      [0, '#a4a6a8'],
      [0.38, '#909294'],
      [0.74, '#787a7d'],
      [1, '#6a6c6f'],
    ]);
    expect(raw.fillStyle).toBe(raw.createRadialGradient.mock.results[0].value);
    // В нормализованных координатах заливка покрывает весь холст, включая
    // точки за пределами единичного круга (там уже конечный цвет 100%).
    const fills = calls.filter((entry) => entry[0] === 'fillRect');
    expect(fills).toHaveLength(1);
    const [, x, y, w, h] = fills[0] as [string, number, number, number, number];
    expect(x).toBeCloseTo(-cx / rx, 10);
    expect(y).toBeCloseTo(-cy / ry, 10);
    expect(x + w).toBeCloseTo((1640 - cx) / rx, 10);
    expect(y + h).toBeCloseTo((2360 - cy) / ry, 10);
    expect(x <= 0 && y <= 0 && x + w >= (1640 - cx) / rx - 1e-9 && y + h >= (2360 - cy) / ry - 1e-9).toBe(true);
    expect(raw.save.mock.invocationCallOrder[0]).toBeLessThan(raw.fillRect.mock.invocationCallOrder[0]);
    expect(raw.fillRect.mock.invocationCallOrder[0]).toBeLessThan(raw.restore.mock.invocationCallOrder[0]);
  });

  it('отклоняет размещение без конечных центра и радиусов', () => {
    const { context } = fakeContext();
    for (const bad of [
      { centerXPercent: Number.NaN, centerYPercent: 50, radiusXPercent: 112, radiusYPercent: 106 },
      { centerXPercent: 50, centerYPercent: 50, radiusXPercent: 0, radiusYPercent: 106 },
      { centerXPercent: 50, centerYPercent: 50, radiusXPercent: 112, radiusYPercent: -1 },
    ]) {
      expect(() => paintSceneBackground(context, 100, 100, bad)).toThrow();
    }
  });
});

describe('фон снимка: перенос эллипса окна в координаты кадра', () => {
  const tick = (value: number): number => Math.round(value * 1000) / 1000;

  it('кроп во всё окно оставляет центр и радиусы как у .app (112% 106%)', () => {
    const placement = cropBackgroundPlacement(
      1180,
      820,
      { x: 0, y: 0, width: 1180, height: 820 },
      2360,
      1640,
      35.2,
      61.1,
    );
    expect(placement.centerXPercent).toBeCloseTo(35.2, 10);
    expect(placement.centerYPercent).toBeCloseTo(61.1, 10);
    expect(placement.radiusXPercent).toBeCloseTo(112, 10);
    expect(placement.radiusYPercent).toBeCloseTo(106, 10);
  });

  it('центр и радиусы кропа считаются от окна, а не от размеров PNG', () => {
    const crop = { x: 110, y: 90, width: 600, height: 500 };
    const placement = cropBackgroundPlacement(1180, 820, crop, 1888, 1572, 35.2, 61.1);
    const xs = 0.352 * 1180;
    const ys = 0.611 * 820;
    expect(tick(placement.centerXPercent)).toBe(tick(((xs - crop.x) / crop.width) * 100));
    expect(tick(placement.centerYPercent)).toBe(tick(((ys - crop.y) / crop.height) * 100));
    expect(tick(placement.radiusXPercent)).toBe(tick((112 * 1180) / crop.width));
    expect(tick(placement.radiusYPercent)).toBe(tick((106 * 820) / crop.height));
  });

  it('точка окна и та же точка PNG лежат на одном нормированном расстоянии от центра эллипса', () => {
    const [W, H] = [1180, 820];
    const crop = { x: 140, y: 60, width: 520, height: 640 };
    const [outW, outH] = [2360, 2912];
    const [sceneX, sceneY] = [35.2, 61.1];
    const placement = cropBackgroundPlacement(W, H, crop, outW, outH, sceneX, sceneY);
    for (const [wx, wy] of [
      [140, 60],
      [400, 300],
      [660, 700],
      [250, 520],
    ]) {
      const px = ((wx - crop.x) / crop.width) * outW;
      const py = ((wy - crop.y) / crop.height) * outH;
      const nxWindow = (wx - (sceneX / 100) * W) / ((EXPORT_BACKGROUND.radiusXPercent / 100) * W);
      const nyWindow = (wy - (sceneY / 100) * H) / ((EXPORT_BACKGROUND.radiusYPercent / 100) * H);
      const nxPng = (px - (placement.centerXPercent / 100) * outW) / ((placement.radiusXPercent / 100) * outW);
      const nyPng = (py - (placement.centerYPercent / 100) * outH) / ((placement.radiusYPercent / 100) * outH);
      expect(nxPng).toBeCloseTo(nxWindow, 9);
      expect(nyPng).toBeCloseTo(nyWindow, 9);
    }
  });

  it('по умолчанию центр фона — середина окна; мусор отклоняется', () => {
    const centered = cropBackgroundPlacement(1000, 800, { x: 0, y: 0, width: 1000, height: 800 }, 1000, 800);
    expect(centered).toEqual({ centerXPercent: 50, centerYPercent: 50, radiusXPercent: 112, radiusYPercent: 106 });
    expect(() =>
      cropBackgroundPlacement(0, 800, { x: 0, y: 0, width: 100, height: 100 }, 100, 100),
    ).toThrow();
    expect(() =>
      cropBackgroundPlacement(1000, 800, { x: 0, y: 0, width: 0, height: 100 }, 100, 100),
    ).toThrow();
    expect(() =>
      cropBackgroundPlacement(1000, 800, { x: 0, y: 0, width: 100, height: 100 }, 100, 100, Number.NaN),
    ).toThrow();
  });
});

describe('PNG из холста', () => {
  it('синхронно отдаёт Blob с типом image/png и байтами PNG', async () => {
    const pngBytes = Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2, 3]);
    const fakeCanvas = {
      toDataURL: vi.fn(
        (type?: string) => `data:${type ?? PNG_MIME_TYPE};base64,${Buffer.from(pngBytes).toString('base64')}`,
      ),
    } as unknown as HTMLCanvasElement;
    const blob = canvasToPngBlob(fakeCanvas);
    expect(fakeCanvas.toDataURL).toHaveBeenCalledWith(PNG_MIME_TYPE);
    expect(blob.type).toBe(PNG_MIME_TYPE);
    expect(blob.size).toBe(pngBytes.length);
    expect(Array.from(new Uint8Array(await blob.arrayBuffer()))).toEqual(Array.from(pngBytes));
  });

  it('не принимает не-PNG данные', () => {
    const fakeCanvas = {
      toDataURL: () => 'data:image/jpeg;base64,AAAA',
    } as unknown as HTMLCanvasElement;
    expect(() => canvasToPngBlob(fakeCanvas)).toThrow(/PNG/);
  });
});

describe('ошибки системного меню «Поделиться»', () => {
  it('закрытие меню пользователем — не ошибка доступа', () => {
    expect(classifyShareFailure({ name: 'AbortError' })).toBe('cancelled');
    expect(classifyShareFailure(new DOMException('закрыто', 'AbortError'))).toBe('cancelled');
  });

  it('запрет доступа отличается от прочих сбоев', () => {
    expect(classifyShareFailure({ name: 'NotAllowedError' })).toBe('denied');
    expect(classifyShareFailure({ name: 'SecurityError' })).toBe('denied');
    expect(classifyShareFailure({ name: 'TypeError' })).toBe('failed');
    expect(classifyShareFailure(new Error('сеть'))).toBe('failed');
    expect(classifyShareFailure(null)).toBe('failed');
    expect(classifyShareFailure(undefined)).toBe('failed');
  });
});

describe('поддержка передачи PNG через системное меню', () => {
  const probe = new File([new Uint8Array([137, 80, 78, 71])], 'probe.png', { type: PNG_MIME_TYPE });

  it('нет navigator.share/canShare — метод недоступен', () => {
    expect(canSharePngFile(null, probe)).toBe(false);
    expect(canSharePngFile(undefined, probe)).toBe(false);
    expect(canSharePngFile({} as unknown as Pick<Navigator, 'share' | 'canShare'>, probe)).toBe(false);
    expect(
      canSharePngFile({ share: vi.fn() } as unknown as Pick<Navigator, 'share' | 'canShare'>, probe),
    ).toBe(false);
  });

  it('использует canShare с пробным PNG-файлом и не падает при отказе', () => {
    const canShare = vi.fn(() => true);
    const nav = { share: vi.fn(), canShare } as unknown as Pick<Navigator, 'share' | 'canShare'>;
    expect(canSharePngFile(nav, probe)).toBe(true);
    expect(canShare).toHaveBeenCalledWith({ files: [probe] });
    const no = {
      share: vi.fn(),
      canShare: vi.fn(() => {
        throw new Error('нельзя');
      }),
    } as unknown as Pick<Navigator, 'share' | 'canShare'>;
    expect(canSharePngFile(no, probe)).toBe(false);
    const unsupported = {
      share: vi.fn(),
      canShare: vi.fn(() => false),
    } as unknown as Pick<Navigator, 'share' | 'canShare'>;
    expect(canSharePngFile(unsupported, probe)).toBe(false);
  });
});
