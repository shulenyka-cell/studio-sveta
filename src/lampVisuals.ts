/**
 * Визуализация источников света: где находятся ключевая лампа, вторая лампа
 * и рефлекс (отражённый свет). Чистые данные без DOM и Three.js — их рисует
 * renderer.ts, а проверяют юнит-тесты.
 *
 * Настоящие прожекторы стоят на сфере радиуса LIGHT_RADIUS = 15,5 — при
 * исходном масштабе они за пределами кадра. Для шариков-маркеров берётся то
 * же направление от центра (те же азимут и высота), но на уменьшенном радиусе
 * LAMP_MARKER_RADIUS = 4,5: маркер остаётся рядом с моделью и виден при
 * zoom = 1 на всех раскладках, а его направление от центра совпадает с
 * направлением на настоящий источник. Это только показ, свет сцены не
 * переезжает.
 */

import { lightPosition, type Vec3 } from './lightMath';
import { getLamp, lightColorHex, normalizeAngle, type SceneState } from './state';

/** Радиус демонстрационной сферы, на которой рисуются маркеры ламп (условные единицы сцены). */
export const LAMP_MARKER_RADIUS = 4.5;

/** Размер шарика-маркера: радиус в условных единицах сцены. */
export const LAMP_MARKER_SIZE: Readonly<Record<LampMarkerKind, number>> = {
  key: 0.28,
  second: 0.28,
  bounce: 0.16,
};

export type LampMarkerKind = 'key' | 'second' | 'bounce';

export interface LampMarker {
  kind: LampMarkerKind;
  /** Куда ставить шарик: уменьшенный радиус, направление — как у настоящей лампы. */
  position: Vec3;
  /** Цвет источника (sRGB), тот же, что у света в сцене. */
  colorHex: number;
  /** Маркер виден, только когда источник действительно светит. */
  visible: boolean;
}

/**
 * Параметры постановки, от которых зависит маркер рефлекса. Совпадают с
 * LOOK из renderer.ts; передаются сюда, чтобы не было циклического импорта.
 */
export interface LampMarkerLook {
  bounceAzimuthOffsetDeg: number;
  bounceElevationDeg: number;
}

/**
 * Маркеры для текущего состояния сцены.
 *  - key — первая лампа: видна, если включена и её яркость больше нуля;
 *  - second — вторая лампа (только если она есть в состоянии): видна по тому
 *    же правилу;
 *  - bounce — рефлекс: повторяет правило applyBounce из renderer.ts — горит
 *    только при включённом ключе, стоит на азимуте ключа + offset и на
 *    высоте bounceElevationDeg, цвет берёт у ключевой лампы.
 * Порядок записей: key, second (если есть), bounce.
 */
export function lampMarkers(state: SceneState, look: LampMarkerLook): LampMarker[] {
  const key = getLamp(state, 'primary');
  if (!key) return [];
  const keyOn = key.enabled && key.intensity > 0;
  const keyColor = lightColorHex(key.color);
  const markers: LampMarker[] = [
    {
      kind: 'key',
      position: lightPosition(key.azimuth, key.elevation, LAMP_MARKER_RADIUS),
      colorHex: keyColor,
      visible: keyOn,
    },
  ];
  const second = getLamp(state, 'second');
  if (second) {
    markers.push({
      kind: 'second',
      position: lightPosition(second.azimuth, second.elevation, LAMP_MARKER_RADIUS),
      colorHex: lightColorHex(second.color),
      visible: second.enabled && second.intensity > 0,
    });
  }
  // Та же формула, что в applyBounce: ((azimuth + offset) % 360 + 360) % 360.
  const bounceAzimuth = normalizeAngle(key.azimuth + look.bounceAzimuthOffsetDeg);
  markers.push({
    kind: 'bounce',
    position: lightPosition(bounceAzimuth, look.bounceElevationDeg, LAMP_MARKER_RADIUS),
    colorHex: keyColor,
    visible: keyOn,
  });
  return markers;
}
