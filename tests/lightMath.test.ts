import { describe, expect, it } from 'vitest';
import {
  LIGHT_RADIUS,
  azimuthFromSchemePoint,
  describeAzimuth,
  describeElevation,
  describeLight,
  degToRad,
  elevationToSlider,
  lightPosition,
  radToDeg,
  schemeLampPoint,
  sliderToElevation,
} from '../src/lightMath';
import { DEFAULTS, LIMITS } from '../src/state';

const radiusOf = (p: { x: number; y: number; z: number }): number => Math.hypot(p.x, p.y, p.z);
const distance = (a: { x: number; y: number; z: number }, b: { x: number; y: number; z: number }): number =>
  Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);

describe('направление света в мировых координатах', () => {
  it('0° — лампа перед лицом, 90° — справа от зрителя, 180° — сзади, 270° — слева', () => {
    const front = lightPosition(0, 0);
    const right = lightPosition(90, 0);
    const back = lightPosition(180, 0);
    const left = lightPosition(270, 0);

    expect(front.x).toBeCloseTo(0, 9);
    expect(front.y).toBeCloseTo(0, 9);
    expect(front.z).toBeCloseTo(LIGHT_RADIUS, 9);

    expect(right.x).toBeCloseTo(LIGHT_RADIUS, 9);
    expect(right.z).toBeCloseTo(0, 9);

    expect(back.x).toBeCloseTo(0, 9);
    expect(back.z).toBeCloseTo(-LIGHT_RADIUS, 9);

    expect(left.x).toBeCloseTo(-LIGHT_RADIUS, 9);
    expect(left.z).toBeCloseTo(0, 9);
  });

  it('исходный свет находится сверху, сбоку и спереди — слева от зрителя', () => {
    const p = lightPosition(DEFAULTS.azimuth, DEFAULTS.elevation);
    expect(p.x).toBeLessThan(-5);
    expect(p.y).toBeGreaterThan(4);
    expect(p.z).toBeGreaterThan(5);
  });

  it('подъём поднимает лампу, азимут не меняет высоту', () => {
    const low = lightPosition(322, LIMITS.elevationMin);
    const mid = lightPosition(322, 0);
    const high = lightPosition(322, LIMITS.elevationMax);
    expect(low.y).toBeLessThan(mid.y);
    expect(mid.y).toBeLessThan(high.y);
    expect(mid.y).toBeCloseTo(0, 9);
    expect(low.x).toBeCloseTo(high.x * (Math.cos(degToRad(LIMITS.elevationMin)) / Math.cos(degToRad(LIMITS.elevationMax))), 9);
  });

  it('на нижней границе свет ниже подбородка, на верхней — выше макушки', () => {
    const low = lightPosition(0, LIMITS.elevationMin);
    const high = lightPosition(0, LIMITS.elevationMax);
    // Модель после центрирования: низ шеи на y = −4, макушка на y = +4.
    expect(low.y).toBeLessThan(-4);
    expect(high.y).toBeGreaterThan(4);
    expect(low.y).toBeCloseTo(LIGHT_RADIUS * Math.sin(degToRad(-55)), 9);
    expect(high.y).toBeCloseTo(LIGHT_RADIUS * Math.sin(degToRad(75)), 9);
  });

  it('лампа всегда на одной сфере вокруг центра головы', () => {
    for (const az of [0, 37, 90, 144, 180, 233, 270, 322, 359.9]) {
      for (const el of [-55, -20, 0, 36, 60, 75]) {
        expect(radiusOf(lightPosition(az, el))).toBeCloseTo(LIGHT_RADIUS, 9);
        expect(radiusOf(lightPosition(az, el, 9))).toBeCloseTo(9, 9);
      }
    }
  });

  it('при переходе 359° → 0° лампа не делает скачка', () => {
    const a = lightPosition(359.9, 36);
    const b = lightPosition(0.1, 36);
    expect(distance(a, b)).toBeLessThan(0.1);
    expect(Math.sign(a.x)).toBe(-1);
    expect(Math.sign(b.x)).toBe(1);
    expect(a.z).toBeGreaterThan(0);
    expect(b.z).toBeGreaterThan(0);
  });

  it('свет слева и справа — зеркальные положения по X, при одинаковой высоте и глубине', () => {
    const left = lightPosition(270, 20);
    const right = lightPosition(90, 20);
    expect(left.x).toBeCloseTo(-right.x, 9);
    expect(left.y).toBeCloseTo(right.y, 9);
    expect(left.z).toBeCloseTo(right.z, 9);
    expect(left.x).toBeLessThan(0);
    expect(right.x).toBeGreaterThan(0);
  });

  it('перевод углов работает в обе стороны', () => {
    expect(radToDeg(degToRad(123.4))).toBeCloseTo(123.4, 9);
    expect(degToRad(180)).toBeCloseTo(Math.PI, 12);
  });
});

describe('круговая схема сверху', () => {
  it('лицо на схеме внизу: азимут 0° даёт точку под центром', () => {
    const center = 120;
    const p = schemeLampPoint(0, 86, center);
    expect(p.x).toBeCloseTo(center, 9);
    expect(p.y).toBeCloseTo(center + 86, 9);
  });

  it('90° — справа, 180° — сверху (за головой), 270° — слева', () => {
    expect(schemeLampPoint(90, 86, 120).x).toBeCloseTo(206, 9);
    expect(schemeLampPoint(180, 86, 120).y).toBeCloseTo(34, 9);
    expect(schemeLampPoint(270, 86, 120).x).toBeCloseTo(34, 9);
  });

  it('точка на схеме и обратный atan2 согласованы на всём обороте', () => {
    for (let az = 0; az < 360; az += 7.5) {
      const p = schemeLampPoint(az, 86, 120);
      const back = azimuthFromSchemePoint(p.x - 120, p.y - 120);
      const diff = Math.abs(((back - az + 540) % 360) - 180);
      expect(diff).toBeLessThan(1e-6);
    }
  });

  it('по часовой стрелке на схеме азимут растёт: низ → лево → верх → право', () => {
    expect(azimuthFromSchemePoint(0, 50)).toBe(0);
    expect(azimuthFromSchemePoint(-50, 0)).toBe(270);
    expect(azimuthFromSchemePoint(0, -50)).toBe(180);
    expect(azimuthFromSchemePoint(50, 0)).toBe(90);
    expect(azimuthFromSchemePoint(35.36, 35.36)).toBeCloseTo(45, 3);
  });

  it('исходный азимут 322° лежит спереди слева', () => {
    const p = schemeLampPoint(DEFAULTS.azimuth, 86, 120);
    expect(p.x).toBeLessThan(120);
    expect(p.y).toBeGreaterThan(120);
  });

  it('нечисловые координаты не ломают расчёт', () => {
    expect(azimuthFromSchemePoint(Number.NaN, 10)).toBe(0);
    expect(azimuthFromSchemePoint(0, 0)).toBe(0);
  });
});

describe('ползунок высоты', () => {
  it('крайние значения соответствуют «ниже подбородка» и «выше макушки»', () => {
    expect(elevationToSlider(LIMITS.elevationMin)).toBe(0);
    expect(elevationToSlider(LIMITS.elevationMax)).toBe(100);
    expect(sliderToElevation(0)).toBeCloseTo(LIMITS.elevationMin, 9);
    expect(sliderToElevation(100)).toBeCloseTo(LIMITS.elevationMax, 9);
    expect(sliderToElevation(0)).toBeLessThan(-40);
    expect(sliderToElevation(100)).toBeGreaterThan(60);
  });

  it('исходная высота даёт примерно 70% ползунка', () => {
    expect(elevationToSlider(DEFAULTS.elevation)).toBe(70);
    expect(sliderToElevation(70)).toBeCloseTo(DEFAULTS.elevation, 9);
  });

  it('перевод туда-обратно по всем шагам 0…100 точен', () => {
    for (let value = 0; value <= 100; value += 1) {
      expect(elevationToSlider(sliderToElevation(value))).toBe(value);
    }
  });

  it('значения вне диапазона ограничиваются, а NaN не попадает в свет', () => {
    expect(sliderToElevation(-50)).toBeCloseTo(LIMITS.elevationMin, 9);
    expect(sliderToElevation(500)).toBeCloseTo(LIMITS.elevationMax, 9);
    expect(sliderToElevation(Number.NaN)).toBeCloseTo(LIMITS.elevationMin, 9);
    expect(elevationToSlider(-999)).toBe(0);
    expect(elevationToSlider(999)).toBe(100);
  });
});

describe('подписи для VoiceOver', () => {
  it('называет стороны света вокруг головы', () => {
    expect(describeAzimuth(0)).toBe('спереди');
    expect(describeAzimuth(45)).toBe('спереди справа');
    expect(describeAzimuth(90)).toBe('справа');
    expect(describeAzimuth(135)).toBe('сзади справа');
    expect(describeAzimuth(180)).toBe('сзади');
    expect(describeAzimuth(225)).toBe('сзади слева');
    expect(describeAzimuth(270)).toBe('слева');
    expect(describeAzimuth(322)).toBe('спереди слева');
    expect(describeAzimuth(359)).toBe('спереди');
    expect(describeAzimuth(-90)).toBe('слева');
  });

  it('описывает высоту словами', () => {
    expect(describeElevation(LIMITS.elevationMin)).toBe('низко, свет снизу');
    expect(describeElevation(0)).toBe('на уровне лица');
    expect(describeElevation(DEFAULTS.elevation)).toBe('выше головы');
    expect(describeElevation(LIMITS.elevationMax)).toBe('высоко, сверху');
  });

  it('склеивает полное описание положения лампы', () => {
    expect(describeLight(DEFAULTS.azimuth, DEFAULTS.elevation)).toBe('спереди слева, выше головы');
    expect(describeLight(90, -40)).toBe('справа, низко, свет снизу');
  });
});
