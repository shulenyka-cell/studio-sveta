/**
 * Состояние сцены «Студии света» и его безопасное сохранение в localStorage.
 *
 * Версия 5 (этап 7): добавлены выбранные фон и поверхность под моделью —
 * `backdrop` и `surface` (id из каталога environment.ts + цвет `#rrggbb`).
 * По умолчанию оба равны null: «Без фона» / «Без поверхности», сцена выглядит
 * и ведёт себя точно так же, как в версии 4. Снимки версий 1–4 переводятся в
 * версию 5 с сохранением всех прежних полей; фон и поверхность у них пустые.
 *
 * Версия 4 (этап 6): съёмная причёска и её переключатель убраны совсем; на
 * голове по умолчанию — обрубовка по Гудону. В состояние добавлена выбранная
 * учебная модель `subject` (шесть моделей: Гудон, Давид, анатомия женщины,
 * анатомия мужчины, куб, шар; «Портрет модели» и «Илья» убраны по просьбе
 * художника 21.12.2026). Снимки версий 1–3 читаются и переводятся в версию 4:
 * свет, поворот, масштаб и кадр художника сохраняются, а моделью становится
 * обрубовка (волосы из старых снимков отбрасываются). Открытая панель,
 * выбранная для настройки лампа и режим рисования в сохранение не входят.
 *
 * Совместимость снимков версии 4: прежние идентификаторы `aphrodite` (Афродита),
 * `faustina` (Фаустина Младшая) и `model_woman` («Портрет модели» — женщина с
 * пучком) при чтении приводятся к `female_anatomy` («Анатомия женщины»), а `ilya`
 * («Илья») — к `male_anatomy` («Анатомия мужчины»); свет, поза, лампы и кадр
 * сохраняются. Пишутся только актуальные идентификаторы (isSubjectId/withSubject
 * удалённые id не принимают); неизвестные и битые значения по-прежнему отклоняются.
 */

import { DEFAULT_SUBJECT, isSubjectId, normalizeSubject, type SubjectId } from './subjects';
import {
  getBackdrop,
  getSurface,
  isBackdropId,
  isSurfaceId,
  normalizeHexColor,
  type BackdropId,
  type SurfaceId,
} from './environment';

export const STORAGE_KEY = 'studio-sveta.scene.v1';
export const STATE_VERSION = 5;

export const LIMITS = {
  /** Наклон головы вокруг собственной оси X, градусы. */
  pitchMin: -24,
  pitchMax: 24,
  /** Масштаб камеры: 1 — исходный кадр. */
  zoomMin: 0.55,
  zoomMax: 1.9,
  /** Предел сдвига увеличенного кадра в мировых единицах (страховка при загрузке). */
  panMax: 4,
  /** Высота света задана углом подъёма луча от центра головы, градусы. */
  elevationMin: -55,
  elevationMax: 75,
} as const;

export const DEFAULTS = {
  /** Голова в три четверти: лицо чуть повёрнуто вправо от зрителя. */
  yaw: 26,
  /** Лёгкий подъём подбородка. */
  pitch: -3,
  zoom: 1,
  /** Сдвиг кадра в мировых единицах: +X — вправо, +Y — вниз по экрану. */
  panX: 0,
  panY: 0,
  /** 0 — спереди, 90 — справа от зрителя, 180 — сзади, 270 — слева. */
  azimuth: 322,
  /** Мягкий верхний боковой свет спереди слева. */
  elevation: 36,
} as const;

export type LightColorId = 'white' | 'warm' | 'cool';

export interface LightColorOption {
  id: LightColorId;
  label: string;
  /** Цвет источника для Three.js (sRGB). */
  hex: number;
  css: string;
}

/** Три оттенка белого: нейтральный, тёплый и холодный. */
export const LIGHT_COLORS: readonly LightColorOption[] = [
  { id: 'white', label: 'Белый', hex: 0xffffff, css: '#ffffff' },
  { id: 'warm', label: 'Тёплый', hex: 0xffc78a, css: '#ffc78a' },
  { id: 'cool', label: 'Холодный', hex: 0x9fc8ff, css: '#9fc8ff' },
];

export const LIGHT_LIMITS = {
  /** Яркость каждой лампы в процентах от исходной мощности прожектора. */
  intensityMin: 10,
  intensityMax: 200,
  intensityStep: 5,
  defaultIntensity: 100,
} as const;

export interface LightSettings {
  enabled: boolean;
  /** Яркость в процентах, [intensityMin, intensityMax]. */
  intensity: number;
  color: LightColorId;
}

export interface SecondLight extends LightSettings {
  /** Направление вокруг головы, градусы [0, 360). */
  azimuth: number;
  /** Высота над центром головы, градусы [elevationMin, elevationMax]. */
  elevation: number;
}

export type LampSlot = 'primary' | 'second';

/** Исходная первая лампа: включена, белая, полная яркость (тон этапов 1–3). */
export const PRIMARY_LIGHT_DEFAULTS: LightSettings = {
  enabled: true,
  intensity: LIGHT_LIMITS.defaultIntensity,
  color: 'white',
};

/**
 * Вторая лампа по умолчанию: холодный контровой свет сзади справа (120°, 24°).
 * На учебных моделях этапа 6 (обрубовка по Гудону, Давид, четыре головы fix4, куб и шар)
 * это положение даёт видимый холодный блик на правой стороне формы и не
 * повторяет первую лампу; прежние 205° почти полностью закрывались головой.
 * Уже сохранённые сцены сохраняют своё положение лампы.
 */
export const SECOND_LIGHT_DEFAULTS: SecondLight = {
  enabled: true,
  intensity: 65,
  color: 'cool',
  azimuth: 120,
  elevation: 24,
};

export interface SceneState {
  version: typeof STATE_VERSION;
  /** Поворот головы вокруг вертикали, градусы [0, 360). */
  yaw: number;
  /** Наклон головы, градусы [pitchMin, pitchMax]. */
  pitch: number;
  /** Масштаб в пределах [zoomMin, zoomMax]. */
  zoom: number;
  /** Сдвиг увеличенного кадра по X (мировые единицы, + вправо). */
  panX: number;
  /** Сдвиг увеличенного кадра по Y (мировые единицы, + вниз). */
  panY: number;
  /** Направление на первую лампу вокруг головы, градусы [0, 360). */
  azimuth: number;
  /** Высота первой лампы над центром головы, градусы [elevationMin, elevationMax]. */
  elevation: number;
  /** Включение, яркость и цвет первой лампы. */
  primaryLight: LightSettings;
  /** Вторая независимая лампа; null — её ещё не добавляли. */
  secondLight: SecondLight | null;
  /** Выбранная учебная модель сцены (этап 6). */
  subject: SubjectId;
  /** Выбранный фон (этап 7); null — «Без фона», прежний серый градиент. */
  backdrop: EnvironmentChoice<BackdropId> | null;
  /** Выбранная поверхность под моделью (этап 7); null — «Без поверхности». */
  surface: EnvironmentChoice<SurfaceId> | null;
  /** Был ли уже первый поворот головы (после него подсказка не возвращается). */
  hasRotated: boolean;
}

/** Выбор фона или поверхности: идентификатор записи каталога и цвет `#rrggbb`. */
export interface EnvironmentChoice<Id extends string> {
  id: Id;
  color: string;
}

/** Минимальный контракт хранилища, совместимый с window.localStorage. */
export interface StateStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/** Приводит угол к диапазону [0, 360). */
export function normalizeAngle(degrees: number): number {
  if (!Number.isFinite(degrees)) return 0;
  const wrapped = ((degrees % 360) + 360) % 360;
  if (wrapped >= 360 || wrapped === 0) return 0;
  return wrapped;
}

export function isLightColorId(value: unknown): value is LightColorId {
  return value === 'white' || value === 'warm' || value === 'cool';
}

/** Цвет источника по идентификатору; неизвестное значение безопасно даёт белый. */
export function lightColorHex(id: LightColorId): number {
  return LIGHT_COLORS.find((color) => color.id === id)?.hex ?? 0xffffff;
}

export function createDefaultState(): SceneState {
  return {
    version: STATE_VERSION,
    yaw: normalizeAngle(DEFAULTS.yaw),
    pitch: DEFAULTS.pitch,
    zoom: DEFAULTS.zoom,
    panX: DEFAULTS.panX,
    panY: DEFAULTS.panY,
    azimuth: normalizeAngle(DEFAULTS.azimuth),
    elevation: DEFAULTS.elevation,
    primaryLight: { ...PRIMARY_LIGHT_DEFAULTS },
    secondLight: null,
    subject: DEFAULT_SUBJECT,
    backdrop: null,
    surface: null,
    hasRotated: false,
  };
}

function readLightSettings(raw: unknown): LightSettings | null {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) return null;
  const value = raw as Record<string, unknown>;
  if (typeof value.enabled !== 'boolean') return null;
  if (!isFiniteNumber(value.intensity)) return null;
  if (value.intensity < LIGHT_LIMITS.intensityMin || value.intensity > LIGHT_LIMITS.intensityMax) return null;
  if (!isLightColorId(value.color)) return null;
  return { enabled: value.enabled, intensity: value.intensity, color: value.color };
}

function readSecondLight(raw: unknown): SecondLight | null {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) return null;
  const value = raw as Record<string, unknown>;
  const settings = readLightSettings(value);
  if (!settings) return null;
  if (!isFiniteNumber(value.azimuth) || !isFiniteNumber(value.elevation)) return null;
  if (value.elevation < LIMITS.elevationMin || value.elevation > LIMITS.elevationMax) return null;
  return {
    ...settings,
    azimuth: normalizeAngle(value.azimuth),
    elevation: value.elevation,
  };
}

/**
 * Снимок версии 1 (один белый источник, без второй лампы, сдвига кадра и выбора
 * модели) переводится сразу в актуальную версию: фон и поверхность пустые.
 */
function migrateVersion1(raw: Record<string, unknown>): SceneState | null {
  if (raw.version !== 1) return null;
  if (
    !isFiniteNumber(raw.yaw) ||
    !isFiniteNumber(raw.pitch) ||
    !isFiniteNumber(raw.zoom) ||
    !isFiniteNumber(raw.azimuth) ||
    !isFiniteNumber(raw.elevation) ||
    typeof raw.hasRotated !== 'boolean'
  ) {
    return null;
  }
  if (raw.pitch < LIMITS.pitchMin || raw.pitch > LIMITS.pitchMax) return null;
  if (raw.zoom < LIMITS.zoomMin || raw.zoom > LIMITS.zoomMax) return null;
  if (raw.elevation < LIMITS.elevationMin || raw.elevation > LIMITS.elevationMax) return null;
  return {
    version: STATE_VERSION,
    yaw: normalizeAngle(raw.yaw),
    pitch: raw.pitch,
    zoom: raw.zoom,
    panX: 0,
    panY: 0,
    azimuth: normalizeAngle(raw.azimuth),
    elevation: raw.elevation,
    primaryLight: { ...PRIMARY_LIGHT_DEFAULTS },
    secondLight: null,
    subject: DEFAULT_SUBJECT,
    backdrop: null,
    surface: null,
    hasRotated: raw.hasRotated,
  };
}

/**
 * Снимок версии 2 (две лампы и сдвиг кадра) переводится в актуальную версию:
 * проверяем все поля прежней версии, моделью ставим обрубовку по Гудону, а фон
 * и поверхность оставляем пустыми (в версии 2 их не было).
 */
function migrateVersion2(raw: Record<string, unknown>): SceneState | null {
  return validateState({
    ...raw,
    version: STATE_VERSION,
    subject: DEFAULT_SUBJECT,
    backdrop: null,
    surface: null,
  });
}

/**
 * Снимок версии 3 (появилась съёмная причёска) переводится в актуальную версию:
 * hairVisible из старого снимка отбрасывается, остальные поля проверяются,
 * моделью становится обрубовка, фон и поверхность пустые.
 */
function migrateVersion3(raw: Record<string, unknown>): SceneState | null {
  if (raw.version !== 3) return null;
  return validateState({
    ...raw,
    version: STATE_VERSION,
    subject: DEFAULT_SUBJECT,
    backdrop: null,
    surface: null,
  });
}

/**
 * Снимок версии 4 (восемь учебных моделей) переводится в версию 5: все прежние
 * поля (свет, поза, кадр, модель) проверяются и сохраняются, а фон и
 * поверхность становятся пустыми — старый снимок выглядит как раньше.
 */
function migrateVersion4(raw: Record<string, unknown>): SceneState | null {
  if (raw.version !== 4) return null;
  return validateState({ ...raw, version: STATE_VERSION, backdrop: null, surface: null });
}

/** Читает выбор фона/поверхности из снимка версии 5: только null или {id, color}. */
function readEnvironmentChoice<Id extends string>(
  raw: unknown,
  isId: (value: unknown) => value is Id,
): EnvironmentChoice<Id> | null | undefined {
  if (raw === null) return null;
  if (typeof raw !== 'object' || Array.isArray(raw)) return undefined;
  const value = raw as Record<string, unknown>;
  if (!isId(value.id)) return undefined;
  const color = normalizeHexColor(value.color);
  if (color === null) return undefined;
  // Неизвестные поля не мешают, но в состояние попадает только пара id + color.
  return { id: value.id, color };
}

/**
 * Строгая проверка снимка текущей версии 5. Любое несоответствие (версия,
 * типы, NaN, бесконечность, выход за диапазон, неизвестный id фона или
 * поверхности, битый цвет) означает «снимка нет» — вызывающий код возьмёт
 * значения по умолчанию. Углы поворота и азимута нормализуются, цвет фона и
 * поверхности приводится к нижнему регистру. Свой цвет (не из палитры)
 * разрешён: палитра — только рекомендации.
 */
export function validateState(raw: unknown): SceneState | null {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) return null;
  const value = raw as Record<string, unknown>;
  if (value.version !== STATE_VERSION) return null;
  // Прежние идентификаторы `aphrodite`, `faustina`, `model_woman` из снимка v4
  // читаются как `female_anatomy`, а `ilya` — как `male_anatomy`; битые и
  // неизвестные значения normalizeSubject отвергает (null).
  const subject = normalizeSubject(value.subject);
  if (
    !isFiniteNumber(value.yaw) ||
    !isFiniteNumber(value.pitch) ||
    !isFiniteNumber(value.zoom) ||
    !isFiniteNumber(value.panX) ||
    !isFiniteNumber(value.panY) ||
    !isFiniteNumber(value.azimuth) ||
    !isFiniteNumber(value.elevation) ||
    subject === null ||
    typeof value.hasRotated !== 'boolean'
  ) {
    return null;
  }
  if (value.pitch < LIMITS.pitchMin || value.pitch > LIMITS.pitchMax) return null;
  if (value.zoom < LIMITS.zoomMin || value.zoom > LIMITS.zoomMax) return null;
  if (value.elevation < LIMITS.elevationMin || value.elevation > LIMITS.elevationMax) return null;
  if (Math.abs(value.panX) > LIMITS.panMax || Math.abs(value.panY) > LIMITS.panMax) return null;
  const primaryLight = readLightSettings(value.primaryLight);
  if (!primaryLight) return null;
  let secondLight: SecondLight | null = null;
  if (value.secondLight !== null && value.secondLight !== undefined) {
    secondLight = readSecondLight(value.secondLight);
    if (!secondLight) return null;
  }
  const backdrop = readEnvironmentChoice(value.backdrop, isBackdropId);
  if (backdrop === undefined) return null;
  const surface = readEnvironmentChoice(value.surface, isSurfaceId);
  if (surface === undefined) return null;
  const zoomed = value.zoom > 1;
  return {
    version: STATE_VERSION,
    yaw: normalizeAngle(value.yaw),
    pitch: value.pitch,
    zoom: value.zoom,
    panX: zoomed ? value.panX : 0,
    panY: zoomed ? value.panY : 0,
    azimuth: normalizeAngle(value.azimuth),
    elevation: value.elevation,
    primaryLight,
    secondLight,
    subject,
    backdrop,
    surface,
    hasRotated: value.hasRotated,
  };
}

/** Разбирает строку из localStorage; при любой ошибке возвращает null. */
export function parseSceneState(serialized: string | null): SceneState | null {
  if (typeof serialized !== 'string' || serialized.length === 0) return null;
  try {
    const parsed: unknown = JSON.parse(serialized);
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) return null;
    const version = (parsed as Record<string, unknown>).version;
    if (version === 1) return migrateVersion1(parsed as Record<string, unknown>);
    if (version === 2) return migrateVersion2(parsed as Record<string, unknown>);
    if (version === 3) return migrateVersion3(parsed as Record<string, unknown>);
    if (version === 4) return migrateVersion4(parsed as Record<string, unknown>);
    return validateState(parsed);
  } catch {
    return null;
  }
}

/** Загружает состояние или отдаёт исходную сцену. Никогда не бросает исключение. */
export function loadSceneState(storage: StateStorage | null | undefined, key: string = STORAGE_KEY): SceneState {
  if (!storage) return createDefaultState();
  try {
    return parseSceneState(storage.getItem(key)) ?? createDefaultState();
  } catch {
    return createDefaultState();
  }
}

/** Сохраняет снимок. Возвращает false, если хранилище недоступно или переполнено. */
export function saveSceneState(
  storage: StateStorage | null | undefined,
  state: SceneState,
  key: string = STORAGE_KEY,
): boolean {
  if (!storage) return false;
  try {
    storage.setItem(key, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}

/** localStorage браузера или null, если доступ к нему запрещён (например, приватный режим). */
export function getBrowserStorage(): StateStorage | null {
  try {
    if (typeof window === 'undefined') return null;
    return window.localStorage;
  } catch {
    return null;
  }
}

export function withRotation(state: SceneState, deltaYawDeg: number, deltaPitchDeg: number): SceneState {
  if (!Number.isFinite(deltaYawDeg) || !Number.isFinite(deltaPitchDeg)) return state;
  return {
    ...state,
    yaw: normalizeAngle(state.yaw + deltaYawDeg),
    pitch: clamp(state.pitch + deltaPitchDeg, LIMITS.pitchMin, LIMITS.pitchMax),
  };
}

export function withZoomFactor(state: SceneState, factor: number): SceneState {
  if (!Number.isFinite(factor) || factor <= 0) return state;
  const zoom = clamp(state.zoom * factor, LIMITS.zoomMin, LIMITS.zoomMax);
  if (zoom === state.zoom) return state;
  // При возврате к исходному или уменьшенному масштабу увеличенный кадр снова
  // центрируется; при приближении накопленный сдвиг сохраняется до проверки границ.
  return { ...state, zoom, panX: zoom > 1 ? state.panX : 0, panY: zoom > 1 ? state.panY : 0 };
}

/** Включение, яркость, цвет и положение выбранной лампы одним объектом (для панели и рендера). */
export function getLamp(
  state: SceneState,
  slot: LampSlot,
): (LightSettings & { azimuth: number; elevation: number }) | null {
  if (slot === 'primary') {
    return { ...state.primaryLight, azimuth: state.azimuth, elevation: state.elevation };
  }
  return state.secondLight ? { ...state.secondLight } : null;
}

function updateLampSettings(
  state: SceneState,
  slot: LampSlot,
  patch: Partial<LightSettings>,
): SceneState {
  if (slot === 'primary') {
    const next: LightSettings = { ...state.primaryLight, ...patch };
    if (
      next.enabled === state.primaryLight.enabled &&
      next.intensity === state.primaryLight.intensity &&
      next.color === state.primaryLight.color
    ) {
      return state;
    }
    return { ...state, primaryLight: next };
  }
  const current = state.secondLight;
  if (!current) return state;
  const next: SecondLight = { ...current, ...patch };
  if (
    next.enabled === current.enabled &&
    next.intensity === current.intensity &&
    next.color === current.color
  ) {
    return state;
  }
  return { ...state, secondLight: next };
}

export function withAzimuth(state: SceneState, degrees: number, slot: LampSlot = 'primary'): SceneState {
  if (!Number.isFinite(degrees)) return state;
  const azimuth = normalizeAngle(degrees);
  if (slot === 'primary') {
    if (azimuth === state.azimuth) return state;
    return { ...state, azimuth };
  }
  const current = state.secondLight;
  if (!current || current.azimuth === azimuth) return state;
  return { ...state, secondLight: { ...current, azimuth } };
}

export function withElevation(state: SceneState, degrees: number, slot: LampSlot = 'primary'): SceneState {
  if (!Number.isFinite(degrees)) return state;
  const elevation = clamp(degrees, LIMITS.elevationMin, LIMITS.elevationMax);
  if (slot === 'primary') {
    if (elevation === state.elevation) return state;
    return { ...state, elevation };
  }
  const current = state.secondLight;
  if (!current || current.elevation === elevation) return state;
  return { ...state, secondLight: { ...current, elevation } };
}

export function withLightEnabled(state: SceneState, slot: LampSlot, enabled: boolean): SceneState {
  if (typeof enabled !== 'boolean') return state;
  return updateLampSettings(state, slot, { enabled });
}

export function withLightIntensity(state: SceneState, slot: LampSlot, intensity: number): SceneState {
  if (!Number.isFinite(intensity)) return state;
  const clamped = clamp(intensity, LIGHT_LIMITS.intensityMin, LIGHT_LIMITS.intensityMax);
  return updateLampSettings(state, slot, { intensity: clamped });
}

export function withLightColor(state: SceneState, slot: LampSlot, color: LightColorId): SceneState {
  if (!isLightColorId(color)) return state;
  return updateLampSettings(state, slot, { color });
}

/** Добавляет вторую лампу с заданными или исходными настройками. Третьей лампы на этапе 4 нет. */
export function withAddedSecondLight(state: SceneState, config: Partial<SecondLight> = {}): SceneState {
  if (state.secondLight) return state;
  const candidate = readSecondLight({ ...SECOND_LIGHT_DEFAULTS, ...config });
  if (!candidate) return state;
  return { ...state, secondLight: candidate };
}

/** Убирает вторую лампу; первая остаётся на своём месте со всеми настройками. */
export function withRemovedSecondLight(state: SceneState): SceneState {
  if (!state.secondLight) return state;
  return { ...state, secondLight: null };
}

export function withHasRotated(state: SceneState): SceneState {
  if (state.hasRotated) return state;
  return { ...state, hasRotated: true };
}

/** Выбирает учебную модель сцены. Неизвестный идентификатор и повтор игнорируются. */
export function withSubject(state: SceneState, subject: SubjectId): SceneState {
  if (!isSubjectId(subject) || subject === state.subject) return state;
  return { ...state, subject };
}

/**
 * Выбирает фон. Новый id получает цвет по умолчанию из каталога; повтор того
 * же id (в том числе со своим цветом) ничего не меняет; null убирает фон.
 */
export function withBackdrop(state: SceneState, id: BackdropId | null): SceneState {
  if (id === null) return state.backdrop === null ? state : { ...state, backdrop: null };
  if (!isBackdropId(id) || state.backdrop?.id === id) return state;
  return { ...state, backdrop: { id, color: getBackdrop(id).defaultColor } };
}

/**
 * Меняет цвет выбранного фона. Без фона, с битым или повторяющимся цветом
 * возвращается тот же объект состояния.
 */
export function withBackdropColor(state: SceneState, color: string): SceneState {
  if (state.backdrop === null) return state;
  const normalized = normalizeHexColor(color);
  if (normalized === null || normalized === state.backdrop.color) return state;
  return { ...state, backdrop: { ...state.backdrop, color: normalized } };
}

/** Выбирает поверхность под моделью (новый id — цвет по умолчанию, повтор — без изменений). */
export function withSurface(state: SceneState, id: SurfaceId | null): SceneState {
  if (id === null) return state.surface === null ? state : { ...state, surface: null };
  if (!isSurfaceId(id) || state.surface?.id === id) return state;
  return { ...state, surface: { id, color: getSurface(id).defaultColor } };
}

/** Меняет цвет выбранной поверхности; без поверхности и при ошибке — тот же объект. */
export function withSurfaceColor(state: SceneState, color: string): SceneState {
  if (state.surface === null) return state;
  const normalized = normalizeHexColor(color);
  if (normalized === null || normalized === state.surface.color) return state;
  return { ...state, surface: { ...state.surface, color: normalized } };
}
