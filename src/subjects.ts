/**
 * Каталог учебных моделей «Студии света» (этап 8: 13 моделей).
 *
 * Чистые данные без Three.js и DOM: их используют состояние сцены, рендерер,
 * интерфейс и юнит-тесты. Порядок совпадает с порядком карточек в панели
 * «Модель»: плоскостная обрубовка, Давид, анатомия женщины, анатомия мужчины,
 * череп, четыре учебных фрагмента (губы, глаз, нос, ухо), яблоко, лимон, куб и
 * шар. По просьбе художника (21–22.12.2026) обрубовка по Гудону заменена на
 * бесплатную Head Planes - Reference, а в линейку добавлены череп, губы, глаз,
 * нос и ухо (см. CREDITS.md). 23.12.2026 гипсовый женский бюст «Гипсовая
 * девушка» убран из линейки; прежний снимок с `female_plaster` открывается как
 * «Анатомия женщины». Прежние снимки с `houdon` открываются с новой обрубовкой.
 *
 * Яблоко и лимон — натюрмортные муляжи (kind 'prop') с оригинальными цветными
 * PBR-материалами исходных GLB (`material: 'original'`): рендерер сохраняет их
 * текстуры, карты нормалей и шероховатости вместо общего гипса. Остальные модели
 * получают общий матовый гипс. Губы, глаз, нос и ухо — учебные фрагменты (kind
 * 'fragment'). Куб и шар строятся в коде, все остальные виды идут путём GLB.
 *
 * `targetHeight` и `offsetY` — параметры приведения к общему кадру в условных
 * единицах сцены. Полные головы приведены к сопоставимому размеру; положение
 * подобрано по контрольным кадрам 820×1180 и укладывается в границы силуэта
 * SILHOUETTE_TOP 4.6 / SILHOUETTE_BOTTOM −4.39 из src/main.ts.
 */

export const SUBJECT_IDS = [
  'head_structure',
  'david',
  'female_anatomy',
  'male_anatomy',
  'skull',
  'lips',
  'eye',
  'nose',
  'ear',
  'apple',
  'lemon',
  'cube',
  'sphere',
] as const;

export type SubjectId = (typeof SUBJECT_IDS)[number];

export const DEFAULT_SUBJECT: SubjectId = 'head_structure';

export type SubjectKind = 'head' | 'fragment' | 'prop' | 'solid';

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
  /**
   * `original` — сохранить цветные PBR-материалы, текстуры и карты нормалей GLB
   * (оригинальный вид яблока и лимона). Не задано — общий матовый гипс.
   */
  material?: 'original';
}

const CONTROLS_SUFFIX =
  'Одним пальцем поверните модель, двумя пальцами переместите кадр, сведением и разведением пальцев измените масштаб. На компьютере: правая кнопка мыши или пробел с левой кнопкой перемещают кадр, колесо мыши меняет масштаб.';

export const SUBJECTS: readonly SubjectInfo[] = [
  {
    id: 'head_structure',
    name: 'Обрубовка',
    caption: 'плоскостная голова',
    kind: 'head',
    file: 'models/head_structure.glb',
    thumb: 'ui/models/head_structure.png',
    // Полная замена прежней обрубовки по Гудону. Модель уже и легче по силуэту, поэтому
    // targetHeight 7.8 (габарит 7.8, offsetY −0.43): верх 3.47, низ −4.33 — в пределах
    // SILHOUETTE_TOP 4.6 / SILHOUETTE_BOTTOM −4.39; по контрольным кадрам 820×1180
    // силуэт занимает ≈31 % ширины экрана в портрете и ≈21 % в альбоме.
    targetHeight: 7.8,
    offsetY: -0.43,
    canvasLabel: `Объёмная гипсовая плоскостная обрубовка: голова с крупными гранями лба, бровных дуг, скул, носа, губ и подбородка, с шеей и основанием. ${CONTROLS_SUFFIX}`,
    announce: 'Модель: обрубовка, плоскостная голова.',
    cardLabel: 'Обрубовка — плоскостная голова',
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
    // targetHeight 6.4 и offsetY −0.46 ставят линию сомкнутых век на общую линию взгляда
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
    id: 'skull',
    name: 'Череп',
    caption: 'анатомия',
    kind: 'head',
    file: 'models/skull.glb',
    thumb: 'ui/models/skull.png',
    // Отдельный учебный череп (Human Male Skull). Ставим его по центру той же
    // зоны, что и другие головы (targetHeight 6.4, offsetY −0.42).
    targetHeight: 6.4,
    offsetY: -0.42,
    canvasLabel: `Объёмный гипсовый человеческий череп: мозговая коробка, глазницы, носовая полость, скулы, верхняя и нижняя челюсти с зубами. ${CONTROLS_SUFFIX}`,
    announce: 'Модель: череп, анатомия.',
    cardLabel: 'Череп — анатомия',
  },
  {
    id: 'lips',
    name: 'Губы',
    caption: 'фрагмент',
    kind: 'fragment',
    file: 'models/lips.glb',
    thumb: 'ui/models/lips.png',
    // Учебная плита с губами (Lips): отдельный фрагмент для светотеневых этюдов.
    targetHeight: 5,
    offsetY: 0,
    canvasLabel: `Объёмный гипсовый учебный фрагмент губ на прямоугольной плите: верхняя и нижняя губы, уголки рта и складки кожи вокруг. ${CONTROLS_SUFFIX}`,
    announce: 'Модель: губы, учебный фрагмент.',
    cardLabel: 'Губы — фрагмент',
  },
  {
    id: 'eye',
    name: 'Глаз',
    caption: 'фрагмент',
    kind: 'fragment',
    file: 'models/eye.glb',
    thumb: 'ui/models/eye.png',
    // Учебный фрагмент глаза с веками и бровью (Anatomy Study - EYES!).
    targetHeight: 4.8,
    offsetY: 0,
    canvasLabel: `Объёмный гипсовый учебный фрагмент глаза: глазное яблоко, веки, бровь и прилегающие участки лица на прямоугольной основе. ${CONTROLS_SUFFIX}`,
    announce: 'Модель: глаз, учебный фрагмент.',
    cardLabel: 'Глаз — фрагмент',
  },
  {
    id: 'nose',
    name: 'Нос',
    caption: 'фрагмент лица',
    kind: 'fragment',
    file: 'models/nose.glb',
    thumb: 'ui/models/nose.png',
    // Учебный фрагмент лица с носом и закрытыми глазами (Nose practice sketch sculpt).
    targetHeight: 4.6,
    offsetY: 0,
    canvasLabel: `Объёмный гипсовый учебный фрагмент лица с носом: закрытые глаза, переносица, крылья носа, щёки и верхняя губа. ${CONTROLS_SUFFIX}`,
    announce: 'Модель: нос, фрагмент лица.',
    cardLabel: 'Нос — фрагмент лица',
  },
  {
    id: 'ear',
    name: 'Ухо',
    caption: 'рельеф',
    kind: 'fragment',
    file: 'models/ear.glb',
    thumb: 'ui/models/ear.png',
    // Учебный рельеф уха на овальной основе (Ear Sculpt).
    targetHeight: 5,
    offsetY: 0,
    canvasLabel: `Объёмный гипсовый учебный рельеф уха на овальном медальоне: завиток, противозавиток, козелок, слуховой проход и мочка. ${CONTROLS_SUFFIX}`,
    announce: 'Модель: ухо, учебный рельеф.',
    cardLabel: 'Ухо — рельеф',
  },
  {
    id: 'apple',
    name: 'Яблоко',
    caption: 'натюрморт',
    kind: 'prop',
    file: 'models/apple.glb',
    thumb: 'ui/models/apple.png',
    material: 'original',
    // Натюрмортный муляж (как у куба): высота 6.0, центр в offsetY 0.
    targetHeight: 6,
    offsetY: 0,
    canvasLabel: `Объёмное цветное яблоко с оригинальными материалами исходной модели: золотисто-красная кожура, фактура, плодоножка и естественные блики. ${CONTROLS_SUFFIX}`,
    announce: 'Модель: яблоко, оригинальный цвет.',
    cardLabel: 'Яблоко — натюрморт',
  },
  {
    id: 'lemon',
    name: 'Лимон',
    caption: 'натюрморт',
    kind: 'prop',
    file: 'models/lemon.glb',
    thumb: 'ui/models/lemon.png',
    material: 'original',
    // Натюрмортный муляж (как у куба): высота 6.0, центр в offsetY 0.
    targetHeight: 6,
    offsetY: 0,
    canvasLabel: `Объёмный цветной лимон с оригинальными материалами исходной модели: жёлтая бугристая кожура, полюса плода и мягкие блики. ${CONTROLS_SUFFIX}`,
    announce: 'Модель: лимон, оригинальный цвет.',
    cardLabel: 'Лимон — натюрморт',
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
 * Афродиту и Фаустину Младшую в декабре 2026 года убрали из линейки, а 21.12.2026
 * по просьбе художника убрали и «Портрет модели» (женщина с пучком, `model_woman`)
 * с «Ильёй» (`ilya`). Старый снимок с `aphrodite`, `faustina` или `model_woman`
 * открывается с тем же светом, позой, лампами и кадром, но показывает ближайшую
 * оставшуюся голову — «Анатомия женщины» (`female_anatomy`); `ilya` — «Анатомия
 * мужчины» (`male_anatomy`). 22.12.2026 обрубовка по Гудону (`houdon`) заменена
 * на плоскостную обрубовку (`head_structure`): старые снимки с `houdon`
 * открываются с новым содержимым того же слота, сохраняя свет, ракурс и лампы.
 * Новые снимки сохраняют только актуальные идентификаторы: isSubjectId и
 * withSubject удалённые id не принимают.
 * 23.12.2026 по просьбе художника из линейки убран гипсовый женский бюст
 * (`female_plaster`): такие снимки открываются с «Анатомией женщины».
 */
export const LEGACY_SUBJECT_ALIASES: Readonly<Record<string, SubjectId>> = {
  houdon: 'head_structure',
  aphrodite: 'female_anatomy',
  faustina: 'female_anatomy',
  model_woman: 'female_anatomy',
  female_plaster: 'female_anatomy',
  ilya: 'male_anatomy',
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
