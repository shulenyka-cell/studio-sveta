/**
 * Чистая математика анимации света: лампа равномерно обходит модель по кругу.
 * Никаких зависимостей от DOM и Three.js, чтобы правило шага проверялось
 * юнит-тестами; сам цикл кадров (requestAnimationFrame, история, остановка
 * ручным действием) живёт в main.ts.
 */

import { normalizeAngle } from './state';

/** Скорость обхода: 15° в секунду — полный круг за 24 секунды. */
export const ANIMATION_SPEED_DEG_PER_SEC = 15;

/**
 * Предельный шаг за один кадр. После сна вкладки, блокировки экрана или
 * долгого кадра requestAnimationFrame может прийти с огромным dt; скачок
 * больше 250 мс (3,75°) не делаем, чтобы лампа не перепрыгивала через
 * полкруга и анимация оставалась плавной.
 */
export const MAX_TICK_MS = 250;

/**
 * Новый азимут через dtMs миллисекунд: +15°/с, но не больше 3,75° за один
 * кадр. Отрицательный и нечисловой dt считаются нулевыми; результат всегда
 * в диапазоне [0, 360).
 */
export function nextAzimuth(azimuthDeg: number, dtMs: number): number {
  const dt = Number.isFinite(dtMs) ? Math.min(Math.max(dtMs, 0), MAX_TICK_MS) : 0;
  return normalizeAngle(azimuthDeg + (ANIMATION_SPEED_DEG_PER_SEC * dt) / 1000);
}
