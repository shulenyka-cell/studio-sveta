/**
 * Точка входа этапов 1–2 «Студия света».
 *
 * Здесь связаны состояние сцены, WebGL-рендерер, жесты холста, компактная
 * панель света, история отмены и режим «Для рисования». Камера и кадр зависят
 * только от размеров окна и масштаба: ни положение лампы, ни открытая панель,
 * ни вход/выход из режима рисования их не меняют.
 *
 * История операций (этап 2):
 *  - поворот/pinch на холсте — одна операция от первого касания до отпускания
 *    последнего пальца (переходы 1↔2 пальца её не разрывают);
 *  - ведение лампы по кругу и перетаскивание ползунка — по одному шагу на
 *    весь жест (границы сообщает LightPanel);
 *  - серия колеса мыши — один шаг после паузы WHEEL_GROUP_MS или перед любым
 *    другим действием;
 *  - каждый шаг клавиатуры (стрелки/Home/End/PageUp/PageDown) — отдельный шаг;
 *  - открытие/закрытие панели, вход/выход «Для рисования» и нулевые жесты
 *    историю не меняют.
 *
 * fix5: кнопка «Анимация» в панели света запускает равномерный обход модели
 * выбранной лампой (15°/с); весь пробег — один шаг истории, любое ручное
 * действие, отмена, закрытие панели и «Для рисования» его останавливают.
 * Шарики-маркеры источников света (renderer.ts) в «Для рисования» и в снимке
 * «В Фото» не показываются.
 */

import './style.css';
import {
  FRAME,
  SILHOUETTE_BOTTOM,
  bottomPanelHeight,
  computeFrame,
  isShortBottomLayout,
  layoutInfo,
  mirrorScreenX,
  panViewByPixels,
  sceneBackgroundCenter,
  transformPinchView,
} from './framing';
import {
  attachSceneGestures,
  DRAG_PITCH_DEG_PER_PX,
  DRAG_YAW_DEG_PER_PX,
  pointerIntent,
  wheelZoomFactor,
  type SceneGesturesHandle,
} from './gestures';
import {
  NORMAL_DRAWING_MODE,
  panelAfterDrawing,
  projectUi,
  startDrawingMode,
  stopDrawingMode,
  type DrawingModeState,
} from './drawingMode';
import { SceneHistory, ToolUndoStack, isUndoAvailable, sceneValuesEqual } from './history';
import { LightPanel, type LightOperationKind } from './light';
import { isAnalysisActive } from './analysis';
import { AnalysisPanel, type AnalysisOperationKind } from './analysisPanel';
import {
  COMPOSITION_READOUT_IDLE,
  COMPOSITION_READOUT_PICKER,
  COMPOSITION_READOUT_SIGHTING,
  CompositionPanel,
  drawCompositionOverlay,
  shouldForwardOverlayWheel,
  type CompositionTool,
} from './compositionPanel';
import {
  FRAME_INSET,
  formatColorSample,
  formatSegmentMeasure,
  fitFrameRect,
  freeStageRect,
  measureSegment,
  sampleStageBackground,
  type FrameFormat,
  type Point,
  type Rect,
  type RgbColor,
  type SegmentMeasure,
} from './composition';
import {
  SNAP_HOLD_MS,
  SNAP_MIN_PX,
  SightingHoldDetector,
  isHoldTimerTrusted,
  screenAngleDeg,
  sightingAxisLabel,
  sightingEventTime,
  sightingSnapSource,
  snapSightingPoint,
  type SightingAxisLabel,
  type SightingSnapSource,
} from './sighting';
import { nextAzimuth } from './lightAnimation';
import { LIGHT_TYPE_LABELS, MODIFIER_LABELS } from './lightTypes';
import {
  PNG_MIME_TYPE,
  canSharePngFile,
  canvasToPngBlob,
  canvasToPngBlobAsync,
  classifyShareFailure,
  composeExportCanvas,
  cropBackgroundPlacement,
  downloadBlob,
  findPhotoRatio,
  formatPhotoFileName,
  freePngSize,
  photoFormatNoteText,
  photoTonalVariantAriaLabel,
  releaseCanvas,
  resolvePhotoRenderPass,
  resolvePickerBackgroundRgb,
  supportsPngFileShare,
  type PhotoVariant,
} from './photoExport';
import { drawStudyOverlay } from './compositionExport';
import { prefersTouchQuality } from './quality';
import {
  StudioScene,
  resolvePersistableState,
  rollbackFailedSubjectState,
  type SceneErrorKind,
} from './renderer';
import { ScenePanel, type ScenePickerOperationKind } from './scenePanel';
import { getBackdrop, getSurface } from './environment';
import { getSubject, isSubjectId, type SubjectId } from './subjects';
import {
  LAMP_SLOTS,
  getBrowserStorage,
  getLamp,
  isLightColorId,
  isLightColorValue,
  lightColorCss,
  lightSettingsEqual,
  loadSceneState,
  saveSceneState,
  withAzimuth,
  withAddedSecondLight,
  withAddedThirdLight,
  withHasRotated,
  withRemovedSecondLight,
  withRemovedThirdLight,
  withRotation,
  withSubject,
  type LampSlot,
  type SceneState,
  type StateStorage,
} from './state';
import { remoteSceneFromStorageEvent } from './tabSync';

/** Пауза, после которой серия wheel-событий считается одной законченной операцией. */
const WHEEL_GROUP_MS = 300;
/** Задержка отложенной записи обычных изменений сцены (мс). */
const SAVE_DEBOUNCE_MS = 140;
/** Интервал троттлинга записи во время анимации света (мс): без сброса таймера на каждый кадр. */
const ANIMATION_SAVE_THROTTLE_MS = 500;
/** Сколько держится неназойливая плашка «Изменение отменено». */
const UNDO_TOAST_MS = 1800;
/** Сколько держится сообщение о переданном снимке. */
const SAVE_NOTICE_MS = 3600;

/**
 * Верхняя граница силуэта любой модели этапа 7 в условных единицах сцены.
 * Выше всех поднимается куб: с наклоном его верх ≈ 4,28; у Давида 3,61, у шара
 * 3,6, у обрубовки 3,28; анатомические головы и гипсовая девушка поднимаются не
 * выше ≈ 3,4, череп — 2,78, учебные фрагменты — 2,5, яблоко и лимон — до 3,0. При крупном
 * тексте и в узком окне запас
 * сверху рассчитывается по этой границе, чтобы кнопки не касались моделей.
 * Вернуться к прежнему порогу 4,0 нельзя: куб (≈ 4,28) оказался бы выше границы.
 */
const SILHOUETTE_TOP = 4.6;
/**
 * Наибольший подъём pivot при наклоне ±24° на активной поверхности (куб:
 * ≈ 1.53). Учитывается в верхнем отступе кадра только когда поверхность
 * выбрана; без неё прежний расчёт и кадр не меняются.
 */
const MAX_ENV_LIFT = 1.55;

const DRAWING_MODE_CANVAS_LABEL =
  'Объёмная гипсовая модель. Режим для рисования: кадр заблокирован. Нажмите «Вернуться», чтобы возобновить управление.';

/** Короткие подсказки по типу основного указателя (мышь или касание). */
const HINT_TOUCH = 'Проведи пальцем, чтобы повернуть модель';
const HINT_MOUSE = 'Проведите мышью, чтобы повернуть модель';
const COMPOSITION_HINT_TOUCH = 'Два пальца: сдвиг кадра; сведение и разведение — масштаб.';
const COMPOSITION_HINT_MOUSE =
  'Сдвиг кадра: правая кнопка мыши или Пробел + левая кнопка. Колесо — масштаб.';

const LIVE_UNDO = 'Изменение отменено';

type PanelOperationSource = LightOperationKind | AnalysisOperationKind | ScenePickerOperationKind;
type OperationSource = PanelOperationSource | 'canvas' | 'animation';

const PANEL_OPERATION_SOURCES: readonly PanelOperationSource[] = [
  'orbit',
  'height',
  'brightness',
  'threshold',
  'squint',
  'backdrop-picker',
  'surface-picker',
];
/** Какая панель открыта сейчас: «Свет», «Модель» или «Анализ». Одновременно только одна. */
type PanelKind = 'light' | 'model' | 'analysis';

function byId<T extends Element>(id: string): T {
  const element = document.getElementById(id);
  if (!element) throw new Error(`Не найден элемент #${id}`);
  return element as unknown as T;
}

const app = byId<HTMLElement>('app');
const canvas = byId<HTMLCanvasElement>('scene');
const loading = byId<HTMLElement>('loading');
const hint = byId<HTMLElement>('hint');
const topControls = byId<HTMLElement>('top-controls');
const trigger = byId<HTMLButtonElement>('light-trigger');
const modelTrigger = byId<HTMLButtonElement>('model-trigger');
const analysisTrigger = byId<HTMLButtonElement>('analysis-trigger');
const undoButton = byId<HTMLButtonElement>('undo');
const drawingStart = byId<HTMLButtonElement>('drawing-start');
const photoSave = byId<HTMLButtonElement>('photo-save');
const drawingLayer = byId<HTMLElement>('drawing-layer');
const drawingReturn = byId<HTMLButtonElement>('drawing-return');
const toast = byId<HTMLElement>('toast');
const saveNotice = byId<HTMLElement>('save-notice');
const liveStatus = byId<HTMLElement>('sr-status');
const panel = byId<HTMLElement>('light-panel');
const modelPanel = byId<HTMLElement>('model-panel');
const analysisPanelElement = byId<HTMLElement>('analysis-panel');
const modelDone = byId<HTMLButtonElement>('model-done');
const modelCards = Array.from(modelPanel.querySelectorAll<HTMLButtonElement>('[data-subject]'));
const modelThumbs = Array.from(modelPanel.querySelectorAll<HTMLImageElement>('img[data-thumb]'));
const fatal = byId<HTMLElement>('fatal');
const fatalTitle = fatal.querySelector<HTMLElement>('.fatal-title');
const fatalText = byId<HTMLElement>('fatal-text');
const saveFallback = byId<HTMLDialogElement>('save-fallback');
const saveFallbackText = byId<HTMLElement>('save-fallback-text');
const saveFallbackHint = byId<HTMLElement>('save-fallback-hint');
const saveToFiles = byId<HTMLButtonElement>('save-to-files');
const saveFallbackClose = byId<HTMLButtonElement>('save-fallback-close');
const photoFormat = byId<HTMLDialogElement>('photo-format');
const photoFormatNote = byId<HTMLParagraphElement>('photo-format-note');
const photoFormatClose = byId<HTMLButtonElement>('photo-format-cancel');
const photoFormatSave = byId<HTMLButtonElement>('photo-format-save');
const photoRatioButtons = Array.from(photoFormat.querySelectorAll<HTMLButtonElement>('[data-ratio]'));
const photoVariantButtons = Array.from(
  photoFormat.querySelectorAll<HTMLButtonElement>('[data-photo-variant]'),
);
const photoFreeGlyph = photoFormat.querySelector<HTMLElement>('#photo-ratio-free .ratio-glyph');
const compositionOverlay = byId<SVGSVGElement>('composition-overlay');
const compositionControlsHint = byId<HTMLElement>('composition-controls-hint');

let normalCanvasLabel = canvas.getAttribute('aria-label') ?? '';

/** Панель и кнопка-открыватель для каждого вида панели. */
function panelElementFor(kind: PanelKind): HTMLElement {
  return kind === 'model' ? modelPanel : kind === 'analysis' ? analysisPanelElement : panel;
}

function panelTriggerFor(kind: PanelKind): HTMLButtonElement {
  return kind === 'model' ? modelTrigger : kind === 'analysis' ? analysisTrigger : trigger;
}

// Миниатюры моделей лежат в public/ui/models; путь учитывает base сборки.
for (const image of modelThumbs) {
  const relative = image.dataset.thumb;
  if (relative) image.src = `${import.meta.env.BASE_URL}${relative}`;
}

const storage: StateStorage | null = getBrowserStorage();
let state: SceneState = loadSceneState(storage);
let scene: StudioScene | null = null;
let lightPanel: LightPanel | null = null;
let scenePanel: ScenePanel | null = null;
let analysisPanel: AnalysisPanel | null = null;
let compositionPanel: CompositionPanel | null = null;
let gestures: SceneGesturesHandle | null = null;
/** Какая лампа выбрана для настройки. Только интерфейс: не история и не localStorage. */
let activeLamp: LampSlot = 'primary';
let ready = false;
/**
 * Идёт загрузка выбранной модели: на экране ещё прежняя, а рендерер ждёт новую.
 * Пока флаг поднят, «Для рисования» и «В Фото» недоступны (ишак 3): иначе кадр
 * заблокировался бы со старой моделью, а снимок молча экспортировал бы её же.
 */
let subjectLoading = false;
/** Последняя модель, успешно загруженная и подтверждённая рендерером (#9). */
let confirmedSubject: SubjectId | null = null;
/**
 * Была попытка сохранить состояние, пока `state.subject` ещё грузился: после
 * подтверждения загрузки нужно дозаписать новый `subject` в localStorage (#9).
 */
let pendingSubjectSave = false;
/** WebGL-контекст временно потерян; сцена ждёт восстановления браузером (#12). */
let contextLost = false;
let panelOpen = false;
/** Какая панель открыта (при panelOpen = true). */
let openedPanel: PanelKind = 'light';
/** Какую панель вернуть после выхода из «Для рисования». */
let panelKindToRestore: PanelKind = 'light';
let fatalShown = false;
let saveTimer: number | null = null;
let animationSaveTimer: number | null = null;

const history = new SceneHistory();
let drawingMode: DrawingModeState = NORMAL_DRAWING_MODE;
/**
 * Идущая анимация света: какую лампу ведём (выбрана в момент запуска и до
 * конца пробега не меняется), идентификатор кадра requestAnimationFrame,
 * время предыдущего кадра и факт реального сдвига азимута. null — анимация не идёт.
 */
let lightAnimation: { slot: LampSlot; rafId: number; lastTickMs: number; moved: boolean } | null = null;

/** Активные непрерывные операции (холст, лампа, ползунок). Одна — один шаг истории. */
const activeSources = new Set<OperationSource>();
let operationBase: SceneState | null = null;
/** Начало текущей серии колеса мыши; null — серии нет. */
let wheelBase: SceneState | null = null;
let wheelTimer: number | null = null;
let toastTimer: number | null = null;
let liveTimer: number | null = null;
let saveNoticeTimer: number | null = null;
/** PNG, подготовленный к «Фото» и оставленный про запас для «Файлов». */
let pendingSave: { blob: Blob; fileName: string } | null = null;
/** Системное меню уже открыто: второй снимок поверх него не готовим. */
let photoBusy = false;
/**
 * Выбор в диалоге «В Фото»: только интерфейс (не состояние сцены, не история).
 * При каждом открытии формат берётся из state.composition.frame, вид — «Чистый».
 */
let photoFormatSelection: FrameFormat = 'free';
let photoVariantSelection: PhotoVariant = 'clean';
/** Закрытие окна сохранения произошло после запуска записи в «Файлы». */
let closedAfterFiles = false;
/** Центр градиента фона, тот же, что записан в CSS-переменные сцены. */
let sceneCenterXPercent = 50;
let sceneCenterYPercent = 38;

/* --- Композиция и визирование: временное UI-состояние (не в истории) --- */
/** Активный инструмент: «Визир», «Пипетка» или null. Вкладка и замеры в сцену не пишутся. */
let activeCompositionTool: CompositionTool = null;
/** Итог замера: точки в CSS px свободной области (b — уже с учётом фиксации) и результат. */
interface SightingResult {
  a: Point;
  b: Point;
  measure: SegmentMeasure;
  snapped: boolean;
  axisLabel: SightingAxisLabel | null;
  snapSource: SightingSnapSource | null;
}

/**
 * Черновик линии: a — неподвижная начальная точка, rawB — фактическое
 * положение указателя, b — отображаемый/итоговый конец (снапнутый или rawB).
 */
interface SightingDraft {
  pointerId: number;
  pointerType: string;
  a: Point;
  rawB: Point;
  b: Point;
  snapped: boolean;
  snapSource: SightingSnapSource | null;
  axisLabel: SightingAxisLabel | null;
  /** Shift удерживается (на момент pointerdown или по keydown/keyup во время ведения). */
  shiftDown: boolean;
  /** Длительное удержание пальца/стилуса сработало и держится до отпускания. */
  holdEngaged: boolean;
  /** Детектор удержания: только для touch/pen, у мыши null. */
  hold: SightingHoldDetector | null;
  holdTimer: number | null;
  /** Момент срабатывания запланированной проверки удержания по часам обработки (performance.now). */
  holdCheckAt: number | null;
  /** Последние client-координаты указателя (для передачи камере при хендофе). */
  clientX: number;
  clientY: number;
  /** Подпись последнего выставленного readout черновика (чтобы не дёргать live-регион). */
  readoutKey: string;
}

/** Последняя проба пипетки: позиция в SVG (CSS px), HEX и данные readout. */
interface PickerSampleState {
  readonly x: number;
  readonly y: number;
  readonly hex: string;
  readonly text: string;
  readonly lightnessPct: number;
  readonly rgb: string;
  readonly source: 'scene' | 'stage';
}

interface CompositionToolSnapshot {
  readonly sightingResult: SightingResult | null;
  readonly pickerSample: PickerSampleState | null;
}

/** Последний завершённый замер визира. */
let sightingResult: SightingResult | null = null;
/** Текущий черновик линии под пальцем/стилусом/мышью. */
let sightingDraft: SightingDraft | null = null;
/** Последняя проба пипетки: позиция в SVG (CSS px) и HEX для маркера/readout. */
let pickerSample: PickerSampleState | null = null;
/** Временный стек отмены замеров визира и проб пипетки (#33). */
const toolUndoStack = new ToolUndoStack<CompositionToolSnapshot>();
/** Указатель, захваченный оверлеем (основной; координаты нужны для передачи камере). */
let compositionPointer: {
  pointerId: number;
  pointerType: string;
  clientX: number;
  clientY: number;
} | null = null;
/**
 * Хендоф двух пальцев камере: черновик визира отменён, оба указателя уже в
 * GestureTracker, а оверлей до завершения жеста (onGestureEnd) не перехватывает ввод.
 */
let sightingHandoff = false;
/**
 * Двухпальцевый жест камеры (или ПКМ/Пробел + ЛКМ), начатый на оверлее
 * активного инструмента «Визир»/«Пипетка». Пока он идёт, оверлей не
 * перехватывает ввод; инструмент остаётся активным и возвращается в строй
 * после отпускания всех указателей (жест — один шаг истории 'canvas').
 */
let overlayCameraActive = false;
/**
 * Зажат Пробел: ЛКМ на холсте или оверлее перемещает кадр вместо вращения
 * или работы инструмента. Флаг — только модификатор ввода, не состояние сцены.
 */
let spacePanActive = false;
/**
 * Пробел в текущем нажатии уже сработал как модификатор камеры: на keyup не
 * даём браузеру «нажать» им сфокусированную кнопку.
 */
let spacePanUsed = false;
/** Пробел физически зажат (наш keydown был без keyup) — для подавления клика в диалоге. */
let spaceHeld = false;
/** Прямоугольник свободной области, по которому сейчас построен оверлей. */
let compositionOverlayRect: Rect | null = null;
let compositionOverlayKey = '';
let compositionOverlayFrame: number | null = null;

/** Измеренная нижняя граница верхних кнопок (CSS px), не зависит от открытой панели. */
let measuredControlsBottom = 0;
/** Дополнительный верхний отступ кадра для тесных раскладок с крупным текстом. */
let reserveTop = 0;

/* ------------------------------------------------------------------ */
/* Сохранение состояния                                                */
/* ------------------------------------------------------------------ */

function cancelPendingSaves(): void {
  if (saveTimer !== null) {
    window.clearTimeout(saveTimer);
    saveTimer = null;
  }
  if (animationSaveTimer !== null) {
    window.clearTimeout(animationSaveTimer);
    animationSaveTimer = null;
  }
}

function persistSceneState(): void {
  const safe = resolvePersistableState(state, confirmedSubject);
  if (!safe) return;
  pendingSubjectSave = safe.subject !== state.subject;
  saveSceneState(storage, safe);
}

function flushSave(): void {
  cancelPendingSaves();
  persistSceneState();
}

function scheduleSave(): void {
  if (animationSaveTimer !== null) {
    window.clearTimeout(animationSaveTimer);
    animationSaveTimer = null;
  }
  if (saveTimer !== null) window.clearTimeout(saveTimer);
  saveTimer = window.setTimeout(flushSave, SAVE_DEBOUNCE_MS);
}

/**
 * Троттленная запись во время анимации света: таймер не пересоздаётся на
 * каждом кадре rAF (60–120 FPS), а снимок пишется не чаще раза в 500 мс.
 * При остановке анимации вызывается обычный scheduleSave() для записи итога.
 */
function scheduleAnimationSave(): void {
  if (animationSaveTimer !== null) return;
  animationSaveTimer = window.setTimeout(() => {
    animationSaveTimer = null;
    persistSceneState();
  }, ANIMATION_SAVE_THROTTLE_MS);
}

window.addEventListener('pagehide', flushSave);
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') flushSave();
});

/**
 * Синхронизация сцены между вкладками (ишак #6). Событие `storage` браузер
 * присылает только в остальные вкладки того же origin, поэтому принятую сцену
 * не сохраняем обратно (иначе вкладки пересылали бы её по кругу) и не пишем в
 * историю отмены этой вкладки. Если здесь уже идёт своё действие (жест, серия
 * колеса, анимация лампы) или запись вот-вот случится (saveTimer), входящий
 * снимок пропускается: локальная правка свежее и сама разойдётся по вкладкам.
 */
window.addEventListener('storage', (event) => {
  if (!ready || fatalShown || drawingMode.active || storage === null) return;
  const incoming = remoteSceneFromStorageEvent(event);
  if (!incoming) return;
  if (
    saveTimer !== null ||
    animationSaveTimer !== null ||
    activeSources.size > 0 ||
    wheelTimer !== null ||
    lightAnimation !== null
  ) {
    return;
  }
  const hadSurface = state.surface !== null;
  state = incoming;
  pendingSubjectSave = false;
  toolUndoStack.clear();
  // Как и при отмене: если выбранной лампы в чужой сцене нет, активной снова
  // становится первая; иначе выбор лампы (только интерфейс) сохраняется.
  if (!getLamp(state, activeLamp)) activeLamp = 'primary';
  scene?.apply(state);
  lightPanel?.sync(state, activeLamp);
  scenePanel?.sync(state);
  analysisPanel?.sync(state);
  syncSubjectUi();
  if (hadSurface !== (state.surface !== null)) refreshLayout();
  updateHint();
  syncCompositionView();
});

/* ------------------------------------------------------------------ */
/* Подсказка первого запуска, плашка и озвучка                         */
/* ------------------------------------------------------------------ */

function updateHint(): void {
  const show = ready && !state.hasRotated && !panelOpen && !fatalShown && !drawingMode.active;
  hint.classList.toggle('is-hidden', !show);
  hint.setAttribute('aria-hidden', show ? 'false' : 'true');
}

const coarsePointerQuery =
  typeof window.matchMedia === 'function' ? window.matchMedia('(pointer: coarse)') : null;

/** Сенсорный ли основной указатель: от этого зависят только тексты подсказок. */
function prefersTouchHints(): boolean {
  return coarsePointerQuery ? coarsePointerQuery.matches : false;
}

/** Подсказка на вкладке «Композиция»: мышь или касание. */
function syncControlHints(): void {
  const text = prefersTouchHints() ? COMPOSITION_HINT_TOUCH : COMPOSITION_HINT_MOUSE;
  if (compositionControlsHint.textContent !== text) compositionControlsHint.textContent = text;
}

function isSpaceKey(event: KeyboardEvent): boolean {
  return event.key === ' ' || event.key === 'Spacebar' || event.code === 'Space';
}

/** Фокус на холсте/body: только там Пробел прокрутил бы страницу, поэтому только там preventDefault. */
function isCanvasOrBodyTarget(target: EventTarget | null): boolean {
  return target === canvas || target === document.body || target === document.documentElement;
}

function syncSpacePanUi(): void {
  app.classList.toggle('is-space-pan', spacePanActive);
}

/** Снимает модификатор перемещения (отпускание Пробела, blur, открытие диалога, рисование). */
function resetSpacePan(): void {
  const wasActive = spacePanActive;
  spacePanActive = false;
  spacePanUsed = false;
  spaceHeld = false;
  if (wasActive) syncSpacePanUi();
}

/**
 * Открылся модальный диалог: модификатор снимается, но если Пробел ещё
 * физически зажат, его keyup будет подавлен и не «нажмёт» кнопку в диалоге.
 */
function suspendSpacePanForDialog(): void {
  if (spacePanActive || spaceHeld) spacePanUsed = true;
  spacePanActive = false;
  syncSpacePanUi();
}

/** Пробел использован как модификатор камеры в текущем нажатии. */
function markSpacePanUsed(): void {
  if (spacePanActive) spacePanUsed = true;
}

/** Текст для VoiceOver (role="status"): повтор одного текста тоже озвучивается. */
function announce(text: string): void {
  if (liveTimer !== null) window.clearTimeout(liveTimer);
  liveStatus.textContent = '';
  liveTimer = window.setTimeout(() => {
    liveTimer = null;
    liveStatus.textContent = text;
  }, 30);
}

function hideToast(): void {
  if (toastTimer !== null) {
    window.clearTimeout(toastTimer);
    toastTimer = null;
  }
  toast.hidden = true;
}

function showUndoFeedback(): void {
  if (drawingMode.active || fatalShown) return;
  hideSaveNotice();
  if (toastTimer !== null) window.clearTimeout(toastTimer);
  toast.hidden = false;
  toastTimer = window.setTimeout(() => {
    toastTimer = null;
    toast.hidden = true;
  }, UNDO_TOAST_MS);
  announce(LIVE_UNDO);
}

/**
 * Приводит интерфейс к выбранной модели: активная карточка в панели «Модель»
 * (цвет и галочка + aria-pressed), подпись холста для VoiceOver и подсказка
 * кнопки «Модель». Во время рисования подпись холста не трогаем — там своя.
 */
function syncSubjectUi(): void {
  const subject = getSubject(state.subject);
  normalCanvasLabel = subject.canvasLabel;
  if (!drawingMode.active && !fatalShown) canvas.setAttribute('aria-label', normalCanvasLabel);
  for (const card of modelCards) {
    card.setAttribute('aria-pressed', card.dataset.subject === state.subject ? 'true' : 'false');
  }
  const backdropName = state.backdrop ? `фон — ${getBackdrop(state.backdrop.id).name}` : 'без фона';
  const surfaceName = state.surface ? `поверхность — ${getSurface(state.surface.id).name}` : 'без поверхности';
  modelTrigger.setAttribute(
    'aria-label',
    `Сцена: ${subject.name}, ${backdropName}, ${surfaceName}. Выбрать модель, фон и поверхность`,
  );
  modelPanel.dataset.subject = state.subject;
  modelPanel.dataset.activeBackdrop = state.backdrop?.id ?? 'none';
  modelPanel.dataset.activeSurface = state.surface?.id ?? 'none';
}

/* ------------------------------------------------------------------ */
/* Снимок «В Фото» и запасной путь в «Файлы» (этап 3)                 */
/* ------------------------------------------------------------------ */

type SaveFallbackReason = 'unsupported' | 'denied' | 'failed';

const SAVE_FALLBACK_TEXT: Record<SaveFallbackReason, string> = {
  unsupported:
    'Этот браузер не умеет передавать снимок в «Фото». Сцена осталась на месте — картинку можно сохранить в «Файлы» как PNG.',
  denied:
    'Доступ к «Фото» не разрешён. Сцена осталась на месте — картинку можно сохранить в «Файлы» как PNG.',
  failed:
    'Сохранить снимок в «Фото» не получилось. Сцена осталась на месте — попробуйте сохранить картинку в «Файлы» как PNG.',
};

function hideSaveNotice(): void {
  if (saveNoticeTimer !== null) {
    window.clearTimeout(saveNoticeTimer);
    saveNoticeTimer = null;
  }
  saveNotice.hidden = true;
}

/** Видимое сообщение о снимке; VoiceOver слышит его через общий live-регион. */
function showSaveNotice(message: string, duration = SAVE_NOTICE_MS): void {
  if (drawingMode.active || fatalShown) return;
  hideSaveNotice();
  saveNotice.textContent = message;
  saveNotice.hidden = false;
  saveNoticeTimer = window.setTimeout(() => {
    saveNoticeTimer = null;
    saveNotice.hidden = true;
  }, duration);
  announce(message);
}

/**
 * Прокручивает диалог к началу. При крупном тексте содержимое выше
 * max-height, а фокус на кнопке внизу заставляет браузер (Firefox 162)
 * прокрутить диалог вниз ещё до отрисовки. Сброс повторяется в следующем
 * кадре — на случай, если браузер докрутит контейнер после фокуса.
 */
function resetDialogScroll(dialog: HTMLDialogElement): void {
  dialog.scrollTop = 0;
  requestAnimationFrame(() => {
    if (dialog.open) dialog.scrollTop = 0;
  });
}

function presentSaveFallback(reason: SaveFallbackReason): void {
  if (!pendingSave) return;
  // Открытое модальное окно не должно оставить «зажатый» Пробел после закрытия.
  suspendSpacePanForDialog();
  hideSaveNotice();
  saveFallbackText.textContent = SAVE_FALLBACK_TEXT[reason];
  const showHint = reason === 'denied';
  saveFallbackHint.hidden = !showHint;
  if (showHint) {
    saveFallbackHint.textContent =
      'Проверьте разрешение Safari на доступ к «Фото» в Настройках iPad или сохраните картинку в «Файлы».';
  }
  if (!saveFallback.open) {
    if (typeof saveFallback.showModal === 'function') saveFallback.showModal();
    else saveFallback.setAttribute('open', '');
  }
  saveToFiles.focus({ preventScroll: true });
  resetDialogScroll(saveFallback);
  announce(SAVE_FALLBACK_TEXT[reason]);
}

function afterShareFailure(error: unknown): void {
  const kind = classifyShareFailure(error);
  if (kind === 'cancelled') {
    pendingSave = null;
    showSaveNotice('Сохранение отменено. Сцена осталась прежней.', 2600);
    return;
  }
  presentSaveFallback(kind);
}

/**
 * «В Фото» открывает компактный выбор формата и вида снимка. Снимок повторяет
 * рамку композиции на экране: камера, положение и масштаб модели те же, что
 * видит художник, без дополнительного центрирования. Выбор в диалоге — только
 * интерфейс: состояние сцены, свет, история отмены, панель, масштаб и
 * localStorage не меняются, а экранная рамка остаётся прежней.
 */
function focusPhotoSave(): void {
  if (ready && !fatalShown && !drawingMode.active && !photoSave.hidden && !photoSave.disabled) {
    photoSave.focus({ preventScroll: true });
  }
}

/** Значение data-ratio кнопки → формат композиции; неизвестное — «Свободно». */
function readPhotoFormat(value: string | null | undefined): FrameFormat {
  if (value === 'free') return 'free';
  return findPhotoRatio(value)?.id ?? 'free';
}

function readPhotoVariant(value: string | null | undefined): PhotoVariant {
  return value === 'tonal' || value === 'study' ? value : 'clean';
}

/** Глиф «Свободно» показывает фактические пропорции свободной области кадра. */
function updateFreeGlyphAspect(): void {
  if (!photoFreeGlyph) return;
  const rect = compositionOverlayRect;
  const width = rect && rect.width > 0 ? rect.width : 1;
  const height = rect && rect.height > 0 ? rect.height : 1;
  photoFreeGlyph.style.setProperty('--ratio-w', String(width));
  photoFreeGlyph.style.setProperty('--ratio-h', String(height));
  photoFreeGlyph.style.setProperty('--glyph-ratio', String(width / height));
}

function reflectPhotoFormatDialog(): void {
  const silhouetteActive = state.composition.silhouette;
  const analysisActive = isAnalysisActive(state.analysis);
  photoFormatNote.textContent = photoFormatNoteText(silhouetteActive, analysisActive);
  for (const button of photoRatioButtons) {
    const active = readPhotoFormat(button.dataset.ratio) === photoFormatSelection;
    button.setAttribute('aria-pressed', active ? 'true' : 'false');
    button.classList.toggle('is-active', active);
  }
  for (const button of photoVariantButtons) {
    const variant = readPhotoVariant(button.dataset.photoVariant);
    const active = variant === photoVariantSelection;
    button.setAttribute('aria-pressed', active ? 'true' : 'false');
    button.classList.toggle('is-active', active);
    if (variant === 'tonal') {
      button.setAttribute('aria-label', photoTonalVariantAriaLabel(silhouetteActive, analysisActive));
    }
  }
}

function showPhotoFormat(): void {
  if (photoFormat.open) return;
  suspendSpacePanForDialog();
  hideSaveNotice();
  // Этап 23: предвыбор строго из рамки композиции на экране. Клик по чипам
  // в диалоге меняет только выбор снимка и не трогает state/history/рамку.
  photoFormatSelection = state.composition.frame;
  photoVariantSelection = 'clean';
  const button =
    photoRatioButtons.find((item) => readPhotoFormat(item.dataset.ratio) === photoFormatSelection) ??
    photoRatioButtons[0];
  updateFreeGlyphAspect();
  reflectPhotoFormatDialog();
  if (typeof photoFormat.showModal === 'function') photoFormat.showModal();
  else photoFormat.setAttribute('open', '');
  button?.focus({ preventScroll: true });
  resetDialogScroll(photoFormat);
}

function hidePhotoFormat(): void {
  if (photoFormat.open) photoFormat.close();
  else photoFormat.removeAttribute('open');
  focusPhotoSave();
}

function cancelPhotoFormat(): void {
  if (!photoFormat.open) return;
  hidePhotoFormat();
  pendingSave = null;
  showSaveNotice('Сохранение отменено. Сцена осталась прежней.', 2600);
}

function onPhotoSaveClick(): void {
  if (
    !ready ||
    fatalShown ||
    drawingMode.active ||
    subjectLoading ||
    contextLost ||
    photoBusy ||
    saveFallback.open ||
    photoFormat.open
  ) {
    return;
  }
  if (!scene) return;
  // Снимок фиксирует текущий кадр: бег лампы останавливается до открытия диалога.
  if (lightAnimation) stopLightAnimation();
  showPhotoFormat();
}

/** Клик по формату в диалоге — только выбор; экранная рамка и история не меняются. */
function selectPhotoFormat(button: HTMLButtonElement): void {
  if (photoBusy) return;
  photoFormatSelection = readPhotoFormat(button.dataset.ratio);
  reflectPhotoFormatDialog();
}

function selectPhotoVariant(button: HTMLButtonElement): void {
  if (photoBusy) return;
  photoVariantSelection = readPhotoVariant(button.dataset.photoVariant);
  reflectPhotoFormatDialog();
}

/**
 * Тон рендера для вида снимка: чистый — без анализа, с тоном — принудительно
 * с текущими настройками анализа (при «Оригинале» совпадает с чистым),
 * учебный — как на экране, плюс направляющие и линия визира поверх PNG.
 */
const PHOTO_VARIANT_TONE: Record<PhotoVariant, 'auto' | 'on' | 'off'> = {
  clean: 'off',
  tonal: 'on',
  study: 'auto',
};

/**
 * Область будущего PNG: ровно та же рамка, что нарисована на экране
 * (fitFrameRect с FRAME_INSET), либо вся свободная область для «Свободно».
 */
function photoCropRect(format: FrameFormat, area: Rect): Rect {
  if (format === 'free') return area;
  return fitFrameRect(format, area, FRAME_INSET) ?? area;
}

function savePhotoWithSelection(): void {
  if (!scene || subjectLoading || contextLost || photoBusy) return;
  if (!photoFormat.open) return;
  const format = readPhotoFormat(photoFormatSelection);
  const variant = readPhotoVariant(photoVariantSelection);
  const stageWidth = Math.max(1, app.clientWidth || canvas.clientWidth || window.innerWidth || 1);
  const stageHeight = Math.max(1, app.clientHeight || canvas.clientHeight || window.innerHeight || 1);
  const area = compositionOverlayRect ?? freeStageRect(stageWidth, stageHeight, reserveTop);
  const crop = photoCropRect(format, area);
  const ratio = findPhotoRatio(format);
  let png: { width: number; height: number };
  try {
    png = ratio ? { width: ratio.width, height: ratio.height } : freePngSize(crop.width, crop.height);
  } catch {
    // Модальный <dialog> находится в top-layer: закрываем его ДО показа уведомления (#14).
    hidePhotoFormat();
    pendingSave = null;
    showSaveNotice('Не удалось подготовить снимок. Сцена осталась прежней.', 3000);
    return;
  }
  hidePhotoFormat();
  const now = new Date();
  const fileName = formatPhotoFileName(now);
  const shouldUseFileShare = prefersTouchQuality() && supportsPngFileShare(navigator, fileName);

  let sceneCanvas: HTMLCanvasElement | null = null;
  let exportCanvas: HTMLCanvasElement | null = null;
  let handoffExportCanvasToAsync = false;
  let syncBlob: Blob | null = null;
  let syncFile: File | null = null;

  try {
    // Снимок — экранный кадр, обрезанный ровно по рамке: та же камера,
    // положение модели, масштаб, перспектива и поворот, без дополнительного
    // центрирования. Тон применяется временно и не меняет анализ на экране.
    const tone = PHOTO_VARIANT_TONE[variant];
    const pass = resolvePhotoRenderPass({
      silhouetteActive: state.composition.silhouette,
      analysisActive: isAnalysisActive(state.analysis),
      mirrored: state.analysis.mirrored,
      tone,
    });
    sceneCanvas = scene.renderPhoto(png.width, png.height, crop, tone);
    const placement = cropBackgroundPlacement(
      stageWidth,
      stageHeight,
      crop,
      png.width,
      png.height,
      sceneCenterXPercent,
      sceneCenterYPercent,
    );
    // Фон PNG согласован с выбранным проходом (#18): в силуэте «Чистый» и
    // «Учебный» получают светлое поле #dadad6, а «С тоном» — студийный градиент.
    exportCanvas = composeExportCanvas(sceneCanvas, placement, pass.background);
    // Первый временный холст 2360×2360 отпускаем сразу после переноса на exportCanvas,
    // чтобы не держать два больших 2D-буфера одновременно (#14).
    releaseCanvas(sceneCanvas);
    sceneCanvas = null;

    if (variant === 'study') {
      const context = exportCanvas.getContext('2d');
      if (context) {
        const scaleX = png.width / crop.width;
        // По вертикали масштаб может отличаться на долю процента: у «Свободно»
        // высота PNG округлена до чётного независимо от ширины.
        const scaleY = png.height / crop.height;
        const overlay = compositionOverlayRect;
        const sighting =
          sightingResult && overlay
            ? {
                a: {
                  x: (overlay.x + sightingResult.a.x - crop.x) * scaleX,
                  y: (overlay.y + sightingResult.a.y - crop.y) * scaleY,
                },
                b: {
                  x: (overlay.x + sightingResult.b.x - crop.x) * scaleX,
                  y: (overlay.y + sightingResult.b.y - crop.y) * scaleY,
                },
                measure: sightingResult.measure,
                // Зафиксированная Shift/магнитом линия на экране акцентная —
                // учебный снимок должен повторить тот же цвет и толщину.
                snapped: sightingResult.snapped,
              }
            : null;
        drawStudyOverlay(context, {
          guide: state.composition.guide,
          pngW: png.width,
          pngH: png.height,
          scale: scaleX,
          sighting,
        });
      }
    }

    if (shouldUseFileShare) {
      // На iPad/сенсорном устройстве с системным меню «Поделиться» кодируем
      // синхронно, чтобы уложиться в пользовательский жест Safari.
      syncBlob = canvasToPngBlob(exportCanvas);
      releaseCanvas(exportCanvas);
      exportCanvas = null;
      syncFile = new File([syncBlob], fileName, { type: PNG_MIME_TYPE, lastModified: now.getTime() });
    } else {
      // На компьютере и без файлового «Поделиться» используем асинхронный
      // canvas.toBlob: без лишней base64-копии и фриза основного потока (#14).
      const canvasForAsync = exportCanvas;
      const encoding = canvasToPngBlobAsync(canvasForAsync);
      handoffExportCanvasToAsync = true;
      photoBusy = true;
      void encoding
        .then(
          (asyncBlob) => {
            if (fatalShown || drawingMode.active) return;
            pendingSave = null;
            try {
              downloadBlob(asyncBlob, fileName);
            } catch {
              showSaveNotice('Не удалось начать скачивание снимка. Сцена осталась прежней.', 3000);
              return;
            }
            showSaveNotice('Снимок сохраняется в «Загрузки».');
          },
          () => {
            pendingSave = null;
            showSaveNotice('Не удалось подготовить снимок. Сцена осталась прежней.', 3000);
          },
        )
        .finally(() => {
          releaseCanvas(canvasForAsync);
          photoBusy = false;
        });
    }
  } catch {
    pendingSave = null;
    showSaveNotice('Не удалось подготовить снимок. Сцена осталась прежней.', 3000);
    return;
  } finally {
    releaseCanvas(sceneCanvas);
    if (!handoffExportCanvasToAsync) releaseCanvas(exportCanvas);
  }

  if (!shouldUseFileShare || !syncBlob || !syncFile) return;
  const blob = syncBlob;
  const file = syncFile;

  // Компьютер (точный указатель) и браузер без системного меню «Поделиться»
  // сразу скачивают PNG. На телефоне и планшете с поддержкой файл уходит в
  // системное меню; отказ или сбой ведут в запасное окно «Файлы».
  if (!canSharePngFile(navigator, file)) {
    pendingSave = null;
    try {
      downloadBlob(blob, fileName);
    } catch {
      showSaveNotice('Не удалось начать скачивание снимка. Сцена осталась прежней.', 3000);
      return;
    }
    showSaveNotice('Снимок сохраняется в «Загрузки».');
    return;
  }

  pendingSave = { blob, fileName };
  hideSaveNotice();
  photoBusy = true;
  let sharing: Promise<void>;
  try {
    sharing = navigator.share({ files: [file], title: 'Студия света' });
  } catch (error) {
    photoBusy = false;
    afterShareFailure(error);
    return;
  }
  Promise.resolve(sharing).then(
    () => {
      photoBusy = false;
      pendingSave = null;
      showSaveNotice('Снимок передан. Проверьте «Фото».');
    },
    (error) => {
      photoBusy = false;
      afterShareFailure(error);
    },
  );
}

saveToFiles.addEventListener('click', () => {
  if (!pendingSave) {
    if (saveFallback.open) saveFallback.close();
    return;
  }
  const { blob, fileName } = pendingSave;
  try {
    downloadBlob(blob, fileName);
  } catch {
    showSaveNotice('Не удалось начать сохранение в «Файлы». Сцена осталась прежней.', 3000);
    return;
  }
  pendingSave = null;
  closedAfterFiles = true;
  if (saveFallback.open) saveFallback.close();
  else saveFallback.removeAttribute('open');
  showSaveNotice('Снимок сохраняется в «Файлы».');
});

saveFallbackClose.addEventListener('click', () => {
  if (saveFallback.open) saveFallback.close();
  else saveFallback.removeAttribute('open');
});

saveFallback.addEventListener('close', () => {
  const savedToFiles = closedAfterFiles;
  closedAfterFiles = false;
  if (!savedToFiles) {
    pendingSave = null;
    announce('Сохранение отменено. Сцена осталась прежней.');
  }
  if (ready && !fatalShown && !drawingMode.active && !photoSave.disabled) {
    photoSave.focus({ preventScroll: true });
  }
});

/* ------------------------------------------------------------------ */
/* Состав видимых элементов управления                                 */
/* ------------------------------------------------------------------ */

function renderUi(): void {
  const alive = ready && !fatalShown;
  const ui = projectUi(drawingMode, panelOpen, alive && !state.hasRotated);

  const showTop = alive && ui.topControls;
  topControls.hidden = !showTop;
  undoButton.hidden = !showTop;
  drawingStart.hidden = !showTop;
  photoSave.hidden = !showTop;
  // Пока выбранная модель грузится или контекст WebGL восстанавливается, оба
  // действия ждут готовности сцены (как «Отменить», когда отменять нечего).
  const sceneBusy = subjectLoading || contextLost;
  drawingStart.disabled = sceneBusy;
  drawingStart.setAttribute('aria-disabled', sceneBusy ? 'true' : 'false');
  photoSave.disabled = sceneBusy;
  photoSave.setAttribute('aria-disabled', sceneBusy ? 'true' : 'false');

  const showTrigger = showTop && !panelOpen;
  trigger.hidden = !showTrigger;
  trigger.setAttribute('aria-expanded', panelOpen && showTop && openedPanel === 'light' ? 'true' : 'false');
  modelTrigger.hidden = !showTrigger;
  modelTrigger.setAttribute('aria-expanded', panelOpen && showTop && openedPanel === 'model' ? 'true' : 'false');
  analysisTrigger.hidden = !showTrigger;
  analysisTrigger.setAttribute(
    'aria-expanded',
    panelOpen && showTop && openedPanel === 'analysis' ? 'true' : 'false',
  );

  const showPanel = alive && ui.panel;
  const showLightPanel = showPanel && panelOpen && openedPanel === 'light';
  const showModelPanel = showPanel && panelOpen && openedPanel === 'model';
  const showAnalysisPanel = showPanel && panelOpen && openedPanel === 'analysis';
  panel.hidden = !showLightPanel;
  modelPanel.hidden = !showModelPanel;
  analysisPanelElement.hidden = !showAnalysisPanel;
  app.dataset.panel = showPanel && panelOpen ? 'open' : 'closed';
  app.dataset.panelKind = showPanel && panelOpen ? openedPanel : 'none';

  updateHint();

  const showLayer = alive && ui.drawingLayer;
  drawingLayer.hidden = !showLayer;
  // В режиме рисования подсказка не просто прозрачна, а полностью убрана из
  // разметки и дерева доступности — на экране и для VoiceOver остаётся только «Вернуться».
  hint.hidden = showLayer;
  if (!showLayer) hideToast();

  app.dataset.mode = alive && drawingMode.active ? 'drawing' : 'normal';
  app.dataset.canUndo = canUndoNow() ? 'true' : 'false';
  syncCompositionView();
}

function syncLoadingBanner(): void {
  if (fatalShown) {
    loading.hidden = true;
    return;
  }
  if (contextLost) {
    loading.textContent = 'Восстанавливаем сцену…';
    loading.hidden = false;
    return;
  }
  if (!ready || subjectLoading) {
    loading.textContent = 'Загружаем модель…';
    loading.hidden = false;
    return;
  }
  loading.hidden = true;
}

function showFatal(kind: SceneErrorKind): void {
  // Бег лампы не должен пережить фатальную ошибку: останавливаем и фиксируем
  // накопленный шаг истории (если он есть), затем гасим всё остальное.
  stopLightAnimation();
  endPanelOperations();
  // Этап 23: фатальная ошибка снимает инструменты композиции, линию/пробу и оверлей.
  compositionPanel?.deactivateTools();
  cancelCompositionPointer();
  activeCompositionTool = null;
  clearCompositionTransients();
  fatalShown = true;
  ready = false;
  subjectLoading = false;
  contextLost = false;
  pendingSubjectSave = false;
  pendingSave = null;
  photoBusy = false;
  hideSaveNotice();
  resetSpacePan();
  overlayCameraActive = false;
  if (saveFallback.open) saveFallback.close();
  if (photoFormat.open) photoFormat.close();
  panelOpen = false;
  drawingMode = NORMAL_DRAWING_MODE;
  activeSources.clear();
  operationBase = null;
  wheelBase = null;
  hideToast();
  syncLoadingBanner();
  app.dataset.ready = 'false';
  canvas.setAttribute('aria-label', normalCanvasLabel);
  renderUi();
  if (fatalTitle) {
    fatalTitle.textContent = kind === 'webgl' ? 'Не удалось открыть 3D-сцену' : 'Не удалось загрузить модель';
  }
  fatalText.textContent =
    kind === 'webgl'
      ? 'Обновите страницу. Если сцена не появилась, откройте её в Safari или другом современном браузере с включённым WebGL.'
      : 'Проверьте подключение к интернету и обновите страницу. Если ошибка повторяется, попробуйте открыть сайт чуть позже.';
  fatal.hidden = false;
}

function markReady(): void {
  ready = true;
  fatalShown = false;
  syncLoadingBanner();
  app.dataset.ready = 'true';
  scene?.apply(state);
  syncSubjectUi();
  scenePanel?.sync(state);
  renderUi();
  updateUndoHistoryUi();
  refreshLayout();
}

/* ------------------------------------------------------------------ */
/* История: кнопка «Отменить» и группировка операций                   */
/* ------------------------------------------------------------------ */

function hasActiveLightAnimationDelta(): boolean {
  return (
    lightAnimation !== null &&
    lightAnimation.moved &&
    operationBase !== null &&
    !sceneValuesEqual(state, operationBase)
  );
}

function canUndoNow(): boolean {
  return isUndoAvailable({
    historyCanUndo: history.canUndo,
    hasActiveLightAnimationDelta: hasActiveLightAnimationDelta(),
  });
}

function updateUndoHistoryUi(): void {
  const canUndo = canUndoNow();
  const hadFocus = document.activeElement === undoButton;
  undoButton.disabled = !canUndo;
  undoButton.setAttribute('aria-disabled', canUndo ? 'false' : 'true');
  app.dataset.canUndo = canUndo ? 'true' : 'false';
  if (!canUndo && hadFocus && !undoButton.hidden) {
    // Сфокусированная «серая» кнопка теряет фокус в браузере — переводим его
    // на следующую логичную кнопку, чтобы клавиатурный пользователь не потерялся.
    drawingStart.focus({ preventScroll: true });
  }
}

function commitOperation(before: SceneState, after: SceneState = state): boolean {
  const added = history.commit(before, after);
  if (added) {
    // Новое изменение сцены важнее прежних замеров/проб: стек инструмента сбрасываем (#33).
    toolUndoStack.clear();
    updateUndoHistoryUi();
  }
  return added;
}

/** Начало непрерывной операции: общая точка отсчёта для всех активных источников. */
function beginContinuous(source: OperationSource): void {
  if (drawingMode.active || fatalShown || !ready) return;
  // Любой новый непрерывный жест (холст, схема света, ползунок, пикер) сначала
  // останавливает и коммитит анимацию света отдельным шагом истории, чтобы не
  // склеивать её с ручным действием и сохранять хронологический порядок Undo.
  if (lightAnimation && source !== 'animation') stopLightAnimation();
  if (activeSources.size === 0) {
    flushWheelGroup();
    operationBase = state;
  }
  activeSources.add(source);
}

/**
 * Закрывает текущую непрерывную операцию. keepOpen=true используется перед
 * отменой: шаг фиксируется, но продолжающийся жест начинает новый отсчёт.
 */
function finalizeActiveOperations(keepOpen: boolean): void {
  if (activeSources.size === 0) return;
  const base = operationBase;
  if (keepOpen) operationBase = state;
  if (base) commitOperation(base, state);
  if (!keepOpen) {
    activeSources.clear();
    operationBase = null;
  }
}

function endContinuous(source: OperationSource): void {
  if (!activeSources.has(source)) return;
  activeSources.delete(source);
  if (activeSources.size > 0) return;
  const base = operationBase;
  operationBase = null;
  if (base) commitOperation(base, state);
}

/**
 * Закрывает все непрерывные операции панелей (ползунки, схема света, пикеры)
 * и гарантирует, что панельные источники не остаются в activeSources (не
 * затрагивая возможный активный жест холста 'canvas').
 */
function endPanelOperations(): void {
  lightPanel?.endActiveOperations();
  analysisPanel?.endActiveOperations();
  scenePanel?.endAllPickers();
  for (const source of PANEL_OPERATION_SOURCES) {
    endContinuous(source);
  }
}

/** Закрывает серию wheel-событий (по паузе или перед другим действием). */
function flushWheelGroup(): void {
  if (wheelTimer !== null) {
    window.clearTimeout(wheelTimer);
    wheelTimer = null;
  }
  if (wheelBase === null) return;
  const base = wheelBase;
  wheelBase = null;
  commitOperation(base, state);
}

function isTextEntryTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  if (target.isContentEditable) return true;
  const tag = target.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
}

function undoLast(): void {
  if (drawingMode.active || fatalShown || !ready) return;
  // Незавершённые группы сначала закрываются, чтобы отмена сняла ровно последнее изменение.
  flushWheelGroup();
  // Отмена во время бега лампы сначала останавливает анимацию (её шаг
  // фиксируется), а следующий history.undo возвращает состояние до запуска:
  // иначе следующий же кадр rAF затёр бы восстановленный азимут.
  if (lightAnimation) stopLightAnimation();
  finalizeActiveOperations(true);
  // Если у сцены есть история и последними действиями были завершённые замеры
  // визира или пробы пипетки, отменяем сначала их, не откатывая сцену (#33).
  if (history.canUndo && toolUndoStack.canUndo) {
    const snapshot = toolUndoStack.pop();
    if (snapshot) {
      cancelCompositionPointer();
      applyCompositionToolSnapshot(snapshot);
      updateUndoHistoryUi();
      showUndoFeedback();
      syncCompositionView();
      return;
    }
  }
  const previous = history.undo(state);
  if (!previous) {
    updateUndoHistoryUi();
    return;
  }
  const hadSurface = state.surface !== null;
  state = previous;
  // Отмена могла убрать выбранную вторую или третью лампу — тогда активной
  // снова становится первая; если выбранная лампа на месте, выбор сохраняется.
  if (!getLamp(state, activeLamp)) activeLamp = 'primary';
  if (activeSources.size > 0) operationBase = state;
  // Сцена изменилась: убираем устаревшую линию визира / маркер пробы и их readout (#33).
  cancelCompositionPointer();
  clearCompositionTransients();
  if (activeCompositionTool !== null) setCompositionPrompt(activeCompositionTool);
  // Синхронно: 3D-сцена, панель (точка лампы, ползунок, aria), кнопка и localStorage.
  scene?.apply(state);
  lightPanel?.sync(state, activeLamp);
  scenePanel?.sync(state);
  analysisPanel?.sync(state);
  syncSubjectUi();
  if (hadSurface !== (state.surface !== null)) refreshLayout();
  cancelPendingSaves();
  persistSceneState();
  updateUndoHistoryUi();
  updateHint();
  showUndoFeedback();
  syncCompositionView();
}

/* ------------------------------------------------------------------ */
/* Композиция и визирование (этап 23): оверлей и инструменты            */
/* ------------------------------------------------------------------ */

function setCompositionPrompt(tool: CompositionTool): void {
  if (!compositionPanel) return;
  if (tool === 'sighting') {
    // data-snap у подсказки отражает постоянный магнит: с ним следующая линия
    // сразу привязана к углам 45°, без него — свободная (Shift/удержание временно).
    compositionPanel.setReadout(COMPOSITION_READOUT_SIGHTING, {
      kind: 'sighting-prompt',
      snap: compositionPanel.snapEnabled ? 'true' : 'false',
      snapSource: compositionPanel.snapEnabled ? 'magnet' : '',
      axis: '',
    });
  } else if (tool === 'picker') {
    compositionPanel.setReadout(COMPOSITION_READOUT_PICKER, { kind: 'picker-prompt' });
  } else {
    compositionPanel.setReadout(COMPOSITION_READOUT_IDLE, { kind: 'idle' });
  }
}

/** Ключ оси для data-axis readout: horizontal/vertical или пустая строка. */
function sightingAxisKey(label: SightingAxisLabel | null): string {
  if (label === 'Горизонталь') return 'horizontal';
  if (label === 'Вертикаль') return 'vertical';
  return '';
}

/** data-* завершённого/предыдущего замера: зафиксирован ли угол и по какой оси. */
function sightingSnapData(meta: {
  snapped: boolean;
  axisLabel: SightingAxisLabel | null;
  snapSource?: SightingSnapSource | null;
}): Record<string, string> {
  return {
    snap: meta.snapped ? 'true' : 'false',
    snapSource: meta.snapped ? (meta.snapSource ?? '') : '',
    axis: meta.snapped ? sightingAxisKey(meta.axisLabel) : '',
  };
}

/**
 * Пересчитывает отображаемый конец черновика из сырой позиции указателя:
 * магнит (постоянно), Shift (пока удерживают) или сработавшее удержание.
 * Начальная точка a не меняется; при длине сырого луча меньше SNAP_MIN_PX
 * линия остаётся свободной (короткий штрих/тап не прыгает на ось).
 */
function refreshSightingDraft(draft: SightingDraft): void {
  const source = sightingSnapSource({
    magnet: compositionPanel?.snapEnabled ?? false,
    shift: draft.shiftDown,
    holdEngaged: draft.holdEngaged,
  });
  const snappedPoint = source ? snapSightingPoint(draft.a, draft.rawB) : null;
  if (snappedPoint) {
    draft.b = snappedPoint;
    draft.snapped = true;
    draft.snapSource = source;
    draft.axisLabel = sightingAxisLabel(screenAngleDeg(draft.a, snappedPoint));
  } else {
    draft.b = { x: draft.rawB.x, y: draft.rawB.y };
    draft.snapped = false;
    draft.snapSource = null;
    draft.axisLabel = null;
  }
}

/** Обновляет readout черновика только когда изменилось состояние фиксации/ось. */
function updateSightingDraftReadout(draft: SightingDraft): void {
  if (!compositionPanel) return;
  const data: Record<string, string> = {
    kind: 'sighting-draft',
    ...sightingSnapData({ snapped: draft.snapped, axisLabel: draft.axisLabel, snapSource: draft.snapSource }),
  };
  const key = `${data.snap}|${data.snapSource}|${data.axis}`;
  if (draft.readoutKey === key) return;
  draft.readoutKey = key;
  compositionPanel.setReadout('Ведите линию до второй точки', data);
}

/** Показывает завершённый/предыдущий замер визира; meta несёт признак фиксации угла. */
function showSightingResult(
  measure: SegmentMeasure,
  meta: {
    snapped: boolean;
    axisLabel: SightingAxisLabel | null;
    snapSource?: SightingSnapSource | null;
  },
): void {
  if (!compositionPanel) return;
  compositionPanel.setReadout(formatSegmentMeasure(measure), {
    kind: 'sighting',
    angle: Math.round(measure.angleFromVerticalDeg),
    lengthPct: Math.round(measure.lengthPctOfFrameHeight),
    lengthPx: Math.round(measure.lengthPx * 10) / 10,
    ratio: Number.isFinite(measure.widthToHeight)
      ? Math.round(measure.widthToHeight * 1000) / 1000
      : 'Infinity',
    ...sightingSnapData(meta),
  });
}

/** Возвращает readout визира к последнему завершённому замеру или к подсказке. */
function restoreSightingReadout(): void {
  if (sightingResult) showSightingResult(sightingResult.measure, sightingResult);
  else setCompositionPrompt('sighting');
}

function clearSightingHoldTimer(draft: SightingDraft): void {
  if (draft.holdTimer !== null) {
    window.clearTimeout(draft.holdTimer);
    draft.holdTimer = null;
  }
  draft.holdCheckAt = null;
}

/**
 * Линия уже начата: луч от неподвижной точки A длиннее SNAP_MIN_PX. Только
 * после этого удержание имеет смысл — пауза пальцем до первого движения
 * (когда черновик ещё нулевой длины) не должна заранее фиксировать угол
 * будущей линии.
 */
function sightingHoldArmed(draft: SightingDraft): boolean {
  return Math.hypot(draft.rawB.x - draft.a.x, draft.rawB.y - draft.a.y) >= SNAP_MIN_PX;
}

/**
 * Планирует проверку удержания через delayMs по часам обработки. Задержка
 * отсчитывается от момента обработки последнего движения (а не от времени
 * возникновения события): после задержки main thread старый дедлайн во времени
 * событий уже в прошлом, и немедленный таймер включил бы фиксацию, хотя очередь
 * движения ещё не разобрана. Спокойное окно — SNAP_HOLD_MS реального времени
 * без движений дальше допуска; запоздавшие события дополнительно снимают
 * преждевременную фиксацию (см. SightingHoldDetector.update).
 *
 * Таймер, опоздавший больше SNAP_TIMER_LATE_MS, не фиксирует линию: main
 * thread был занят, и в очереди могли остаться pointer-события этого жеста.
 * Вместо этого окно проверяется заново.
 */
function scheduleSightingHoldCheck(draft: SightingDraft, delayMs: number): void {
  if (sightingDraft !== draft || !draft.hold || draft.holdEngaged || !sightingHoldArmed(draft)) {
    clearSightingHoldTimer(draft);
    return;
  }
  clearSightingHoldTimer(draft);
  const delay = Math.max(0, Math.ceil(Number.isFinite(delayMs) ? delayMs : SNAP_HOLD_MS));
  draft.holdCheckAt = performance.now() + delay;
  draft.holdTimer = window.setTimeout(() => {
    draft.holdTimer = null;
    if (sightingDraft !== draft || !draft.hold || draft.holdEngaged) return;
    const scheduledAt = draft.holdCheckAt;
    draft.holdCheckAt = null;
    const now = performance.now();
    if (scheduledAt === null || !isHoldTimerTrusted(scheduledAt, now)) {
      // Таймер опоздал: main thread был занят, в очереди могло остаться
      // движение этого жеста. Не фиксируем по опоздавшему таймеру, а ждём
      // новое спокойное окно; если же таймер успел сработать вовремя, а
      // движение пришло уже после него, событие само снимет фиксацию
      // (SightingHoldDetector.update сверяет время возникновения события).
      scheduleSightingHoldCheck(draft, SNAP_HOLD_MS);
      return;
    }
    if (!draft.hold.tick(now)) {
      // Окно ещё не набрано (например, опора только что перенесена).
      const remaining = draft.hold.remainingMs(now);
      scheduleSightingHoldCheck(draft, Math.max(1, remaining ?? SNAP_HOLD_MS));
      return;
    }
    engageSightingHold(draft);
  }, delay);
}

/** Удержание сработало: фиксация «липкая» до отпускания, пересчитываем линию сразу. */
function engageSightingHold(draft: SightingDraft): void {
  if (draft.holdEngaged) return;
  draft.holdEngaged = true;
  clearSightingHoldTimer(draft);
  refreshSightingDraft(draft);
  updateSightingDraftReadout(draft);
  if (sightingDraft !== draft) return;
  renderCompositionOverlayNow();
  if (draft.snapped) {
    announce('Угол зафиксирован. Ведите палец, чтобы менять длину и направление.');
  }
}

/** Shift нажат/отпущен во время ведения: пересчёт из сырой позиции без движения указателя. */
function onSightingShiftKey(event: KeyboardEvent): void {
  if (event.key !== 'Shift') return;
  const draft = sightingDraft;
  if (!draft) return;
  if (event.type === 'keydown') {
    if (event.repeat || draft.shiftDown) return;
    draft.shiftDown = true;
  } else if (event.type === 'keyup') {
    // Держим состояние по event.shiftKey: если зажат второй Shift, линия
    // остаётся зафиксированной до отпускания обоих.
    const shiftDown = event.shiftKey;
    if (draft.shiftDown === shiftDown) return;
    draft.shiftDown = shiftDown;
  } else {
    return;
  }
  refreshSightingDraft(draft);
  updateSightingDraftReadout(draft);
  renderCompositionOverlayNow();
}

/** Временные слушатели активного черновика: Shift и перехват второго пальца. */
function attachSightingDraftListeners(): void {
  window.addEventListener('keydown', onSightingShiftKey);
  window.addEventListener('keyup', onSightingShiftKey);
  window.addEventListener('pointerdown', onWindowSightingPointerDown, true);
}

function detachSightingDraftListeners(): void {
  window.removeEventListener('keydown', onSightingShiftKey);
  window.removeEventListener('keyup', onSightingShiftKey);
  window.removeEventListener('pointerdown', onWindowSightingPointerDown, true);
}

/** Снимает временные результаты визира/пипетки и возвращает readout в исходное состояние. */
function clearCompositionTransients(): void {
  const draft = sightingDraft;
  sightingDraft = null;
  if (draft) clearSightingHoldTimer(draft);
  detachSightingDraftListeners();
  endSightingHandoff();
  sightingResult = null;
  pickerSample = null;
  toolUndoStack.clear();
  if (compositionPanel) compositionPanel.setReadout(COMPOSITION_READOUT_IDLE, { kind: 'idle' });
}

/** Сохраняет предыдущий замер/пробу в стек отмены инструмента, если у сцены есть история (#33). */
function recordToolUndoSnapshot(): void {
  if (!history.canUndo) return;
  toolUndoStack.push({
    sightingResult,
    pickerSample,
  });
}

function showPickerSample(sample: PickerSampleState): void {
  if (!compositionPanel) return;
  compositionPanel.setReadout(sample.text, {
    kind: 'picker',
    hex: sample.hex,
    lightness: sample.lightnessPct,
    rgb: sample.rgb,
    color: sample.hex,
    source: sample.source,
  });
}

function applyCompositionToolSnapshot(snapshot: CompositionToolSnapshot): void {
  sightingResult = snapshot.sightingResult;
  pickerSample = snapshot.pickerSample;
  if (sightingResult) {
    showSightingResult(sightingResult.measure, sightingResult);
  } else if (pickerSample) {
    showPickerSample(pickerSample);
  } else {
    setCompositionPrompt(activeCompositionTool);
  }
}

/** Отпускает захват указателя и отменяет незавершённую линию (не трогая готовый замер). */
function cancelCompositionPointer(): void {
  const pointer = compositionPointer;
  compositionPointer = null;
  const draft = sightingDraft;
  sightingDraft = null;
  if (draft) clearSightingHoldTimer(draft);
  detachSightingDraftListeners();
  endSightingHandoff();
  if (!pointer) return;
  try {
    if (compositionOverlay.hasPointerCapture(pointer.pointerId)) {
      compositionOverlay.releasePointerCapture(pointer.pointerId);
    }
  } catch {
    // Захват уже потерян браузером — очистки состояния достаточно.
  }
}

/**
 * Реакция на переключение инструмента в панели. Включение нового инструмента
 * очищает прошлый замер/пробу и показывает короткую подсказку; выключение
 * оставляет последний результат на экране, но снимает захват указателя.
 */
function handleCompositionToolChange(tool: CompositionTool): void {
  const previous = activeCompositionTool;
  activeCompositionTool = tool;
  if (tool !== previous && tool !== null) {
    cancelCompositionPointer();
    sightingResult = null;
    pickerSample = null;
    toolUndoStack.clear();
    setCompositionPrompt(tool);
  }
  if (tool === null) cancelCompositionPointer();
  app.dataset.compositionTool = tool ?? 'none';
  if (compositionOverlayFrame !== null) {
    cancelAnimationFrame(compositionOverlayFrame);
    compositionOverlayFrame = null;
  }
  renderCompositionOverlayNow();
}

/** «Сбросить композицию»: снять инструменты, линию и пробу (настройки сбрасывает панель). */
function handleCompositionResetTools(): void {
  cancelCompositionPointer();
  clearCompositionTransients();
  activeCompositionTool = null;
  app.dataset.compositionTool = 'none';
  renderCompositionOverlayNow();
}

/**
 * Проба пипетки: сначала честный пиксель готового WebGL-кадра (renderNow +
 * readPixels 1×1), а для прозрачных пикселей вне модели — цвет CSS-фона по
 * тем же stop-ам EXPORT_BACKGROUND. Состояние сцены и история не меняются.
 */
function sampleCompositionAt(point: Point, clientX: number, clientY: number): void {
  if (!scene || !compositionPanel) return;
  const canvasRect = canvas.getBoundingClientRect();
  let rgb: RgbColor | null = scene.sampleScreenColor(
    clientX - canvasRect.left,
    clientY - canvasRect.top,
  );
  let source: 'scene' | 'stage' = 'scene';
  if (rgb === null) {
    source = 'stage';
    const silhouetteVisible = state.composition.silhouette && !drawingMode.active;
    rgb = resolvePickerBackgroundRgb(silhouetteVisible, () => {
      const appRect = app.getBoundingClientRect();
      return sampleStageBackground(
        clientX - appRect.left,
        clientY - appRect.top,
        app.clientWidth || window.innerWidth || 1,
        app.clientHeight || window.innerHeight || 1,
        sceneCenterXPercent,
        sceneCenterYPercent,
      );
    });
  }
  const sample = formatColorSample(rgb);
  if (!sample) return;
  recordToolUndoSnapshot();
  pickerSample = {
    x: point.x,
    y: point.y,
    hex: sample.hex,
    text: sample.text,
    lightnessPct: sample.lightnessPct,
    rgb: `${sample.r},${sample.g},${sample.b}`,
    source,
  };
  showPickerSample(pickerSample);
}

/**
 * Полная перерисовка SVG-оверлея (без WebGL). Скрыт до готовности, в
 * «Для рисования» и при фатальной ошибке; вне активного инструмента не
 * перехватывает указатель. Направляющие и рамка остаются видны и после
 * закрытия панели, пока художник их не сбросит.
 */
function renderCompositionOverlayNow(): void {
  if (compositionOverlayFrame !== null) {
    cancelAnimationFrame(compositionOverlayFrame);
    compositionOverlayFrame = null;
  }
  const alive = ready && !fatalShown && !drawingMode.active;
  const rect = compositionOverlayRect;
  const hasContent =
    state.composition.guide !== 'none' ||
    state.composition.frame !== 'free' ||
    activeCompositionTool !== null ||
    sightingResult !== null ||
    sightingDraft !== null ||
    pickerSample !== null;
  if (!alive || !rect || !hasContent || !(rect.width >= 1) || !(rect.height >= 1)) {
    compositionOverlay.setAttribute('hidden', '');
    compositionOverlay.classList.remove('is-capturing');
    if (compositionOverlay.childNodes.length > 0) compositionOverlay.replaceChildren();
    return;
  }
  compositionOverlay.removeAttribute('hidden');
  // На время хендофа двух пальцев камере оверлей не перехватывает ввод:
  // оба указателя уже в GestureTracker; после их отпускания захват вернётся.
  const interactive = activeCompositionTool !== null && !sightingHandoff && !overlayCameraActive;
  compositionOverlay.classList.toggle('is-capturing', interactive);
  const width = Math.max(1, rect.width);
  const height = Math.max(1, rect.height);
  const left = `${rect.x}px`;
  const top = `${rect.y}px`;
  const cssWidth = `${width}px`;
  const cssHeight = `${height}px`;
  if (compositionOverlay.style.left !== left) compositionOverlay.style.left = left;
  if (compositionOverlay.style.top !== top) compositionOverlay.style.top = top;
  if (compositionOverlay.style.width !== cssWidth) compositionOverlay.style.width = cssWidth;
  if (compositionOverlay.style.height !== cssHeight) compositionOverlay.style.height = cssHeight;
  const sighting = sightingDraft
    ? {
        a: sightingDraft.a,
        b: sightingDraft.b,
        measure: measureSegment(sightingDraft.a, sightingDraft.b, height),
        draft: true,
        snapped: sightingDraft.snapped,
        axisLabel: sightingDraft.axisLabel,
      }
    : sightingResult
      ? {
          a: sightingResult.a,
          b: sightingResult.b,
          measure: sightingResult.measure,
          draft: false,
          snapped: sightingResult.snapped,
          axisLabel: sightingResult.axisLabel,
        }
      : null;
  drawCompositionOverlay(compositionOverlay, {
    width,
    height,
    guide: state.composition.guide,
    frame: state.composition.frame,
    sighting,
    sample: pickerSample,
    interactive,
  });
}

/** Откладывает перерисовку оверлея до следующего кадра (не чаще rAF при движении пальца). */
function scheduleCompositionOverlay(): void {
  if (compositionOverlayFrame !== null) return;
  compositionOverlayFrame = requestAnimationFrame(() => {
    compositionOverlayFrame = null;
    renderCompositionOverlayNow();
  });
}

/** Синхронизирует силуэт на фоне, панель и SVG-слой с текущим состоянием сцены. */
function syncCompositionView(): void {
  const alive = ready && !fatalShown && !drawingMode.active;
  app.dataset.silhouette = alive && state.composition.silhouette ? 'true' : 'false';
  app.dataset.compositionTool = activeCompositionTool ?? 'none';
  compositionPanel?.sync(state);
  renderCompositionOverlayNow();
}

/**
 * Пересчитывает прямоугольник оверлея по свободной области кадра. При смене
 * геометрии (поворот экрана, resize) старые пиксельные замеры и черновик
 * сбрасываются, сохранённые настройки композиции не трогаются.
 */
function refreshCompositionOverlayGeometry(width: number, height: number): void {
  const next = freeStageRect(width, height, reserveTop);
  const key = `${next.x},${next.y},${next.width},${next.height}`;
  if (compositionOverlayKey !== '' && key !== compositionOverlayKey) {
    cancelCompositionPointer();
    sightingResult = null;
    pickerSample = null;
    toolUndoStack.clear();
    if (compositionPanel) setCompositionPrompt(activeCompositionTool);
  }
  compositionOverlayKey = key;
  compositionOverlayRect = next;
  renderCompositionOverlayNow();
  if (photoFormat.open) updateFreeGlyphAspect();
}

/** Координаты указателя в пикселях SVG (от левого верхнего угла свободной области). */
function overlayPoint(event: PointerEvent): Point | null {
  const rect = compositionOverlayRect;
  if (!rect) return null;
  const bounds = compositionOverlay.getBoundingClientRect();
  return {
    x: Math.min(rect.width, Math.max(0, event.clientX - bounds.left)),
    y: Math.min(rect.height, Math.max(0, event.clientY - bounds.top)),
  };
}

function onCompositionPointerDown(event: PointerEvent): void {
  if (!ready || fatalShown || drawingMode.active || activeCompositionTool === null) return;
  // Пока идёт хендоф двух пальцев камере, оверлей новый жест не начинает.
  if (sightingHandoff || overlayCameraActive) return;
  if (!compositionOverlayRect || compositionOverlay.hasAttribute('hidden')) return;
  // Только основной указатель: второй палец не начинает второй замер и не
  // мешает первому (его перехватывает onWindowOverlaySecondPointer /
  // onWindowSightingPointerDown и передаёт камере).
  if (!event.isPrimary) return;
  const isMouse = event.pointerType === 'mouse';
  if (isMouse) {
    const intent = pointerIntent('mouse', event.button, spacePanActive);
    if (intent === 'pan') {
      // ПКМ, СКМ или Пробел + ЛКМ на оверлее: перемещение кадра, а не инструмент.
      startOverlayMousePan(event);
      return;
    }
    if (event.button !== 0) return;
  }
  if (compositionPointer !== null) return;
  const point = overlayPoint(event);
  if (!point) return;
  if (lightAnimation) stopLightAnimation();
  event.preventDefault();
  event.stopPropagation();
  compositionPointer = {
    pointerId: event.pointerId,
    pointerType: event.pointerType,
    clientX: event.clientX,
    clientY: event.clientY,
  };
  try {
    compositionOverlay.setPointerCapture(event.pointerId);
  } catch {
    // Safari без захвата: события продолжат приходить на оверлей, пока палец в нём.
  }
  if (activeCompositionTool === 'sighting') {
    const hold =
      event.pointerType === 'touch' || event.pointerType === 'pen' ? new SightingHoldDetector() : null;
    const draft: SightingDraft = {
      pointerId: event.pointerId,
      pointerType: event.pointerType,
      a: point,
      rawB: { x: point.x, y: point.y },
      b: { x: point.x, y: point.y },
      snapped: false,
      snapSource: null,
      axisLabel: null,
      shiftDown: event.shiftKey,
      holdEngaged: false,
      hold,
      holdTimer: null,
      holdCheckAt: null,
      clientX: event.clientX,
      clientY: event.clientY,
      readoutKey: '',
    };
    // Время удержания считается по времени возникновения событий, а не по
    // моменту их обработки (см. sightingEventTime).
    if (hold) hold.start(point, sightingEventTime(event.timeStamp, performance.now()));
    sightingDraft = draft;
    refreshSightingDraft(draft);
    attachSightingDraftListeners();
    updateSightingDraftReadout(draft);
    // Таймер удержания здесь не взводится: линия ещё нулевой длины. Он
    // запустится с первым движением дальше SNAP_MIN_PX (см. moveSightingDraft).
    renderCompositionOverlayNow();
  } else if (activeCompositionTool === 'picker') {
    sampleCompositionAt(point, event.clientX, event.clientY);
    renderCompositionOverlayNow();
  }
}

/**
 * Движение указателя черновика: сырая точка, допуск удержания, пересчёт фиксации.
 * eventTimeMs — время возникновения события (event.timeStamp), а не момент его
 * обработки: запоздавшее движение датируется своим реальным моментом и снимает
 * фиксацию, если она успела сработать по таймеру до его обработки.
 */
function moveSightingDraft(
  draft: SightingDraft,
  point: Point,
  clientX: number,
  clientY: number,
  eventTimeMs: number,
): void {
  draft.rawB = point;
  draft.clientX = clientX;
  draft.clientY = clientY;
  const hold = draft.hold;
  let justEngaged = false;
  if (hold) {
    const wasEngaged = draft.holdEngaged;
    if (!wasEngaged && !sightingHoldArmed(draft)) {
      // Линия ещё не начата (луч от A короче SNAP_MIN_PX): удержание не
      // отсчитываем и не фиксируем, пока указатель не начнёт линию.
      draft.holdEngaged = false;
      clearSightingHoldTimer(draft);
    } else {
      const windowBefore = hold.windowStart;
      const engaged = hold.update(point, eventTimeMs);
      if (engaged) {
        if (!wasEngaged) {
          draft.holdEngaged = true;
          justEngaged = true;
        }
        clearSightingHoldTimer(draft);
      } else {
        // Либо запоздавшее событие сняло преждевременную фиксацию, либо
        // указатель ушёл дальше допуска от опоры: спокойное окно начинается
        // заново по часам обработки (время события могло быть давно в прошлом).
        draft.holdEngaged = false;
        if (hold.windowStart !== windowBefore) {
          scheduleSightingHoldCheck(draft, SNAP_HOLD_MS);
        } else if (draft.holdTimer === null) {
          // Движение в пределах допуска. Если линия уже начата (луч ≥ SNAP_MIN_PX),
          // а таймера почему-то нет — взводим полное спокойное окно.
          scheduleSightingHoldCheck(draft, SNAP_HOLD_MS);
        }
      }
    }
  }
  refreshSightingDraft(draft);
  updateSightingDraftReadout(draft);
  if (justEngaged && draft.snapped) {
    announce('Угол зафиксирован. Ведите палец, чтобы менять длину и направление.');
  }
}

function onCompositionPointerMove(event: PointerEvent): void {
  if (!compositionPointer || compositionPointer.pointerId !== event.pointerId) return;
  // Последняя позиция основного указателя нужна, если второй палец начнёт
  // двухпальцевый жест камеры (оба указателя передаются камере из этой точки).
  compositionPointer.clientX = event.clientX;
  compositionPointer.clientY = event.clientY;
  const draft = sightingDraft;
  if (activeCompositionTool !== 'sighting' || !draft || draft.pointerId !== event.pointerId) {
    return;
  }
  event.preventDefault();
  const point = overlayPoint(event);
  if (!point) return;
  moveSightingDraft(
    draft,
    point,
    event.clientX,
    event.clientY,
    sightingEventTime(event.timeStamp, performance.now()),
  );
  scheduleCompositionOverlay();
}

function finishCompositionPointer(event: PointerEvent, commit: boolean): void {
  if (sightingHandoff) return;
  if (!compositionPointer || compositionPointer.pointerId !== event.pointerId) return;
  const pointerId = compositionPointer.pointerId;
  compositionPointer = null;
  const draft = sightingDraft;
  sightingDraft = null;
  if (draft) clearSightingHoldTimer(draft);
  detachSightingDraftListeners();
  if (activeCompositionTool === 'sighting' && draft && draft.pointerId === pointerId) {
    if (commit && compositionOverlayRect) {
      const point = overlayPoint(event);
      if (point) {
        draft.rawB = { x: point.x, y: point.y };
        draft.clientX = event.clientX;
        draft.clientY = event.clientY;
      }
      // Отпускание — тоже событие указателя. Если палец/стилус замерли и их
      // держали дольше SNAP_HOLD_MS, но таймер был отложен (main thread
      // тормозил), фиксация успевает сработать по времени возникновения
      // pointerup; запоздавший pointerup с движением до дедлайна, наоборот,
      // снимает преждевременную фиксацию.
      if (draft.hold) {
        draft.holdEngaged = sightingHoldArmed(draft)
          ? draft.hold.update(draft.rawB, sightingEventTime(event.timeStamp, performance.now()))
          : false;
      }
      // Замер считается по фактической (зафиксированной) линии на момент отпускания:
      // Shift мог быть уже отпущен, удержание — сработать и остаться до конца жеста.
      refreshSightingDraft(draft);
      const measure = measureSegment(draft.a, draft.b, compositionOverlayRect.height);
      if (measure) {
        recordToolUndoSnapshot();
        sightingResult = {
          a: draft.a,
          b: { ...draft.b },
          measure,
          snapped: draft.snapped,
          axisLabel: draft.axisLabel,
          snapSource: draft.snapSource,
        };
        showSightingResult(measure, sightingResult);
      } else if (sightingResult) {
        // Короткое касание вместо линии не стирает предыдущий полноценный замер.
        showSightingResult(sightingResult.measure, sightingResult);
      } else {
        compositionPanel?.setReadout('Линия не проведена: отметьте две точки', {
          kind: 'sighting-notice',
          ...sightingSnapData({
            snapped: draft.snapped,
            axisLabel: draft.axisLabel,
            snapSource: draft.snapSource,
          }),
        });
      }
    } else {
      // Отмена жеста (pointercancel/lostpointercapture): прежний результат не теряем.
      restoreSightingReadout();
    }
  }
  try {
    if (compositionOverlay.hasPointerCapture(pointerId)) {
      compositionOverlay.releasePointerCapture(pointerId);
    }
  } catch {
    // Захват уже снят — ничего страшного.
  }
  renderCompositionOverlayNow();
}

/**
 * ПКМ/СКМ/Пробел + ЛКМ на оверлее активного инструмента: перемещение кадра
 * без запуска визира/пипетки. Указатель передаётся холсту (adoptPointer с
 * intent 'pan'), поэтому drag, отпускание и один шаг истории 'canvas' идут
 * тем же путём, что и на холсте; контекстное меню на оверлее подавлено.
 */
function startOverlayMousePan(event: PointerEvent): void {
  if (!gestures) return;
  if (event.button === 0) markSpacePanUsed();
  // Инструмент остаётся активным; незавершённый черновик (если был) отменяем,
  // прошлый завершённый замер сохраняем.
  const hadDraft = sightingDraft !== null;
  cancelCompositionPointer();
  if (hadDraft) restoreSightingReadout();
  event.preventDefault();
  event.stopPropagation();
  if (!gestures.adoptPointer(event.pointerId, event.clientX, event.clientY, 'pan')) return;
  overlayCameraActive = true;
  renderCompositionOverlayNow();
}

/**
 * Второй палец/стилус при активном инструменте без черновика визира (пипетка
 * или визир без начатой линии), где бы он ни коснулся экрана. Черновик
 * отменяется (прошлый замер/проба остаются), оба указателя передаются камере:
 * GestureTracker переходит в pinch, поэтому два пальца свободно двигают кадр и
 * масштабируют его, а одиночное касание не вращает модель.
 */
function onWindowOverlaySecondPointer(event: PointerEvent): void {
  if (!ready || fatalShown || drawingMode.active || activeCompositionTool === null) return;
  if (sightingHandoff || overlayCameraActive || sightingDraft !== null) return;
  const first = compositionPointer;
  if (!first || event.pointerId === first.pointerId) return;
  if (first.pointerType === 'mouse') return;
  if (event.pointerType !== 'touch' && event.pointerType !== 'pen') return;
  if (event.isPrimary) return;
  if (!gestures) return;
  event.preventDefault();
  event.stopPropagation();
  const hadDraft = sightingDraft !== null;
  cancelCompositionPointer();
  if (hadDraft) restoreSightingReadout();
  const adoptedFirst = gestures.adoptPointer(first.pointerId, first.clientX, first.clientY);
  const adoptedSecond = gestures.adoptPointer(event.pointerId, event.clientX, event.clientY);
  if (!adoptedFirst && !adoptedSecond) return;
  overlayCameraActive = true;
  renderCompositionOverlayNow();
}

/**
 * Завершает жест камеры, начатый на оверлее или переданный через хендоф визира
 * (onGestureEnd из attachSceneGestures приходит только после отпускания
 * последнего активного указателя, включая 3-й и последующие пальцы, #23).
 * Инструмент снова получает оверлей; история уже зафиксирована одним шагом 'canvas'.
 */
function finishOverlayCameraGesture(): void {
  const wasActive = overlayCameraActive || sightingHandoff;
  overlayCameraActive = false;
  sightingHandoff = false;
  if (wasActive) renderCompositionOverlayNow();
}

/**
 * Второй палец/стилус во время активного черновика визира (где бы он ни
 * коснулся экрана — оверлей покрывает только свободную область). Отменяем
 * ожидание удержания и весь черновик (прежний завершённый замер остаётся),
 * передаём ОБА указателя камере в client CSS px и до отпускания всех пальцев
 * (onGestureEnd в GestureTracker) снимаем с оверлея захват (is-capturing),
 * чтобы жест камеры не прерывался даже при касании 3-м пальцем (#23).
 */
function onWindowSightingPointerDown(event: PointerEvent): void {
  const draft = sightingDraft;
  if (!draft || sightingHandoff) return;
  if (event.pointerId === draft.pointerId) return;
  if (draft.pointerType !== 'touch' && draft.pointerType !== 'pen') return;
  if (event.pointerType !== 'touch' && event.pointerType !== 'pen') return;
  // Мышь не должна перехватывать начатый пальцем штрих; а вот второй палец
  // (или стилус) — это всегда начало двухпальцевого жеста камеры.
  event.preventDefault();
  event.stopPropagation();
  beginSightingHandoff(draft, event);
}

function beginSightingHandoff(draft: SightingDraft, event: PointerEvent): void {
  const firstId = draft.pointerId;
  const secondId = event.pointerId;
  // Черновик отменяется целиком: линия не фиксируется, readout возвращается
  // к прежнему замеру или подсказке.
  compositionPointer = null;
  sightingDraft = null;
  clearSightingHoldTimer(draft);
  detachSightingDraftListeners();
  try {
    if (compositionOverlay.hasPointerCapture(firstId)) {
      compositionOverlay.releasePointerCapture(firstId);
    }
  } catch {
    // Захват уже у браузера — adoptPointer всё равно переведёт его на холст.
  }
  // Первый указатель — в последней известной client-точке ведения линии,
  // второй — в точке его pointerdown. Оба в CSS-пикселях клиента, как ждёт GestureTracker.
  const adoptedFirst = gestures?.adoptPointer(firstId, draft.clientX, draft.clientY) ?? false;
  const adoptedSecond = gestures?.adoptPointer(secondId, event.clientX, event.clientY) ?? false;
  if (adoptedFirst || adoptedSecond) {
    sightingHandoff = true;
  }
  restoreSightingReadout();
  renderCompositionOverlayNow();
}

/** Принудительно завершает хендоф (сброс композиции, «Для рисования», фатальная ошибка). */
function endSightingHandoff(): void {
  const wasHandoff = sightingHandoff;
  sightingHandoff = false;
  if (wasHandoff) renderCompositionOverlayNow();
}

/** Переключение кнопки-магнита: обновляет подсказку/активный черновик без истории и сцены. */
function handleCompositionSnapChange(): void {
  if (activeCompositionTool !== 'sighting') return;
  if (sightingDraft) {
    refreshSightingDraft(sightingDraft);
    updateSightingDraftReadout(sightingDraft);
    renderCompositionOverlayNow();
  } else if (!sightingResult) {
    setCompositionPrompt('sighting');
  }
}

/* ------------------------------------------------------------------ */
/* Раскладка и фон                                                     */
/* ------------------------------------------------------------------ */

/**
 * Верхний отступ кадра нужен только когда верхние кнопки (при крупном тексте)
 * переносятся на вторую строку и их нижний край подходит вплотную к голове.
 * Тогда голова чуть опускается и уменьшается, но остаётся над панелью. В
 * обычных размерах возвращается 0 — кадр этапа 1 не меняется.
 */
function silhouetteTopBound(): number {
  return SILHOUETTE_TOP + (state.surface !== null ? MAX_ENV_LIFT : 0);
}

function computeTopReserve(
  width: number,
  height: number,
  controlsBottom: number,
  hintHeight = 0,
): number {
  if (!(controlsBottom > 0)) return 0;
  const layout = layoutInfo(width, height);
  const base = computeFrame(width, height, 1, 0);
  // На активной поверхности наклон поднимает модель (supportLift) — в тесных
  // раскладках с крупным текстом закладываем максимальный подъём, чтобы
  // кнопки не коснулись макушки. Без поверхности формула прежняя.
  const silhouetteTop = silhouetteTopBound();
  const headTop = base.centerY - silhouetteTop * base.pxPerUnit;
  // D-02: если подсказка первого запуска стоит сверху под кнопками, модель
  // начинается ниже неё (top кнопки + 8px зазора + высота подсказки + 12px).
  // Резерв постоянен для данной раскладки, поэтому исчезновение подсказки
  // после первого поворота не двигает и не масштабирует модель.
  const desired = controlsBottom + 12 + (hintHeight > 0 ? hintHeight + 8 : 0);
  if (headTop >= desired) return 0;
  let reserve = Math.max(0, desired - headTop);
  // Когда сверху резервируется место под подсказку или окно короткое, модели
  // разрешено стать компактнее (до 80 px высоты кадра), чтобы кнопки и подсказка
  // гарантированно не перекрывали макушку даже на коротких экранах.
  const minModelSpace =
    hintHeight > 0 ? 80 : Math.min(140, Math.max(80, height - layout.reserveBottom - desired));
  const maxReserve = Math.max(0, height - layout.reserveBottom - minModelSpace);
  for (let i = 0; i < 14; i += 1) {
    const frame = computeFrame(width, height, 1, reserve);
    const top = frame.centerY - silhouetteTop * frame.pxPerUnit;
    if (top >= desired) return Math.ceil(reserve);
    reserve += (desired - top) * 1.2;
    if (reserve >= maxReserve) return Math.floor(maxReserve);
  }
  return Math.ceil(reserve);
}

function refreshLayout(): void {
  syncControlHints();
  const width = Math.max(1, canvas.clientWidth || window.innerWidth || 1);
  const height = Math.max(1, canvas.clientHeight || window.innerHeight || 1);
  const layout = layoutInfo(width, height);

  // Увеличенный текст (например, 200% в настройках браузера) — не только
  // типографика: под него подстраиваются панель и, при необходимости, кадр.
  const rootPx = parseFloat(getComputedStyle(document.documentElement).fontSize);
  app.dataset.textScale = Number.isFinite(rootPx) && rootPx >= 16 * 1.45 ? 'large' : 'normal';

  app.dataset.layout = layout.mode;
  app.dataset.narrow = String(layout.narrow);
  app.dataset.phone = String(layout.phone);
  app.dataset.short = String(isShortBottomLayout(width, height));
  app.style.setProperty('--reserve-right', `${layout.reserveRight}px`);
  app.style.setProperty('--reserve-bottom', `${layout.reserveBottom}px`);
  app.style.setProperty(
    '--panel-side-width',
    `${layout.phone ? FRAME.sidePhonePanelWidth : FRAME.sidePanelWidth}px`,
  );

  // Пока открыта панель, кнопки-открыватели скрыты, и верхняя строка может
  // стать ниже. Замер и отступ кадра при этом не пересчитываем: открытие
  // панели не должно сдвигать или уменьшать модель (важно при 200% текста
  // и в узком окне, где правая группа кнопок занимает несколько строк).
  if (!topControls.hidden && !panelOpen) {
    const rect = topControls.getBoundingClientRect();
    if (rect.height > 0) measuredControlsBottom = Math.max(0, rect.bottom);
  }
  app.style.setProperty('--top-bar-bottom', `${measuredControlsBottom}px`);

  // Высота нижней панели уже посчитана в layoutInfo с учётом высоты окна и
  // дополнительно ограничена пространством под верхними кнопками, чтобы CSS
  // и кадр опирались на одно число, а панель никогда не наезжала на шапку.
  app.style.setProperty(
    '--panel-bottom-height',
    `${bottomPanelHeight(layout, height, measuredControlsBottom)}px`,
  );

  // Во время «Для рисования» кадр неприкосновенен: не пересчитываем отступ,
  // даже если пришло событие resize. Актуальный расчёт произойдёт при выходе.
  // D-02: подсказка первого запуска либо помещается внизу под силуэтом, либо
  // переносится компактной строкой под верхние кнопки, а её высота входит в
  // верхний резерв кадра (модель гарантированно не пересекается с подсказкой).
  let hintHeightForReserve = 0;
  if (!drawingMode.active && !hint.hidden) {
    app.dataset.hintPlacement = 'bottom';
    app.dataset.hintCompact = 'false';
    const fullHintText = prefersTouchHints() ? HINT_TOUCH : HINT_MOUSE;
    if (hint.textContent !== fullHintText) hint.textContent = fullHintText;
    const fullHintHeight = hint.offsetHeight;
    if (fullHintHeight > 0) {
      const frameWithoutHint = computeFrame(
        width,
        height,
        1,
        computeTopReserve(width, height, measuredControlsBottom, 0),
      );
      const pxPerUnit = frameWithoutHint.pxPerUnit > 0 ? frameWithoutHint.pxPerUnit : 0;
      const silhouetteBottom = frameWithoutHint.centerY - SILHOUETTE_BOTTOM * pxPerUnit;
      const gap = 8;
      const hintTop = hint.offsetTop;
      const hintBottom = hintTop + fullHintHeight;
      const fitsBelow =
        hintTop >= silhouetteBottom + gap &&
        hintTop >= measuredControlsBottom + gap &&
        hintBottom <= height - 1;
      if (!fitsBelow) {
        app.dataset.hintPlacement = 'top';
        // Сколько места останется модели, если подсказка встанет сверху под кнопками.
        const roomForModel = height - layout.reserveBottom - 80;
        if (measuredControlsBottom + 20 + fullHintHeight <= roomForModel) {
          hintHeightForReserve = fullHintHeight;
        } else {
          // D-02: короткий альбомный экран с крупным текстом (например,
          // 568×320@200%) — компактная однострочная подсказка под кнопками.
          // Полная фраза остаётся в HTML и возвращается на всех обычных размерах.
          app.dataset.hintCompact = 'true';
          hint.textContent = 'Поверните';
          hintHeightForReserve = hint.offsetHeight;
        }
      }
    }
  } else if (!drawingMode.active) {
    app.dataset.hintPlacement = 'bottom';
    app.dataset.hintCompact = 'false';
  }

  if (!drawingMode.active) {
    reserveTop = computeTopReserve(width, height, measuredControlsBottom, hintHeightForReserve);
  }
  scene?.setTopReserve(reserveTop);
  app.style.setProperty('--reserve-top', `${reserveTop}px`);

  // Верхняя граница высоты панелей «Сцена» и «Анализ» в нижней раскладке:
  // панель не должна наезжать на модель (её нижняя точка — самая низкая опора
  // моделей). Высота пересчитывается при смене reserveTop/раскладки; длинный
  // контент вкладок прокручивается внутри панели. Для боковой раскладки
  // «Анализ» ограничен доступной высотой под верхними кнопками.
  let analysisPanelMax = 0;
  if (layout.mode === 'bottom') {
    const baseFrame = computeFrame(width, height, 1, reserveTop);
    const silhouetteBottom =
      height / 2 - (SILHOUETTE_BOTTOM - baseFrame.cameraY) * baseFrame.pxPerUnit;
    const available = Math.floor(height - FRAME.bottomInset - silhouetteBottom - 4);
    const maxBelowControls =
      measuredControlsBottom > 0
        ? Math.max(0, Math.floor(height - FRAME.bottomInset - measuredControlsBottom - 8))
        : Math.max(0, Math.floor(height - FRAME.bottomInset - 8));
    const scenePanelMax = Math.min(maxBelowControls, Math.max(96, available));
    app.style.setProperty('--scene-panel-max', `${scenePanelMax}px`);
    // D-01: без нижнего порога выше доступного места — панель анализа не
    // перекрывает модель и верхние кнопки; если места мало, она прокручивается.
    analysisPanelMax = Math.min(maxBelowControls, Math.max(96, available));
  } else {
    analysisPanelMax = Math.max(140, Math.floor(height - measuredControlsBottom - 22));
  }
  app.style.setProperty('--analysis-panel-max', `${analysisPanelMax}px`);

  // Светлое пятно фона следует за центром свободной области, где стоит голова:
  // в боковой раскладке свободная область слева (centerX = (width - reserveRight) / 2).
  // Всё это не зависит от открытой панели: при её появлении фон не меняется.
  const bgCenter = sceneBackgroundCenter(width, height, reserveTop);
  sceneCenterXPercent = bgCenter.xPercent;
  app.style.setProperty('--scene-x', `${sceneCenterXPercent}%`);
  sceneCenterYPercent = bgCenter.yPercent;
  app.style.setProperty('--scene-y', `${sceneCenterYPercent}%`);

  refreshCompositionOverlayGeometry(width, height);
}

/* ------------------------------------------------------------------ */
/* Состояние сцены                                                     */
/* ------------------------------------------------------------------ */

function applyPose(next: SceneState): void {
  state = next;
  scene?.apply(state);
  scheduleSave();
}

function onRotate(dxPx: number, dyPx: number): void {
  if (drawingMode.active || fatalShown) return;
  // При активном «Визире»/«Пипетке» одиночное касание не должно случайно
  // вращать модель (в т.ч. остаток пальца после двухпальцевого жеста камеры).
  if (activeCompositionTool !== null) return;
  if (lightAnimation) stopLightAnimation();
  const rotated = withRotation(state, dxPx * DRAG_YAW_DEG_PER_PX, dyPx * DRAG_PITCH_DEG_PER_PX);
  if (rotated.yaw === state.yaw && rotated.pitch === state.pitch) return;
  const firstTurn = !state.hasRotated;
  applyPose(firstTurn ? withHasRotated(rotated) : rotated);
  if (firstTurn) updateHint();
}

/** Применяет новый масштаб и/или сдвиг кадра, не трогая поворот и свет. */
function applyView(view: { zoom: number; panX: number; panY: number }): void {
  if (view.zoom === state.zoom && view.panX === state.panX && view.panY === state.panY) return;
  applyPose({ ...state, zoom: view.zoom, panX: view.panX, panY: view.panY });
  // Жестовый путь не перерисовывает SVG и всю панель: обновляем только две
  // компактные кнопки кадрирования, чтобы «По центру»/«Сброс масштаба»
  // становились активными сразу после жеста.
  compositionPanel?.syncViewControls(state);
}

/**
 * Двухпальцевый жест: масштаб и перемещение — одной непрерывной операцией.
 * Точка между пальцами остаётся под ними, поэтому приблизить можно именно
 * нужное место, а сдвинув два пальца вместе — показать отрезанную макушку
 * или нижний край бюста. Кадр не может «уехать» бесследно: сдвиг ограничен.
 */
function onPinch(effect: { zoomFactor: number; dx: number; dy: number; midX: number; midY: number }): void {
  if (drawingMode.active || fatalShown) return;
  if (lightAnimation) stopLightAnimation();
  const rect = canvas.getBoundingClientRect();
  const width = canvas.clientWidth || window.innerWidth;
  const height = canvas.clientHeight || window.innerHeight;
  // Зеркало отражает изображение по X относительно центра свободной области
  // centerX (в боковой раскладке это (width - reserveRight) / 2, в нижней —
  // width / 2): переводим экранные координаты середины пальцев вокруг centerX
  // до расчёта кадра, иначе жест и точка масштабирования разъедутся с моделью (#16).
  const mirrored = state.analysis.mirrored;
  const rawFromX = effect.midX - effect.dx - rect.left;
  const rawToX = effect.midX - rect.left;
  const mirrorAxisX = mirrored ? computeFrame(width, height, 1, reserveTop).centerX : 0;
  const view = transformPinchView({
    width,
    height,
    zoom: state.zoom,
    panX: state.panX,
    panY: state.panY,
    factor: effect.zoomFactor,
    fromX: mirrored ? mirrorScreenX(rawFromX, mirrorAxisX) : rawFromX,
    fromY: effect.midY - effect.dy - rect.top,
    toX: mirrored ? mirrorScreenX(rawToX, mirrorAxisX) : rawToX,
    toY: effect.midY - rect.top,
    reserveTop,
  });
  applyView(view);
}

/**
 * Перемещение кадра правой/средней кнопкой мыши, Пробелом + ЛКМ или двумя
 * пальцами (тачпад, компьютер, сенсорный экран). При зеркальном отражении
 * горизонтальный сдвиг меняет знак до расчёта кадра — изображение идёт за
 * курсором/пальцами, а не навстречу им.
 */
function onPanByMouse(dxPx: number, dyPx: number): void {
  if (drawingMode.active || fatalShown) return;
  if (lightAnimation) stopLightAnimation();
  const screenDx = state.analysis.mirrored ? -dxPx : dxPx;
  const view = panViewByPixels(
    canvas.clientWidth || window.innerWidth,
    canvas.clientHeight || window.innerHeight,
    state.zoom,
    state.panX,
    state.panY,
    screenDx,
    dyPx,
    reserveTop,
  );
  applyView({ zoom: state.zoom, panX: view.x, panY: view.y });
}

/** Колесо: серия событий копится как одна операция до паузы или другого действия. */
function onWheelZoom(factor: number): void {
  if (drawingMode.active || fatalShown) return;
  // Колесо сначала останавливает и коммитит шаг анимации света, и только потом
  // снимает wheelBase — так Undo всегда откатывает операции в обратном порядке.
  if (lightAnimation) stopLightAnimation();
  const width = canvas.clientWidth || window.innerWidth;
  const height = canvas.clientHeight || window.innerHeight;
  const base = computeFrame(width, height, 1, reserveTop);
  const view = transformPinchView({
    width,
    height,
    zoom: state.zoom,
    panX: state.panX,
    panY: state.panY,
    factor,
    fromX: base.centerX,
    fromY: base.centerY,
    toX: base.centerX,
    toY: base.centerY,
    reserveTop,
  });
  if (view.zoom === state.zoom && view.panX === state.panX && view.panY === state.panY) return;
  if (wheelBase === null) wheelBase = state;
  applyView(view);
  if (wheelTimer !== null) window.clearTimeout(wheelTimer);
  wheelTimer = window.setTimeout(() => {
    wheelTimer = null;
    flushWheelGroup();
  }, WHEEL_GROUP_MS);
}

function currentAzimuth(s: SceneState, slot: LampSlot): number | null {
  if (slot === 'primary') return s.azimuth;
  const lamp = slot === 'second' ? s.secondLight : s.thirdLight;
  return lamp ? lamp.azimuth : null;
}

/**
 * Возвращает слот лампы, если между before и after изменился только её азимут.
 * Позволяет горячему пути ведения лампы по схеме обновлять только маркер орбиты.
 */
function changedAzimuthOnlySlot(before: SceneState, after: SceneState): LampSlot | null {
  if (before.elevation !== after.elevation || before.primaryLight !== after.primaryLight) {
    return null;
  }
  if (before.azimuth !== after.azimuth) {
    return before.secondLight === after.secondLight && before.thirdLight === after.thirdLight
      ? 'primary'
      : null;
  }
  if (before.secondLight !== after.secondLight) {
    if (
      before.thirdLight !== after.thirdLight ||
      before.secondLight === null ||
      after.secondLight === null ||
      before.secondLight.azimuth === after.secondLight.azimuth ||
      before.secondLight.elevation !== after.secondLight.elevation ||
      !lightSettingsEqual(before.secondLight, after.secondLight)
    ) {
      return null;
    }
    return 'second';
  }
  if (before.thirdLight !== after.thirdLight) {
    if (
      before.thirdLight === null ||
      after.thirdLight === null ||
      before.thirdLight.azimuth === after.thirdLight.azimuth ||
      before.thirdLight.elevation !== after.thirdLight.elevation ||
      !lightSettingsEqual(before.thirdLight, after.thirdLight)
    ) {
      return null;
    }
    return 'third';
  }
  return null;
}

function onPanelChange(next: SceneState): void {
  if (drawingMode.active || fatalShown) return;
  // Любое ручное изменение (панель, клавиатура, выбор модели, добавление или
  // удаление лампы) останавливает бег лампы до сравнения состояний: даже
  // клик по уже выбранному цвету — намерение художника остановить анимацию.
  if (lightAnimation) stopLightAnimation();
  if (sceneValuesEqual(next, state)) return;
  const before = state;
  // Дискретное изменение (клавиатура, ввод без pointerdown) — отдельный шаг:
  // незакрытая серия колеса должна попасть в историю раньше него.
  if (activeSources.size === 0) flushWheelGroup();
  const envPresenceChanged = (before.surface !== null) !== (next.surface !== null);
  const lightChanged =
    before.azimuth !== next.azimuth ||
    before.elevation !== next.elevation ||
    before.primaryLight !== next.primaryLight ||
    before.secondLight !== next.secondLight ||
    before.thirdLight !== next.thirdLight;
  const sceneChanged =
    before.subject !== next.subject ||
    before.backdrop !== next.backdrop ||
    before.surface !== next.surface;
  const subjectUiChanged =
    before.subject !== next.subject ||
    before.backdrop?.id !== next.backdrop?.id ||
    before.surface?.id !== next.surface?.id;
  const analysisChanged = before.analysis !== next.analysis;
  const compositionChanged = before.composition !== next.composition;
  const viewChanged =
    before.zoom !== next.zoom || before.panX !== next.panX || before.panY !== next.panY;
  const azimuthOnlySlot = lightChanged ? changedAzimuthOnlySlot(before, next) : null;

  state = next;
  const lightAnnouncement =
    lightChanged && azimuthOnlySlot === null ? lightChangeAnnouncement(before, state) : null;
  scene?.apply(state);
  if (lightChanged) {
    if (azimuthOnlySlot !== null) lightPanel?.syncOrbit(state, azimuthOnlySlot);
    else lightPanel?.sync(state, activeLamp);
  }
  if (sceneChanged) scenePanel?.sync(state);
  if (analysisChanged) analysisPanel?.sync(state);
  if (compositionChanged) syncCompositionView();
  else if (viewChanged) compositionPanel?.syncViewControls(state);
  if (subjectUiChanged) syncSubjectUi();
  if (envPresenceChanged) refreshLayout();
  scheduleSave();
  if (activeSources.size === 0) commitOperation(before, state);
  if (lightAnnouncement) announce(lightAnnouncement);
}

/**
 * Короткая озвучка дискретных изменений света, у которых нет собственной
 * подписи в live-регионе: типа источника, насадки и произвольного RGB-цвета.
 * Возвращает null для движений, яркости, пресетов и остальных действий.
 */
function lightChangeAnnouncement(before: SceneState, after: SceneState): string | null {
  for (const slot of LAMP_SLOTS) {
    const previous = getLamp(before, slot);
    const next = getLamp(after, slot);
    if (!previous || !next) continue;
    if (previous.type !== next.type) return `Тип света: ${LIGHT_TYPE_LABELS[next.type]}.`;
    if (previous.modifier !== next.modifier) return `Насадка: ${MODIFIER_LABELS[next.modifier]}.`;
    if (
      previous.color !== next.color &&
      isLightColorValue(next.color) &&
      !isLightColorId(next.color)
    ) {
      return `Свой цвет: ${lightColorCss(next.color)}.`;
    }
  }
  return null;
}

/* ------------------------------------------------------------------ */
/* Анимация света                                                      */
/* ------------------------------------------------------------------ */

/**
 * Включает равномерный обход модели лампой, выбранной для настройки в момент
 * нажатия «Анимация»: 15°/с, полный круг за 24 секунды. Какую лампу ведём —
 * запоминается в lightAnimation.slot и дальше не зависит от activeLamp:
 * выбор другой лампы остановит бег, а не перенаправит его.
 *
 * Все тики идут как одна непрерывная операция истории ('animation'):
 * остановка (повторное нажатие, «Готово», ручное изменение, отмена, режим
 * «Для рисования») фиксирует ровно один шаг. Запуск невозможен до готовности
 * сцены, при фатальной ошибке и в «Для рисования» — те же запреты, что у
 * beginContinuous; поэтому регистрация источника проверяется до первого тика.
 */
function startLightAnimation(): void {
  if (lightAnimation || drawingMode.active || fatalShown || contextLost || !ready) return;
  const slot: LampSlot = activeLamp;
  if (!getLamp(state, slot)) return;
  beginContinuous('animation');
  if (!activeSources.has('animation')) return;
  lightAnimation = { slot, rafId: 0, lastTickMs: performance.now(), moved: false };
  lightPanel?.setAnimationActive(true);
  lightAnimation.rafId = requestAnimationFrame(tickLightAnimation);
  announce('Анимация света включена: лампа обходит модель по кругу.');
}

/**
 * Горячий путь одного кадра анимации (60–120 FPS): обновляет только 3D-сцену,
 * маркер круговой схемы (если панель света открыта) и троттленное сохранение.
 * Не клонирует SceneState, не трогает скрытые панели и SVG-оверлей композиции.
 */
function applyLightAnimationTick(next: SceneState, slot: LampSlot): void {
  if (drawingMode.active || fatalShown) return;
  if (next === state) return;
  state = next;
  if (lightAnimation) lightAnimation.moved = true;
  scene?.apply(state);
  if (panelOpen && openedPanel === 'light') {
    lightPanel?.syncOrbit(state, slot);
  }
  // При пустой истории кнопка «Отменить» активируется один раз с первым сдвигом
  // лампы (#34), без лишних записей в DOM на следующих кадрах анимации.
  if (undoButton.disabled && canUndoNow()) {
    updateUndoHistoryUi();
  }
  scheduleAnimationSave();
}

/**
 * Один кадр анимации. Шаг считается от реального времени, прошедшего с
 * прошлого кадра (nextAzimuth сам ограничивает скачок 250 мс), и применяется
 * к той лампе, с которой анимация была запущена.
 */
function tickLightAnimation(now: number): void {
  const animation = lightAnimation;
  if (!animation) return;
  const azimuth = currentAzimuth(state, animation.slot);
  if (azimuth === null) {
    stopLightAnimation();
    return;
  }
  const dt = now - animation.lastTickMs;
  animation.lastTickMs = now;
  const next = withAzimuth(state, nextAzimuth(azimuth, dt), animation.slot);
  applyLightAnimationTick(next, animation.slot);
  if (lightAnimation === animation) {
    animation.rafId = requestAnimationFrame(tickLightAnimation);
  }
}

/**
 * Останавливает анимацию (если она идёт): отменяет кадр, закрывает
 * непрерывную операцию 'animation' (один шаг истории за весь пробег),
 * сбрасывает троттлинг сохранения, фиксирует запись итогового угла,
 * отпускает кнопку и озвучивает остановку. Повторный вызов безопасен.
 */
function stopLightAnimation(): void {
  const animation = lightAnimation;
  if (!animation) return;
  lightAnimation = null;
  cancelAnimationFrame(animation.rafId);
  if (animationSaveTimer !== null) {
    window.clearTimeout(animationSaveTimer);
    animationSaveTimer = null;
  }
  endContinuous('animation');
  updateUndoHistoryUi();
  if (animation.moved) scheduleSave();
  lightPanel?.setAnimationActive(false);
  announce('Анимация света остановлена.');
}

/** Кнопка «Анимация»: первый щелчок запускает бег, второй — останавливает. */
function onAnimationToggle(): void {
  if (lightAnimation) stopLightAnimation();
  else startLightAnimation();
}

/* ------------------------------------------------------------------ */
/* Панель света                                                        */
/* ------------------------------------------------------------------ */

/** Выбор лампы для настройки — только интерфейс, без шага истории и без записи сцены. */
function selectLamp(slot: LampSlot): void {
  if (drawingMode.active || fatalShown) return;
  if (!getLamp(state, slot)) return;
  if (activeLamp === slot) return;
  // Переключение лампы — ручное действие: бег прежней лампы прекращается
  // (один шаг истории), новая лампа стоит на месте, пока её не запустят.
  if (lightAnimation) stopLightAnimation();
  activeLamp = slot;
  lightPanel?.sync(state, activeLamp);
}

/**
 * «Добавить свет»: сначала появляется вторая независимая лампа, а когда она
 * уже есть — третья (после удаления второй «Добавить свет» снова добавит её,
 * даже если третья осталась). Только что добавленная лампа сразу выбирается.
 */
function addLight(): void {
  if (drawingMode.active || fatalShown) return;
  let next: SceneState;
  let slot: LampSlot;
  if (!state.secondLight) {
    next = withAddedSecondLight(state);
    if (!next.secondLight) return;
    slot = 'second';
  } else if (!state.thirdLight) {
    next = withAddedThirdLight(state);
    if (!next.thirdLight) return;
    slot = 'third';
  } else {
    return;
  }
  activeLamp = slot;
  onPanelChange(next);
  announce(slot === 'third' ? 'Добавлена лампа 03.' : 'Добавлена лампа 02.');
}

/**
 * Удаление второй или третьей лампы. Если удалили активную — активной снова
 * становится первая; если неактивную — выбор художника не меняется. Остальные
 * лампы сохраняют все свои настройки.
 */
function removeLight(slot: LampSlot): void {
  if (drawingMode.active || fatalShown || slot === 'primary') return;
  const exists = slot === 'second' ? state.secondLight !== null : state.thirdLight !== null;
  if (!exists) return;
  if (activeLamp === slot) activeLamp = 'primary';
  onPanelChange(slot === 'second' ? withRemovedSecondLight(state) : withRemovedThirdLight(state));
  announce(slot === 'third' ? 'Лампа 03 удалена.' : 'Лампа 02 удалена.');
}

function openPanel(kind: PanelKind): void {
  if (!ready || panelOpen || fatalShown || drawingMode.active) return;
  openPanelKind(kind);
}

/** Открывает одну из панелей («Свет», «Модель» или «Анализ»); второй панели в этот момент нет. */
function openPanelKind(kind: PanelKind): void {
  panelOpen = true;
  openedPanel = kind;
  renderUi();
  if (kind === 'light') {
    lightPanel?.sync(state, activeLamp);
  } else if (kind === 'model') {
    scenePanel?.sync(state);
    syncSubjectUi();
  } else {
    analysisPanel?.sync(state);
    compositionPanel?.sync(state);
  }
  // Передаём фокус самой панели (не сцене): кадр и свет при этом не меняются.
  panelElementFor(kind).focus({ preventScroll: true });
}

function closePanel(returnFocus = true): void {
  if (!panelOpen) return;
  // «Готово»/Escape закрывают панель — анимация и операции панели не должны её пережить.
  if (lightAnimation) stopLightAnimation();
  endPanelOperations();
  // Этап 23: закрытие панели снимает активный инструмент, линию/пробу и
  // readout; сохранённые направляющие, рамка и силуэт остаются.
  compositionPanel?.deactivateTools();
  cancelCompositionPointer();
  activeCompositionTool = null;
  clearCompositionTransients();
  resetSpacePan();
  const closed = openedPanel;
  panelOpen = false;
  renderUi();
  if (ready && !fatalShown && !drawingMode.active) refreshLayout();
  if (returnFocus && ready && !fatalShown && !drawingMode.active) {
    panelTriggerFor(closed).focus({ preventScroll: true });
  }
}

/** Выбор модели в панели: один шаг истории, свет и ракурс не меняются. */
function chooseSubject(id: SubjectId): void {
  if (!ready || fatalShown || drawingMode.active || id === state.subject) return;
  const next = withSubject(state, id);
  if (next === state) return;
  onPanelChange(next);
  announce(getSubject(state.subject).announce);
}

/* ------------------------------------------------------------------ */
/* Режим «Для рисования»                                               */
/* ------------------------------------------------------------------ */

function enterDrawingMode(): void {
  if (!ready || fatalShown || subjectLoading || contextLost || drawingMode.active) return;
  endPanelOperations();
  // Этап 23: «Для рисования» — чистый кадр. Активный инструмент, линия и
  // проба снимаются; оверлей скрыт в renderUi, силуэт временно выключается
  // через scene.setStudyAidsVisible(false) и возвращается после выхода.
  compositionPanel?.deactivateTools();
  cancelCompositionPointer();
  activeCompositionTool = null;
  clearCompositionTransients();
  overlayCameraActive = false;
  resetSpacePan();
  // Бег лампы — часть обычного режима: вход в «Для рисования» останавливает
  // его (накопленный шаг истории фиксируется), а сами учебные маркеры
  // источников скрываются, чтобы кадр для рисования остался без aids.
  if (lightAnimation) stopLightAnimation();
  // Незаконченные жесты и серия колеса не теряются: они становятся шагами истории.
  flushWheelGroup();
  finalizeActiveOperations(false);
  scene?.setStudyAidsVisible(false);
  gestures?.reset();
  hideToast();
  hideSaveNotice();
  pendingSave = null;
  if (panelOpen) panelKindToRestore = openedPanel;
  drawingMode = startDrawingMode(drawingMode, panelOpen);
  panelOpen = false;
  canvas.setAttribute('aria-label', DRAWING_MODE_CANVAS_LABEL);
  renderUi();
  drawingReturn.focus({ preventScroll: true });
  announce('Режим для рисования. Кадр заблокирован. Нажмите «Вернуться», чтобы возобновить управление.');
}

function exitDrawingMode(): void {
  if (!drawingMode.active) return;
  scene?.setStudyAidsVisible(true);
  const reopenPanel = panelAfterDrawing(drawingMode, panelOpen);
  drawingMode = stopDrawingMode(drawingMode);
  panelOpen = reopenPanel && ready && !fatalShown;
  if (panelOpen) openedPanel = panelKindToRestore;
  syncSubjectUi();
  gestures?.reset();
  overlayCameraActive = false;
  resetSpacePan();
  activeSources.clear();
  operationBase = null;
  renderUi();
  lightPanel?.sync(state, activeLamp);
  scenePanel?.sync(state);
  analysisPanel?.sync(state);
  refreshLayout();
  if (panelOpen) panelElementFor(openedPanel).focus({ preventScroll: true });
  else if (ready && !fatalShown) drawingStart.focus({ preventScroll: true });
  announce(
    !panelOpen
      ? 'Управление снова доступно.'
      : openedPanel === 'model'
        ? 'Управление снова доступно. Панель модели открыта.'
        : openedPanel === 'analysis'
          ? 'Управление снова доступно. Панель анализа открыта.'
          : 'Управление снова доступно. Панель света открыта.',
  );
}

/* ------------------------------------------------------------------ */
/* События                                                                 */
/* ------------------------------------------------------------------ */

trigger.addEventListener('click', () => openPanel('light'));
modelTrigger.addEventListener('click', () => openPanel('model'));
analysisTrigger.addEventListener('click', () => openPanel('analysis'));
modelDone.addEventListener('click', () => closePanel());
undoButton.addEventListener('click', undoLast);
for (const card of modelCards) {
  card.addEventListener('click', () => {
    const id = card.dataset.subject;
    if (isSubjectId(id)) chooseSubject(id);
  });
}
drawingStart.addEventListener('click', enterDrawingMode);
drawingReturn.addEventListener('click', exitDrawingMode);
photoSave.addEventListener('click', onPhotoSaveClick);
for (const button of photoRatioButtons) {
  button.addEventListener('click', () => selectPhotoFormat(button));
}
for (const button of photoVariantButtons) {
  button.addEventListener('click', () => selectPhotoVariant(button));
}
photoFormatSave.addEventListener('click', savePhotoWithSelection);
photoFormatClose.addEventListener('click', cancelPhotoFormat);
photoFormat.addEventListener('cancel', (event) => {
  // Escape закрывает только выбор формата, а не панель света под ним.
  event.preventDefault();
  cancelPhotoFormat();
});
photoFormat.addEventListener('click', (event) => {
  // Щелчок по затемнённой подложке вне окна — тоже отмена.
  if (event.target === photoFormat) cancelPhotoFormat();
});

document.addEventListener('keydown', (event) => {
  if (isSpaceKey(event)) {
    // Пробел — модификатор альтернативного перемещения кадра (Пробел + ЛКМ).
    // Физическое состояние клавиши помним и в диалогах: если диалог открылся
    // при зажатом Пробеле, его отпускание не должно нажать кнопку в диалоге.
    if (!event.repeat) spaceHeld = true;
    // Открытый диалог обрабатывает Пробел сам (нативные кнопки диалога).
    if (saveFallback.open || photoFormat.open) return;
    // В полях ввода и с модификаторами не вмешиваемся; в «Для рисования»
    // управление заблокировано. preventDefault только на холсте/body, чтобы
    // страница не прокручивалась; на сфокусированной кнопке Пробел сохраняет
    // нативное нажатие, пока не использован как модификатор камеры.
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    if (drawingMode.active || fatalShown || !ready) return;
    if (isTextEntryTarget(event.target)) return;
    if (isCanvasOrBodyTarget(event.target)) event.preventDefault();
    if (!event.repeat) {
      spacePanActive = true;
      syncSpacePanUi();
    }
    return;
  }
  // Открытое окно запасного сохранения само обрабатывает Escape и удерживает
  // фокус. Не даём той же клавише закрыть панель света под ним.
  if (saveFallback.open || photoFormat.open) return;
  if (event.key === 'Escape') {
    if (drawingMode.active) {
      event.preventDefault();
      exitDrawingMode();
      return;
    }
    if (panelOpen) {
      event.preventDefault();
      closePanel();
      return;
    }
  }
  // Ctrl+Z / ⌘Z. В режиме рисования, при вводе в поле и с Shift (это был бы
  // Redo, которого нет) — игнорируем. Redo не добавляем.
  if ((event.ctrlKey || event.metaKey) && !event.altKey && !event.shiftKey) {
    if (event.key.toLowerCase() !== 'z') return;
    if (drawingMode.active || fatalShown || !ready) return;
    if (isTextEntryTarget(event.target)) return;
    event.preventDefault();
    undoLast();
  }
});

document.addEventListener(
  'keyup',
  (event) => {
    if (!isSpaceKey(event)) return;
    // Если Пробел сработал как модификатор камеры или был зажат при открытии
    // диалога, его отпускание не должно «нажать» сфокусированную кнопку.
    if (spacePanUsed) {
      event.preventDefault();
      event.stopPropagation();
    }
    resetSpacePan();
  },
  true,
);

/* ------------------------------------------------------------------ */
/* Запуск                                                              */
/* ------------------------------------------------------------------ */

function boot(): void {
  refreshLayout();
  window.addEventListener('resize', refreshLayout);
  window.addEventListener('orientationchange', refreshLayout);
  // «Зажатый» Пробел и незавершённые операции панелей не должны пережить уход со вкладки/blur.
  const onWindowSuspend = (): void => {
    resetSpacePan();
    endPanelOperations();
  };
  window.addEventListener('blur', onWindowSuspend);
  window.addEventListener('pagehide', onWindowSuspend);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') onWindowSuspend();
  });
  if (coarsePointerQuery) {
    const onPointerKindChange = (): void => refreshLayout();
    if (typeof coarsePointerQuery.addEventListener === 'function') {
      coarsePointerQuery.addEventListener('change', onPointerKindChange);
    } else if (typeof coarsePointerQuery.addListener === 'function') {
      coarsePointerQuery.addListener(onPointerKindChange);
    }
  }

  try {
    scene = new StudioScene(canvas, {
      onReady: markReady,
      onError: (kind) => {
        // Стартовый сбой модели или невосстановимый WebGL: освобождаем сцену и показываем сообщение.
        scene?.dispose();
        scene = null;
        showFatal(kind);
      },
      onLoadingChange: (busy) => {
        // Первичная загрузка уже показывает «Загружаем модель…» до markReady.
        subjectLoading = busy;
        if (!ready || fatalShown) return;
        syncLoadingBanner();
        renderUi();
      },
      onSubjectReady: (id) => {
        confirmedSubject = id;
        if (pendingSubjectSave && ready && !fatalShown && state.subject === id) {
          pendingSubjectSave = false;
          scheduleSave();
        }
      },
      onSubjectLoadError: (failedId, fallbackId) => {
        if (fatalShown) return;
        const hadSurface = state.surface !== null;
        state = rollbackFailedSubjectState(state, failedId, fallbackId, history);
        if (operationBase && operationBase.subject === failedId) {
          operationBase = withSubject(operationBase, fallbackId);
        }
        if (wheelBase && wheelBase.subject === failedId) {
          wheelBase = withSubject(wheelBase, fallbackId);
        }
        if (state.subject === confirmedSubject) {
          pendingSubjectSave = false;
        }
        syncSubjectUi();
        scenePanel?.sync(state);
        if (hadSurface !== (state.surface !== null)) refreshLayout();
        updateUndoHistoryUi();
        syncLoadingBanner();
        renderUi();
        const notice = `Не удалось загрузить «${getSubject(failedId).name}». Оставлена прежняя модель.`;
        if (drawingMode.active) announce(notice);
        else showSaveNotice(notice, 4200);
      },
      onContextLost: () => {
        if (fatalShown) return;
        stopLightAnimation();
        endPanelOperations();
        contextLost = true;
        syncLoadingBanner();
        renderUi();
        announce('Контекст 3D временно потерян. Восстанавливаем сцену…');
      },
      onContextRestored: () => {
        if (fatalShown) return;
        contextLost = false;
        syncLoadingBanner();
        renderUi();
        announce('Сцена восстановлена.');
      },
    });
  } catch {
    showFatal('webgl');
    return;
  }
  scene.apply(state);
  scene.setTopReserve(reserveTop);

  lightPanel = new LightPanel(panel, activeLamp, state, {
    getState: () => state,
    onChange: onPanelChange,
    onSelectLamp: selectLamp,
    onAddLight: addLight,
    onRemoveLight: removeLight,
    onAnimationToggle,
    onOperationStart: beginContinuous,
    onOperationEnd: endContinuous,
    onClose: () => closePanel(),
  });
  lightPanel.sync(state, activeLamp);

  scenePanel = new ScenePanel(modelPanel, state, {
    getState: () => state,
    onChange: (next, message) => {
      onPanelChange(next);
      if (message) announce(message);
    },
    onOperationStart: (kind) => beginContinuous(kind),
    onOperationEnd: (kind) => endContinuous(kind),
    onClose: () => closePanel(),
  });
  scenePanel.sync(state);
  syncSubjectUi();

  analysisPanel = new AnalysisPanel(analysisPanelElement, state, {
    getState: () => state,
    onChange: onPanelChange,
    onAnnounce: announce,
    onOperationStart: (kind) => beginContinuous(kind),
    onOperationEnd: (kind) => endContinuous(kind),
    onClose: () => closePanel(),
  });
  analysisPanel.sync(state);

  compositionPanel = new CompositionPanel(analysisPanelElement, state, {
    getState: () => state,
    onChange: (next) => onPanelChange(next),
    onAnnounce: announce,
    onToolChange: handleCompositionToolChange,
    onResetTools: handleCompositionResetTools,
    onSnapChange: handleCompositionSnapChange,
    onTabChange: (tab) => {
      // Вкладка — только UI: шага истории нет. Уход с «Композиции» полностью
      // снимает временные следы инструментов (линию, пробу, черновик и readout),
      // не трогая сохранённые направляющие, рамку и силуэт (#35).
      if (tab !== 'composition') {
        cancelCompositionPointer();
        clearCompositionTransients();
      }
      syncCompositionView();
    },
  });
  compositionPanel.sync(state);

  // Захват указателя для «Визира» и «Пипетки» живёт только на SVG-оверлее:
  // при выключенном инструменте слой с pointer-events:none пропускает жесты
  // к холсту, а при включённом — события не доходят до attachSceneGestures.
  compositionOverlay.addEventListener('pointerdown', onCompositionPointerDown);
  compositionOverlay.addEventListener('pointermove', onCompositionPointerMove);
  compositionOverlay.addEventListener('pointerup', (event) => finishCompositionPointer(event, true));
  compositionOverlay.addEventListener('pointercancel', (event) => finishCompositionPointer(event, false));
  compositionOverlay.addEventListener('lostpointercapture', (event) =>
    finishCompositionPointer(event, false),
  );
  compositionOverlay.addEventListener(
    'wheel',
    (event) => {
      if (activeCompositionTool === null) return;
      event.preventDefault();
      if (
        !shouldForwardOverlayWheel({
          activeTool: activeCompositionTool,
          ready,
          fatalShown,
          drawingActive: drawingMode.active,
          modalOpen: photoFormat.open || saveFallback.open,
          hasSightingDraft: sightingDraft !== null,
        })
      ) {
        return;
      }
      onWheelZoom(wheelZoomFactor(event.deltaY, event.deltaMode));
    },
    { passive: false },
  );
  // На оверлее активного инструмента ПКМ/СКМ и Пробел + ЛКМ панорамируют,
  // поэтому системное меню и «средний клик» здесь подавляются.
  compositionOverlay.addEventListener('contextmenu', (event) => event.preventDefault());
  compositionOverlay.addEventListener('auxclick', (event) => event.preventDefault());
  // Второй палец при активном инструменте без черновика (пипетка) передаёт
  // оба указателя камере; при активном черновике визира это делает
  // onWindowSightingPointerDown (подключён в attachSightingDraftListeners).
  window.addEventListener('pointerdown', onWindowOverlaySecondPointer, true);

  gestures = attachSceneGestures(
    canvas,
    {
      onRotate,
      onPinch,
      onPan: onPanByMouse,
      onWheelZoom,
      onGestureStart: () => beginContinuous('canvas'),
      onGestureEnd: () => {
        endContinuous('canvas');
        finishOverlayCameraGesture();
      },
    },
    {
      // Пробел — альтернатива правой кнопке на холсте; намерение фиксируется при нажатии.
      isPanModifierActive: () => spacePanActive,
      onPanModifierUse: markSpacePanUsed,
    },
  );

  // Когда текст увеличили уже после загрузки, верхние кнопки меняют размер —
  // пересчитываем отступ кадра. В «Для рисования» кнопки скрыты, не трогаем.
  if (typeof ResizeObserver !== 'undefined') {
    const controlsObserver = new ResizeObserver(() => {
      if (!ready || fatalShown || drawingMode.active || panelOpen) return;
      refreshLayout();
    });
    controlsObserver.observe(topControls);
  }

  renderUi();
  updateUndoHistoryUi();
}

boot();
