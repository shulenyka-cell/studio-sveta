import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it, vi } from 'vitest';
import {
  EXPORT_BACKGROUND,
  PNG_MIME_TYPE,
  PHOTO_RATIOS,
  canSharePngFile,
  canvasToPngBlob,
  classifyShareFailure,
  findPhotoRatio,
  formatPhotoFileName,
  paintSceneBackground,
  pickDefaultPhotoRatio,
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

  it('первый фокус — формат, ближайший к пропорциям окна', () => {
    expect(pickDefaultPhotoRatio(820, 1180)).toBe('2:3');
    expect(pickDefaultPhotoRatio(1180, 820)).toBe('16:9');
    expect(pickDefaultPhotoRatio(540, 900)).toBe('2:3');
    expect(pickDefaultPhotoRatio(1600, 900)).toBe('16:9');
    expect(pickDefaultPhotoRatio(1024, 1366)).toBe('3:4');
    expect(pickDefaultPhotoRatio(1000, 1000)).toBe('1:1');
    expect(pickDefaultPhotoRatio(0, 0)).toBe('2:3');
    expect(pickDefaultPhotoRatio(Number.NaN, 900)).toBe('2:3');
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
    paintSceneBackground(context, 1640, 2360, 50, 36);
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
