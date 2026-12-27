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

/** RGB-значения `SILHOUETTE_BACKGROUND_COLOR` (#dadad6) для пипетки в режиме силуэта (#18). */
export const SILHOUETTE_BACKGROUND_RGB: Readonly<{ r: number; g: number; b: number }> = {
  r: 0xda,
  g: 0xda,
  b: 0xd6,
};

/**
 * Возвращает цвет фона вне WebGL-модели для пипетки (#18): в видимом режиме
 * силуэта — светлое нейтральное поле `#dadad6`, иначе — радиальный градиент сцены.
 */
export function resolvePickerBackgroundRgb(
  silhouetteVisible: boolean,
  fallbackStageRgb: () => { r: number; g: number; b: number },
): { r: number; g: number; b: number } {
  return silhouetteVisible ? { ...SILHOUETTE_BACKGROUND_RGB } : fallbackStageRgb();
}

/** Вариант фона готового PNG: обычный серый градиент студии или светлое поле силуэта. */
export type ExportBackground = 'stage' | 'silhouette';

export const PNG_MIME_TYPE = 'image/png';

/**
 * Вариант готового снимка (этап 24). «Чистый» — без анализа и без
 * интерфейса, «С тоном» — с текущим тональным анализом художника,
 * «Учебный» — как на экране (анализ, если он включён) плюс направляющие и
 * измерительные линии визира. Тон — не отдельный выключатель анализа:
 * `'on'` применяет текущие настройки `state.analysis`; в режиме «Оригинал»
 * (анализ неактивен) пайплайн даёт тот же кадр, что и `'off'`.
 */
export type PhotoVariant = 'clean' | 'tonal' | 'study';

/** Какой проход анализа применить к снимку: как на экране, принудительно вкл/выкл. */
export type PhotoTone = 'auto' | 'on' | 'off';

/** Тип 3D-прохода для снимка «В Фото». */
export type PhotoRenderPassKind = 'lit' | 'analysis' | 'silhouette';

export interface PhotoRenderPass {
  /** Какой 3D-проход рендера нужен для снимка. */
  kind: PhotoRenderPassKind;
  /** Применять ли горизонтальное отражение (вокруг оси свободной области centerX). */
  mirrored: boolean;
  /** Фон готового PNG: серый градиент студии или светлое поле силуэта (#dadad6). */
  background: ExportBackground;
}

export interface PhotoRenderPassInput {
  /** Активен ли силуэт на экране (`composition.silhouette && studyAidsVisible`). */
  silhouetteActive: boolean;
  /** Активна ли цепочка анализа (`isAnalysisActive(analysis)`). */
  analysisActive: boolean;
  /** Включено ли «Зеркало» (`analysis.mirrored`). */
  mirrored: boolean;
  /** Режим тона выбранного варианта снимка: `'off'` (Чистый), `'on'` (С тоном), `'auto'` (Учебный). */
  tone: PhotoTone;
}

/**
 * Единая таблица приоритетов прохода и фона снимка «В Фото» (#18):
 * - при активном силуэте:
 *   - `'off'` («Чистый») и `'auto'` («Учебный») сохраняют текущий силуэт
 *     (с учётом зеркала, если оно включено) на светлом фоне `#dadad6`;
 *   - `'on'` («С тоном») временно обходит силуэт и снимает текущий тональный
 *     анализ (или освещённый оригинал, если анализ в «Оригинале») на студийном фоне;
 * - без силуэта:
 *   - `'off'` — чистый прямой lit-кадр без анализа и зеркала;
 *   - `'on'` и `'auto'` — анализ (с зеркалом), если он активен, иначе прямой lit-кадр.
 */
export function resolvePhotoRenderPass(input: PhotoRenderPassInput): PhotoRenderPass {
  const { silhouetteActive, analysisActive, mirrored, tone } = input;
  if (silhouetteActive && tone !== 'on') {
    return {
      kind: 'silhouette',
      mirrored,
      background: 'silhouette',
    };
  }
  const useAnalysis = tone !== 'off' && analysisActive;
  return {
    kind: useAnalysis ? 'analysis' : 'lit',
    mirrored: useAnalysis ? mirrored : false,
    background: 'stage',
  };
}

const PHOTO_FORMAT_NOTE_PREFIX = 'Снимок повторит рамку композиции на экране.';
const PHOTO_FORMAT_NOTE_SUFFIX =
  'На компьютере PNG сразу скачается, на телефоне и планшете откроется системное меню «Поделиться» — выберите «Сохранить изображение».';

/**
 * Пояснение в диалоге «Формат снимка»: явно отражает приоритет «Силуэта» и
 * варианта «С тоном» (#18), сохраняя прежнюю формулировку вне силуэта.
 */
export function photoFormatNoteText(silhouetteActive: boolean, analysisActive: boolean): string {
  if (!silhouetteActive) {
    return `${PHOTO_FORMAT_NOTE_PREFIX} «С тоном» применяет текущий анализ; в «Оригинале» он совпадает с чистым. ${PHOTO_FORMAT_NOTE_SUFFIX}`;
  }
  const tonalEffect = analysisActive
    ? '«С тоном» снимет текущий анализ без силуэта.'
    : '«С тоном» снимет светотень без силуэта.';
  return `${PHOTO_FORMAT_NOTE_PREFIX} Силуэт сохранится в «Чистом» и «Учебном»; ${tonalEffect} ${PHOTO_FORMAT_NOTE_SUFFIX}`;
}

/** Доступная подпись кнопки «С тоном» в диалоге с учётом активного силуэта (#18). */
export function photoTonalVariantAriaLabel(silhouetteActive: boolean, analysisActive: boolean): string {
  if (!silhouetteActive) {
    return 'С тоном: текущий анализ, если он включён; в «Оригинале» — как чистый снимок';
  }
  return analysisActive
    ? 'С тоном: снимет текущий тональный анализ без силуэта'
    : 'С тоном: снимет светотень модели без силуэта';
}

export interface PhotoVariantOption {
  id: PhotoVariant;
  label: string;
  tone: PhotoTone;
  /** Короткое пояснение под кнопками выбора варианта. */
  hint: string;
  /** Полное имя для VoiceOver. */
  ariaLabel: string;
}

export const PHOTO_VARIANTS: readonly PhotoVariantOption[] = [
  {
    id: 'clean',
    label: 'Чистый',
    tone: 'off',
    hint: 'Чистый снимок: без анализа, рамки, направляющих и измерительных линий.',
    ariaLabel: 'Чистый снимок: только модель, свет и фон, без анализа и направляющих',
  },
  {
    id: 'tonal',
    label: 'С тоном',
    tone: 'on',
    hint: 'С тоном: текущий анализ, если он включён; в «Оригинале» совпадает с чистым.',
    ariaLabel: 'Снимок с тональным анализом: текущий режим анализа, если он активен',
  },
  {
    id: 'study',
    label: 'Учебный',
    tone: 'auto',
    hint: 'Учебный: текущий кадр с направляющими и измерением визира.',
    ariaLabel: 'Учебный снимок: направляющие и измерительные линии визира',
  },
] as const;

export function findPhotoVariant(id: string | null | undefined): PhotoVariantOption | undefined {
  if (typeof id !== 'string') return undefined;
  return PHOTO_VARIANTS.find((variant) => variant.id === id);
}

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

/** Размеры готового PNG в пикселях. */
export interface PngSize {
  width: number;
  height: number;
}

/** Длинная сторона свободного снимка: то же полное разрешение, что у форматов. */
export const FREE_PNG_LONG_SIDE = 2360;

/** Ближайшее чётное целое ≥ 2. */
function evenSide(value: number): number {
  return Math.max(2, Math.round(value / 2) * 2);
}

/**
 * Размеры PNG для формата «Свободно»: пропорции свободной области экрана
 * (cropWidth×cropHeight, CSS px), длинная сторона — longSide (по умолчанию
 * 2360), обе стороны — чётные целые ≥ 2. Длинная сторона остаётся ровно
 * longSide, короткая округляется к ближайшему чётному; относительная ошибка
 * пропорции не больше 1/(короткая сторона − 1) — на практике 0.05…0.2%,
 * поэтому кадр «как на экране» не искажается заметно.
 */
export function freePngSize(
  cropWidth: number,
  cropHeight: number,
  longSide: number = FREE_PNG_LONG_SIDE,
): PngSize {
  if (
    !Number.isFinite(cropWidth) ||
    !Number.isFinite(cropHeight) ||
    !(cropWidth > 0) ||
    !(cropHeight > 0)
  ) {
    throw new Error('Неверная область свободного снимка');
  }
  const target = Number.isFinite(longSide)
    ? Math.max(2, Math.floor(longSide / 2) * 2)
    : FREE_PNG_LONG_SIDE;
  if (cropWidth >= cropHeight) {
    return { width: target, height: evenSide((target * cropHeight) / cropWidth) };
  }
  return { width: evenSide((target * cropWidth) / cropHeight), height: target };
}

/**
 * Геометрия фона страницы в координатах снимка. На экране `.app` рисует
 * `radial-gradient(112% 106% at sceneX% sceneY%, …)` от размеров всего окна;
 * снимок — это прямоугольник crop (CSS px окна), растянутый в outWidth×outHeight
 * пикселей PNG. Поэтому центр и радиусы эллипса переводятся в проценты от
 * снимка: центр — та же точка окна относительно кропа, радиусы — 112%/106%
 * ширины/высоты окна, делённые на размеры кропа.
 */
export interface BackgroundPlacement {
  /** Центр эллипса в процентах ширины/высоты снимка. */
  centerXPercent: number;
  centerYPercent: number;
  radiusXPercent: number;
  radiusYPercent: number;
}

export interface CropRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export function cropBackgroundPlacement(
  windowWidth: number,
  windowHeight: number,
  crop: CropRect,
  outWidth: number,
  outHeight: number,
  sceneXPercent: number = 50,
  sceneYPercent: number = 50,
): BackgroundPlacement {
  const numbers = [
    windowWidth,
    windowHeight,
    crop?.x,
    crop?.y,
    crop?.width,
    crop?.height,
    outWidth,
    outHeight,
    sceneXPercent,
    sceneYPercent,
  ];
  if (
    !numbers.every((value) => typeof value === 'number' && Number.isFinite(value)) ||
    !(windowWidth > 0) ||
    !(windowHeight > 0) ||
    !(crop.width > 0) ||
    !(crop.height > 0) ||
    !(outWidth > 0) ||
    !(outHeight > 0)
  ) {
    throw new Error('Не удалось определить фон снимка');
  }
  // Проценты от снимка самодостаточны: разрешение PNG (outWidth×outHeight)
  // сокращается в отношениях, поэтому формулы записаны прямо в процентах.
  return {
    centerXPercent: (((sceneXPercent / 100) * windowWidth - crop.x) / crop.width) * 100,
    centerYPercent: (((sceneYPercent / 100) * windowHeight - crop.y) / crop.height) * 100,
    radiusXPercent: (EXPORT_BACKGROUND.radiusXPercent * windowWidth) / crop.width,
    radiusYPercent: (EXPORT_BACKGROUND.radiusYPercent * windowHeight) / crop.height,
  };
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
  placement: BackgroundPlacement,
): void {
  if (!isValidPlacement(placement)) throw new Error('Не удалось определить фон снимка');
  const cx = (width * placement.centerXPercent) / 100;
  const cy = (height * placement.centerYPercent) / 100;
  const rx = (width * placement.radiusXPercent) / 100;
  const ry = (height * placement.radiusYPercent) / 100;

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

function isValidPlacement(
  placement: BackgroundPlacement | null | undefined,
): placement is BackgroundPlacement {
  return (
    placement !== null &&
    typeof placement === 'object' &&
    Number.isFinite(placement.centerXPercent) &&
    Number.isFinite(placement.centerYPercent) &&
    Number.isFinite(placement.radiusXPercent) &&
    Number.isFinite(placement.radiusYPercent) &&
    placement.radiusXPercent > 0 &&
    placement.radiusYPercent > 0
  );
}

/**
 * Освобождает пиксельный буфер временного 2D-холста: на iPad Safari буферы
 * 2360×2360 (~22 МБ каждый) нужно обнулять явно в try/finally (#14).
 */
export function releaseCanvas(canvas: HTMLCanvasElement | null | undefined): void {
  if (!canvas) return;
  canvas.width = 0;
  canvas.height = 0;
}

/**
 * Собирает неподвижный PNG-кадр: фон + только что отрисованная 3D-сцена.
 * Никаких элементов интерфейса, подсказок, панели или рамки сюда не
 * попадает. Размер холста равен размеру буфера WebGL (на iPad 2× CSS).
 */
export function composeExportCanvas(
  sceneCanvas: HTMLCanvasElement,
  placement: BackgroundPlacement,
  background: ExportBackground = 'stage',
): HTMLCanvasElement {
  const width = sceneCanvas.width;
  const height = sceneCanvas.height;
  if (!(width > 0) || !(height > 0)) throw new Error('Холст сцены ещё не готов');
  if (background !== 'silhouette' && !isValidPlacement(placement)) {
    throw new Error('Не удалось определить центр фона');
  }

  const out = document.createElement('canvas');
  out.width = width;
  out.height = height;
  const context = out.getContext('2d');
  if (!context) {
    releaseCanvas(out);
    throw new Error('Браузер не дал подготовить картинку');
  }
  try {
    if (background === 'silhouette') {
      context.fillStyle = SILHOUETTE_BACKGROUND_COLOR;
      context.fillRect(0, 0, width, height);
    } else {
      paintSceneBackground(context, width, height, placement);
    }
    // Холст WebGL рисуем без изменений поверх фона — это ровно тот кадр,
    // который видит художник под прозрачным интерфейсом.
    context.drawImage(sceneCanvas, 0, 0, width, height);
    return out;
  } catch (error) {
    releaseCanvas(out);
    throw error;
  }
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

/**
 * Асинхронно превращает холст в PNG через `canvas.toBlob` без промежуточной
 * base64-строки и побайтового цикла на основном потоке (#14). Используется на
 * компьютере и в браузерах без файлового `navigator.share`; если `toBlob`
 * недоступен или вернул пустой/не-PNG результат, откатывается к синхронному
 * `canvasToPngBlob`.
 */
export function canvasToPngBlobAsync(canvas: HTMLCanvasElement): Promise<Blob> {
  const fallback = (
    resolve: (blob: Blob) => void,
    reject: (reason?: unknown) => void,
  ): void => {
    try {
      resolve(canvasToPngBlob(canvas));
    } catch (error) {
      reject(error);
    }
  };
  if (typeof canvas.toBlob !== 'function') {
    return new Promise<Blob>((resolve, reject) => fallback(resolve, reject));
  }
  return new Promise<Blob>((resolve, reject) => {
    try {
      canvas.toBlob((blob) => {
        if (blob && blob.size > 0 && (blob.type === PNG_MIME_TYPE || blob.type === '')) {
          resolve(blob.type === PNG_MIME_TYPE ? blob : new Blob([blob], { type: PNG_MIME_TYPE }));
          return;
        }
        fallback(resolve, reject);
      }, PNG_MIME_TYPE);
    } catch {
      fallback(resolve, reject);
    }
  });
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

/**
 * Проверяет доступность файлового «Поделиться» по 4-байтовой PNG-пробе,
 * чтобы выбрать синхронный (Safari share) или асинхронный (`toBlob`) путь
 * кодирования до выделения буферов PNG (#14).
 */
export function supportsPngFileShare(
  shareNavigator: Pick<Navigator, 'share' | 'canShare'> | null | undefined,
  fileName: string = 'probe.png',
): boolean {
  if (!shareNavigator) return false;
  if (typeof shareNavigator.share !== 'function' || typeof shareNavigator.canShare !== 'function') {
    return false;
  }
  const probe = new File([new Uint8Array([0x89, 0x50, 0x4e, 0x47])], fileName, {
    type: PNG_MIME_TYPE,
  });
  return canSharePngFile(shareNavigator, probe);
}
