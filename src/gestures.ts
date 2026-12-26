/**
 * Жесты сцены: один палец (или левая кнопка мыши) вращает голову, два пальца
 * меняют масштаб и одновременно свободно перемещают кадр (середина между
 * пальцами ведёт кадр за собой), колесо мыши масштабирует на компьютере,
 * правая или средняя кнопка мыши, а также Пробел + левая кнопка перемещают
 * кадр при любом масштабе.
 *
 * GestureTracker — чистая логика без DOM, её легко проверить тестами.
 * attachSceneGestures — привязка Pointer Events к холсту сцены. Панель света
 * и кнопки находятся вне холста, поэтому их касания сюда не попадают.
 */

import { clamp } from './state';

export const DRAG_YAW_DEG_PER_PX = 0.32;
export const DRAG_PITCH_DEG_PER_PX = 0.3;
export const WHEEL_ZOOM_SPEED = 0.0014;

export type GestureEffect =
  | { type: 'rotate'; dx: number; dy: number }
  | { type: 'pan'; dx: number; dy: number }
  | {
      type: 'pinch';
      zoomFactor: number;
      dx: number;
      dy: number;
      midX: number;
      midY: number;
      /** Текущее расстояние между пальцами, CSS-пиксели. */
      distance: number;
    };

type TrackerMode = 'idle' | 'rotate' | 'pan' | 'pinch' | 'multi';

export type GestureDownResult = 'started' | 'restarted' | 'ignored';

/**
 * Отслеживает активные указатели. При смене числа пальцев (1→2, 2→1, 2→3…)
 * исходные точки пересчитываются заново, поэтому скачка поворота или
 * масштаба при постановке или снятии второго пальца не происходит.
 * Пока активны два пальца, вращение не выдаётся — только коэффициент
 * масштаба относительно предыдущего положения пальцев.
 *
 * isPrimary у нового касания — признак начала новой серии касаний. Если
 * трекер всё ещё помнит указатели (Safari на iPad иногда не присылает
 * pointerup/pointercancel), они устарели: сбрасываем их, иначе одно касание
 * считалось бы частью старого multi/pinch и голова перестала бы вращаться.
 */
export class GestureTracker {
  private readonly points = new Map<number, { x: number; y: number }>();
  private mode: TrackerMode = 'idle';
  private pinchDistance = 0;
  private pinchMidX = 0;
  private pinchMidY = 0;

  get pointerCount(): number {
    return this.points.size;
  }

  get activeMode(): TrackerMode {
    return this.mode;
  }

  has(pointerId: number): boolean {
    return this.points.has(pointerId);
  }

  down(
    pointerId: number,
    x: number,
    y: number,
    intent: 'rotate' | 'pan' = 'rotate',
    isPrimary = false,
  ): GestureDownResult {
    let restarted = false;
    if (isPrimary && this.points.size > 0) {
      this.reset();
      restarted = true;
    }
    if (this.points.has(pointerId)) return 'ignored';
    this.points.set(pointerId, { x, y });
    if (intent === 'pan') {
      this.mode = 'pan';
      this.pinchDistance = 0;
    } else {
      this.resetForPointerCount();
    }
    return restarted ? 'restarted' : 'started';
  }

  move(pointerId: number, x: number, y: number): GestureEffect | null {
    const point = this.points.get(pointerId);
    if (!point) return null;
    const dx = x - point.x;
    const dy = y - point.y;
    point.x = x;
    point.y = y;

    if (this.mode === 'rotate') {
      if (dx === 0 && dy === 0) return null;
      return { type: 'rotate', dx, dy };
    }

    if (this.mode === 'pan') {
      if (dx === 0 && dy === 0) return null;
      return { type: 'pan', dx, dy };
    }

    if (this.mode === 'pinch') {
      const [first, second] = [...this.points.values()];
      if (!first || !second) return null;
      const distance = Math.hypot(first.x - second.x, first.y - second.y);
      const midX = (first.x + second.x) / 2;
      const midY = (first.y + second.y) / 2;
      if (this.pinchDistance <= 0.0001) {
        // Оба пальца поставили почти в одну точку — запоминаем дистанцию без скачка.
        this.pinchDistance = distance;
        this.pinchMidX = midX;
        this.pinchMidY = midY;
        return null;
      }
      const zoomFactor = distance / this.pinchDistance;
      const dx = midX - this.pinchMidX;
      const dy = midY - this.pinchMidY;
      this.pinchDistance = distance;
      this.pinchMidX = midX;
      this.pinchMidY = midY;
      if (!Number.isFinite(zoomFactor) || zoomFactor <= 0) return null;
      // Пальцы не изменили ни расстояние, ни середину — событие не нужно.
      if (zoomFactor === 1 && dx === 0 && dy === 0) return null;
      return { type: 'pinch', zoomFactor, dx, dy, midX, midY, distance };
    }

    return null;
  }

  /** Палец поднят (pointerup) или касание прервано (pointercancel / потеря захвата). */
  up(pointerId: number): void {
    if (!this.points.delete(pointerId)) return;
    this.resetForPointerCount();
  }

  reset(): void {
    this.points.clear();
    this.mode = 'idle';
    this.pinchDistance = 0;
    this.pinchMidX = 0;
    this.pinchMidY = 0;
  }

  private resetForPointerCount(): void {
    const count = this.points.size;
    if (count === 1) {
      this.mode = 'rotate';
      this.pinchDistance = 0;
    } else if (count === 2) {
      const [first, second] = [...this.points.values()];
      this.mode = 'pinch';
      this.pinchDistance = Math.hypot(first.x - second.x, first.y - second.y);
      this.pinchMidX = ((first?.x ?? 0) + (second?.x ?? 0)) / 2;
      this.pinchMidY = ((first?.y ?? 0) + (second?.y ?? 0)) / 2;
    } else if (count > 2) {
      this.mode = 'multi';
      this.pinchDistance = 0;
    } else {
      this.mode = 'idle';
      this.pinchDistance = 0;
    }
  }
}

/** Во сколько раз изменить масштаб по событию колеса. deltaMode: 0 — пиксели, 1 — строки, 2 — страницы. */
export function wheelZoomFactor(deltaY: number, deltaMode = 0): number {
  if (!Number.isFinite(deltaY) || deltaY === 0) return 1;
  const pixels = deltaMode === 1 ? deltaY * 16 : deltaMode === 2 ? deltaY * 100 : deltaY;
  return Math.exp(-clamp(pixels, -600, 600) * WHEEL_ZOOM_SPEED);
}

/**
 * Намерение жеста по указателю до касания холста: 'pan' — перемещение кадра,
 * 'rotate' — вращение модели, null — кнопка не участвует в управлении камерой.
 * Мышь: левая кнопка вращает, но с зажатым Пробелом (panModifierActive) тоже
 * перемещает кадр; средняя и правая кнопки всегда перемещают кадр. Касание,
 * перо и стилус всегда начинают с вращения (двумя пальцами трекер сам
 * переключается на pinch/pan). Намерение фиксируется в момент нажатия и не
 * меняется, если Пробел отпустить или нажать посреди жеста.
 */
export function pointerIntent(
  pointerType: string,
  button: number,
  panModifierActive: boolean,
): 'rotate' | 'pan' | null {
  if (pointerType !== 'mouse') return 'rotate';
  if (button === 1 || button === 2) return 'pan';
  if (button === 0) return panModifierActive ? 'pan' : 'rotate';
  return null;
}

export interface SceneGestureOptions {
  /**
   * Зажат ли модификатор альтернативного перемещения (Пробел). Спрашивается
   * только в момент нажатия левой кнопки мыши; тач-путь не зависит от него.
   */
  isPanModifierActive?: () => boolean;
  /** Модификатор действительно использован для старта перемещения (для подавления клика Пробелом). */
  onPanModifierUse?: () => void;
}

export interface SceneGestureHandlers {
  /** Сдвиг указателя в CSS-пикселях за одно событие. */
  onRotate(dxPx: number, dyPx: number): void;
  /** Двухпальцевый жест: масштаб и сдвиг середины между пальцами (CSS-пиксели клиента). */
  onPinch(effect: {
    zoomFactor: number;
    dx: number;
    dy: number;
    midX: number;
    midY: number;
  }): void;
  /** Сдвиг кадра (правая/средняя кнопка мыши, Пробел + левая кнопка, два пальца), CSS-пиксели. */
  onPan(dxPx: number, dyPx: number): void;
  /**
   * Колесо мыши/тачпада. Серия wheel-событий не имеет явного конца, поэтому
   * main.ts объединяет её в одну операцию по паузе или перед другим действием.
   */
  onWheelZoom(factor: number): void;
  /**
   * Первый указатель коснулся сцены — начинается одна непрерывная операция.
   * Переходы 1→2→1 пальцу и обратно её не разрывают.
   */
  onGestureStart?(): void;
  /** Последний указатель отпущен, отменён или потерян — операция закончена. */
  onGestureEnd?(): void;
}

export interface SceneGesturesHandle {
  /** Забыть активные указатели без завершения операции (вход в «Для рисования»). */
  reset(): void;
  /** Снять все обработчики. */
  dispose(): void;
  /**
   * Принять уже активный указатель, pointerdown которого пришёл не на холст
   * (например, палец начал жест на оверлее визира и был передан камере при
   * постановке второго пальца). Ведёт себя как onPointerDown холста: вставляет
   * указатель в трекер, захватывает его на холсте (чтобы движение и подъём
   * приходили в canvas-слушатели при любом положении пальца) и запускает
   * операцию onGestureStart, если трекер был пуст. intent='pan' используется
   * для ПКМ/средней кнопки/Пробел + ЛКМ на оверлее инструмента. Координаты —
   * client CSS px, то же пространство, что у Pointer Events. Уже известный
   * указатель игнорируется (идемпотентно), возвращается факт принятия.
   */
  adoptPointer(
    pointerId: number,
    clientX: number,
    clientY: number,
    intent?: 'rotate' | 'pan',
  ): boolean;
}

/** Подключает жесты к холсту сцены. */
export function attachSceneGestures(
  canvas: HTMLCanvasElement,
  handlers: SceneGestureHandlers,
  options: SceneGestureOptions = {},
): SceneGesturesHandle {
  const tracker = new GestureTracker();

  // Браузер присылает pointermove для двух пальцев по очереди. Если применять
  // каждый сдвиг сразу, при движении двух пальцев вместе (например, по
  // диагонали) расстояние между ними на мгновение меняется и масштаб дёргается.
  // Поэтому изменения pinch за кадр объединяются в одно преобразование:
  // от положения пальцев на прошлом кадре к положению на этом.
  let pinchBuffer: {
    fromX: number;
    fromY: number;
    startDistance: number;
    distance: number;
    midX: number;
    midY: number;
  } | null = null;
  let pinchFrame: number | null = null;

  const emitPendingPinch = (): void => {
    if (pinchFrame !== null) {
      cancelAnimationFrame(pinchFrame);
      pinchFrame = null;
    }
    const buffer = pinchBuffer;
    pinchBuffer = null;
    if (!buffer || !(buffer.startDistance > 0.0001) || !(buffer.distance > 0.0001)) return;
    const zoomFactor = buffer.distance / buffer.startDistance;
    const dx = buffer.midX - buffer.fromX;
    const dy = buffer.midY - buffer.fromY;
    if (!Number.isFinite(zoomFactor) || zoomFactor <= 0) return;
    if (zoomFactor === 1 && dx === 0 && dy === 0) return;
    handlers.onPinch({ zoomFactor, dx, dy, midX: buffer.midX, midY: buffer.midY });
  };

  const queuePinch = (effect: Extract<GestureEffect, { type: 'pinch' }>): void => {
    if (!pinchBuffer) {
      pinchBuffer = {
        fromX: effect.midX - effect.dx,
        fromY: effect.midY - effect.dy,
        startDistance: effect.distance / effect.zoomFactor,
        distance: effect.distance,
        midX: effect.midX,
        midY: effect.midY,
      };
    } else {
      pinchBuffer.distance = effect.distance;
      pinchBuffer.midX = effect.midX;
      pinchBuffer.midY = effect.midY;
    }
    if (pinchFrame === null) {
      pinchFrame = requestAnimationFrame(() => {
        pinchFrame = null;
        emitPendingPinch();
      });
    }
  };

  const applyEffect = (effect: GestureEffect): void => {
    if (effect.type === 'rotate') {
      // Колбэк получает сдвиг указателя в пикселях; в градусы его переводит main.ts.
      handlers.onRotate(effect.dx, effect.dy);
    } else if (effect.type === 'pan') {
      handlers.onPan(effect.dx, effect.dy);
    } else {
      queuePinch(effect);
    }
  };

  const onPointerDown = (event: PointerEvent): void => {
    const isMouse = event.pointerType === 'mouse';
    const panModifier = isMouse && event.button === 0 && (options.isPanModifierActive?.() ?? false);
    const intent = pointerIntent(event.pointerType, event.button, panModifier);
    if (intent === null) return;
    if (panModifier) options.onPanModifierUse?.();
    // Повторный pointerdown с тем же id без признака нового касания не должен
    // сбрасывать базу уже идущего жеста.
    if (!(event.isPrimary && tracker.pointerCount > 0) && tracker.has(event.pointerId)) return;
    const wasEmpty = tracker.pointerCount === 0;
    emitPendingPinch();
    try {
      canvas.setPointerCapture(event.pointerId);
    } catch {
      // Захват не критичен: события всё равно придут на холст, пока палец над ним.
    }
    const result = tracker.down(
      event.pointerId,
      event.clientX,
      event.clientY,
      intent,
      event.isPrimary,
    );
    if (result === 'ignored') return;
    // Если Safari не прислал конец старого касания, сначала закрываем прежнюю
    // операцию (она попадёт в историю), затем начинаем новую.
    if (result === 'restarted') handlers.onGestureEnd?.();
    if (wasEmpty || result === 'restarted') handlers.onGestureStart?.();
    event.preventDefault();
  };

  const onPointerMove = (event: PointerEvent): void => {
    if (!tracker.has(event.pointerId)) return;
    const effect = tracker.move(event.pointerId, event.clientX, event.clientY);
    if (effect) applyEffect(effect);
    event.preventDefault();
  };

  const releaseCapture = (pointerId: number): void => {
    try {
      if (canvas.hasPointerCapture(pointerId)) canvas.releasePointerCapture(pointerId);
    } catch {
      // Указатель уже отпущен браузером.
    }
  };

  const finishPointer = (pointerId: number, finalX?: number, finalY?: number): void => {
    const wasTracked = tracker.has(pointerId);
    // Иногда последний pointermove склеивается с pointerup. Учитываем конечные
    // координаты, чтобы не потерять последний сдвиг пальцев/мыши.
    if (wasTracked && Number.isFinite(finalX) && Number.isFinite(finalY)) {
      const effect = tracker.move(pointerId, finalX as number, finalY as number);
      if (effect) applyEffect(effect);
    }
    emitPendingPinch();
    tracker.up(pointerId);
    if (wasTracked && tracker.pointerCount === 0) handlers.onGestureEnd?.();
  };

  const onPointerEnd = (event: PointerEvent): void => {
    finishPointer(event.pointerId, event.clientX, event.clientY);
    releaseCapture(event.pointerId);
  };

  const onLostCapture = (event: PointerEvent): void => {
    // Захват потерян без pointerup (например, системный жест) — забываем палец,
    // чтобы оставшиеся указатели пересчитали исходные точки без скачка.
    finishPointer(event.pointerId);
  };

  // Конец указателя ловим и на window в фазе захвата: если setPointerCapture
  // не сработал или Safari прислал pointerup мимо холста, палец всё равно
  // выбывает из трекера и не остаётся «зависшим».
  const onWindowPointerEnd = (event: PointerEvent): void => {
    // Потеря захвата на чужом элементе (например, оверлей визира отпустил
    // палец, когда захват перешёл к холсту) не означает конца указателя.
    // Свой lostpointercapture холст получает с target === canvas.
    if (event.type === 'lostpointercapture' && event.target !== canvas) return;
    if (!tracker.has(event.pointerId)) return;
    finishPointer(event.pointerId, event.clientX, event.clientY);
  };

  // Новое основное касание вне холста (например, по панели света) закрывает
  // забытый старый жест, чтобы следующий поворот головы снова работал.
  const onWindowPointerDown = (event: PointerEvent): void => {
    if (event.target === canvas) return;
    if (!event.isPrimary || tracker.pointerCount === 0) return;
    emitPendingPinch();
    tracker.reset();
    handlers.onGestureEnd?.();
  };

  const onWheel = (event: WheelEvent): void => {
    event.preventDefault();
    handlers.onWheelZoom(wheelZoomFactor(event.deltaY, event.deltaMode));
  };

  const preventDefault = (event: Event): void => {
    event.preventDefault();
  };

  const onVisibilityOrBlur = (): void => {
    // После сворачивания вкладки указатели могут не прислать pointerup —
    // завершаем незакрытую операцию, чтобы её изменение можно было отменить.
    if (tracker.pointerCount > 0) {
      emitPendingPinch();
      tracker.reset();
      handlers.onGestureEnd?.();
    }
  };

  const onVisibilityChange = (): void => {
    if (document.visibilityState === 'hidden') onVisibilityOrBlur();
  };

  const reset = (): void => {
    if (pinchFrame !== null) {
      cancelAnimationFrame(pinchFrame);
      pinchFrame = null;
    }
    pinchBuffer = null;
    tracker.reset();
  };

  const adoptPointer = (
    pointerId: number,
    clientX: number,
    clientY: number,
    intent: 'rotate' | 'pan' = 'rotate',
  ): boolean => {
    if (!Number.isFinite(pointerId) || !Number.isFinite(clientX) || !Number.isFinite(clientY)) {
      return false;
    }
    if (tracker.has(pointerId)) return false;
    // Как onPointerDown: сначала закрываем возможный отложенный pinch-кадр,
    // затем захватываем указатель на холсте и добавляем его в трекер.
    const wasEmpty = tracker.pointerCount === 0;
    emitPendingPinch();
    const result = tracker.down(pointerId, clientX, clientY, intent, false);
    if (result === 'ignored') return false;
    try {
      canvas.setPointerCapture(pointerId);
    } catch {
      // Захват не критичен: пока палец над холстом, события идут на него.
    }
    if (wasEmpty) handlers.onGestureStart?.();
    return true;
  };

  canvas.addEventListener('pointerdown', onPointerDown);
  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('pointerup', onPointerEnd);
  canvas.addEventListener('pointercancel', onPointerEnd);
  canvas.addEventListener('lostpointercapture', onLostCapture);
  canvas.addEventListener('wheel', onWheel, { passive: false });
  canvas.addEventListener('contextmenu', preventDefault);
  canvas.addEventListener('auxclick', preventDefault);
  canvas.addEventListener('dragstart', preventDefault);
  canvas.addEventListener('dblclick', preventDefault);
  window.addEventListener('blur', onVisibilityOrBlur);
  window.addEventListener('pagehide', onVisibilityOrBlur);
  window.addEventListener('pointerdown', onWindowPointerDown, true);
  window.addEventListener('pointerup', onWindowPointerEnd, true);
  window.addEventListener('pointercancel', onWindowPointerEnd, true);
  window.addEventListener('lostpointercapture', onWindowPointerEnd, true);
  document.addEventListener('visibilitychange', onVisibilityChange);

  // Safari: запрещаем системный пинч-зум страницы поверх сцены (старые версии
  // iPadOS присылают gesturestart/gesturechange вместо обычных touch-событий).
  document.addEventListener('gesturestart', preventDefault as EventListener);
  document.addEventListener('gesturechange', preventDefault as EventListener);

  const dispose = (): void => {
    if (pinchFrame !== null) cancelAnimationFrame(pinchFrame);
    pinchFrame = null;
    pinchBuffer = null;
    tracker.reset();
    canvas.removeEventListener('pointerdown', onPointerDown);
    canvas.removeEventListener('pointermove', onPointerMove);
    canvas.removeEventListener('pointerup', onPointerEnd);
    canvas.removeEventListener('pointercancel', onPointerEnd);
    canvas.removeEventListener('lostpointercapture', onLostCapture);
    canvas.removeEventListener('wheel', onWheel);
    canvas.removeEventListener('contextmenu', preventDefault);
    canvas.removeEventListener('auxclick', preventDefault);
    canvas.removeEventListener('dragstart', preventDefault);
    canvas.removeEventListener('dblclick', preventDefault);
    window.removeEventListener('blur', onVisibilityOrBlur);
    window.removeEventListener('pagehide', onVisibilityOrBlur);
    window.removeEventListener('pointerdown', onWindowPointerDown, true);
    window.removeEventListener('pointerup', onWindowPointerEnd, true);
    window.removeEventListener('pointercancel', onWindowPointerEnd, true);
    window.removeEventListener('lostpointercapture', onWindowPointerEnd, true);
    document.removeEventListener('visibilitychange', onVisibilityChange);
    document.removeEventListener('gesturestart', preventDefault as EventListener);
    document.removeEventListener('gesturechange', preventDefault as EventListener);
  };

  return { reset, dispose, adoptPointer };
}
