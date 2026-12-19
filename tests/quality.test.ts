import { describe, expect, it } from 'vitest';
import {
  DESKTOP_QUALITY,
  TOUCH_QUALITY,
  prefersTouchQuality,
  qualityFor,
} from '../src/quality';

describe('профиль качества рендера', () => {
  it('на сенсорном iPad снижает плотность пикселей, отключает MSAA и уменьшает карты теней', () => {
    const quality = qualityFor(true);
    expect(quality).toBe(TOUCH_QUALITY);
    expect(quality.pixelRatioCap).toBe(1.5);
    expect(quality.antialias).toBe(false);
    expect(quality.shadowMapSize).toBe(1024);
  });

  it('на компьютере сохраняет максимальную чёткость и карты 2048²', () => {
    const quality = qualityFor(false);
    expect(quality).toBe(DESKTOP_QUALITY);
    expect(quality.pixelRatioCap).toBe(2);
    expect(quality.antialias).toBe(true);
    expect(quality.shadowMapSize).toBe(2048);
  });

  it('сенсорный профиль требует меньше памяти под тени и экранный буфер', () => {
    const screenFactor = (TOUCH_QUALITY.pixelRatioCap / DESKTOP_QUALITY.pixelRatioCap) ** 2;
    const shadowFactor = (TOUCH_QUALITY.shadowMapSize / DESKTOP_QUALITY.shadowMapSize) ** 2;
    expect(screenFactor).toBeLessThan(0.6);
    expect(shadowFactor).toBe(0.25);
  });

  it('основной сенсорный указатель включает облегчённый профиль', () => {
    const queries: string[] = [];
    expect(
      prefersTouchQuality((query) => {
        queries.push(query);
        return query === '(pointer: coarse)';
      }),
    ).toBe(true);
    expect(queries).toEqual(['(pointer: coarse)']);
    expect(prefersTouchQuality(() => false)).toBe(false);
  });

  it('ошибка или отсутствие matchMedia оставляет настольный профиль', () => {
    expect(
      prefersTouchQuality(() => {
        throw new Error('matchMedia недоступен');
      }),
    ).toBe(false);
  });
});
