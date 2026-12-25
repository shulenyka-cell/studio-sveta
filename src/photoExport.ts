/**
 * Снимок этапа 3: чистый PNG из текущего кадра сцены и передача его
 * в «Фото» через системное меню iPad.
 *
 * В Safari нет прямого доступа к приложению «Фото»: страница не может
 * записать картинку туда без участия системы. Поэтому «В Фото» готовит
 * неподвижный PNG без кнопок и панелей и открывает системное меню
 * «Поделиться»; там первый же подходящий пункт — «Сохранить изображение».
 * Если системное меню недоступно или доступ запрещён, сцена остаётся на
 * месте, а страница предлагает сохранить тот же PNG в «Файлы».
 */

/** Цвета и геометрия фона. Должны совпадать с `.app` в style.css. */
export const EXPORT_BACKGROUND = {
  radiusXPercent: 112,
  radiusYPercent: 106,
  stops: [
    { offset: 0, color: '#a4a6a8' },
    { offset: 0.38, color: '#909294' },
    { offset: 0.74, color: '#787a7d' },
    { offset: 1, color: '#6a6c6f' },
  ],
} as const;

/**
 * Фон снимка в режиме силуэта: светлое нейтральное поле (совпадает с CSS
 * `#app[data-silhouette="true"]`). Модель рисуется матовым тёмным силуэтом
 * без светотени, поэтому серый градиент студии здесь не используется.
 */
export const SILHOUETTE_BACKGROUND_COLOR = '#dadad6';

/** Вариант фона готового PNG: обычный серый градиент студии или светлое поле силуэта. */
export type ExportBackground = 'stage' | 'silhouette';

export const PNG_MIME_TYPE = 'image/png';

/**
 * Форматы снимка «В Фото». Размеры PNG фиксированные, в пикселях, и точно
 * соответствуют пропорции (числа чётные). Длинная сторона — около 2360 px:
 * это полное разрешение прежнего снимка на iPad с DPR 2. Формат не зависит
 * от размера окна и устройства — выбирает художник.
 */
export type PhotoRatioId = '1:1' | '4:5' | '2:3' | '3:4' | '16:9';

export interface PhotoRatio {
  id: PhotoRatioId;
  /** Подпись на кнопке выбора. */
  label: string;
  /** Короткое пояснение для VoiceOver: квадрат, портрет или альбом. */
  description: string;
  /** Размеры готового PNG в пикселях. */
  width: number;
  height: number;
}

export const PHOTO_RATIOS: readonly PhotoRatio[] = [
  { id: '1:1', label: '1:1', description: 'квадрат', width: 2360, height: 2360 },
  { id: '4:5', label: '4:5', description: 'портрет', width: 1888, height: 2360 },
  { id: '2:3', label: '2:3', description: 'портрет', width: 1572, height: 2358 },
  { id: '3:4', label: '3:4', description: 'портрет', width: 1770, height: 2360 },
  { id: '16:9', label: '16:9', description: 'альбом', width: 2368, height: 1332 },
] as const;

/** Находит формат по подписи кнопки; неизвестные значения отклоняются. */
export function findPhotoRatio(id: string | null | undefined): PhotoRatio | undefined {
  if (typeof id !== 'string') return undefined;
  return PHOTO_RATIOS.find((ratio) => ratio.id === id);
}

/**
 * Какой формат предложить первым, если художник ещё не выбирал: ближайший по
 * пропорциям к окну (портретному iPad — 2:3, альбомному — 16:9).
 */
export function pickDefaultPhotoRatio(viewportWidth: number, viewportHeight: number): PhotoRatioId {
  if (!(viewportWidth > 0) || !(viewportHeight > 0)) return '2:3';
  const target = Math.log(viewportWidth / viewportHeight);
  let best = PHOTO_RATIOS[0];
  let bestDistance = Number.POSITIVE_INFINITY;
  for (const ratio of PHOTO_RATIOS) {
    const distance = Math.abs(Math.log(ratio.width / ratio.height) - target);
    if (distance < bestDistance - 1e-12) {
      best = ratio;
      bestDistance = distance;
    }
  }
  return best.id;
}

function two(value: number): string {
  return String(value).padStart(2, '0');
}

/**
 * Имя файла в «Файлах». Без двоеточий и других знаков, недопустимых в
 * именах файлов: дата и время разделены точками и дефисами.
 */
export function formatPhotoFileName(date: Date = new Date()): string {
  const day = two(date.getDate());
  const month = two(date.getMonth() + 1);
  const year = date.getFullYear();
  const hours = two(date.getHours());
  const minutes = two(date.getMinutes());
  const seconds = two(date.getSeconds());
  return `Студия света — ${day}.${month}.${year} ${hours}-${minutes}-${seconds}.png`;
}

/** Процент из строки вида «65.593%» или готовое число. */
export function readPercent(value: string | number | null | undefined): number {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value !== 'string') return Number.NaN;
  const match = value.trim().match(/^(-?\d+(?:\.\d+)?)%$/);
  return match ? Number(match[1]) : Number.NaN;
}

/**
 * Рисует на 2D-холсте тот же нейтрально-серый радиальный фон, что виден
 * на странице. Размеры — в физических пикселях холста (CSS × DPR).
 */
export function paintSceneBackground(
  context: CanvasRenderingContext2D,
  width: number,
  height: number,
  centerXPercent: number,
  centerYPercent: number,
): void {
  const cx = (width * centerXPercent) / 100;
  const cy = (height * centerYPercent) / 100;
  const rx = (width * EXPORT_BACKGROUND.radiusXPercent) / 100;
  const ry = (height * EXPORT_BACKGROUND.radiusYPercent) / 100;

  context.save();
  context.translate(cx, cy);
  // Эллиптический градиент CSS получаем из обычного кругового в единицах
  // нормализованного радиуса: одна и та же точка скрыта за масштабом осей.
  context.scale(rx, ry);
  const gradient = context.createRadialGradient(0, 0, 0, 0, 0, 1);
  for (const stop of EXPORT_BACKGROUND.stops) {
    gradient.addColorStop(stop.offset, stop.color);
  }
  context.fillStyle = gradient;
  context.fillRect(-cx / rx, -cy / ry, width / rx, height / ry);
  context.restore();
}

/**
 * Собирает неподвижный PNG-кадр: фон + только что отрисованная 3D-сцена.
 * Никаких элементов интерфейса, подсказок, панели или рамки сюда не
 * попадает. Размер холста равен размеру буфера WebGL (на iPad 2× CSS).
 */
export function composeExportCanvas(
  sceneCanvas: HTMLCanvasElement,
  centerXPercent: number,
  centerYPercent: number,
  background: ExportBackground = 'stage',
): HTMLCanvasElement {
  const width = sceneCanvas.width;
  const height = sceneCanvas.height;
  if (!(width > 0) || !(height > 0)) throw new Error('Холст сцены ещё не готов');
  if (background !== 'silhouette' && (!Number.isFinite(centerXPercent) || !Number.isFinite(centerYPercent))) {
    throw new Error('Не удалось определить центр фона');
  }

  const out = document.createElement('canvas');
  out.width = width;
  out.height = height;
  const context = out.getContext('2d');
  if (!context) throw new Error('Браузер не дал подготовить картинку');
  if (background === 'silhouette') {
    context.fillStyle = SILHOUETTE_BACKGROUND_COLOR;
    context.fillRect(0, 0, width, height);
  } else {
    paintSceneBackground(context, width, height, centerXPercent, centerYPercent);
  }
  // Холст WebGL рисуем без изменений поверх фона — это ровно тот кадр,
  // который видит художник под прозрачным интерфейсом.
  context.drawImage(sceneCanvas, 0, 0, width, height);
  return out;
}

/**
 * Синхронно превращает холст в PNG-файл. Синхронность важна для iPad:
 * системное меню «Поделиться» нужно открыть ещё внутри жеста нажатия,
 * пока Safari не решил, что разрешение на показ меню уже истекло.
 */
export function canvasToPngBlob(canvas: HTMLCanvasElement): Blob {
  const dataUrl = canvas.toDataURL(PNG_MIME_TYPE);
  const comma = dataUrl.indexOf(',');
  if (!dataUrl.startsWith('data:image/png') || comma < 0) {
    throw new Error('Не удалось подготовить PNG');
  }
  const binary = atob(dataUrl.slice(comma + 1));
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index);
  return new Blob([bytes], { type: PNG_MIME_TYPE });
}

/** Запускает обычное скачивание файла — на iPad оно попадает в «Файлы». */
export function downloadBlob(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  link.rel = 'noopener';
  link.style.display = 'none';
  document.body.appendChild(link);
  try {
    link.click();
  } finally {
    link.remove();
    // Даём Safari время забрать файл, затем освобождаем временную ссылку.
    window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
  }
}

export type ShareFailureKind = 'cancelled' | 'denied' | 'failed';

/** Различает закрытое пользователем меню и настоящую ошибку доступа. */
export function classifyShareFailure(error: unknown): ShareFailureKind {
  const name =
    error && typeof error === 'object' && 'name' in error
      ? String((error as { name?: unknown }).name ?? '')
      : '';
  if (name === 'AbortError') return 'cancelled';
  if (name === 'NotAllowedError' || name === 'SecurityError') return 'denied';
  return 'failed';
}

/** Есть ли у браузера системное меню «Поделиться» для PNG-файлов. */
export function canSharePngFile(
  shareNavigator: Pick<Navigator, 'share' | 'canShare'> | null | undefined,
  probe: File,
): boolean {
  if (!shareNavigator) return false;
  if (typeof shareNavigator.share !== 'function' || typeof shareNavigator.canShare !== 'function') {
    return false;
  }
  try {
    return shareNavigator.canShare({ files: [probe] }) === true;
  } catch {
    return false;
  }
}
