/**
 * Синхронизация сцены между вкладками (ишак #6): разбор события `storage`.
 *
 * Чистая функция без DOM: main.ts передаёт ей настоящее событие `storage`, а
 * юнит-тесты — обычный объект с полями `key`/`newValue`. Снимок из другой
 * вкладки проходит ту же строгую проверку и те же миграции, что и чтение при
 * загрузке (`parseSceneState`): битый JSON, пустая строка, неизвестная версия
 * или неполный снимок отклоняются целиком (null), а старые снимки версий 1–5
 * приводятся к актуальной версии 6.
 */

import { STORAGE_KEY, parseSceneState, type SceneState } from './state';

/** Минимальная форма StorageEvent, нужная для синхронизации сцены. */
export interface StorageEventLike {
  /** Ключ изменившейся записи; при `localStorage.clear()` равен null. */
  key: string | null;
  /** Новое значение записи; null — запись удалена (или очищено всё хранилище). */
  newValue: string | null;
}

/**
 * Возвращает сцену из события `storage` или null, если событие не относится к
 * сохранению сцены (чужой ключ, `clear()`, удаление ключа, другая запись) либо
 * снимок битый. Никогда не бросает исключение.
 */
export function remoteSceneFromStorageEvent(
  event: StorageEventLike,
  key: string = STORAGE_KEY,
): SceneState | null {
  if (!event || event.key !== key) return null;
  if (typeof event.newValue !== 'string') return null;
  return parseSceneState(event.newValue);
}
