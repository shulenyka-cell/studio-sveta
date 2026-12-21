import { describe, expect, it } from 'vitest';
import {
  DEFAULTS,
  LIGHT_COLORS,
  LIGHT_LIMITS,
  LIMITS,
  PRIMARY_LIGHT_DEFAULTS,
  SECOND_LIGHT_DEFAULTS,
  STORAGE_KEY,
  STATE_VERSION,
  createDefaultState,
  getLamp,
  isLightColorId,
  lightColorHex,
  loadSceneState,
  normalizeAngle,
  parseSceneState,
  saveSceneState,
  validateState,
  withAddedSecondLight,
  withAzimuth,
  withElevation,
  withHasRotated,
  withLightColor,
  withLightEnabled,
  withLightIntensity,
  withRemovedSecondLight,
  withRotation,
  withSubject,
  withZoomFactor,
  type SceneState,
  type StateStorage,
} from '../src/state';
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
  it('задаёт голову в три четверти, масштаб 1, одну белую лампу и верхний боковой свет', () => {
    const state = createDefaultState();
    expect(state).toEqual({
      version: 5,
      yaw: 26,
      pitch: -3,
      zoom: 1,
      panX: 0,
      panY: 0,
      azimuth: 322,
      elevation: 36,
      primaryLight: { enabled: true, intensity: 100, color: 'white' },
      secondLight: null,
      subject: 'houdon',
      backdrop: null,
      surface: null,
      hasRotated: false,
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
    ['другая версия', { ...createDefaultState(), version: 6 }],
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
    ['secondLight строкой', { secondLight: 'cold' }],
    ['secondLight без enabled', { secondLight: { ...SECOND_LIGHT_DEFAULTS, enabled: undefined } }],
    ['secondLight.azimuth NaN', { secondLight: { ...SECOND_LIGHT_DEFAULTS, azimuth: Number.NaN } }],
    ['secondLight.elevation выше предела', { secondLight: { ...SECOND_LIGHT_DEFAULTS, elevation: 76 } }],
    ['secondLight.intensity ниже предела', { secondLight: { ...SECOND_LIGHT_DEFAULTS, intensity: 0 } }],
    ['secondLight.color неизвестен', { secondLight: { ...SECOND_LIGHT_DEFAULTS, color: 'pink' } }],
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
        primaryLight: { enabled: false, intensity: LIGHT_LIMITS.intensityMin, color: 'warm' },
        secondLight: { ...SECOND_LIGHT_DEFAULTS, azimuth: -10, elevation: LIMITS.elevationMin },
      }),
    );
    const high = validateState(
      validState({
        pitch: LIMITS.pitchMax,
        zoom: LIMITS.zoomMax,
        panX: LIMITS.panMax,
        panY: -LIMITS.panMax,
        elevation: LIMITS.elevationMax,
        primaryLight: { enabled: true, intensity: LIGHT_LIMITS.intensityMax, color: 'cool' },
        secondLight: { ...SECOND_LIGHT_DEFAULTS, azimuth: 725, elevation: LIMITS.elevationMax },
      }),
    );
    expect(low).toMatchObject({
      pitch: LIMITS.pitchMin,
      zoom: LIMITS.zoomMin,
      elevation: LIMITS.elevationMin,
      primaryLight: { enabled: false, intensity: LIGHT_LIMITS.intensityMin, color: 'warm' },
    });
    expect(low?.secondLight?.azimuth).toBe(350);
    expect(low?.secondLight?.elevation).toBe(LIMITS.elevationMin);
    expect(high).toMatchObject({
      pitch: LIMITS.pitchMax,
      zoom: LIMITS.zoomMax,
      panX: LIMITS.panMax,
      panY: -LIMITS.panMax,
      primaryLight: { enabled: true, intensity: LIGHT_LIMITS.intensityMax, color: 'cool' },
    });
    expect(high?.secondLight?.azimuth).toBe(5);
    expect(high?.secondLight?.elevation).toBe(LIMITS.elevationMax);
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

  it('при zoom ≤ 1 сохранённый сдвиг кадра обнуляется', () => {
    const state = validateState(validState({ zoom: 0.8, panX: 0.5, panY: 0.4 }));
    expect(state?.panX).toBe(0);
    expect(state?.panY).toBe(0);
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

  it('parseSceneState читает сохранённый снимок версии 5', () => {
    const parsed = parseSceneState(JSON.stringify(validState({ yaw: 370, hasRotated: true })));
    expect(parsed).not.toBeNull();
    expect(parsed?.yaw).toBe(10);
    expect(parsed?.hasRotated).toBe(true);
  });

  it('старый снимок версии 1 переводится в версию 5 без потери света и ракурса', () => {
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
      version: 5,
      yaw: 48,
      pitch: 5,
      zoom: 1.37,
      panX: 0,
      panY: 0,
      azimuth: 100,
      elevation: 20,
      primaryLight: { enabled: true, intensity: 100, color: 'white' },
      secondLight: null,
      subject: 'houdon',
      backdrop: null,
      surface: null,
      hasRotated: true,
    });
    expect(validateState(legacy)).toBeNull();
  });

  it('снимок версии 2 переводится в версию 5: обе лампы, кадр и поворот сохраняются, модель — обрубовка', () => {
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
      secondLight: { ...SECOND_LIGHT_DEFAULTS, azimuth: 210, elevation: -15 },
      hasRotated: true,
    };
    const migrated = parseSceneState(JSON.stringify(legacy));
    expect(migrated).toEqual({
      ...legacy,
      version: 5,
      subject: 'houdon',
      backdrop: null,
      surface: null,
    });
    expect(validateState(legacy)).toBeNull();
  });

  it('снимок версии 3 переводится в версию 5: свет, поза, масштаб, кадр и лампы сохраняются, hairVisible отбрасывается', () => {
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
      secondLight: { ...SECOND_LIGHT_DEFAULTS, azimuth: 210, elevation: -15 },
      hairVisible: false,
      hasRotated: true,
    };
    const migrated = parseSceneState(JSON.stringify(legacy));
    expect(migrated).not.toBeNull();
    expect(migrated).toEqual({
      version: 5,
      yaw: 48,
      pitch: 5,
      zoom: 1.37,
      panX: 0.2,
      panY: -0.1,
      azimuth: 100,
      elevation: 20,
      primaryLight: { enabled: false, intensity: 85, color: 'warm' },
      secondLight: { ...SECOND_LIGHT_DEFAULTS, azimuth: 210, elevation: -15 },
      subject: 'houdon',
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
      version: 5,
      subject: 'houdon',
      backdrop: null,
      surface: null,
      yaw: 350,
      pitch: -12,
      azimuth: 322,
      elevation: 36,
      hasRotated: false,
    });
    expect(migrated?.secondLight).toBeNull();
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

  it('loadSceneState читает валидный снимок версии 5', () => {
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
    expect(saveSceneState(storage, state)).toBe(true);
    expect(storage.data.has(STORAGE_KEY)).toBe(true);
    expect(loadSceneState(storage)).toEqual(state);
    const raw = JSON.parse(storage.data.get(STORAGE_KEY) as string);
    // Открытая панель, выбранная лампа и прочие временные поля в снимок не попадают.
    expect(Object.keys(raw).sort()).toEqual(
      [
        'azimuth',
        'backdrop',
        'elevation',
        'hasRotated',
        'panX',
        'panY',
        'pitch',
        'primaryLight',
        'secondLight',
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

  it('полный цикл сохранение → перезапуск сохраняет обе лампы, масштаб и кадр', () => {
    const storage = new MemoryStorage();
    let state = createDefaultState();
    state = withRotation(state, -55, 10);
    state = withHasRotated(state);
    state = withZoomFactor(state, 1.5);
    state = { ...state, panX: 0.4, panY: -0.3 };
    state = withAzimuth(state, 15);
    state = withElevation(state, 64);
    state = withLightIntensity(withLightColor(state, 'primary', 'warm'), 'primary', 140);
    state = withAddedSecondLight(state, { azimuth: 180, elevation: -20, intensity: 85, color: 'cool' });
    state = withAzimuth(state, 200, 'second');
    state = withElevation(state, 10, 'second');
    state = withLightEnabled(state, 'second', false);
    expect(saveSceneState(storage, state)).toBe(true);
    const restored = loadSceneState(storage);
    expect(restored).toEqual(state);
    expect(restored.hasRotated).toBe(true);
    expect(restored.zoom).toBeCloseTo(1.5, 9);
    expect(restored.primaryLight).toEqual({ enabled: true, intensity: 140, color: 'warm' });
    expect(restored.secondLight).toEqual({
      enabled: false,
      intensity: 85,
      color: 'cool',
      azimuth: 200,
      elevation: 10,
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

  it('при возврате к zoom ≤ 1 сдвиг увеличенного кадра сбрасывается', () => {
    let state = validState({ zoom: 1.9, panX: 1.2, panY: -0.8 });
    state = withZoomFactor(state, 1 / 1.9);
    expect(state.zoom).toBeCloseTo(1, 9);
    expect(state.panX).toBe(0);
    expect(state.panY).toBe(0);
    const shallow = withZoomFactor(validState({ zoom: 1.4, panX: 0.5, panY: 0.4 }), 0.9);
    expect(shallow.zoom).toBeCloseTo(1.26, 9);
    expect(shallow.panX).toBe(0.5);
    expect(shallow.panY).toBe(0.4);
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
    });
    expect(getLamp(state, 'second')).toBeNull();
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
    expect(removed.primaryLight).toEqual({ enabled: true, intensity: 125, color: 'warm' });
    expect(removed.azimuth).toBe(12);
    expect(removed.elevation).toBe(12);
    expect(withRemovedSecondLight(removed)).toBe(removed);
  });
});

describe('версия формата сохранения', () => {
  it('текущая версия — пятая (этап 7), прежние снимки переводятся при чтении', () => {
    expect(STATE_VERSION).toBe(5);
    expect(createDefaultState().version).toBe(5);
  });
});

describe('выбор учебной модели (этап 6)', () => {
  it('по умолчанию показана обрубовка по Гудону; все шесть моделей допустимы в прежнем порядке', () => {
    expect(createDefaultState().subject).toBe('houdon');
    expect(DEFAULT_SUBJECT).toBe('houdon');
    expect(SUBJECT_IDS).toEqual(['houdon', 'david', 'female_anatomy', 'male_anatomy', 'cube', 'sphere']);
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
    expect(before.subject).toBe('houdon');
    const back = withSubject(next, 'houdon');
    expect(back).not.toBe(next);
    expect(back).toEqual(before);
    for (const subject of SUBJECT_IDS) {
      const changed = withSubject(before, subject);
      expect(changed.subject).toBe(subject);
    }
  });

  it('повторное состояние и неверные значения не создают новый объект', () => {
    const state = createDefaultState();
    expect(withSubject(state, 'houdon')).toBe(state);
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

  it('удалённые aphrodite, faustina, model_woman и ilya не актуальны, но при чтении нормализуются в оставшиеся анатомические головы', () => {
    for (const legacy of ['aphrodite', 'faustina', 'model_woman']) {
      expect(isSubjectId(legacy)).toBe(false);
      expect(normalizeSubject(legacy)).toBe('female_anatomy');
    }
    expect(isSubjectId('ilya')).toBe(false);
    expect(normalizeSubject('ilya')).toBe('male_anatomy');
    expect(isSubjectId('female_anatomy')).toBe(true);
    expect(isSubjectId('male_anatomy')).toBe(true);
    expect(isSubjectId('faustina')).toBe(false);
    expect(LEGACY_SUBJECT_ALIASES).toEqual({
      aphrodite: 'female_anatomy',
      faustina: 'female_anatomy',
      model_woman: 'female_anatomy',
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
  });

  it('снимок v4 с subject: aphrodite, faustina или model_woman читается как female_anatomy, а с ilya — как male_anatomy, и сохраняет свет, позу, кадр и обе лампы', () => {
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
      version: 5,
      subject: 'female_anatomy',
      secondLight: { ...saved.secondLight },
      backdrop: null,
      surface: null,
    };
    const expectedMale = { ...expected, subject: 'male_anatomy' };
    // validateState проверяет только актуальную версию; v4 читает parseSceneState/loadSceneState.
    expect(validateState(saved)).toBeNull();
    expect(validateState({ ...saved, version: 5, backdrop: null, surface: null })?.subject).toBe('female_anatomy');
    expect(validateState({ ...saved, version: 5, subject: 'faustina', backdrop: null, surface: null })).toEqual(expected);
    expect(validateState({ ...saved, version: 5, subject: 'model_woman', backdrop: null, surface: null })).toEqual(expected);
    expect(validateState({ ...saved, version: 5, subject: 'ilya', backdrop: null, surface: null })).toEqual(expectedMale);
    expect(parseSceneState(JSON.stringify(saved))).toEqual(expected);
    expect(parseSceneState(JSON.stringify({ ...saved, subject: 'faustina' }))).toEqual(expected);
    expect(parseSceneState(JSON.stringify({ ...saved, subject: 'model_woman' }))).toEqual(expected);
    expect(parseSceneState(JSON.stringify({ ...saved, subject: 'ilya' }))).toEqual(expectedMale);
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
      expect(loaded).toEqual({
        ...saved,
        version: 5,
        subject: canonical,
        secondLight: { ...saved.secondLight },
        backdrop: null,
        surface: null,
      });
      expect(loaded.subject).toBe(canonical);
      expect(loaded.yaw).toBe(48);
      expect(loaded.pitch).toBe(5);
      expect(loaded.zoom).toBe(1.37);
      expect(loaded.panX).toBe(0.2);
      expect(loaded.panY).toBe(-0.1);
      expect(loaded.azimuth).toBe(100);
      expect(loaded.elevation).toBe(20);
      expect(loaded.primaryLight).toEqual({ enabled: true, intensity: 85, color: 'warm' });
      expect(loaded.secondLight).toEqual({ enabled: true, intensity: 70, color: 'cool', azimuth: 210, elevation: -15 });
      expect(loaded.hasRotated).toBe(true);
      // Первое сохранение пишет уже актуальный идентификатор, а не прежний.
      expect(saveSceneState(storage, loaded)).toBe(true);
      expect(JSON.parse(storage.data.get(STORAGE_KEY) as string).subject).toBe(canonical);
      expect(loadSceneState(storage)).toEqual(loaded);
    }
    // До первого действия сырые байты старого снимка в localStorage не переписываются.
    const untouched = new MemoryStorage();
    untouched.data.set(STORAGE_KEY, JSON.stringify(saved));
    expect(loadSceneState(untouched).subject).toBe('female_anatomy');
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
      version: 5,
      subject: 'female_anatomy',
      secondLight: { ...snapshot.secondLight },
      backdrop: null,
      surface: null,
    };
    expect(validateState(snapshot)).toBeNull();
    expect(validateState({ ...snapshot, version: 5, backdrop: null, surface: null })).toEqual(expected);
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
    expect(loaded.primaryLight).toEqual(snapshot.primaryLight);
    expect(loaded.secondLight).toEqual(snapshot.secondLight);
    expect(saveSceneState(storage, loaded)).toBe(true);
    expect(JSON.parse(storage.data.get(STORAGE_KEY) as string).subject).toBe('female_anatomy');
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
      version: 5,
      subject: 'male_anatomy',
      secondLight: { ...snapshot.secondLight },
      backdrop: null,
      surface: null,
    };
    expect(validateState(snapshot)).toBeNull();
    expect(validateState({ ...snapshot, version: 5, backdrop: null, surface: null })).toEqual(expected);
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
    expect(loaded.primaryLight).toEqual(snapshot.primaryLight);
    expect(loaded.secondLight).toEqual(snapshot.secondLight);
    expect(saveSceneState(storage, loaded)).toBe(true);
    expect(JSON.parse(storage.data.get(STORAGE_KEY) as string).subject).toBe('male_anatomy');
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
