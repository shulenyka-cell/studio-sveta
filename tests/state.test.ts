import { describe, expect, it } from 'vitest';
import {
  DEFAULTS,
  LIGHT_COLORS,
  LIGHT_LIMITS,
  LIMITS,
  PRIMARY_LIGHT_DEFAULTS,
  SECOND_LIGHT_DEFAULTS,
  THIRD_LIGHT_DEFAULTS,
  STORAGE_KEY,
  STATE_VERSION,
  createDefaultState,
  getLamp,
  isLightColorId,
  isLightColorValue,
  lightColorCss,
  lightColorHex,
  normalizeLightColorValue,
  resolveLightColorHex,
  loadSceneState,
  normalizeAngle,
  parseSceneState,
  saveSceneState,
  validateState,
  withAddedSecondLight,
  withAddedThirdLight,
  withAzimuth,
  withElevation,
  withHasRotated,
  withLightColor,
  withLightEnabled,
  withLightIntensity,
  withLightModifier,
  withLightType,
  withRemovedSecondLight,
  withRemovedThirdLight,
  withRotation,
  withSubject,
  withViewCentered,
  withZoomFactor,
  withZoomReset,
  withAnalysisMode,
  withAnalysisThreshold,
  withAnalysisSquint,
  withAnalysisMirror,
  withAnalysisReset,
  type SceneState,
  type StateStorage,
} from '../src/state';
import { DEFAULT_ANALYSIS } from '../src/analysis';
import { DEFAULT_COMPOSITION } from '../src/composition';
import {
  LIGHT_TYPE_IDS,
  LIGHT_TYPE_LABELS,
  MODIFIER_IDS,
  MODIFIER_LABELS,
  isLightTypeId,
  isModifierId,
  resolveLampOptics,
} from '../src/lightTypes';
import { DEFAULT_SUBJECT, LEGACY_SUBJECT_ALIASES, SUBJECT_IDS, isSubjectId, normalizeSubject } from '../src/subjects';

class MemoryStorage implements StateStorage {
  readonly data = new Map<string, string>();
  writes = 0;
  getItem(key: string): string | null {
    return this.data.has(key) ? (this.data.get(key) as string) : null;
  }
  setItem(key: string, value: string): void {
    this.writes += 1;
    this.data.set(key, value);
  }
}

class BrokenReadStorage implements StateStorage {
  getItem(): string | null {
    throw new Error('SecurityError: хранилище недоступно');
  }
  setItem(): void {
    throw new Error('QuotaExceededError');
  }
}

function validState(overrides: Partial<SceneState> = {}): SceneState {
  return { ...createDefaultState(), ...overrides };
}

describe('исходное состояние сцены', () => {
  it('задаёт голову в три четверти, масштаб 1, одну белую лампу (солнце через софтбокс) и верхний боковой свет', () => {
    const state = createDefaultState();
    expect(state).toEqual({
      version: 8,
      yaw: 26,
      pitch: -3,
      zoom: 1,
      panX: 0,
      panY: 0,
      azimuth: 322,
      elevation: 36,
      primaryLight: { enabled: true, intensity: 100, color: 'white', type: 'sun', modifier: 'softbox' },
      secondLight: null,
      thirdLight: null,
      subject: 'head_structure',
      backdrop: null,
      surface: null,
      hasRotated: false,
      analysis: DEFAULT_ANALYSIS,
      composition: DEFAULT_COMPOSITION,
    });
    expect(state.yaw).toBe(DEFAULTS.yaw);
    expect(state.primaryLight).toEqual(PRIMARY_LIGHT_DEFAULTS);
    expect(state.subject).toBe(DEFAULT_SUBJECT);
  });

  it('возвращает новый объект при каждом вызове и не делит вложенные настройки лампы', () => {
    const a = createDefaultState();
    const b = createDefaultState();
    expect(a).not.toBe(b);
    expect(a.primaryLight).not.toBe(b.primaryLight);
    a.yaw = 100;
    a.primaryLight.enabled = false;
    expect(b.yaw).toBe(26);
    expect(b.primaryLight.enabled).toBe(true);
  });
});

describe('normalizeAngle', () => {
  it.each([
    [0, 0],
    [360, 0],
    [720, 0],
    [-360, 0],
    [370, 10],
    [10, 10],
    [-10, 350],
    [359.5, 359.5],
    [725, 5],
    [-0.25, 359.75],
    [1080.75, 0.75],
  ])('приводит %s к %s', (input, expected) => {
    expect(normalizeAngle(input)).toBeCloseTo(expected, 9);
  });

  it('результат всегда лежит в [0, 360)', () => {
    for (let value = -1000; value <= 1000; value += 7.3) {
      const normalized = normalizeAngle(value);
      expect(normalized).toBeGreaterThanOrEqual(0);
      expect(normalized).toBeLessThan(360);
    }
  });

  it('не пропускает NaN и бесконечность', () => {
    expect(normalizeAngle(Number.NaN)).toBe(0);
    expect(normalizeAngle(Number.POSITIVE_INFINITY)).toBe(0);
    expect(normalizeAngle(Number.NEGATIVE_INFINITY)).toBe(0);
  });
});

describe('validateState: границы и типы', () => {
  it('принимает корректный снимок и нормализует углы', () => {
    const saved = validState({ yaw: -10, azimuth: 725 });
    const restored = validateState(saved);
    expect(restored).toEqual({ ...saved, yaw: 350, azimuth: 5 });
  });

  it.each([
    ['null', null],
    ['массив', []],
    ['строка', 'state'],
    ['пустой объект', {}],
    ['другая версия', { ...createDefaultState(), version: 9 }],
    ['прежняя версия 7 без миграции', { ...createDefaultState(), version: 7 }],
    ['прежняя версия 6 без миграции', { ...createDefaultState(), version: 6 }],
    ['прежняя версия 5', { ...createDefaultState(), version: 5 }],
    ['прежняя версия 4', { ...createDefaultState(), version: 4 }],
    ['прежняя версия 3', { ...createDefaultState(), version: 3 }],
    ['прежняя версия 2', { ...createDefaultState(), version: 2 }],
    ['старая версия 1', { ...createDefaultState(), version: 1 }],
  ])('отклоняет %s', (_name, raw) => {
    expect(validateState(raw)).toBeNull();
  });

  it.each([
    ['yaw строкой', { yaw: '26' }],
    ['yaw NaN', { yaw: Number.NaN }],
    ['yaw бесконечность', { yaw: Number.POSITIVE_INFINITY }],
    ['pitch NaN', { pitch: Number.NaN }],
    ['zoom строкой', { zoom: '1' }],
    ['azimuth null', { azimuth: null }],
    ['elevation бесконечность', { elevation: Number.NEGATIVE_INFINITY }],
    ['panX NaN', { panX: Number.NaN }],
    ['panY за пределом', { panY: -LIMITS.panMax - 0.01 }],
    ['hasRotated строкой', { hasRotated: 'true' }],
    ['hasRotated числом', { hasRotated: 1 }],
    ['нет hasRotated', { hasRotated: undefined }],
    ['subject числом', { subject: 1 }],
    ['subject неизвестный', { subject: 'washington' }],
    ['subject пустой строкой', { subject: '' }],
    ['нет subject', { subject: undefined }],
    ['primaryLight отсутствует', { primaryLight: undefined }],
    ['primaryLight строкой', { primaryLight: 'white' }],
    ['primaryLight.enabled строкой', { primaryLight: { ...PRIMARY_LIGHT_DEFAULTS, enabled: 'да' } }],
    ['primaryLight.intensity NaN', { primaryLight: { ...PRIMARY_LIGHT_DEFAULTS, intensity: Number.NaN } }],
    ['primaryLight.intensity ниже предела', { primaryLight: { ...PRIMARY_LIGHT_DEFAULTS, intensity: 9 } }],
    ['primaryLight.intensity выше предела', { primaryLight: { ...PRIMARY_LIGHT_DEFAULTS, intensity: 201 } }],
    ['primaryLight.color неизвестен', { primaryLight: { ...PRIMARY_LIGHT_DEFAULTS, color: 'green' } }],
    ['primaryLight.color короткий hex', { primaryLight: { ...PRIMARY_LIGHT_DEFAULTS, color: '#fff' } }],
    ['primaryLight.color hex без решётки', { primaryLight: { ...PRIMARY_LIGHT_DEFAULTS, color: 'ffc78a' } }],
    ['primaryLight.color hex с лишним символом', { primaryLight: { ...PRIMARY_LIGHT_DEFAULTS, color: '#ffc78aa' } }],
    ['primaryLight.color не строка', { primaryLight: { ...PRIMARY_LIGHT_DEFAULTS, color: 123 } }],
    ['primaryLight.type отсутствует', { primaryLight: { ...PRIMARY_LIGHT_DEFAULTS, type: undefined } }],
    ['primaryLight.type неизвестен', { primaryLight: { ...PRIMARY_LIGHT_DEFAULTS, type: 'laser' } }],
    ['primaryLight.modifier отсутствует', { primaryLight: { ...PRIMARY_LIGHT_DEFAULTS, modifier: undefined } }],
    ['primaryLight.modifier неизвестен', { primaryLight: { ...PRIMARY_LIGHT_DEFAULTS, modifier: 'umbrella' } }],
    ['secondLight строкой', { secondLight: 'cold' }],
    ['secondLight без enabled', { secondLight: { ...SECOND_LIGHT_DEFAULTS, enabled: undefined } }],
    ['secondLight.azimuth NaN', { secondLight: { ...SECOND_LIGHT_DEFAULTS, azimuth: Number.NaN } }],
    ['secondLight.elevation выше предела', { secondLight: { ...SECOND_LIGHT_DEFAULTS, elevation: 76 } }],
    ['secondLight.intensity ниже предела', { secondLight: { ...SECOND_LIGHT_DEFAULTS, intensity: 0 } }],
    ['secondLight.color неизвестен', { secondLight: { ...SECOND_LIGHT_DEFAULTS, color: 'pink' } }],
    ['secondLight.type неизвестен', { secondLight: { ...SECOND_LIGHT_DEFAULTS, type: 'candle' } }],
    ['secondLight.modifier неизвестен', { secondLight: { ...SECOND_LIGHT_DEFAULTS, modifier: 'grid' } }],
    ['thirdLight отсутствует', { thirdLight: undefined }],
    ['thirdLight строкой', { thirdLight: 'warm' }],
    ['thirdLight без типа', { thirdLight: { ...THIRD_LIGHT_DEFAULTS, type: undefined } }],
    ['thirdLight без насадки', { thirdLight: { ...THIRD_LIGHT_DEFAULTS, modifier: undefined } }],
    ['thirdLight.azimuth NaN', { thirdLight: { ...THIRD_LIGHT_DEFAULTS, azimuth: Number.NaN } }],
    ['thirdLight.elevation ниже предела', { thirdLight: { ...THIRD_LIGHT_DEFAULTS, elevation: -56 } }],
    ['thirdLight.intensity выше предела', { thirdLight: { ...THIRD_LIGHT_DEFAULTS, intensity: 250 } }],
    ['thirdLight.color короткий hex', { thirdLight: { ...THIRD_LIGHT_DEFAULTS, color: '#abc' } }],
  ])('отклоняет некорректное поле: %s', (_name, patch) => {
    expect(validateState({ ...createDefaultState(), ...patch })).toBeNull();
  });

  it('принимает ровно граничные значения обеих ламп', () => {
    const low = validateState(
      validState({
        pitch: LIMITS.pitchMin,
        zoom: LIMITS.zoomMin,
        panX: 0,
        panY: 0,
        elevation: LIMITS.elevationMin,
        primaryLight: { ...PRIMARY_LIGHT_DEFAULTS, enabled: false, intensity: LIGHT_LIMITS.intensityMin, color: 'warm', type: 'sun', modifier: 'octabox' },
        secondLight: { ...SECOND_LIGHT_DEFAULTS, azimuth: -10, elevation: LIMITS.elevationMin },
        thirdLight: { ...THIRD_LIGHT_DEFAULTS, azimuth: 720, elevation: LIMITS.elevationMax, color: '#10AAFF' },
      }),
    );
    const high = validateState(
      validState({
        pitch: LIMITS.pitchMax,
        zoom: LIMITS.zoomMax,
        panX: LIMITS.panMax,
        panY: -LIMITS.panMax,
        elevation: LIMITS.elevationMax,
        primaryLight: { ...PRIMARY_LIGHT_DEFAULTS, enabled: true, intensity: LIGHT_LIMITS.intensityMax, color: 'cool', type: 'bulb', modifier: 'beauty' },
        secondLight: { ...SECOND_LIGHT_DEFAULTS, azimuth: 725, elevation: LIMITS.elevationMax },
        thirdLight: { ...THIRD_LIGHT_DEFAULTS, azimuth: 0, elevation: LIMITS.elevationMin, color: '#000000' },
      }),
    );
    expect(low).toMatchObject({
      pitch: LIMITS.pitchMin,
      zoom: LIMITS.zoomMin,
      elevation: LIMITS.elevationMin,
      primaryLight: { enabled: false, intensity: LIGHT_LIMITS.intensityMin, color: 'warm', type: 'sun', modifier: 'octabox' },
    });
    expect(low?.secondLight?.azimuth).toBe(350);
    expect(low?.secondLight?.elevation).toBe(LIMITS.elevationMin);
    expect(low?.thirdLight?.azimuth).toBe(0);
    expect(low?.thirdLight?.elevation).toBe(LIMITS.elevationMax);
    expect(low?.thirdLight?.color).toBe('#10aaff');
    expect(high).toMatchObject({
      pitch: LIMITS.pitchMax,
      zoom: LIMITS.zoomMax,
      panX: LIMITS.panMax,
      panY: -LIMITS.panMax,
      primaryLight: { enabled: true, intensity: LIGHT_LIMITS.intensityMax, color: 'cool', type: 'bulb', modifier: 'beauty' },
    });
    expect(high?.secondLight?.azimuth).toBe(5);
    expect(high?.secondLight?.elevation).toBe(LIMITS.elevationMax);
    expect(high?.thirdLight?.azimuth).toBe(0);
    expect(high?.thirdLight?.elevation).toBe(LIMITS.elevationMin);
  });

  it.each([
    ['наклон ниже предела', { pitch: LIMITS.pitchMin - 0.01 }],
    ['наклон выше предела', { pitch: LIMITS.pitchMax + 0.01 }],
    ['масштаб меньше предела', { zoom: LIMITS.zoomMin - 0.01 }],
    ['масштаб больше предела', { zoom: LIMITS.zoomMax + 0.01 }],
    ['panX за пределом', { panX: LIMITS.panMax + 0.01 }],
    ['panY за пределом', { panY: -LIMITS.panMax - 0.01 }],
    ['высота света ниже предела', { elevation: LIMITS.elevationMin - 0.01 }],
    ['высота света выше предела', { elevation: LIMITS.elevationMax + 0.01 }],
  ])('отклоняет значение за пределами: %s', (_name, patch) => {
    expect(validateState({ ...createDefaultState(), ...patch })).toBeNull();
  });

  it('сдвиг кадра при zoom ≤ 1 сохраняется: кадрирование не зависит от масштаба', () => {
    for (const zoom of [LIMITS.zoomMin, 0.8, 1]) {
      const state = validateState(validState({ zoom, panX: 0.5, panY: -2.25 }));
      expect(state?.panX).toBe(0.5);
      expect(state?.panY).toBe(-2.25);
    }
    // Границы сдвига по-прежнему проверяются строго.
    expect(validateState(validState({ zoom: 1, panX: LIMITS.panMax + 0.01 }))).toBeNull();
    expect(validateState(validState({ zoom: 0.8, panY: -LIMITS.panMax - 0.01 }))).toBeNull();
  });
});

describe('разбор и загрузка сохранения', () => {
  it('parseSceneState возвращает null для пустой строки и мусора', () => {
    expect(parseSceneState(null)).toBeNull();
    expect(parseSceneState('')).toBeNull();
    expect(parseSceneState('{bad json')).toBeNull();
    expect(parseSceneState('null')).toBeNull();
    expect(parseSceneState('42')).toBeNull();
    expect(parseSceneState('{"version":1}')).toBeNull();
  });

  it('parseSceneState читает сохранённый снимок версии 6', () => {
    const parsed = parseSceneState(JSON.stringify(validState({ yaw: 370, hasRotated: true })));
    expect(parsed).not.toBeNull();
    expect(parsed?.yaw).toBe(10);
    expect(parsed?.hasRotated).toBe(true);
    expect(parsed?.version).toBe(8);
  });

  it('старый снимок версии 1 переводится в версию 6 без потери света и ракурса', () => {
    const legacy = {
      version: 1,
      yaw: 48,
      pitch: 5,
      zoom: 1.37,
      azimuth: 100,
      elevation: 20,
      hasRotated: true,
    };
    const migrated = parseSceneState(JSON.stringify(legacy));
    expect(migrated).toEqual({
      version: 8,
      analysis: DEFAULT_ANALYSIS,
      composition: DEFAULT_COMPOSITION,
      yaw: 48,
      pitch: 5,
      zoom: 1.37,
      panX: 0,
      panY: 0,
      azimuth: 100,
      elevation: 20,
      primaryLight: { enabled: true, intensity: 100, color: 'white', type: 'sun', modifier: 'softbox' },
      secondLight: null,
      thirdLight: null,
      subject: 'head_structure',
      backdrop: null,
      surface: null,
      hasRotated: true,
    });
    expect(validateState(legacy)).toBeNull();
  });

  it('снимок версии 2 переводится в версию 6: обе лампы, кадр и поворот сохраняются, модель — обрубовка, лампам добавлены type/modifier по умолчанию', () => {
    const legacy = {
      version: 2,
      yaw: 48,
      pitch: 5,
      zoom: 1.37,
      panX: 0.2,
      panY: -0.1,
      azimuth: 100,
      elevation: 20,
      primaryLight: { enabled: false, intensity: 85, color: 'warm' },
      secondLight: { enabled: true, intensity: 65, color: 'cool', azimuth: 210, elevation: -15 },
      hasRotated: true,
    };
    const migrated = parseSceneState(JSON.stringify(legacy));
    expect(migrated).toEqual({
      version: 8,
      analysis: DEFAULT_ANALYSIS,
      composition: DEFAULT_COMPOSITION,
      yaw: 48,
      pitch: 5,
      zoom: 1.37,
      panX: 0.2,
      panY: -0.1,
      azimuth: 100,
      elevation: 20,
      primaryLight: { enabled: false, intensity: 85, color: 'warm', type: 'sun', modifier: 'none' },
      secondLight: {
        enabled: true,
        intensity: 65,
        color: 'cool',
        azimuth: 210,
        elevation: -15,
        type: 'sun',
        modifier: 'none',
      },
      thirdLight: null,
      subject: 'head_structure',
      backdrop: null,
      surface: null,
      hasRotated: true,
    });
    expect(validateState(legacy)).toBeNull();
    expect(validateState(migrated)).toEqual(migrated);
  });

  it('снимок версии 3 переводится в версию 6: свет, поза, масштаб, кадр и лампы сохраняются, hairVisible отбрасывается', () => {
    const legacy = {
      version: 3,
      yaw: 48,
      pitch: 5,
      zoom: 1.37,
      panX: 0.2,
      panY: -0.1,
      azimuth: 100,
      elevation: 20,
      primaryLight: { enabled: false, intensity: 85, color: 'warm' },
      secondLight: { enabled: true, intensity: 65, color: 'cool', azimuth: 210, elevation: -15 },
      hairVisible: false,
      hasRotated: true,
    };
    const migrated = parseSceneState(JSON.stringify(legacy));
    expect(migrated).not.toBeNull();
    expect(migrated).toEqual({
      version: 8,
      analysis: DEFAULT_ANALYSIS,
      composition: DEFAULT_COMPOSITION,
      yaw: 48,
      pitch: 5,
      zoom: 1.37,
      panX: 0.2,
      panY: -0.1,
      azimuth: 100,
      elevation: 20,
      primaryLight: { enabled: false, intensity: 85, color: 'warm', type: 'sun', modifier: 'none' },
      secondLight: {
        enabled: true,
        intensity: 65,
        color: 'cool',
        azimuth: 210,
        elevation: -15,
        type: 'sun',
        modifier: 'none',
      },
      thirdLight: null,
      subject: 'head_structure',
      backdrop: null,
      surface: null,
      hasRotated: true,
    });
    expect(migrated && 'hairVisible' in migrated).toBe(false);
    expect(validateState(legacy)).toBeNull();
  });

  it('снимок версии 3 с показанной причёской и сохранённой второй лампой тоже мигрирует', () => {
    const legacy = {
      version: 3,
      yaw: 350,
      pitch: -12,
      zoom: 1,
      panX: 0,
      panY: 0,
      azimuth: 322,
      elevation: 36,
      primaryLight: { enabled: true, intensity: 100, color: 'white' },
      secondLight: null,
      hairVisible: true,
      hasRotated: false,
    };
    const migrated = parseSceneState(JSON.stringify(legacy));
    expect(migrated).toMatchObject({
      version: 8,
      analysis: DEFAULT_ANALYSIS,
      composition: DEFAULT_COMPOSITION,
      subject: 'head_structure',
      backdrop: null,
      surface: null,
      yaw: 350,
      pitch: -12,
      azimuth: 322,
      elevation: 36,
      hasRotated: false,
    });
    expect(migrated?.secondLight).toBeNull();
    expect(migrated?.thirdLight).toBeNull();
  });

  it('некорректный старый снимок версии 2 не мигрирует', () => {
    const legacy = {
      ...createDefaultState(),
      version: 2,
      primaryLight: { enabled: 'да', intensity: 100, color: 'white' },
    };
    expect(parseSceneState(JSON.stringify(legacy))).toBeNull();
  });

  it('некорректный старый снимок версии 3 не мигрирует', () => {
    const legacy = {
      ...createDefaultState(),
      version: 3,
      hairVisible: true,
      primaryLight: { enabled: 'да', intensity: 100, color: 'white' },
    };
    expect(parseSceneState(JSON.stringify(legacy))).toBeNull();
    expect(parseSceneState(JSON.stringify({ ...legacy, primaryLight: { enabled: true, intensity: 100, color: 'white' }, pitch: 99 }))).toBeNull();
  });

  it('снимок версии 4 переводится в версию 6: поза, кадр, обе лампы, subject и hasRotated сохраняются, лампам добавлены type/modifier, thirdLight=null', () => {
    const legacy = {
      version: 4,
      yaw: 48,
      pitch: 5,
      zoom: 1.37,
      panX: 0.2,
      panY: -0.1,
      azimuth: 100,
      elevation: 20,
      primaryLight: { enabled: false, intensity: 85, color: 'warm' },
      secondLight: { enabled: true, intensity: 70, color: 'cool', azimuth: 210, elevation: -15 },
      subject: 'david',
      hasRotated: true,
    };
    const raw = JSON.stringify(legacy);
    const storage = new MemoryStorage();
    storage.data.set(STORAGE_KEY, raw);
    const loaded = loadSceneState(storage);
    expect(loaded).toEqual({
      version: 8,
      analysis: DEFAULT_ANALYSIS,
      composition: DEFAULT_COMPOSITION,
      yaw: 48,
      pitch: 5,
      zoom: 1.37,
      panX: 0.2,
      panY: -0.1,
      azimuth: 100,
      elevation: 20,
      primaryLight: { enabled: false, intensity: 85, color: 'warm', type: 'sun', modifier: 'none' },
      secondLight: {
        enabled: true,
        intensity: 70,
        color: 'cool',
        azimuth: 210,
        elevation: -15,
        type: 'sun',
        modifier: 'none',
      },
      thirdLight: null,
      subject: 'david',
      backdrop: null,
      surface: null,
      hasRotated: true,
    });
    expect(parseSceneState(raw)).toEqual(loaded);
    // Чтение v4 не пишет в localStorage: сырые байты остаются прежними до первого save.
    expect(storage.writes).toBe(0);
    expect(storage.data.get(STORAGE_KEY)).toBe(raw);
    expect(loadSceneState(storage)).toEqual(loaded);
    expect(storage.writes).toBe(0);
    // validateState — строгая проверка только текущей версии.
    expect(validateState(legacy)).toBeNull();
    // Первое сохранение (после любого действия) пишет уже версию 6.
    expect(saveSceneState(storage, loaded)).toBe(true);
    const rewritten = JSON.parse(storage.data.get(STORAGE_KEY) as string);
    expect(rewritten.version).toBe(8);
    expect(rewritten.thirdLight).toBeNull();
    expect(rewritten.primaryLight).toMatchObject({ type: 'sun', modifier: 'none' });
    expect(rewritten.secondLight).toMatchObject({ type: 'sun', modifier: 'none' });
  });

  it('при миграции v2–v4 старые type/modifier и посторонний thirdLight не подменяют значения по умолчанию', () => {
    const legacy = {
      version: 4,
      yaw: 26,
      pitch: -3,
      zoom: 1,
      panX: 0,
      panY: 0,
      azimuth: 322,
      elevation: 36,
      primaryLight: { enabled: true, intensity: 100, color: 'white', type: 'spot', modifier: 'softbox' },
      secondLight: { enabled: true, intensity: 65, color: 'cool', azimuth: 120, elevation: 24, type: 'sun' },
      thirdLight: { junk: true },
      subject: 'head_structure',
      hasRotated: false,
    };
    const migrated = parseSceneState(JSON.stringify(legacy));
    expect(migrated?.primaryLight).toMatchObject({ type: 'sun', modifier: 'none' });
    expect(migrated?.secondLight).toMatchObject({ type: 'sun', modifier: 'none' });
    expect(migrated?.thirdLight).toBeNull();
  });

  it('некорректный старый снимок версии 4 не мигрирует: битые поля и hex-цвет, которого в v4 не было', () => {
    const legacy = {
      ...createDefaultState(),
      version: 4,
      primaryLight: { enabled: true, intensity: 100, color: 'white' },
      secondLight: null,
      subject: 'head_structure',
    };
    expect(parseSceneState(JSON.stringify(legacy))).not.toBeNull();
    expect(parseSceneState(JSON.stringify({ ...legacy, primaryLight: { enabled: 'да', intensity: 100, color: 'white' } }))).toBeNull();
    expect(parseSceneState(JSON.stringify({ ...legacy, primaryLight: { enabled: true, intensity: 100, color: '#ff0000' } }))).toBeNull();
    expect(parseSceneState(JSON.stringify({ ...legacy, secondLight: { ...legacy.primaryLight, azimuth: 10, elevation: 0, color: '#abcdef' } }))).toBeNull();
    expect(parseSceneState(JSON.stringify({ ...legacy, subject: 'washington' }))).toBeNull();
    expect(parseSceneState(JSON.stringify({ ...legacy, elevation: 99 }))).toBeNull();
  });

  it('v6 строго требует thirdLight: отсутствие ключа отклоняет снимок, null и полная лампа допустимы', () => {
    const state = createDefaultState();
    const { thirdLight: _omitted, ...withoutThird } = state;
    void _omitted;
    expect('thirdLight' in withoutThird).toBe(false);
    expect(validateState(withoutThird)).toBeNull();
    expect(parseSceneState(JSON.stringify(withoutThird))).toBeNull();
    expect(validateState({ ...state, thirdLight: undefined })).toBeNull();
    expect(validateState({ ...state, thirdLight: null })).toEqual(state);
    const withThird = withAddedThirdLight(state);
    expect(validateState(withThird)?.thirdLight).toEqual(THIRD_LIGHT_DEFAULTS);
  });

  it('v6 нормализует hex-цвет лампы в нижний регистр при чтении, а остальные поля проверяет строго', () => {
    const state = validState({
      primaryLight: { ...PRIMARY_LIGHT_DEFAULTS, color: '#AABBCC' },
      thirdLight: { ...THIRD_LIGHT_DEFAULTS, color: '#10AAFF' },
    });
    const restored = validateState(state);
    expect(restored?.primaryLight.color).toBe('#aabbcc');
    expect(restored?.thirdLight?.color).toBe('#10aaff');
    expect(restored?.thirdLight?.type).toBe('sun');
    expect(restored?.thirdLight?.modifier).toBe('none');
  });

  it('старый тип window из снимка v6 читается как sun: остальные настройки лампы и сцены сохраняются', () => {
    const state = validState({
      secondLight: { ...SECOND_LIGHT_DEFAULTS, type: 'window' as never, intensity: 80, color: 'warm', modifier: 'softbox' },
    });
    const legacy = {
      ...state,
      primaryLight: { ...state.primaryLight, type: 'window', modifier: 'octabox', intensity: 135 },
    };
    const loaded = parseSceneState(JSON.stringify(legacy));
    expect(loaded?.primaryLight).toEqual({
      enabled: true,
      intensity: 135,
      color: 'white',
      type: 'sun',
      modifier: 'octabox',
    });
    expect(loaded?.secondLight).toEqual({
      enabled: true,
      intensity: 80,
      color: 'warm',
      azimuth: 120,
      elevation: 24,
      type: 'sun',
      modifier: 'softbox',
    });
    expect(loaded?.subject).toBe('head_structure');
    expect(loaded?.version).toBe(8);
    // Удалённый пункт не становится новым допустимым типом: только алиас при чтении.
    expect(parseSceneState(JSON.stringify({ ...legacy, primaryLight: { ...legacy.primaryLight, type: 'laser' } }))).toBeNull();
    // Сохранённый снимок уже пишет только актуальный sun.
    const storage = new MemoryStorage();
    expect(saveSceneState(storage, loaded!)).toBe(true);
    expect(JSON.parse(storage.data.get(STORAGE_KEY) as string).primaryLight.type).toBe('sun');
  });

  it('loadSceneState читает валидный снимок версии 6', () => {
    const storage = new MemoryStorage();
    const saved = validState({
      yaw: 123.5,
      pitch: 8,
      zoom: 1.35,
      panX: 0.2,
      panY: -0.1,
      azimuth: 90,
      elevation: -20,
      hasRotated: true,
      secondLight: { ...SECOND_LIGHT_DEFAULTS },
      thirdLight: { ...THIRD_LIGHT_DEFAULTS, type: 'sun', modifier: 'softbox', color: '#a1b2c3' },
      subject: 'david',
    });
    storage.data.set(STORAGE_KEY, JSON.stringify(saved));
    expect(loadSceneState(storage)).toEqual(saved);
  });

  it('loadSceneState при отсутствии записи отдаёт исходную сцену', () => {
    expect(loadSceneState(new MemoryStorage())).toEqual(createDefaultState());
  });

  it('loadSceneState переживает повреждённый JSON и неверные значения', () => {
    const storage = new MemoryStorage();
    storage.data.set(STORAGE_KEY, '{"version":1,"yaw":');
    expect(loadSceneState(storage)).toEqual(createDefaultState());
    storage.data.set(STORAGE_KEY, JSON.stringify(validState({ zoom: 99 })));
    expect(loadSceneState(storage)).toEqual(createDefaultState());
    storage.data.set(STORAGE_KEY, JSON.stringify({ ...validState(), hasRotated: 'да' }));
    expect(loadSceneState(storage)).toEqual(createDefaultState());
    storage.data.set(
      STORAGE_KEY,
      JSON.stringify({ ...validState(), secondLight: { ...SECOND_LIGHT_DEFAULTS, color: 'neon' } }),
    );
    expect(loadSceneState(storage)).toEqual(createDefaultState());
  });

  it('loadSceneState не падает, когда хранилище бросает исключение', () => {
    expect(loadSceneState(new BrokenReadStorage())).toEqual(createDefaultState());
    expect(loadSceneState(null)).toEqual(createDefaultState());
    expect(loadSceneState(undefined)).toEqual(createDefaultState());
  });

  it('saveSceneState сохраняет снимок под нужным ключом и его можно прочитать обратно', () => {
    const storage = new MemoryStorage();
    const state = withAddedSecondLight(
      validState({ yaw: 41, zoom: 1.6, panX: 0.3, panY: 0.2, azimuth: 12, elevation: 70, hasRotated: true }),
    );
    const withThird = withAddedThirdLight(state);
    expect(saveSceneState(storage, withThird)).toBe(true);
    expect(storage.data.has(STORAGE_KEY)).toBe(true);
    expect(loadSceneState(storage)).toEqual(withThird);
    const raw = JSON.parse(storage.data.get(STORAGE_KEY) as string);
    // Открытая панель, выбранная лампа и прочие временные поля в снимок не попадают.
    expect(Object.keys(raw).sort()).toEqual(
      [
        'analysis',
        'composition',
        'azimuth',
        'backdrop',
        'elevation',
        'hasRotated',
        'panX',
        'panY',
        'pitch',
        'primaryLight',
        'secondLight',
        'thirdLight',
        'subject',
        'surface',
        'version',
        'yaw',
        'zoom',
      ].sort(),
    );
    expect(raw).not.toHaveProperty('hairVisible');
  });

  it('saveSceneState возвращает false при отказе хранилища и не бросает исключение', () => {
    expect(saveSceneState(new BrokenReadStorage(), createDefaultState())).toBe(false);
    expect(saveSceneState(null, createDefaultState())).toBe(false);
  });

  it('полный цикл сохранение → перезапуск сохраняет все три лампы (цвет, тип, насадку), масштаб и кадр', () => {
    const storage = new MemoryStorage();
    let state = createDefaultState();
    state = withRotation(state, -55, 10);
    state = withHasRotated(state);
    state = withZoomFactor(state, 1.5);
    state = { ...state, panX: 0.4, panY: -0.3 };
    state = withAzimuth(state, 15);
    state = withElevation(state, 64);
    state = withLightIntensity(withLightColor(state, 'primary', 'warm'), 'primary', 140);
    state = withLightType(state, 'primary', 'sun');
    state = withLightModifier(state, 'primary', 'octabox');
    state = withAddedSecondLight(state, { azimuth: 180, elevation: -20, intensity: 85, color: 'cool' });
    state = withAzimuth(state, 200, 'second');
    state = withElevation(state, 10, 'second');
    state = withLightEnabled(state, 'second', false);
    state = withAddedThirdLight(state, { azimuth: 240, elevation: 8, intensity: 40, color: '#A1B2C3' });
    state = withLightIntensity(withLightColor(state, 'third', '#10aaff'), 'third', 55);
    state = withLightModifier(withLightType(state, 'third', 'bulb'), 'third', 'beauty');
    expect(saveSceneState(storage, state)).toBe(true);
    const restored = loadSceneState(storage);
    expect(restored).toEqual(state);
    expect(restored.hasRotated).toBe(true);
    expect(restored.zoom).toBeCloseTo(1.5, 9);
    expect(restored.primaryLight).toEqual({
      enabled: true,
      intensity: 140,
      color: 'warm',
      type: 'sun',
      modifier: 'octabox',
    });
    expect(restored.secondLight).toEqual({
      enabled: false,
      intensity: 85,
      color: 'cool',
      azimuth: 200,
      elevation: 10,
      type: 'sun',
      modifier: 'none',
    });
    expect(restored.thirdLight).toEqual({
      enabled: true,
      intensity: 55,
      color: '#10aaff',
      azimuth: 240,
      elevation: 8,
      type: 'bulb',
      modifier: 'beauty',
    });
  });
});

describe('поворот головы', () => {
  it('переходит через 359° → 0° без скачка', () => {
    const before = withRotation(validState({ yaw: 359, pitch: 0 }), 2, 0);
    expect(before.yaw).toBeCloseTo(1, 9);
    const after = withRotation(before, -3, 0);
    expect(after.yaw).toBeCloseTo(358, 9);
    expect(after.yaw).toBeLessThan(360);
    expect(after.yaw).toBeGreaterThanOrEqual(0);
  });

  it('вращает в обе стороны и нормализует отрицательные углы', () => {
    expect(withRotation(validState({ yaw: 4 }), -10, 0).yaw).toBe(354);
    expect(withRotation(validState({ yaw: 350 }), 400, 0).yaw).toBe(30);
  });

  it('ограничивает наклон в обе стороны', () => {
    expect(withRotation(validState({ pitch: 20 }), 0, 100).pitch).toBe(LIMITS.pitchMax);
    expect(withRotation(validState({ pitch: -20 }), 0, -100).pitch).toBe(LIMITS.pitchMin);
    expect(withRotation(validState({ pitch: 0 }), 0, 5).pitch).toBe(5);
  });

  it('не мутирует исходный объект и не пропускает NaN', () => {
    const state = validState();
    const snapshot = JSON.stringify(state);
    const rotated = withRotation(state, 10, 10);
    expect(rotated).not.toBe(state);
    expect(JSON.stringify(state)).toBe(snapshot);
    expect(withRotation(state, Number.NaN, 10)).toBe(state);
    expect(withRotation(state, 10, Number.POSITIVE_INFINITY)).toBe(state);
  });

  it('флаг первого поворота ставится один раз и сохраняется', () => {
    const first = withHasRotated(createDefaultState());
    expect(first.hasRotated).toBe(true);
    expect(first.yaw).toBe(26);
    expect(withHasRotated(first)).toBe(first);
  });
});

describe('масштаб: границы и pinch', () => {
  it('умножает масштаб на коэффициент', () => {
    expect(withZoomFactor(validState({ zoom: 1 }), 1.5).zoom).toBeCloseTo(1.5, 9);
    expect(withZoomFactor(validState({ zoom: 1.2 }), 0.75).zoom).toBeCloseTo(0.9, 9);
  });

  it('не выходит за нижнюю и верхнюю границы', () => {
    expect(withZoomFactor(validState({ zoom: 1 }), 100).zoom).toBe(LIMITS.zoomMax);
    expect(withZoomFactor(validState({ zoom: 1 }), 0.01).zoom).toBe(LIMITS.zoomMin);
    const atMax = validState({ zoom: LIMITS.zoomMax });
    expect(withZoomFactor(atMax, 1.5)).toBe(atMax);
    const atMin = validState({ zoom: LIMITS.zoomMin });
    expect(withZoomFactor(atMin, 0.5)).toBe(atMin);
  });

  it('игнорирует некорректные коэффициенты', () => {
    const state = validState();
    expect(withZoomFactor(state, 0)).toBe(state);
    expect(withZoomFactor(state, -2)).toBe(state);
    expect(withZoomFactor(state, Number.NaN)).toBe(state);
    expect(withZoomFactor(state, Number.POSITIVE_INFINITY)).toBe(state);
  });

  it('серия шагов pinch не меняет поворот и свет', () => {
    let state = validState({ zoom: 0.8, yaw: 40, pitch: 5, azimuth: 322, elevation: 36 });
    const factors = [1.1, 1.1, 1.05, 0.95, 1.1];
    for (const factor of factors) state = withZoomFactor(state, factor);
    const expected = 0.8 * factors.reduce((acc, factor) => acc * factor, 1);
    expect(state.zoom).toBeCloseTo(expected, 9);
    expect(state.yaw).toBe(40);
    expect(state.pitch).toBe(5);
    expect(state.azimuth).toBe(322);
    expect(state.elevation).toBe(36);
  });

  it('в крайнем положении масштаб остаётся в допустимых пределах', () => {
    let state = validState({ zoom: 1 });
    for (let i = 0; i < 200; i += 1) state = withZoomFactor(state, 1.05);
    expect(state.zoom).toBe(LIMITS.zoomMax);
    for (let i = 0; i < 500; i += 1) state = withZoomFactor(state, 0.95);
    expect(state.zoom).toBe(LIMITS.zoomMin);
  });

  it('сдвиг кадра сохраняется при любом изменении масштаба, включая возврат к zoom ≤ 1', () => {
    let state = validState({ zoom: 1.9, panX: 1.2, panY: -0.8 });
    state = withZoomFactor(state, 1 / 1.9);
    expect(state.zoom).toBeCloseTo(1, 9);
    expect(state.panX).toBe(1.2);
    expect(state.panY).toBe(-0.8);
    const shallow = withZoomFactor(validState({ zoom: 1.4, panX: 0.5, panY: 0.4 }), 0.9);
    expect(shallow.zoom).toBeCloseTo(1.26, 9);
    expect(shallow.panX).toBe(0.5);
    expect(shallow.panY).toBe(0.4);
    const far = withZoomFactor(validState({ zoom: 1, panX: 3, panY: -2 }), 0.1);
    expect(far.zoom).toBe(LIMITS.zoomMin);
    expect(far.panX).toBe(3);
    expect(far.panY).toBe(-2);
    // Масштаб и сдвиг не трогают ракурс и свет.
    expect(far.yaw).toBe(state.yaw);
    expect(far.azimuth).toBe(state.azimuth);
    expect(far.primaryLight).toEqual(state.primaryLight);
  });

  it('«По центру» обнуляет только сдвиг кадра, «Сброс масштаба» меняет только масштаб', () => {
    const base = validState({ zoom: 1.6, panX: 1.2, panY: -0.8, yaw: 41, pitch: 7, azimuth: 120, elevation: 55 });
    const centered = withViewCentered(base);
    expect(centered).not.toBe(base);
    expect(centered.panX).toBe(0);
    expect(centered.panY).toBe(0);
    expect(centered.zoom).toBe(1.6);
    expect(centered.yaw).toBe(41);
    expect(centered.pitch).toBe(7);
    expect(centered.azimuth).toBe(120);
    expect(centered.elevation).toBe(55);
    expect(centered.primaryLight).toEqual(base.primaryLight);
    expect(centered.composition).toEqual(base.composition);
    // Исходный объект не мутирует.
    expect(base.panX).toBe(1.2);
    expect(base.panY).toBe(-0.8);
    // Уже центрированный кадр — no-op (тот же объект, шага истории не будет).
    expect(withViewCentered(centered)).toBe(centered);
    const defaultState = createDefaultState();
    expect(withViewCentered(defaultState)).toBe(defaultState);

    const reset = withZoomReset(base);
    expect(reset).not.toBe(base);
    expect(reset.zoom).toBe(1);
    expect(reset.panX).toBe(1.2);
    expect(reset.panY).toBe(-0.8);
    expect(reset.yaw).toBe(41);
    expect(reset.pitch).toBe(7);
    expect(reset.azimuth).toBe(120);
    expect(reset.elevation).toBe(55);
    expect(reset.primaryLight).toEqual(base.primaryLight);
    expect(base.zoom).toBe(1.6);
    // Уже единичный масштаб — no-op.
    const atOne = withZoomReset(reset);
    expect(atOne).toBe(reset);
    expect(withZoomReset(defaultState)).toBe(defaultState);
    // Сброс масштаба не зависит от того, сдвинут ли кадр.
    expect(withZoomReset(validState({ zoom: 0.55, panX: 0, panY: 0 })).zoom).toBe(1);
  });
});

describe('две независимые лампы (этап 4)', () => {
  it('у первой лампы свои положение, включение, яркость и цвет', () => {
    const state = validState();
    expect(getLamp(state, 'primary')).toEqual({
      enabled: true,
      intensity: 100,
      color: 'white',
      azimuth: 322,
      elevation: 36,
      type: 'sun',
      modifier: 'softbox',
    });
    expect(getLamp(state, 'second')).toBeNull();
    expect(getLamp(state, 'third')).toBeNull();
  });

  it('«Добавить свет» создаёт вторую лампу с исходными настройками, не меняя первую', () => {
    const before = validState({ yaw: 80, pitch: 12, zoom: 1.4, panX: 0.2, panY: -0.1, azimuth: 44, elevation: -12 });
    const beforePrimary = { ...before.primaryLight };
    const after = withAddedSecondLight(before);
    expect(after).not.toBe(before);
    expect(after.secondLight).toEqual(SECOND_LIGHT_DEFAULTS);
    expect(after.secondLight).not.toBe(SECOND_LIGHT_DEFAULTS);
    expect(after.azimuth).toBe(44);
    expect(after.elevation).toBe(-12);
    expect(after.primaryLight).toEqual(beforePrimary);
    expect(after.yaw).toBe(80);
    expect(after.panX).toBe(0.2);
    // Вторая лампа уже есть: повторное добавление ничего не меняет, третьей нет.
    expect(withAddedSecondLight(after)).toBe(after);
  });

  it('настройки второй лампы задаются при добавлении и проверяются', () => {
    const custom = withAddedSecondLight(createDefaultState(), {
      enabled: false,
      intensity: 120,
      color: 'warm',
      azimuth: -20,
      elevation: 40,
    });
    expect(custom.secondLight).toEqual({
      enabled: false,
      intensity: 120,
      color: 'warm',
      azimuth: 340,
      elevation: 40,
      type: 'sun',
      modifier: 'none',
    });
    expect(withAddedSecondLight(createDefaultState(), { color: 'pink' as never })).toEqual(
      withAddedSecondLight(createDefaultState(), { color: 'pink' as never }),
    );
    expect(withAddedSecondLight(createDefaultState(), { elevation: 999 }).secondLight).toBeNull();
  });

  it('положение каждой лампы меняется независимо: вторая не двигает первую', () => {
    const base = withAddedSecondLight(validState({ azimuth: 322, elevation: 36 }));
    let state = withAzimuth(base, 90, 'second');
    state = withElevation(state, 10, 'second');
    expect(state.azimuth).toBe(322);
    expect(state.elevation).toBe(36);
    expect(state.secondLight?.azimuth).toBe(90);
    expect(state.secondLight?.elevation).toBe(10);
    const movedFirst = withAzimuth(withElevation(state, -30, 'primary'), 123, 'primary');
    expect(movedFirst.azimuth).toBe(123);
    expect(movedFirst.elevation).toBe(-30);
    expect(movedFirst.secondLight?.azimuth).toBe(90);
    expect(movedFirst.secondLight?.elevation).toBe(10);
  });

  it('азимут второй лампы нормализуется через 359° → 0° и не трогает остальное', () => {
    const base = withAddedSecondLight(validState());
    const wrapped = withAzimuth(base, 360.5, 'second');
    expect(wrapped.secondLight?.azimuth).toBe(0.5);
    expect(wrapped.azimuth).toBe(322);
    expect(withAzimuth(base, Number.NaN, 'second')).toBe(base);
    expect(withElevation(base, 999, 'second').secondLight?.elevation).toBe(LIMITS.elevationMax);
    expect(withElevation(base, -999, 'second').secondLight?.elevation).toBe(LIMITS.elevationMin);
    expect(withElevation(base, Number.NaN, 'second')).toBe(base);
    // Без второй лампы операции со второй ничего не добавляют.
    const single = validState();
    expect(withAzimuth(single, 100, 'second')).toBe(single);
    expect(withElevation(single, 10, 'second')).toBe(single);
  });

  it('каждую лампу можно выключить и включить отдельно', () => {
    const both = withAddedSecondLight(validState());
    const secondOff = withLightEnabled(both, 'second', false);
    expect(secondOff.primaryLight.enabled).toBe(true);
    expect(secondOff.secondLight?.enabled).toBe(false);
    const again = withLightEnabled(secondOff, 'second', true);
    expect(again.secondLight?.enabled).toBe(true);
    const firstOff = withLightEnabled(both, 'primary', false);
    expect(firstOff.primaryLight.enabled).toBe(false);
    expect(firstOff.secondLight?.enabled).toBe(true);
    expect(withLightEnabled(both, 'primary', true)).toBe(both);
  });

  it('яркость каждой лампы независима, ограничена 10…200% и не ломается от мусора', () => {
    const both = withAddedSecondLight(validState());
    let state = withLightIntensity(both, 'primary', 135);
    expect(state.primaryLight.intensity).toBe(135);
    expect(state.secondLight?.intensity).toBe(SECOND_LIGHT_DEFAULTS.intensity);
    state = withLightIntensity(state, 'second', 30);
    expect(state.primaryLight.intensity).toBe(135);
    expect(state.secondLight?.intensity).toBe(30);
    expect(withLightIntensity(both, 'second', 0).secondLight?.intensity).toBe(LIGHT_LIMITS.intensityMin);
    expect(withLightIntensity(both, 'second', 999).secondLight?.intensity).toBe(LIGHT_LIMITS.intensityMax);
    expect(withLightIntensity(both, 'second', Number.NaN)).toBe(both);
    expect(withLightIntensity(both, 'primary', 100)).toBe(both);
  });

  it('цвет каждой лампы независим: белый, тёплый и холодный', () => {
    expect(LIGHT_COLORS.map((color) => color.id)).toEqual(['white', 'warm', 'cool']);
    expect(LIGHT_COLORS.map((color) => color.label)).toEqual(['Белый', 'Тёплый', 'Холодный']);
    for (const color of LIGHT_COLORS) {
      expect(isLightColorId(color.id)).toBe(true);
      expect(lightColorHex(color.id)).toBe(color.hex);
    }
    expect(isLightColorId('green')).toBe(false);
    expect(lightColorHex('green' as never)).toBe(0xffffff);
    const both = withAddedSecondLight(validState());
    const warm = withLightColor(both, 'primary', 'warm');
    expect(warm.primaryLight.color).toBe('warm');
    expect(warm.secondLight?.color).toBe('cool');
    const recolored = withLightColor(warm, 'second', 'white');
    expect(recolored.primaryLight.color).toBe('warm');
    expect(recolored.secondLight?.color).toBe('white');
    expect(withLightColor(both, 'primary', 'pink' as never)).toBe(both);
  });

  it('удаление второй лампы возвращает первую нетронутой', () => {
    let both = withAddedSecondLight(validState());
    both = withLightColor(both, 'primary', 'warm');
    both = withLightIntensity(both, 'primary', 125);
    both = withAzimuth(withElevation(both, 12, 'primary'), 12, 'primary');
    const removed = withRemovedSecondLight(both);
    expect(removed.secondLight).toBeNull();
    expect(removed.primaryLight).toEqual({
      enabled: true,
      intensity: 125,
      color: 'warm',
      type: 'sun',
      modifier: 'softbox',
    });
    expect(removed.azimuth).toBe(12);
    expect(removed.elevation).toBe(12);
    expect(withRemovedSecondLight(removed)).toBe(removed);
  });
});

describe('три независимые лампы: добавление, удаление и настройки по умолчанию', () => {
  it('все три лампы по умолчанию — солнце; у первой мягкий софтбокс, у второй и третьей насадки нет', () => {
    for (const defaults of [PRIMARY_LIGHT_DEFAULTS, SECOND_LIGHT_DEFAULTS, THIRD_LIGHT_DEFAULTS]) {
      expect(defaults.type).toBe('sun');
    }
    expect(PRIMARY_LIGHT_DEFAULTS.modifier).toBe('softbox');
    expect(SECOND_LIGHT_DEFAULTS.modifier).toBe('none');
    expect(THIRD_LIGHT_DEFAULTS.modifier).toBe('none');
    expect(PRIMARY_LIGHT_DEFAULTS).toEqual({
      enabled: true,
      intensity: 100,
      color: 'white',
      type: 'sun',
      modifier: 'softbox',
    });
    expect(SECOND_LIGHT_DEFAULTS).toMatchObject({
      enabled: true,
      intensity: 65,
      color: 'cool',
      azimuth: 120,
      elevation: 24,
    });
    expect(THIRD_LIGHT_DEFAULTS).toEqual({
      enabled: true,
      intensity: 40,
      color: 'warm',
      azimuth: 240,
      elevation: 8,
      type: 'sun',
      modifier: 'none',
    });
  });

  it('withAddedThirdLight создаёт третью лампу с исходными настройками и не трогает первую, вторую и позу', () => {
    const before = withAddedSecondLight(
      validState({ yaw: 80, pitch: 12, zoom: 1.4, panX: 0.2, panY: -0.1, azimuth: 44, elevation: -12 }),
    );
    const after = withAddedThirdLight(before);
    expect(after).not.toBe(before);
    expect(after.thirdLight).toEqual(THIRD_LIGHT_DEFAULTS);
    expect(after.thirdLight).not.toBe(THIRD_LIGHT_DEFAULTS);
    expect(after.primaryLight).toEqual(before.primaryLight);
    expect(after.secondLight).toEqual(before.secondLight);
    expect(after.thirdLight).not.toBe(before.secondLight);
    expect(after.azimuth).toBe(44);
    expect(after.elevation).toBe(-12);
    expect(after.yaw).toBe(80);
    expect(after.panX).toBe(0.2);
    // Третья уже есть — повторное добавление ничего не меняет.
    expect(withAddedThirdLight(after)).toBe(after);
    expect(withAddedSecondLight(after)).toBe(after);
    expect(getLamp(after, 'third')).toEqual(THIRD_LIGHT_DEFAULTS);
  });

  it('третью лампу можно добавить и без второй; вторая при этом не появляется', () => {
    const after = withAddedThirdLight(createDefaultState());
    expect(after.secondLight).toBeNull();
    expect(after.thirdLight).toEqual(THIRD_LIGHT_DEFAULTS);
    expect(getLamp(after, 'second')).toBeNull();
    expect(getLamp(after, 'third')).not.toBeNull();
  });

  it('настройки третьей лампы задаются при добавлении, включая hex, тип и насадку, и проверяются', () => {
    const custom = withAddedThirdLight(createDefaultState(), {
      enabled: false,
      intensity: 120,
      color: '#A1B2C3',
      azimuth: -20,
      elevation: 40,
      type: 'sun',
      modifier: 'softbox',
    });
    expect(custom.thirdLight).toEqual({
      enabled: false,
      intensity: 120,
      color: '#a1b2c3',
      azimuth: 340,
      elevation: 40,
      type: 'sun',
      modifier: 'softbox',
    });
    for (const bad of [
      { color: 'pink' },
      { color: '#fff' },
      { elevation: 999 },
      { intensity: 0 },
      { type: 'laser' },
      { modifier: 'umbrella' },
      { azimuth: Number.NaN },
    ]) {
      expect(withAddedThirdLight(createDefaultState(), bad as never)).toEqual(createDefaultState());
    }
    expect(withAddedSecondLight(createDefaultState(), { type: 'spot', modifier: 'beauty' }).secondLight).toMatchObject({
      type: 'spot',
      modifier: 'beauty',
    });
    expect(withAddedSecondLight(createDefaultState(), { color: '#ABCDEF' }).secondLight?.color).toBe('#abcdef');
  });

  it('удаление третьей и второй взаимно независимо и не меняет оставшиеся лампы', () => {
    let state = withAddedThirdLight(withAddedSecondLight(validState({ yaw: 71, zoom: 1.3 })));
    state = withLightType(state, 'third', 'bulb');
    state = withLightColor(state, 'third', '#112233');
    state = withLightIntensity(state, 'second', 95);
    const snapshotSecond = { ...state.secondLight };
    const snapshotPrimary = { ...state.primaryLight };
    const withoutSecond = withRemovedSecondLight(state);
    expect(withoutSecond.secondLight).toBeNull();
    expect(withoutSecond.thirdLight).toEqual(state.thirdLight);
    expect(withoutSecond.primaryLight).toEqual(snapshotPrimary);
    expect(withoutSecond.yaw).toBe(71);
    const withoutThird = withRemovedThirdLight(state);
    expect(withoutThird.thirdLight).toBeNull();
    expect(withoutThird.secondLight).toEqual(snapshotSecond);
    expect(withoutThird.primaryLight).toEqual(snapshotPrimary);
    expect(withoutThird.zoom).toBe(1.3);
    expect(withRemovedThirdLight(withoutThird)).toBe(withoutThird);
    const single = createDefaultState();
    expect(withRemovedThirdLight(single)).toBe(single);
    expect(withRemovedSecondLight(single)).toBe(single);
  });
});

describe('три независимые лампы: положение, включение, яркость, цвет, тип и насадка', () => {
  function three(): SceneState {
    return withAddedThirdLight(withAddedSecondLight(validState()));
  }

  it('getLamp возвращает полные настройки каждого слота; отсутствующие — null', () => {
    const state = validState();
    expect(getLamp(state, 'primary')).toEqual({
      ...PRIMARY_LIGHT_DEFAULTS,
      azimuth: 322,
      elevation: 36,
    });
    expect(getLamp(state, 'second')).toBeNull();
    expect(getLamp(state, 'third')).toBeNull();
    const all = three();
    expect(getLamp(all, 'second')).toEqual(SECOND_LIGHT_DEFAULTS);
    expect(getLamp(all, 'third')).toEqual(THIRD_LIGHT_DEFAULTS);
    // getLamp отдаёт копию: её изменение не мутирует состояние.
    const copy = getLamp(all, 'third');
    if (copy) copy.azimuth = 1;
    expect(all.thirdLight?.azimuth).toBe(240);
  });

  it('положение каждой из трёх ламп меняется независимо, азимут нормализуется, высота ограничивается', () => {
    let state = three();
    state = withAzimuth(state, 125, 'second');
    state = withElevation(state, 29.5, 'second');
    state = withAzimuth(state, -30, 'third');
    state = withElevation(state, 999, 'third');
    state = withAzimuth(state, 15, 'primary');
    state = withElevation(state, -999, 'primary');
    expect(state.azimuth).toBe(15);
    expect(state.elevation).toBe(LIMITS.elevationMin);
    expect(state.secondLight).toMatchObject({ azimuth: 125, elevation: 29.5 });
    expect(state.thirdLight).toMatchObject({ azimuth: 330, elevation: LIMITS.elevationMax });
    expect(withAzimuth(state, 360.5, 'third').thirdLight?.azimuth).toBe(0.5);
    expect(withAzimuth(state, Number.NaN, 'third')).toBe(state);
    expect(withElevation(state, Number.POSITIVE_INFINITY, 'third')).toBe(state);
    const single = validState();
    expect(withAzimuth(single, 100, 'third')).toBe(single);
    expect(withElevation(single, 10, 'third')).toBe(single);
  });

  it('включение и яркость каждой лампы независимы и не меняют остальные', () => {
    const base = three();
    const secondOff = withLightEnabled(base, 'second', false);
    expect(secondOff.primaryLight.enabled).toBe(true);
    expect(secondOff.thirdLight?.enabled).toBe(true);
    expect(secondOff.secondLight?.enabled).toBe(false);
    const thirdOff = withLightEnabled(base, 'third', false);
    expect(thirdOff.primaryLight.enabled).toBe(true);
    expect(thirdOff.secondLight?.enabled).toBe(true);
    expect(thirdOff.thirdLight?.enabled).toBe(false);
    expect(withLightEnabled(thirdOff, 'third', true)).toEqual(base);
    expect(withLightEnabled(base, 'third', true)).toBe(base);
    expect(withLightEnabled(base, 'primary', 'да' as never)).toBe(base);

    let state = withLightIntensity(base, 'primary', 135);
    state = withLightIntensity(state, 'second', 30);
    state = withLightIntensity(state, 'third', 999);
    expect(state.primaryLight.intensity).toBe(135);
    expect(state.secondLight?.intensity).toBe(30);
    expect(state.thirdLight?.intensity).toBe(LIGHT_LIMITS.intensityMax);
    expect(withLightIntensity(base, 'third', 0).thirdLight?.intensity).toBe(LIGHT_LIMITS.intensityMin);
    expect(withLightIntensity(base, 'third', Number.NaN)).toBe(base);
    expect(withLightIntensity(base, 'third', 40)).toBe(base);
  });

  it('пресеты и произвольный RGB-цвет доступны каждой лампе; hex нормализуется в нижний регистр', () => {
    const base = three();
    const warm = withLightColor(base, 'primary', 'warm');
    expect(warm.primaryLight.color).toBe('warm');
    expect(warm.secondLight?.color).toBe('cool');
    expect(warm.thirdLight?.color).toBe('warm');
    const custom = withLightColor(warm, 'second', '#AbCdEf');
    expect(custom.secondLight?.color).toBe('#abcdef');
    expect(custom.primaryLight.color).toBe('warm');
    expect(custom.thirdLight?.color).toBe('warm');
    const thirdCustom = withLightColor(custom, 'third', '#FF0000');
    expect(thirdCustom.thirdLight?.color).toBe('#ff0000');
    expect(thirdCustom.secondLight?.color).toBe('#abcdef');
    // '#FF0000' и '#ff0000' — один и тот же цвет: второй вызов ничего не меняет.
    expect(withLightColor(thirdCustom, 'third', '#FF0000')).toBe(thirdCustom);
    expect(withLightColor(thirdCustom, 'third', '#ff0000')).toBe(thirdCustom);
    // Пресет и эквивалентный ему hex дают один и тот же итоговый цвет света и CSS,
    // хотя в состоянии хранятся по-разному (пресет остаётся пресетом).
    const presetWarm = withLightColor(three(), 'third', 'warm').thirdLight!;
    const hexWarm = withLightColor(three(), 'third', '#FFC78A').thirdLight!;
    expect(resolveLightColorHex(hexWarm.color)).toBe(resolveLightColorHex(presetWarm.color));
    expect(lightColorCss(hexWarm.color)).toBe(lightColorCss(presetWarm.color));
    expect(hexWarm.color).toBe('#ffc78a');
    expect(presetWarm.color).toBe('warm');
    const stable = three();
    for (const bad of ['green', '#fff', '#gggggg', 'abcdef', '#abcdef0', '', ' #abcdef', '#abcdef ', 123, null, undefined, {}]) {
      expect(withLightColor(stable, 'third', bad as never)).toBe(stable);
    }
  });

  it('isLightColorValue / normalizeLightColorValue / resolveLightColorHex / lightColorCss согласованы', () => {
    expect(isLightColorValue('white')).toBe(true);
    expect(isLightColorValue('warm')).toBe(true);
    expect(isLightColorValue('cool')).toBe(true);
    expect(isLightColorValue('#000000')).toBe(true);
    expect(isLightColorValue('#FFFFFF')).toBe(true);
    expect(isLightColorValue('#a1B2c3')).toBe(true);
    expect(normalizeLightColorValue('#A1B2C3')).toBe('#a1b2c3');
    expect(normalizeLightColorValue('WARM')).toBeNull();
    for (const bad of ['#FFF', '#fff', 'fff', '#ffff', '#fffffff', '#gggggg', '#12345z', '', 'white ', ' white', 0, 255, null, undefined, {}, [], true]) {
      expect(isLightColorValue(bad)).toBe(false);
      expect(normalizeLightColorValue(bad)).toBeNull();
      expect(resolveLightColorHex(bad as never)).toBe(0xffffff);
      expect(lightColorCss(bad as never)).toBe('#ffffff');
    }
    expect(resolveLightColorHex('white')).toBe(0xffffff);
    expect(resolveLightColorHex('warm')).toBe(0xffc78a);
    expect(resolveLightColorHex('cool')).toBe(0x9fc8ff);
    expect(resolveLightColorHex('#FFC78A')).toBe(0xffc78a);
    expect(resolveLightColorHex('#000000')).toBe(0);
    expect(resolveLightColorHex('#a1b2c3')).toBe(0xa1b2c3);
    expect(lightColorHex('warm')).toBe(0xffc78a);
    expect(lightColorHex('#A1B2C3')).toBe(0xa1b2c3);
    expect(lightColorCss('white')).toBe('#ffffff');
    expect(lightColorCss('warm')).toBe('#ffc78a');
    expect(lightColorCss('cool')).toBe('#9fc8ff');
    expect(lightColorCss('#A1B2C3')).toBe('#a1b2c3');
  });

  it('тип света и насадка принимают все допустимые идентификаторы и независимы у каждой лампы', () => {
    expect(LIGHT_TYPE_IDS).toEqual(['sun', 'bulb', 'spot']);
    expect(MODIFIER_IDS).toEqual(['none', 'octabox', 'softbox', 'beauty']);
    expect(LIGHT_TYPE_IDS.map((id) => LIGHT_TYPE_LABELS[id])).toEqual([
      'Солнце',
      'Лампочка',
      'Прожектор',
    ]);
    expect(MODIFIER_IDS.map((id) => MODIFIER_LABELS[id])).toEqual([
      'Без насадки',
      'Октобокс',
      'Софтбокс',
      'Портретная тарелка',
    ]);
    for (const id of LIGHT_TYPE_IDS) expect(isLightTypeId(id)).toBe(true);
    for (const id of MODIFIER_IDS) expect(isModifierId(id)).toBe(true);
    for (const bad of ['', 'laser', 'Window', null, undefined, 0, {}, []]) {
      expect(isLightTypeId(bad)).toBe(false);
      expect(isModifierId(bad)).toBe(false);
    }
    let state = three();
    state = withLightType(state, 'primary', 'sun');
    state = withLightType(state, 'second', 'bulb');
    state = withLightType(state, 'third', 'spot');
    state = withLightModifier(state, 'primary', 'octabox');
    state = withLightModifier(state, 'second', 'softbox');
    state = withLightModifier(state, 'third', 'beauty');
    expect(state.primaryLight).toMatchObject({ type: 'sun', modifier: 'octabox' });
    expect(state.secondLight).toMatchObject({ type: 'bulb', modifier: 'softbox' });
    expect(state.thirdLight).toMatchObject({ type: 'spot', modifier: 'beauty' });
    // Повтор и недопустимые значения не создают новый объект.
    expect(withLightType(state, 'primary', 'sun')).toBe(state);
    expect(withLightType(state, 'primary', 'laser' as never)).toBe(state);
    expect(withLightType(state, 'third', null as never)).toBe(state);
    expect(withLightModifier(state, 'second', 'softbox')).toBe(state);
    expect(withLightModifier(state, 'second', 'umbrella' as never)).toBe(state);
    expect(withLightModifier(state, 'third', 5 as never)).toBe(state);
    // Без второй/третьей лампы операции с ними ничего не добавляют.
    const single = validState();
    expect(withLightType(single, 'second', 'sun')).toBe(single);
    expect(withLightModifier(single, 'third', 'softbox')).toBe(single);
    // Все 16 комбинаций типа и насадки проходят строгую проверку состояния.
    for (const type of LIGHT_TYPE_IDS) {
      for (const modifier of MODIFIER_IDS) {
        const candidate = withLightModifier(
          withLightType(withAddedThirdLight(createDefaultState()), 'third', type),
          'third',
          modifier,
        );
        expect(validateState(candidate)?.thirdLight).toMatchObject({ type, modifier });
      }
    }
  });

  it('resolveLampOptics: солнце/без насадки — жёсткий прямой свет, насадки меняют оптику в нужную сторону', () => {
    expect(resolveLampOptics('sun', 'none')).toEqual({
      angleRad: 0.6,
      penumbra: 0.08,
      shadowRadius: 0.7,
      intensityFactor: 1.3,
      diffusionFactor: 0,
      diffusionSize: 0,
    });
    for (const type of LIGHT_TYPE_IDS) {
      const base = resolveLampOptics(type, 'none');
      for (const modifier of MODIFIER_IDS) {
        const optics = resolveLampOptics(type, modifier);
        for (const value of Object.values(optics)) expect(Number.isFinite(value)).toBe(true);
        expect(optics.angleRad).toBeGreaterThan(0);
        expect(optics.angleRad).toBeLessThan(Math.PI / 2);
        expect(optics.penumbra).toBeGreaterThanOrEqual(0);
        expect(optics.penumbra).toBeLessThanOrEqual(1);
        expect(optics.shadowRadius).toBeGreaterThan(0);
        expect(optics.intensityFactor).toBeGreaterThan(0);
        if (modifier === 'none') continue;
        if (modifier === 'octabox' || modifier === 'softbox') {
          expect(optics.angleRad).toBeGreaterThan(base.angleRad);
          expect(optics.penumbra).toBeGreaterThan(base.penumbra);
          expect(optics.shadowRadius).toBeGreaterThan(base.shadowRadius);
          expect(optics.intensityFactor).toBeLessThan(base.intensityFactor);
          expect(optics.diffusionFactor).toBeGreaterThan(base.diffusionFactor);
          expect(optics.diffusionSize).toBeGreaterThan(0);
        } else {
          expect(optics.angleRad).toBeLessThan(base.angleRad);
          expect(optics.penumbra).toBeLessThan(base.penumbra);
          expect(optics.shadowRadius).toBeLessThan(base.shadowRadius);
          expect(optics.intensityFactor).toBeGreaterThan(base.intensityFactor);
          expect(optics.diffusionFactor).toBe(0);
          expect(optics.diffusionSize).toBe(0);
        }
      }
      if (type === 'sun') continue;
      expect(base).not.toEqual(resolveLampOptics('sun', 'none'));
    }
    // Неизвестные id безопасно трактуются как sun/none.
    expect(resolveLampOptics('laser' as never, 'umbrella' as never)).toEqual(resolveLampOptics('sun', 'none'));
  });
});

describe('версия формата сохранения', () => {
  it('текущая версия — восьмая (лампы, RGB, типы и насадки, фон, поверхность, анализ и композиция), прежние снимки переводятся при чтении', () => {
    expect(STATE_VERSION).toBe(8);
    expect(createDefaultState().version).toBe(8);
  });
});

describe('выбор учебной модели (этап 6)', () => {
  it('по умолчанию показана плоскостная обрубовка; все тринадцать моделей допустимы в порядке панели', () => {
    expect(createDefaultState().subject).toBe('head_structure');
    expect(DEFAULT_SUBJECT).toBe('head_structure');
    expect(SUBJECT_IDS).toEqual([
      'head_structure',
      'david',
      'female_anatomy',
      'male_anatomy',
      'skull',
      'lips',
      'eye',
      'nose',
      'ear',
      'apple',
      'lemon',
      'cube',
      'sphere',
    ]);
    for (const subject of SUBJECT_IDS) {
      const state = validState({ subject });
      expect(validateState(state)?.subject).toBe(subject);
      expect(parseSceneState(JSON.stringify(state))?.subject).toBe(subject);
    }
  });

  it('withSubject меняет только модель и не трогает свет, ракурс и кадр', () => {
    const before = withAddedSecondLight(
      validState({ yaw: 71, pitch: 8, zoom: 1.4, panX: 0.2, panY: -0.1, azimuth: 15, elevation: -20 }),
    );
    const next = withSubject(before, 'female_anatomy');
    expect(next).not.toBe(before);
    expect(next.subject).toBe('female_anatomy');
    expect(next.yaw).toBe(71);
    expect(next.pitch).toBe(8);
    expect(next.zoom).toBe(1.4);
    expect(next.panX).toBe(0.2);
    expect(next.panY).toBe(-0.1);
    expect(next.primaryLight).toEqual(before.primaryLight);
    expect(next.secondLight).toEqual(before.secondLight);
    expect(before.subject).toBe('head_structure');
    const back = withSubject(next, 'head_structure');
    expect(back).not.toBe(next);
    expect(back).toEqual(before);
    for (const subject of SUBJECT_IDS) {
      const changed = withSubject(before, subject);
      expect(changed.subject).toBe(subject);
    }
  });

  it('повторное состояние и неверные значения не создают новый объект', () => {
    const state = createDefaultState();
    expect(withSubject(state, 'head_structure')).toBe(state);
    expect(withSubject(state, 'washington' as never)).toBe(state);
    expect(withSubject(state, '' as never)).toBe(state);
    expect(withSubject(state, 0 as never)).toBe(state);
    const changed = withSubject(state, 'cube');
    expect(withSubject(changed, 'cube')).toBe(changed);
  });

  it('выбранная модель сохраняется и восстанавливается из localStorage', () => {
    const storage = new MemoryStorage();
    const chosen = withSubject(createDefaultState(), 'sphere');
    expect(saveSceneState(storage, chosen)).toBe(true);
    expect(loadSceneState(storage)).toEqual(chosen);
    expect(loadSceneState(storage).subject).toBe('sphere');
    expect(validateState(JSON.parse(JSON.stringify(chosen)))).toEqual(chosen);
    expect(JSON.parse(storage.data.get(STORAGE_KEY) as string).subject).toBe('sphere');
  });

  it('удалённые aphrodite, faustina, model_woman, female_plaster и ilya не актуальны, но нормализуются в оставшиеся головы', () => {
    for (const legacy of ['aphrodite', 'faustina', 'model_woman', 'female_plaster']) {
      expect(isSubjectId(legacy)).toBe(false);
      expect(normalizeSubject(legacy)).toBe('female_anatomy');
    }
    expect(isSubjectId('ilya')).toBe(false);
    expect(normalizeSubject('ilya')).toBe('male_anatomy');
    expect(isSubjectId('female_anatomy')).toBe(true);
    expect(isSubjectId('male_anatomy')).toBe(true);
    expect(isSubjectId('faustina')).toBe(false);
    expect(LEGACY_SUBJECT_ALIASES).toEqual({
      houdon: 'head_structure',
      aphrodite: 'female_anatomy',
      faustina: 'female_anatomy',
      model_woman: 'female_anatomy',
      female_plaster: 'female_anatomy',
      ilya: 'male_anatomy',
    });
    for (const subject of SUBJECT_IDS) expect(normalizeSubject(subject)).toBe(subject);
    for (const bad of ['faustina2', 'APHRODITE', 'Афродита', 'Фаустина', 'washington', '', ' aphrodite', 'faustina ', null, undefined, 0, {}, ['faustina'], 'Model_Woman', 'female-anatomy', 'Ilya', 'ILYA', ' ilya', 'ilya ', 'ilya2', 'model_woman ', 'modelwoman', 'Портрет модели', 'Илья']) {
      expect(normalizeSubject(bad)).toBeNull();
    }
    const state = createDefaultState();
    // Новые действия с прежними идентификаторами невозможны: withSubject их игнорирует.
    expect(withSubject(state, 'aphrodite' as never)).toBe(state);
    expect(withSubject(state, 'faustina' as never)).toBe(state);
    expect(withSubject(state, 'model_woman' as never)).toBe(state);
    expect(withSubject(state, 'ilya' as never)).toBe(state);
    // Обрубовка по Гудону заменена 22.12.2026: houdon — не актуальный id, а алиас новой обрубовки.
    expect(isSubjectId('houdon')).toBe(false);
    expect(normalizeSubject('houdon')).toBe('head_structure');
    expect(normalizeSubject('HOUDON')).toBeNull();
    expect(withSubject(state, 'houdon' as never)).toBe(state);
    expect(withSubject(state, 'head_structure')).toBe(state);
  });

﻿  it('снимок v4 с legacy subject читается как ближайшая анатомическая голова, сохраняет свет, позу, кадр и обе лампы; лампам добавлены type/modifier', () => {
    const saved = {
      version: 4,
      yaw: 48,
      pitch: 5,
      zoom: 1.37,
      panX: 0.2,
      panY: -0.1,
      azimuth: 100,
      elevation: 20,
      primaryLight: { enabled: true, intensity: 85, color: 'warm' },
      secondLight: { enabled: true, intensity: 70, color: 'cool', azimuth: 210, elevation: -15 },
      subject: 'aphrodite',
      hasRotated: true,
    };
    const expected = {
      ...saved,
      version: 8,
      analysis: DEFAULT_ANALYSIS,
      composition: DEFAULT_COMPOSITION,
      primaryLight: { ...saved.primaryLight, type: 'sun', modifier: 'none' },
      secondLight: { ...saved.secondLight, type: 'sun', modifier: 'none' },
      thirdLight: null,
      subject: 'female_anatomy',
      backdrop: null,
      surface: null,
    };
    const expectedMale = { ...expected, subject: 'male_anatomy' };
    // validateState проверяет только актуальную версию; v4 читает parseSceneState/loadSceneState.
    expect(validateState(saved)).toBeNull();
    expect(parseSceneState(JSON.stringify(saved))).toEqual(expected);
    expect(parseSceneState(JSON.stringify({ ...saved, subject: 'faustina' }))).toEqual(expected);
    expect(parseSceneState(JSON.stringify({ ...saved, subject: 'model_woman' }))).toEqual(expected);
    expect(parseSceneState(JSON.stringify({ ...saved, subject: 'ilya' }))).toEqual(expectedMale);
    // В актуальном формате алиасы subject нормализуются и при прямой проверке.
    expect(validateState({ ...expected, subject: 'aphrodite' })).toEqual(expected);
    expect(validateState({ ...expected, subject: 'model_woman' })).toEqual(expected);
    expect(validateState({ ...expectedMale, subject: 'ilya' })).toEqual(expectedMale);
    // loadSceneState из localStorage: прежние снимки открываются как оставшиеся анатомические головы,
    // свет, поза, кадр и обе лампы сохраняются.
    const seeds: Array<{ legacy: string; canonical: 'female_anatomy' | 'male_anatomy' }> = [
      { legacy: 'aphrodite', canonical: 'female_anatomy' },
      { legacy: 'faustina', canonical: 'female_anatomy' },
      { legacy: 'model_woman', canonical: 'female_anatomy' },
      { legacy: 'ilya', canonical: 'male_anatomy' },
    ];
    for (const { legacy, canonical } of seeds) {
      const seed = { ...saved, subject: legacy };
      const storage = new MemoryStorage();
      storage.data.set(STORAGE_KEY, JSON.stringify(seed));
      const loaded = loadSceneState(storage);
      expect(loaded).toEqual({ ...expected, subject: canonical });
      expect(loaded.subject).toBe(canonical);
      expect(loaded.yaw).toBe(48);
      expect(loaded.pitch).toBe(5);
      expect(loaded.zoom).toBe(1.37);
      expect(loaded.panX).toBe(0.2);
      expect(loaded.panY).toBe(-0.1);
      expect(loaded.azimuth).toBe(100);
      expect(loaded.elevation).toBe(20);
      expect(loaded.primaryLight).toEqual({ enabled: true, intensity: 85, color: 'warm', type: 'sun', modifier: 'none' });
      expect(loaded.secondLight).toEqual({ enabled: true, intensity: 70, color: 'cool', azimuth: 210, elevation: -15, type: 'sun', modifier: 'none' });
      expect(loaded.thirdLight).toBeNull();
      expect(loaded.backdrop).toBeNull();
      expect(loaded.surface).toBeNull();
      expect(loaded.hasRotated).toBe(true);
      // Первое сохранение пишет уже актуальный идентификатор и версию 6, а не прежние.
      expect(saveSceneState(storage, loaded)).toBe(true);
      const rewritten = JSON.parse(storage.data.get(STORAGE_KEY) as string);
      expect(rewritten.subject).toBe(canonical);
      expect(rewritten.version).toBe(8);
      expect(loadSceneState(storage)).toEqual(loaded);
    }
    // До первого действия сырые байты старого снимка в localStorage не переписываются.
    const untouched = new MemoryStorage();
    untouched.data.set(STORAGE_KEY, JSON.stringify(saved));
    expect(loadSceneState(untouched)).toEqual(expected);
    expect(JSON.parse(untouched.data.get(STORAGE_KEY) as string).subject).toBe('aphrodite');
    expect(untouched.writes).toBe(0);
    const loaded = loadSceneState(untouched);
    // Последующие действия работают с актуальными id.
    expect(withSubject(loaded, 'david').subject).toBe('david');
    expect(JSON.parse(JSON.stringify(withSubject(loaded, 'cube'))).subject).toBe('cube');
  });

  it('снимок v4 с subject: model_woman открывается как female_anatomy, сохраняет свет, позу, камеру и обе лампы, а первое сохранение пишет female_anatomy', () => {
    const snapshot = {
      version: 4,
      yaw: 63,
      pitch: -9,
      zoom: 1.25,
      panX: -0.15,
      panY: 0.3,
      azimuth: 132,
      elevation: 34,
      primaryLight: { enabled: true, intensity: 110, color: 'cool' },
      secondLight: { enabled: true, intensity: 65, color: 'warm', azimuth: 240, elevation: -28 },
      subject: 'model_woman',
      hasRotated: true,
    };
    const expected = {
      ...snapshot,
      version: 8,
      analysis: DEFAULT_ANALYSIS,
      composition: DEFAULT_COMPOSITION,
      primaryLight: { ...snapshot.primaryLight, type: 'sun', modifier: 'none' },
      secondLight: { ...snapshot.secondLight, type: 'sun', modifier: 'none' },
      thirdLight: null,
      subject: 'female_anatomy',
      backdrop: null,
      surface: null,
    };
    expect(validateState(snapshot)).toBeNull();
    expect(validateState(expected)).toEqual(expected);
    expect(parseSceneState(JSON.stringify(snapshot))).toEqual(expected);
    const storage = new MemoryStorage();
    storage.data.set(STORAGE_KEY, JSON.stringify(snapshot));
    const loaded = loadSceneState(storage);
    expect(loaded).toEqual(expected);
    expect(loaded.yaw).toBe(63);
    expect(loaded.pitch).toBe(-9);
    expect(loaded.zoom).toBe(1.25);
    expect(loaded.panX).toBe(-0.15);
    expect(loaded.panY).toBe(0.3);
    expect(loaded.azimuth).toBe(132);
    expect(loaded.elevation).toBe(34);
    expect(loaded.primaryLight).toEqual({ enabled: true, intensity: 110, color: 'cool', type: 'sun', modifier: 'none' });
    expect(loaded.secondLight).toEqual({ enabled: true, intensity: 65, color: 'warm', azimuth: 240, elevation: -28, type: 'sun', modifier: 'none' });
    expect(saveSceneState(storage, loaded)).toBe(true);
    const rewritten = JSON.parse(storage.data.get(STORAGE_KEY) as string);
    expect(rewritten.subject).toBe('female_anatomy');
    expect(rewritten.version).toBe(8);
    expect(loadSceneState(storage)).toEqual(expected);
  });

  it('снимок v4 с subject: ilya открывается как male_anatomy, сохраняет свет, позу, камеру и обе лампы, а первое сохранение пишет male_anatomy', () => {
    const snapshot = {
      version: 4,
      yaw: 323,
      pitch: 14,
      zoom: 1.52,
      panX: 0.4,
      panY: -0.25,
      azimuth: 58,
      elevation: -41,
      primaryLight: { enabled: false, intensity: 90, color: 'warm' },
      secondLight: { enabled: true, intensity: 75, color: 'cool', azimuth: 199, elevation: 12 },
      subject: 'ilya',
      hasRotated: true,
    };
    const expected = {
      ...snapshot,
      version: 8,
      analysis: DEFAULT_ANALYSIS,
      composition: DEFAULT_COMPOSITION,
      primaryLight: { ...snapshot.primaryLight, type: 'sun', modifier: 'none' },
      secondLight: { ...snapshot.secondLight, type: 'sun', modifier: 'none' },
      thirdLight: null,
      subject: 'male_anatomy',
      backdrop: null,
      surface: null,
    };
    expect(validateState(snapshot)).toBeNull();
    expect(validateState(expected)).toEqual(expected);
    expect(parseSceneState(JSON.stringify(snapshot))).toEqual(expected);
    const storage = new MemoryStorage();
    storage.data.set(STORAGE_KEY, JSON.stringify(snapshot));
    const loaded = loadSceneState(storage);
    expect(loaded).toEqual(expected);
    expect(loaded.yaw).toBe(323);
    expect(loaded.pitch).toBe(14);
    expect(loaded.zoom).toBe(1.52);
    expect(loaded.panX).toBe(0.4);
    expect(loaded.panY).toBe(-0.25);
    expect(loaded.azimuth).toBe(58);
    expect(loaded.elevation).toBe(-41);
    expect(loaded.primaryLight).toEqual({ enabled: false, intensity: 90, color: 'warm', type: 'sun', modifier: 'none' });
    expect(loaded.secondLight).toEqual({ enabled: true, intensity: 75, color: 'cool', azimuth: 199, elevation: 12, type: 'sun', modifier: 'none' });
    expect(saveSceneState(storage, loaded)).toBe(true);
    const rewritten = JSON.parse(storage.data.get(STORAGE_KEY) as string);
    expect(rewritten.subject).toBe('male_anatomy');
    expect(rewritten.version).toBe(8);
    expect(loadSceneState(storage)).toEqual(expected);
  });
  it('битые и неизвестные subject по-прежнему отклоняются целиком, даже если остальные поля валидны', () => {
    const base = validState({ subject: 'female_anatomy' });
    for (const bad of ['faustina2', 'APHRODITE', 'Афродита', 'Фаустина', 'washington', '', 7, null, {}, ['aphrodite'], ' aphrodite', 'Model_Woman', 'ilya ', 'Ilya', 'ILYA', ' ilya', 'ilya2', 'model_woman ', 'modelwoman', 'Портрет модели', 'Илья']) {
      expect(validateState({ ...base, subject: bad })).toBeNull();
      expect(parseSceneState(JSON.stringify({ ...base, subject: bad }))).toBeNull();
    }
    // Прежние идентификаторы не «портят» снимок, но и не остаются в нём после чтения.
    expect(validateState({ ...base, subject: 'aphrodite' })?.subject).toBe('female_anatomy');
    expect(validateState({ ...base, subject: 'faustina' })?.subject).toBe('female_anatomy');
    expect(validateState({ ...base, subject: 'model_woman' })?.subject).toBe('female_anatomy');
    expect(validateState({ ...base, subject: 'ilya' })?.subject).toBe('male_anatomy');
  });
});

describe('миграция двух несовместимых снимков версии 5 в версию 6', () => {
  const lightsV5 = {
    version: 5,
    yaw: 48,
    pitch: 5,
    zoom: 1.37,
    panX: 0.2,
    panY: -0.1,
    azimuth: 100,
    elevation: 20,
    primaryLight: { enabled: true, intensity: 85, color: '#AA00FF', type: 'sun', modifier: 'octabox' },
    secondLight: {
      enabled: true,
      intensity: 70,
      color: 'warm',
      azimuth: 210,
      elevation: -15,
      type: 'bulb',
      modifier: 'softbox',
    },
    thirdLight: {
      enabled: true,
      intensity: 40,
      color: 'cool',
      azimuth: 240,
      elevation: 8,
      type: 'spot',
      modifier: 'beauty',
    },
    subject: 'model_woman',
    hasRotated: true,
  };
  const backdropV5 = {
    version: 5,
    yaw: 350,
    pitch: -8,
    zoom: 1.2,
    panX: -0.2,
    panY: 0.1,
    azimuth: 322,
    elevation: 36,
    primaryLight: { enabled: true, intensity: 100, color: 'warm' },
    secondLight: { enabled: true, intensity: 65, color: 'cool', azimuth: 120, elevation: 24 },
    subject: 'ilya',
    backdrop: { id: 'curtain', color: '#B77355' },
    surface: { id: 'pedestal_marble', color: '#5A5C60' },
    hasRotated: true,
  };

  it('снимок ветки света (есть thirdLight, нет фона/поверхности) получает пустые фон и поверхность, hex и тип/насадки сохраняются', () => {
    const expected = {
      ...lightsV5,
      version: 8,
      analysis: DEFAULT_ANALYSIS,
      composition: DEFAULT_COMPOSITION,
      primaryLight: { ...lightsV5.primaryLight, color: '#aa00ff' },
      subject: 'female_anatomy',
      backdrop: null,
      surface: null,
    };
    expect(validateState(lightsV5)).toBeNull();
    expect(parseSceneState(JSON.stringify(lightsV5))).toEqual(expected);
    const storage = new MemoryStorage();
    storage.data.set(STORAGE_KEY, JSON.stringify(lightsV5));
    const loaded = loadSceneState(storage);
    expect(loaded).toEqual(expected);
    expect(loaded.thirdLight).toEqual(lightsV5.thirdLight);
    expect(loaded.backdrop).toBeNull();
    expect(loaded.surface).toBeNull();
    expect(storage.writes).toBe(0);
    expect(saveSceneState(storage, loaded)).toBe(true);
    const rewritten = JSON.parse(storage.data.get(STORAGE_KEY) as string);
    expect(rewritten.version).toBe(8);
    expect(rewritten.subject).toBe('female_anatomy');
    expect(rewritten.backdrop).toBeNull();
    expect(rewritten.surface).toBeNull();
    expect(loadSceneState(storage)).toEqual(expected);
  });

  it('снимок ветки фона (есть backdrop и surface, нет thirdLight) получает type=window, modifier=none, thirdLight=null; фон, цвета и surface сохраняются', () => {
    const expected = {
      ...backdropV5,
      version: 8,
      analysis: DEFAULT_ANALYSIS,
      composition: DEFAULT_COMPOSITION,
      primaryLight: { ...backdropV5.primaryLight, type: 'sun', modifier: 'none' },
      secondLight: { ...backdropV5.secondLight, type: 'sun', modifier: 'none' },
      thirdLight: null,
      subject: 'male_anatomy',
      backdrop: { id: 'curtain', color: '#b77355' },
      surface: { id: 'pedestal_marble', color: '#5a5c60' },
    };
    expect(validateState(backdropV5)).toBeNull();
    expect(parseSceneState(JSON.stringify(backdropV5))).toEqual(expected);
    const storage = new MemoryStorage();
    storage.data.set(STORAGE_KEY, JSON.stringify(backdropV5));
    const loaded = loadSceneState(storage);
    expect(loaded).toEqual(expected);
    expect(loaded.primaryLight).toEqual({ enabled: true, intensity: 100, color: 'warm', type: 'sun', modifier: 'none' });
    expect(loaded.secondLight).toEqual({
      enabled: true,
      intensity: 65,
      color: 'cool',
      azimuth: 120,
      elevation: 24,
      type: 'sun',
      modifier: 'none',
    });
    expect(loaded.thirdLight).toBeNull();
    expect(loaded.backdrop).toEqual({ id: 'curtain', color: '#b77355' });
    expect(loaded.surface).toEqual({ id: 'pedestal_marble', color: '#5a5c60' });
    expect(storage.writes).toBe(0);
    expect(saveSceneState(storage, loaded)).toBe(true);
    const rewritten = JSON.parse(storage.data.get(STORAGE_KEY) as string);
    expect(rewritten.version).toBe(8);
    expect(rewritten.subject).toBe('male_anatomy');
    expect(rewritten.thirdLight).toBeNull();
    expect(rewritten.backdrop).toEqual({ id: 'curtain', color: '#b77355' });
    expect(loadSceneState(storage)).toEqual(expected);
  });

  it('смешанные, неполные и испорченные снимки версии 5 отклоняются целиком', () => {
    const { thirdLight: _third, ...lightsWithoutThird } = lightsV5;
    void _third;
    const { backdrop: _b, surface: _s, ...backdropWithoutEnv } = backdropV5;
    void _b;
    void _s;
    const bad = [
      { ...lightsV5, backdrop: null, surface: null },
      { ...lightsV5, backdrop: { id: 'curtain', color: '#b77355' }, surface: null },
      { ...lightsV5, backdrop: null },
      lightsWithoutThird,
      backdropWithoutEnv,
      { ...backdropV5, surface: undefined },
      { ...backdropV5, thirdLight: null },
      { ...backdropV5, primaryLight: { ...backdropV5.primaryLight, color: '#ff0000' } },
      { ...backdropV5, secondLight: { ...backdropV5.secondLight, color: '#00ff00' } },
      { ...lightsV5, primaryLight: { ...lightsV5.primaryLight, type: 'laser' } },
      { ...lightsV5, secondLight: { ...lightsV5.secondLight, modifier: 'umbrella' } },
      { ...lightsV5, thirdLight: { ...lightsV5.thirdLight, color: '#abc' } },
      { ...backdropV5, backdrop: { id: 'glass', color: '#ffffff' } },
      { ...lightsV5, zoom: 99 },
    ];
    for (const raw of bad) {
      expect(validateState(raw)).toBeNull();
      expect(parseSceneState(JSON.stringify(raw))).toBeNull();
    }
  });
});

describe('версия 7: режим «Анализ» в снимке сцены', () => {
  function version6Snapshot(): Record<string, unknown> {
    const current = createDefaultState();
    const { analysis: _analysis, ...withoutAnalysis } = current;
    void _analysis;
    return { ...withoutAnalysis, version: 6 };
  }

  it('снимок v6 без анализа мигрирует в v7 с исходными настройками анализа', () => {
    const raw = version6Snapshot();
    expect(validateState(raw)).toBeNull();
    const parsed = parseSceneState(JSON.stringify(raw));
    expect(parsed).toEqual(createDefaultState());
    expect(parsed?.version).toBe(8);
    expect(parsed?.analysis).toEqual(DEFAULT_ANALYSIS);
    expect(parsed?.analysis).not.toBe(DEFAULT_ANALYSIS);
    // Все прежние поля v6 сохраняются как были.
    expect(parsed?.primaryLight).toEqual(raw.primaryLight);
    expect(parsed?.yaw).toBe(raw.yaw);
  });

  it('мигрированные v1–v5 тоже получают исходный анализ', () => {
    const v4 = {
      version: 4,
      yaw: 48,
      pitch: 5,
      zoom: 1.37,
      panX: 0.2,
      panY: -0.1,
      azimuth: 100,
      elevation: 20,
      primaryLight: { enabled: false, intensity: 85, color: 'warm' },
      secondLight: { enabled: true, intensity: 80, color: 'cool', azimuth: 210, elevation: -15 },
      subject: 'david',
      hasRotated: true,
    };
    const v5 = {
      version: 5,
      yaw: 48,
      pitch: 5,
      zoom: 1.37,
      panX: 0.2,
      panY: -0.1,
      azimuth: 100,
      elevation: 20,
      primaryLight: { enabled: true, intensity: 85, color: '#AA00FF', type: 'sun', modifier: 'octabox' },
      secondLight: { enabled: true, intensity: 70, color: 'warm', azimuth: 210, elevation: -15, type: 'bulb', modifier: 'softbox' },
      thirdLight: null,
      subject: 'apple',
      hasRotated: true,
    };
    for (const raw of [v4, v5]) {
      const migrated = parseSceneState(JSON.stringify(raw));
      expect(migrated?.version).toBe(8);
      expect(migrated?.analysis).toEqual(DEFAULT_ANALYSIS);
    }
  });

  it('снимок v7 с корректным анализом читается и сохраняет все четыре поля', () => {
    const analysis = { mode: 'tones5' as const, threshold: 73, squint: 42, mirrored: true };
    const saved = validState({ analysis });
    expect(validateState(saved)?.analysis).toEqual(analysis);
    expect(parseSceneState(JSON.stringify(saved))).toEqual(saved);
    expect(validateState(saved)?.analysis).not.toBe(analysis);
    for (const mode of ['original', 'bw', 'tones2', 'tones3', 'tones5', 'tones7', 'tones9'] as const) {
      expect(validateState(validState({ analysis: { ...analysis, mode } }))?.analysis.mode).toBe(mode);
    }
    for (const edge of [0, 100]) {
      expect(
        validateState(validState({ analysis: { ...analysis, threshold: edge, squint: edge } }))?.analysis,
      ).toMatchObject({ threshold: edge, squint: edge });
    }
  });

  it.each([
    ['analysis отсутствует', { analysis: undefined }],
    ['analysis null', { analysis: null }],
    ['analysis массивом', { analysis: [] }],
    ['analysis строкой', { analysis: 'original' }],
    ['неизвестный mode', { analysis: { ...DEFAULT_ANALYSIS, mode: 'tones4' } }],
    ['mode не строка', { analysis: { ...DEFAULT_ANALYSIS, mode: 2 } }],
    ['threshold 101', { analysis: { ...DEFAULT_ANALYSIS, threshold: 101 } }],
    ['threshold −0.1', { analysis: { ...DEFAULT_ANALYSIS, threshold: -0.1 } }],
    ['threshold NaN', { analysis: { ...DEFAULT_ANALYSIS, threshold: Number.NaN } }],
    ['threshold Infinity', { analysis: { ...DEFAULT_ANALYSIS, threshold: Number.POSITIVE_INFINITY } }],
    ['threshold строкой', { analysis: { ...DEFAULT_ANALYSIS, threshold: '50' } }],
    ['squint 100.1', { analysis: { ...DEFAULT_ANALYSIS, squint: 100.1 } }],
    ['squint −1', { analysis: { ...DEFAULT_ANALYSIS, squint: -1 } }],
    ['squint NaN', { analysis: { ...DEFAULT_ANALYSIS, squint: Number.NaN } }],
    ['mirrored «yes»', { analysis: { ...DEFAULT_ANALYSIS, mirrored: 'yes' } }],
    ['mirrored 1', { analysis: { ...DEFAULT_ANALYSIS, mirrored: 1 } }],
  ])('validateState и parseSceneState отклоняют снимок целиком: %s', (_name, patch) => {
    const raw = { ...createDefaultState(), ...patch };
    if ('analysis' in patch && patch.analysis === undefined) delete (raw as Record<string, unknown>).analysis;
    expect(validateState(raw)).toBeNull();
    expect(parseSceneState(JSON.stringify(raw))).toBeNull();
  });

  it('withAnalysisMode/Threshold/Squint/Mirror меняют только свой параметр и игнорируют повтор и мусор', () => {
    const start = createDefaultState();
    expect(withAnalysisMode(start, 'original')).toBe(start);
    expect(withAnalysisMode(start, 'nope' as never)).toBe(start);
    const tones = withAnalysisMode(start, 'tones2');
    expect(tones.analysis).toEqual({ mode: 'tones2', threshold: 50, squint: 0, mirrored: false });
    expect(tones.analysis).not.toBe(start.analysis);
    expect(start.analysis.mode).toBe('original');
    expect(withAnalysisMode(tones, 'tones2')).toBe(tones);

    expect(withAnalysisThreshold(tones, 50)).toBe(tones);
    expect(withAnalysisThreshold(tones, Number.NaN)).toBe(tones);
    expect(withAnalysisThreshold(tones, -5).analysis.threshold).toBe(0);
    expect(withAnalysisThreshold(tones, 150).analysis.threshold).toBe(100);
    expect(withAnalysisThreshold(tones, 73).analysis).toEqual({
      mode: 'tones2',
      threshold: 73,
      squint: 0,
      mirrored: false,
    });

    expect(withAnalysisSquint(tones, 0)).toBe(tones);
    expect(withAnalysisSquint(tones, Number.POSITIVE_INFINITY)).toBe(tones);
    expect(withAnalysisSquint(tones, -1).analysis.squint).toBe(0);
    expect(withAnalysisSquint(tones, 300).analysis.squint).toBe(100);
    expect(withAnalysisSquint(tones, 42).analysis).toEqual({
      mode: 'tones2',
      threshold: 50,
      squint: 42,
      mirrored: false,
    });

    expect(withAnalysisMirror(tones, false)).toBe(tones);
    expect(withAnalysisMirror(tones, 'true' as never)).toBe(tones);
    expect(withAnalysisMirror(tones, true).analysis).toEqual({
      mode: 'tones2',
      threshold: 50,
      squint: 0,
      mirrored: true,
    });
  });

  it('withAnalysisReset возвращает оригинал, 50, 0 и false; без изменений — тот же объект', () => {
    const start = createDefaultState();
    expect(withAnalysisReset(start)).toBe(start);
    let changed = withAnalysisMode(start, 'tones9');
    changed = withAnalysisThreshold(changed, 12);
    changed = withAnalysisSquint(changed, 80);
    changed = withAnalysisMirror(changed, true);
    const reset = withAnalysisReset(changed);
    expect(reset.analysis).toEqual({ mode: 'original', threshold: 50, squint: 0, mirrored: false });
    expect(reset.analysis).not.toBe(start.analysis);
    expect(reset.yaw).toBe(changed.yaw);
    expect(reset.subject).toBe(changed.subject);
    expect(withAnalysisReset(start)).toBe(start);
  });
});
