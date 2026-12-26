import { describe, expect, it } from 'vitest';
import {
  SNAP_DIRECTION_COUNT,
  SNAP_HOLD_MS,
  SNAP_JITTER_PX,
  SNAP_MIN_PX,
  SNAP_STEP_DEG,
  SNAP_TIMER_LATE_MS,
  SIGHTING_EVENT_TIME_MAX_LAG_MS,
  SightingHoldDetector,
  isHoldTimerTrusted,
  resolveSnapActive,
  screenAngleDeg,
  sightingAxisLabel,
  sightingEventTime,
  sightingSnapSource,
  snapSightingPoint,
} from '../src/sighting';

const A = { x: 120, y: 240 };

function polar(origin: { x: number; y: number }, angleDeg: number, radius: number) {
  const radians = (angleDeg * Math.PI) / 180;
  return { x: origin.x + Math.cos(radians) * radius, y: origin.y + Math.sin(radians) * radius };
}

function normalizeDeg(value: number): number {
  return ((value % 360) + 360) % 360;
}

describe('пороги фиксации углов', () => {
  it('шаг 45°, восемь направлений, удержание 0,5 с, допуск дрожания 6 px, порог луча 8 px и допуск опоздания таймера 200 мс', () => {
    expect(SNAP_STEP_DEG).toBe(45);
    expect(SNAP_DIRECTION_COUNT).toBe(8);
    expect(SNAP_HOLD_MS).toBe(500);
    expect(SNAP_JITTER_PX).toBe(6);
    expect(SNAP_MIN_PX).toBe(8);
    expect(SNAP_TIMER_LATE_MS).toBe(200);
  });
});

describe('snapSightingPoint: привязка к ближайшему лучу с шагом 45°', () => {
  it('все восемь направлений: якорь неподвижен, конец лежит на луче, угол кратен 45°', () => {
    for (let index = 0; index < SNAP_DIRECTION_COUNT; index += 1) {
      const target = index * SNAP_STEP_DEG;
      // Сырьё смещено от точного луча на ±15° (внутри половины шага 22,5°).
      const offset = index % 2 === 0 ? 15 : -15;
      const raw = polar(A, target + offset, 140);
      const snapped = snapSightingPoint(A, raw);
      expect(snapped).not.toBeNull();
      if (!snapped) continue;
      expect({ x: snapped.x, y: snapped.y }).not.toBe(A);
      // Начальная точка не участвует в результате и остаётся прежней.
      expect(A).toEqual({ x: 120, y: 240 });
      const angle = screenAngleDeg(A, snapped);
      expect(Math.min(Math.abs(normalizeDeg(angle - target)), 360 - Math.abs(normalizeDeg(angle - target)))).toBeLessThan(1e-9);
      // Длина — проекция сырого вектора на луч: 140·cos(15°).
      const length = Math.hypot(snapped.x - A.x, snapped.y - A.y);
      expect(length).toBeCloseTo(140 * Math.cos((15 * Math.PI) / 180), 9);
      // Перпендикулярная лучу составляющая сырого вектора отброшена.
      const dir = { x: Math.cos((target * Math.PI) / 180), y: Math.sin((target * Math.PI) / 180) };
      const cross = (raw.x - A.x) * dir.y - (raw.y - A.y) * dir.x;
      const snappedCross = (snapped.x - A.x) * dir.y - (snapped.y - A.y) * dir.x;
      expect(Math.abs(cross)).toBeGreaterThan(1);
      expect(Math.abs(snappedCross)).toBeLessThan(1e-9);
    }
  });

  it('горизонталь, вертикаль и диагонали: точные направления дают ожидаемые координаты', () => {
    expect(snapSightingPoint(A, { x: A.x + 50, y: A.y - 20 })).toEqual({ x: A.x + 50, y: A.y });
    expect(snapSightingPoint(A, { x: A.x - 50, y: A.y + 9 })).toEqual({ x: A.x - 50, y: A.y });
    const down = snapSightingPoint(A, { x: A.x + 12, y: A.y + 80 });
    expect(down?.x).toBeCloseTo(A.x, 9);
    expect(down?.y).toBeCloseTo(A.y + 80, 9);
    const up = snapSightingPoint(A, { x: A.x - 7, y: A.y - 60 });
    expect(up?.x).toBeCloseTo(A.x, 9);
    expect(up?.y).toBeCloseTo(A.y - 60, 9);
    const diagonal = snapSightingPoint(A, { x: A.x + 60, y: A.y + 80 });
    expect(diagonal?.x).toBeCloseTo(A.x + 70, 9);
    expect(diagonal?.y).toBeCloseTo(A.y + 70, 9);
    const antiDiagonal = snapSightingPoint(A, { x: A.x + 80, y: A.y - 60 });
    expect(antiDiagonal?.x).toBeCloseTo(A.x + 70, 9);
    expect(antiDiagonal?.y).toBeCloseTo(A.y - 70, 9);
  });

  it('длина свободно регулируется вдоль зафиксированного луча, направление не меняется', () => {
    // Углы около 90° (отклонение ≤ 10°): ближайший луч — вертикаль вниз.
    const short = snapSightingPoint(A, { x: A.x + 10, y: A.y + 40 });
    const long = snapSightingPoint(A, { x: A.x - 12, y: A.y + 240 });
    expect(short?.x).toBeCloseTo(A.x, 9);
    expect(short?.y).toBeCloseTo(A.y + 40, 9);
    expect(long?.x).toBeCloseTo(A.x, 9);
    expect(long?.y).toBeCloseTo(A.y + 240, 9);
    // Оба конца лежат на одной вертикали x = A.x (та же зафиксированная ось).
    expect((short?.x ?? Number.NaN) - (long?.x ?? Number.NaN)).toBeCloseTo(0, 9);
  });

  it('переключение между соседними направлениями на границе половины шага (22,5°)', () => {
    const below = snapSightingPoint(A, polar(A, 22.4, 100));
    const above = snapSightingPoint(A, polar(A, 22.6, 100));
    expect(screenAngleDeg(A, below as { x: number; y: number })).toBeCloseTo(0, 6);
    expect(screenAngleDeg(A, above as { x: number; y: number })).toBeCloseTo(45, 6);
    // Нижняя полуплоскость и отрицательные экранные углы (ось Y вниз).
    expect(screenAngleDeg(A, snapSightingPoint(A, polar(A, -10, 90)) as { x: number; y: number })).toBeCloseTo(0, 9);
    expect(screenAngleDeg(A, snapSightingPoint(A, polar(A, 190, 90)) as { x: number; y: number })).toBeCloseTo(180, 9);
    expect(screenAngleDeg(A, snapSightingPoint(A, polar(A, 303, 90)) as { x: number; y: number })).toBeCloseTo(315, 9);
  });

  it('луч короче SNAP_MIN_PX (тап, дрожание, нулевая длина) не привязывается → null', () => {
    expect(snapSightingPoint(A, { ...A })).toBeNull();
    expect(snapSightingPoint(A, { x: A.x + SNAP_MIN_PX - 0.01, y: A.y })).toBeNull();
    expect(snapSightingPoint(A, { x: A.x + 4, y: A.y + 4 })).toBeNull();
    expect(snapSightingPoint(A, { x: A.x + 5, y: A.y + 5 })).toBeNull();
    // Ровно на пороге привязка уже работает.
    expect(snapSightingPoint(A, { x: A.x + SNAP_MIN_PX, y: A.y })).toEqual({ x: A.x + SNAP_MIN_PX, y: A.y });
    expect(snapSightingPoint(A, { x: A.x + SNAP_MIN_PX - 0.01, y: A.y + 0.05 })).toBeNull();
  });

  it('нечисловые координаты → null', () => {
    expect(snapSightingPoint(A, { x: Number.NaN, y: 10 })).toBeNull();
    expect(snapSightingPoint({ x: Infinity, y: 0 }, { x: 10, y: 10 })).toBeNull();
  });
});

describe('sightingAxisLabel и screenAngleDeg: подписи осей', () => {
  it('строго горизонтальные направления (0°, 180°) → «Горизонталь»', () => {
    for (const angle of [0, 180, -180, 360, 540]) {
      expect(sightingAxisLabel(angle)).toBe('Горизонталь');
    }
  });

  it('строго вертикальные направления (90°, 270°) → «Вертикаль»', () => {
    for (const angle of [90, 270, -90, 450]) {
      expect(sightingAxisLabel(angle)).toBe('Вертикаль');
    }
  });

  it('диагонали 45/135/225/315 и произвольные углы → null', () => {
    for (const angle of [45, 135, 225, 315, -45, 22.5, 89.9, 90.1, 179.5, 10, -30]) {
      expect(sightingAxisLabel(angle)).toBeNull();
    }
    expect(sightingAxisLabel(Number.NaN)).toBeNull();
    expect(sightingAxisLabel(Infinity)).toBeNull();
  });

  it('подпись по фактически зафиксированной линии: оси получают подпись, диагональ — нет', () => {
    const axes = [0, 45, 90, 135, 180, 225, 270, 315].map((angle) => {
      const snapped = snapSightingPoint(A, polar(A, angle + 8, 120));
      expect(snapped).not.toBeNull();
      return sightingAxisLabel(screenAngleDeg(A, snapped as { x: number; y: number }));
    });
    expect(axes).toEqual([
      'Горизонталь',
      null,
      'Вертикаль',
      null,
      'Горизонталь',
      null,
      'Вертикаль',
      null,
    ]);
  });

  it('screenAngleDeg нормализует угол в [0, 360)', () => {
    expect(screenAngleDeg(A, { x: A.x + 1, y: A.y })).toBe(0);
    expect(screenAngleDeg(A, { x: A.x, y: A.y + 1 })).toBe(90);
    expect(screenAngleDeg(A, { x: A.x - 1, y: A.y })).toBe(180);
    expect(screenAngleDeg(A, { x: A.x, y: A.y - 1 })).toBe(270);
    expect(screenAngleDeg(A, { x: A.x - 1, y: A.y - 1 })).toBeCloseTo(225, 9);
  });
});

describe('resolveSnapActive и sightingSnapSource: источники фиксации', () => {
  it('без магнита, Shift и удержания линия свободная', () => {
    expect(resolveSnapActive({ magnet: false, shift: false, holdEngaged: false })).toBe(false);
    expect(sightingSnapSource({ magnet: false, shift: false, holdEngaged: false })).toBeNull();
  });

  it('любой из источников включает фиксацию', () => {
    expect(resolveSnapActive({ magnet: true, shift: false, holdEngaged: false })).toBe(true);
    expect(resolveSnapActive({ magnet: false, shift: true, holdEngaged: false })).toBe(true);
    expect(resolveSnapActive({ magnet: false, shift: false, holdEngaged: true })).toBe(true);
    expect(resolveSnapActive({ magnet: true, shift: true, holdEngaged: true })).toBe(true);
  });

  it('приоритет источника: магнит важнее Shift, Shift важнее удержания', () => {
    expect(sightingSnapSource({ magnet: true, shift: true, holdEngaged: true })).toBe('magnet');
    expect(sightingSnapSource({ magnet: false, shift: true, holdEngaged: true })).toBe('shift');
    expect(sightingSnapSource({ magnet: false, shift: false, holdEngaged: true })).toBe('hold');
    expect(sightingSnapSource({ magnet: true, shift: false, holdEngaged: false })).toBe('magnet');
    expect(sightingSnapSource({ magnet: false, shift: true, holdEngaged: false })).toBe('shift');
  });
});

describe('SightingHoldDetector: длительное удержание (QuickShape)', () => {
  it('до начала и после reset не отслеживает и не срабатывает', () => {
    const detector = new SightingHoldDetector();
    expect(detector.tracking).toBe(false);
    expect(detector.engaged).toBe(false);
    expect(detector.deadlineMs).toBeNull();
    expect(detector.remainingMs(0)).toBeNull();
    expect(detector.tick(10_000)).toBe(false);
    expect(detector.update({ x: 0, y: 0 }, 10_000)).toBe(false);
  });

  it('покой в пределах допуска включает фиксацию ровно через 500 мс', () => {
    const detector = new SightingHoldDetector();
    detector.start({ x: 100, y: 100 }, 1000);
    expect(detector.tracking).toBe(true);
    expect(detector.deadlineMs).toBe(1500);
    expect(detector.remainingMs(1000)).toBe(500);
    expect(detector.tick(1499)).toBe(false);
    expect(detector.engaged).toBe(false);
    expect(detector.remainingMs(1250)).toBe(250);
    expect(detector.tick(1500)).toBe(true);
    expect(detector.engaged).toBe(true);
    expect(detector.deadlineMs).toBeNull();
    expect(detector.remainingMs(1500)).toBe(0);
    // После срабатывания фиксация липкая до отпускания.
    expect(detector.update({ x: 900, y: 900 }, 1600)).toBe(true);
    expect(detector.tick(99_999)).toBe(true);
    detector.reset();
    expect(detector.engaged).toBe(false);
    expect(detector.tracking).toBe(false);
  });

  it('дрожание ≤ 6 px не сбрасывает окно: срабатывание через 500 мс от исходной опоры', () => {
    const detector = new SightingHoldDetector(500, 6);
    detector.start({ x: 0, y: 0 }, 0);
    // Движения по кругу радиусом 5.9 px в разные стороны — каждое дальше 5 px от предыдущего,
    // но от опоры (0,0) не дальше допуска 6 px.
    const shakes = [
      { t: 100, p: { x: 5.9, y: 0 } },
      { t: 200, p: { x: -5.9, y: 0 } },
      { t: 300, p: { x: 0, y: 5.9 } },
      { t: 400, p: { x: 0, y: -5.9 } },
      { t: 499, p: { x: 4.2, y: 4.2 } },
    ];
    for (const shake of shakes) {
      expect(detector.update(shake.p, shake.t)).toBe(false);
      expect(detector.deadlineMs).toBe(500);
    }
    expect(detector.tick(500)).toBe(true);
    expect(detector.engaged).toBe(true);
  });

  it('выход за допуск переносит опору и заново запускает окно 500 мс', () => {
    const detector = new SightingHoldDetector(500, 6);
    detector.start({ x: 0, y: 0 }, 0);
    // 3 px от опоры на 300-й мс — ещё в допуске, окно не сдвинулось.
    expect(detector.update({ x: 3, y: 0 }, 300)).toBe(false);
    expect(detector.deadlineMs).toBe(500);
    // 6.5 px от опоры на 400-й мс — выход за допуск: новая опора (6.5, 0), дедлайн 900.
    expect(detector.update({ x: 6.5, y: 0 }, 400)).toBe(false);
    expect(detector.deadlineMs).toBe(900);
    expect(detector.tick(899)).toBe(false);
    expect(detector.tick(899.9)).toBe(false);
    expect(detector.tick(900)).toBe(true);
  });

  it('много мелких движений с большим суммарным смещением от опоры не накапливают 500 мс', () => {
    const detector = new SightingHoldDetector(500, 6);
    detector.start({ x: 0, y: 0 }, 0);
    // Медленное непрерывное ведение: шаг 2 px каждые 40 мс, каждое отдельное
    // смещение между событиями ≤ 6 px, но от опоры окна указатель уходит > 6 px,
    // поэтому опора переносится и окно стартует заново — фиксация не включается.
    let engaged = false;
    for (let step = 1; step <= 40; step += 1) {
      const result = detector.update({ x: step * 2, y: 0 }, step * 40);
      expect(result).toBe(false);
      if (result) engaged = true;
      // До 500 мс после последнего переноса опоры всегда остаётся запас.
      expect(detector.remainingMs(step * 40)).toBeGreaterThan(0);
    }
    expect(engaged).toBe(false);
    expect(detector.engaged).toBe(false);
    // Дошли до x = 80 за 1600 мс, но окно покоя всё ещё не набрано.
    expect(detector.tick(1600)).toBe(false);
    // Остановка в последней точке (80, 0): опора была перенесена на шаге x=80
    // в момент 1600 мс, значит фиксация наступит в 2100 мс.
    expect(detector.deadlineMs).toBe(2100);
    expect(detector.tick(2099)).toBe(false);
    expect(detector.tick(2100)).toBe(true);
  });

  it('мелкие шаги туда-обратно в пределах допуска от опоры — удержание срабатывает', () => {
    const detector = new SightingHoldDetector(500, 6);
    detector.start({ x: 0, y: 0 }, 0);
    // Каждый шаг — 4 px (и вперёд, и назад), суммарное смещение от опоры 0.
    expect(detector.update({ x: 4, y: 0 }, 100)).toBe(false);
    expect(detector.update({ x: 0, y: 0 }, 200)).toBe(false);
    expect(detector.update({ x: 4, y: 0 }, 300)).toBe(false);
    expect(detector.update({ x: 0, y: 0 }, 400)).toBe(false);
    expect(detector.tick(499)).toBe(false);
    expect(detector.tick(500)).toBe(true);
  });

  it('движение вдоль луча (длина меняется) после срабатывания не снимает фиксацию', () => {
    const detector = new SightingHoldDetector();
    detector.start({ x: 50, y: 50 }, 0);
    expect(detector.tick(500)).toBe(true);
    expect(detector.update({ x: 50, y: 300 }, 600)).toBe(true);
    expect(detector.update({ x: 50, y: 20 }, 700)).toBe(true);
    expect(detector.engaged).toBe(true);
  });

  it('параметры по умолчанию совпадают с константами, кастомные пороги работают', () => {
    const custom = new SightingHoldDetector(200, 2);
    custom.start({ x: 0, y: 0 }, 50);
    expect(custom.update({ x: 2, y: 0 }, 200)).toBe(false);
    expect(custom.deadlineMs).toBe(250);
    expect(custom.tick(249)).toBe(false);
    expect(custom.tick(250)).toBe(true);
    // Выход за 2 px сбрасывает окно.
    const strict = new SightingHoldDetector(200, 2);
    strict.start({ x: 0, y: 0 }, 0);
    expect(strict.update({ x: 2.5, y: 0 }, 150)).toBe(false);
    expect(strict.deadlineMs).toBe(350);
  });
});

describe('SightingHoldDetector: защита от задержек обработки событий (processing stall)', () => {
  it('таймер, сработавший до обработки очереди движения, не делает фиксацию липкой: запоздавшие события со временем раньше дедлайна снимают её', () => {
    const detector = new SightingHoldDetector(500, 6);
    detector.start({ x: 0, y: 0 }, 0);
    // main thread занят: таймер сработал на 800-й мс, первое движение ещё в очереди.
    expect(detector.tick(800)).toBe(true);
    expect(detector.engaged).toBe(true);
    // Первое запоздавшее событие возникло на 18-й мс и ушло дальше допуска:
    // фиксация снимается, опора переносится в точку события, окно — с 18 мс.
    expect(detector.update({ x: 20, y: 5 }, 18)).toBe(false);
    expect(detector.engaged).toBe(false);
    expect(detector.windowStart).toBe(18);
    expect(detector.deadlineMs).toBe(518);
    // Остальные события быстрого штриха (36…108 мс) датированы реальным
    // временем возникновения: каждое дальше 6 px от опоры, окно не копится.
    for (let i = 2; i <= 6; i += 1) {
      expect(detector.update({ x: 20 * i, y: 5 * i }, 18 * i)).toBe(false);
      expect(detector.engaged).toBe(false);
    }
  });

  it('быстрый штрих пальцем (6 движений за 108 мс, отпускание на 128 мс), обработанный с опозданием 800 мс, остаётся свободным', () => {
    const detector = new SightingHoldDetector();
    detector.start({ x: 0, y: 0 }, 0);
    // Таймер успел зафиксировать линию до обработки первого движения.
    expect(detector.tick(800)).toBe(true);
    for (let i = 1; i <= 6; i += 1) {
      expect(detector.update({ x: 15 * i, y: 9 * i }, 18 * i)).toBe(false);
    }
    // pointerup приходит сдвинутым дальше допуска и со временем 128 мс.
    expect(detector.update({ x: 100, y: 60 }, 128)).toBe(false);
    expect(detector.engaged).toBe(false);
    expect(detector.windowStart).toBe(128);
    expect(detector.deadlineMs).toBe(628);
  });

  it('запоздавшее событие со временем на дедлайне или позже фиксацию сохраняет: палец действительно покоился 500 мс', () => {
    const detector = new SightingHoldDetector(500, 6);
    detector.start({ x: 0, y: 0 }, 0);
    expect(detector.tick(800)).toBe(true);
    // Движение ровно на дедлайне (500 мс) — уже ведение вдоль луча.
    expect(detector.update({ x: 0, y: 200 }, 500)).toBe(true);
    expect(detector.update({ x: 300, y: 10 }, 600)).toBe(true);
    expect(detector.engaged).toBe(true);
    // И даже «пустой» tick после этого не снимает фиксацию.
    expect(detector.tick(5000)).toBe(true);
  });

  it('запоздавшее событие со временем раньше дедлайна снимает фиксацию, даже если оно в пределах допуска (дрожание или отпускание до конца окна)', () => {
    const detector = new SightingHoldDetector(500, 6);
    detector.start({ x: 0, y: 0 }, 0);
    expect(detector.tick(800)).toBe(true);
    // Дрожание на 450-й мс: к этому моменту окно 500 мс ещё не завершилось,
    // значит, фиксация, выставленная таймером задним числом, преждевременна.
    expect(detector.update({ x: 4, y: 2 }, 450)).toBe(false);
    expect(detector.engaged).toBe(false);
    expect(detector.windowStart).toBe(0);
    expect(detector.deadlineMs).toBe(500);
    // Указатель остался в допуске и на 500-й мс — окно честно завершается.
    expect(detector.update({ x: 4, y: 2 }, 500)).toBe(true);
    expect(detector.engaged).toBe(true);
  });

  it('запоздавшее отпускание раньше дедлайна снимает фиксацию: короткий жест не становится удержанием', () => {
    const detector = new SightingHoldDetector(500, 6);
    detector.start({ x: 0, y: 0 }, 0);
    // Таймер сработал на 800-й мс (main thread тормозил), а pointerup возник на 420-й мс.
    expect(detector.tick(800)).toBe(true);
    expect(detector.update({ x: 1, y: 1 }, 420)).toBe(false);
    expect(detector.engaged).toBe(false);
    expect(detector.windowStart).toBe(0);
    expect(detector.deadlineMs).toBe(500);
  });

  it('после снятия преждевременной фиксации покой 500 мс от новой опоры снова фиксируется по времени событий', () => {
    const detector = new SightingHoldDetector(500, 6);
    detector.start({ x: 0, y: 0 }, 0);
    expect(detector.tick(800)).toBe(true);
    expect(detector.update({ x: 20, y: 0 }, 18)).toBe(false);
    // В пределах допуска — окно не переносится (дедлайн 518 мс).
    expect(detector.update({ x: 22, y: 0 }, 300)).toBe(false);
    expect(detector.deadlineMs).toBe(518);
    expect(detector.update({ x: 21, y: 2 }, 517.9)).toBe(false);
    expect(detector.engaged).toBe(false);
    expect(detector.update({ x: 21, y: 2 }, 518)).toBe(true);
    expect(detector.engaged).toBe(true);
    expect(detector.update({ x: 120, y: 2 }, 600)).toBe(true);
  });
});

describe('sightingEventTime, isHoldTimerTrusted: метки времени событий и таймера', () => {
  it('метка события в шкале performance.now() сохраняется, даже если обработка опоздала на сотни миллисекунд', () => {
    expect(sightingEventTime(18, 803)).toBe(18);
    expect(sightingEventTime(500.5, 512)).toBe(500.5);
    expect(sightingEventTime(0, 10)).toBe(0);
    // Ровно на границе допустимого расхождения метка ещё принимается.
    expect(sightingEventTime(1000, 1000 + SIGHTING_EVENT_TIME_MAX_LAG_MS)).toBe(1000);
  });

  it('метка в чужой шкале (эпоха Unix), отрицательная или нечисловая заменяется временем обработки', () => {
    const epoch = Date.now();
    expect(sightingEventTime(epoch, 800)).toBe(800);
    expect(sightingEventTime(Number.NaN, 800)).toBe(800);
    expect(sightingEventTime(Number.POSITIVE_INFINITY, 800)).toBe(800);
    expect(sightingEventTime(-5, 800)).toBe(800);
    expect(sightingEventTime(800 + SIGHTING_EVENT_TIME_MAX_LAG_MS + 1, 800)).toBe(800);
    // Без конечного времени обработки функция всё равно возвращает конечное число.
    expect(sightingEventTime(Number.NaN, Number.NaN)).toBe(0);
  });

  it('таймер удержания надёжен только при опоздании в пределах SNAP_TIMER_LATE_MS', () => {
    expect(isHoldTimerTrusted(500, 500)).toBe(true);
    expect(isHoldTimerTrusted(500, 650)).toBe(true);
    expect(isHoldTimerTrusted(500, 500 + SNAP_TIMER_LATE_MS)).toBe(true);
    // Опоздание больше допуска: main thread был занят, возможна очередь ввода.
    expect(isHoldTimerTrusted(500, 500 + SNAP_TIMER_LATE_MS + 0.01)).toBe(false);
    expect(isHoldTimerTrusted(500, 800)).toBe(false);
    // Таймер «из прошлого» и нечисловые времена доверия не заслуживают.
    expect(isHoldTimerTrusted(500, 499.9)).toBe(false);
    expect(isHoldTimerTrusted(Number.NaN, 500)).toBe(false);
    expect(isHoldTimerTrusted(500, Number.NaN)).toBe(false);
  });
});
