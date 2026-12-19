/**
 * Чистая математика света: положение белой лампы в мире, круговая схема
 * сверху и подписи для VoiceOver. Никаких зависимостей от DOM и Three.js,
 * чтобы всё это проверялось юнит-тестами.
 *
 * Мировые оси: +X — вправо от зрителя, +Y — вверх, +Z — на зрителя.
 * Голова в исходном положении смотрит на зрителя (в сторону +Z).
 * Азимут 0° — лампа перед лицом, 90° — справа от зрителя, 180° — за
 * головой, 270° — слева. На схеме сверху лицо направлено вниз, поэтому
 * экранные координаты точки: x = sin(азимут), y = cos(азимут).
 */

import { LIMITS, clamp, normalizeAngle } from './state';

/** Радиус сферы, по которой перемещается лампа вокруг центра головы (условные единицы сцены). */
export const LIGHT_RADIUS = 15.5;

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export function degToRad(degrees: number): number {
  return (degrees * Math.PI) / 180;
}

export function radToDeg(radians: number): number {
  return (radians * 180) / Math.PI;
}

/** Положение лампы в мировых координатах. Центр головы — начало координат. */
export function lightPosition(azimuthDeg: number, elevationDeg: number, radius: number = LIGHT_RADIUS): Vec3 {
  const azimuth = degToRad(azimuthDeg);
  const elevation = degToRad(elevationDeg);
  const horizontal = radius * Math.cos(elevation);
  return {
    x: horizontal * Math.sin(azimuth),
    y: radius * Math.sin(elevation),
    z: horizontal * Math.cos(azimuth),
  };
}

/** Азимут по точке на схеме сверху (смещение от центра в пикселях SVG, +y — вниз, к лицу). */
export function azimuthFromSchemePoint(offsetX: number, offsetY: number): number {
  if (!Number.isFinite(offsetX) || !Number.isFinite(offsetY)) return 0;
  if (offsetX === 0 && offsetY === 0) return 0;
  return normalizeAngle(radToDeg(Math.atan2(offsetX, offsetY)));
}

/** Координаты точки-лампы на схеме сверху. */
export function schemeLampPoint(azimuthDeg: number, orbitRadius: number, center: number): { x: number; y: number } {
  const azimuth = degToRad(azimuthDeg);
  return {
    x: center + Math.sin(azimuth) * orbitRadius,
    y: center + Math.cos(azimuth) * orbitRadius,
  };
}

/** Высота света в процентах ползунка (0 — ниже подбородка, 100 — выше макушки). */
export function elevationToSlider(elevationDeg: number): number {
  const span = LIMITS.elevationMax - LIMITS.elevationMin;
  const t = clamp((elevationDeg - LIMITS.elevationMin) / span, 0, 1);
  return Math.round(t * 100);
}

/** Значение ползунка (0…100) в угол подъёма света. */
export function sliderToElevation(sliderValue: number): number {
  const t = clamp(Number.isFinite(sliderValue) ? sliderValue : 0, 0, 100) / 100;
  return LIMITS.elevationMin + t * (LIMITS.elevationMax - LIMITS.elevationMin);
}

const AZIMUTH_NAMES = [
  'спереди',
  'спереди справа',
  'справа',
  'сзади справа',
  'сзади',
  'сзади слева',
  'слева',
  'спереди слева',
] as const;

export function describeAzimuth(azimuthDeg: number): string {
  const sector = Math.round(normalizeAngle(azimuthDeg) / 45) % 8;
  return AZIMUTH_NAMES[sector];
}

export function describeElevation(elevationDeg: number): string {
  if (elevationDeg <= -25) return 'низко, свет снизу';
  if (elevationDeg < 15) return 'на уровне лица';
  if (elevationDeg < 50) return 'выше головы';
  return 'высоко, сверху';
}

export function describeLight(azimuthDeg: number, elevationDeg: number): string {
  return `${describeAzimuth(azimuthDeg)}, ${describeElevation(elevationDeg)}`;
}
