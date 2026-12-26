/**
 * Чистая логика визира с фиксацией углов (этап 23, доработка «Визир и углы»).
 *
 * Без DOM и таймеров: направление привязки считается в экранных координатах
 * оверлея (CSS px, ось Y вниз), а длительное удержание взвешивается по
 * инъецированному времени. Браузерная обвязка (клавиша Shift, setTimeout,
 * второй палец) живёт в main.ts, поэтому все пороги проверяются юнит-тестами.
 *
 * Время удержания — это время ВОЗНИКНОВЕНИЯ pointer-событий
 * (`PointerEvent.timeStamp`), а не момент их обработки: если main thread был
 * занят и событие быстрого движения дошло до обработчика на сотни миллисекунд
 * позже, оно всё равно датируется своим реальным моментом. Таймер лишь
 * помогает заметить настоящую остановку указателя, когда событий больше нет;
 * его показания проверяются отдельно (см. SNAP_TIMER_LATE_MS и isHoldTimerTrusted).
 *
 * Договорённости:
 *  - фиксация шага 45° в экранных координатах: 0° — вправо, 90° — вниз;
 *    зеркало/масштаб/сдвиг кадра не меняют координаты оверлея, поэтому
 *    привязка и замеры всегда соответствуют фактической линии на экране;
 *  - начальная точка A неподвижна, конец B проецируется на ближайший луч;
 *  - слишком короткий черновик (< SNAP_MIN_PX) не привязывается, чтобы тап
 *    и дрожание у нулевой длины не давали скачка направления.
 */

import type { Point } from './composition';

/** Шаг фиксированных направлений, градусы. */
export const SNAP_STEP_DEG = 45;

/** Сколько нужно удерживать палец/стилус на месте, чтобы включить фиксацию. */
export const SNAP_HOLD_MS = 500;

/**
 * Допуск опоздания таймера удержания относительно запланированного момента, мс.
 * Если `setTimeout` сработал позже (main thread был занят дольше), в очереди
 * могли остаться необработанные pointer-события этого жеста: по такому таймеру
 * фиксация не включается, спокойное окно проверяется заново. События, пришедшие
 * с опозданием, всё равно сверяются со временем своего возникновения (см.
 * `SightingHoldDetector.update`), поэтому итоговая фиксация не зависит от
 * величины этого допуска — он лишь избегает кратковременного ложного снапа.
 */
export const SNAP_TIMER_LATE_MS = 200;

/** Допуск на естественное дрожание руки при удержании, экранные px. */
export const SNAP_JITTER_PX = 6;

/** Минимальная длина луча для привязки, экранные px (короче — свободная линия). */
export const SNAP_MIN_PX = 8;

/** Количество фиксированных направлений (360° / 45°). */
export const SNAP_DIRECTION_COUNT = 360 / SNAP_STEP_DEG;

/** Максимальное расхождение метки события с performance.now(), мс (сутки). */
export const SIGHTING_EVENT_TIME_MAX_LAG_MS = 24 * 60 * 60 * 1000;

/**
 * Приводит `timeStamp` события к шкале `performance.now()`: метка момента
 * возникновения события сохраняется, даже если main thread обработал его на
 * сотни миллисекунд позже (именно так распознаётся движение, случившееся до
 * дедлайна удержания). Если браузер отдал метку в другой шкале (например,
 * эпоха Unix) или нечисловую, возвращается время обработки `nowMs`.
 */
export function sightingEventTime(stamp: number, nowMs: number): number {
  const now = Number.isFinite(nowMs) ? nowMs : 0;
  if (
    Number.isFinite(stamp) &&
    stamp >= 0 &&
    Math.abs(now - stamp) <= SIGHTING_EVENT_TIME_MAX_LAG_MS
  ) {
    return stamp;
  }
  return now;
}

/**
 * Можно ли доверять таймеру удержания: он сработал не раньше назначенного
 * момента и опоздал не больше чем на SNAP_TIMER_LATE_MS. Опоздание сверх
 * допуска означает, что main thread был занят и в очереди ввода могли остаться
 * события, поэтому фиксацию по такому таймеру включать нельзя.
 */
export function isHoldTimerTrusted(scheduledAtMs: number, firedAtMs: number): boolean {
  if (!Number.isFinite(scheduledAtMs) || !Number.isFinite(firedAtMs)) return false;
  const lateBy = firedAtMs - scheduledAtMs;
  return lateBy >= 0 && lateBy <= SNAP_TIMER_LATE_MS;
}

export type SightingAxisLabel = 'Горизонталь' | 'Вертикаль';
export type SightingSnapSource = 'magnet' | 'shift' | 'hold';

export interface SightingSnapInput {
  /** Постоянная привязка кнопкой-магнитом. */
  magnet: boolean;
  /** Клавиша Shift удерживается во время ведения линии. */
  shift: boolean;
  /** Длительное удержание пальца/стилуса сработало и ещё не отпущено. */
  holdEngaged: boolean;
}

/** Активна ли привязка при текущем сочетании источников (магнит важнее Shift, Shift важнее удержания). */
export function resolveSnapActive(input: SightingSnapInput): boolean {
  return sightingSnapSource(input) !== null;
}

/** Источник активной привязки для readout; null — линия свободная. */
export function sightingSnapSource(input: SightingSnapInput): SightingSnapSource | null {
  if (input.magnet) return 'magnet';
  if (input.shift) return 'shift';
  if (input.holdEngaged) return 'hold';
  return null;
}

/** Экранный угол вектора A→B в градусах [0, 360): 0° — вправо, 90° — вниз. */
export function screenAngleDeg(a: Point, b: Point): number {
  const degrees = (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI;
  return ((degrees % 360) + 360) % 360;
}

/**
 * Ближайшее из восьми направлений с шагом 45° (в экранных координатах).
 * Конец B — проекция сырой точки на луч из неподвижной точки A:
 * `A + dir * dot(rawB − A, dir)`. Длина при этом свободно следует за
 * указателем вдоль луча (проекция), а направление остаётся фиксированным.
 * Нечисловые координаты или длина сырого луча меньше SNAP_MIN_PX → null
 * (линия остаётся свободной).
 */
export function snapSightingPoint(a: Point, rawB: Point): Point | null {
  if (
    !a ||
    !rawB ||
    !Number.isFinite(a.x) ||
    !Number.isFinite(a.y) ||
    !Number.isFinite(rawB.x) ||
    !Number.isFinite(rawB.y)
  ) {
    return null;
  }
  const dx = rawB.x - a.x;
  const dy = rawB.y - a.y;
  const length = Math.hypot(dx, dy);
  if (!(length >= SNAP_MIN_PX)) return null;
  const step = (SNAP_STEP_DEG * Math.PI) / 180;
  const index = Math.round(Math.atan2(dy, dx) / step);
  const angle = index * step;
  const dirX = Math.cos(angle);
  const dirY = Math.sin(angle);
  const along = dx * dirX + dy * dirY;
  return { x: a.x + dirX * along, y: a.y + dirY * along };
}

/**
 * Подпись оси для зафиксированного направления: «Горизонталь» при 0°/180°,
 * «Вертикаль» при 90°/270°, для диагоналей 45°/135°/225°/315° — null.
 * Угол — в градусах, экранный (0° вправо, 90° вниз).
 */
export function sightingAxisLabel(angleDeg: number): SightingAxisLabel | null {
  if (!Number.isFinite(angleDeg)) return null;
  const normalized = ((angleDeg % 360) + 360) % 360;
  const near = (target: number): boolean => Math.abs(normalized - target) <= 1e-6;
  if (near(0) || near(180) || near(360)) return 'Горизонталь';
  if (near(90) || near(270)) return 'Вертикаль';
  return null;
}

/**
 * Детектор длительного удержания (аналог QuickShape в Procreate).
 *
 * Окно удержания привязано к опорной точке покоя: она переносится в текущую
 * позицию, а окно в SNAP_HOLD_MS начинается заново только тогда, когда
 * указатель отошёл от опоры дальше SNAP_JITTER_PX (кумулятивно от опоры, а не
 * по дельте между соседними событиями). Поэтому мелкое дрожание не мешает
 * удержанию, а медленное непрерывное ведение, даже состоящее из мелких шагов,
 * никогда не накапливает 500 мс. После срабатывания фиксация «липкая» до
 * явного reset() (отпускания указателя).
 *
 * Защита от задержек обработки (main thread занят, события копятся в очереди):
 *  - `update` принимает время возникновения события, а не время обработки;
 *  - если фиксация уже сработала (например, по таймеру), но приходит
 *    запоздавшее событие, которое возникло РАНЬШЕ дедлайна окна, — фиксация
 *    снимается и событие обрабатывается обычно: в момент дедлайна указатель
 *    ещё не мог считаться неподвижным 500 мс (это движение, дрожание или
 *    отпускание, случившееся до конца окна, — таймер обогнал ввод);
 *  - событие, возникшее на дедлайне или позже, фиксацию не снимает: указатель
 *    действительно был неподвижен всё окно, и это уже ведение вдоль луча.
 *
 * Время передаётся снаружи (ms, монотонное): в браузере — `event.timeStamp`
 * для событий и `performance.now()` для таймера, в тестах — любые удобные
 * отметки. `tick` намеренно не отличает «часы таймера» от «часов событий»:
 * вызывающий код (main.ts) сам решает, доверять ли опоздавшему таймеру.
 */
export class SightingHoldDetector {
  private anchor: Point | null = null;
  private windowStartMs = 0;
  private locked = false;
  /** Момент (по часам событий), к которому окно покоя завершилось; null — фиксации нет. */
  private lockedDeadlineMs: number | null = null;
  private readonly holdMs: number;
  private readonly jitterPx: number;

  constructor(holdMs: number = SNAP_HOLD_MS, jitterPx: number = SNAP_JITTER_PX) {
    this.holdMs = Number.isFinite(holdMs) && holdMs >= 0 ? holdMs : SNAP_HOLD_MS;
    this.jitterPx = Number.isFinite(jitterPx) && jitterPx >= 0 ? jitterPx : SNAP_JITTER_PX;
  }

  /** Удержание уже сработало и держится до reset(). */
  get engaged(): boolean {
    return this.locked;
  }

  /** Детектор следит за указателем (после start и до reset). */
  get tracking(): boolean {
    return this.anchor !== null;
  }

  /** Начало текущего окна покоя по часам событий; null — детектор не следит. */
  get windowStart(): number | null {
    return this.anchor === null ? null : this.windowStartMs;
  }

  /** Момент срабатывания текущего окна (ms); null — не отслеживается или уже сработало. */
  get deadlineMs(): number | null {
    if (this.anchor === null || this.locked) return null;
    return this.windowStartMs + this.holdMs;
  }

  /** Начать удержание в точке касания. */
  start(point: Point, nowMs: number): void {
    this.anchor = { x: point.x, y: point.y };
    this.windowStartMs = Number.isFinite(nowMs) ? nowMs : 0;
    this.locked = false;
    this.lockedDeadlineMs = null;
  }

  /** Остановить слежение (отпускание, отмена, потеря указателя). */
  reset(): void {
    this.anchor = null;
    this.windowStartMs = 0;
    this.locked = false;
    this.lockedDeadlineMs = null;
  }

  /**
   * Событие указателя в точке point, возникшее в момент nowMs (время
   * возникновения, шкала performance.now()). Возвращает true, если удержание
   * зафиксировано (сейчас или раньше).
   *
   * Запоздавшее событие со временем раньше дедлайна снимает уже сработавшую
   * фиксацию: таймер обогнал ещё не обработанное событие (движение, дрожание
   * или отпускание до конца окна). Событие на дедлайне или позже фиксацию
   * сохраняет: указатель действительно покоился всё окно, а теперь движется
   * вдоль луча или отпущен.
   */
  update(point: Point, nowMs: number): boolean {
    if (this.anchor === null) return false;
    const time = Number.isFinite(nowMs) ? nowMs : this.windowStartMs;
    const dx = point.x - this.anchor.x;
    const dy = point.y - this.anchor.y;
    const moved = Math.hypot(dx, dy) > this.jitterPx;
    if (this.locked) {
      const lockDeadline = this.lockedDeadlineMs ?? this.windowStartMs + this.holdMs;
      if (!(time < lockDeadline)) return true;
      // Событие произошло до конца окна покоя — фиксация была преждевременной.
      this.locked = false;
      this.lockedDeadlineMs = null;
    }
    if (moved) {
      // Выход за допуск: опора переносится в текущую точку, окно стартует заново.
      this.anchor = { x: point.x, y: point.y };
      this.windowStartMs = time;
      return false;
    }
    return this.tick(time);
  }

  /**
   * Проверка без нового движения (например, по таймеру, палец замер). nowMs —
   * момент, на который проверяется окно: для таймера это время срабатывания,
   * для события — время его возникновения. Вызывающий код не должен передавать
   * сюда время запоздавшего таймера, если в очереди мог остаться ввод.
   */
  tick(nowMs: number): boolean {
    if (this.anchor === null) return false;
    if (this.locked) return true;
    if (!Number.isFinite(nowMs)) return false;
    if (nowMs - this.windowStartMs >= this.holdMs) {
      this.locked = true;
      this.lockedDeadlineMs = this.windowStartMs + this.holdMs;
    }
    return this.locked;
  }

  /**
   * Через сколько миллисекунд от nowMs сработает удержание: 0 — уже сработало
   * или пора; null — детектор не активен. Удобно для планирования setTimeout.
   */
  remainingMs(nowMs: number): number | null {
    if (this.anchor === null) return null;
    if (this.locked) return 0;
    return Math.max(0, this.windowStartMs + this.holdMs - nowMs);
  }
}
