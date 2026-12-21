/**
 * Типы источников света и насадки (модификаторы) «Студии света».
 *
 * Чистые данные без DOM и Three.js: состояние хранит только идентификаторы,
 * а renderer.ts получает из resolveLampOptics готовые параметры прожектора.
 *
 * Базовая оптика типа задаёт угол конуса, полутень, радиус размытия карты
 * теней и множитель яркости. Насадка меняет их относительно базы:
 *  - «Без насадки» ничего не меняет;
 *  - октобокс и софтбокс расширяют и смягчают свет, увеличивают радиус тени
 *    и чуть снижают яркость (свет рассеивается на большей площади);
 *  - портретная тарелка (beauty dish) концентрирует луч, делает полутень и
 *    тень жёстче и немного поднимает яркость.
 *
 * Пара («Естественный свет», «Без насадки») обязана в точности давать
 * прежние LOOK-значения рендерера: 0.76 рад, 0.55, 5 и множитель 1. Поэтому
 * для неё множители равны единице и никакое округление не применяется.
 */

export type LightTypeId = 'window' | 'sun' | 'bulb' | 'spot';
export type ModifierId = 'none' | 'octabox' | 'softbox' | 'beauty';

/** Идентификаторы типов в порядке показа в списке. */
export const LIGHT_TYPE_IDS: readonly LightTypeId[] = ['window', 'sun', 'bulb', 'spot'];

/** Русские подписи типов для интерфейса и озвучки. */
export const LIGHT_TYPE_LABELS: Readonly<Record<LightTypeId, string>> = {
  window: 'Естественный свет',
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

/** Готовые параметры прожектора Three.js для пары «тип + насадка». */
export interface LampOptics {
  /** Угол конуса прожектора, радианы, строго меньше π/2. */
  angleRad: number;
  /** Мягкость края конуса, [0, 1]. */
  penumbra: number;
  /** Радиус размытия карты теней (THREE.LightShadow.radius). */
  shadowRadius: number;
  /** Множитель яркости лампы относительно базовой мощности прожектора. */
  intensityFactor: number;
}

interface LampTypeBase {
  angleRad: number;
  penumbra: number;
  shadowRadius: number;
  intensityFactor: number;
}

/**
 * Базовые значения типов. window/none — это ровно прежний LOOK рендерера
 * (spotAngleRad 0.76, spotPenumbra 0.55, shadowRadius 5, без множителя).
 */
const LAMP_TYPE_BASE: Readonly<Record<LightTypeId, LampTypeBase>> = {
  window: { angleRad: 0.76, penumbra: 0.55, shadowRadius: 5, intensityFactor: 1 },
  sun: { angleRad: 0.64, penumbra: 0.18, shadowRadius: 1.5, intensityFactor: 1.25 },
  bulb: { angleRad: 1.02, penumbra: 0.85, shadowRadius: 7, intensityFactor: 0.86 },
  spot: { angleRad: 0.56, penumbra: 0.3, shadowRadius: 2.5, intensityFactor: 1.15 },
};

interface ModifierAdjustment {
  angleScale: number;
  penumbraAdd: number;
  shadowScale: number;
  intensityScale: number;
}

const MODIFIER_ADJUSTMENT: Readonly<Record<ModifierId, ModifierAdjustment>> = {
  none: { angleScale: 1, penumbraAdd: 0, shadowScale: 1, intensityScale: 1 },
  octabox: { angleScale: 1.18, penumbraAdd: 0.16, shadowScale: 1.5, intensityScale: 0.94 },
  softbox: { angleScale: 1.08, penumbraAdd: 0.24, shadowScale: 1.8, intensityScale: 0.9 },
  beauty: { angleScale: 0.82, penumbraAdd: -0.14, shadowScale: 0.5, intensityScale: 1.08 },
};

/** Разумные пределы оптики: угол не достигает π/2, полутень не выходит из [0, 1]. */
export const LAMP_OPTICS_LIMITS = {
  angleMin: 0.08,
  angleMax: Math.PI / 2 - 0.01,
  penumbraMin: 0,
  penumbraMax: 1,
  shadowRadiusMin: 0.25,
  shadowRadiusMax: 12,
  intensityFactorMin: 0.25,
  intensityFactorMax: 2,
} as const;

export function isLightTypeId(value: unknown): value is LightTypeId {
  return value === 'window' || value === 'sun' || value === 'bulb' || value === 'spot';
}

export function isModifierId(value: unknown): value is ModifierId {
  return value === 'none' || value === 'octabox' || value === 'softbox' || value === 'beauty';
}

function clampValue(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/**
 * Параметры прожектора для типа и насадки.
 * Неизвестные идентификаторы безопасно трактуются как window/none.
 */
export function resolveLampOptics(type: LightTypeId, modifier: ModifierId): LampOptics {
  const base = LAMP_TYPE_BASE[isLightTypeId(type) ? type : 'window'];
  const adjustment = MODIFIER_ADJUSTMENT[isModifierId(modifier) ? modifier : 'none'];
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
  };
}
