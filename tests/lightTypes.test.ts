import { describe, expect, it } from 'vitest';
import {
  LAMP_OPTICS_LIMITS,
  LEGACY_LIGHT_TYPE_ALIASES,
  LIGHT_TYPE_IDS,
  LIGHT_TYPE_LABELS,
  MODIFIER_CHARACTER,
  MODIFIER_IDS,
  MODIFIER_LABELS,
  isLightTypeId,
  isModifierId,
  normalizeLightType,
  resolveLampOptics,
} from '../src/lightTypes';

describe('типы источников света и насадки: идентификаторы и подписи', () => {
  it('три типа света в порядке интерфейса; «Естественный свет» убран, солнце — естественный', () => {
    expect(LIGHT_TYPE_IDS).toEqual(['sun', 'bulb', 'spot']);
    expect(LIGHT_TYPE_IDS.map((id) => LIGHT_TYPE_LABELS[id])).toEqual(['Солнце', 'Лампочка', 'Прожектор']);
    expect(Object.values(LIGHT_TYPE_LABELS)).not.toContain('Естественный свет');
    expect(isLightTypeId('window')).toBe(false);
    expect(normalizeLightType('window')).toBe('sun');
    expect(LEGACY_LIGHT_TYPE_ALIASES).toEqual({ window: 'sun' });
  });

  it('четыре насадки и понятный характер каждой: очень мягкий, мягкий и жёсткий', () => {
    expect(MODIFIER_IDS).toEqual(['none', 'octabox', 'softbox', 'beauty']);
    expect(MODIFIER_IDS.map((id) => MODIFIER_LABELS[id])).toEqual([
      'Без насадки',
      'Октобокс',
      'Софтбокс',
      'Портретная тарелка',
    ]);
    expect(MODIFIER_CHARACTER.octabox.short).toMatch(/Очень мягкий/);
    expect(MODIFIER_CHARACTER.softbox.short).toMatch(/Мягкий/);
    expect(MODIFIER_CHARACTER.beauty.short).toMatch(/Жёсткий/);
    expect(new Set(MODIFIER_IDS.map((id) => MODIFIER_CHARACTER[id].hint)).size).toBe(4);
  });

  it('валидаторы принимают только известные id и не пропускают мусор', () => {
    for (const id of LIGHT_TYPE_IDS) expect(isLightTypeId(id)).toBe(true);
    for (const id of MODIFIER_IDS) expect(isModifierId(id)).toBe(true);
    for (const bad of ['', 'window', 'window ', 'Window', 'SUN', 'natural', 'lamp', 'laser', null, undefined, 0, 1, {}, [], true]) {
      expect(isLightTypeId(bad)).toBe(false);
      expect(isModifierId(bad)).toBe(false);
    }
    // Идентификаторы разных перечислений не взаимозаменяемы.
    expect(isLightTypeId('none')).toBe(false);
    expect(isLightTypeId('softbox')).toBe(false);
    expect(isModifierId('window')).toBe(false);
    expect(isModifierId('sun')).toBe(false);
    expect(normalizeLightType('sun')).toBe('sun');
    expect(normalizeLightType('window')).toBe('sun');
    expect(normalizeLightType('laser')).toBeNull();
  });
});

describe('resolveLampOptics: оптика прожектора и мягкого заполнения', () => {
  it('база «Солнце» без насадки — прямой собранный свет с холодной резкой тенью', () => {
    const optics = resolveLampOptics('sun', 'none');
    expect(optics).toEqual({
      angleRad: 0.6,
      penumbra: 0.08,
      shadowRadius: 0.7,
      intensityFactor: 1.3,
      diffusionFactor: 0,
      diffusionSize: 0,
    });
  });

  it('все 12 комбинаций типа и насадки возвращают конечные значения в разумных пределах', () => {
    let count = 0;
    for (const type of LIGHT_TYPE_IDS) {
      for (const modifier of MODIFIER_IDS) {
        const optics = resolveLampOptics(type, modifier);
        expect(Object.keys(optics).sort()).toEqual([
          'angleRad',
          'diffusionFactor',
          'diffusionSize',
          'intensityFactor',
          'penumbra',
          'shadowRadius',
        ]);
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
        expect(optics.diffusionFactor).toBeGreaterThanOrEqual(0);
        expect(optics.diffusionFactor).toBeLessThanOrEqual(LAMP_OPTICS_LIMITS.diffusionFactorMax);
        expect(optics.diffusionSize).toBeGreaterThanOrEqual(0);
        expect(optics.diffusionSize).toBeLessThanOrEqual(LAMP_OPTICS_LIMITS.diffusionSizeMax);
        // Площадное заполнение либо есть целиком (яркость и размер), либо выключено.
        expect(optics.diffusionFactor > 0).toBe(optics.diffusionSize > 0);
        count += 1;
      }
    }
    expect(count).toBe(12);
  });

  it('базовые значения типов различимы: солнце жёсткое и яркое, лампочка широкая и мягкая, прожектор узкий', () => {
    const sun = resolveLampOptics('sun', 'none');
    const bulb = resolveLampOptics('bulb', 'none');
    const spot = resolveLampOptics('spot', 'none');
    expect(bulb.angleRad).toBeGreaterThan(sun.angleRad);
    expect(bulb.penumbra).toBeGreaterThan(sun.penumbra);
    expect(bulb.shadowRadius).toBeGreaterThan(sun.shadowRadius);
    expect(bulb.intensityFactor).toBeLessThan(sun.intensityFactor);
    expect(spot.angleRad).toBeLessThan(sun.angleRad);
    expect(spot.shadowRadius).toBeGreaterThan(sun.shadowRadius);
    expect(spot.intensityFactor).toBeLessThan(sun.intensityFactor);
    // Без насадки площадного заполнения нет ни у одного точечного типа.
    for (const optics of [sun, bulb, spot]) {
      expect(optics.diffusionFactor).toBe(0);
      expect(optics.diffusionSize).toBe(0);
    }
    expect(new Set([sun, bulb, spot].map((optics) => JSON.stringify(optics))).size).toBe(3);
  });

  it('октобокс и софтбокс дают рассеянный свет с площадным заполнением, тарелка — только жёсткий луч', () => {
    for (const type of LIGHT_TYPE_IDS) {
      const base = resolveLampOptics(type, 'none');
      for (const soft of ['octabox', 'softbox'] as const) {
        const optics = resolveLampOptics(type, soft);
        expect(optics.angleRad).toBeGreaterThan(base.angleRad);
        expect(optics.penumbra).toBeGreaterThan(base.penumbra);
        expect(optics.shadowRadius).toBeGreaterThan(base.shadowRadius);
        expect(optics.intensityFactor).toBeLessThan(base.intensityFactor);
        expect(optics.diffusionFactor).toBeGreaterThan(0);
        expect(optics.diffusionSize).toBeGreaterThan(0);
      }
      const octabox = resolveLampOptics(type, 'octabox');
      const softbox = resolveLampOptics(type, 'softbox');
      // Октобокс — самый мягкий и рассеянный: шире/не уже софтбокса, больше
      // площадная панель, сильнее диффузная доля и меньше прямой луч.
      expect(octabox.angleRad).toBeGreaterThanOrEqual(softbox.angleRad);
      expect(octabox.penumbra).toBeGreaterThanOrEqual(softbox.penumbra);
      expect(octabox.shadowRadius).toBeGreaterThanOrEqual(softbox.shadowRadius);
      expect(octabox.diffusionFactor).toBeGreaterThan(softbox.diffusionFactor);
      expect(octabox.diffusionSize).toBeGreaterThan(softbox.diffusionSize);
      expect(octabox.intensityFactor).toBeLessThan(softbox.intensityFactor);

      const beauty = resolveLampOptics(type, 'beauty');
      expect(beauty.angleRad).toBeLessThan(base.angleRad);
      expect(beauty.penumbra).toBeLessThanOrEqual(base.penumbra);
      expect(beauty.shadowRadius).toBeLessThan(base.shadowRadius);
      expect(beauty.intensityFactor).toBeGreaterThan(base.intensityFactor);
      expect(beauty.diffusionFactor).toBe(0);
      expect(beauty.diffusionSize).toBe(0);
    }
  });

  it('характер моделей различается не только подписью, но и оптикой: 12 разных наборов', () => {
    const values = LIGHT_TYPE_IDS.flatMap((type) => MODIFIER_IDS.map((modifier) => JSON.stringify(resolveLampOptics(type, modifier))));
    expect(new Set(values).size).toBe(12);
  });

  it('возвращает новый объект и не позволяет испортить расчёт мутацией', () => {
    const first = resolveLampOptics('sun', 'none');
    const second = resolveLampOptics('sun', 'none');
    expect(first).not.toBe(second);
    first.angleRad = 99;
    expect(resolveLampOptics('sun', 'none').angleRad).toBe(0.6);
    expect(second.diffusionFactor).toBe(0);
  });

  it('неизвестные id безопасно трактуются как солнце или без насадки', () => {
    expect(resolveLampOptics('laser' as never, 'umbrella' as never)).toEqual(resolveLampOptics('sun', 'none'));
    expect(resolveLampOptics('bulb', 'umbrella' as never)).toEqual(resolveLampOptics('bulb', 'none'));
    expect(resolveLampOptics(undefined as never, undefined as never)).toEqual(resolveLampOptics('sun', 'none'));
    // Старый идентификатор также читается как солнце и не возвращает удалённый пункт.
    expect(resolveLampOptics('window' as never, 'none')).toEqual(resolveLampOptics('sun', 'none'));
  });
});
