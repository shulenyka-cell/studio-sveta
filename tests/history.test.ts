import { describe, expect, it } from 'vitest';
import { DEFAULT_ANALYSIS } from '../src/analysis';
import {
  HISTORY_LIMIT,
  SceneHistory,
  copySceneState,
  sceneValues,
  sceneValuesEqual,
  valuesEqual,
  withSceneValues,
} from '../src/history';
import {
  createDefaultState,
  validateState,
  withAddedSecondLight,
  withAddedThirdLight,
  withAnalysisMirror,
  withAnalysisMode,
  withAnalysisReset,
  withAnalysisSquint,
  withAnalysisThreshold,
  withAzimuth,
  withBackdrop,
  withBackdropColor,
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
  withSurface,
  withSurfaceColor,
  withViewCentered,
  withZoomFactor,
  withZoomReset,
  type SceneState,
} from '../src/state';

function stateWith(patch: Partial<SceneState>): SceneState {
  return { ...createDefaultState(), ...patch };
}

/** Заведомо различные допустимые состояния (для проверок предела и порядка отмены). */
function distinctState(index: number): SceneState {
  const zoom = 0.6 + (index % 9) * 0.1;
  let state = stateWith({
    yaw: (index * 37.3) % 360,
    pitch: ((index % 7) - 3) * 3,
    zoom,
    panX: zoom > 1 ? 0.1 : 0,
    panY: 0,
    azimuth: (index * 11) % 360,
    elevation: -50 + (index % 10) * 11,
    primaryLight: {
      enabled: index % 3 !== 0,
      intensity: 60 + (index % 5) * 20,
      color: index % 3 === 0 ? 'warm' : index % 3 === 1 ? 'white' : 'cool',
      type: index % 3 === 0 ? 'sun' : index % 3 === 1 ? 'bulb' : 'spot',
      modifier: index % 3 === 0 ? 'softbox' : index % 3 === 1 ? 'octabox' : 'none',
    },
    hasRotated: index > 0,
  });
  if (index % 2 === 0) {
    state = withAddedSecondLight(state, {
      azimuth: (index * 23) % 360,
      elevation: -20 + (index % 6) * 10,
      intensity: 40 + (index % 4) * 15,
      color: index % 4 === 0 ? 'cool' : 'warm',
      enabled: index % 3 !== 1,
    });
  }
  if (index % 3 === 0) {
    state = withAddedThirdLight(state, {
      azimuth: (index * 29) % 360,
      elevation: -15 + (index % 5) * 12,
      intensity: 35 + (index % 5) * 10,
      color: index % 2 === 0 ? '#ffaa00' : 'warm',
      type: index % 2 === 0 ? 'sun' : 'spot',
      modifier: index % 2 === 0 ? 'beauty' : 'softbox',
    });
  }
  return state;
}

/** Небольшая последовательность реальных операций над сценой. */
function applyOperation(state: SceneState, index: number): SceneState {
  let withSecond = state;
  switch (index % 8) {
    case 0:
      return withRotation(state, 30, 5);
    case 1:
      return withZoomFactor(state, 1.2);
    case 2:
      return withAzimuth(state, state.azimuth + 20);
    case 3:
      return withElevation(state, state.elevation + 10);
    case 4:
      withSecond = state.secondLight ? state : withAddedSecondLight(state);
      return withLightIntensity(withSecond, 'second', (withSecond.secondLight?.intensity ?? 65) + 5);
    case 5:
      return state.secondLight ? withLightColor(state, 'second', state.secondLight.color === 'cool' ? 'warm' : 'cool') : state;
    case 6:
      return state.secondLight ? withLightEnabled(state, 'second', !state.secondLight.enabled) : withLightEnabled(state, 'primary', !state.primaryLight.enabled);
    default:
      return state.secondLight ? withAzimuth(state, state.secondLight.azimuth + 15, 'second') : withRemovedSecondLight(withAddedSecondLight(state));
  }
}

describe('чистые помощники истории', () => {
  it('sceneValues берёт все изменяемые параметры, включая три лампы и модель, и не включает hasRotated', () => {
    let state = stateWith({
      yaw: 12,
      pitch: 4,
      zoom: 1.3,
      panX: 0.25,
      panY: -0.15,
      azimuth: 99,
      elevation: -5,
      hasRotated: true,
    });
    state = withAddedSecondLight(state, { azimuth: 210, elevation: 15, intensity: 70, color: 'cool' });
    state = withAddedThirdLight(state, { azimuth: 240, elevation: 8, intensity: 40, color: 'warm' });
    state = withLightType(state, 'third', 'bulb');
    state = withLightModifier(state, 'third', 'beauty');
    state = withLightIntensity(withLightColor(state, 'primary', 'warm'), 'primary', 120);
    state = withAnalysisMirror(
      withAnalysisSquint(withAnalysisThreshold(withAnalysisMode(state, 'tones5'), 63), 35),
      true,
    );
    const values = sceneValues(state);
    expect(values).toEqual({
      version: 8,
      yaw: 12,
      pitch: 4,
      zoom: 1.3,
      panX: 0.25,
      panY: -0.15,
      azimuth: 99,
      elevation: -5,
      primaryLight: { enabled: true, intensity: 120, color: 'warm', type: 'sun', modifier: 'softbox' },
      secondLight: {
        enabled: true,
        intensity: 70,
        color: 'cool',
        azimuth: 210,
        elevation: 15,
        type: 'sun',
        modifier: 'none',
      },
      thirdLight: {
        enabled: true,
        intensity: 40,
        color: 'warm',
        azimuth: 240,
        elevation: 8,
        type: 'bulb',
        modifier: 'beauty',
      },
      subject: 'head_structure',
      backdrop: null,
      surface: null,
      analysis: { mode: 'tones5', threshold: 63, squint: 35, mirrored: true },
      composition: { guide: 'none', frame: 'free', silhouette: false },
    });
    expect('hasRotated' in values).toBe(false);
    expect(Object.keys(values).sort()).toEqual([
      'analysis',
      'azimuth',
      'backdrop',
      'composition',
      'elevation',
      'panX',
      'panY',
      'pitch',
      'primaryLight',
      'secondLight',
      'subject',
      'surface',
      'thirdLight',
      'version',
      'yaw',
      'zoom',
    ]);
  });

  it('valuesEqual и sceneValuesEqual сравнивают значения и вложенные лампы (включая третью, тип, насадку и hex), а не ссылки', () => {
    const a = withAddedThirdLight(withAddedSecondLight(stateWith({ yaw: 10 })));
    const b = copySceneState(a);
    expect(a).not.toBe(b);
    expect(a.primaryLight).not.toBe(b.primaryLight);
    expect(a.secondLight).not.toBe(b.secondLight);
    expect(a.thirdLight).not.toBe(b.thirdLight);
    expect(valuesEqual(sceneValues(a), sceneValues(b))).toBe(true);
    expect(sceneValuesEqual(a, b)).toBe(true);
    expect(sceneValuesEqual(a, withHasRotated(a))).toBe(true);
    const variants: Array<SceneState> = [
      stateWith({ yaw: 11 }),
      stateWith({ pitch: 0 }),
      stateWith({ zoom: 1.0001 }),
      stateWith({ panX: 0.01 }),
      stateWith({ panY: 0.01 }),
      withAzimuth(a, 321),
      withElevation(a, 37),
      withLightEnabled(a, 'primary', false),
      withLightIntensity(a, 'primary', 101),
      withLightColor(a, 'primary', 'warm'),
      withLightType(a, 'primary', 'bulb'),
      withLightModifier(a, 'primary', 'octabox'),
      withLightColor(a, 'primary', '#ff0000'),
      withLightEnabled(a, 'second', false),
      withLightIntensity(a, 'second', 66),
      withLightColor(a, 'second', 'warm'),
      withAzimuth(a, 206, 'second'),
      withElevation(a, 25, 'second'),
      withRemovedSecondLight(a),
      withLightColor(a, 'second', '#00ff00'),
      withLightType(a, 'second', 'bulb'),
      withLightModifier(a, 'second', 'octabox'),
      withLightEnabled(a, 'third', false),
      withLightIntensity(a, 'third', 41),
      withLightColor(a, 'third', '#ff0000'),
      withLightColor(a, 'third', 'cool'),
      withLightType(a, 'third', 'spot'),
      withLightModifier(a, 'third', 'beauty'),
      withAzimuth(a, 241, 'third'),
      withElevation(a, 9, 'third'),
      withRemovedThirdLight(a),
      withSubject(a, 'david'),
      withSubject(a, 'cube'),
    ];
    for (const variant of variants) expect(sceneValuesEqual(a, variant)).toBe(false);
  });

  it('withSceneValues меняет все параметры сцены, сохраняя hasRotated, и не мутирует current', () => {
    const current = withAddedSecondLight(stateWith({ hasRotated: true }));
    const wanted = withLightColor(
      withLightIntensity(stateWith({ yaw: 1, pitch: 2, zoom: 0.8, panX: 0, panY: 0 }), 'second', 80),
      'primary',
      'warm',
    );
    const next = withSceneValues(current, sceneValues(wanted));
    expect(next).toEqual({ ...wanted, hasRotated: true });
    expect(next.version).toBe(8);
    expect(next.hasRotated).toBe(true);
    expect(current.yaw).toBe(26); // исходный объект не изменён
    expect(current.primaryLight.color).toBe('white');
    expect(validateState(next)).not.toBeNull();
  });

  it('copySceneState делает глубокую независимую копию всех трёх ламп', () => {
    let state = withAddedSecondLight(stateWith({ hasRotated: true }));
    state = withAddedThirdLight(state);
    state = withLightColor(state, 'third', '#A1B2C3');
    const copy = copySceneState(state);
    expect(copy).toEqual(state);
    expect(copy).not.toBe(state);
    expect(copy.primaryLight).not.toBe(state.primaryLight);
    expect(copy.secondLight).not.toBe(state.secondLight);
    expect(copy.thirdLight).not.toBe(state.thirdLight);
    copy.primaryLight.intensity = 5;
    if (copy.secondLight) copy.secondLight.azimuth = 5;
    if (copy.thirdLight) {
      copy.thirdLight.azimuth = 5;
      copy.thirdLight.color = '#000000';
      copy.thirdLight.type = 'spot';
      copy.thirdLight.modifier = 'softbox';
    }
    expect(state.primaryLight.intensity).toBe(100);
    expect(state.secondLight?.azimuth).toBe(120);
    expect(state.thirdLight?.azimuth).toBe(240);
    expect(state.thirdLight?.color).toBe('#a1b2c3');
    expect(state.thirdLight?.type).toBe('sun');
    expect(state.thirdLight?.modifier).toBe('none');
  });
});

describe('SceneHistory: пустая история и commit', () => {
  it('новая история пуста: canUndo=false, size=0, peek=null, undo=null', () => {
    const history = new SceneHistory();
    expect(history.canUndo).toBe(false);
    expect(history.size).toBe(0);
    expect(history.peek()).toBeNull();
    expect(history.undo(createDefaultState())).toBeNull();
    expect(history.capacity).toBe(HISTORY_LIMIT);
    expect(HISTORY_LIMIT).toBe(50);
  });

  it('предел должен быть целым положительным числом', () => {
    for (const bad of [0, -3, 1.5, Number.NaN, Number.POSITIVE_INFINITY]) {
      expect(() => new SceneHistory(bad)).toThrow(RangeError);
    }
    expect(() => new SceneHistory(1)).not.toThrow();
  });

  it('commit записывает шаг только при реальном изменении сцены', () => {
    const history = new SceneHistory();
    const a = createDefaultState();
    const same = stateWith({});
    expect(history.commit(a, same)).toBe(false);
    expect(history.size).toBe(0);

    const rotated = withRotation(a, 10, 0);
    expect(history.commit(a, rotated)).toBe(true);
    expect(history.size).toBe(1);
    expect(history.canUndo).toBe(true);
    expect(history.peek()).toEqual(a);
  });

  it('изменение одного только hasRotated не считается шагом истории', () => {
    const history = new SceneHistory();
    const a = createDefaultState();
    const flagged = withHasRotated(a);
    expect(history.commit(a, flagged)).toBe(false);
    expect(history.size).toBe(0);
  });

  it('commit каждого параметра вида, света, типа, насадки, hex-цвета и всех трёх ламп создаёт шаг', () => {
    const history = new SceneHistory();
    let current = withAddedSecondLight(createDefaultState());
    const operations: Array<(s: SceneState) => SceneState> = [
      (s) => withRotation(s, 15, 0),
      (s) => withRotation(s, 0, 8),
      (s) => withZoomFactor(s, 1.25),
      (s) => ({ ...s, panX: 0.4 }),
      (s) => withAzimuth(s, 100),
      (s) => withElevation(s, 20),
      (s) => withLightEnabled(s, 'primary', false),
      (s) => withLightIntensity(s, 'primary', 130),
      (s) => withLightColor(s, 'primary', 'warm'),
      (s) => withLightType(s, 'primary', 'bulb'),
      (s) => withLightModifier(s, 'primary', 'octabox'),
      (s) => withAzimuth(s, 180, 'second'),
      (s) => withElevation(s, 30, 'second'),
      (s) => withLightEnabled(s, 'second', false),
      (s) => withLightIntensity(s, 'second', 90),
      (s) => withLightColor(s, 'second', 'warm'),
      (s) => withLightColor(s, 'second', 'cool'),
      (s) => withLightType(s, 'second', 'bulb'),
      (s) => withLightModifier(s, 'second', 'beauty'),
      (s) => withRemovedSecondLight(s),
      (s) => withAddedSecondLight(s),
      (s) => withSubject(s, 'david'),
      (s) => withSubject(s, 'female_anatomy'),
      (s) => withSubject(s, 'cube'),
      (s) => withSubject(s, 'sphere'),
      (s) => withSubject(s, 'head_structure'),
      (s) => withAddedThirdLight(s),
      (s) => withLightType(s, 'third', 'bulb'),
      (s) => withLightModifier(s, 'third', 'softbox'),
      (s) => withLightColor(s, 'third', '#FF8800'),
      (s) => withLightEnabled(s, 'third', false),
      (s) => withLightIntensity(s, 'third', 75),
      (s) => withAzimuth(s, 200, 'third'),
      (s) => withElevation(s, 10, 'third'),
      (s) => withRemovedThirdLight(s),
      (s) => withAddedThirdLight(s),
    ];
    for (const operation of operations) {
      const next = operation(current);
      expect(sceneValuesEqual(next, current)).toBe(false);
      expect(history.commit(current, next)).toBe(true);
      current = next;
    }
    expect(history.size).toBe(operations.length);
  });
});

describe('SceneHistory: отмена', () => {
  it('undo возвращает состояние до последней операции и снимает только её', () => {
    const history = new SceneHistory();
    const a = createDefaultState();
    const b = withRotation(a, 40, 6);
    const c = withZoomFactor(b, 1.4);
    history.commit(a, b);
    history.commit(b, c);

    const afterFirstUndo = history.undo(c);
    expect(afterFirstUndo).not.toBeNull();
    expect(sceneValuesEqual(afterFirstUndo!, b)).toBe(true);
    expect(history.size).toBe(1);
    expect(history.canUndo).toBe(true);

    const afterSecondUndo = history.undo(afterFirstUndo!);
    expect(sceneValuesEqual(afterSecondUndo!, a)).toBe(true);
    expect(afterSecondUndo!.zoom).toBe(1);
    expect(history.size).toBe(0);
    expect(history.canUndo).toBe(false);
    expect(history.undo(afterSecondUndo!)).toBeNull();
  });

  it('последовательные отмены идут шаг за шагом до исходного состояния', () => {
    const history = new SceneHistory();
    const states: SceneState[] = [createDefaultState()];
    for (let i = 0; i < 16; i += 1) states.push(applyOperation(states[i]!, i));
    for (let i = 1; i < states.length; i += 1) history.commit(states[i - 1]!, states[i]!);
    expect(history.size).toBe(16);

    let current = states[states.length - 1]!;
    for (let i = states.length - 2; i >= 0; i -= 1) {
      current = history.undo(current)!;
      expect(sceneValuesEqual(current, states[i]!)).toBe(true);
    }
    expect(history.canUndo).toBe(false);
    expect(current).toEqual(states[0]);
    expect(history.undo(current)).toBeNull();
  });

  it('отмена возвращает положение, яркость, цвет и включение обеих ламп целиком', () => {
    const history = new SceneHistory();
    let before = withAddedSecondLight(stateWith({ yaw: 70, pitch: 12, zoom: 1.4, panX: 0.3, panY: -0.2, azimuth: 45, elevation: -20 }));
    before = withLightIntensity(withLightColor(before, 'primary', 'warm'), 'primary', 140);
    before = withLightEnabled(withLightIntensity(withLightColor(before, 'second', 'cool'), 'second', 80), 'second', false);
    before = { ...before, hasRotated: true };
    let after = withLightEnabled(before, 'second', true);
    after = withLightColor(withLightIntensity(after, 'primary', 70), 'second', 'warm');
    after = withLightEnabled(withAzimuth(after, 200, 'second'), 'primary', false);
    history.commit(before, after);
    const restored = history.undo(after)!;
    expect(sceneValues(restored)).toEqual(sceneValues(before));
    expect(restored.version).toBe(before.version);
  });

  it('третья лампа: добавление, hex-цвет, тип, насадка, положение и удаление — каждый шаг отменяется и применяется заново', () => {
    const history = new SceneHistory();
    const operations: Array<[string, (s: SceneState) => SceneState]> = [
      ['добавление третьей', (s) => withAddedThirdLight(s)],
      ['hex-цвет #FF8800', (s) => withLightColor(s, 'third', '#FF8800')],
      ['тип «лампочка»', (s) => withLightType(s, 'third', 'bulb')],
      ['насадка «софтбокс»', (s) => withLightModifier(s, 'third', 'softbox')],
      ['яркость 75%', (s) => withLightIntensity(s, 'third', 75)],
      ['выключение', (s) => withLightEnabled(s, 'third', false)],
      ['азимут 200°', (s) => withAzimuth(s, 200, 'third')],
      ['высота 10°', (s) => withElevation(s, 10, 'third')],
      ['удаление третьей', (s) => withRemovedThirdLight(s)],
    ];
    const states: SceneState[] = [createDefaultState()];
    for (const [name, operation] of operations) {
      const next = operation(states[states.length - 1]!);
      expect(sceneValuesEqual(next, states[states.length - 1]!), `${name}: состояние изменилось`).toBe(false);
      expect(history.commit(states[states.length - 1]!, next), `${name}: шаг записан`).toBe(true);
      states.push(next);
    }
    expect(states[1]!.thirdLight).toMatchObject({ color: 'warm', type: 'sun', modifier: 'none' });
    expect(states[1]!.thirdLight?.type).toBe('sun');
    expect(states[2]!.thirdLight?.color).toBe('#ff8800');
    expect(states[3]!.thirdLight?.type).toBe('bulb');
    expect(states[4]!.thirdLight?.modifier).toBe('softbox');
    expect(states[9]!.thirdLight).toBeNull();
    // Отменяем все шаги до исходного состояния: вторая лампа не появляется.
    let current = states[states.length - 1]!;
    for (let i = states.length - 2; i >= 0; i -= 1) {
      const undone = history.undo(current);
      expect(undone).not.toBeNull();
      expect(sceneValuesEqual(undone!, states[i]!)).toBe(true);
      current = undone!;
    }
    expect(history.canUndo).toBe(false);
    expect(current).toEqual(states[0]);
    // Redo-эквивалент: те же операции заново от исходного состояния, каждая — снова один шаг.
    for (let i = 1; i < states.length; i += 1) {
      const redone = operations[i - 1]![1](current);
      expect(sceneValuesEqual(redone, states[i]!)).toBe(true);
      expect(history.commit(current, redone)).toBe(true);
      current = redone;
    }
    expect(sceneValuesEqual(current, states[states.length - 1]!)).toBe(true);
    expect(history.size).toBe(operations.length);
    // Повторная отмена последнего шага возвращает состояние с третьей лампой.
    const afterOneUndo = history.undo(current)!;
    expect(afterOneUndo.thirdLight).toEqual(states[8]!.thirdLight);
    // Повторное добавление третьей, когда она уже есть, и удаление отсутствующей — нулевые операции.
    expect(withAddedThirdLight(states[1]!)).toBe(states[1]);
    expect(withRemovedThirdLight(states[0]!)).toBe(states[0]);
    const noopHistory = new SceneHistory();
    expect(noopHistory.commit(states[1]!, withAddedThirdLight(states[1]!))).toBe(false);
    expect(noopHistory.commit(states[0]!, withRemovedThirdLight(states[0]!))).toBe(false);
    expect(noopHistory.commit(states[4]!, withLightType(states[4]!, 'third', 'bulb'))).toBe(false);
    expect(noopHistory.commit(states[4]!, withLightModifier(states[4]!, 'third', 'softbox'))).toBe(false);
    expect(noopHistory.commit(states[2]!, withLightColor(states[2]!, 'third', '#FF8800'))).toBe(false);
    expect(noopHistory.size).toBe(0);
  });

  it('JSON-round-trip через историю сохраняет третью лампу, hex, тип и насадку без потерь', () => {
    const history = new SceneHistory();
    let after = withAddedThirdLight(withAddedSecondLight(createDefaultState()));
    after = withLightColor(after, 'third', '#a1b2c3');
    after = withLightType(after, 'third', 'spot');
    after = withLightModifier(after, 'third', 'beauty');
    after = withLightColor(after, 'second', '#00ff88');
    after = withLightModifier(withLightType(after, 'primary', 'sun'), 'primary', 'softbox');
    history.commit(createDefaultState(), after);
    const restored = history.undo(after)!;
    expect(restored).toEqual(createDefaultState());
    expect(validateState(JSON.parse(JSON.stringify(after)))).toEqual(after);
    history.commit(restored, after);
    const again = history.undo(after)!;
    expect(sceneValues(again)).toEqual(sceneValues(restored));
  });

  it('отмена удаления и добавления второй лампы возвращает её настройки', () => {
    const history = new SceneHistory();
    const single = createDefaultState();
    const withSecond = withLightIntensity(withLightColor(withAddedSecondLight(single), 'second', 'warm'), 'second', 90);
    history.commit(single, withSecond);
    const removed = withRemovedSecondLight(withSecond);
    history.commit(withSecond, removed);
    expect(history.undo(removed)?.secondLight).toEqual(withSecond.secondLight);
    expect(history.undo(withSecond)).toEqual(single);
    expect(history.undo(withSecond)).toBeNull();
  });

  it('отмена возвращает прежнюю модель: выбор Давида и анатомии женщины — отдельные шаги', () => {
    const history = new SceneHistory();
    const initial = createDefaultState();
    const david = withSubject(initial, 'david');
    const anatomy = withSubject(david, 'female_anatomy');
    expect(history.commit(initial, david)).toBe(true);
    expect(history.commit(david, anatomy)).toBe(true);
    const backToDavid = history.undo(anatomy)!;
    expect(backToDavid.subject).toBe('david');
    expect(sceneValuesEqual(backToDavid, david)).toBe(true);
    const backToInitial = history.undo(backToDavid)!;
    expect(backToInitial.subject).toBe('head_structure');
    expect(sceneValuesEqual(backToInitial, initial)).toBe(true);
    expect(history.canUndo).toBe(false);
  });

  it('снимок истории хранит выбранную модель независимо от последующих изменений состояния', () => {
    const history = new SceneHistory();
    const before = withSubject(createDefaultState(), 'female_anatomy');
    const after = withRotation(before, 30, 0);
    history.commit(before, after);
    before.subject = 'sphere';
    expect(history.undo(after)!.subject).toBe('female_anatomy');
  });

  it('снимок истории глубоко копирует фон и поверхность и сравнивает их id и цвет', () => {
    let a = withAddedSecondLight(stateWith({ yaw: 10 }));
    a = withBackdropColor(withBackdrop(a, 'velvet'), '#AABBCC');
    a = withSurfaceColor(withSurface(a, 'pedestal_marble'), '#112233');
    const b = copySceneState(a);
    expect(b).toEqual(a);
    expect(b.backdrop).not.toBe(a.backdrop);
    expect(b.surface).not.toBe(a.surface);
    expect(sceneValuesEqual(a, b)).toBe(true);
    // Мутация копии не меняет исходник и наоборот.
    b.backdrop!.color = '#000000';
    b.surface!.id = 'marble';
    expect(a.backdrop?.color).toBe('#aabbcc');
    expect(a.surface?.id).toBe('pedestal_marble');
    const variants: Array<SceneState> = [
      withBackdropColor(a, '#aabbcd'),
      withBackdrop(a, 'satin'),
      withBackdrop(a, null),
      withSurfaceColor(a, '#112234'),
      withSurface(a, 'wood_light'),
      withSurface(a, null),
    ];
    for (const variant of variants) expect(sceneValuesEqual(a, variant)).toBe(false);
  });

  it('выбор фона, смена цвета и поверхности — отдельные шаги отмены', () => {
    const history = new SceneHistory();
    const start = createDefaultState();
    const withBg = withBackdrop(start, 'plaster');
    const withColor = withBackdropColor(withBg, '#c07a5e');
    const withTable = withSurface(withColor, 'wood_dark');
    const withTableColor = withSurfaceColor(withTable, '#3f2d24');
    for (const [before, after] of [
      [start, withBg],
      [withBg, withColor],
      [withColor, withTable],
      [withTable, withTableColor],
    ] as const) {
      expect(history.commit(before, after)).toBe(true);
    }
    // Повтор шага ничего не добавляет.
    expect(history.commit(withTableColor, withSurfaceColor(withTableColor, '#3f2d24'))).toBe(false);
    expect(history.size).toBe(4);
    let current = withTableColor;
    current = history.undo(current)!;
    expect(current.surface).toEqual({ id: 'wood_dark', color: '#6b452c' });
    current = history.undo(current)!;
    expect(current.surface).toBeNull();
    expect(current.backdrop).toEqual({ id: 'plaster', color: '#c07a5e' });
    current = history.undo(current)!;
    expect(current.backdrop).toEqual({ id: 'plaster', color: '#e6dfd2' });
    current = history.undo(current)!;
    expect(current.backdrop).toBeNull();
    expect(sceneValuesEqual(current, start)).toBe(true);
    expect(history.canUndo).toBe(false);
    // Снимок в истории не зависит от последующего изменения исходного объекта.
    const history2 = new SceneHistory();
    const first = withBackdrop(createDefaultState(), 'curtain');
    history2.commit(first, withSubject(first, 'david'));
    first.backdrop!.color = '#000000';
    first.backdrop = null;
    expect(history2.undo(withSubject(first, 'david'))!.backdrop).toEqual({
      id: 'curtain',
      color: '#e2d8c4',
    });
  });

  it('настройки анализа входят в снимок истории, сравниваются по значению и глубоко копируются', () => {
    const a = withAnalysisMirror(
      withAnalysisSquint(withAnalysisThreshold(withAnalysisMode(createDefaultState(), 'tones7'), 40), 25),
      true,
    );
    const b = copySceneState(a);
    expect(b).toEqual(a);
    expect(b.analysis).not.toBe(a.analysis);
    expect(sceneValuesEqual(a, b)).toBe(true);
    b.analysis.threshold = 99;
    b.analysis.mode = 'bw';
    expect(a.analysis.threshold).toBe(40);
    expect(a.analysis.mode).toBe('tones7');
    const variants: SceneState[] = [
      withAnalysisMode(a, 'tones9'),
      withAnalysisThreshold(a, 41),
      withAnalysisSquint(a, 26),
      withAnalysisMirror(a, false),
    ];
    for (const variant of variants) expect(sceneValuesEqual(a, variant)).toBe(false);
    expect('hasRotated' in sceneValues(a)).toBe(false);
  });

  it('изменение только анализа — ровно один шаг отмены; undo возвращает прежние режим, порог, прищур и зеркало', () => {
    const history = new SceneHistory();
    const start = createDefaultState();
    const tones = withAnalysisMode(start, 'tones2');
    const threshold = withAnalysisThreshold(tones, 72);
    const squinted = withAnalysisSquint(threshold, 45);
    const mirrored = withAnalysisMirror(squinted, true);
    for (const [before, after] of [
      [start, tones],
      [tones, threshold],
      [threshold, squinted],
      [squinted, mirrored],
    ] as const) {
      expect(history.commit(before, after)).toBe(true);
    }
    expect(history.size).toBe(4);
    let current = history.undo(mirrored)!;
    expect(current.analysis).toEqual({ mode: 'tones2', threshold: 72, squint: 45, mirrored: false });
    current = history.undo(current)!;
    expect(current.analysis).toEqual({ mode: 'tones2', threshold: 72, squint: 0, mirrored: false });
    current = history.undo(current)!;
    expect(current.analysis).toEqual({ mode: 'tones2', threshold: 50, squint: 0, mirrored: false });
    current = history.undo(current)!;
    expect(current.analysis).toEqual({ mode: 'original', threshold: 50, squint: 0, mirrored: false });
    expect(history.canUndo).toBe(false);
    // Повторный выбор того же режима и «Сброс» без изменений не создают шаг.
    expect(history.commit(start, withAnalysisMode(start, 'original'))).toBe(false);
    expect(history.commit(start, withAnalysisReset(start))).toBe(false);
    // Сброс с изменённых настроек — один шаг, возвращающий исходное изображение.
    const reset = withAnalysisReset(mirrored);
    expect(reset.analysis).toEqual(DEFAULT_ANALYSIS);
    expect(history.commit(mirrored, reset)).toBe(true);
    expect(history.undo(reset)!.analysis).toEqual(mirrored.analysis);
  });

  it('hasRotated не откатывается: подсказка первого поворота не возвращается после отмены', () => {
    const history = new SceneHistory();
    const before = createDefaultState();
    const rotated = withHasRotated(withRotation(before, 25, 4));
    expect(rotated.hasRotated).toBe(true);
    history.commit(before, rotated);
    const restored = history.undo(rotated)!;
    expect(restored.hasRotated).toBe(true);
    expect(restored.yaw).toBe(before.yaw);
    expect(restored.pitch).toBe(before.pitch);
  });

  it('round-trip: состояние после commit и undo совпадает с исходным, включая JSON', () => {
    const history = new SceneHistory();
    let before = stateWith({ yaw: 77.25, pitch: 8.5, zoom: 1.333, azimuth: 5.5, elevation: 42, hasRotated: true });
    before = withAddedSecondLight(before, { azimuth: 200, elevation: 10, color: 'warm', intensity: 80 });
    const after = withLightEnabled(withRotation(withZoomFactor(before, 0.8), -33, 7), 'second', false);
    history.commit(before, after);
    const restored = history.undo(after)!;
    expect(restored).toEqual(before);
    expect(JSON.stringify(restored)).toBe(JSON.stringify(before));
    expect(validateState(JSON.parse(JSON.stringify(restored)))).toEqual(before);
  });

  it('undo не изменяет переданный current и не добавляет шагов в историю', () => {
    const history = new SceneHistory();
    const a = createDefaultState();
    const b = withRotation(a, 20, 0);
    history.commit(a, b);
    const current = copySceneState(b);
    const restored = history.undo(current)!;
    expect(current).toEqual(b);
    expect(restored).not.toBe(current);
    expect(history.size).toBe(0);
  });
});

describe('SceneHistory: предел и независимость снимков', () => {
  it('по умолчанию хранит не больше 50 шагов и вытесняет самые старые', () => {
    const history = new SceneHistory();
    const states = Array.from({ length: HISTORY_LIMIT + 11 }, (_, i) => distinctState(i));
    for (let i = 1; i < states.length; i += 1) {
      expect(history.commit(states[i - 1]!, states[i]!)).toBe(true);
    }
    expect(history.size).toBe(HISTORY_LIMIT);
    let current = states[states.length - 1]!;
    let steps = 0;
    let last = current;
    while (history.canUndo) {
      current = history.undo(current)!;
      last = current;
      steps += 1;
    }
    expect(steps).toBe(HISTORY_LIMIT);
    expect(history.size).toBe(0);
    // Самым старым сохранённым снимком было состояние перед 11-й (последней из 60) операцией:
    // states.length - 1 - 50 — индекс состояния, до которого дотягивается история.
    expect(sceneValues(last)).toEqual(sceneValues(states[states.length - 1 - HISTORY_LIMIT]!));
    expect(sceneValuesEqual(last, states[0])).toBe(false);
  });

  it('предел 3: после пяти операций отменяются только три последние', () => {
    const history = new SceneHistory(3);
    const states = Array.from({ length: 6 }, (_, i) => distinctState(i + 1));
    for (let i = 1; i <= 5; i += 1) history.commit(states[i - 1]!, states[i]!);
    expect(history.size).toBe(3);
    expect(sceneValues(history.peek()!)).toEqual(sceneValues(states[4]!));
    let current = states[5]!;
    const undones: SceneState[] = [];
    while (history.canUndo) {
      current = history.undo(current)!;
      undones.push(current);
    }
    expect(undones.map((s) => sceneValues(s))).toEqual([
      sceneValues(states[4]!),
      sceneValues(states[3]!),
      sceneValues(states[2]!),
    ]);
    // До состояния states[1] и states[0] история уже не дотягивается.
    expect(sceneValuesEqual(current, states[1]!)).toBe(false);
  });

  it('снимки независимы от последующих изменений исходных объектов, включая лампы', () => {
    const history = new SceneHistory();
    let before = withAddedSecondLight(stateWith({ yaw: 70, pitch: 2, zoom: 1.2, azimuth: 100, elevation: 10 }));
    before = withLightIntensity(withLightColor(before, 'primary', 'warm'), 'primary', 130);
    const after = withRotation(before, 30, 0);
    history.commit(before, after);
    // Внешний код «портит» исходные объекты после коммита — история не должна измениться.
    before.primaryLight.intensity = 10;
    before.primaryLight.color = 'cool';
    if (before.secondLight) before.secondLight.azimuth = 1;
    (before as { yaw: number }).yaw = 999;
    (before as { hasRotated: boolean }).hasRotated = true;
    const restored = history.undo(after)!;
    expect(restored.yaw).toBe(70);
    expect(restored.primaryLight).toEqual({
      enabled: true,
      intensity: 130,
      color: 'warm',
      type: 'sun',
      modifier: 'softbox',
    });
    expect(restored.secondLight?.azimuth).toBe(120);
    expect(restored.hasRotated).toBe(after.hasRotated); // hasRotated не откатывается
  });

  it('peek возвращает копию, а результат undo можно менять без влияния на стек', () => {
    const history = new SceneHistory();
    const a = createDefaultState();
    const b = withRotation(a, 10, 0);
    const c = withRotation(b, 10, 0);
    history.commit(a, b);
    history.commit(b, c);

    const peeked = history.peek()!;
    expect(peeked.yaw).toBe(b.yaw);
    peeked.yaw = 123;
    peeked.primaryLight.intensity = 10;
    expect(history.peek()!.yaw).toBe(b.yaw);
    expect(history.peek()!.primaryLight.intensity).toBe(100);

    const first = history.undo(c)!;
    first.yaw = -777;
    first.zoom = 0.55;
    first.primaryLight.enabled = false;
    const second = history.undo(c)!;
    expect(second.yaw).toBe(a.yaw);
    expect(second.zoom).toBe(a.zoom);
    expect(second.primaryLight.enabled).toBe(true);
  });

  it('clear очищает историю, после чего отменять нечего', () => {
    const history = new SceneHistory();
    const a = createDefaultState();
    const b = withRotation(a, 40, 0);
    history.commit(a, b);
    history.clear();
    expect(history.size).toBe(0);
    expect(history.canUndo).toBe(false);
    expect(history.peek()).toBeNull();
    expect(history.undo(b)).toBeNull();
  });
});

describe('свободное кадрирование и история отмены', () => {
  it('панорамирование при zoom = 1 — один шаг отмены, не трогающий ракурс и свет', () => {
    const history = new SceneHistory();
    const before = stateWith({ zoom: 1, panX: 0, panY: 0, yaw: 41, pitch: 6, azimuth: 123, elevation: 48, hasRotated: true });
    // Несколько последовательных сдвигов внутри одного жеста дают одну операцию.
    let during = before;
    for (let i = 1; i <= 5; i += 1) during = { ...during, panX: -i * 0.4, panY: i * 0.25 };
    expect(history.commit(before, during)).toBe(true);
    expect(history.size).toBe(1);
    const restored = history.undo(during)!;
    expect(restored.zoom).toBe(1);
    expect(restored.panX).toBe(0);
    expect(restored.panY).toBe(0);
    expect(restored.yaw).toBe(41);
    expect(restored.pitch).toBe(6);
    expect(restored.azimuth).toBe(123);
    expect(restored.elevation).toBe(48);
    expect(restored.primaryLight).toEqual(before.primaryLight);
    expect(restored.hasRotated).toBe(true);
    expect(history.canUndo).toBe(false);
  });

  it('упор в границу сдвига (нулевое изменение) не записывает шаг истории', () => {
    const history = new SceneHistory();
    const atEdge = stateWith({ zoom: 1, panX: 4, panY: -4 });
    const draggedFurther = { ...atEdge, panX: 4, panY: -4 };
    expect(sceneValuesEqual(atEdge, draggedFurther)).toBe(true);
    expect(history.commit(atEdge, draggedFurther)).toBe(false);
    expect(history.size).toBe(0);
    expect(history.canUndo).toBe(false);
  });

  it('«По центру» — отдельный шаг: отменяется возвратом сдвига, ракурс, масштаб и свет сохраняются', () => {
    const history = new SceneHistory();
    const initial = stateWith({ zoom: 1, panX: 0, panY: 0, yaw: 33, pitch: -4, azimuth: 200, elevation: 20 });
    const panned = { ...initial, panX: -2.25, panY: 1.5 };
    history.commit(initial, panned);
    const centered = withViewCentered(panned);
    expect(centered).not.toBe(panned);
    expect(history.commit(panned, centered)).toBe(true);
    expect(history.size).toBe(2);
    // Одна отмена возвращает именно кадрирование, сохраняя масштаб, ракурс и свет.
    const afterUndo = history.undo(centered)!;
    expect(afterUndo.panX).toBe(-2.25);
    expect(afterUndo.panY).toBe(1.5);
    expect(afterUndo.zoom).toBe(1);
    expect(afterUndo.yaw).toBe(33);
    expect(afterUndo.pitch).toBe(-4);
    expect(afterUndo.azimuth).toBe(200);
    expect(afterUndo.elevation).toBe(20);
    // Ещё одна отмена убирает исходное панорамирование.
    expect(history.undo(afterUndo)!.panX).toBe(0);
    // Повторный клик «По центру» на уже центрированном кадре — no-op без шага.
    expect(withViewCentered(centered)).toBe(centered);
    expect(history.commit(centered, withViewCentered(centered))).toBe(false);
  });

  it('«Сброс масштаба» — отдельный шаг, сохраняющий сдвиг кадра; отменяется по одному', () => {
    const history = new SceneHistory();
    const initial = stateWith({ zoom: 1, panX: 0, panY: 0, yaw: 26, pitch: -3 });
    const panned = { ...initial, zoom: 1.9, panX: 1.1, panY: -0.7 };
    history.commit(initial, panned);
    const reset = withZoomReset(panned);
    expect(reset).not.toBe(panned);
    expect(history.commit(panned, reset)).toBe(true);
    expect(history.size).toBe(2);
    const afterUndo = history.undo(reset)!;
    expect(afterUndo.zoom).toBe(1.9);
    expect(afterUndo.panX).toBe(1.1);
    expect(afterUndo.panY).toBe(-0.7);
    expect(afterUndo.yaw).toBe(26);
    // Сброс масштаба при уже единичном масштабе ничего не пишет.
    expect(withZoomReset(reset)).toBe(reset);
    expect(history.commit(reset, withZoomReset(reset))).toBe(false);
    // После отмены сброса масштаба pan всё ещё на месте — кадр не «прыгает» в центр.
    expect(afterUndo.zoom).toBe(1.9);
    const beforePan = history.undo(afterUndo)!;
    expect(beforePan.zoom).toBe(1);
    expect(beforePan.panX).toBe(0);
  });

  it('уменьшение масштаба не стирает сдвиг и не создаёт лишних шагов', () => {
    const history = new SceneHistory();
    const zoomed = stateWith({ zoom: 1.9, panX: 2, panY: -1 });
    const shrunk = withZoomFactor(zoomed, 0.55 / 1.9);
    expect(shrunk.zoom).toBeCloseTo(0.55, 9);
    expect(shrunk.panX).toBe(2);
    expect(shrunk.panY).toBe(-1);
    history.commit(zoomed, shrunk);
    const restored = history.undo(shrunk)!;
    expect(restored.zoom).toBe(1.9);
    expect(restored.panX).toBe(2);
    expect(restored.panY).toBe(-1);
  });
});
