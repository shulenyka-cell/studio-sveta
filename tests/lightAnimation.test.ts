import { describe, expect, it } from 'vitest';
import {
  ANIMATION_SPEED_DEG_PER_SEC,
  MAX_TICK_MS,
  nextAzimuth,
} from '../src/lightAnimation';

describe('анимация света: шаг азимута', () => {
  it('скорость — 15°/с: полный круг за 24 секунды, шаг кадра ограничен 250 мс', () => {
    expect(ANIMATION_SPEED_DEG_PER_SEC).toBe(15);
    expect(MAX_TICK_MS).toBe(250);
    expect(360 / ANIMATION_SPEED_DEG_PER_SEC).toBe(24);
  });

  it('кадр 250 мс даёт +3,75°, а секунда и десять секунд упираются в тот же предел', () => {
    expect(nextAzimuth(10, 250)).toBeCloseTo(13.75, 9);
    expect(nextAzimuth(10, 1000)).toBeCloseTo(13.75, 9);
    expect(nextAzimuth(10, 10_000)).toBeCloseTo(13.75, 9);
    expect(nextAzimuth(10, 10_000)).toBe(nextAzimuth(10, MAX_TICK_MS));
    expect(nextAzimuth(322, 250)).toBeCloseTo(325.75, 9);
  });

  it('за 1000 мс мелкими кадрами (60 fps) набегает 15°', () => {
    let azimuth = 322;
    for (let i = 0; i < 60; i += 1) azimuth = nextAzimuth(azimuth, 1000 / 60);
    expect(azimuth).toBeCloseTo(337, 9);
    // обычный кадр 60 fps — +0,25°.
    expect(nextAzimuth(100, 1000 / 60) - 100).toBeCloseTo(0.25, 9);
  });

  it('350° и 250 мс дают 353,75°, а 357° и 250 мс заворачиваются в 0,75°', () => {
    expect(nextAzimuth(350, 250)).toBeCloseTo(353.75, 9);
    expect(nextAzimuth(357, 250)).toBeCloseTo(0.75, 9);
    expect(nextAzimuth(359, 250)).toBeCloseTo(2.75, 9);
  });

  it('нулевой, отрицательный и нечисловой dt не двигают лампу', () => {
    for (const dt of [0, -16, -1e9, Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY]) {
      expect(nextAzimuth(322, dt)).toBe(322);
    }
  });

  it('120 кадров по 200 мс (24 с) проходят полный круг и возвращают исходный азимут', () => {
    let azimuth = 0;
    for (let i = 0; i < 120; i += 1) azimuth = nextAzimuth(azimuth, 200);
    expect(azimuth).toBeCloseTo(0, 6);
    // 60 fps в течение 24 секунд — тоже полный круг из характерной точки 322°.
    let second = 322;
    for (let i = 0; i < 24 * 60; i += 1) second = nextAzimuth(second, 1000 / 60);
    expect(second).toBeCloseTo(322, 6);
  });

  it('результат всегда в [0, 360), даже если исходный азимут вне диапазона', () => {
    expect(nextAzimuth(-5, 1000)).toBeCloseTo(358.75, 9);
    expect(nextAzimuth(725, 1000)).toBeCloseTo(8.75, 9);
    expect(nextAzimuth(360, 0)).toBe(0);
  });
});
