/**
 * Каталог фонов и поверхностей «Студии света» (этап 7).
 *
 * Чистые данные без Three.js и DOM: их используют состояние сцены, рендерер,
 * панель «Сцена» и юнит-тесты. Записи каталога — единственный источник
 * идентификаторов, русских имён, семейства процедурной фактуры, палитры
 * (5–7 цветов) и цвета по умолчанию.
 *
 * Фон и поверхность выбираются независимо. `null` в состоянии означает
 * «Без фона» / «Без поверхности»: тогда сцена выглядит и ведёт себя точно так
 * же, как до этапа 7 (серый градиент, только модель).
 *
 * Цвет хранится строкой `#rrggbb` в нижнем регистре. Палитра — рекомендации
 * художнику; свой цвет разрешён любой (валидируется только формат), поэтому
 * проверка состояния не требует, чтобы цвет входил в палитру.
 */

/** Порядок совпадает с порядком карточек на вкладке «Фон». */
export const BACKDROP_IDS = [
  'paper',
  'plaster',
  'concrete',
  'brick',
  'stone',
  'linen',
  'velvet',
  'satin',
  'curtain',
] as const;

export type BackdropId = (typeof BACKDROP_IDS)[number];

/** Плоскости-столешницы (вкладка «Поверхность», группа «Стол или плоскость»). */
export const SURFACE_PLANE_IDS = [
  'wood_light',
  'wood_dark',
  'marble',
  'plaster',
  'stone',
  'linen',
  'velvet',
  'satin',
] as const;

/** Постаменты (вкладка «Поверхность», группа «Постамент»). */
export const PEDESTAL_IDS = ['pedestal_plaster', 'pedestal_marble', 'pedestal_wood'] as const;

export type SurfacePlaneId = (typeof SURFACE_PLANE_IDS)[number];
export type PedestalId = (typeof PEDESTAL_IDS)[number];

/** Все поверхности в порядке карточек: сначала плоскости, затем постаменты. */
export const SURFACE_IDS = [...SURFACE_PLANE_IDS, ...PEDESTAL_IDS] as const;

export type SurfaceId = (typeof SURFACE_IDS)[number];

/** Как поверхность взаимодействует с моделью: широкий стол или плинт под ней. */
export type SurfaceKind = 'plane' | 'pedestal';

/**
 * Семейство процедурной фактуры (см. environmentTextures.ts). От него зависят
 * карты и рецепт PBR-материала; конкретный оттенок задаёт цвет записи.
 */
export type MaterialFamily =
  | 'paper'
  | 'plaster'
  | 'concrete'
  | 'brick'
  | 'stone'
  | 'linen'
  | 'velvet'
  | 'satin'
  | 'curtain'
  | 'wood'
  | 'marble';

/** Общие поля записи библиотеки фона или поверхности. */
export interface EnvironmentEntryBase<Id extends string> {
  id: Id;
  /** Русское имя на карточке и в озвучке. */
  name: string;
  /** Короткая подпись под именем: что за фактура. */
  caption: string;
  /** Семейство фактуры для генераторов карт и рецепта материала. */
  material: MaterialFamily;
  /** Палитра рекомендуемых цветов: 5–7 спокойных hex-цветов. */
  palette: readonly string[];
  /** Цвет, который ставится при первом выборе; всегда входит в палитру. */
  defaultColor: string;
  /** Короткая подсказка для VoiceOver (что видно при выборе). */
  hint: string;
}

export interface BackdropInfo extends EnvironmentEntryBase<BackdropId> {
  kind: 'backdrop';
}

export interface SurfaceInfo extends EnvironmentEntryBase<SurfaceId> {
  kind: SurfaceKind;
}

export const BACKDROPS: readonly BackdropInfo[] = [
  {
    id: 'paper',
    name: 'Бумага',
    caption: 'бесконечный фон',
    kind: 'backdrop',
    material: 'paper',
    palette: ['#ece5d8', '#f1efe9', '#cfcac1', '#d9c7aa', '#b8b09a', '#9aa7ad', '#585c63'],
    defaultColor: '#ece5d8',
    hint: 'бесшовный матовый задник с лёгкими волокнами',
  },
  {
    id: 'plaster',
    name: 'Штукатурка',
    caption: 'мягкие натёки',
    kind: 'backdrop',
    material: 'plaster',
    palette: ['#e6dfd2', '#d6c6ae', '#cfa96b', '#c07a5e', '#9ca58b', '#8a9aa6', '#4a4d52'],
    defaultColor: '#e6dfd2',
    hint: 'тёплая матовая стена с мягкими натёками',
  },
  {
    id: 'concrete',
    name: 'Бетон',
    caption: 'поры и пятна',
    kind: 'backdrop',
    material: 'concrete',
    palette: ['#b9b9b5', '#a9a59c', '#8f9290', '#8c959c', '#5d6165', '#3f4245'],
    defaultColor: '#b9b9b5',
    hint: 'серый бетон с порами и пятнами',
  },
  {
    id: 'brick',
    name: 'Кирпич',
    caption: 'кладка с раствором',
    kind: 'backdrop',
    material: 'brick',
    palette: ['#a8553f', '#b76b4c', '#8a5a45', '#d9d2c5', '#c9a77f', '#6b4a40'],
    defaultColor: '#a8553f',
    hint: 'кирпичная кладка с утопленными растворными швами',
  },
  {
    id: 'stone',
    name: 'Камень',
    caption: 'неоднородный матовый',
    kind: 'backdrop',
    material: 'stone',
    palette: ['#c7b79c', '#b39c7e', '#9a9a94', '#6f757a', '#4b4f54'],
    defaultColor: '#c7b79c',
    hint: 'матовый камень с крапинами и разводами',
  },
  {
    id: 'linen',
    name: 'Лён',
    caption: 'матовое плетение',
    kind: 'backdrop',
    material: 'linen',
    palette: ['#d8cbb4', '#cfc5b0', '#ece8dd', '#9aa58c', '#c9a39a', '#8c9fae', '#4d5258'],
    defaultColor: '#d8cbb4',
    hint: 'матовое льняное полотно с мягкими складками',
  },
  {
    id: 'velvet',
    name: 'Бархат',
    caption: 'глубокий ворс',
    kind: 'backdrop',
    material: 'velvet',
    palette: ['#6d2733', '#2f5a48', '#283856', '#4a3153', '#35373c', '#a8802f', '#2c4a7a'],
    defaultColor: '#6d2733',
    hint: 'бархат с мягким ворсистым свечением по краю',
  },
  {
    id: 'satin',
    name: 'Атлас',
    caption: 'направленный блеск',
    kind: 'backdrop',
    material: 'satin',
    palette: ['#d8c2a0', '#dedbd2', '#c48e95', '#35685a', '#2e4d7c', '#5b3a63', '#2c2d33'],
    defaultColor: '#d8c2a0',
    hint: 'атлас с вытянутым бликом вдоль складок',
  },
  {
    id: 'curtain',
    name: 'Штора со складками',
    caption: 'объёмные складки',
    kind: 'backdrop',
    material: 'curtain',
    palette: ['#e2d8c4', '#cdb998', '#8c8f6e', '#b77355', '#70859a', '#6f3440', '#44484f'],
    defaultColor: '#e2d8c4',
    hint: 'плотная матовая штора с крупными объёмными складками',
  },
];

export const SURFACES: readonly SurfaceInfo[] = [
  {
    id: 'wood_light',
    name: 'Дерево светлое',
    caption: 'ясень, тёплые волокна',
    kind: 'plane',
    material: 'wood',
    palette: ['#c8a472', '#d9c39c', '#b98e55', '#a97841', '#8f7455', '#d6cdbb'],
    defaultColor: '#c8a472',
    hint: 'столешница из светлого дерева с мягким лаком',
  },
  {
    id: 'wood_dark',
    name: 'Дерево тёмное',
    caption: 'орех, глубокий тон',
    kind: 'plane',
    material: 'wood',
    palette: ['#6b452c', '#3f2d24', '#713626', '#30231d', '#55402f', '#5a2f2b'],
    defaultColor: '#6b452c',
    hint: 'столешница из тёмного ореха с тёплым лаком',
  },
  {
    id: 'marble',
    name: 'Мрамор',
    caption: 'прожилки, мягкий блеск',
    kind: 'plane',
    material: 'marble',
    palette: ['#e4e0d8', '#d5d8d8', '#d8c9b4', '#a9adb0', '#6f8e82', '#34373c', '#c9ada6'],
    defaultColor: '#e4e0d8',
    hint: 'полированный мрамор с прожилками',
  },
  {
    id: 'plaster',
    name: 'Гипс',
    caption: 'ровная мелкая фактура',
    kind: 'plane',
    material: 'plaster',
    palette: ['#e2ded6', '#d8cfc0', '#cdbfa9', '#bbb8b2', '#c5ae8e', '#5a5c60'],
    defaultColor: '#e2ded6',
    hint: 'матовая гипсовая столешница',
  },
  {
    id: 'stone',
    name: 'Камень',
    caption: 'матовый сланец',
    kind: 'plane',
    material: 'stone',
    palette: ['#c2b197', '#cdbb9e', '#9b9c98', '#6c7379', '#4a4e53'],
    defaultColor: '#c2b197',
    hint: 'шероховатая каменная столешница',
  },
  {
    id: 'linen',
    name: 'Лён',
    caption: 'матовая скатерть',
    kind: 'plane',
    material: 'linen',
    palette: ['#d8cbb4', '#cfc5b0', '#ece8dd', '#95a188', '#c39c93', '#879daf', '#4d5258'],
    defaultColor: '#d8cbb4',
    hint: 'льняное полотно со спокойными складками',
  },
  {
    id: 'velvet',
    name: 'Бархат',
    caption: 'мягкий ворс',
    kind: 'plane',
    material: 'velvet',
    palette: ['#2f5a48', '#6d2733', '#283856', '#4a3153', '#35373c', '#2c4a7a'],
    defaultColor: '#2f5a48',
    hint: 'бархатная скатерть с мягким ворсом',
  },
  {
    id: 'satin',
    name: 'Атлас',
    caption: 'скользящий блеск',
    kind: 'plane',
    material: 'satin',
    palette: ['#dedbd2', '#d8c2a0', '#c48e95', '#2e4d7c', '#35685a', '#5b3a63', '#2c2d33'],
    defaultColor: '#dedbd2',
    hint: 'атласная ткань с направленным бликом',
  },
  {
    id: 'pedestal_plaster',
    name: 'Постамент гипсовый',
    caption: 'классический плинт',
    kind: 'pedestal',
    material: 'plaster',
    palette: ['#e2ded6', '#d8cfc0', '#cdbfa9', '#bbb8b2', '#c9b594', '#5a5c60'],
    defaultColor: '#e2ded6',
    hint: 'гипсовый постамент с базой, шейкой и карнизом',
  },
  {
    id: 'pedestal_marble',
    name: 'Постамент мраморный',
    caption: 'прожилки на гранях',
    kind: 'pedestal',
    material: 'marble',
    palette: ['#e4e0d8', '#d5d8d8', '#6f8e82', '#34373c', '#c9ada6', '#a9adb0'],
    defaultColor: '#e4e0d8',
    hint: 'мраморный постамент с мягким полированным блеском',
  },
  {
    id: 'pedestal_wood',
    name: 'Постамент деревянный',
    caption: 'тёплое дерево',
    kind: 'pedestal',
    material: 'wood',
    palette: ['#6b452c', '#b08a5c', '#3f2d24', '#713626', '#c8a472'],
    defaultColor: '#6b452c',
    hint: 'деревянный постамент с выраженными волокнами',
  },
];

/**
 * Русские названия цветов для озвучки. Это только подсказки: свой цвет может
 * не иметь названия — тогда озвучивается его hex-значение.
 */
export const COLOR_NAMES: Readonly<Record<string, string>> = {
  '#ece5d8': 'слоновая кость',
  '#f1efe9': 'белая бумага',
  '#cfcac1': 'светло-серый',
  '#d9c7aa': 'песочный',
  '#b8b09a': 'серо-бежевый',
  '#9aa7ad': 'серо-голубой',
  '#585c63': 'графитовый',
  '#e6dfd2': 'тёплый белый',
  '#d6c6ae': 'бежевый',
  '#cfa96b': 'охра',
  '#c07a5e': 'терракота',
  '#9ca58b': 'шалфей',
  '#8a9aa6': 'пыльно-голубой',
  '#4a4d52': 'угольный',
  '#b9b9b5': 'светлый бетон',
  '#a9a59c': 'тёплый серый',
  '#8f9290': 'средний серый',
  '#8c959c': 'холодный серый',
  '#5d6165': 'тёмный серый',
  '#3f4245': 'графит',
  '#a8553f': 'красный кирпич',
  '#b76b4c': 'терракотовый',
  '#8a5a45': 'коричневый',
  '#d9d2c5': 'окрашенный белый',
  '#c9a77f': 'песчаник',
  '#6b4a40': 'тёмно-коричневый',
  '#c7b79c': 'светлый песчаник',
  '#b39c7e': 'тёплый камень',
  '#9a9a94': 'серый камень',
  '#6f757a': 'сланец',
  '#4b4f54': 'тёмный сланец',
  '#d8cbb4': 'натуральный лён',
  '#cfc5b0': 'овсяный',
  '#ece8dd': 'белёный',
  '#9aa58c': 'шалфей',
  '#c9a39a': 'пыльная роза',
  '#95a188': 'шалфей',
  '#c39c93': 'пыльная роза',
  '#879daf': 'пыльно-синий',
  '#8c9fae': 'пыльно-синий',
  '#4d5258': 'графит',
  '#6d2733': 'бордовый',
  '#2f5a48': 'изумрудный',
  '#283856': 'синий',
  '#4a3153': 'сливовый',
  '#35373c': 'графитовый',
  '#a8802f': 'горчичный',
  '#2c4a7a': 'васильковый',
  '#d8c2a0': 'шампань',
  '#dedbd2': 'жемчужный',
  '#c48e95': 'пыльная роза',
  '#35685a': 'изумрудный',
  '#2e4d7c': 'сапфировый',
  '#5b3a63': 'сливовый',
  '#2c2d33': 'чёрный',
  '#e2d8c4': 'светлый лён',
  '#cdb998': 'песочный',
  '#8c8f6e': 'оливковый',
  '#b77355': 'терракотовый',
  '#70859a': 'стальной синий',
  '#6f3440': 'бордовый',
  '#44484f': 'графитовый',
  '#c8a472': 'ясень',
  '#6b452c': 'орех',
  '#d9c39c': 'белёная берёза',
  '#b98e55': 'медовый',
  '#a97841': 'янтарный',
  '#8f7455': 'дымчатый',
  '#d6cdbb': 'белёный дуб',
  '#3f2d24': 'венге',
  '#713626': 'махагон',
  '#30231d': 'эспрессо',
  '#55402f': 'дымчатый дуб',
  '#5a2f2b': 'палисандр',
  '#e4e0d8': 'белый мрамор',
  '#d5d8d8': 'каррара',
  '#d8c9b4': 'тёплый мрамор',
  '#a9adb0': 'серый мрамор',
  '#6f8e82': 'зелёный мрамор',
  '#34373c': 'чёрный мрамор',
  '#c9ada6': 'розовый мрамор',
  '#e2ded6': 'белый гипс',
  '#d8cfc0': 'слоновая кость',
  '#cdbfa9': 'бежевый',
  '#bbb8b2': 'серый',
  '#c5ae8e': 'песочный',
  '#5a5c60': 'графит',
  '#c2b197': 'светлый сланец',
  '#cdbb9e': 'травертин',
  '#9b9c98': 'серый гранит',
  '#6c7379': 'тёмный сланец',
  '#4a4e53': 'графит',
  '#c9b594': 'тёплый гипс',
  '#b08a5c': 'дуб',
};

const BACKDROP_SET: ReadonlySet<string> = new Set(BACKDROP_IDS);
const SURFACE_SET: ReadonlySet<string> = new Set(SURFACE_IDS);

export function isBackdropId(value: unknown): value is BackdropId {
  return typeof value === 'string' && BACKDROP_SET.has(value);
}

export function isSurfaceId(value: unknown): value is SurfaceId {
  return typeof value === 'string' && SURFACE_SET.has(value);
}

const BACKDROP_BY_ID = new Map<string, BackdropInfo>(BACKDROPS.map((item) => [item.id, item]));
const SURFACE_BY_ID = new Map<string, SurfaceInfo>(SURFACES.map((item) => [item.id, item]));

/** Запись фона по идентификатору; неизвестный id даёт «Бумагу» (безопасный фон). */
export function getBackdrop(id: BackdropId): BackdropInfo {
  return BACKDROP_BY_ID.get(id) ?? (BACKDROP_BY_ID.get('paper') as BackdropInfo);
}

/** Запись поверхности по идентификатору; неизвестный id даёт гипсовую плоскость. */
export function getSurface(id: SurfaceId): SurfaceInfo {
  return SURFACE_BY_ID.get(id) ?? (SURFACE_BY_ID.get('plaster') as SurfaceInfo);
}

/** Строгая проверка цвета: ровно `#rrggbb`, шесть шестнадцатеричных цифр. */
export function isHexColor(value: unknown): value is string {
  return typeof value === 'string' && /^#[0-9a-fA-F]{6}$/.test(value);
}

/**
 * Приводит цвет к виду `#rrggbb` (нижний регистр). Всё остальное — `#rgb`,
 * лишние символы, пробелы, не-строки — отклоняется (null).
 */
export function normalizeHexColor(value: unknown): string | null {
  if (!isHexColor(value)) return null;
  return value.toLowerCase();
}

/** Русское название цвета для озвучки; для своего цвета — сам hex-код. */
export function colorName(hex: string): string {
  const normalized = normalizeHexColor(hex);
  if (!normalized) return hex;
  return COLOR_NAMES[normalized] ?? normalized;
}

/** Паника при рассинхроне каталога: палитра обязана быть корректной (проверяется тестами). */
export function hexToRgb(hex: string): [number, number, number] {
  const normalized = normalizeHexColor(hex);
  if (!normalized) return [0, 0, 0];
  return [
    parseInt(normalized.slice(1, 3), 16) / 255,
    parseInt(normalized.slice(3, 5), 16) / 255,
    parseInt(normalized.slice(5, 7), 16) / 255,
  ];
}

/** Обратное преобразование RGB (0…1, sRGB) в `#rrggbb`; каналы ограничиваются. */
export function rgbToHex(r: number, g: number, b: number): string {
  const channel = (value: number): string => {
    const safe = Number.isFinite(value) ? Math.min(1, Math.max(0, value)) : 0;
    return Math.round(safe * 255)
      .toString(16)
      .padStart(2, '0');
  };
  return `#${channel(r)}${channel(g)}${channel(b)}`;
}
