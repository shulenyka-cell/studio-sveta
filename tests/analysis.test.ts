import { describe, expect, it } from 'vitest';
import {
  ANALYSIS_MODES,
  ANALYSIS_MODE_LABELS,
  DEFAULT_ANALYSIS,
  SQUINT_MAX_SIGMA_RATIO,
  analysisSettingsEqual,
  analysisTones,
  grayLevel,
  isAnalysisActive,
  isAnalysisModeId,
  linearToSrgb,
  quantizeTones,
  readAnalysisSettings,
  squintToSigma,
  srgbToLinear,
  twoTone,
} from '../src/analysis';

describe('настройки анализа', () => {
  it('по умолчанию выбран оригинал без прищура и зеркала', () => {
    expect(DEFAULT_ANALYSIS).toEqual({ mode: 'original', threshold: 50, squint: 0, mirrored: false });
    expect(isAnalysisActive(DEFAULT_ANALYSIS)).toBe(false);
    expect(ANALYSIS_MODES.map((mode) => mode.label)).toEqual([
      'Оригинал',
      'Ч/Б',
      '2 тона',
      '3 тона',
      '5 тонов',
      '7 тонов',
      '9 тонов',
    ]);
    for (const mode of ANALYSIS_MODES) {
      expect(isAnalysisModeId(mode.id)).toBe(true);
      expect(ANALYSIS_MODE_LABELS[mode.id]).toBe(mode.label);
    }
  });

  it('readAnalysisSettings принимает корректные поля и копирует их', () => {
    const input = { mode: 'tones5', threshold: 73, squint: 12, mirrored: true, extra: 'игнор' };
    const parsed = readAnalysisSettings(input);
    expect(parsed).toEqual({ mode: 'tones5', threshold: 73, squint: 12, mirrored: true });
    expect(parsed).not.toBe(input);
    expect(readAnalysisSettings({ mode: 'original', threshold: 0, squint: 100, mirrored: false })).not.toBeNull();
    for (const mode of ANALYSIS_MODES) {
      expect(readAnalysisSettings({ ...DEFAULT_ANALYSIS, mode: mode.id })?.mode).toBe(mode.id);
    }
  });

  it.each([
    ['null', null],
    ['массив', []],
    ['строка', 'original'],
    ['без mode', { threshold: 50, squint: 0, mirrored: false }],
    ['неизвестный mode', { ...DEFAULT_ANALYSIS, mode: 'tones4' }],
    ['mode не строка', { ...DEFAULT_ANALYSIS, mode: 2 }],
    ['threshold 101', { ...DEFAULT_ANALYSIS, threshold: 101 }],
    ['threshold −1', { ...DEFAULT_ANALYSIS, threshold: -1 }],
    ['threshold NaN', { ...DEFAULT_ANALYSIS, threshold: Number.NaN }],
    ['threshold Infinity', { ...DEFAULT_ANALYSIS, threshold: Number.POSITIVE_INFINITY }],
    ['threshold строка', { ...DEFAULT_ANALYSIS, threshold: '50' }],
    ['без threshold', { mode: 'tones2', squint: 0, mirrored: false }],
    ['squint −1', { ...DEFAULT_ANALYSIS, squint: -1 }],
    ['squint 100.1', { ...DEFAULT_ANALYSIS, squint: 100.1 }],
    ['squint NaN', { ...DEFAULT_ANALYSIS, squint: Number.NaN }],
    ['без squint', { mode: 'original', threshold: 50, mirrored: false }],
    ['mirrored «yes»', { ...DEFAULT_ANALYSIS, mirrored: 'yes' }],
    ['mirrored 1', { ...DEFAULT_ANALYSIS, mirrored: 1 }],
    ['без mirrored', { mode: 'original', threshold: 50, squint: 0 }],
  ])('readAnalysisSettings отклоняет: %s', (_name, raw) => {
    expect(readAnalysisSettings(raw)).toBeNull();
  });

  it('isAnalysisActive учитывает любой из трёх признаков', () => {
    expect(isAnalysisActive({ ...DEFAULT_ANALYSIS, mode: 'original', squint: 0, mirrored: false })).toBe(false);
    expect(isAnalysisActive({ ...DEFAULT_ANALYSIS, mode: 'bw' })).toBe(true);
    expect(isAnalysisActive({ ...DEFAULT_ANALYSIS, mode: 'original', squint: 1 })).toBe(true);
    expect(isAnalysisActive({ ...DEFAULT_ANALYSIS, mode: 'original', mirrored: true })).toBe(true);
    expect(isAnalysisActive({ ...DEFAULT_ANALYSIS, mode: 'tones2', squint: 0, mirrored: false })).toBe(true);
  });

  it('analysisSettingsEqual сравнивает все четыре поля, а не ссылки', () => {
    const a = { mode: 'tones7' as const, threshold: 30, squint: 40, mirrored: true };
    expect(analysisSettingsEqual(a, { ...a })).toBe(true);
    expect(analysisSettingsEqual(a, { ...a, mode: 'tones5' })).toBe(false);
    expect(analysisSettingsEqual(a, { ...a, threshold: 31 })).toBe(false);
    expect(analysisSettingsEqual(a, { ...a, squint: 41 })).toBe(false);
    expect(analysisSettingsEqual(a, { ...a, mirrored: false })).toBe(false);
  });

  it('analysisTones даёт число ступеней только тональным режимам', () => {
    expect(analysisTones('original')).toBeNull();
    expect(analysisTones('bw')).toBeNull();
    expect(analysisTones('tones2')).toBe(2);
    expect(analysisTones('tones3')).toBe(3);
    expect(analysisTones('tones5')).toBe(5);
    expect(analysisTones('tones7')).toBe(7);
    expect(analysisTones('tones9')).toBe(9);
  });
});

describe('светлота sRGB', () => {
  it('передаточная функция sRGB обратима и зажимает диапазон', () => {
    for (const value of [0, 0.001, 0.04045, 0.1, 0.25, 0.5, 0.75, 1]) {
      expect(linearToSrgb(srgbToLinear(value))).toBeCloseTo(value, 6);
    }
    expect(srgbToLinear(-1)).toBe(0);
    expect(srgbToLinear(2)).toBe(1);
    expect(linearToSrgb(-1)).toBe(0);
    expect(linearToSrgb(2)).toBe(1);
  });

  it('крайние цвета дают 0 и 1, серый — ту же светлоту', () => {
    expect(grayLevel(0, 0, 0)).toBe(0);
    expect(grayLevel(1, 1, 1)).toBeCloseTo(1, 12);
    for (const value of [0, 0.02, 0.2, 0.5, 0.8, 1]) {
      expect(grayLevel(value, value, value)).toBeCloseTo(value, 6);
    }
  });

  it('основные цвета сохраняют зрительную светлоту: синий тёмный, зелёный светлый', () => {
    // Значения — sRGB-серая шкала, соответствующая линейной яркости Rec. 709.
    expect(grayLevel(0, 0, 1) * 255).toBeGreaterThan(70);
    expect(grayLevel(0, 0, 1) * 255).toBeLessThan(82);
    expect(grayLevel(1, 0, 0) * 255).toBeGreaterThan(121);
    expect(grayLevel(1, 0, 0) * 255).toBeLessThan(133);
    expect(grayLevel(0, 1, 0) * 255).toBeGreaterThan(214);
    expect(grayLevel(0, 1, 0) * 255).toBeLessThan(226);
    // Наивное среднее каналов дало бы для синего ~85 и для зелёного ~85,
    // а luma по гамма-значениям — ~18 для синего и ~182 для зелёного.
    expect(grayLevel(0, 0, 1)).toBeLessThan(grayLevel(1, 1, 0));
    expect(grayLevel(1, 0, 0)).toBeLessThan(grayLevel(0, 1, 0));
  });
});

describe('тональное квантование', () => {
  for (const count of [2, 3, 5, 7, 9]) {
    it(`${count} тонов: ровно ${count} равноотстоящих уровней на шкале`, () => {
      const levels = new Set<number>();
      for (let i = 0; i <= 1000; i += 1) levels.add(quantizeTones(i / 1000, count));
      expect([...levels].sort((a, b) => a - b)).toEqual(
        Array.from({ length: count }, (_, index) => index / (count - 1)),
      );
      expect(quantizeTones(0, count)).toBe(0);
      expect(quantizeTones(1, count)).toBe(1);
      expect(quantizeTones(levelAt(count, 0), count)).toBe(0);
      expect(quantizeTones(levelAt(count, count - 1), count)).toBe(1);
    });
  }

  it('границы ступеней лежат посередине между соседними уровнями', () => {
    expect(quantizeTones(0.249, 3)).toBe(0);
    expect(quantizeTones(0.25, 3)).toBe(0.5);
    expect(quantizeTones(0.749, 3)).toBe(0.5);
    expect(quantizeTones(0.75, 3)).toBe(1);
    expect(quantizeTones(0.0624, 9)).toBe(0);
    expect(quantizeTones(0.0625, 9)).toBe(0.125);
  });

  it('защищает диапазон и вырожденное число ступеней', () => {
    expect(quantizeTones(-1, 5)).toBe(0);
    expect(quantizeTones(2, 5)).toBe(1);
    expect(quantizeTones(Number.NaN, 5)).toBe(0);
    expect(quantizeTones(0.5, 1)).toBe(1);
  });

  it('два тона: порог монотонен, граница включительно белая', () => {
    expect(twoTone(0.49, 50)).toBe(0);
    expect(twoTone(0.5, 50)).toBe(1);
    expect(twoTone(0.51, 50)).toBe(1);
    expect(twoTone(0.2, 0)).toBe(1);
    expect(twoTone(0.9999, 100)).toBe(0);
    expect(twoTone(1, 100)).toBe(1);
    let whites = 0;
    for (let threshold = 0; threshold <= 100; threshold += 5) {
      const next = threshold / 100;
      if (threshold <= 50) expect(twoTone(0.5, threshold)).toBe(1);
      else expect(twoTone(0.5, threshold)).toBe(0);
    }
    const at = (threshold: number): number => {
      let count = 0;
      for (let i = 0; i <= 100; i += 1) count += twoTone(i / 100, threshold);
      return count;
    };
    const counts = [20, 50, 80].map(at);
    expect(counts[0]).toBeGreaterThan(counts[1]);
    expect(counts[1]).toBeGreaterThan(counts[2]);
    expect(whites).toBe(0);
  });
});

describe('прищур', () => {
  it('0 — без размытия, 100 — максимум, середина — половина', () => {
    expect(squintToSigma(0)).toBe(0);
    expect(squintToSigma(100)).toBeCloseTo(SQUINT_MAX_SIGMA_RATIO, 12);
    expect(squintToSigma(50)).toBeCloseTo(SQUINT_MAX_SIGMA_RATIO / 2, 12);
    expect(squintToSigma(-5)).toBe(0);
    expect(squintToSigma(250)).toBeCloseTo(SQUINT_MAX_SIGMA_RATIO, 12);
    expect(squintToSigma(Number.NaN)).toBe(0);
    let previous = 0;
    for (let value = 0; value <= 100; value += 5) {
      const sigma = squintToSigma(value);
      expect(sigma).toBeGreaterThanOrEqual(previous);
      expect(sigma).toBeGreaterThanOrEqual(0);
      expect(sigma).toBeLessThanOrEqual(SQUINT_MAX_SIGMA_RATIO);
      previous = sigma;
    }
  });
});

function levelAt(count: number, index: number): number {
  return index / (count - 1);
}
