import { describe, expect, it } from 'vitest';
import {
  DRAG_PITCH_DEG_PER_PX,
  DRAG_YAW_DEG_PER_PX,
  GestureTracker,
  WHEEL_ZOOM_SPEED,
  pointerIntent,
  wheelZoomFactor,
  type GestureEffect,
} from '../src/gestures';
import { LIMITS, createDefaultState, withRotation, withZoomFactor } from '../src/state';

function collect(tracker: GestureTracker, id: number, x: number, y: number): GestureEffect[] {
  const effect = tracker.move(id, x, y);
  return effect ? [effect] : [];
}

describe('жест одним пальцем: поворот головы', () => {
  it('первый сдвиг превращается в смещение указателя в пикселях', () => {
    const tracker = new GestureTracker();
    tracker.down(1, 100, 100);
    expect(tracker.activeMode).toBe('rotate');
    expect(collect(tracker, 1, 110, 92)).toEqual([{ type: 'rotate', dx: 10, dy: -8 }]);
    expect(collect(tracker, 1, 110, 92)).toEqual([]);
  });

  it('несколько шагов дают сумму сдвигов без потери пикселей', () => {
    const tracker = new GestureTracker();
    tracker.down(1, 0, 0);
    let dx = 0;
    let dy = 0;
    for (const [x, y] of [
      [5, 2],
      [17, -4],
      [30, -4],
      [31, 10],
    ]) {
      const effects = collect(tracker, 1, x, y);
      if (effects[0]?.type === 'rotate') {
        dx += effects[0].dx;
        dy += effects[0].dy;
      }
    }
    expect(dx).toBe(31);
    expect(dy).toBe(10);
  });

  it('горизонтальный сдвиг вправо увеличивает yaw, сдвиг вниз увеличивает наклон', () => {
    const state = createDefaultState();
    const next = withRotation(state, 40 * DRAG_YAW_DEG_PER_PX, 10 * DRAG_PITCH_DEG_PER_PX);
    expect(next.yaw).toBeCloseTo(26 + 40 * DRAG_YAW_DEG_PER_PX, 9);
    expect(next.pitch).toBeCloseTo(-3 + 10 * DRAG_PITCH_DEG_PER_PX, 9);
    expect(next.zoom).toBe(1);
    expect(next.azimuth).toBe(state.azimuth);
    expect(next.elevation).toBe(state.elevation);
  });

  it('поворот не меняет масштаб, свет и камеру (поля камеры отсутствуют в состоянии)', () => {
    const state = createDefaultState();
    const next = withRotation(state, -120, 45);
    expect(next.zoom).toBe(state.zoom);
    expect(next.azimuth).toBe(state.azimuth);
    expect(next.elevation).toBe(state.elevation);
  });

  it('события неизвестного или уже поднятого указателя игнорируются', () => {
    const tracker = new GestureTracker();
    expect(tracker.move(7, 10, 10)).toBeNull();
    tracker.down(1, 0, 0);
    expect(tracker.move(7, 10, 10)).toBeNull();
    tracker.up(1);
    expect(tracker.move(1, 50, 50)).toBeNull();
    expect(tracker.pointerCount).toBe(0);
  });
});

describe('жест двумя пальцами: масштаб без вращения', () => {
  it('постановка второго пальца не даёт ни поворота, ни масштаба', () => {
    const tracker = new GestureTracker();
    tracker.down(1, 100, 100);
    tracker.down(2, 200, 100);
    expect(tracker.activeMode).toBe('pinch');
    expect(collect(tracker, 2, 200, 100)).toEqual([]);
    expect(collect(tracker, 1, 100, 100)).toEqual([]);
  });

  it('разведение пальцев даёт коэффициент больше 1, сведение — меньше 1', () => {
    const tracker = new GestureTracker();
    tracker.down(1, 100, 100);
    tracker.down(2, 200, 100);
    expect(collect(tracker, 2, 250, 100)).toEqual([
      { type: 'pinch', zoomFactor: 1.5, dx: 25, dy: 0, midX: 175, midY: 100, distance: 150 },
    ]);
    // После первого шага дистанция пальцев 150 px; сведение первого пальца до 50 даёт 200 / 150.
    expect(collect(tracker, 1, 50, 100)).toEqual([
      { type: 'pinch', zoomFactor: 4 / 3, dx: -25, dy: 0, midX: 150, midY: 100, distance: 200 },
    ]);
  });

  it('два пальца, сдвинутые вместе без изменения расстояния, дают перемещение кадра', () => {
    const tracker = new GestureTracker();
    tracker.down(1, 100, 100);
    tracker.down(2, 200, 100);
    // Указатели приходят по одному: первый сдвиг чуть меняет расстояние,
    // второй возвращает его обратно — в сумме масштаб прежний, кадр сдвинут на 20 px.
    const first = collect(tracker, 1, 120, 100);
    const second = collect(tracker, 2, 220, 100);
    expect(first).toEqual([
      { type: 'pinch', zoomFactor: 0.8, dx: 10, dy: 0, midX: 160, midY: 100, distance: 80 },
    ]);
    expect(second).toEqual([
      { type: 'pinch', zoomFactor: 1.25, dx: 10, dy: 0, midX: 170, midY: 100, distance: 100 },
    ]);
    const firstEffect = first[0];
    const secondEffect = second[0];
    if (firstEffect?.type === 'pinch' && secondEffect?.type === 'pinch') {
      expect(firstEffect.zoomFactor * secondEffect.zoomFactor).toBeCloseTo(1, 12);
      expect(firstEffect.dx + secondEffect.dx).toBe(20);
    }
  });

  it('во время pinch никогда не выдаётся эффект rotate', () => {
    const tracker = new GestureTracker();
    tracker.down(1, 300, 400);
    tracker.down(2, 420, 400);
    const moves: Array<[number, number, number]> = [
      [1, 280, 460],
      [2, 500, 300],
      [1, 250, 100],
      [2, 520, 520],
    ];
    for (const [id, x, y] of moves) {
      const effects = collect(tracker, id, x, y);
      expect(effects.every((effect) => effect.type === 'pinch')).toBe(true);
    }
  });

  it('pinch масштабирует сцену, не меняя поворот и свет', () => {
    const tracker = new GestureTracker();
    let state = createDefaultState();
    tracker.down(1, 100, 100);
    tracker.down(2, 200, 100);
    const effect = tracker.move(2, 300, 100);
    expect(effect?.type).toBe('pinch');
    if (effect?.type === 'pinch') state = withZoomFactor(state, effect.zoomFactor);
    expect(state.zoom).toBeCloseTo(2 > LIMITS.zoomMax ? LIMITS.zoomMax : 2, 9);
    expect(state.yaw).toBe(26);
    expect(state.pitch).toBe(-3);
    expect(state.azimuth).toBe(322);
    expect(state.elevation).toBe(36);
  });

  it('снятие одного пальца не даёт скачка: оставшийся продолжает с новой точки', () => {
    const tracker = new GestureTracker();
    tracker.down(1, 100, 100);
    tracker.down(2, 200, 100);
    collect(tracker, 2, 260, 100);
    tracker.up(2);
    expect(tracker.pointerCount).toBe(1);
    expect(tracker.activeMode).toBe('rotate');
    // Первый палец остался на (100,100); его сдвиг на 5 px — ровно 5 px, а не 165.
    expect(collect(tracker, 1, 105, 100)).toEqual([{ type: 'rotate', dx: 5, dy: 0 }]);
    tracker.up(1);
    expect(tracker.pointerCount).toBe(0);
    expect(tracker.move(1, 130, 100)).toBeNull();
  });

  it('третий палец не ломает базовые точки; после его снятия pinch продолжается', () => {
    const tracker = new GestureTracker();
    tracker.down(1, 0, 0);
    tracker.down(2, 100, 0);
    tracker.down(3, 200, 0);
    expect(tracker.activeMode).toBe('multi');
    expect(collect(tracker, 1, 50, 50)).toEqual([]);
    expect(collect(tracker, 3, 250, 50)).toEqual([]);
    tracker.up(3);
    expect(tracker.activeMode).toBe('pinch');
    // База пересчитана по текущим позициям пальцев 1 (50,50) и 2 (100,0): дистанция ≈ 70.71.
    const effects = collect(tracker, 2, 100 + 50, 0);
    expect(effects).toHaveLength(1);
    expect(effects[0]?.type).toBe('pinch');
    if (effects[0]?.type === 'pinch') {
      // Было 70.71 px, стало 111.80 px → коэффициент 1.5811.
      expect(effects[0].zoomFactor).toBeCloseTo(Math.hypot(100, 50) / Math.hypot(50, 50), 9);
      expect(effects[0].zoomFactor).toBeCloseTo(1.5811, 3);
    }
  });

  it('пальцы, поставленные в одну точку, не дают бесконечного масштаба', () => {
    const tracker = new GestureTracker();
    tracker.down(1, 100, 100);
    tracker.down(2, 100, 100);
    expect(collect(tracker, 2, 150, 100)).toEqual([]);
    expect(collect(tracker, 2, 200, 100)).toEqual([
      { type: 'pinch', zoomFactor: 2, dx: 25, dy: 0, midX: 150, midY: 100, distance: 100 },
    ]);
  });

  it('правая кнопка мыши (явное намерение pan) двигает кадр, а не вращает голову', () => {
    const tracker = new GestureTracker();
    tracker.down(1, 100, 100, 'pan');
    expect(tracker.activeMode).toBe('pan');
    expect(collect(tracker, 1, 85, 120)).toEqual([{ type: 'pan', dx: -15, dy: 20 }]);
    expect(collect(tracker, 1, 85, 120)).toEqual([]);
    tracker.up(1);
    expect(tracker.activeMode).toBe('idle');
  });

  it('reset очищает указатели (например, после сворачивания вкладки)', () => {
    const tracker = new GestureTracker();
    tracker.down(1, 0, 0);
    tracker.down(2, 100, 0);
    tracker.reset();
    expect(tracker.pointerCount).toBe(0);
    expect(tracker.activeMode).toBe('idle');
    expect(collect(tracker, 2, 300, 0)).toEqual([]);
  });

  it('повторный down с тем же идентификатором не сбрасывает базу', () => {
    const tracker = new GestureTracker();
    tracker.down(1, 0, 0);
    tracker.down(1, 80, 80);
    expect(collect(tracker, 1, 10, 0)).toEqual([{ type: 'rotate', dx: 10, dy: 0 }]);
  });

  it('новое основное касание сбрасывает зависшие указатели прошлого жеста', () => {
    const tracker = new GestureTracker();
    // Первая серия: два пальца остались в трекере, будто Safari не прислал конец.
    expect(tracker.down(1, 100, 100, 'rotate', true)).toBe('started');
    expect(tracker.down(2, 200, 100)).toBe('started');
    expect(tracker.activeMode).toBe('pinch');
    // Палец снова коснулся экрана как первый в новой серии.
    expect(tracker.down(3, 300, 300, 'rotate', true)).toBe('restarted');
    expect(tracker.pointerCount).toBe(1);
    expect(tracker.activeMode).toBe('rotate');
    expect(tracker.has(1)).toBe(false);
    expect(tracker.has(2)).toBe(false);
    // Старые указатели больше не двигают голову, новый — двигает.
    expect(collect(tracker, 1, 500, 500)).toEqual([]);
    expect(collect(tracker, 3, 315, 292)).toEqual([{ type: 'rotate', dx: 15, dy: -8 }]);
  });

  it('повторный down без признака основного касания игнорируется', () => {
    const tracker = new GestureTracker();
    expect(tracker.down(1, 10, 20, 'rotate', true)).toBe('started');
    expect(tracker.down(1, 90, 90)).toBe('ignored');
    expect(collect(tracker, 1, 14, 20)).toEqual([{ type: 'rotate', dx: 4, dy: 0 }]);
  });
});

describe('колесо мыши на компьютере', () => {
  it('прокрутка вверх приближает, вниз — отдаляет', () => {
    expect(wheelZoomFactor(-100)).toBeGreaterThan(1);
    expect(wheelZoomFactor(100)).toBeLessThan(1);
    expect(wheelZoomFactor(0)).toBe(1);
  });

  it('коэффициент симметричен для противоположных прокруток', () => {
    expect(wheelZoomFactor(-120) * wheelZoomFactor(120)).toBeCloseTo(1, 9);
  });

  it('учитывает единицы deltaMode и ограничивает слишком большой шаг', () => {
    expect(wheelZoomFactor(-1, 1)).toBeGreaterThan(wheelZoomFactor(-1, 0));
    expect(wheelZoomFactor(-1, 2)).toBeGreaterThan(wheelZoomFactor(-1, 1));
    expect(wheelZoomFactor(-1, 1)).toBeCloseTo(Math.exp(16 * WHEEL_ZOOM_SPEED), 9);
    expect(wheelZoomFactor(-1_000_000)).toBeCloseTo(Math.exp(600 * WHEEL_ZOOM_SPEED), 9);
    expect(wheelZoomFactor(1_000_000)).toBeCloseTo(Math.exp(-600 * WHEEL_ZOOM_SPEED), 9);
  });

  it('нечисловые значения не меняют масштаб', () => {
    expect(wheelZoomFactor(Number.NaN)).toBe(1);
    expect(wheelZoomFactor(0, 99)).toBe(1);
  });

  it('wheel и pinch не меняют поворот головы', () => {
    let state = createDefaultState();
    state = withZoomFactor(state, wheelZoomFactor(-240));
    expect(state.zoom).toBeGreaterThan(1);
    expect(state.yaw).toBe(26);
    expect(state.pitch).toBe(-3);
  });
});

describe('намерение указателя: вращение, перемещение кадра и Пробел + ЛКМ', () => {
  it('мышь: ЛКМ вращает, ПКМ и СКМ перемещают кадр при любом модификаторе', () => {
    expect(pointerIntent('mouse', 0, false)).toBe('rotate');
    expect(pointerIntent('mouse', 0, true)).toBe('pan');
    expect(pointerIntent('mouse', 1, false)).toBe('pan');
    expect(pointerIntent('mouse', 1, true)).toBe('pan');
    expect(pointerIntent('mouse', 2, false)).toBe('pan');
    expect(pointerIntent('mouse', 2, true)).toBe('pan');
    // Боковые кнопки мыши камеру не трогают.
    expect(pointerIntent('mouse', 3, false)).toBeNull();
    expect(pointerIntent('mouse', 4, true)).toBeNull();
  });

  it('касание, перо и стилус всегда начинают с вращения: Пробел на них не влияет', () => {
    expect(pointerIntent('touch', 0, false)).toBe('rotate');
    expect(pointerIntent('touch', 0, true)).toBe('rotate');
    expect(pointerIntent('pen', 0, true)).toBe('rotate');
    expect(pointerIntent('pen', 5, true)).toBe('rotate');
  });

  it('намерение фиксируется при нажатии: отпущенный посреди жеста Пробел не превращает pan в rotate', () => {
    let modifierActive = true;
    const intent = pointerIntent('mouse', 0, modifierActive);
    expect(intent).toBe('pan');
    const tracker = new GestureTracker();
    tracker.down(1, 100, 100, intent!);
    modifierActive = false;
    expect(collect(tracker, 1, 80, 110)).toEqual([{ type: 'pan', dx: -20, dy: 10 }]);
    // Следующее нажатие без модификатора снова вращает.
    const nextIntent = pointerIntent('mouse', 0, modifierActive);
    expect(nextIntent).toBe('rotate');
    tracker.up(1);
    tracker.down(2, 100, 100, nextIntent!);
    expect(collect(tracker, 2, 110, 100)).toEqual([{ type: 'rotate', dx: 10, dy: 0 }]);
  });

  it('Пробел + ЛКМ на мыши эквивалентен перемещению: жест не меняет масштаб и не вращает модель', () => {
    const tracker = new GestureTracker();
    tracker.down(7, 200, 200, pointerIntent('mouse', 0, true)!);
    expect(tracker.activeMode).toBe('pan');
    expect(collect(tracker, 7, 140, 260)).toEqual([{ type: 'pan', dx: -60, dy: 60 }]);
    tracker.up(7);
    expect(tracker.activeMode).toBe('idle');
  });
});
