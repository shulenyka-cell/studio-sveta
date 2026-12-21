import { describe, expect, it } from 'vitest';
import { LOOK } from '../src/renderer';
import {
  LAMP_OPTICS_LIMITS,
  LIGHT_TYPE_IDS,
  LIGHT_TYPE_LABELS,
  MODIFIER_IDS,
  MODIFIER_LABELS,
  isLightTypeId,
  isModifierId,
  resolveLampOptics,
} from '../src/lightTypes';

describe('типы источников света и насадки: идентификаторы и подписи', () => {
  it('четыре типа света в порядке интерфейса и их русские подписи', () => {
    expect(LIGHT_TYPE_IDS).toEqual(['window', 'sun', 'bulb', 'spot']);
    expect(LIGHT_TYPE_IDS.map((id) => LIGHT_TYPE_LABELS[id])).toEqual([
      'Естественный свет',
      'Солнце',
      'Лампочка',
      'Прожектор',
    ]);
  });

  it('четыре насадки в порядке интерфейса и их русские подписи', () => {
    expect(MODIFIER_IDS).toEqual(['none', 'octabox', 'softbox', 'beauty']);
    expect(MODIFIER_IDS.map((id) => MODIFIER_LABELS[id])).toEqual([
      'Без насадки',
      'Октобокс',
      'Софтбокс',
      'Портретная тарелка',
    ]);
  });

  it('валидаторы принимают только известные id и не пропускают мусор', () => {
    for (const id of LIGHT_TYPE_IDS) expect(isLightTypeId(id)).toBe(true);
    for (const id of MODIFIER_IDS) expect(isModifierId(id)).toBe(true);
    for (const bad of ['', 'window ', 'Window', 'SUN', 'natural', 'lamp', 'laser', null, undefined, 0, 1, {}, [], true]) {
      expect(isLightTypeId(bad)).toBe(false);
      expect(isModifierId(bad)).toBe(false);
    }
    // Идентификаторы разных перечислений не взаимозаменяемы.
    expect(isLightTypeId('none')).toBe(false);
    expect(isLightTypeId('softbox')).toBe(false);
    expect(isModifierId('window')).toBe(false);
    expect(isModifierId('sun')).toBe(false);
  });
});

describe('resolveLampOptics: оптика прожектора', () => {
  it('пара «Естественный свет» + «Без насадки» ТОЧНО равна прежним LOOK рендерера (без округлений)', () => {
    const optics = resolveLampOptics('window', 'none');
    expect(optics.angleRad).toBe(LOOK.spotAngleRad);
    expect(optics.penumbra).toBe(LOOK.spotPenumbra);
    expect(optics.shadowRadius).toBe(LOOK.shadowRadius);
    expect(optics.intensityFactor).toBe(1);
    expect(optics.angleRad).toBe(0.76);
    expect(optics.penumbra).toBe(0.55);
    expect(optics.shadowRadius).toBe(5);
    expect(optics).toEqual({
      angleRad: 0.76,
      penumbra: 0.55,
      shadowRadius: 5,
      intensityFactor: 1,
    });
  });

  it('все 16 комбинаций типа и насадки возвращают конечные значения в разумных пределах', () => {
    let count = 0;
    for (const type of LIGHT_TYPE_IDS) {
      for (const modifier of MODIFIER_IDS) {
        const optics = resolveLampOptics(type, modifier);
        expect(Object.keys(optics).sort()).toEqual(['angleRad', 'intensityFactor', 'penumbra', 'shadowRadius']);
        for (const value of Object.values(optics)) expect(Number.isFinite(value)).toBe(true);
        expect(optics.angleRad).toBeGreaterThanOrEqual(LAMP_OPTICS_LIMITS.angleMin);
        expect(optics.angleRad).toBeLessThanOrEqual(LAMP_OPTICS_LIMITS.angleMax);
        expect(optics.angleRad).toBeLessThan(Math.PI / 2);
        expect(optics.penumbra).toBeGreaterThanOrEqual(0);
        expect(optics.penumbra).toBeLessThanOrEqual(1);
        expect(optics.shadowRadius).toBeGreaterThanOrEqual(LAMP_OPTICS_LIMITS.shadowRadiusMin);
        expect(optics.shadowRadius).toBeLessThanOrEqual(LAMP_OPTICS_LIMITS.shadowRadiusMax);
        expect(optics.intensityFactor).toBeGreaterThanOrEqual(LAMP_OPTICS_LIMITS.intensityFactorMin);
        expect(optics.intensityFactor).toBeLessThanOrEqual(LAMP_OPTICS_LIMITS.intensityFactorMax);
        count += 1;
      }
    }
    expect(count).toBe(16);
  });

  it('базовые значения типов различимы и задают intended характер света', () => {
    const window = resolveLampOptics('window', 'none');
    const sun = resolveLampOptics('sun', 'none');
    const bulb = resolveLampOptics('bulb', 'none');
    const spot = resolveLampOptics('spot', 'none');
    // Солнце уже и жестче окна, но ярче; лампочка шире и мягче всех; прожектор уже окна.
    expect(sun.angleRad).toBeLessThan(window.angleRad);
    expect(sun.penumbra).toBeLessThan(window.penumbra);
    expect(sun.shadowRadius).toBeLessThan(window.shadowRadius);
    expect(sun.intensityFactor).toBeGreaterThan(window.intensityFactor);
    expect(bulb.angleRad).toBeGreaterThan(window.angleRad);
    expect(bulb.penumbra).toBeGreaterThan(window.penumbra);
    expect(bulb.shadowRadius).toBeGreaterThan(window.shadowRadius);
    expect(bulb.intensityFactor).toBeLessThan(window.intensityFactor);
    expect(spot.angleRad).toBeLessThan(window.angleRad);
    expect(spot.penumbra).toBeLessThan(window.penumbra);
    expect(spot.shadowRadius).toBeLessThan(window.shadowRadius);
    expect(spot.intensityFactor).toBeGreaterThan(window.intensityFactor);
    // Ни одна базовая пара не совпадает с window/none — типы действительно разные.
    expect(new Set([window, sun, bulb, spot].map((optics) => JSON.stringify(optics))).size).toBe(4);
  });

  it('октобокс и софтбокс расширяют и смягчают свет, тарелка концентрирует — для каждого типа', () => {
    for (const type of LIGHT_TYPE_IDS) {
      const base = resolveLampOptics(type, 'none');
      for (const soft of ['octabox', 'softbox'] as const) {
        const optics = resolveLampOptics(type, soft);
        expect(optics.angleRad).toBeGreaterThan(base.angleRad);
        expect(optics.penumbra).toBeGreaterThan(base.penumbra);
        expect(optics.shadowRadius).toBeGreaterThan(base.shadowRadius);
        expect(optics.intensityFactor).toBeLessThan(base.intensityFactor);
      }
      const beauty = resolveLampOptics(type, 'beauty');
      expect(beauty.angleRad).toBeLessThan(base.angleRad);
      expect(beauty.penumbra).toBeLessThan(base.penumbra);
      expect(beauty.shadowRadius).toBeLessThan(base.shadowRadius);
      expect(beauty.intensityFactor).toBeGreaterThan(base.intensityFactor);
    }
  });

  it('возвращает новый объект и не позволяет испортить расчёт мутацией', () => {
    const first = resolveLampOptics('window', 'none');
    const second = resolveLampOptics('window', 'none');
    expect(first).not.toBe(second);
    first.angleRad = 99;
    expect(resolveLampOptics('window', 'none')).toEqual({
      angleRad: 0.76,
      penumbra: 0.55,
      shadowRadius: 5,
      intensityFactor: 1,
    });
  });

  it('неизвестные id безопасно трактуются как window/none', () => {
    expect(resolveLampOptics('laser' as never, 'umbrella' as never)).toEqual(resolveLampOptics('window', 'none'));
    expect(resolveLampOptics('sun', 'umbrella' as never)).toEqual(resolveLampOptics('sun', 'none'));
    expect(resolveLampOptics(undefined as never, undefined as never)).toEqual(resolveLampOptics('window', 'none'));
  });
});
