/**
 * Типы источников света и насадки (модификаторы) «Студии света».
 *
 * Чистые данные без DOM и Three.js: состояние хранит только идентификаторы,
 * а renderer.ts получает из resolveLampOptics готовые параметры прожектора и
 * мягкого рассеянного заполнения от того же источника.
 *
 * Три типа источника:
 *  - «Солнце» (sun) — естественный жёсткий луч, чёткая тень;
 *  - «Лампочка» (bulb) — широкий, уже мягкий свет;
 *  - «Прожектор» (spot) — узкий, сфокусированный жёсткий луч.
 *
 * Пункт «Естественный свет» убран 23.12.2026: солнце и есть естественный свет.
 * Старые снимки с идентификатором `window` читаются как `sun`.
 *
 * Насадка сильно меняет рисунок света, а не только формальные параметры:
 *  - «Без насадки» — базовый характер выбранного источника;
 *  - «Октобокс» — очень мягкий широкий рассеянный свет: большой конус, почти
 *    нулевая полутень, сильно размытая тень и заметное диффузное заполнение
 *    от того же источника;
 *  - «Софтбокс» — мягкий направленный свет: промежуточные конус, полутень,
 *    размытие тени и умеренное диффузное заполнение;
 *  - «Портретная тарелка» — жёсткий узкий луч: резкая граница, очень маленький
 *    радиус размытия тени, высокая осевая яркость, без мягкого заполнения.
 */

export type LightTypeId = 'sun' | 'bulb' | 'spot';
export type ModifierId = 'none' | 'octabox' | 'softbox' | 'beauty';

export const DEFAULT_LIGHT_TYPE: LightTypeId = 'sun';
export const DEFAULT_MODIFIER: ModifierId = 'none';

/** Идентификаторы типов в порядке показа в списке. */
export const LIGHT_TYPE_IDS: readonly LightTypeId[] = ['sun', 'bulb', 'spot'];

/** Русские подписи типов для интерфейса и озвучки. */
export const LIGHT_TYPE_LABELS: Readonly<Record<LightTypeId, string>> = {
  sun: 'Солнце',
  bulb: 'Лампочка',
  spot: 'Прожектор',
};

/** Идентификаторы насадок в порядке показа в списке. */
export const MODIFIER_IDS: readonly ModifierId[] = ['none', 'octabox', 'softbox', 'beauty'];

/** Русские подписи насадок для интерфейса и озвучки. */
export const MODIFIER_LABELS: Readonly<Record<ModifierId, string>> = {
  none: 'Без насадки',
  octabox: 'Октобокс',
  softbox: 'Софтбокс',
  beauty: 'Портретная тарелка',
};

/** Короткий характер света для подсказки в панели: видно, что выбрать для рисунка. */
export const MODIFIER_CHARACTER: Readonly<Record<ModifierId, { short: string; hint: string }>> = {
  none: {
    short: 'Базовый свет',
    hint: 'Без насадки — базовый характер выбранного источника.',
  },
  octabox: {
    short: 'Очень мягкий · рассеянный',
    hint: 'Октобокс — очень мягкий, широкий, рассеянный свет: тени почти растворяются.',
  },
  softbox: {
    short: 'Мягкий · плавный',
    hint: 'Софтбокс — мягкий свет с широким бликом и плавными полутенями.',
  },
  beauty: {
    short: 'Жёсткий · резкий',
    hint: 'Портретная тарелка — жёсткий узкий луч: контраст и резкая тень.',
  },
};

/** Идентификатор убранного типа из старых снимков; читается как солнце. */
export const LEGACY_LIGHT_TYPE_ALIASES: Readonly<Record<string, LightTypeId>> = {
  window: 'sun',
};

/** Готовые параметры света Three.js для пары «тип + насадка». */
export interface LampOptics {
  /** Угол конуса прожектора, радианы, строго меньше π/2. */
  angleRad: number;
  /** Мягкость края конуса, [0, 1]. */
  penumbra: number;
  /** Радиус размытия карты теней (THREE.LightShadow.radius). */
  shadowRadius: number;
  /** Множитель яркости основного прожектора относительно базовой мощности. */
  intensityFactor: number;
  /**
   * Доля базовой мощности, уходящая в мягкое рассеянное заполнение от того же
   * источника (площадная панель RectAreaLight без тени). 0 — чистый направленный свет;
   * у октобокса и софтбокса заполнение заметно поднимает тени и делает свет
   * действительно рассеянным, а у тарелки его нет.
   */
  diffusionFactor: number;
  /**
   * Сторона квадратной светящейся панели (условные единицы сцены), которая
   * вместе с прожектором даёт заполняющий свет мягкой насадки. 0 — панели нет.
   */
  diffusionSize: number;
}

interface LampTypeBase {
  angleRad: number;
  penumbra: number;
  shadowRadius: number;
  intensityFactor: number;
  diffusionFactor: number;
  diffusionSize: number;
}

const LAMP_TYPE_BASE: Readonly<Record<LightTypeId, LampTypeBase>> = {
  sun: { angleRad: 0.6, penumbra: 0.08, shadowRadius: 0.7, intensityFactor: 1.3, diffusionFactor: 0, diffusionSize: 0 },
  bulb: { angleRad: 1.16, penumbra: 0.85, shadowRadius: 5.2, intensityFactor: 0.85, diffusionFactor: 0, diffusionSize: 0 },
  spot: { angleRad: 0.46, penumbra: 0.16, shadowRadius: 1.1, intensityFactor: 1.15, diffusionFactor: 0, diffusionSize: 0 },
};

interface ModifierAdjustment {
  angleScale: number;
  penumbraAdd: number;
  shadowScale: number;
  intensityScale: number;
  diffusionAdd: number;
  diffusionSize: number;
}

const MODIFIER_ADJUSTMENT: Readonly<Record<ModifierId, ModifierAdjustment>> = {
  none: { angleScale: 1, penumbraAdd: 0, shadowScale: 1, intensityScale: 1, diffusionAdd: 0, diffusionSize: 0 },
  octabox: { angleScale: 1.28, penumbraAdd: 0.5, shadowScale: 12, intensityScale: 0.22, diffusionAdd: 0.58, diffusionSize: 6.6 },
  softbox: { angleScale: 1.14, penumbraAdd: 0.34, shadowScale: 5, intensityScale: 0.78, diffusionAdd: 0.28, diffusionSize: 4.6 },
  beauty: { angleScale: 0.86, penumbraAdd: -0.28, shadowScale: 0.28, intensityScale: 1.12, diffusionAdd: -0.08, diffusionSize: 0 },
};

/** Разумные пределы оптики: угол не достигает π/2, полутень не выходит из [0, 1]. */
export const LAMP_OPTICS_LIMITS = {
  angleMin: 0.08,
  angleMax: Math.PI / 2 - 0.01,
  penumbraMin: 0,
  penumbraMax: 1,
  shadowRadiusMin: 0.25,
  shadowRadiusMax: 24,
  intensityFactorMin: 0.25,
  intensityFactorMax: 2.2,
  diffusionFactorMin: 0,
  diffusionFactorMax: 0.8,
  diffusionSizeMax: 10,
} as const;

export function isLightTypeId(value: unknown): value is LightTypeId {
  return value === 'sun' || value === 'bulb' || value === 'spot';
}

export function isModifierId(value: unknown): value is ModifierId {
  return value === 'none' || value === 'octabox' || value === 'softbox' || value === 'beauty';
}

/**
 * Актуальный или прежний идентификатор типа. `window` («Естественный свет»)
 * из старых снимков и вызовов приводится к `sun`; неизвестное значение — null.
 */
export function normalizeLightType(value: unknown): LightTypeId | null {
  if (isLightTypeId(value)) return value;
  if (typeof value === 'string' && Object.prototype.hasOwnProperty.call(LEGACY_LIGHT_TYPE_ALIASES, value)) {
    return LEGACY_LIGHT_TYPE_ALIASES[value];
  }
  return null;
}

function clampValue(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/**
 * Параметры света для типа и насадки. Неизвестный тип безопасно читается как
 * «Солнце», неизвестная насадка — как «Без насадки» (как и старый `window`).
 */
export function resolveLampOptics(type: LightTypeId, modifier: ModifierId): LampOptics {
  const resolvedType = normalizeLightType(type) ?? DEFAULT_LIGHT_TYPE;
  const base = LAMP_TYPE_BASE[resolvedType];
  const adjustment = MODIFIER_ADJUSTMENT[isModifierId(modifier) ? modifier : DEFAULT_MODIFIER];
  return {
    angleRad: clampValue(
      base.angleRad * adjustment.angleScale,
      LAMP_OPTICS_LIMITS.angleMin,
      LAMP_OPTICS_LIMITS.angleMax,
    ),
    penumbra: clampValue(
      base.penumbra + adjustment.penumbraAdd,
      LAMP_OPTICS_LIMITS.penumbraMin,
      LAMP_OPTICS_LIMITS.penumbraMax,
    ),
    shadowRadius: clampValue(
      base.shadowRadius * adjustment.shadowScale,
      LAMP_OPTICS_LIMITS.shadowRadiusMin,
      LAMP_OPTICS_LIMITS.shadowRadiusMax,
    ),
    intensityFactor: clampValue(
      base.intensityFactor * adjustment.intensityScale,
      LAMP_OPTICS_LIMITS.intensityFactorMin,
      LAMP_OPTICS_LIMITS.intensityFactorMax,
    ),
    diffusionFactor: clampValue(
      base.diffusionFactor + adjustment.diffusionAdd,
      LAMP_OPTICS_LIMITS.diffusionFactorMin,
      LAMP_OPTICS_LIMITS.diffusionFactorMax,
    ),
    diffusionSize: clampValue(
      Math.max(base.diffusionSize, adjustment.diffusionSize),
      0,
      LAMP_OPTICS_LIMITS.diffusionSizeMax,
    ),
  };
}
