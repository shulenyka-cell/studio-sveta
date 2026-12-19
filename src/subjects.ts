/**
 * Каталог учебных моделей «Студии света» (этап 6).
 *
 * Чистые данные без Three.js и DOM: их используют состояние сцены, рендерер,
 * интерфейс и юнит-тесты. Порядок совпадает с порядком карточек в панели
 * «Модель» и решением художника 19.12.2026 (вечер): обрубовка по Гудону, Давид,
 * четыре человеческие головы (анатомия женщины, анатомия мужчины, портрет модели —
 * женщина с пучком, Илья), куб и шар. Фаустина и Афродита — история (см. CREDITS.md).
 *
 * `targetHeight` и `offsetY` — параметры приведения к общему кадру в условных
 * единицах сцены. Модели приведены к сопоставимому размеру и положению глаз:
 * взгляд всех голов оказывается примерно на одной высоте (offsetY подобран по
 * контрольным кадрам), поэтому при смене модели глаза не прыгают.
 * Куб и шар строятся в коде из точных примитивов — это не скачанные модели.
 */

export const SUBJECT_IDS = [
  'houdon',
  'david',
  'female_anatomy',
  'male_anatomy',
  'model_woman',
  'ilya',
  'cube',
  'sphere',
] as const;

export type SubjectId = (typeof SUBJECT_IDS)[number];

export const DEFAULT_SUBJECT: SubjectId = 'houdon';

export type SubjectKind = 'head' | 'solid';

export interface SubjectInfo {
  id: SubjectId;
  /** Короткое имя на карточке и в озвучке. */
  name: string;
  /** Пояснение под именем: что это за форма. */
  caption: string;
  kind: SubjectKind;
  /** Путь к GLB относительно public/ (без ведущего слэша); у куба и шара его нет. */
  file: string | null;
  /** Картинка-миниатюра относительно public/. */
  thumb: string;
  /** Высота габарита модели после приведения, условные единицы сцены. */
  targetHeight: number;
  /** Куда по вертикали ставится центр габарита после приведения; 0 — центр кадра. */
  offsetY: number;
  /** Полное описание для VoiceOver: что видно на холсте и как им управлять. */
  canvasLabel: string;
  /** Короткая озвучка выбора модели. */
  announce: string;
  /** Подпись для миниатюры в интерфейсе. */
  cardLabel: string;
}

const CONTROLS_SUFFIX =
  'Одним пальцем поверните, двумя пальцами измените масштаб; двигайте ими вместе, чтобы переместить увеличенный кадр. Колесо мыши тоже меняет масштаб, правая кнопка мыши перемещает кадр.';

export const SUBJECTS: readonly SubjectInfo[] = [
  {
    id: 'houdon',
    name: 'Гудон',
    caption: 'обрубовка',
    kind: 'head',
    file: 'models/houdon_blockin.glb',
    thumb: 'ui/models/houdon.png',
    // Высота 7,4 и сдвиг −0,42 ставят глаза обрубовки на общую линию взгляда
    // (в портрете 820×1180 при zoom = 1 это y ≈ 360 CSS px, чуть выше центра).
    targetHeight: 7.4,
    offsetY: -0.42,
    canvasLabel: `Объёмная гипсовая обрубовка по Гудону: голова с крупными плоскостями лба, скул, носа, рта и челюсти, шея и постамент. ${CONTROLS_SUFFIX}`,
    announce: 'Модель: обрубовка по Гудону.',
    cardLabel: 'Гудон — обрубовка по Гудону',
  },
  {
    id: 'david',
    name: 'Давид',
    caption: 'Микеланджело',
    kind: 'head',
    file: 'models/david_head.glb',
    thumb: 'ui/models/david.png',
    // Скульптурная голова с шеей и оплечьем; взгляд чуть ниже центра габарита.
    targetHeight: 8,
    offsetY: -0.39,
    canvasLabel: `Объёмная гипсовая голова Давида Микеланджело: кудри, лицо, шея и фрагмент плеча. ${CONTROLS_SUFFIX}`,
    announce: 'Модель: Давид Микеланджело.',
    cardLabel: 'Давид — голова Микеланджело',
  },
  {
    id: 'female_anatomy',
    name: 'Анатомия женщины',
    caption: 'учебный этюд',
    kind: 'head',
    file: 'models/female_anatomy.glb',
    thumb: 'ui/models/female_anatomy.png',
    // Учебная анатомическая голова женщины (закрытые веки, шея и оплечье). Исходник
    // повёрнут лицом вправо по +X — при подготовке повёрнут на −90° вокруг Y, лицом +Z.
    // targetHeight 6.4 и offsetY −0.25 ставят линию сомкнутых век на общую линию взгляда
    // (y ≈ 369 CSS px в портрете 820×1180 при zoom = 1), как у обрубовки и Давида.
    targetHeight: 6.4,
    offsetY: -0.46,
    canvasLabel: `Объёмная гипсовая анатомическая голова женщины, учебный этюд: гладкий череп, закрытые веки, надбровья, нос, губы, уши, шея и оплечье. ${CONTROLS_SUFFIX}`,
    announce: 'Модель: анатомия женщины, учебный этюд.',
    cardLabel: 'Анатомия женщины — учебный этюд',
  },
  {
    id: 'male_anatomy',
    name: 'Анатомия мужчины',
    caption: 'учебный этюд',
    kind: 'head',
    file: 'models/male_anatomy.glb',
    thumb: 'ui/models/male_anatomy.png',
    // Учебная анатомическая голова мужчины: открытые глаза, надбровья, нос, губы,
    // уши и шея. targetHeight 6.4 и offsetY +0.16 ставят зрачки на общую линию взгляда.
    targetHeight: 6.4,
    offsetY: 0.16,
    canvasLabel: `Объёмная гипсовая анатомическая голова мужчины, учебный этюд: открытые глаза, надбровные дуги, нос, губы, уши и шея. ${CONTROLS_SUFFIX}`,
    announce: 'Модель: анатомия мужчины, учебный этюд.',
    cardLabel: 'Анатомия мужчины — учебный этюд',
  },
  {
    id: 'model_woman',
    name: 'Портрет модели',
    caption: 'женщина с пучком',
    kind: 'head',
    file: 'models/model_woman.glb',
    thumb: 'ui/models/model_woman.png',
    // Скульптурный портрет женщины: волосы зачёсаны с пучком, видны лицо, шея и
    // фрагмент плеч. targetHeight 6.4 и offsetY −0.14 ставят глаза на общую линию взгляда.
    targetHeight: 6.4,
    offsetY: -0.14,
    canvasLabel: `Объёмная гипсовая скульптурная голова женщины с зачёсанными вверх волосами и пучком: лицо, шея, плечи; поверхность слегка шероховатая. ${CONTROLS_SUFFIX}`,
    announce: 'Модель: портрет модели, женщина с пучком.',
    cardLabel: 'Портрет модели — женщина с пучком',
  },
  {
    id: 'ilya',
    name: 'Илья',
    caption: 'мужской портрет',
    kind: 'head',
    file: 'models/ilya.glb',
    thumb: 'ui/models/ilya.png',
    // Скульптурный мужской портрет: короткие волосы, лицо, шея и фрагмент плеч.
    // targetHeight 6.4 и offsetY +0.02 ставят глаза на общую линию взгляда.
    targetHeight: 6.4,
    offsetY: 0.02,
    canvasLabel: `Объёмная гипсовая скульптурная голова молодого мужчины с короткими волосами: лицо, шея и фрагмент плеч; поверхность слегка шероховатая. ${CONTROLS_SUFFIX}`,
    announce: 'Модель: Илья, мужской портрет.',
    cardLabel: 'Илья — мужской портрет',
  },
  {
    id: 'cube',
    name: 'Куб',
    caption: 'геометрия',
    kind: 'solid',
    file: null,
    thumb: 'ui/models/cube.png',
    targetHeight: 6,
    offsetY: 0,
    canvasLabel: `Объёмный гипсовый куб: шесть граней, прямые рёбра и вершины. ${CONTROLS_SUFFIX}`,
    announce: 'Модель: куб.',
    cardLabel: 'Куб — простая форма',
  },
  {
    id: 'sphere',
    name: 'Шар',
    caption: 'геометрия',
    kind: 'solid',
    file: null,
    thumb: 'ui/models/sphere.png',
    targetHeight: 7.2,
    offsetY: 0,
    canvasLabel: `Объёмный гипсовый шар с плавным переходом света в тень. ${CONTROLS_SUFFIX}`,
    announce: 'Модель: шар.',
    cardLabel: 'Шар — простая форма',
  },
];

export function isSubjectId(value: unknown): value is SubjectId {
  return typeof value === 'string' && (SUBJECT_IDS as readonly string[]).includes(value);
}

/**
 * Прежние идентификаторы моделей, встречающиеся в сохранённых снимках версии 4.
 * 19.12.2026 (вечер) Афродиту заменили на Фаустину Младшую, а затем по просьбе
 * художника убрали и Фаустину, поставив на её место реальных людей и анатомические
 * головы. Старый снимок с `subject: 'aphrodite'` или `subject: 'faustina'` должен
 * открываться с тем же светом, позой, лампами и кадром, но показывать ближайшую
 * новую женскую голову — «Портрет модели» (женщина с пучком, `model_woman`). Новые
 * снимки сохраняют только актуальные идентификаторы.
 */
export const LEGACY_SUBJECT_ALIASES: Readonly<Record<string, SubjectId>> = {
  aphrodite: 'model_woman',
  faustina: 'model_woman',
};

/**
 * Приводит значение из сохранённого снимка к актуальному идентификатору модели:
 * актуальные id возвращаются как есть, известные прежние — заменяются новыми,
 * всё остальное (включая опечатки, числа и пустые строки) — null.
 */
export function normalizeSubject(value: unknown): SubjectId | null {
  if (isSubjectId(value)) return value;
  if (typeof value === 'string' && Object.prototype.hasOwnProperty.call(LEGACY_SUBJECT_ALIASES, value)) {
    return LEGACY_SUBJECT_ALIASES[value];
  }
  return null;
}

const SUBJECT_BY_ID = new Map<SubjectId, SubjectInfo>(SUBJECTS.map((subject) => [subject.id, subject]));

/** Данные модели по идентификатору; неизвестный идентификатор безопасно даёт обрубовку. */
export function getSubject(id: SubjectId): SubjectInfo {
  return SUBJECT_BY_ID.get(id) ?? (SUBJECT_BY_ID.get(DEFAULT_SUBJECT) as SubjectInfo);
}

/** Полное имя модели для озвучки и сообщений. */
export function subjectTitle(id: SubjectId): string {
  const subject = getSubject(id);
  return `${subject.name} — ${subject.caption}`;
}
