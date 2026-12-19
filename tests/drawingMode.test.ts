import { describe, expect, it } from 'vitest';
import {
  NORMAL_DRAWING_MODE,
  panelAfterDrawing,
  projectUi,
  startDrawingMode,
  stopDrawingMode,
  type DrawingModeState,
} from '../src/drawingMode';

describe('режим «Для рисования»: переходы', () => {
  it('обычный режим — активен=false, панель не запоминается', () => {
    expect(NORMAL_DRAWING_MODE).toEqual({ active: false, restorePanel: false });
    expect(NORMAL_DRAWING_MODE.active).toBe(false);
  });

  it('вход из обычного режима включает режим и запоминает, была ли открыта панель', () => {
    expect(startDrawingMode(NORMAL_DRAWING_MODE, false)).toEqual({ active: true, restorePanel: false });
    expect(startDrawingMode(NORMAL_DRAWING_MODE, true)).toEqual({ active: true, restorePanel: true });
  });

  it('панель в момент входа закрыта → после выхода она остаётся закрытой', () => {
    const mode = startDrawingMode(NORMAL_DRAWING_MODE, false);
    expect(panelAfterDrawing(mode, false)).toBe(false);
    expect(panelAfterDrawing(mode, true)).toBe(false); // во время режима панель не могла открыться сама
  });

  it('панель была открыта → выход возвращает её, даже если флаг «открыта» успел сброситься', () => {
    const mode = startDrawingMode(NORMAL_DRAWING_MODE, true);
    expect(panelAfterDrawing(mode, false)).toBe(true);
    expect(panelAfterDrawing(mode, true)).toBe(true);
  });

  it('повторный вход не перезаписывает запомненное состояние панели', () => {
    const first = startDrawingMode(NORMAL_DRAWING_MODE, true);
    const second = startDrawingMode(first, false);
    expect(second).toBe(first);
    expect(second.restorePanel).toBe(true);
    expect(panelAfterDrawing(second, false)).toBe(true);
  });

  it('выход возвращает обычный режим; повторный выход безопасен', () => {
    const mode = startDrawingMode(NORMAL_DRAWING_MODE, true);
    const exited = stopDrawingMode(mode);
    expect(exited).toBe(NORMAL_DRAWING_MODE);
    expect(exited).toEqual({ active: false, restorePanel: false });
    expect(stopDrawingMode(exited)).toBe(exited);
    expect(stopDrawingMode(NORMAL_DRAWING_MODE)).toBe(NORMAL_DRAWING_MODE);
  });

  it('в обычном режиме panelAfterDrawing просто сохраняет текущее состояние панели', () => {
    expect(panelAfterDrawing(NORMAL_DRAWING_MODE, true)).toBe(true);
    expect(panelAfterDrawing(NORMAL_DRAWING_MODE, false)).toBe(false);
  });

  it('цикл вход→выход→вход→выход не накапливает состояние', () => {
    let mode: DrawingModeState = NORMAL_DRAWING_MODE;
    mode = startDrawingMode(mode, true);
    expect(panelAfterDrawing(mode, false)).toBe(true);
    mode = stopDrawingMode(mode);
    mode = startDrawingMode(mode, false);
    expect(mode).toEqual({ active: true, restorePanel: false });
    expect(panelAfterDrawing(mode, true)).toBe(false);
    mode = stopDrawingMode(mode);
    expect(mode).toBe(NORMAL_DRAWING_MODE);
  });

  it('вход из уже активного режима с другим флагом панели идемпотентен', () => {
    const active = startDrawingMode(NORMAL_DRAWING_MODE, false);
    expect(startDrawingMode(active, true)).toEqual({ active: true, restorePanel: false });
    expect(startDrawingMode(active, true)).toBe(active);
  });
});

describe('режим «Для рисования»: состав видимых элементов', () => {
  const normal = NORMAL_DRAWING_MODE;
  const drawing = startDrawingMode(NORMAL_DRAWING_MODE, true);

  it('обычный режим, панель закрыта, подсказка разрешена: кнопки и подсказка видны', () => {
    expect(projectUi(normal, false, true)).toEqual({
      topControls: true,
      panel: false,
      hint: true,
      drawingLayer: false,
    });
  });

  it('обычный режим, панель открыта: панель видна, подсказка скрыта, верхние кнопки на месте', () => {
    expect(projectUi(normal, true, true)).toEqual({
      topControls: true,
      panel: true,
      hint: false,
      drawingLayer: false,
    });
  });

  it('обычный режим: подсказка не показывается, если её запрещено показывать', () => {
    expect(projectUi(normal, false, false).hint).toBe(false);
    expect(projectUi(normal, true, false).hint).toBe(false);
  });

  it('режим рисования: виден только слой с «Вернуться», всё остальное скрыто', () => {
    for (const panelOpen of [false, true]) {
      for (const hintAllowed of [false, true]) {
        expect(projectUi(drawing, panelOpen, hintAllowed)).toEqual({
          topControls: false,
          panel: false,
          hint: false,
          drawingLayer: true,
        });
      }
    }
  });

  it('после выхода обычный режим снова показывает кнопки, подсказку и (если была открыта) панель', () => {
    const afterExit = stopDrawingMode(drawing);
    expect(afterExit.active).toBe(false);
    expect(projectUi(afterExit, panelAfterDrawing(drawing, false), true)).toEqual({
      topControls: true,
      panel: true,
      hint: false,
      drawingLayer: false,
    });
  });

  it('режим рисования не влияет на «запомненную» панель в обычном состоянии', () => {
    const closedAfter = stopDrawingMode(startDrawingMode(normal, false));
    expect(projectUi(closedAfter, panelAfterDrawing(startDrawingMode(normal, false), false), true)).toEqual({
      topControls: true,
      panel: false,
      hint: true,
      drawingLayer: false,
    });
  });

  it('в обычном режиме без подсказки (после первого поворота) подсказка не возвращается', () => {
    const ui = projectUi(normal, false, false);
    expect(ui.hint).toBe(false);
    expect(ui.topControls).toBe(true);
    expect(ui.drawingLayer).toBe(false);
  });
});
