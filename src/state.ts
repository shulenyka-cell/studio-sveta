/**
 * Состояние сцены «Студии света» и его безопасное сохранение в localStorage.
 *
 * Версия 8 (этап 23) добавляет настройки композиции (`composition`:
 * направляющие, рамка формата, режим силуэта) после `analysis`. Версия 7
 * добавила настройки режима «Анализ» (`analysis`: режим, граница
 * света и тени, прищур, зеркало). Версия 6 объединила обе линии развития и
 * содержит:
 * — три независимых источника света: у каждой лампы есть включение, яркость,
 *   цвет (три пресета или произвольный `#rrggbb`), тип источника
 *   (`sun | bulb | spot`) и насадка (`none | octabox | softbox | beauty`);
 *   третья лампа независима от второй и может отсутствовать (`thirdLight: null`).
 *   23.12.2026 пункт «Естественный свет» (`window`) убран из типа источников:
 *   его роль естественного света выполняет «Солнце». Старый идентификатор
 *   `window` в сохранённом снимке читается как `sun` (миграция без потери
 *   остальных настроек); новые снимки пишут только `sun | bulb | spot`;
 * — выбранные фон и поверхность под моделью: `backdrop` и `surface` (id из
 *   каталога environment.ts + цвет `#rrggbb`); по умолчанию оба null —
 *   «Без фона» / «Без поверхности»; в версии 5 ветки света этих полей не было;
 * — тринадцать учебных моделей: обрубовка (плоскостная голова), Давид,
 *   анатомия женщины, анатомия мужчины, череп, губы, глаз, нос, ухо, яблоко,
 *   лимон, куб, шар. Гипсовый женский бюст (`female_plaster`) убран 23.12.2026
 *   и читается как `female_anatomy`. Прежняя обрубовка по Гудону (`houdon`)
 *   заменена 22.12.2026 и читается как `head_structure`. «Портрет модели» и
 *   «Илья» убраны по просьбе художника 21.12.2026; при чтении прежние
 *   идентификаторы `aphrodite`, `faustina`, `model_woman` приводятся к
 *   `female_anatomy`, а `ilya` — к `male_anatomy`. Пишутся только актуальные
 *   идентификаторы; неизвестные и битые значения отклоняются.
 *
 * Миграции. Снимки версий 1–4 (до фона и трёх ламп) получают `type:'sun'` и
 * `modifier:'none'` у старых ламп, `thirdLight: null`, `backdrop: null`,
 * `surface: null`; в версиях 1–4 цвет мог быть только пресетом. Версия 5
 * существовала в двух независимых ветках с разными форматами, поэтому обе
 * распознаются по составу ключей и переводятся в версию 6:
 * — снимок ветки света: есть `thirdLight`, нет `backdrop`/`surface`, цвета —
 *   пресеты или hex; получает `backdrop: null`, `surface: null`;
 * — снимок ветки фона: есть `backdrop` и `surface`, нет `thirdLight`, цвета —
 *   только пресеты; лампам дописываются `type:'sun'`, `modifier:'none'`,
 *   добавляется `thirdLight: null`.
 * Смешанные, неполные и непонятные снимки версии 5 отклоняются целиком.
 * Открытая панель, выбранная лампа и режим рисования в сохранение не входят.
 */

import {
  isModifierId,
  normalizeLightType,
  DEFAULT_LIGHT_TYPE,
  DEFAULT_MODIFIER,
  type LightTypeId,
  type ModifierId,
} from './lightTypes';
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
import {
  DEFAULT_ANALYSIS,
  analysisSettingsEqual,
  readAnalysisSettings,
  type AnalysisModeId,
  type AnalysisSettings,
} from './analysis';
import {
  DEFAULT_COMPOSITION,
  compositionSettingsEqual,
  isFrameFormat,
  isGuideId,
  readCompositionSettings,
  type CompositionSettings,
  type FrameFormat,
  type GuideId,
} from './composition';

export const STORAGE_KEY = 'studio-sveta.scene.v1';
export const STATE_VERSION = 8;

export const LIMITS = {
  /** Наклон головы вокруг собственной оси X, градусы. */
  pitchMin: -24,
  pitchMax: 24,
  /** Масштаб камеры: 1 — исходный кадр. */
  zoomMin: 0.55,
  zoomMax: 1.9,
  /** Предел свободного сдвига кадра в мировых единицах при любом масштабе. */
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
/** Цвет лампы: один из пресетов или произвольный RGB-оттенок в виде `#rrggbb`. */
export type LightColorValue = LightColorId | `#${string}`;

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
  /** Пресет «white/warm/cool» или нормализованный hex `#rrggbb` (нижний регистр). */
  color: LightColorValue;
  /** Тип источника света (базовая оптика). */
  type: LightTypeId;
  /** Насадка/модификатор, меняющая оптику относительно типа. */
  modifier: ModifierId;
}

/** Полные настройки лампы с положением. Одинаково устроены вторая и третья лампы. */
export interface LampState extends LightSettings {
  /** Направление вокруг головы, градусы [0, 360). */
  azimuth: number;
  /** Высота над центром головы, градусы [elevationMin, elevationMax]. */
  elevation: number;
}

/** Прежнее имя типа настроек второй лампы — оставлено для совместимости импортов. */
export type SecondLight = LampState;

export type LampSlot = 'primary' | 'second' | 'third';

export const LAMP_SLOTS: readonly LampSlot[] = ['primary', 'second', 'third'];

/** Исходная первая лампа: включена, белая, полная яркость (тон этапов 1–3). */
export const PRIMARY_LIGHT_DEFAULTS: LightSettings = {
  enabled: true,
  intensity: LIGHT_LIMITS.defaultIntensity,
  color: 'white',
  type: DEFAULT_LIGHT_TYPE,
  modifier: 'softbox',
};

/**
 * Вторая лампа по умолчанию: холодный контровой свет сзади справа (120°, 24°).
 * На учебных моделях (обрубовка, Давид, анатомические головы, череп, гипсовая
 * девушка, учебные фрагменты, яблоко, лимон, куб и шар)
 * это положение даёт видимый холодный блик на правой стороне формы и не
 * повторяет первую лампу; прежние 205° почти полностью закрывались головой.
 * Уже сохранённые сцены сохраняют своё положение лампы.
 */
export const SECOND_LIGHT_DEFAULTS: LampState = {
  enabled: true,
  intensity: 65,
  color: 'cool',
  azimuth: 120,
  elevation: 24,
  type: DEFAULT_LIGHT_TYPE,
  modifier: DEFAULT_MODIFIER,
};

/**
 * Третья лампа по умолчанию: тёплый низкий контровой свет сзади слева (240°, 8°),
 * ярче фона, но заметно слабее ключа (40%). Как и вторая лампа, добавляется
 * только по явному действию «Добавить свет» и дальше настраивается независимо.
 */
export const THIRD_LIGHT_DEFAULTS: LampState = {
  enabled: true,
  intensity: 40,
  color: 'warm',
  azimuth: 240,
  elevation: 8,
  type: DEFAULT_LIGHT_TYPE,
  modifier: DEFAULT_MODIFIER,
};

export interface SceneState {
  version: typeof STATE_VERSION;
  /** Поворот головы вокруг вертикали, градусы [0, 360). */
  yaw: number;
  /** Наклон головы, градусы [pitchMin, pitchMax]. */
  pitch: number;
  /** Масштаб в пределах [zoomMin, zoomMax]. */
  zoom: number;
  /** Сдвиг кадра по X (мировые единицы, + вправо); доступен при любом масштабе. */
  panX: number;
  /** Сдвиг кадра по Y (мировые единицы, + вниз); доступен при любом масштабе. */
  panY: number;
  /** Направление на первую лампу вокруг головы, градусы [0, 360). */
  azimuth: number;
  /** Высота первой лампы над центром головы, градусы [elevationMin, elevationMax]. */
  elevation: number;
  /** Включение, яркость, цвет, тип и насадка первой лампы. */
  primaryLight: LightSettings;
  /** Вторая независимая лампа; null — её ещё не добавляли. */
  secondLight: LampState | null;
  /** Третья независимая лампа; null — её ещё не добавляли. */
  thirdLight: LampState | null;
  /** Выбранная учебная модель сцены (этап 6). */
  subject: SubjectId;
  /** Выбранный фон (этап 7); null — «Без фона», прежний серый градиент. */
  backdrop: EnvironmentChoice<BackdropId> | null;
  /** Выбранная поверхность под моделью (этап 7); null — «Без поверхности». */
  surface: EnvironmentChoice<SurfaceId> | null;
  /** Был ли уже первый поворот головы (после него подсказка не возвращается). */
  hasRotated: boolean;
  /** Режим «Анализ»: отображение, граница двух тонов, прищур и зеркало. */
  analysis: AnalysisSettings;
  /** Композиция (этап 23): направляющие, рамка-ориентир формата и силуэт. */
  composition: CompositionSettings;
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

const HEX_COLOR_PATTERN = /^#[0-9a-f]{6}$/;

/**
 * Приводит цвет к каноническому виду для записи в состояние: пресет остаётся
 * собой, hex `#rrggbb` (регистр на входе любой) — в нижнем регистре.
 * Короткая запись `#fff`, цвет без `#`, не-строки и посторонние символы
 * отклоняются (null).
 */
export function normalizeLightColorValue(value: unknown): LightColorValue | null {
  if (isLightColorId(value)) return value;
  if (typeof value !== 'string') return null;
  const lower = value.toLowerCase();
  return HEX_COLOR_PATTERN.test(lower) ? (lower as LightColorValue) : null;
}

/** Допустимый цвет лампы: пресет или hex `#rrggbb` (регистр букв не важен). */
export function isLightColorValue(value: unknown): value is LightColorValue {
  return normalizeLightColorValue(value) !== null;
}

/** Цвет источника (sRGB, 0xRRGGBB); неизвестное значение безопасно даёт белый. */
export function resolveLightColorHex(color: LightColorValue): number {
  const normalized = normalizeLightColorValue(color);
  if (normalized === null) return 0xffffff;
  if (isLightColorId(normalized)) {
    return LIGHT_COLORS.find((option) => option.id === normalized)?.hex ?? 0xffffff;
  }
  return Number.parseInt(normalized.slice(1), 16);
}

/** CSS-цвет источника: пресет — его палитровый hex, свой оттенок — `#rrggbb`. */
export function lightColorCss(color: LightColorValue): string {
  const normalized = normalizeLightColorValue(color);
  if (normalized === null) return '#ffffff';
  if (isLightColorId(normalized)) {
    return LIGHT_COLORS.find((option) => option.id === normalized)?.css ?? '#ffffff';
  }
  return normalized;
}

/** Совместимая обёртка прежних версий: цвет источника по идентификатору/hex. */
export function lightColorHex(color: LightColorValue): number {
  return resolveLightColorHex(color);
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
    thirdLight: null,
    subject: DEFAULT_SUBJECT,
    backdrop: null,
    surface: null,
    hasRotated: false,
    analysis: { ...DEFAULT_ANALYSIS },
    composition: { ...DEFAULT_COMPOSITION },
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function readLightSettings(raw: unknown): LightSettings | null {
  if (!isRecord(raw)) return null;
  const value = raw as Record<string, unknown>;
  if (typeof value.enabled !== 'boolean') return null;
  if (!isFiniteNumber(value.intensity)) return null;
  if (value.intensity < LIGHT_LIMITS.intensityMin || value.intensity > LIGHT_LIMITS.intensityMax) return null;
  const color = normalizeLightColorValue(value.color);
  if (color === null) return null;
  // Старый `window` («Естественный свет») читается как `sun`, остальные
  // неизвестные и битые типы отклоняются, как прежде.
  const type = normalizeLightType(value.type);
  if (!type || !isModifierId(value.modifier)) return null;
  return {
    enabled: value.enabled,
    intensity: value.intensity,
    color,
    type,
    modifier: value.modifier,
  };
}

function readLamp(raw: unknown): LampState | null {
  if (!isRecord(raw)) return null;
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
    thirdLight: null,
    subject: DEFAULT_SUBJECT,
    backdrop: null,
    surface: null,
    hasRotated: raw.hasRotated,
    analysis: { ...DEFAULT_ANALYSIS },
    composition: { ...DEFAULT_COMPOSITION },
  };
}

/**
 * Готовит снимок версий 2–4 к строгой проверке актуальной версии. Старым
 * лампам дописываются тип `sun` и насадка `none` (как прежний прямой свет),
 * третьей лампы нет, фон и поверхность пустые. В снимках до версии 5 ветки
 * света цвет мог быть только пресетом: hex там не допускался и не должен
 * проходить миграцию.
 */
function upcastLegacyState(
  raw: Record<string, unknown>,
  version: 2 | 3 | 4,
): SceneState | null {
  if (raw.version !== version) return null;
  const primary = raw.primaryLight;
  const second = raw.secondLight;
  if (isRecord(primary) && 'color' in primary && !isLightColorId(primary.color)) return null;
  if (isRecord(second) && 'color' in second && !isLightColorId(second.color)) return null;
  const upcast: Record<string, unknown> = {
    ...raw,
    version: STATE_VERSION,
    primaryLight: isRecord(primary) ? { ...primary, type: 'sun', modifier: 'none' } : primary,
    secondLight: isRecord(second) ? { ...second, type: 'sun', modifier: 'none' } : second,
    // В старых версиях третьей лампы, фона и поверхности не было.
    thirdLight: null,
    backdrop: null,
    surface: null,
    analysis: { ...DEFAULT_ANALYSIS },
    composition: { ...DEFAULT_COMPOSITION },
  };
  if (version !== 4) upcast.subject = DEFAULT_SUBJECT;
  return validateState(upcast);
}

/** Снимок версии 2 (две лампы и сдвиг кадра) → актуальная версия. */
function migrateVersion2(raw: Record<string, unknown>): SceneState | null {
  return upcastLegacyState(raw, 2);
}

/**
 * Снимок версии 3 (появилась съёмная причёска) → актуальная версия:
 * hairVisible из старого снимка отбрасывается.
 */
function migrateVersion3(raw: Record<string, unknown>): SceneState | null {
  return upcastLegacyState(raw, 3);
}

/**
 * Снимок версии 4 (выбранная учебная модель) → актуальная версия: subject
 * сохраняется (алиасы нормализует validateState), лампам дописываются
 * type/modifier по умолчанию.
 */
function migrateVersion4(raw: Record<string, unknown>): SceneState | null {
  return upcastLegacyState(raw, 4);
}

/**
 * Снимок версии 5 ветки света (третий источник, RGB, типы и насадки; поля
 * фона и поверхности отсутствуют) → версия 6: фон и поверхность пустые.
 */
function upcastLightsV5(raw: Record<string, unknown>): SceneState | null {
  if (raw.version !== 5) return null;
  return validateState({
    ...raw,
    version: STATE_VERSION,
    backdrop: null,
    surface: null,
    analysis: { ...DEFAULT_ANALYSIS },
    composition: { ...DEFAULT_COMPOSITION },
  });
}

/**
 * Снимок версии 5 ветки фона (фон и поверхность; старые две лампы без
 * type/modifier, без thirdLight) → версия 6: лампам дописываются
 * `sun` + `none`, третьей лампы нет.
 */
function upcastBackdropV5(raw: Record<string, unknown>): SceneState | null {
  if (raw.version !== 5) return null;
  const primary = raw.primaryLight;
  const second = raw.secondLight;
  if (isRecord(primary) && 'color' in primary && !isLightColorId(primary.color)) return null;
  if (isRecord(second) && 'color' in second && !isLightColorId(second.color)) return null;
  return validateState({
    ...raw,
    version: STATE_VERSION,
    primaryLight: isRecord(primary) ? { ...primary, type: 'sun', modifier: 'none' } : primary,
    secondLight: isRecord(second) ? { ...second, type: 'sun', modifier: 'none' } : second,
    thirdLight: null,
    analysis: { ...DEFAULT_ANALYSIS },
    composition: { ...DEFAULT_COMPOSITION },
  });
}

/**
 * Снимок версии 5 существовал в двух несовместимых форматах: ветка света
 * писала `thirdLight` без `backdrop`/`surface`, ветка фона — `backdrop` и
 * `surface` без `thirdLight`. Формат определяется по составу ключей; снимок
 * с обоими наборами или без них считается неполным и отклоняется.
 */
function migrateVersion5(raw: Record<string, unknown>): SceneState | null {
  if (raw.version !== 5) return null;
  const hasLightsShape = 'thirdLight' in raw && !('backdrop' in raw) && !('surface' in raw);
  const hasBackdropShape = 'backdrop' in raw && 'surface' in raw && !('thirdLight' in raw);
  if (hasLightsShape) return upcastLightsV5(raw);
  if (hasBackdropShape) return upcastBackdropV5(raw);
  return null;
}

/**
 * Снимок версии 6 (три лампы, модель, фон и поверхность) → версия 7:
 * анализ не был доступен, поэтому дописываются его исходные настройки
 * («Оригинал», граница 50, прищур 0, без зеркала).
 */
function migrateVersion6(raw: Record<string, unknown>): SceneState | null {
  if (raw.version !== 6) return null;
  return validateState({
    ...raw,
    version: STATE_VERSION,
    analysis: { ...DEFAULT_ANALYSIS },
    composition: { ...DEFAULT_COMPOSITION },
  });
}

/**
 * Снимок версии 7 (анализ, три лампы, фон/поверхность, модель, поза) →
 * версия 8: все поля v7 проверяются прежними строгими правилами, композиция
 * дописывается исходной («Нет», «Свободно», без силуэта). Любое отсутствующее
 * или битое поле v7 отклоняет снимок целиком (null).
 */
function migrateVersion7(raw: Record<string, unknown>): SceneState | null {
  if (raw.version !== 7) return null;
  return validateState({ ...raw, version: STATE_VERSION, composition: { ...DEFAULT_COMPOSITION } });
}

/** Читает выбор фона/поверхности из снимка версии 6: только null или {id, color}. */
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
 * Строгая проверка снимка текущей версии 7. Любое несоответствие (версия,
 * отсутствие обязательного ключа `thirdLight`, тип, NaN, бесконечность, выход
 * за диапазон, неизвестный id фона или поверхности, битый цвет) означает
 * «снимка нет» — вызывающий код возьмёт значения по умолчанию. Углы поворота и
 * азимута нормализуются, hex-цвет лампы, цвет фона и поверхности приводится к
 * нижнему регистру; свой цвет (не из палитры) разрешён.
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
  let secondLight: LampState | null = null;
  if (value.secondLight !== null && value.secondLight !== undefined) {
    secondLight = readLamp(value.secondLight);
    if (!secondLight) return null;
  }
  // В актуальной версии ключ thirdLight обязателен: либо null, либо полная корректная лампа.
  if (!('thirdLight' in value) || value.thirdLight === undefined) return null;
  let thirdLight: LampState | null = null;
  if (value.thirdLight !== null) {
    thirdLight = readLamp(value.thirdLight);
    if (!thirdLight) return null;
  }
  // Фон и поверхность обязательны в снимке версии 6: null или корректная пара id + цвет.
  const backdrop = readEnvironmentChoice(value.backdrop, isBackdropId);
  if (backdrop === undefined) return null;
  const surface = readEnvironmentChoice(value.surface, isSurfaceId);
  if (surface === undefined) return null;
  // Настройки анализа обязательны и проверяются все четыре поля: битый режим
  // или диапазон означает «снимка нет», а не тихую подмену на оригинал.
  const analysis = readAnalysisSettings(value.analysis);
  if (analysis === null) return null;
  // Настройки композиции обязательны в v8: отсутствие или битое поле — невалидный снимок.
  const composition = readCompositionSettings(value.composition);
  if (composition === null) return null;
  return {
    version: STATE_VERSION,
    yaw: normalizeAngle(value.yaw),
    pitch: value.pitch,
    zoom: value.zoom,
    // Свободное кадрирование не зависит от масштаба: сдвиг при zoom ≤ 1
    // сохраняется (границы уже проверены выше).
    panX: value.panX,
    panY: value.panY,
    azimuth: normalizeAngle(value.azimuth),
    elevation: value.elevation,
    primaryLight,
    secondLight,
    thirdLight,
    subject,
    backdrop,
    surface,
    hasRotated: value.hasRotated,
    analysis,
    composition,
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
    if (version === 5) return migrateVersion5(parsed as Record<string, unknown>);
    if (version === 6) return migrateVersion6(parsed as Record<string, unknown>);
    if (version === 7) return migrateVersion7(parsed as Record<string, unknown>);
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
  // Сдвиг кадра — независимая от масштаба часть композиции: он сохраняется
  // и при приближении, и при возврате к исходному или уменьшенному масштабу.
  return { ...state, zoom };
}

/** «По центру»: возвращает кадр в центр, сохраняя масштаб, ракурс и свет. */
export function withViewCentered(state: SceneState): SceneState {
  if (state.panX === 0 && state.panY === 0) return state;
  return { ...state, panX: 0, panY: 0 };
}

/** «Сброс масштаба»: возвращает масштаб 1, сохраняя сдвиг кадра, ракурс и свет. */
export function withZoomReset(state: SceneState): SceneState {
  if (state.zoom === 1) return state;
  return { ...state, zoom: 1 };
}

/** Совпадают ли настройки лампы (без положения): включение, яркость, цвет, тип, насадка. */
export function lightSettingsEqual(a: LightSettings, b: LightSettings): boolean {
  return (
    a.enabled === b.enabled &&
    a.intensity === b.intensity &&
    a.color === b.color &&
    a.type === b.type &&
    a.modifier === b.modifier
  );
}

/** Включение, яркость, цвет, тип, насадка и положение выбранной лампы одним объектом. */
export function getLamp(state: SceneState, slot: LampSlot): LampState | null {
  if (slot === 'primary') {
    return { ...state.primaryLight, azimuth: state.azimuth, elevation: state.elevation };
  }
  const lamp = slot === 'second' ? state.secondLight : state.thirdLight;
  return lamp ? { ...lamp } : null;
}

/** Внутренний доступ к «своему» объекту лампы без копии; первая лампа разнесена по полям. */
function secondaryLamp(state: SceneState, slot: Exclude<LampSlot, 'primary'>): LampState | null {
  return slot === 'second' ? state.secondLight : state.thirdLight;
}

function replaceSecondaryLamp(
  state: SceneState,
  slot: Exclude<LampSlot, 'primary'>,
  lamp: LampState,
): SceneState {
  return slot === 'second' ? { ...state, secondLight: lamp } : { ...state, thirdLight: lamp };
}

function updateLampSettings(
  state: SceneState,
  slot: LampSlot,
  patch: Partial<LightSettings>,
): SceneState {
  if (slot === 'primary') {
    const current = state.primaryLight;
    const next: LightSettings = { ...current, ...patch };
    if (lightSettingsEqual(next, current)) return state;
    return { ...state, primaryLight: next };
  }
  const current = secondaryLamp(state, slot);
  if (!current) return state;
  const next: LampState = { ...current, ...patch };
  if (lightSettingsEqual(next, current)) return state;
  return replaceSecondaryLamp(state, slot, next);
}

export function withAzimuth(state: SceneState, degrees: number, slot: LampSlot = 'primary'): SceneState {
  if (!Number.isFinite(degrees)) return state;
  const azimuth = normalizeAngle(degrees);
  if (slot === 'primary') {
    if (azimuth === state.azimuth) return state;
    return { ...state, azimuth };
  }
  const current = secondaryLamp(state, slot);
  if (!current || current.azimuth === azimuth) return state;
  return replaceSecondaryLamp(state, slot, { ...current, azimuth });
}

export function withElevation(state: SceneState, degrees: number, slot: LampSlot = 'primary'): SceneState {
  if (!Number.isFinite(degrees)) return state;
  const elevation = clamp(degrees, LIMITS.elevationMin, LIMITS.elevationMax);
  if (slot === 'primary') {
    if (elevation === state.elevation) return state;
    return { ...state, elevation };
  }
  const current = secondaryLamp(state, slot);
  if (!current || current.elevation === elevation) return state;
  return replaceSecondaryLamp(state, slot, { ...current, elevation });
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

/** Цвет лампы: пресет или произвольный `#rrggbb`; hex нормализуется в нижний регистр. */
export function withLightColor(state: SceneState, slot: LampSlot, color: LightColorValue): SceneState {
  const normalized = normalizeLightColorValue(color);
  if (normalized === null) return state;
  return updateLampSettings(state, slot, { color: normalized });
}

/** Тип источника света выбранной лампы; неизвестный идентификатор игнорируется. */
export function withLightType(state: SceneState, slot: LampSlot, type: LightTypeId): SceneState {
  const normalized = normalizeLightType(type);
  if (!normalized) return state;
  return updateLampSettings(state, slot, { type: normalized });
}

/** Насадка выбранной лампы; неизвестный идентификатор игнорируется. */
export function withLightModifier(state: SceneState, slot: LampSlot, modifier: ModifierId): SceneState {
  if (!isModifierId(modifier)) return state;
  return updateLampSettings(state, slot, { modifier });
}

/** Добавляет вторую лампу с заданными или исходными настройками. */
export function withAddedSecondLight(state: SceneState, config: Partial<LampState> = {}): SceneState {
  if (state.secondLight) return state;
  const candidate = readLamp({ ...SECOND_LIGHT_DEFAULTS, ...config });
  if (!candidate) return state;
  return { ...state, secondLight: candidate };
}

/** Убирает вторую лампу; первая и третья остаются на своих местах. */
export function withRemovedSecondLight(state: SceneState): SceneState {
  if (!state.secondLight) return state;
  return { ...state, secondLight: null };
}

/** Добавляет третью независимую лампу с заданными или исходными настройками. */
export function withAddedThirdLight(state: SceneState, config: Partial<LampState> = {}): SceneState {
  if (state.thirdLight) return state;
  const candidate = readLamp({ ...THIRD_LIGHT_DEFAULTS, ...config });
  if (!candidate) return state;
  return { ...state, thirdLight: candidate };
}

/** Убирает третью лампу; первая и вторая остаются нетронутыми. */
export function withRemovedThirdLight(state: SceneState): SceneState {
  if (!state.thirdLight) return state;
  return { ...state, thirdLight: null };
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

/* ------------------------------------------------------------------ */
/* Режим «Анализ»                                                      */
/* ------------------------------------------------------------------ */

/** Меняет режим отображения; неизвестный идентификатор и повтор игнорируются. */
export function withAnalysisMode(state: SceneState, mode: AnalysisModeId): SceneState {
  if (mode === state.analysis.mode) return state;
  const next = readAnalysisSettings({ ...state.analysis, mode });
  if (!next) return state;
  return { ...state, analysis: next };
}

/** Меняет границу света и тени (0–100); выход за диапазон зажимается, NaN игнорируется. */
export function withAnalysisThreshold(state: SceneState, threshold: number): SceneState {
  if (!Number.isFinite(threshold)) return state;
  const value = Math.min(100, Math.max(0, threshold));
  if (value === state.analysis.threshold) return state;
  return { ...state, analysis: { ...state.analysis, threshold: value } };
}

/** Меняет степень прищура (0–100); выход за диапазон зажимается, NaN игнорируется. */
export function withAnalysisSquint(state: SceneState, squint: number): SceneState {
  if (!Number.isFinite(squint)) return state;
  const value = Math.min(100, Math.max(0, squint));
  if (value === state.analysis.squint) return state;
  return { ...state, analysis: { ...state.analysis, squint: value } };
}

/** Включает или выключает горизонтальное зеркало; не-булево значение игнорируется. */
export function withAnalysisMirror(state: SceneState, mirrored: boolean): SceneState {
  if (typeof mirrored !== 'boolean' || mirrored === state.analysis.mirrored) return state;
  return { ...state, analysis: { ...state.analysis, mirrored } };
}

/**
 * «Сбросить» возвращает исходное изображение: оригинал, граница 50,
 * прищур 0, без зеркала. Если сбрасывать нечего, возвращается тот же объект.
 */
export function withAnalysisReset(state: SceneState): SceneState {
  if (analysisSettingsEqual(state.analysis, DEFAULT_ANALYSIS)) return state;
  return { ...state, analysis: { ...DEFAULT_ANALYSIS } };
}

/* ------------------------------------------------------------------ */
/* Композиция (этап 23): направляющие, рамка формата, силуэт           */
/* ------------------------------------------------------------------ */

/** Меняет направляющие; неизвестный id и повтор возвращают тот же объект состояния. */
export function withCompositionGuide(state: SceneState, guide: GuideId): SceneState {
  if (!isGuideId(guide) || guide === state.composition.guide) return state;
  return { ...state, composition: { ...state.composition, guide } };
}

/** Меняет рамку-ориентир формата; 'free' снимает рамку, неизвестный формат игнорируется. */
export function withCompositionFrame(state: SceneState, frame: FrameFormat): SceneState {
  if (!isFrameFormat(frame) || frame === state.composition.frame) return state;
  return { ...state, composition: { ...state.composition, frame } };
}

/** Включает или выключает силуэт; не-булево значение и повтор ничего не меняют. */
export function withCompositionSilhouette(state: SceneState, silhouette: boolean): SceneState {
  if (typeof silhouette !== 'boolean' || silhouette === state.composition.silhouette) return state;
  return { ...state, composition: { ...state.composition, silhouette } };
}

/** «Сбросить композицию»: «Нет», «Свободно», без силуэта; в исходном состоянии — тот же объект. */
export function withCompositionReset(state: SceneState): SceneState {
  if (compositionSettingsEqual(state.composition, DEFAULT_COMPOSITION)) return state;
  return { ...state, composition: { ...DEFAULT_COMPOSITION } };
}
