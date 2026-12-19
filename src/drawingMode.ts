/**
 * Чистая логика режима «Для рисования» (этап 2).
 *
 * Пока режим включён, меняется только состав видимых элементов управления:
 * сцена, камера, свет и история остаются ровно такими, какими были. Вход
 * запоминает, была ли открыта панель света, а выход принимает решение, что
 * показать снова. Никаких DOM-зависимостей здесь нет — переходы проверяются
 * юнит-тестами.
 */

export interface DrawingModeState {
  /** Режим «Для рисования» сейчас включён. */
  active: boolean;
  /** Была ли открыта панель света в момент входа (её нужно вернуть при выходе). */
  restorePanel: boolean;
}

/** Обычный управляемый режим. */
export const NORMAL_DRAWING_MODE: DrawingModeState = Object.freeze({
  active: false,
  restorePanel: false,
});

/**
 * Вход в режим «Для рисования». Повторный вызов, пока режим уже включён,
 * ничего не меняет и не перезаписывает запомненное состояние панели.
 */
export function startDrawingMode(mode: DrawingModeState, panelOpen: boolean): DrawingModeState {
  if (mode.active) return mode;
  return { active: true, restorePanel: panelOpen === true };
}

/**
 * Выход из режима. Возвращает обычный режим; если режим и не был включён,
 * возвращает исходный объект без изменений.
 */
export function stopDrawingMode(mode: DrawingModeState): DrawingModeState {
  if (!mode.active) return mode;
  return NORMAL_DRAWING_MODE;
}

/** Нужно ли открыть панель света после выхода (при обычном режиме — как было). */
export function panelAfterDrawing(mode: DrawingModeState, panelOpen: boolean): boolean {
  return mode.active ? mode.restorePanel : panelOpen === true;
}

export interface UiProjection {
  /** Верхние кнопки: «Отменить», «Для рисования», «Свет». */
  topControls: boolean;
  /** Панель света. */
  panel: boolean;
  /** Подсказка первого поворота (если её ещё разрешено показывать). */
  hint: boolean;
  /** Слой режима рисования с кнопкой «Вернуться» и защитой от касаний. */
  drawingLayer: boolean;
}

/**
 * Что показывать на экране. В режиме рисования остаётся только слой с кнопкой
 * «Вернуться»: все обычные элементы управления, панель и подсказка скрыты.
 * В обычном режиме панель показывается по panelOpen, подсказка — только если
 * её разрешено показывать и панель закрыта.
 */
export function projectUi(mode: DrawingModeState, panelOpen: boolean, hintAllowed: boolean): UiProjection {
  if (mode.active) {
    return { topControls: false, panel: false, hint: false, drawingLayer: true };
  }
  return {
    topControls: true,
    panel: panelOpen === true,
    hint: hintAllowed === true && panelOpen !== true,
    drawingLayer: false,
  };
}
