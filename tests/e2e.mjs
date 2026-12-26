/**
 * Сквозная проверка этапов 1–6 и версии 6 «Студия света» на production-сборке.
 *
 * Запуск:  node tests/e2e.mjs   (или pnpm run test:e2e)
 * Адрес:   BASE_URL, по умолчанию http://192.168.2.121:4173/ (LAN-адрес компьютера).
 * Браузер: установленный Microsoft Edge (headless), WebGL через SwiftShader.
 *
 * Этапы 1–4 (разделы 1–14, сохранены): первый экран, панель света, сохранение
 * сцены, подсказка первого поворота, жесты, колесо, светотени и кадрирование,
 * отмена последнего изменения, «Для рисования», узкое окно, текст 200%, снимок
 * «В Фото» и запасной путь в «Файлы», приближение/перемещение кадра, вторая
 * независимая лампа. Пиксельные метрики считаются по PNG через ImageBitmap и
 * 2D canvas.
 *
 * Этап 5 (волосы) ОТМЕНЁН этапом 6: причёска, переключатель «Волосы» и
 * hairVisible удалены из кода и сборки. Прежние проверки волос — в архиве
 * пятого этапа (tests-artifacts, файлы с префиксом stage5).
 *
 * Этап 6 (раздел 15): вместо бюста Вашингтона — шесть моделей: обрубовка по
 * Гудону (по умолчанию), голова Давида, анатомия женщины, анатомия мужчины,
 * куб и шар. Панель «Модель» с шестью карточками (role=group, aria-pressed,
 * зоны ≥44×44): выбор мышью, пальцем и клавиатурой, один шаг отмены, reload,
 * «Для рисования», «В Фото», раскладки 820×1180 / 1180×820 / 540×900 и текст
 * 200%. Состояние версии 4: поле subject, миграции v1/v2/v3→v4 с сохранением
 * света/позы/кадра/ламп и отбрасыванием hairVisible. Старые GLB (Вашингтон,
 * причёска, Афродита, Фаустина) — 404.
 * 19.12.2026 (вечер, fix2): Афродита заменена на Фаустину Младшую.
 * 19.12.2026 (вечер, fix4): Фаустина убрана; по решению художника — Гудон, Давид,
 * анатомия женщины, анатомия мужчины, портрет модели (женщина с пучком), Илья, куб, шар.
 * 21.12.2026 (по просьбе художника): «Портрет модели» (женщина с пучком, model_woman)
 * и «Илья» (ilya) убраны из линейки, public, dist, UI и состояния. Прежние subject
 * 'aphrodite', 'faustina' и 'model_woman' читаются как female_anatomy, 'ilya' — как
 * male_anatomy (пиксельно тот же кадр, что и у явного актуального id), новые снимки
 * сохраняют только актуальные id; файлы всех удалённых моделей — 404.
 * 21.12.2026 (вечер): в линейку добавлены натюрмортные муляжи «Яблоко» и «Лимон»
 * (kind 'prop', models/apple.glb и models/lemon.glb); обрубовка по Гудону остаётся
 * прежней и по умолчанию — замена на Advanced Head Structure не поставлена, как и
 * остальные Store-модели из задания (аккаунт художника не имеет прав на их скачивание).
 * 22.12.2026 (этап 7, актуальное состояние): обрубовка по Гудону заменена бесплатной
 * «Head Planes - Reference» (`head_structure`, по умолчанию); добавлены бесплатные
 * `skull` (Human Male Skull), `female_plaster` (Femal-plaster-head v2) и учебные фрагменты
 * `lips`, `eye`, `nose`, `ear` (kind 'fragment'). В линейке 14 моделей (12 GLB + куб и шар),
 * 14 карточек и 76 элементов управления; старая обрубовка удалена из public/dist (в архиве
 * tests-artifacts/models-refresh.zip), снимок с `subject: 'houdon'` открывается как
 * `head_structure` (алиас). FACE_BOXES перезамерены по новой модели; панель «Модель» с
 * 14 карточками прокручивается по вертикали (проверено в разделах 15 и 17).
 *
 * Версия 6 (объединение изменений 21.12.2026): три независимых источника света
 * (вторая и третья лампы добавляются по очереди, у обеих есть удаление),
 * произвольный RGB-цвет (`#rrggbb` + HEX-подпись), тип света и насадка у каждой
 * лампы; библиотека фонов, плоскостей и постаментов (9/8/3) с палитрами, своим
 * цветом и PBR-фактурами, панель «Сцена» с вкладками «Модель/Фон/Поверхность».
 * STATE_VERSION=6: снимки v1–v4 и обеих несовместимых веток v5 переводятся в
 * единый формат v6 (у старых ламп появляются type=window/modifier=none и
 * thirdLight=null, у снимка ветки света — пустые фон и поверхность). В разметке
 * 76 элементов управления (пять верхних кнопок, «Готово», три вкладки, 14 карточек моделей,
 * 10 фонов, 12 поверхностей, две плитки/три лампы, пикеры, ползунки, списки, схема, кнопки
 * запасного окна и пять форматов снимка); панель света сохраняет размеры 292/376/332 px и
 * прокручивается внутри по вертикали.
 *
 * Этап 19 (телефоны, раздел 19): портрет шириной ≤480 px и короткий альбом
 * (высота ≤500 px, соотношение сторон ≥1.6, ширина ≤960 px — 1180×430 и
 * 1920×500 остаются настольными). Телефон получает data-phone="true":
 * нижняя панель света на портрете — одной колонкой (высота
 * min(340, floor((h−36)×0.38)) px), боковая колонка в альбоме — 300 px,
 * компактные верхние кнопки (≥44×44, один-два ряда). Проверяются 390×844,
 * 844×390, 360×800 и 360×800 с текстом 200%: зазоры до головы и панелей,
 * отсутствие горизонтальной прокрутки, касания ≥44×44, диалоги «В Фото» и
 * запасного «Файлов», режим «Для рисования», скриншоты stage19-*.png.
 * 24.12.2026 (ишак #5): подсказка первого запуска переносится внутри
 * свободной области слева от боковой панели (.hint: white-space normal,
 * max-width с вычетом var(--reserve-right)). Дополнительно проверяются
 * 568×320, 640×360, 480×300 и с текстом 200% — 844×390, 740×360, 568×320:
 * подсказка целиком на экране, её центр — в свободной области, верхние
 * кнопки не перекрыты; скриншоты stage19-issue5-*.png.
 * 24.12.2026 (fix #4): при тексте 200% на 320×568 и 568×320 диалоги «Формат
 * снимка» и «Не удалось сохранить…» выше экрана и прокручиваются. Проверяется,
 * что оба открываются с начала (scrollTop=0, заголовок целиком в экране),
 * заголовок закреплён (position: sticky, непрозрачный фон) и остаётся в экране
 * при прокрутке, а все кнопки достижимы прокруткой и имеют зону ≥44×44.
 * Issue #2 (короткие телефоны с текстом 200%): 844×390, 740×360, 568×320
 * (боковая панель) и 320×568 (нижняя): вкладки «Сцены» — одна строка с
 * горизонтальной прокруткой, шапка ≤60% высоты панели, под ней остаётся
 * видимая область содержимого, каждая вкладка нажимается и переключает
 * aria-selected (запись text_200_short).
 *
 * Ишак #6 (раздел 20): синхронизация сцены между вкладками через событие
 * `storage`. Три страницы одного контекста Playwright (общий localStorage, как
 * у вкладок одного профиля): A выбирает «Яблоко» и фон «Бумага», простаивающая
 * B узнаёт об этом без перезагрузки, поворачивает модель и сохраняет — яблоко и
 * бумага не затираются; новая вкладка C открывается с яблоком, бумагой и новым
 * ракурсом; A после этого по-прежнему показывает яблоко с бумагой.
 *
 * Ишак 3 (24.12.2026, раздел 21): пока выбранная модель грузится, «Для рисования»
 * и «В Фото» недоступны (disabled + aria-disabled) и не реагируют на касания;
 * после загрузки Давида «Для рисования» открывает кадр с Давидом, «В Фото» 1:1
 * (меню «Поделиться» и запасные «Файлы») отдаёт PNG 2360×2360 с Давидом, а отмена
 * выбора черепа во время загрузки скрывает «Загружаем модель…», разблокирует
 * кнопки и оставляет Давида.
 *
 * Этап 22 (25.12.2026, раздел 22): режим «Анализ» — седьмая кнопка верхней
 * строки (шестая в порядке Tab после «Для рисования»), панель с 7 режимами,
 * границей света и тени (только «2 тона»), прищуром, зеркалом и сбросом.
 * Пиксельные проверки PNG-кадров (desktop-профиль 820×1180, DPR 2): «Ч/Б» —
 * R=G=B; «2 тона» — ровно 0/255 и включительная граница 50% (сверка с Ч/Б);
 * N тонов — палитра k·255/(N−1) и все N ступеней на тёмном фоне; прищур —
 * падение разброса яркости при сохранении альфы; зеркало — совпадение с
 * перевёрнутым исходным; оригинал/сброс — 0 отличий пиксельно; история
 * (один шаг на перетаскивание), сохранение/reload, миграция v6→v7,
 * синхронизация вкладок, «В Фото» с активным анализом, iPad-касания и
 * визуальная матрица 11 размеров × 4 режима (44 снимка stage22-analysis-*.png).
 * Для точных пиксельных проверок у withSession появился desktop-профиль
 * (без hasTouch/isMobile); анализатор дополнен analysisStats,
 * analysisMirrorDiff, analysisBoundary, photoToneStats.
 */

import { chromium } from 'playwright-core';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'tests-artifacts');
const EDGE = process.env.EDGE_PATH || 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const BASE_URL = (process.env.BASE_URL || 'http://192.168.2.121:4173/').replace(/\/?$/, '/');
const KEY = 'studio-sveta.scene.v1';
const DPR = 2;
/**
 * Полноразмерные головы актуальной линейки этапа 7 (22.12.2026: Houdon заменён
 * плоскостной обрубовкой Head Planes - Reference, добавлены череп Human Male
 * Skull и гипсовый бюст Femal-plaster-head v2) — полные сетки: файл, SHA-256,
 * размер в байтах, число треугольников и вершин, разрядность индексов
 * (фактические public/models). HEAD_MODELS[0] — модель по умолчанию.
 */
const HEAD_MODELS = [
  { id: 'head_structure', file: 'models/head_structure.glb', sha256: '8B86F90573162E47E4E6BAF3800D6597FB74C13606123AB8778637A24949B943', bytes: 7181200, triangles: 294268, vertices: 152017, indexType: 5125 },
  { id: 'david', file: 'models/david_head.glb', sha256: '2A665A1CEA8C4A9CA49F2C0FB1D9C02D46F72F10459999005BBA5C9EAA658316', bytes: 1801292, triangles: 100000, vertices: 49996, indexType: 5123 },
  { id: 'female_anatomy', file: 'models/female_anatomy.glb', sha256: 'A44334C2F534945A588C903867A001899D8A08BC13D58B258A1B8F5EC0A1102F', bytes: 22460564, triangles: 935804, vertices: 467904, indexType: 5125 },
  { id: 'male_anatomy', file: 'models/male_anatomy.glb', sha256: '710DC13075CC79393FC68AEC52953D5F5029F353D59329F1C3773667532C1179', bytes: 54361428, triangles: 2264768, vertices: 1132624, indexType: 5125 },
  { id: 'skull', file: 'models/skull.glb', sha256: '2F37A0F567B88484B1FE6C1957AB7C959B85FA7B61F789235D98F65596045462', bytes: 3286952, triangles: 136712, vertices: 68537, indexType: 5125 },
];
/**
 * Приложению не нужен бюджет 60 000 треугольников: художник забраковал
 * упрощённые головы. Проверяется, что детализация не деградировала: каждая
 * полноразмерная голова — не меньше 90 000 треугольников, а сумма по шести
 * головам равна 3 931 527 (294 268 + 100 000 + 935 804 + 2 264 768 + 136 712 +
 * 199 975). Полные сетки занимают ~113,8 МБ GLB; в памяти GPU одновременно
 * остаётся только активная модель (кэш на одну модель в src/renderer.ts).
 */
const MIN_HEAD_TRIANGLES = 90000;
const TOTAL_HEAD_TRIANGLES = 3731552;
/**
 * Учебные фрагменты лица (kind 'fragment') — добавлены 22.12.2026 по выбору
 * художника: губы (плита-этюд), глаз, нос (фрагмент лица), ухо (рельеф).
 * У каждой модели свой порог детализации (minTriangles = фактическое число
 * треугольников исходного GLB: без упрощения). Все индексы Uint32 (вершин > 65535).
 */
const FRAGMENT_MODELS = [
  { id: 'lips', file: 'models/lips.glb', sha256: 'ED106CAED656CFAB291F2A20EF127921F6ED4C7783A00B0C91B36CD3A0B0AB84', bytes: 8040596, triangles: 333824, vertices: 168050, indexType: 5125, minTriangles: 333824 },
  { id: 'eye', file: 'models/eye.glb', sha256: 'EDD8549A5890C7B249BE024DDE23C07AB8F632EBBF5598E5DA102657DED86792', bytes: 12039176, triangles: 495796, vertices: 253667, indexType: 5125, minTriangles: 495796 },
  { id: 'nose', file: 'models/nose.glb', sha256: '06C88CB45034F9B76D7CDA3B737FA2FB9D72336B029C3723FBF454697520106B', bytes: 8801204, triangles: 144612, vertices: 294345, indexType: 5125, minTriangles: 144612 },
  { id: 'ear', file: 'models/ear.glb', sha256: '946452C4FF92FA9D07577702B631F007F490253C5CCEB41ECFAA1A4E4092447B', bytes: 12664016, triangles: 337138, vertices: 359034, indexType: 5125, minTriangles: 337138 },
];
/**
 * Предметы натюрморта (kind 'prop') — доставленные и подготовленные 21.12.2026 модели:
 * яблоко (фотоскан, 99 994 треугольника, 49 995 вершин после сварки UV-швов) и лимон
 * (низкополигональная модель, 723 треугольника, 362 вершины). У каждой модели свой
 * порог детализации: единый MIN_HEAD_TRIANGLES = 90 000 для лимона неприменим.
 * Индексы обеих — Uint16 (5123); SHA-256 и байты — фактические public/models.
 */
const PROP_MODELS = [
  { id: 'apple', file: 'models/apple.glb', sha256: '3CB906F82062125B562E5D72D8A92BE646C1B08B26EE5EA5A1A715C8E707D983', bytes: 6762340, triangles: 99994, vertices: 55252, indexType: 5125, minTriangles: 99994 },
  { id: 'lemon', file: 'models/lemon.glb', sha256: 'C4D37A8A42CAA22708DB3BD1F3281C80A059E73AEDA400C2382422229E22521E', bytes: 3737180, triangles: 48512, vertices: 24495, indexType: 5123, minTriangles: 48512 },
];
/** Модель по умолчанию — плоскостная обрубовка Head Planes - Reference (заменила Гудона 22.12.2026). */
const MODEL_FILE = HEAD_MODELS[0].file;
const MODEL_SHA = HEAD_MODELS[0].sha256;
const MODEL_SIZE = HEAD_MODELS[0].bytes;
/** Файлов, удалённых на этапе 6 (Вашингтон, причёска и ещё более ранние головы), в сборке быть не должно. */
const REMOVED_MODELS = [
  'models/washington_bust.glb',
  'models/bob_bangs_hair.glb',
  'models/marble_bust_01.glb',
  'models/LeePerrySmith.glb',
  // Афродита и Фаустина убраны по решению художника (19.12.2026, вечер, fix2/fix4).
  'models/aphrodite_head.glb',
  'ui/models/aphrodite.png',
  'models/faustina_head.glb',
  'ui/models/faustina.png',
  'ui/models/faustina.jpg',
  // «Портрет модели» (женщина с пучком) и «Илья» убраны по просьбе художника 21.12.2026.
  'models/model_woman.glb',
  'models/ilya.glb',
  'ui/models/model_woman.png',
  'ui/models/ilya.png',
  // Обрубовка по Гудону заменена 22.12.2026 на Head Planes - Reference (файлы удалены из public/dist).
  'models/houdon_blockin.glb',
  'ui/models/houdon.png',
  // Гипсовый женский бюст убран 23.12.2026; файлы остались в архиве stage8-assets.zip.
  'models/female_plaster.glb',
  'ui/models/female_plaster.png',
];
/** Миниатюры четырнадцати карточек панели «Модель». */
const SUBJECT_THUMBS = ['ui/models/head_structure.png', 'ui/models/david.png', 'ui/models/female_anatomy.png', 'ui/models/male_anatomy.png', 'ui/models/skull.png', 'ui/models/lips.png', 'ui/models/eye.png', 'ui/models/nose.png', 'ui/models/ear.png', 'ui/models/apple.png', 'ui/models/lemon.png', 'ui/models/cube.png', 'ui/models/sphere.png'];
/** Идентификаторы карточек в порядке разметки. */
const SUBJECT_IDS = ['head_structure', 'david', 'female_anatomy', 'male_anatomy', 'skull', 'lips', 'eye', 'nose', 'ear', 'apple', 'lemon', 'cube', 'sphere'];
/** Облегчённый сенсорный профиль (pointer: coarse в мобильном контексте Playwright). */
const TOUCH_DPR = 1.5;
const PORTRAIT = { width: 820, height: 1180 };
const LANDSCAPE = { width: 1180, height: 820 };
const NARROW = { width: 540, height: 900 };
/** Телефоны (этап 19): портрет, короткий альбом и малый портрет. */
const PHONE_PORTRAIT = { width: 390, height: 844 };
const PHONE_LANDSCAPE = { width: 844, height: 390 };
const PHONE_SMALL = { width: 360, height: 800 };
/** Узкие телефоны ишью #4 (текст 200%): портрет 320×568 и короткий альбом 568×320. */
const PHONE_TINY = { width: 320, height: 568 };
const PHONE_TINY_SIDE = { width: 568, height: 320 };
/** Для отладки: E2E_SOFT=1 печатает все проваленные проверки и продолжает прогон. */
const SOFT_CHECKS = process.env.E2E_SOFT === '1';
const failedChecks = [];

const DEFAULT_ANALYSIS = { mode: 'original', threshold: 50, squint: 0, mirrored: false };
const DEFAULT_COMPOSITION = { guide: 'none', frame: 'free', silhouette: false };

const DEFAULT_STATE = {
  version: 8,
  yaw: 26,
  pitch: -3,
  zoom: 1,
  panX: 0,
  panY: 0,
  azimuth: 322,
  elevation: 36,
  primaryLight: { enabled: true, intensity: 100, color: 'white', type: 'sun', modifier: 'softbox' },
  secondLight: null,
  thirdLight: null,
  subject: 'head_structure',
  backdrop: null,
  surface: null,
  hasRotated: false,
  analysis: DEFAULT_ANALYSIS,
  composition: DEFAULT_COMPOSITION,
};

/** Вторая лампа по умолчанию (как SECOND_LIGHT_DEFAULTS в src/state.ts). */
const SECOND_LIGHT_DEFAULT = {
  enabled: true,
  intensity: 65,
  color: 'cool',
  azimuth: 120,
  elevation: 24,
  type: 'sun',
  modifier: 'none',
};

/** Третья лампа по умолчанию (как THIRD_LIGHT_DEFAULTS в src/state.ts). */
const THIRD_LIGHT_DEFAULT = {
  enabled: true,
  intensity: 40,
  color: 'warm',
  azimuth: 240,
  elevation: 8,
  type: 'sun',
  modifier: 'none',
};

function withPrimaryLight(patch = {}) {
  return { ...DEFAULT_STATE, primaryLight: { ...DEFAULT_STATE.primaryLight, ...patch } };
}

function withSecondLight(patch = {}) {
  return {
    ...DEFAULT_STATE,
    secondLight: { ...SECOND_LIGHT_DEFAULT, ...patch },
  };
}

function withThirdLight(patch = {}) {
  return {
    ...DEFAULT_STATE,
    thirdLight: { ...THIRD_LIGHT_DEFAULT, ...patch },
  };
}

/** Сравнение JSON без зависимости от порядка ключей (для плоских объектов состояния). */
function stableJson(value) {
  return JSON.stringify(value, (_key, item) =>
    item && typeof item === 'object' && !Array.isArray(item)
      ? Object.fromEntries(Object.entries(item).sort(([a], [b]) => a.localeCompare(b)))
      : item,
  );
}

// Области на лице модели по умолчанию — плоскостной обрубовки Head Planes - Reference
// (CSS-пиксели портретного окна 820×1180, анфас, масштаб 1). Перезамерены 22.12.2026
// по фактическим кадрам этапа 7 (stage6-05-front-left/06-right/07-high/08-low и
// контрольному mid): щёки у носа (слева/справа), веки под бровями, шея под подбородком.
// Проверки света раздела 4 с новыми зонами проходят с запасом (разница у носа ≈95–110,
// подбровные зоны ≈120–126, подбородок ≈147).
const FACE_BOXES = {
  noseShadowRight: [426, 422, 454, 458],
  noseShadowLeft: [366, 422, 394, 458],
  underBrowLeft: [340, 354, 364, 370],
  underBrowRight: [456, 354, 480, 370],
  underChinNeck: [388, 530, 448, 578],
  upperNeck: [388, 530, 448, 560],
};

// Снимок «только сцена»: фон и весь интерфейс становятся прозрачными. Именно
// opacity:0, а не display:none — иначе браузер снял бы фокус с кнопки, и
// последующие клавиатурные проверки (Space на «Вернуться» и т. п.) вели бы себя
// иначе, чем в настоящем интерфейсе.
const SCENE_ONLY_CSS =
  'html,body,#app{background:transparent !important}' +
  // transition:none нужен, чтобы подсказка с transition по opacity скрылась мгновенно (без
  // полупрозрачного хвоста в кадре). animation при этом не трогаем: сброс animation перезапустил
  // бы panel-in после снятия стиля, и панель на мгновение стала бы невидимой для проверок.
  ' .top-controls,.drawing-layer,.light-panel,.model-panel,.analysis-panel,.hint,.loading,.fatal,.toast,.save-notice,.save-fallback,.photo-format,.sr-only,.composition-overlay{opacity:0 !important;pointer-events:none !important;transition:none !important}' +
  ' .save-fallback::backdrop,.photo-format::backdrop{display:none !important}';

/** Тот же экран, но без кнопок, панелей, подсказок и сообщений: чистый фон + сцена. */
const CLEAN_PAGE_CSS =
  '.top-controls,.drawing-layer,.light-panel,.model-panel,.analysis-panel,.hint,.loading,.fatal,.toast,.save-notice,.save-fallback,.photo-format,.sr-only,.composition-overlay{opacity:0 !important;pointer-events:none !important;transition:none !important}' +
  ' .save-fallback::backdrop,.photo-format::backdrop{display:none !important}';

const metrics = {
  startedAt: new Date().toISOString(),
  baseUrl: BASE_URL,
  browser: null,
  checks: 0,
  sections: {},
  artifacts: {},
};

let checks = 0;
let browser = null;
let analyzer = null;

function log(section, text) {
  console.log(`[${section}] ${text}`);
}

function record(section, key, value) {
  metrics.sections[section] ??= {};
  metrics.sections[section][key] = value;
}

function check(condition, message, details) {
  checks += 1;
  metrics.checks = checks;
  if (!condition) {
    const suffix = details === undefined ? '' : `\n  Детали: ${JSON.stringify(details)}`;
    if (SOFT_CHECKS) {
      failedChecks.push(`${message}${suffix}`);
      console.log(`[SOFT FAIL] ${message}${suffix}`);
      return;
    }
    throw new Error(`ПРОВЕРКА НЕ ПРОЙДЕНА: ${message}${suffix}`);
  }
}

function near(actual, expected, tolerance = 0.05) {
  return typeof actual === 'number' && Number.isFinite(actual) && Math.abs(actual - expected) <= tolerance;
}

function assertNear(actual, expected, tolerance, message) {
  check(near(actual, expected, tolerance), message, { actual, expected, tolerance });
}

function round(value, digits = 2) {
  return typeof value === 'number' ? Number(value.toFixed(digits)) : value;
}

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/* ------------------------------------------------------------------ */
/* Цвет и контраст                                                     */
/* ------------------------------------------------------------------ */

function parseRgb(text) {
  const m = String(text).match(/rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)/);
  if (!m) throw new Error(`Не разобран цвет: ${text}`);
  return [Number(m[1]), Number(m[2]), Number(m[3])];
}

function linearChannel(value) {
  const c = value / 255;
  return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

function relativeLuminance([r, g, b]) {
  return 0.2126 * linearChannel(r) + 0.7152 * linearChannel(g) + 0.0722 * linearChannel(b);
}

function contrastRatio(rgbA, rgbB) {
  const a = relativeLuminance(rgbA);
  const b = relativeLuminance(rgbB);
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

function composite(fg, alpha, bg) {
  return fg.map((value, index) => Math.round(value * alpha + bg[index] * (1 - alpha)));
}

/* ------------------------------------------------------------------ */
/* Анализ PNG в браузере: ImageBitmap + 2D canvas, без новых библиотек  */
/* ------------------------------------------------------------------ */

async function createAnalyzer() {
  analyzer = await browser.newPage();
  await analyzer.goto('about:blank');
  await analyzer.evaluate(() => {
    const decode = async (b64) => {
      const bin = atob(b64);
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i += 1) bytes[i] = bin.charCodeAt(i);
      const bmp = await createImageBitmap(new Blob([bytes], { type: 'image/png' }));
      const canvas = new OffscreenCanvas(bmp.width, bmp.height);
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      ctx.drawImage(bmp, 0, 0);
      const image = ctx.getImageData(0, 0, bmp.width, bmp.height);
      const width = bmp.width;
      const height = bmp.height;
      bmp.close();
      return { width, height, data: image.data };
    };
    const lum = (d, p) => 0.2126 * d[p] + 0.7152 * d[p + 1] + 0.0722 * d[p + 2];
    const toCssRect = (rect, sx, sy) => [
      Math.round(rect[0] * sx),
      Math.round(rect[1] * sy),
      Math.round(rect[2] * sx),
      Math.round(rect[3] * sy),
    ];
    const boxStats = (img, boxes, sx, sy) => {
      const { width, height, data } = img;
      const result = {};
      for (const [name, rect] of Object.entries(boxes)) {
        const [x0, y0, x1, y1] = toCssRect(rect, sx, sy);
        let sum = 0;
        let sum2 = 0;
        let count = 0;
        for (let y = Math.max(0, y0); y < Math.min(height, y1); y += 1) {
          for (let x = Math.max(0, x0); x < Math.min(width, x1); x += 1) {
            const p = (y * width + x) * 4;
            if (data[p + 3] < 250) continue;
            const l = lum(data, p);
            sum += l;
            sum2 += l * l;
            count += 1;
          }
        }
        const mean = count ? sum / count : 0;
        result[name] = {
          mean: +mean.toFixed(2),
          sd: count ? +Math.sqrt(Math.max(0, sum2 / count - mean * mean)).toFixed(2) : 0,
          count,
        };
      }
      return result;
    };

    window.__e2e = {
      decode,
      boxStats,
      /** Непрозрачный снимок: размеры, альфа-канал и общая яркость. */
      async opaque(b64) {
        const img = await decode(b64);
        const { width, height, data } = img;
        let nonOpaque = 0;
        let sum = 0;
        let sum2 = 0;
        let minL = 255;
        let maxL = 0;
        for (let p = 0; p < data.length; p += 4) {
          if (data[p + 3] !== 255) nonOpaque += 1;
          const l = lum(data, p);
          sum += l;
          sum2 += l * l;
          if (l < minL) minL = l;
          if (l > maxL) maxL = l;
        }
        const pixels = width * height;
        const mean = sum / pixels;
        return {
          width,
          height,
          pixels,
          nonOpaque,
          meanLuma: +mean.toFixed(2),
          sdLuma: +Math.sqrt(Math.max(0, sum2 / pixels - mean * mean)).toFixed(2),
          minLuma: +minL.toFixed(1),
          maxLuma: +maxL.toFixed(1),
        };
      },
      /** RGBA одного физического пикселя (координаты CSS-пикселя умножаются на масштаб PNG). */
      async pixel(b64, cssX, cssY, cssW, cssH) {
        const img = await decode(b64);
        const x = Math.min(img.width - 1, Math.max(0, Math.round((cssX * img.width) / cssW)));
        const y = Math.min(img.height - 1, Math.max(0, Math.round((cssY * img.height) / cssH)));
        const p = (y * img.width + x) * 4;
        return { x, y, rgba: Array.from(img.data.slice(p, p + 4)) };
      },
      /** Яркостная статистика в областях лица для непрозрачного PNG. */
      async opaqueRegions(b64, cssW, cssH, boxes) {
        const img = await decode(b64);
        return boxStats(img, boxes, img.width / cssW, img.height / cssH);
      },
      /**
       * Сравнивает экспортированный PNG с областью скриншота страницы: обе
       * картинки приводятся к общему размеру targetWidth×targetHeight
       * высококачественным ресайзом, затем считаются отличия каналов RGB.
       * Так проверяется, что «В Фото» отдаёт ровно ту композицию, что в рамке.
       * Допуски не «идеальный ноль»: растеризация WebGL на экране (DPR 2 +
       * MSAA сенсорного профиля) и экспорт в собственном разрешении PNG идут
       * разными путями, а CSS-градиент фона и 2D-градиент холста считаются
       * разными движками; общий ресайз сглаживает субпиксельные края.
       */
      async compareRegion(a64, shot64, opts) {
        const exp = await decode(a64);
        const shot = await decode(shot64);
        const tw = opts.targetWidth;
        const th = opts.targetHeight;
        const expCanvas = new OffscreenCanvas(exp.width, exp.height);
        expCanvas.getContext('2d').putImageData(new ImageData(exp.data, exp.width, exp.height), 0, 0);
        const shotCanvas = new OffscreenCanvas(shot.width, shot.height);
        shotCanvas.getContext('2d').putImageData(new ImageData(shot.data, shot.width, shot.height), 0, 0);
        const outA = new OffscreenCanvas(tw, th);
        const outB = new OffscreenCanvas(tw, th);
        const ca = outA.getContext('2d', { willReadFrequently: true });
        const cb = outB.getContext('2d', { willReadFrequently: true });
        for (const c of [ca, cb]) {
          c.imageSmoothingEnabled = true;
          c.imageSmoothingQuality = 'high';
        }
        ca.drawImage(expCanvas, 0, 0, exp.width, exp.height, 0, 0, tw, th);
        const sx = shot.width / opts.shotCssWidth;
        const sy = shot.height / opts.shotCssHeight;
        cb.drawImage(
          shotCanvas,
          opts.crop.x * sx,
          opts.crop.y * sy,
          opts.crop.width * sx,
          opts.crop.height * sy,
          0,
          0,
          tw,
          th,
        );
        const da = ca.getImageData(0, 0, tw, th).data;
        const db = cb.getImageData(0, 0, tw, th).data;
        let sumAbs = 0;
        let sumAbsLuma = 0;
        let over16 = 0;
        let over32 = 0;
        let over48 = 0;
        let maxDiff = 0;
        let sumA = 0;
        let sumB = 0;
        let sumAA = 0;
        let sumBB = 0;
        let sumAB = 0;
        const pixels = tw * th;
        for (let p = 0; p < da.length; p += 4) {
          const dr = Math.abs(da[p] - db[p]);
          const dg = Math.abs(da[p + 1] - db[p + 1]);
          const dbl = Math.abs(da[p + 2] - db[p + 2]);
          const m = Math.max(dr, dg, dbl);
          sumAbs += (dr + dg + dbl) / 3;
          if (m > maxDiff) maxDiff = m;
          if (m > 16) over16 += 1;
          if (m > 32) over32 += 1;
          if (m > 48) over48 += 1;
          const la = 0.2126 * da[p] + 0.7152 * da[p + 1] + 0.0722 * da[p + 2];
          const lb = 0.2126 * db[p] + 0.7152 * db[p + 1] + 0.0722 * db[p + 2];
          sumAbsLuma += Math.abs(la - lb);
          sumA += la;
          sumB += lb;
          sumAA += la * la;
          sumBB += lb * lb;
          sumAB += la * lb;
        }
        const meanA = sumA / pixels;
        const meanB = sumB / pixels;
        const varA = Math.max(0, sumAA / pixels - meanA * meanA);
        const varB = Math.max(0, sumBB / pixels - meanB * meanB);
        const corr = varA > 0 && varB > 0 ? (sumAB / pixels - meanA * meanB) / Math.sqrt(varA * varB) : 1;
        return {
          width: tw,
          height: th,
          pixels,
          meanAbs: +(sumAbs / pixels).toFixed(3),
          meanAbsLuma: +(sumAbsLuma / pixels).toFixed(3),
          maxDiff,
          over16: +(over16 / pixels).toFixed(4),
          over32: +(over32 / pixels).toFixed(4),
          over48: +(over48 / pixels).toFixed(4),
          lumaCorr: +corr.toFixed(4),
          exportSize: [exp.width, exp.height],
          shotSize: [shot.width, shot.height],
        };
      },
      /** Одиночный прозрачный кадр сцены: силуэт, светотень, области лица. */
      async single(b64, cssW, cssH, boxes) {
        const img = await decode(b64);
        const { width, height, data } = img;
        const sx = width / cssW;
        const sy = height / cssH;
        let count = 0;
        let cx = 0;
        let cy = 0;
        let minX = width;
        let minY = height;
        let maxX = -1;
        let maxY = -1;
        let sum = 0;
        let sum2 = 0;
        let interiorCount = 0;
        let leftSum = 0;
        let leftCount = 0;
        let rightSum = 0;
        let rightCount = 0;
        let leftInteriorSum = 0;
        let leftInteriorCount = 0;
        let rightInteriorSum = 0;
        let rightInteriorCount = 0;
        const hist = new Uint32Array(256);
        for (let y = 0; y < height; y += 1) {
          for (let x = 0; x < width; x += 1) {
            const p = (y * width + x) * 4;
            const a = data[p + 3];
            if (a > 128) {
              count += 1;
              cx += x;
              cy += y;
              if (x < minX) minX = x;
              if (x > maxX) maxX = x;
              if (y < minY) minY = y;
              if (y > maxY) maxY = y;
            }
            if (a > 250) {
              const l = lum(data, p);
              sum += l;
              sum2 += l * l;
              interiorCount += 1;
              hist[Math.min(255, Math.max(0, Math.round(l)))] += 1;
            }
          }
        }
        const bboxCenterX = (minX + maxX) / 2;
        const bboxCenterY = (minY + maxY) / 2;
        for (let y = 0; y < height; y += 1) {
          for (let x = 0; x < width; x += 1) {
            const p = (y * width + x) * 4;
            const a = data[p + 3];
            if (a > 128) {
              const l = lum(data, p);
              if (x < bboxCenterX) {
                leftSum += l;
                leftCount += 1;
              } else {
                rightSum += l;
                rightCount += 1;
              }
            }
            if (a > 250 && Math.abs(y - bboxCenterY) < (maxY - minY) * 0.25) {
              const l = lum(data, p);
              if (x < width / 2) {
                leftInteriorSum += l;
                leftInteriorCount += 1;
              } else {
                rightInteriorSum += l;
                rightInteriorCount += 1;
              }
            }
          }
        }
        const percentile = (q) => {
          let target = (interiorCount || 1) * q;
          for (let i = 0; i < 256; i += 1) {
            target -= hist[i];
            if (target <= 0) return i;
          }
          return 255;
        };
        const meanInterior = interiorCount ? sum / interiorCount : 0;
        return {
          width,
          height,
          alpha: {
            count,
            areaCss: +(count / (sx * sy)).toFixed(1),
            bboxCss: [+(minX / sx).toFixed(2), +(minY / sy).toFixed(2), +(maxX / sx).toFixed(2), +(maxY / sy).toFixed(2)],
            centroidCss: [+(cx / count / sx).toFixed(2), +(cy / count / sy).toFixed(2)],
            coverage: +(count / (width * height)).toFixed(4),
          },
          interior: {
            count: interiorCount,
            mean: +meanInterior.toFixed(2),
            sd: interiorCount ? +Math.sqrt(Math.max(0, sum2 / interiorCount - meanInterior * meanInterior)).toFixed(2) : 0,
            p05: percentile(0.05),
            p95: percentile(0.95),
            leftMean: leftCount ? +(leftSum / leftCount).toFixed(2) : 0,
            rightMean: rightCount ? +(rightSum / rightCount).toFixed(2) : 0,
            bandLeftMean: leftInteriorCount ? +(leftInteriorSum / leftInteriorCount).toFixed(2) : 0,
            bandRightMean: rightInteriorCount ? +(rightInteriorSum / rightInteriorCount).toFixed(2) : 0,
          },
          regions: boxStats(img, boxes, sx, sy),
        };
      },

      /** Сравнение двух прозрачных кадров сцены: силуэт (alpha) + светотень (RGB). */
      async compare(a64, b64, cssW, cssH, boxes) {
        const A = await decode(a64);
        const B = await decode(b64);
        if (A.width !== B.width || A.height !== B.height) throw new Error('Размеры кадров различны');
        const { width, height, data: da } = A;
        const db = B.data;
        const sx = width / cssW;
        const sy = height / cssH;
        let countA = 0;
        let countB = 0;
        let inter = 0;
        let xor = 0;
        let coreInter = 0;
        let coreXor = 0;
        let cxA = 0;
        let cyA = 0;
        let cxB = 0;
        let cyB = 0;
        const bboxA = [width, height, -1, -1];
        const bboxB = [width, height, -1, -1];
        let interior = 0;
        let absLumaSum = 0;
        let sqLumaSum = 0;
        let changed = 0;
        let stronger = 0;
        let maxChannel = 0;
        let interiorDiffPixels = 0;
        for (let y = 0; y < height; y += 1) {
          for (let x = 0; x < width; x += 1) {
            const p = (y * width + x) * 4;
            const ma = da[p + 3] > 128;
            const mb = db[p + 3] > 128;
            // fix5: «ядро» силуэта — только полностью непрозрачные пиксели (alpha === 255).
            // Полупрозрачные маркеры ламп (opacity 0.46) на сглаженном краю поднимают alpha
            // выше порога 128 (0.46·255 + 0.54·a), хотя камера и модель не менялись; на ядро
            // они не влияют (0.46·255 + 0.54·254 < 255), а сдвиг камеры меняет его сразу.
            const coreA = da[p + 3] === 255;
            const coreB = db[p + 3] === 255;
            if (coreA && coreB) coreInter += 1;
            else if (coreA || coreB) coreXor += 1;
            if (ma) {
              countA += 1;
              cxA += x;
              cyA += y;
              if (x < bboxA[0]) bboxA[0] = x;
              if (x > bboxA[2]) bboxA[2] = x;
              if (y < bboxA[1]) bboxA[1] = y;
              if (y > bboxA[3]) bboxA[3] = y;
            }
            if (mb) {
              countB += 1;
              cxB += x;
              cyB += y;
              if (x < bboxB[0]) bboxB[0] = x;
              if (x > bboxB[2]) bboxB[2] = x;
              if (y < bboxB[1]) bboxB[1] = y;
              if (y > bboxB[3]) bboxB[3] = y;
            }
            if (ma && mb) inter += 1;
            else if (ma || mb) xor += 1;
            if (da[p + 3] > 250 && db[p + 3] > 250) {
              const la = lum(da, p);
              const lb = lum(db, p);
              const dl = lb - la;
              interior += 1;
              absLumaSum += Math.abs(dl);
              sqLumaSum += dl * dl;
              if (Math.abs(dl) > 12) {
                changed += 1;
                if (dl > 0) stronger += 1;
              }
              for (let c = 0; c < 3; c += 1) {
                const dc = Math.abs(da[p + c] - db[p + c]);
                if (dc > maxChannel) maxChannel = dc;
                if (dc > 0) interiorDiffPixels += 1;
              }
            }
          }
        }
        const union = inter + xor;
        const regions = {};
        for (const [name, rect] of Object.entries(boxes)) {
          const [x0, y0, x1, y1] = toCssRect(rect, sx, sy);
          let n = 0;
          let sa = 0;
          let sb = 0;
          let sa2 = 0;
          let sb2 = 0;
          let ch = 0;
          for (let y = Math.max(0, y0); y < Math.min(height, y1); y += 1) {
            for (let x = Math.max(0, x0); x < Math.min(width, x1); x += 1) {
              const p = (y * width + x) * 4;
              if (da[p + 3] < 250 || db[p + 3] < 250) continue;
              const la = lum(da, p);
              const lb = lum(db, p);
              n += 1;
              sa += la;
              sb += lb;
              sa2 += la * la;
              sb2 += lb * lb;
              if (Math.abs(lb - la) > 20) ch += 1;
            }
          }
          const meanA = n ? sa / n : 0;
          const meanB = n ? sb / n : 0;
          regions[name] = {
            count: n,
            meanA: +meanA.toFixed(2),
            meanB: +meanB.toFixed(2),
            delta: +(meanB - meanA).toFixed(2),
            sdA: n ? +Math.sqrt(Math.max(0, sa2 / n - meanA * meanA)).toFixed(2) : 0,
            sdB: n ? +Math.sqrt(Math.max(0, sb2 / n - meanB * meanB)).toFixed(2) : 0,
            changedFraction: n ? +(ch / n).toFixed(3) : 0,
          };
        }
        return {
          alpha: {
            identical: xor === 0 && countA === countB,
            xor,
            coreXor,
            coreIou: coreInter + coreXor ? +(coreInter / (coreInter + coreXor)).toFixed(6) : 1,
            iou: union ? +(inter / union).toFixed(6) : 1,
            countA,
            countB,
            areaA: +(countA / (sx * sy)).toFixed(1),
            areaB: +(countB / (sx * sy)).toFixed(1),
            bboxA: [+(bboxA[0] / sx).toFixed(2), +(bboxA[1] / sy).toFixed(2), +(bboxA[2] / sx).toFixed(2), +(bboxA[3] / sy).toFixed(2)],
            bboxB: [+(bboxB[0] / sx).toFixed(2), +(bboxB[1] / sy).toFixed(2), +(bboxB[2] / sx).toFixed(2), +(bboxB[3] / sy).toFixed(2)],
            centroidA: [+(cxA / countA / sx).toFixed(2), +(cyA / countA / sy).toFixed(2)],
            centroidB: [+(cxB / countB / sx).toFixed(2), +(cyB / countB / sy).toFixed(2)],
          },
          interior: {
            pixels: interior,
            meanAbsLuma: interior ? +(absLumaSum / interior).toFixed(2) : 0,
            rmsLuma: interior ? +Math.sqrt(sqLumaSum / interior).toFixed(2) : 0,
            changedFraction: interior ? +(changed / interior).toFixed(3) : 0,
            brighterFraction: interior ? +(stronger / interior).toFixed(3) : 0,
            maxAbsChannel: maxChannel,
            differingFraction: interior ? +(interiorDiffPixels / (interior * 3)).toFixed(4) : 0,
          },
          regions,
        };
      },

      /**
       * Состав фотографии, сохранённой «В Фото»: фон градиента — серый
       * (яркость 100…190), бюст — светлые и тёмные участки (яркость >190 или
       * <100). Возвращает границы бюста и число его пикселей в краевых полосах:
       * так проверяется, что голова целиком в кадре и не касается краёв.
       */
      async photoComposition(a64) {
        const img = await decode(a64);
        const { width, height, data } = img;
        const bands = [0.02, 0.03, 0.04, 0.05];
        const bandCounts = bands.map(() => 0);
        let bright = 0;
        let dark = 0;
        // Силуэт гипса определяется по тёплому оттенку (R−B > 6): фон сцены холодно-серый
        // (R−B ≈ −4…−5), а гипс #c9c4ba тёплый даже в глубокой тени. Прежний порог
        // «яркость > 190 или < 100» зависел от уровня заполняющего света и после fix3
        // (светлый рефлекс, светло-серый пол) перестал ловить часть теневой стороны.
        let warm = 0;
        let sum = 0;
        let sum2 = 0;
        let minL = 255;
        let maxL = 0;
        let minX = width;
        let minY = height;
        let maxX = -1;
        let maxY = -1;
        for (let y = 0; y < height; y += 1) {
          for (let x = 0; x < width; x += 1) {
            const p = (y * width + x) * 4;
            const l = lum(data, p);
            sum += l;
            sum2 += l * l;
            if (l < minL) minL = l;
            if (l > maxL) maxL = l;
            if (l > 190) bright += 1;
            else if (l < 100) dark += 1;
            if (data[p] - data[p + 2] > 6) {
              warm += 1;
              if (x < minX) minX = x;
              if (x > maxX) maxX = x;
              if (y < minY) minY = y;
              if (y > maxY) maxY = y;
              for (let b = 0; b < bands.length; b += 1) {
                const band = bands[b];
                if (
                  x < width * band ||
                  x >= width * (1 - band) ||
                  y < height * band ||
                  y >= height * (1 - band)
                ) {
                  bandCounts[b] += 1;
                }
              }
            }
          }
        }
        const pixels = width * height;
        const mean = sum / pixels;
        const subjectXor = minX > maxX || minY > maxY ? 0 : (maxX - minX + 1) * (maxY - minY + 1);
        return {
          width,
          height,
          mean: +mean.toFixed(2),
          sd: +Math.sqrt(Math.max(0, sum2 / pixels - mean * mean)).toFixed(2),
          minL: +minL.toFixed(1),
          maxL: +maxL.toFixed(1),
          bright,
          dark,
          subjectPixels: warm,
          subjectFraction: +(warm / pixels).toFixed(4),
          subjectBbox: [minX, minY, maxX, maxY],
          subjectWidth: maxX >= minX ? maxX - minX + 1 : 0,
          subjectHeight: maxY >= minY ? maxY - minY + 1 : 0,
          subjectXor,
          margins: {
            left: +(minX / width).toFixed(4),
            top: +(minY / height).toFixed(4),
            right: +((width - 1 - maxX) / width).toFixed(4),
            bottom: +((height - 1 - maxY) / height).toFixed(4),
          },
          edgeSubject: Object.fromEntries(bands.map((band, index) => [band, bandCounts[index]])),
        };
      },

      /** Попиксельное сравнение (RGBA) двух снимков одинакового размера. */
      async diff(a64, b64) {
        const A = await decode(a64);
        const B = await decode(b64);
        if (A.width !== B.width || A.height !== B.height) throw new Error('Размеры кадров различны');
        const da = A.data;
        const db = B.data;
        let diffPixels = 0;
        let maxDiff = 0;
        let channelDiff = 0;
        for (let p = 0; p < da.length; p += 4) {
          let pixelDiffers = false;
          for (let c = 0; c < 4; c += 1) {
            const d = Math.abs(da[p + c] - db[p + c]);
            if (d > 0) {
              channelDiff += 1;
              if (d > maxDiff) maxDiff = d;
              pixelDiffers = true;
            }
          }
          if (pixelDiffers) diffPixels += 1;
        }
        return {
          width: A.width,
          height: A.height,
          diffPixels,
          totalPixels: A.width * A.height,
          maxDiff,
          channelDiff,
        };
      },

      /** Сравнение обычных снимков страницы вне прямоугольников UI (CSS-пиксели). */
      async diffOutside(a64, b64, cssW, cssH, excludedCss) {
        const A = await decode(a64);
        const B = await decode(b64);
        if (A.width !== B.width || A.height !== B.height) throw new Error('Размеры кадров различны');
        const { width, height, data: da } = A;
        const db = B.data;
        const sx = width / cssW;
        const sy = height / cssH;
        const rects = excludedCss.map((r) => [
          Math.floor(r[0] * sx),
          Math.floor(r[1] * sy),
          Math.ceil(r[2] * sx),
          Math.ceil(r[3] * sy),
        ]);
        let outsidePixels = 0;
        let outsideDiff = 0;
        let outsideMaxDiff = 0;
        let insideDiff = 0;
        for (let y = 0; y < height; y += 1) {
          for (let x = 0; x < width; x += 1) {
            let excluded = false;
            for (const r of rects) {
              if (x >= r[0] && x < r[2] && y >= r[1] && y < r[3]) {
                excluded = true;
                break;
              }
            }
            const p = (y * width + x) * 4;
            let d = 0;
            for (let c = 0; c < 3; c += 1) d = Math.max(d, Math.abs(da[p + c] - db[p + c]));
            if (excluded) {
              if (d > 0) insideDiff += 1;
            } else {
              outsidePixels += 1;
              if (d > 0) {
                outsideDiff += 1;
                if (d > outsideMaxDiff) outsideMaxDiff = d;
              }
            }
          }
        }
        return { width, height, outsidePixels, outsideDiff, outsideMaxDiff, insideDiff };
      },
      /**
       * Профиль яркости шара из прозрачного кадра сцены (RGBA PNG) по диаметру через
       * центр в направлении ключевой лампы: t = −1 — светлый край (к лампе), t = +1 —
       * теневой край силуэта. Возвращает массив яркостей (sRGB, 0…255) и метрики:
       * пик, минимум в тени, подъём яркости у теневого края (рефлекс), монотонность
       * светлой стороны и полутона, максимальный шаг между соседними выборками (1 %
       * радиуса) и число «полок» — серий из ≥3 выборок с шагом < 0.08 (ступеньки
       * 8-битного градиента, для борьбы с которыми включён dithering).
       */
      async sphereProfile(b64, cssW, cssH, azDeg, elDeg) {
        const img = await decode(b64);
        const { width, height, data } = img;
        let minX = width;
        let maxX = -1;
        let minY = height;
        let maxY = -1;
        for (let y = 0; y < height; y += 2) {
          for (let x = 0; x < width; x += 2) {
            if (data[(y * width + x) * 4 + 3] > 128) {
              if (x < minX) minX = x;
              if (x > maxX) maxX = x;
              if (y < minY) minY = y;
              if (y > maxY) maxY = y;
            }
          }
        }
        if (maxX < 0) return null;
        const cx = (minX + maxX) / 2;
        const cy = (minY + maxY) / 2;
        const R = (maxX - minX + 1 + (maxY - minY + 1)) / 4;
        const scale = width / cssW;
        const az = (azDeg * Math.PI) / 180;
        const el = (elDeg * Math.PI) / 180;
        const Lx = Math.cos(el) * Math.sin(az);
        const Ly = Math.sin(el);
        let dx = -Lx;
        let dy = Ly;
        const dl = Math.hypot(dx, dy) || 1;
        dx /= dl;
        dy /= dl;
        const px = -dy;
        const py = dx;
        const bil = (x, y, c) => {
          let x0 = Math.floor(x);
          let y0 = Math.floor(y);
          const fx = x - x0;
          const fy = y - y0;
          let x1 = x0 + 1;
          let y1 = y0 + 1;
          x0 = Math.max(0, Math.min(width - 1, x0));
          x1 = Math.max(0, Math.min(width - 1, x1));
          y0 = Math.max(0, Math.min(height - 1, y0));
          y1 = Math.max(0, Math.min(height - 1, y1));
          return (
            data[(y0 * width + x0) * 4 + c] * (1 - fx) * (1 - fy) +
            data[(y0 * width + x1) * 4 + c] * fx * (1 - fy) +
            data[(y1 * width + x0) * 4 + c] * (1 - fx) * fy +
            data[(y1 * width + x1) * 4 + c] * fx * fy
          );
        };
        const ts = [];
        const luma = [];
        const r = R * 0.975;
        for (let i = -98; i <= 98; i += 1) {
          const t = i / 100;
          let sum = 0;
          for (const o of [-1.5 * scale, 0, 1.5 * scale]) {
            const x = cx + t * r * dx + o * px;
            const y = cy + t * r * dy + o * py;
            sum += 0.2126 * bil(x, y, 0) + 0.7152 * bil(x, y, 1) + 0.0722 * bil(x, y, 2);
          }
          ts.push(t);
          luma.push(sum / 3);
        }
        const at = (t) => {
          let bi = 0;
          let bd = 9;
          for (let i = 0; i < ts.length; i += 1) {
            const dd = Math.abs(ts[i] - t);
            if (dd < bd) {
              bd = dd;
              bi = i;
            }
          }
          return luma[bi];
        };
        let iPeak = 0;
        for (let i = 1; i < luma.length; i += 1) if (luma[i] > luma[iPeak]) iPeak = i;
        const peakT = ts[iPeak];
        const peakLuma = luma[iPeak];
        let iMin = -1;
        for (let i = 0; i < ts.length; i += 1) {
          if (ts[i] >= 0.2 && ts[i] <= 0.93 && (iMin < 0 || luma[i] < luma[iMin])) iMin = i;
        }
        const shadowMinT = ts[iMin];
        const shadowMinLuma = luma[iMin];
        let iRef = -1;
        for (let i = iMin + 1; i < ts.length; i += 1) if (iRef < 0 || luma[i] > luma[iRef]) iRef = i;
        const reflexT = ts[iRef];
        const reflexLuma = luma[iRef];
        const reflexRise = reflexLuma - shadowMinLuma;
        // Светлая сторона и полутон: от пика (отступив от плоской вершины блика) до ядра тени.
        let maxBump = 0;
        let bumps = 0;
        let maxStep = 0;
        let flatRun = 0;
        let flatRuns = 0;
        let flatSamples = 0;
        let prev = null;
        for (let i = 0; i < ts.length; i += 1) {
          if (ts[i] < peakT + 0.1 || ts[i] > shadowMinT) continue;
          if (prev !== null) {
            const d = luma[i] - prev;
            if (d > maxBump) maxBump = d;
            if (d > 0.6) bumps += 1;
            const a = Math.abs(d);
            if (a > maxStep) maxStep = a;
            // «Полки» ищем только на склоне: последние 12% до ядра тени — естественное
            // выполаживание гладкой кривой у минимума, а не ступенька 8-битного градиента.
            if (ts[i] <= shadowMinT - 0.12) {
              if (a < 0.08) {
                flatRun += 1;
                flatSamples += 1;
              } else {
                if (flatRun >= 2) flatRuns += 1;
                flatRun = 0;
              }
            }
          }
          prev = luma[i];
        }
        if (flatRun >= 2) flatRuns += 1;
        return {
          radiusPx: +R.toFixed(2),
          center: [+cx.toFixed(1), +cy.toFixed(1)],
          peakT: +peakT.toFixed(3),
          peakLuma: +peakLuma.toFixed(2),
          centerLuma: +at(0).toFixed(2),
          luma50: +at(0.5).toFixed(2),
          luma70: +at(0.7).toFixed(2),
          luma85: +at(0.85).toFixed(2),
          luma97: +at(0.97).toFixed(2),
          shadowMinT: +shadowMinT.toFixed(3),
          shadowMinLuma: +shadowMinLuma.toFixed(2),
          reflexT: +reflexT.toFixed(3),
          reflexLuma: +reflexLuma.toFixed(2),
          reflexRise: +reflexRise.toFixed(2),
          reflexRisePct: +((reflexRise / Math.max(shadowMinLuma, 1e-6)) * 100).toFixed(1),
          bumps,
          maxBump: +maxBump.toFixed(3),
          maxStep: +maxStep.toFixed(3),
          flatRuns,
          flatSamples,
          contrastLuma: +(peakLuma - shadowMinLuma).toFixed(2),
          profile: luma.map((v) => +v.toFixed(2)),
        };
      },

      /**
       * Режим «Анализ»: статистика прозрачного кадра сцены по непрозрачным
       * пикселям (alpha === 255). hist — гистограмма округлённой яркости
       * 0…255; chromaMax/colored — разброс RGB-каналов (0 у Ч/Б); sd — разброс
       * яркости (падает при «прищуре»); semi — число полупрозрачных пикселей.
       */
      async analysisStats(b64) {
        const img = await decode(b64);
        const { width, height, data } = img;
        const hist = new Array(256).fill(0);
        let interior = 0;
        let semi = 0;
        let sum = 0;
        let sum2 = 0;
        let chromaMax = 0;
        let colored = 0;
        for (let p = 0; p < data.length; p += 4) {
          const a = data[p + 3];
          if (a !== 255) {
            if (a > 0) semi += 1;
            continue;
          }
          const r = data[p];
          const g = data[p + 1];
          const blue = data[p + 2];
          const luma = 0.2126 * r + 0.7152 * g + 0.0722 * blue;
          interior += 1;
          sum += luma;
          sum2 += luma * luma;
          hist[Math.round(luma)] += 1;
          const chroma = Math.max(Math.abs(r - g), Math.abs(g - blue), Math.abs(r - blue));
          if (chroma > 0) colored += 1;
          if (chroma > chromaMax) chromaMax = chroma;
        }
        const mean = interior ? sum / interior : 0;
        return {
          width,
          height,
          interior,
          semi,
          mean: +mean.toFixed(2),
          sd: +Math.sqrt(Math.max(0, sum2 / interior - mean * mean)).toFixed(2),
          chromaMax,
          colored,
          hist,
        };
      },

      /**
       * Сравнение двух кадров сцены, где B горизонтально отражён. interior —
       * пиксели, непрозрачные в обоих кадрах; maxChannel/meanChannel/over8/
       * over16 — разница RGB (у зеркала остаются дизеринг ±1–2 и редкие
       * MSAA-края); changedFraction — доля изменившихся пикселей.
       */
      async analysisMirrorDiff(a64, b64) {
        const A = await decode(a64);
        const B = await decode(b64);
        if (A.width !== B.width || A.height !== B.height) throw new Error('Размеры кадров различны');
        const { width, height, data: da } = A;
        const db = B.data;
        let interior = 0;
        let changed = 0;
        let maxChannel = 0;
        let sumChannel = 0;
        let over8 = 0;
        let over16 = 0;
        for (let y = 0; y < height; y += 1) {
          for (let x = 0; x < width; x += 1) {
            const p = (y * width + x) * 4;
            const q = (y * width + (width - 1 - x)) * 4;
            if (da[p + 3] !== 255 || db[q + 3] !== 255) continue;
            interior += 1;
            let channel = 0;
            for (let c = 0; c < 3; c += 1) channel = Math.max(channel, Math.abs(da[p + c] - db[q + c]));
            sumChannel += channel;
            if (channel > 0) changed += 1;
            if (channel > maxChannel) maxChannel = channel;
            if (channel > 8) over8 += 1;
            if (channel > 16) over16 += 1;
          }
        }
        return {
          interior,
          changed,
          changedFraction: interior ? +(changed / interior).toFixed(4) : 0,
          maxChannel,
          meanChannel: interior ? +(sumChannel / interior).toFixed(3) : 0,
          over8,
          over16,
        };
      },

      /**
       * Граница «2 тонов» на 50%: для каждого непрозрачного пикселя белый
       * ожидается там, где округлённая яркость кадра «Ч/Б» ≥ 128 (0.50196 ≥
       * 0.5 границы 50%), чёрный — где ≤ 127. mismatch — число расхождений.
       */
      async analysisBoundary(bw64, tone64) {
        const A = await decode(bw64);
        const B = await decode(tone64);
        if (A.width !== B.width || A.height !== B.height) throw new Error('Размеры кадров различны');
        const { width, height, data: da } = A;
        const db = B.data;
        let mismatch = 0;
        let bw127 = 0;
        let bw128 = 0;
        let white = 0;
        let black = 0;
        let interior = 0;
        for (let y = 0; y < height; y += 1) {
          for (let x = 0; x < width; x += 1) {
            const p = (y * width + x) * 4;
            if (da[p + 3] !== 255 || db[p + 3] !== 255) continue;
            interior += 1;
            const bwByte = Math.round(0.2126 * da[p] + 0.7152 * da[p + 1] + 0.0722 * da[p + 2]);
            const toneLuma = 0.2126 * db[p] + 0.7152 * db[p + 1] + 0.0722 * db[p + 2];
            if (bwByte === 127) bw127 += 1;
            if (bwByte === 128) bw128 += 1;
            if (toneLuma > 127.5) white += 1;
            else black += 1;
            if ((bwByte >= 128) !== toneLuma > 127.5) mismatch += 1;
          }
        }
        return { interior, mismatch, bw127, bw128, white, black };
      },

      /**
       * Снимок «В Фото» непрозрачен. Фон студии — холодный градиент (каналы
       * различаются на 1–5), поэтому «серые» пиксели (hi === lo) — это модель
       * после анализа: в «2 тонах» они только 0 или 255; mid — серые средние.
       */
      async photoToneStats(b64) {
        const img = await decode(b64);
        const { width, height, data } = img;
        let nonOpaque = 0;
        let pureBlack = 0;
        let pureWhite = 0;
        let mid = 0;
        let colored = 0;
        for (let p = 0; p < data.length; p += 4) {
          if (data[p + 3] !== 255) {
            nonOpaque += 1;
            continue;
          }
          const r = data[p];
          const g = data[p + 1];
          const blue = data[p + 2];
          const hi = Math.max(r, g, blue);
          const lo = Math.min(r, g, blue);
          if (hi !== lo) {
            colored += 1;
            continue;
          }
          if (hi <= 2) pureBlack += 1;
          else if (lo >= 253) pureWhite += 1;
          else mid += 1;
        }
        return { width, height, pixels: width * height, nonOpaque, pureBlack, pureWhite, mid, colored };
      },
    };
  });
}

function b64(buffer) {
  return buffer.toString('base64');
}

async function analyzeSingle(buffer, cssW, cssH, boxes = FACE_BOXES) {
  return analyzer.evaluate(
    ({ a, cssW: w, cssH: h, boxes: b }) => window.__e2e.single(a, w, h, b),
    { a: b64(buffer), cssW, cssH, boxes },
  );
}

async function compareScenes(a, b, cssW, cssH, boxes = FACE_BOXES) {
  return analyzer.evaluate(
    ({ a: aa, b: bb, cssW: w, cssH: h, boxes: bx }) => window.__e2e.compare(aa, bb, w, h, bx),
    { a: b64(a), b: b64(b), cssW, cssH, boxes },
  );
}

/**
 * Смена света не должна двигать камеру или голову. На самой границе силуэта
 * порог альфа=128 изредка переворачивает единичные пиксели (субпиксельный
 * дизеринг): при точном азимуте 350° IoU был 0.99987, bbox совпадал.
 * Поэтому для смены освещения проверяем практически тождественный силуэт
 * (IoU ≥ 0.999); настоящие сдвиги камеры/ракурса дают заметно меньший IoU.
 * Bbox маски не требуем побитово: единичные пиксели на границе могут сдвинуть
 * его на полпикселя, не меняя кадр.
 */
function silhouetteUnchanged(cmp, minIou = 0.999) {
  return cmp.alpha.iou >= minIou;
}

async function diffShots(a, b) {
  return analyzer.evaluate(({ a: aa, b: bb }) => window.__e2e.diff(aa, bb), { a: b64(a), b: b64(b) });
}

async function photoComposition(buffer) {
  return analyzer.evaluate(({ a }) => window.__e2e.photoComposition(a), { a: b64(buffer) });
}

async function compareRegion(exportBuffer, shotBuffer, opts) {
  return analyzer.evaluate(
    ({ a, s, o }) => window.__e2e.compareRegion(a, s, o),
    { a: b64(exportBuffer), s: b64(shotBuffer), o: opts },
  );
}

async function diffOutside(a, b, cssW, cssH, excludedCss) {
  return analyzer.evaluate(
    ({ a: aa, b: bb, cssW: w, cssH: h, excluded }) => window.__e2e.diffOutside(aa, bb, w, h, excluded),
    { a: b64(a), b: b64(b), cssW, cssH, excluded: excludedCss },
  );
}

async function opaqueStats(buffer) {
  return analyzer.evaluate((a) => window.__e2e.opaque(a), b64(buffer));
}

async function pixelAt(buffer, cssX, cssY, cssW, cssH) {
  return analyzer.evaluate(
    ({ a, x, y, w, h }) => window.__e2e.pixel(a, x, y, w, h),
    { a: b64(buffer), x: cssX, y: cssY, w: cssW, h: cssH },
  );
}

async function opaqueRegions(buffer, cssW, cssH, boxes = FACE_BOXES) {
  return analyzer.evaluate(
    ({ a, w, h, b }) => window.__e2e.opaqueRegions(a, w, h, b),
    { a: b64(buffer), w: cssW, h: cssH, b: boxes },
  );
}

/** Профиль яркости шара по диаметру к ключевой лампе (azDeg, elDeg) из прозрачного кадра сцены. */
async function sphereProfile(buffer, cssW, cssH, azDeg, elDeg) {
  return analyzer.evaluate(
    ({ a, w, h, az, el }) => window.__e2e.sphereProfile(a, w, h, az, el),
    { a: b64(buffer), w: cssW, h: cssH, az: azDeg, el: elDeg },
  );
}

async function analysisStats(buffer) {
  return analyzer.evaluate((a) => window.__e2e.analysisStats(a), b64(buffer));
}

async function analysisMirrorDiff(a, b) {
  return analyzer.evaluate(
    ({ a: aa, b: bb }) => window.__e2e.analysisMirrorDiff(aa, bb),
    { a: b64(a), b: b64(b) },
  );
}

async function analysisBoundary(bwShot, toneShot) {
  return analyzer.evaluate(
    ({ a: aa, b: bb }) => window.__e2e.analysisBoundary(aa, bb),
    { a: b64(bwShot), b: b64(toneShot) },
  );
}

async function photoToneStats(buffer) {
  return analyzer.evaluate((a) => window.__e2e.photoToneStats(a), b64(buffer));
}

/** Снимок страницы с фоном и сценой, но без какого-либо интерфейса. */
async function cleanPageShot(page, name) {
  const handle = await page.addStyleTag({ content: CLEAN_PAGE_CSS });
  try {
    const buffer = await page.screenshot({
      path: name ? path.join(OUT, name) : undefined,
      animations: 'disabled',
    });
    if (name) metrics.artifacts[name] = buffer.length;
    return buffer;
  } finally {
    await handle.evaluate((element) => element.remove());
  }
}

/* ------------------------------------------------------------------ */
/* Браузер: сессии, снимки, состояние, жесты                           */
/* ------------------------------------------------------------------ */

async function withSession({ viewport, seed, breakStorage = false, desktop = false, init = null }, fn) {
  const context = await browser.newContext({
    viewport,
    deviceScaleFactor: DPR,
    // desktop=true — профиль компьютера (точный пиксель 2× и MSAA): нужен для
    // пиксельных проверок «Анализа», где сенсорное масштабирование 1.5→2
    // размывает границы тонов. По умолчанию — сенсорный профиль, как раньше.
    hasTouch: !desktop,
    isMobile: !desktop,
    acceptDownloads: true,
  });
  const errors = [];
  if (seed !== undefined || breakStorage) {
    const rawSeed =
      seed === undefined ? null : typeof seed === 'string' ? seed : JSON.stringify(seed);
    await context.addInitScript(
      ({ key, raw, broke, onlyFirst }) => {
        if (broke) {
          Storage.prototype.getItem = function getItem() {
            throw new DOMException('Доступ к хранилищу запрещён', 'SecurityError');
          };
          Storage.prototype.setItem = function setItem() {
            throw new DOMException('Доступ к хранилищу запрещён', 'SecurityError');
          };
          return;
        }
        try {
          if (onlyFirst) {
            if (sessionStorage.getItem('__e2e_seeded__')) return;
            sessionStorage.setItem('__e2e_seeded__', '1');
          }
          if (raw !== null) localStorage.setItem(key, raw);
        } catch {
          /* хранилище может быть недоступно — это отдельный сценарий */
        }
      },
      { key: KEY, raw: rawSeed, broke: breakStorage, onlyFirst: true },
    );
  }
  if (typeof init === 'function') await context.addInitScript(init);
  const page = await context.newPage();
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(`console.error: ${msg.text()}`);
  });
  page.on('pageerror', (error) => errors.push(`pageerror: ${error.message}`));
  page.on('requestfailed', (request) =>
    errors.push(`requestfailed: ${request.url()} ${request.failure()?.errorText ?? ''}`),
  );
  page.on('response', (response) => {
    if (response.status() >= 400) errors.push(`http ${response.status()}: ${response.url()}`);
  });
  const session = { context, page, errors, viewport };
  try {
    await page.goto(BASE_URL, { waitUntil: 'domcontentloaded' });
    await waitReady(page);
    if (typeof seed === 'object' && seed !== null && seed.hasRotated === true) {
      // Загруженный снимок уже с поворотом: подсказка первого запуска при
      // загрузке уходит в is-hidden переходом 0.22 с. Под нагруженным
      // SwiftShader переход может завершиться позже settle-паузы, поэтому
      // ждём фактическую opacity < 0.05, а не только время.
      await page
        .waitForFunction(
          () => {
            const hint = document.getElementById('hint');
            return hint !== null && Number(getComputedStyle(hint).opacity) < 0.05;
          },
          null,
          { timeout: 4000 },
        )
        .catch(() => {});
    }
    if (seed === undefined && !breakStorage) {
      // Первый запуск без сохранения: подсказка стартует со скрытого состояния (is-hidden)
      // и проявляется CSS-переходом 0.22 с после data-ready. На медленном SwiftShader-кадре
      // переход может ещё не завершиться к концу 380 мс, поэтому ждём фактическую opacity.
      await page
        .waitForFunction(
          () => {
            const hint = document.getElementById('hint');
            return hint && hint.getAttribute('aria-hidden') === 'false' && Number(getComputedStyle(hint).opacity) > 0.95;
          },
          null,
          { timeout: 5000 },
        )
        .catch(() => {});
    }
    await fn(session);
    check(errors.length === 0, 'в консоли и сети нет ошибок', { errors });
  } finally {
    await context.close();
  }
}

async function waitReady(page, settleMs = 380) {
  await page.waitForSelector('#app[data-ready="true"]', { timeout: 30000 });
  await page.waitForTimeout(settleMs);
}

async function reloadScene(page) {
  await page.reload({ waitUntil: 'domcontentloaded' });
  await waitReady(page);
}

async function readState(page) {
  return page.evaluate((key) => {
    const raw = localStorage.getItem(key);
    return raw === null ? null : JSON.parse(raw);
  }, KEY);
}

async function readStateAfterSave(page, ms = 300) {
  await page.waitForTimeout(ms);
  return readState(page);
}

async function fullShot(page, name) {
  const buffer = await page.screenshot({ path: name ? path.join(OUT, name) : undefined });
  if (name) metrics.artifacts[name] = buffer.length;
  return buffer;
}

async function sceneShot(page, name) {
  const handle = await page.addStyleTag({ content: SCENE_ONLY_CSS });
  try {
    const buffer = await page.screenshot({
      omitBackground: true,
      path: name ? path.join(OUT, name) : undefined,
    });
    if (name) metrics.artifacts[name] = buffer.length;
    return buffer;
  } finally {
    await handle.evaluate((element) => element.remove());
  }
}

async function domInfo(page) {
  return page.evaluate(() => {
    const q = (selector) => document.querySelector(selector);
    const rect = (selector) => {
      const element = q(selector);
      if (!element) return null;
      const r = element.getBoundingClientRect();
      return {
        x: +r.x.toFixed(2),
        y: +r.y.toFixed(2),
        width: +r.width.toFixed(2),
        height: +r.height.toFixed(2),
        top: +r.top.toFixed(2),
        left: +r.left.toFixed(2),
        right: +r.right.toFixed(2),
        bottom: +r.bottom.toFixed(2),
      };
    };
    const visible = (selector) => {
      const element = q(selector);
      if (!element) return false;
      const r = element.getBoundingClientRect();
      const st = getComputedStyle(element);
      return (
        r.width > 0 &&
        r.height > 0 &&
        st.display !== 'none' &&
        st.visibility !== 'hidden' &&
        Number(st.opacity) > 0.05 &&
        !element.hidden &&
        !element.closest('[hidden]')
      );
    };
    const isVisible = (element) => {
      const r = element.getBoundingClientRect();
      const st = getComputedStyle(element);
      return (
        r.width > 0 &&
        r.height > 0 &&
        st.display !== 'none' &&
        st.visibility !== 'hidden' &&
        Number(st.opacity) > 0.05 &&
        !element.closest('[hidden]')
      );
    };
    const focusable = [
      ...document.querySelectorAll(
        'button, input, a, select, textarea, [role="slider"], [tabindex]:not([tabindex="-1"])',
      ),
    ].filter((element) => isVisible(element) && !element.closest('[hidden]') && !element.disabled);
    const visibleControls = [
      ...document.querySelectorAll('button, input, [role="slider"], a, select, textarea'),
    ]
      .filter((element) => isVisible(element))
      .map((element) => element.id || element.tagName);

    const app = q('#app');
    const trigger = q('#light-trigger');
    const modelTrigger = q('#model-trigger');
    const analysisTrigger = q('#analysis-trigger');
    const analysisPanel = q('#analysis-panel');
    const analysisModes = [...document.querySelectorAll('#analysis-panel [data-analysis-mode]')];
    const analysisThreshold = q('#analysis-threshold');
    const analysisThresholdWrap = q('#analysis-panel [data-analysis-control="threshold"]');
    const analysisThresholdValue = q('#analysis-threshold-value');
    const analysisSquint = q('#analysis-squint');
    const analysisSquintValue = q('#analysis-squint-value');
    const analysisMirror = q('#analysis-mirror');
    const analysisReset = q('#analysis-reset');
    const analysisDone = q('#analysis-done');
    const modelPanel = q('#model-panel');
    const modelCards = [...document.querySelectorAll('#model-panel [data-subject]')];
    const hint = q('#hint');
    const panel = q('#light-panel');
    const orbit = q('#orbit');
    const range = q('#light-height');
    const brightness = q('#light-brightness');
    const brightnessValue = q('#light-brightness-value');
    const lightAdd = q('#light-add');
    const lightRemove = q('#light-remove');
    const tile2 = q('#lamp-tile-2');
    const tile3 = q('#lamp-tile-3');
    const lightRemove3 = q('#light-remove-3');
    const customColor = q('#light-color-custom');
    const colorValue = q('#light-color-value');
    const typeSelect = q('#light-type');
    const modifierSelect = q('#light-modifier');
    const colorChips = [...document.querySelectorAll('#light-colors .color-chip')];
    const canvas = q('#scene');
    const undo = q('#undo');
    const drawingStart = q('#drawing-start');
    const photoSave = q('#photo-save');
    const drawingReturn = q('#drawing-return');
    const drawingLayer = q('#drawing-layer');
    const topControls = q('#top-controls');
    const toast = q('#toast');
    const saveNotice = q('#save-notice');
    const saveFallback = q('#save-fallback');
    const srStatus = q('#sr-status');
    const hintStyle = getComputedStyle(hint);
    const canvasStyle = getComputedStyle(canvas);
    const orbitStyle = getComputedStyle(orbit);
    const rangeStyle = getComputedStyle(range);
    const brightnessStyle = getComputedStyle(brightness);
    const undoStyle = getComputedStyle(undo);
    const drawingStartStyle = getComputedStyle(drawingStart);
    const photoStyle = getComputedStyle(photoSave);
    const modelTriggerStyle = getComputedStyle(modelTrigger);
    const modelTitle = q('#model-title');
    const returnStyle = getComputedStyle(drawingReturn);
    const undoIcon = q('#undo .button-icon');
    const drawingIcon = q('#drawing-start .button-icon');
    const photoIcon = q('#photo-save .button-icon');
    const returnIcon = q('#drawing-return .button-icon');
    const labelInside = (button, label) => {
      if (!button || !label) return false;
      const b = button.getBoundingClientRect();
      const l = label.getBoundingClientRect();
      return (
        l.width > 0 &&
        l.height > 0 &&
        l.left >= b.left - 0.5 &&
        l.right <= b.right + 0.5 &&
        l.top >= b.top - 0.5 &&
        l.bottom <= b.bottom + 0.5
      );
    };
    const overflowing = [];
    for (const sel of [
      '#undo',
      '#undo .button-label',
      '#drawing-start',
      '#drawing-start .button-label',
      '#analysis-trigger .button-label',
      '#analysis-done',
      '.analysis-mode',
      '.analysis-slider .height-label',
      '.analysis-action',
      '#photo-save',
      '#photo-save .button-label',
      '#model-trigger',
      '#model-trigger .button-label',
      '#model-done',
      '.model-title',
      '.model-note',
      '.model-name',
      '.model-kind',
      '#drawing-return',
      '#drawing-return .button-label',
      '#light-trigger',
      '#light-done',
      '.light-title',
      '.light-number',
      '.height-label',
      '.brightness-value',
      '.control-label',
      '.lamp-index',
      '.lamp-state',
      '.light-add',
      '.light-add span',
      '.color-chip',
      '.color-name',
      '.orbit-caption',
      '.height-ends',
      '.hint',
      '.toast',
      '.save-notice',
      '.save-fallback-title',
      '.save-fallback-text',
      '.save-fallback-hint',
      '#save-to-files',
      '#save-fallback-close',
      '.photo-format-title',
      '.photo-format-note',
      '.ratio-button',
      '.ratio-name',
      '.ratio-hint',
      '#photo-format-cancel',
    ]) {
      const element = q(sel);
      if (!element || !isVisible(element)) continue;
      const st = getComputedStyle(element);
      const clippedY = st.overflowY !== 'visible' && element.scrollHeight > element.clientHeight + 1;
      if (element.scrollWidth > element.clientWidth + 1 || clippedY) {
        overflowing.push({
          sel,
          sw: element.scrollWidth,
          cw: element.clientWidth,
          sh: element.scrollHeight,
          ch: element.clientHeight,
        });
      }
    }
    const controlsOutOfViewport = [
      ...document.querySelectorAll('button, input, [role="slider"], a, select, textarea'),
    ]
      .filter((element) => {
        if (!isVisible(element)) return false;
        // Панель «Модель» с 14 карточками (этап 7) прокручивается по вертикали: карточки ниже
        // сгиба штатно доступны прокруткой, а не находятся «вне окна». Их доступность после
        // scrollIntoView проверяет раздел 15 (как и для текста 200%).
        if (element.closest('#model-panel, #analysis-panel')) return false;
        const r = element.getBoundingClientRect();
        return r.left < -0.5 || r.top < -0.5 || r.right > innerWidth + 0.5 || r.bottom > innerHeight + 0.5;
      })
      .map((element) => element.id || element.tagName);

    return {
      app: {
        layout: app.dataset.layout,
        narrow: app.dataset.narrow,
        phone: app.dataset.phone,
        panel: app.dataset.panel,
        panelKind: app.dataset.panelKind,
        ready: app.dataset.ready,
        mode: app.dataset.mode,
        textScale: app.dataset.textScale,
        canUndo: app.dataset.canUndo,
      },
      rects: {
        canvas: rect('#scene'),
        trigger: rect('#light-trigger'),
        photoSave: rect('#photo-save'),
        modelTrigger: rect('#model-trigger'),
        modelPanel: rect('#model-panel'),
        modelDone: rect('#model-done'),
        modelCards: modelCards.map((card) => {
          const r = card.getBoundingClientRect();
          return { x: +r.x.toFixed(2), y: +r.y.toFixed(2), width: +r.width.toFixed(2), height: +r.height.toFixed(2), top: +r.top.toFixed(2), left: +r.left.toFixed(2), right: +r.right.toFixed(2), bottom: +r.bottom.toFixed(2) };
        }),
        undo: rect('#undo'),
        drawingStart: rect('#drawing-start'),
        analysisTrigger: rect('#analysis-trigger'),
        topRight: rect('.top-right'),
        drawingReturn: rect('#drawing-return'),
        topControls: rect('#top-controls'),
        hint: rect('#hint'),
        panel: rect('#light-panel'),
        orbit: rect('#orbit'),
        height: rect('#light-height'),
        brightness: rect('#light-brightness'),
        brightnessValue: rect('#light-brightness-value'),
        done: rect('#light-done'),
        lightAdd: rect('#light-add'),
        lampTile1: rect('#lamp-list [data-lamp="primary"]'),
        lampSelect1: rect('#lamp-select-1'),
        lampToggle1: rect('#lamp-toggle-1'),
        lampTile2: rect('#lamp-tile-2'),
        lampSelect2: rect('#lamp-select-2'),
        lampToggle2: rect('#lamp-toggle-2'),
        lightRemove: rect('#light-remove'),
        lampTile3: rect('#lamp-tile-3'),
        lampSelect3: rect('#lamp-select-3'),
        lampToggle3: rect('#lamp-toggle-3'),
        lightRemove3: rect('#light-remove-3'),
        customColor: rect('#light-color-custom'),
        colorValue: rect('#light-color-value'),
        typeSelect: rect('#light-type'),
        modifierSelect: rect('#light-modifier'),
        colorChips: colorChips.map((chip) => {
          const r = chip.getBoundingClientRect();
          return {
            x: +r.x.toFixed(2),
            y: +r.y.toFixed(2),
            width: +r.width.toFixed(2),
            height: +r.height.toFixed(2),
            top: +r.top.toFixed(2),
            left: +r.left.toFixed(2),
            right: +r.right.toFixed(2),
            bottom: +r.bottom.toFixed(2),
          };
        }),
        lamp: rect('#orbit-lamp'),
        toast: rect('#toast'),
        saveNotice: rect('#save-notice'),
        saveFallback: rect('#save-fallback'),
        saveToFiles: rect('#save-to-files'),
        saveFallbackClose: rect('#save-fallback-close'),
        lightNumber: rect('.light-number'),
        lightTitle: rect('#light-title'),
        heightLabel: rect('.height-label'),
        orbitCaption: rect('.orbit-caption'),
        analysisPanel: rect('#analysis-panel'),
        analysisDone: rect('#analysis-done'),
        analysisThreshold: rect('#analysis-threshold'),
        analysisThresholdWrap: rect('#analysis-panel [data-analysis-control="threshold"]'),
        analysisSquint: rect('#analysis-squint'),
        analysisMirror: rect('#analysis-mirror'),
        analysisReset: rect('#analysis-reset'),
        analysisModes: analysisModes.map((button) => {
          const r = button.getBoundingClientRect();
          return {
            mode: button.dataset.analysisMode,
            x: +r.x.toFixed(2),
            y: +r.y.toFixed(2),
            width: +r.width.toFixed(2),
            height: +r.height.toFixed(2),
            top: +r.top.toFixed(2),
            left: +r.left.toFixed(2),
            right: +r.right.toFixed(2),
            bottom: +r.bottom.toFixed(2),
          };
        }),
      },
      visible: {
        trigger: visible('#light-trigger'),
        analysisTrigger: visible('#analysis-trigger'),
        analysisPanel: visible('#analysis-panel'),
        analysisDone: visible('#analysis-done'),
        analysisThreshold: visible('#analysis-threshold'),
        analysisSquint: visible('#analysis-squint'),
        analysisMirror: visible('#analysis-mirror'),
        analysisReset: visible('#analysis-reset'),
        photoSave: visible('#photo-save'),
        modelTrigger: visible('#model-trigger'),
        modelPanel: visible('#model-panel'),
        modelDone: visible('#model-done'),
        hint: visible('#hint'),
        panel: visible('#light-panel'),
        loading: visible('#loading'),
        done: visible('#light-done'),
        orbit: visible('#orbit'),
        height: visible('#light-height'),
        brightness: visible('#light-brightness'),
        lightAdd: visible('#light-add'),
        lampTile2: visible('#lamp-tile-2'),
        lightRemove: visible('#light-remove'),
        lampTile3: visible('#lamp-tile-3'),
        lightRemove3: visible('#light-remove-3'),
        customColor: visible('#light-color-custom'),
        typeSelect: visible('#light-type'),
        modifierSelect: visible('#light-modifier'),
        fatal: visible('#fatal'),
        undo: visible('#undo'),
        drawingStart: visible('#drawing-start'),
        drawingReturn: visible('#drawing-return'),
        drawingLayer: visible('#drawing-layer'),
        topControls: visible('#top-controls'),
        toast: visible('#toast'),
        saveNotice: visible('#save-notice'),
        saveFallback: visible('#save-fallback'),
      },
      hidden: {
        trigger: trigger.hidden,
        analysisTrigger: analysisTrigger.hidden,
        analysisPanel: analysisPanel.hidden,
        photoSave: photoSave.hidden,
        modelTrigger: modelTrigger.hidden,
        modelPanel: modelPanel.hidden,
        panel: panel.hidden,
        fatal: q('#fatal').hidden,
        undo: undo.hidden,
        drawingStart: drawingStart.hidden,
        drawingLayer: drawingLayer.hidden,
        drawingReturn: drawingReturn.hidden,
        topControls: topControls.hidden,
        toast: toast.hidden,
        lampTile2: tile2.hidden,
        lampTile3: tile3.hidden,
        lightAdd: lightAdd.hidden,
        lightRemove: lightRemove.hidden,
        lightRemove3: lightRemove3.hidden,
      },
      attrs: {
        triggerExpanded: trigger.getAttribute('aria-expanded'),
        triggerControls: trigger.getAttribute('aria-controls'),
        hintAriaHidden: hint.getAttribute('aria-hidden'),
        hintOpacity: +Number(hintStyle.opacity).toFixed(3),
        hintText: hint.textContent.trim().replace(/\s+/g, ' '),
        panelRole: panel.getAttribute('role'),
        panelLabelledby: panel.getAttribute('aria-labelledby'),
        panelTitle: q('#light-title').textContent.trim(),
        doneText: q('#light-done').textContent.trim(),
        triggerText: trigger.innerText.trim(),
        orbitRole: orbit.getAttribute('role'),
        orbitLabel: orbit.getAttribute('aria-label'),
        orbitDescribedby: orbit.getAttribute('aria-describedby'),
        orbitNow: orbit.getAttribute('aria-valuenow'),
        orbitMin: orbit.getAttribute('aria-valuemin'),
        orbitMax: orbit.getAttribute('aria-valuemax'),
        orbitText: orbit.getAttribute('aria-valuetext'),
        lightNumber: q('#light-number').textContent.trim(),
        heightLabel: q('label[for="light-height"]').textContent.trim(),
        heightValue: range.value,
        heightText: range.getAttribute('aria-valuetext'),
        heightFill: range.style.getPropertyValue('--fill'),
        brightnessLabel: q('label[for="light-brightness"]').textContent.trim(),
        brightnessValue: brightnessValue.textContent.trim(),
        brightnessText: brightness.getAttribute('aria-valuetext'),
        brightnessFill: brightness.style.getPropertyValue('--fill'),
        brightnessMin: brightness.getAttribute('min'),
        brightnessMax: brightness.getAttribute('max'),
        brightnessStep: brightness.getAttribute('step'),
        lampActive: panel.dataset.activeLamp,
        lampActiveEnabled: panel.dataset.activeEnabled,
        lamp1State: q('#lamp-state-1').textContent.trim(),
        lamp2State: q('#lamp-state-2').textContent.trim(),
        lamp1TileActive: q('#lamp-list [data-lamp="primary"]').dataset.active,
        lamp1TileEnabled: q('#lamp-list [data-lamp="primary"]').dataset.enabled,
        lamp2TileActive: tile2.dataset.active,
        lamp2TileEnabled: tile2.dataset.enabled,
        lamp1Selected: q('#lamp-select-1').getAttribute('aria-pressed'),
        lamp2Selected: q('#lamp-select-2').getAttribute('aria-pressed'),
        lamp1ToggleChecked: q('#lamp-toggle-1').getAttribute('aria-checked'),
        lamp2ToggleChecked: q('#lamp-toggle-2').getAttribute('aria-checked'),
        lamp1ToggleRole: q('#lamp-toggle-1').getAttribute('role'),
        lamp2ToggleRole: q('#lamp-toggle-2').getAttribute('role'),
        lamp1ToggleLabel: q('#lamp-toggle-1').getAttribute('aria-label'),
        lamp2ToggleLabel: q('#lamp-toggle-2').getAttribute('aria-label'),
        lamp3State: q('#lamp-state-3').textContent.trim(),
        lamp3TileActive: tile3.dataset.active,
        lamp3TileEnabled: tile3.dataset.enabled,
        lamp3Selected: q('#lamp-select-3').getAttribute('aria-pressed'),
        lamp3ToggleChecked: q('#lamp-toggle-3').getAttribute('aria-checked'),
        lamp3ToggleLabel: q('#lamp-toggle-3').getAttribute('aria-label'),
        lightRemove3Label: lightRemove3.getAttribute('aria-label'),
        lightAddText: lightAdd.innerText.trim().replace(/\s+/g, ' '),
        lightAddHasIcon: !!q('#light-add svg'),
        lightRemoveLabel: lightRemove.getAttribute('aria-label'),
        lightRemoveHasIcon: !!q('#light-remove svg'),
        orbitOtherHidden: q('#orbit-other').hasAttribute('hidden'),
        orbitOtherTransform: q('#orbit-other').getAttribute('transform'),
        orbitOther2Hidden: q('#orbit-other-2').hasAttribute('hidden'),
        orbitOther2Transform: q('#orbit-other-2').getAttribute('transform'),
        orbitOtherDotFill: q('#orbit-other-dot').style.fill,
        orbitOther2DotFill: q('#orbit-other-2-dot').style.fill,
        orbitOtherOpacity: q('#orbit-other').style.opacity,
        orbitOther2Opacity: q('#orbit-other-2').style.opacity,
        customColorValue: customColor.value,
        colorValueText: colorValue.textContent.trim(),
        colorValueFor: colorValue.getAttribute('for'),
        customColorLabel: customColor.labels && customColor.labels[0] ? customColor.labels[0].innerText.trim().replace(/\s+/g, ' ') : null,
        typeValue: typeSelect.value,
        modifierValue: modifierSelect.value,
        typeLabel: (() => {
          const label = typeSelect.labels && typeSelect.labels[0];
          const caption = label && label.querySelector('.control-label');
          return caption ? caption.textContent.trim().replace(/\s+/g, ' ') : null;
        })(),
        modifierLabel: (() => {
          const label = modifierSelect.labels && modifierSelect.labels[0];
          const caption = label && label.querySelector('.control-label');
          return caption ? caption.textContent.trim().replace(/\s+/g, ' ') : null;
        })(),
        typeOptions: [...typeSelect.options].map((option) => option.value + ':' + option.textContent.trim()),
        modifierOptions: [...modifierSelect.options].map((option) => option.value + ':' + option.textContent.trim()),
        colors: colorChips.map((chip) => ({
          id: chip.dataset.color,
          pressed: chip.getAttribute('aria-pressed'),
          label: chip.innerText.trim().replace(/\s+/g, ' '),
          checkVisible: getComputedStyle(chip.querySelector('.color-check')).display !== 'none',
          bg: getComputedStyle(chip).backgroundColor,
          color: getComputedStyle(chip).color,
        })),
        lampTransform: q('#orbit-lamp').getAttribute('transform'),
        ray: {
          x1: q('#orbit-ray').getAttribute('x1'),
          y1: q('#orbit-ray').getAttribute('y1'),
          x2: q('#orbit-ray').getAttribute('x2'),
          y2: q('#orbit-ray').getAttribute('y2'),
        },
        undoDisabled: undo.disabled,
        undoAriaDisabled: undo.getAttribute('aria-disabled'),
        undoAriaLabel: undo.getAttribute('aria-label'),
        undoText: undo.innerText.trim().replace(/\s+/g, ' '),
        undoLabelInside: labelInside(undo, q('#undo .button-label')),
        undoHasIcon: !!q('#undo svg'),
        photoAriaLabel: photoSave.getAttribute('aria-label'),
        modelExpanded: modelTrigger.getAttribute('aria-expanded'),
        modelControls: modelTrigger.getAttribute('aria-controls'),
        modelAriaLabel: modelTrigger.getAttribute('aria-label'),
        modelText: modelTrigger.innerText.trim().replace(/\s+/g, ' '),
        modelRole: modelPanel.getAttribute('role'),
        modelLabelledby: modelPanel.getAttribute('aria-labelledby'),
        modelTitleText: modelTitle.textContent.trim(),
        modelDoneText: q('#model-done').textContent.trim(),
        modelGridRole: q('#model-grid').getAttribute('role'),
        modelGridLabelledby: q('#model-grid').getAttribute('aria-labelledby'),
        modelNoteText: q('#model-note').textContent.trim(),
        modelPressed: modelCards.map((card) => card.dataset.subject + ':' + card.getAttribute('aria-pressed')).join('|'),
        modelCardLabels: modelCards.map((card) => card.getAttribute('aria-label')),
        modelThumbsReady: [...document.querySelectorAll('#model-panel img[data-thumb]')].map((img) => img.complete && img.naturalWidth > 0),
        photoText: photoSave.innerText.trim().replace(/\s+/g, ' '),
        photoLabelInside: labelInside(photoSave, q('#photo-save .button-label')),
        photoHasIcon: !!q('#photo-save svg'),
        photoIconStroke: photoIcon ? getComputedStyle(photoIcon).stroke : null,
        photoColor: photoStyle.color,
        photoBg: photoStyle.backgroundColor,
        photoFontSize: photoStyle.fontSize,
        photoDisabled: photoSave.disabled,
        modelColor: modelTriggerStyle.color,
        modelBg: modelTriggerStyle.backgroundColor,
        modelTitleColor: getComputedStyle(modelTitle).color,
        modelDoneBg: getComputedStyle(q('#model-done')).backgroundColor,
        modelNoteColor: getComputedStyle(q('#model-note')).color,
        drawingStartAriaLabel: drawingStart.getAttribute('aria-label'),
        drawingStartText: drawingStart.innerText.trim().replace(/\s+/g, ' '),
        drawingStartLabelInside: labelInside(drawingStart, q('#drawing-start .button-label')),
        drawingStartHasIcon: !!q('#drawing-start svg'),
        drawingReturnAriaLabel: drawingReturn.getAttribute('aria-label'),
        drawingReturnText: drawingReturn.innerText.trim().replace(/\s+/g, ' '),
        drawingReturnLabelInside: labelInside(drawingReturn, q('#drawing-return .button-label')),
        drawingReturnHasIcon: !!q('#drawing-return svg'),
        canvasLabel: canvas.getAttribute('aria-label'),
        liveStatus: srStatus.textContent.trim(),
        liveRole: srStatus.getAttribute('role'),
        liveAriaLive: srStatus.getAttribute('aria-live'),
        toastText: toast.textContent.trim(),
        toastAriaHidden: toast.getAttribute('aria-hidden'),
        saveNoticeText: saveNotice.textContent.trim(),
        saveNoticeAriaHidden: saveNotice.getAttribute('aria-hidden'),
        saveFallbackOpen: saveFallback.open === true,
        saveFallbackRole: saveFallback.getAttribute('role'),
        saveFallbackLabelledby: saveFallback.getAttribute('aria-labelledby'),
        saveFallbackTitle: q('#save-fallback-title').textContent.trim(),
        saveFallbackText: q('#save-fallback-text').textContent.trim(),
        saveHintHidden: q('#save-fallback-hint').hidden,
        saveHintText: q('#save-fallback-hint').textContent.trim(),
        saveFilesText: q('#save-to-files').textContent.trim(),
        saveFallbackCloseText: q('#save-fallback-close').textContent.trim(),
        undoColor: undoStyle.color,
        undoIconStroke: undoIcon ? getComputedStyle(undoIcon).stroke : null,
        undoBg: undoStyle.backgroundColor,
        drawingIconStroke: drawingIcon ? getComputedStyle(drawingIcon).stroke : null,
        returnBg: returnStyle.backgroundColor,
        returnColor: returnStyle.color,
        returnIconStroke: returnIcon ? getComputedStyle(returnIcon).stroke : null,
        analysisExpanded: analysisTrigger.getAttribute('aria-expanded'),
        analysisControls: analysisTrigger.getAttribute('aria-controls'),
        analysisTriggerText: analysisTrigger.innerText.trim().replace(/\s+/g, ' '),
        analysisTriggerAriaLabel: analysisTrigger.getAttribute('aria-label'),
        analysisTriggerLabelInside: labelInside(analysisTrigger, q('#analysis-trigger .button-label')),
        analysisTriggerHasIcon: !!q('#analysis-trigger svg'),
        analysisTitleText: q('#analysis-title').textContent.trim(),
        analysisDoneText: analysisDone.textContent.trim(),
        analysisPanelRole: analysisPanel.getAttribute('role'),
        analysisPanelLabelledby: analysisPanel.getAttribute('aria-labelledby'),
        analysisMode: analysisPanel.dataset.analysisMode,
        analysisModePressed: analysisModes.map((button) => `${button.dataset.analysisMode}:${button.getAttribute('aria-pressed')}`).join('|'),
        analysisModeLabels: analysisModes.map((button) => button.innerText.trim().replace(/\s+/g, ' ')),
        analysisModesRole: q('#analysis-modes').getAttribute('role'),
        analysisModesLabel: q('#analysis-modes').getAttribute('aria-label'),
        thresholdLabel: q('label[for="analysis-threshold"]').textContent.trim(),
        thresholdValue: analysisThreshold.value,
        thresholdText: analysisThreshold.getAttribute('aria-valuetext'),
        thresholdOutput: analysisThresholdValue.textContent.trim(),
        thresholdFill: analysisThreshold.style.getPropertyValue('--fill'),
        thresholdHidden: analysisThresholdWrap.hidden,
        squintLabel: q('label[for="analysis-squint"]').textContent.trim(),
        squintValue: analysisSquint.value,
        squintText: analysisSquint.getAttribute('aria-valuetext'),
        squintOutput: analysisSquintValue.textContent.trim(),
        squintFill: analysisSquint.style.getPropertyValue('--fill'),
        squintDescribedby: analysisSquint.getAttribute('aria-describedby'),
        mirrorPressed: analysisMirror.getAttribute('aria-pressed'),
        resetDataset: analysisPanel.dataset.analysisReset,
        analysisMirrorText: analysisMirror.innerText.trim().replace(/\s+/g, ' '),
        analysisResetText: analysisReset.innerText.trim().replace(/\s+/g, ' '),
        undoFontSize: undoStyle.fontSize,
        drawingFontSize: drawingStartStyle.fontSize,
        triggerFontSizeComputed: getComputedStyle(trigger).fontSize,
        returnFontSize: returnStyle.fontSize,
      },
      activeElement: document.activeElement ? document.activeElement.id || document.activeElement.tagName : null,
      viewport: {
        w: innerWidth,
        h: innerHeight,
        dpr: devicePixelRatio,
        scrollX,
        scrollY,
        scale: visualViewport ? +visualViewport.scale.toFixed(3) : 1,
        docW: document.documentElement.scrollWidth,
        docH: document.documentElement.scrollHeight,
      },
      buffer: { w: canvas.width, h: canvas.height },
      context: (() => {
        const gl = canvas.getContext('webgl2');
        const attrs = gl ? gl.getContextAttributes() : null;
        return attrs ? { antialias: attrs.antialias === true, alpha: attrs.alpha === true } : null;
      })(),
      focusables: focusable.map((element) => element.id || element.tagName),
      controlsCount: document.querySelectorAll('button, input, [role="slider"], a, select, textarea').length,
      visibleControls,
      overflowing,
      controlsOutOfViewport,
      panelScroll: {
        h: panel.scrollHeight,
        ch: panel.clientHeight,
        w: panel.scrollWidth,
        cw: panel.clientWidth,
      },
      modelScroll: {
        h: modelPanel.scrollHeight,
        ch: modelPanel.clientHeight,
        w: modelPanel.scrollWidth,
        cw: modelPanel.clientWidth,
      },
      analysisScroll: {
        h: analysisPanel.scrollHeight,
        ch: analysisPanel.clientHeight,
        w: analysisPanel.scrollWidth,
        cw: analysisPanel.clientWidth,
        top: analysisPanel.scrollTop,
      },
      css: {
        canvasTouchAction: canvasStyle.touchAction,
        orbitTouchAction: orbitStyle.touchAction,
        rangeTouchAction: rangeStyle.touchAction,
        brightnessTouchAction: brightnessStyle.touchAction,
        bodyTouchAction: getComputedStyle(document.body).touchAction,
        panelRadius: getComputedStyle(panel).borderRadius,
        panelBackground: getComputedStyle(panel).backgroundImage,
        triggerBg: getComputedStyle(trigger).backgroundColor,
        triggerColor: getComputedStyle(trigger).color,
        doneBg: getComputedStyle(q('#light-done')).backgroundColor,
        doneColor: getComputedStyle(q('#light-done')).color,
        numberColor: getComputedStyle(q('.light-number')).color,
        titleColor: getComputedStyle(q('.light-title')).color,
        labelColor: getComputedStyle(q('.height-label')).color,
        endsColor: getComputedStyle(q('.height-ends')).color,
        captionColor: getComputedStyle(q('.orbit-caption')).color,
        orbitLabelFill: getComputedStyle(q('.orbit-label')).fill,
        orbitDiscFill: getComputedStyle(q('.orbit-disc')).fill,
        labelFontSize: getComputedStyle(q('.height-label')).fontSize,
        hintFontSize: hintStyle.fontSize,
        triggerFontSize: getComputedStyle(trigger).fontSize,
        undoFontSizeDeclared: undoStyle.fontSize,
        undoWeight: undoStyle.fontWeight,
        undoBgDeclared: undoStyle.backgroundColor,
        undoBorderRadius: undoStyle.borderRadius,
        undoCursor: undoStyle.cursor,
        returnCursor: returnStyle.cursor,
        toastFontSize: getComputedStyle(toast).fontSize,
        lightNumberFontSize: getComputedStyle(q('.light-number')).fontSize,
        lightTitleFontSize: getComputedStyle(q('.light-title')).fontSize,
        controlLabelColor: getComputedStyle(q('.control-label')).color,
        brightnessValueColor: getComputedStyle(brightnessValue).color,
        lightAddColor: getComputedStyle(lightAdd).color,
      },
      bodyText: document.body.innerText.replace(/\s+/g, ' ').trim(),
      viewportMeta: q('meta[name="viewport"]').content,
    };
  });
}

function makeTouch(cdp) {
  const dispatch = async (type, points) => {
    await cdp.send('Input.dispatchTouchEvent', {
      type,
      touchPoints: points.map((point) => ({
        x: point.x,
        y: point.y,
        id: point.id,
        radiusX: 8,
        radiusY: 8,
        force: 1,
      })),
    });
  };
  return {
    start: (points) => dispatch('touchStart', points),
    move: (points) => dispatch('touchMove', points),
    end: (points = []) => dispatch('touchEnd', points),
  };
}

const lerp = (a, b, t) => a + (b - a) * t;

async function newCdp(page) {
  return page.context().newCDPSession(page);
}

async function touchDrag(page, from, to, { steps = 12, hold = 14, id = 1 } = {}) {
  const cdpSession = await newCdp(page);
  const touch = makeTouch(cdpSession);
  await touch.start([{ ...from, id }]);
  for (let i = 1; i <= steps; i += 1) {
    await wait(hold);
    const t = i / steps;
    await touch.move([{ x: lerp(from.x, to.x, t), y: lerp(from.y, to.y, t), id }]);
  }
  await wait(hold);
  await touch.end([]);
  await cdpSession.detach();
}

async function touchPinch(page, a0, b0, a1, b1, { steps = 8, hold = 14 } = {}) {
  const cdpSession = await newCdp(page);
  const touch = makeTouch(cdpSession);
  await touch.start([{ ...a0, id: 1 }]);
  await wait(hold);
  await touch.start([
    { ...a0, id: 1 },
    { ...b0, id: 2 },
  ]);
  for (let i = 1; i <= steps; i += 1) {
    await wait(hold);
    const t = i / steps;
    await touch.move([
      { x: lerp(a0.x, a1.x, t), y: lerp(a0.y, a1.y, t), id: 1 },
      { x: lerp(b0.x, b1.x, t), y: lerp(b0.y, b1.y, t), id: 2 },
    ]);
  }
  await wait(hold);
  await touch.end([]);
  await cdpSession.detach();
}

/** Два пальца двигаются вместе (без изменения расстояния между ними) — перенос кадра. */
async function touchTwoDrag(page, a0, b0, a1, b1, { steps = 10, hold = 16 } = {}) {
  const cdpSession = await newCdp(page);
  const touch = makeTouch(cdpSession);
  await touch.start([{ ...a0, id: 11 }]);
  await wait(hold);
  await touch.start([
    { ...a0, id: 11 },
    { ...b0, id: 12 },
  ]);
  await wait(hold);
  for (let i = 1; i <= steps; i += 1) {
    await wait(hold);
    const t = i / steps;
    await touch.move([
      { x: lerp(a0.x, a1.x, t), y: lerp(a0.y, a1.y, t), id: 11 },
      { x: lerp(b0.x, b1.x, t), y: lerp(b0.y, b1.y, t), id: 12 },
    ]);
  }
  await wait(hold);
  await touch.end([]);
  await cdpSession.detach();
}

function assertState(state, expected, tolerance = 0.05, label = 'состояние сцены') {
  check(state !== null && typeof state === 'object', `${label}: снимок есть в localStorage`, { state });
  const compare = (actual, wanted, path) => {
    if (typeof wanted === 'number') {
      check(near(actual, wanted, tolerance), `${label}: ${path} ≈ ${wanted} (±${tolerance})`, {
        actual,
        expected: wanted,
      });
      return;
    }
    if (wanted !== null && typeof wanted === 'object') {
      check(actual !== null && typeof actual === 'object', `${label}: ${path} — объект`, { actual, expected: wanted });
      for (const [key, value] of Object.entries(wanted)) compare(actual[key], value, `${path}.${key}`);
      return;
    }
    check(actual === wanted, `${label}: ${path} = ${wanted}`, { actual, expected: wanted });
  };
  for (const [key, value] of Object.entries(expected)) compare(state[key], value, key);
}

function translateXY(transform) {
  const match = String(transform).match(/translate\(([-\d.]+)\s+([-\d.]+)\)/);
  return match ? [Number(match[1]), Number(match[2])] : null;
}

function serialize(section, data) {
  record(section, 'result', data);
  log(section, JSON.stringify(data));
}

/* ------------------------------------------------------------------ */
/* HTTP-проверки LAN-адреса                                            */
/* ------------------------------------------------------------------ */

async function checkHttp() {
  const section = 'HTTP';
  const index = await fetch(BASE_URL);
  check(index.status === 200, 'главная страница отвечает 200 по LAN-адресу', { status: index.status });
  const html = await index.text();
  check(html.includes('<canvas'), 'HTML содержит canvas сцены');
  check(html.includes('Проведи пальцем, чтобы повернуть модель'), 'HTML содержит текст подсказки этапа 6');
    for (const needle of ['Отменить', 'Для рисования', 'Вернуться', 'В Фото', 'Файлы', 'Добавить свет', 'Яркость', 'Цвет', 'Модель', 'Обрубовка', 'плоскостная голова', 'Давид', 'Анатомия женщины', 'Анатомия мужчины', 'учебный этюд', 'Череп', 'анатомия', 'Губы', 'фрагмент', 'Глаз', 'Нос', 'фрагмент лица', 'Ухо', 'рельеф', 'Яблоко', 'Лимон', 'натюрморт', 'Куб', 'Шар']) {
    check(html.includes(needle), `HTML этапа 7 содержит «${needle}»`);
  }
  for (const removedText of ['Портрет модели', 'женщина с пучком', 'мужской портрет', 'Илья', 'Гудон', 'обрубовка по Гудону', 'Гипсовая девушка', 'Гипсовая девушка — бюст']) {
    check(!html.includes(removedText), `HTML не содержит удалённой модели «${removedText}»`);
  }
  for (const removedId of ['model_woman', 'ilya', 'female_plaster']) {
    check(
      !html.includes(`id="model-card-${removedId}"`) &&
        !html.includes(`data-subject="${removedId}"`) &&
        !html.includes(`data-thumb="ui/models/${removedId}.png"`),
      `в HTML нет карточки, data-subject и миниатюры удалённой модели ${removedId}`,
    );
  }
  const modelCardCount = (html.match(/class="model-card"/g) || []).length;
  check(modelCardCount === 13 && SUBJECT_IDS.length === 13, 'в HTML ровно тринадцать карточек моделей', { modelCardCount });
  check(
    html.includes('id="undo"') &&
      html.includes('id="drawing-start"') &&
      html.includes('id="drawing-return"') &&
      html.includes('id="photo-save"') &&
      html.includes('id="model-trigger"') &&
      html.includes('id="model-panel"') &&
      html.includes('id="model-done"') &&
      html.includes('id="save-fallback"'),
    'в HTML есть кнопки «Отменить», «Для рисования», «Вернуться», «В Фото», «Модель», панель модели и окно запасного сохранения',
  );
  check(!html.includes('id="hair-toggle"') && !/Волосы|причёс/i.test(html), 'переключателя «Волосы» и причёски в HTML этапа 6 нет');
  for (const subject of SUBJECT_IDS) {
    check(
      html.includes(`id="model-card-${subject}"`) && html.includes(`data-subject="${subject}"`) && html.includes(`data-thumb="ui/models/${subject}.png"`),
      `в HTML есть карточка модели «${subject}» с миниатюрой`,
    );
  }
  check(
    html.includes('id="model-grid"') && html.includes('role="group"') && html.includes('aria-labelledby="model-note"'),
    'карточки моделей объединены в группу role="group" с подписью',
  );
  check(
    html.includes('id="photo-format"') &&
      html.includes('id="photo-format-title"') &&
      html.includes('id="photo-format-note"') &&
      html.includes('id="photo-format-cancel"') &&
      html.includes('id="photo-format-save"') &&
      html.includes('id="photo-ratio-free"') &&
      html.includes('data-ratio="free"') &&
      html.includes('data-photo-variant="clean"') &&
      html.includes('data-photo-variant="tonal"') &&
      html.includes('data-photo-variant="study"') &&
      html.includes('id="save-to-files"') &&
      html.includes('id="save-fallback-close"'),
    'в HTML есть окно выбора формата и вида снимка с заголовком, пояснением, форматом «Свободно», тремя видами, «Отменой» и «Сохранить PNG»',
  );
  for (const [ratioId, elementId, label] of [
    ['free', 'photo-ratio-free', 'Свободно'],
    ['1:1', 'photo-ratio-1-1', '1:1'],
    ['4:5', 'photo-ratio-4-5', '4:5'],
    ['2:3', 'photo-ratio-2-3', '2:3'],
    ['3:4', 'photo-ratio-3-4', '3:4'],
    ['16:9', 'photo-ratio-16-9', '16:9'],
  ]) {
    check(
      html.includes(`id="${elementId}"`) &&
        html.includes(`data-ratio="${ratioId}"`) &&
        html.includes(`>${label}<`),
      `в HTML есть кнопка формата ${ratioId} («${label}»)` ,
    );
  }
  for (const [variantId, elementId, label] of [
    ['clean', 'photo-variant-clean', 'Чистый'],
    ['tonal', 'photo-variant-tonal', 'С тоном'],
    ['study', 'photo-variant-study', 'Учебный'],
  ]) {
    check(
      html.includes(`id="${elementId}"`) &&
        html.includes(`data-photo-variant="${variantId}"`) &&
        html.includes(label),
      `в HTML есть кнопка вида снимка «${label}» (${variantId})`,
    );
  }
  check(
    html.includes('id="light-number"') &&
      html.includes('id="lamp-select-1"') &&
      html.includes('id="lamp-toggle-1"') &&
      html.includes('id="lamp-select-2"') &&
      html.includes('id="lamp-toggle-2"') &&
      html.includes('id="lamp-tile-2"') &&
      html.includes('id="lamp-select-3"') &&
      html.includes('id="lamp-toggle-3"') &&
      html.includes('id="lamp-state-3"') &&
      html.includes('id="lamp-tile-3"') &&
      html.includes('id="light-remove-3"') &&
      html.includes('id="light-add"') &&
      html.includes('id="light-remove"') &&
      html.includes('id="orbit-other"') &&
      html.includes('id="orbit-other-2"'),
    'в HTML есть список из трёх ламп с выключателями, «Добавить свет», удаление второй и третьей лампы и две «другие» точки на схеме',
  );
  check(
    html.includes('id="light-brightness"') &&
      html.includes('id="light-brightness-value"') &&
      html.includes('id="light-colors"') &&
      html.includes('id="color-white"') &&
      html.includes('id="color-warm"') &&
      html.includes('id="color-cool"') &&
      html.includes('id="light-color-custom"') &&
      html.includes('type="color"') &&
      html.includes('id="light-color-value"') &&
      html.includes('for="light-color-custom"') &&
      html.includes('id="light-type"') &&
      html.includes('id="light-modifier"') &&
      html.includes('id="light-character"') &&
      !html.includes('Естественный свет</option>') &&
      html.includes('>Солнце</option>') &&
      html.includes('>Лампочка</option>') &&
      html.includes('>Прожектор</option>') &&
      html.includes('>Без насадки</option>') &&
      html.includes('>Октобокс</option>') &&
      html.includes('>Софтбокс</option>') &&
      html.includes('>Портретная тарелка</option>') &&
      html.includes('for="light-brightness"'),
    'в HTML есть яркость, три цвета, свой RGB, тип света без «Естественного света», насадки и подсказка о характере света',
  );
  check(
    !/галере|объектив|мимик|взгляд|улыбк|по лумису|венера|рубенс|федотов|мои работы|сохранить сцену|экспорт/i.test(
      html.replace(/data-thumb="[^"]*"/g, ''),
    ),
    'в HTML нет элементов этапов 7–18',
  );

  const modelResults = [];
  let totalHeadTriangles = 0;
  for (const model of HEAD_MODELS) {
    const response = await fetch(new URL(model.file, BASE_URL));
    check(response.status === 200, `модель ${model.file} отдаётся по LAN-адресу`, { status: response.status });
    const bytes = Buffer.from(await response.arrayBuffer());
    const sha = crypto.createHash('sha256').update(bytes).digest('hex').toUpperCase();
    check(sha === model.sha256, `SHA-256 ${model.file} совпадает с проверенным файлом`, { sha, expected: model.sha256 });
    check(bytes.length === model.bytes, `размер ${model.file} — ${model.bytes} байт`, { length: bytes.length });
    const jsonLen = bytes.readUInt32LE(12);
    const gltf = JSON.parse(bytes.subarray(20, 20 + jsonLen).toString('utf8'));
    const prim = gltf.meshes[0].primitives[0];
    const tris = Math.round(gltf.accessors[prim.indices].count / 3);
    const verts = gltf.accessors[prim.attributes.POSITION].count;
    const indexType = gltf.accessors[prim.indices].componentType;
    totalHeadTriangles += tris;
    check(tris === model.triangles, `${model.file}: ${model.triangles} треугольников — как заявлено в тесте`, { tris });
    check(tris >= MIN_HEAD_TRIANGLES, `${model.file}: детализация не ниже порога ${MIN_HEAD_TRIANGLES} треугольников`, { tris, min: MIN_HEAD_TRIANGLES });
    check(verts === model.vertices, `${model.file}: ${model.vertices} вершин — как заявлено в тесте`, { verts, expected: model.vertices });
    check(
      indexType === model.indexType && indexType === (verts > 65535 ? 5125 : 5123),
      `${model.file}: индексы ${indexType === 5125 ? 'Uint32' : 'Uint16'} соответствуют числу вершин ${verts}`,
      { indexType, verts },
    );
    check(
      Object.keys(prim.attributes).sort().join(',') === 'NORMAL,POSITION',
      `${model.file}: в примитиве только POSITION и NORMAL (без UV, тангентов и красок)`,
      { attributes: Object.keys(prim.attributes) },
    );
    check(
      gltf.meshes.length === 1 &&
        gltf.meshes[0].primitives.length === 1 &&
        prim.mode === 4 &&
        !prim.extensions &&
        !(gltf.materials && gltf.materials.length) &&
        !(gltf.textures && gltf.textures.length) &&
        !(gltf.images && gltf.images.length) &&
        !(gltf.extensionsRequired && gltf.extensionsRequired.length),
      `${model.file}: один меш, один примитив TRIANGLES, без Draco, материалов и текстур`,
      { meshes: gltf.meshes.length, primitives: gltf.meshes[0].primitives.length, materials: gltf.materials?.length ?? 0 },
    );
    modelResults.push({ id: model.id, status: response.status, bytes: bytes.length, sha256: sha, triangles: tris, vertices: verts, indexType });
  }
  check(
    totalHeadTriangles === TOTAL_HEAD_TRIANGLES,
    `суммарная детализация пяти голов не деградировала: ${TOTAL_HEAD_TRIANGLES} треугольников (294 268 + 100 000 + 935 804 + 2 264 768 + 136 712)`,
    { totalHeadTriangles, expected: TOTAL_HEAD_TRIANGLES },
  );
  for (const model of FRAGMENT_MODELS) {
    const response = await fetch(new URL(model.file, BASE_URL));
    check(response.status === 200, `модель ${model.file} отдаётся по LAN-адресу`, { status: response.status });
    const bytes = Buffer.from(await response.arrayBuffer());
    const sha = crypto.createHash('sha256').update(bytes).digest('hex').toUpperCase();
    check(sha === model.sha256, `SHA-256 ${model.file} совпадает с проверенным файлом`, { sha, expected: model.sha256 });
    check(bytes.length === model.bytes, `размер ${model.file} — ${model.bytes} байт`, { length: bytes.length });
    const jsonLen = bytes.readUInt32LE(12);
    const gltf = JSON.parse(bytes.subarray(20, 20 + jsonLen).toString('utf8'));
    const prim = gltf.meshes[0].primitives[0];
    const tris = Math.round(gltf.accessors[prim.indices].count / 3);
    const verts = gltf.accessors[prim.attributes.POSITION].count;
    const indexType = gltf.accessors[prim.indices].componentType;
    check(tris === model.triangles, `${model.file}: ${model.triangles} треугольников — как заявлено в тесте (полная сетка источника)`, { tris });
    check(tris >= model.minTriangles, `${model.file}: предмет не упрощён — детализация не ниже своего порога ${model.minTriangles} треугольников`, { tris, min: model.minTriangles });
    check(verts === model.vertices, `${model.file}: ${model.vertices} вершин — как заявлено в тесте`, { verts, expected: model.vertices });
    check(
      indexType === model.indexType && indexType === (verts > 65535 ? 5125 : 5123),
      `${model.file}: индексы ${indexType === 5125 ? 'Uint32' : 'Uint16'} соответствуют числу вершин ${verts}`,
      { indexType, verts },
    );
    check(
      Object.keys(prim.attributes).sort().join(',') === 'NORMAL,POSITION',
      `${model.file}: в примитиве только POSITION и NORMAL (без UV, тангентов и красок)`,
      { attributes: Object.keys(prim.attributes) },
    );
    check(
      gltf.meshes.length === 1 &&
        gltf.meshes[0].primitives.length === 1 &&
        prim.mode === 4 &&
        !prim.extensions &&
        !(gltf.materials && gltf.materials.length) &&
        !(gltf.textures && gltf.textures.length) &&
        !(gltf.images && gltf.images.length) &&
        !(gltf.extensionsRequired && gltf.extensionsRequired.length),
      `${model.file}: один меш, один примитив TRIANGLES, без Draco, материалов и текстур`,
      { meshes: gltf.meshes.length, primitives: gltf.meshes[0].primitives.length, materials: gltf.materials?.length ?? 0 },
    );
    modelResults.push({ id: model.id, status: response.status, bytes: bytes.length, sha256: sha, triangles: tris, vertices: verts, indexType });
  }
  // Яблоко и лимон — оригинальные цветные PBR-модели с UV и встроенными
  // текстурами; лимон дополнительно сохранён с уточнённой сеткой Loop.
  for (const model of PROP_MODELS) {
    const response = await fetch(new URL(model.file, BASE_URL));
    check(response.status === 200, `модель ${model.file} отдаётся по LAN-адресу`, { status: response.status });
    const bytes = Buffer.from(await response.arrayBuffer());
    const sha = crypto.createHash('sha256').update(bytes).digest('hex').toUpperCase();
    check(sha === model.sha256, `SHA-256 ${model.file} совпадает с проверенным файлом`, { sha, expected: model.sha256 });
    check(bytes.length === model.bytes, `размер ${model.file} — ${model.bytes} байт`, { length: bytes.length });
    const jsonLen = bytes.readUInt32LE(12);
    const gltf = JSON.parse(bytes.subarray(20, 20 + jsonLen).toString('utf8'));
    const prim = gltf.meshes[0].primitives[0];
    const tris = Math.round(gltf.accessors[prim.indices].count / 3);
    const verts = gltf.accessors[prim.attributes.POSITION].count;
    const indexType = gltf.accessors[prim.indices].componentType;
    check(tris === model.triangles, `${model.file}: ${model.triangles} треугольников — как заявлено в тесте`, { tris });
    check(tris >= model.minTriangles, `${model.file}: детализация не ниже ${model.minTriangles} треугольников`, { tris, min: model.minTriangles });
    check(verts === model.vertices, `${model.file}: ${model.vertices} вершин — как заявлено в тесте`, { verts, expected: model.vertices });
    check(
      indexType === model.indexType && (indexType === 5123 || indexType === 5125),
      `${model.file}: индексный тип совпадает с исходным (${indexType === 5125 ? 'Uint32' : 'Uint16'})`,
      { indexType, verts },
    );
    const attributes = Object.keys(prim.attributes);
    check(
      attributes.includes('POSITION') && attributes.includes('NORMAL') && attributes.includes('TEXCOORD_0'),
      `${model.file}: сохранены позиции, нормали и UV для цветных текстур`,
      { attributes },
    );
    const material = gltf.materials?.[0];
    const pbr = material?.pbrMetallicRoughness;
    check(
      gltf.meshes.length === 1 &&
        gltf.meshes[0].primitives.length === 1 &&
        prim.mode === 4 &&
        gltf.materials?.length === 1 &&
        Boolean(pbr?.baseColorTexture) &&
        Boolean(pbr?.metallicRoughnessTexture) &&
        Boolean(material?.normalTexture) &&
        gltf.textures?.length === 3 &&
        gltf.images?.length === 3,
      `${model.file}: оригинальный материал с цветовой картой, картой шероховатости и картой нормалей`,
      { materials: gltf.materials?.length, textures: gltf.textures?.length, images: gltf.images?.length },
    );
    check(
      !(gltf.extensionsUsed || []).includes('KHR_draco_mesh_compression') &&
        !(gltf.extensionsRequired || []).includes('KHR_draco_mesh_compression'),
      `${model.file}: геометрия без Draco-сжатия`,
      { extensionsUsed: gltf.extensionsUsed ?? [] },
    );
    modelResults.push({ id: model.id, status: response.status, bytes: bytes.length, sha256: sha, triangles: tris, vertices: verts, indexType });
  }
  for (const thumb of SUBJECT_THUMBS) {
    const response = await fetch(new URL(thumb, BASE_URL));
    const bytes = Buffer.from(await response.arrayBuffer());
    const type = response.headers.get('content-type') || '';
    check(response.status === 200 && type.includes('image/png') && bytes.length > 2000, `миниатюра ${thumb} отдаётся как PNG`, { status: response.status, bytes: bytes.length, type });
  }
  for (const oldFile of REMOVED_MODELS) {
    const oldModelResponse = await fetch(new URL(oldFile, BASE_URL));
    const oldModelType = oldModelResponse.headers.get('content-type') || '';
    check(
      oldModelResponse.status === 404 || oldModelType.includes('text/html'),
      `удалённый файл ${oldFile} не отдаётся сборкой (404, только HTML-заглушка)`,
      { status: oldModelResponse.status, type: oldModelType },
    );
  }

  const creditsResponse = await fetch(new URL('CREDITS.md', BASE_URL));
  check(creditsResponse.status === 200, 'CREDITS.md доступен в собранном сайте', { status: creditsResponse.status });
  const credits = await creditsResponse.text();
  for (const needle of [
    'PRO.Konstantin.',
    'prokhorenkonstantin',
    '8e3a1c730a914c9583e930334c78a11a',
    'Thomas Flynn',
    'nebulousflynn',
    'd29af50360624e5e9b1855666475380d',
    'SMK',
    'Cleveland Museum of Art',
    '1926.53',
    'https://clevelandart.org/art/1926.53',
    'CC BY 4.0',
    'CC0',
    '492342888D7C8EAE1524267D1F2186CD7EBA5C474A729CF4EC30A34AC7426F33',
    '6F91C4D33DB525C8ECA038C9FC4D516CC703F97166CA929333BA8082C5857784',
    '25731C815016A4B71A731D52FCBC9ED14AF4FF56B8CF76ACFC6BB2AA42C1275E',
    'E7DF4EF99C1D1D4BFD3B8DCFA702E526D630DEA96E1DBB454EFFBC5E06E1C72A',
    'E05A4FE2B9DC7874438EED94CB9EB38C65809A588066B02CCCBD512AA29D3193',
    '824B22AC3C47F0A433BCE188C6E50CB5A5D2DCCFBFD19F3E1BD0548AF4F2C5EE',
    'E58FFDE42A5B813829D1D159E9C330D670B2E198C96AD437EF262D7186ECDE8C',
    '2A665A1CEA8C4A9CA49F2C0FB1D9C02D46F72F10459999005BBA5C9EAA658316',
    '5C2B5518C44796258FBEC35D10BAB52F0673AA5E2F79C76578243F3FAB1B5891',
    '1925.161',
    'https://clevelandart.org/art/1925.161',
    'Portrait Head of a Woman',
    'Faustina Minor',
    '744B508A334BB7A1CD42A80EEA9D483F62F9B84388DF16C21691E6F112869AFD',
     '598175F8CA909E52C8E5155219AF1C9F5F16D30D4811AC03464966750C9434F5',
    'Female Head Anatomy', 'leofinearts', '0516c68f0da747beaed75a0d762d0e8c', 'Realistic Male head', 'Ouail', '8935543c732c454c932af6101ae5a190', 'portrait of model 2.0', '3130', '6832a653f9c647aba01f77b5d774e9ba', 'Ilya portrait cap', 'Cinos', '9b4754fed8c94e4ab5ad482841389961',
    'BE9057C41848A75767959A8D8464C9D8D3F6DDC7DE0A3458B48B54CB09AE14EA', 'AC492BD26191389AE891BDE7F25BFB7FB85AF2D54D9D8D4B75FD73120D5A979B', '5B5C2B1DE0549BDB66C39024D6D2F870D9AE5F8ACBA2204F453AC217B280AF76', '44AC786373D7BBF0B955672990955DFC4DBDD69AEBB5AC1E0E346C40EDCA83CD',
    'A44334C2F534945A588C903867A001899D8A08BC13D58B258A1B8F5EC0A1102F', '710DC13075CC79393FC68AEC52953D5F5029F353D59329F1C3773667532C1179', '6840AE08DC9D8A705F59EE13361197D6F9C1840F44203E641914F2DAF0F735BF', '54B765318DFDCCEE76E9549B2B3BF56E56D9B0292FF864849055178EF54A6195',
    'Eydeet', 'https://sketchfab.com/eydeet', '790093f476a04e49a6873e820bca04c5', 'Zacxophone', 'https://sketchfab.com/Zacxophone', 'ab2625342f2c43fe8a383f8f9b4917ab',
    '3CB906F82062125B562E5D72D8A92BE646C1B08B26EE5EA5A1A715C8E707D983', '17D0ECA5DA301864FF18A2FC0CB6A415DAC9B3770E7FBC61CB9CF063F3FCE61C',
    'B0B8D80D2C147373E25B69B7197F4CDC7D4D0B20499E232209D599289FCE73A9', '9F4E88BDAC6198369833E671CE983690438A39817DB7DC951407F0E0E483A542',
    // Этап 7: семь новых моделей по выбору художника (22.12.2026) — авторы, uid, SHA-256 исходников и итоговых GLB.
    'Heraldo Caido', 'HeraldoCaido', 'Head Planes - Reference', '634961bae17446de87ee189ced5a8638',
    '3AE3AA7E250EA7A708C7AB5860176B7124953DB0D553D3FF2A322A9BF2F20C0F', '8B86F90573162E47E4E6BAF3800D6597FB74C13606123AB8778637A24949B943',
    'Ruslan Gadzhiev', 'ruslangadzhiev', 'Human Male Skull', 'f1eaaef50e5845c796d6834fd1b702e5',
    '86B359BA7462B215402C410BE07501686C2854C44E8409806D6387856391DA3D', '2F37A0F567B88484B1FE6C1957AB7C959B85FA7B61F789235D98F65596045462',
    'mjk123', 'Femal-plaster-head v2', '8da05cf72c3f41ea85be0e2bbbd427ce',
    '236CC1AC4B65F0C6B80B83BFAD54D1241B13F7FF79956CA2E545990A41EBBDE9', '2F2557508B328ABEE6A38DBA552A2E5FE40DFD593CED64CFC1309109C23B0644',
    'Weekend', 'Lips', '406b052519994e76a7c22cdbae26f966',
    '2AA5E1B9710EC4329A4B34EBE06990C944C2E8B75BDE2B7EDC2D5CC4270C8DAB', 'ED106CAED656CFAB291F2A20EF127921F6ED4C7783A00B0C91B36CD3A0B0AB84',
    'Gustaw Mackay', 'northernpike', 'Anatomy Study - EYES!', '559f4ff77e554249b59f77acd0030ad7',
    '612A69E3CD4D6312C36793BA07F0900A35DAE17EF0CFFC5150723BF070424EFE', 'EDD8549A5890C7B249BE024DDE23C07AB8F632EBBF5598E5DA102657DED86792',
    'tonatiuhsj', 'Nose practice sketch sculpt', '0b03352a580b484daa6a62df1ff37c27',
    '558C3B53387568AB52050CFD54D10B2754E941430BF68CFD4496494A012D1D27', '06C88CB45034F9B76D7CDA3B737FA2FB9D72336B029C3723FBF454697520106B',
    'POLYCOSM', 'Ear Sculpt', 'c482829f46224d0fbf9eabf3bf071b9e',
    '03733C434B27475A36F19C4E4DE9D57A46F6110B9F944FFDEBAE0D04D23B2BB0', '946452C4FF92FA9D07577702B631F007F490253C5CCEB41ECFAA1A4E4092447B',
  ]) {
    check(credits.includes(needle), `CREDITS.md содержит «${needle}»`);
  }
  const data = {
    url: BASE_URL,
    indexStatus: index.status,
    models: modelResults,
    creditsStatus: creditsResponse.status,
    creditsBytes: Buffer.byteLength(credits),
  };
  serialize(section, data);
}

/* ------------------------------------------------------------------ */
/* Общие проверки разметки                                             */
/* ------------------------------------------------------------------ */

/** Прямоугольники вида {left,top,right,bottom} пересекаются (с запасом pad). */
function rectsOverlap(a, b, pad = 0) {
  if (!a || !b) return true;
  return a.left < b.right + pad && a.right > b.left - pad && a.top < b.bottom + pad && a.bottom > b.top - pad;
}

/** Пересекается ли прямоугольник с рамкой силуэта головы [left, top, right, bottom] в CSS px. */
function overlapsSilhouette(rect, bbox) {
  if (!rect || !bbox) return true;
  return rect.left < bbox[2] && rect.right > bbox[0] && rect.top < bbox[3] && rect.bottom > bbox[1];
}

/** Области меняющихся элементов управления (с запасом на тени) для diffOutside. */
function controlExclusions(infos, margin = 70) {
  const list = [];
  for (const info of infos) {
    for (const key of ['undo', 'drawingStart', 'analysisTrigger', 'modelTrigger', 'photoSave', 'drawingReturn', 'trigger', 'analysisPanel', 'hint', 'toast', 'saveNotice']) {
      const r = info.rects[key];
      if (r && r.width > 0 && r.height > 0) {
        list.push([r.left - margin, r.top - margin, r.right + margin, r.bottom + margin]);
      }
    }
  }
  return list;
}

/** Подождать несколько кадров отрисовки (после изменения состояния сцены). */
async function waitFrames(page, count = 2) {
  await page.evaluate(
    (n) =>
      new Promise((resolve) => {
        let left = n;
        const step = () => {
          left -= 1;
          if (left <= 0) resolve();
          else requestAnimationFrame(step);
        };
        requestAnimationFrame(step);
      }),
    count,
  );
}

function checkShell(info, viewport, layout) {
  check(info.app.ready === 'true', 'сцена готова (первый кадр отрисован)');
  check(info.app.layout === layout, `раскладка ${layout} для ${viewport.width}×${viewport.height}`, {
    actual: info.app.layout,
  });
  check(info.hidden.fatal === true && info.visible.fatal === false, 'сообщения об ошибке нет');
  check(info.visible.loading === false, 'загрузка скрыта после первого кадра');
  check(info.viewport.scrollX === 0 && info.viewport.scrollY === 0, 'страница не прокручена');
  check(info.viewport.scale === 1, 'масштаб страницы не изменён');
  check(info.viewport.docW <= info.viewport.w && info.viewport.docH <= info.viewport.h, 'нет полос прокрутки', info.viewport);
  check(info.viewportMeta.includes('viewport-fit=cover'), 'viewport-fit=cover включён');
  check(info.viewportMeta.includes('user-scalable=no'), 'жесты Safari не масштабируют страницу (user-scalable=no)');
  check(info.css.canvasTouchAction === 'none', 'canvas: touch-action none');
  check(info.css.bodyTouchAction === 'none', 'body: touch-action none (жесты страницы отключены)');
  check(
    info.controlsCount === 113,
    'в разметке ровно 113 элементов управления: шесть верхних кнопок (включая «Сцену» и «Анализ»), «Готово» панели света, три вкладки, 13 карточек моделей, 10 карточек фона, 12 карточек поверхности, два пикера цвета, три плитки ламп с выключателями и кнопками удаления 02/03, «Добавить свет», «Анимация», два ползунка, три цвета, свой RGB-цвет, два списка, схема, «Вернуться», две кнопки запасного окна, шесть форматов снимка (включая «Свободно»), три вида снимка, «Отмена» и «Сохранить PNG», а также панель «Анализ»: «Готово», вкладки «Тон» и «Композиция», 7 режимов, 2 ползунка, «Зеркало», «Сбросить», 5 направляющих, 6 форматов кадра, «Визир», кнопка-магнит «Привязка визира к углам 45°», «Пипетка», «Силуэт», «Сбросить композицию», «По центру» и «Сброс масштаба»; переключателя «Волосы» нет',
    { count: info.controlsCount },
  );
  const touchBuffer = {
    w: Math.floor(viewport.width * TOUCH_DPR),
    h: Math.floor(viewport.height * TOUCH_DPR),
  };
  check(
    info.buffer.w === touchBuffer.w && info.buffer.h === touchBuffer.h,
    'iPad-профиль: буфер canvas 1.5× CSS-размера (меньше нагрузка на GPU)',
    { buffer: info.buffer, expected: touchBuffer, viewport },
  );
  check(
    info.context !== null && info.context.antialias === false,
    'iPad-профиль: MSAA отключён, но холст по-прежнему RGBA/WebGL2',
    { context: info.context },
  );
  check(info.viewport.dpr === DPR, 'devicePixelRatio = 2');
  check(info.overflowing.length === 0, 'видимые подписи не обрезаны и не выходят за свои кнопки', { overflowing: info.overflowing });
  check(info.controlsOutOfViewport.length === 0, 'все видимые элементы управления целиком внутри окна', {
    controlsOutOfViewport: info.controlsOutOfViewport,
  });
  check(
    !/галере|объектив|учеб|мимик|взгляд|улыбк|по лумису|мои работы|сохранить сцену|экспорт|схем[аы] свет/i.test(
      info.bodyText,
    ),
    'в тексте страницы нет функций этапов 7–18 (три источника, RGB, типы и насадки — новая версия 6; модель, куб и шар присутствуют)',
    { text: info.bodyText },
  );
}

function checkClosedFresh(info, { rotated = false, canUndo = false } = {}) {
  check(info.hidden.panel === true && info.visible.panel === false, 'панель света закрыта');
  check(info.app.panel === 'closed', 'data-panel="closed"');
  check(info.app.mode === 'normal', 'data-mode="normal"');
  check(info.visible.trigger === true && info.hidden.trigger === false, 'кнопка «Свет» видна');
  check(info.attrs.triggerText === 'Свет', 'на кнопке ровно «Свет»', { text: info.attrs.triggerText });
  check(info.attrs.triggerExpanded === 'false', 'aria-expanded="false" у кнопки');
  check(info.visible.loading === false, 'загрузка скрыта');
  check(info.hidden.drawingLayer === true && info.visible.drawingLayer === false, 'слой «Для рисования» скрыт в обычном режиме');
  check(info.visible.drawingReturn === false, 'кнопка «Вернуться» скрыта в обычном режиме');
  if (rotated) {
    check(info.attrs.hintOpacity < 0.05 && info.attrs.hintAriaHidden === 'true', 'подсказка скрыта после первого поворота', {
      opacity: info.attrs.hintOpacity,
    });
  } else {
    check(info.attrs.hintOpacity > 0.95 && info.attrs.hintAriaHidden === 'false', 'подсказка первого запуска видна', {
      opacity: info.attrs.hintOpacity,
    });
    // D-02: на тесном коротком альбоме с крупным текстом (568×320@200%) подсказка
    // становится компактной однострочной («Поверните»), на остальных размерах —
    // полная фраза. Оба варианта — понятный русский текст.
    check(
      info.attrs.hintText === 'Проведи пальцем, чтобы повернуть модель' || info.attrs.hintText === 'Поверните',
      'текст подсказки совпадает с утверждённой фразой (или компактным «Поверните» на тесном экране)',
      { text: info.attrs.hintText },
    );
  }
  check(info.visible.undo === true && info.hidden.undo === false, 'кнопка «Отменить» видна');
  check(info.visible.drawingStart === true && info.hidden.drawingStart === false, 'кнопка «Для рисования» видна');
  check(
    info.attrs.undoDisabled === !canUndo,
    canUndo ? 'история не пуста: «Отменить» доступна' : 'история пуста: кнопка «Отменить» имеет disabled',
    { disabled: info.attrs.undoDisabled },
  );
  check(info.attrs.undoAriaDisabled === String(!canUndo), 'aria-disabled у «Отменить» совпадает с disabled', {
    aria: info.attrs.undoAriaDisabled,
  });
  check(info.app.canUndo === String(canUndo), 'data-can-undo соответствует состоянию истории', { canUndo: info.app.canUndo });
  check(
    info.attrs.undoText === 'Отменить' &&
      typeof info.attrs.undoAriaLabel === 'string' &&
      info.attrs.undoAriaLabel.includes('Отменить'),
    'у «Отменить» понятная видимая подпись и доступное имя',
    info.attrs.undoAriaLabel,
  );
  check(
    info.attrs.drawingStartText === 'Для рисования' &&
      typeof info.attrs.drawingStartAriaLabel === 'string' &&
      info.attrs.drawingStartAriaLabel.includes('Для рисования'),
    'у «Для рисования» понятная видимая подпись и доступное имя',
    info.attrs.drawingStartAriaLabel,
  );
  check(info.attrs.undoHasIcon && info.attrs.drawingStartHasIcon, 'у новых кнопок есть контурные SVG-иконки');
  check(info.attrs.undoLabelInside && info.attrs.drawingStartLabelInside, 'подписи новых кнопок целиком внутри кнопок');
  check(
    info.visible.photoSave === true && info.hidden.photoSave === false,
    'кнопка «В Фото» видна в обычном режиме',
  );
  check(
    info.attrs.photoText === 'В Фото' &&
      typeof info.attrs.photoAriaLabel === 'string' &&
      info.attrs.photoAriaLabel.includes('Фото'),
    'кнопка сохранения подписана «В Фото» и понятна VoiceOver',
    info.attrs.photoAriaLabel,
  );
  check(info.attrs.photoHasIcon && info.attrs.photoLabelInside, 'у «В Фото» есть контурная иконка, подпись целиком внутри кнопки');
  const photoIcon = parseRgb(info.attrs.photoIconStroke);
  check(
    photoIcon[0] === 56 && photoIcon[1] === 189 && photoIcon[2] === 248,
    'иконка «В Фото» использует точечный акцент #38BDF8',
    { stroke: photoIcon },
  );
  const expectedFocusables = [...(canUndo ? ['undo'] : []), 'drawing-start', 'analysis-trigger', 'model-trigger', 'photo-save', 'light-trigger'];
  check(
    JSON.stringify(info.focusables) === JSON.stringify(expectedFocusables),
    `при закрытой панели с клавиатуры доступны ровно кнопки: ${expectedFocusables.join(', ')}`,
    { focusables: info.focusables },
  );
  check(
    JSON.stringify(info.visibleControls) ===
      JSON.stringify(['undo', 'drawing-start', 'analysis-trigger', 'model-trigger', 'photo-save', 'light-trigger']),
    'на экране ровно шесть кнопок управления: «Отменить», «Для рисования», «Анализ», «Сцена», «В Фото», «Свет»',
    { visibleControls: info.visibleControls },
  );
  check(
    info.visible.analysisTrigger === true &&
      info.hidden.analysisTrigger === false &&
      info.attrs.analysisTriggerText === 'Анализ' &&
      typeof info.attrs.analysisTriggerAriaLabel === 'string' &&
      info.attrs.analysisTriggerAriaLabel.includes('Анализ') &&
      info.attrs.analysisTriggerHasIcon === true,
    'кнопка «Анализ» видна, подписана и имеет SVG-иконку',
    { text: info.attrs.analysisTriggerText, aria: info.attrs.analysisTriggerAriaLabel },
  );
  check(
    info.attrs.analysisExpanded === 'false' &&
      info.attrs.analysisControls === 'analysis-panel' &&
      info.attrs.analysisTriggerLabelInside === true,
    'у «Анализ» есть aria-controls/aria-expanded, подпись целиком внутри кнопки',
    { expanded: info.attrs.analysisExpanded, controls: info.attrs.analysisControls },
  );
  check(
    info.visible.modelTrigger === true &&
      info.hidden.modelTrigger === false &&
      info.attrs.modelText === 'Сцена' &&
      typeof info.attrs.modelAriaLabel === 'string' &&
      info.attrs.modelAriaLabel.includes('Сцена'),
    'кнопка «Сцена» видна, подписана «Сцена» и понятна VoiceOver',
    { visible: info.visible.modelTrigger, text: info.attrs.modelText, label: info.attrs.modelAriaLabel },
  );
  check(info.attrs.modelExpanded === 'false' && info.attrs.modelControls === 'model-panel', 'у «Сцены» aria-expanded="false" и aria-controls="model-panel"');
  check(info.visible.modelPanel === false && info.hidden.modelPanel === true && info.app.panelKind === 'none', 'панель «Сцена» в исходном состоянии скрыта');
  const mt = info.rects.modelTrigger;
  check(mt && mt.width >= 44 && mt.height >= 44, 'кнопка «Сцена» — крупная зона нажатия (≥ 44×44)', mt);
  const t = info.rects.trigger;
  check(t && t.width >= 44 && t.height >= 44, 'кнопка «Свет» — крупная зона нажатия (≥ 44×44)', t);
  check(t.right <= info.viewport.w - 8 && t.top >= 8, 'кнопка «Свет» в правом верхнем углу с отступом', t);
  for (const [name, r] of [
    ['undo', info.rects.undo],
    ['drawingStart', info.rects.drawingStart],
    ['modelTrigger', info.rects.modelTrigger],
    ['photoSave', info.rects.photoSave],
  ]) {
    check(r && r.width >= 44 && r.height >= 44, `кнопка «${name}» — крупная зона нажатия (≥ 44×44)`, r);
    check(r.left >= 8 && r.top >= 8 && r.right <= info.viewport.w - 8, `кнопка «${name}» у верхнего края с отступом`, r);
  }
  check(
    !rectsOverlap(info.rects.undo, info.rects.drawingStart) &&
      !rectsOverlap(info.rects.analysisTrigger, info.rects.undo) &&
      !rectsOverlap(info.rects.analysisTrigger, info.rects.drawingStart) &&
      !rectsOverlap(info.rects.analysisTrigger, info.rects.modelTrigger) &&
      !rectsOverlap(info.rects.analysisTrigger, info.rects.photoSave) &&
      !rectsOverlap(info.rects.analysisTrigger, info.rects.trigger) &&
      !rectsOverlap(info.rects.undo, t) &&
      !rectsOverlap(info.rects.drawingStart, t) &&
      !rectsOverlap(info.rects.photoSave, info.rects.undo) &&
      !rectsOverlap(info.rects.photoSave, info.rects.drawingStart) &&
      !rectsOverlap(info.rects.photoSave, t) &&
      !rectsOverlap(mt, info.rects.undo) &&
      !rectsOverlap(mt, info.rects.drawingStart) &&
      !rectsOverlap(mt, info.rects.photoSave) &&
      !rectsOverlap(mt, t),
    'верхние кнопки не перекрывают друг друга',
    { undo: info.rects.undo, drawingStart: info.rects.drawingStart, analysis: info.rects.analysisTrigger, modelTrigger: mt, photoSave: info.rects.photoSave, trigger: t },
  );
  check(
    !rectsOverlap(info.rects.topControls, info.rects.hint),
    'верхние кнопки не перекрывают подсказку',
    { top: info.rects.topControls, hint: info.rects.hint },
  );
  check(
    info.attrs.liveRole === 'status' && info.attrs.liveAriaLive === 'polite',
    'есть role="status" aria-live="polite" для озвучки отмены и режима рисования',
  );
  // Иконки новых кнопок — тонкий контурный SVG с акцентом #38BDF8 (у disabled «Отменить» — приглушённый).
  const drawingIcon = parseRgb(info.attrs.drawingIconStroke);
  check(
    drawingIcon[0] === 56 && drawingIcon[1] === 189 && drawingIcon[2] === 248,
    'иконка «Для рисования» использует точечный акцент #38BDF8',
    { stroke: drawingIcon },
  );
  const undoInk = parseRgb(info.attrs.undoColor);
  const undoIcon = parseRgb(info.attrs.undoIconStroke);
  if (canUndo) {
    check(undoInk[0] > 220 && undoInk[1] > 220 && undoInk[2] > 220, 'доступная «Отменить» — светлая подпись на графите', { ink: undoInk });
    check(
      undoIcon[0] === 56 && undoIcon[1] === 189 && undoIcon[2] === 248,
      'у доступной «Отменить» иконка подсвечена акцентом #38BDF8',
      { stroke: undoIcon },
    );
  } else {
    check(
      undoInk[0] < 210 && info.css.undoCursor === 'default',
      'недоступная «Отменить» выглядит приглушённо и не показывает курсор-указатель',
      { ink: undoInk, cursor: info.css.undoCursor },
    );
    check(
      undoIcon[0] < 180 && undoIcon[1] < 180 && undoIcon[2] < 200,
      'иконка недоступной «Отменить» приглушена (не акцент)',
      { stroke: undoIcon },
    );
  }
}

function panelContentChecks(info, expected) {
  check(info.hidden.panel === false && info.visible.panel === true, 'панель видна');
  check(info.app.panel === 'open', 'data-panel="open"');
  check(info.visible.trigger === false && info.hidden.trigger === true, 'кнопка «Свет» скрыта, пока панель открыта');
  check(info.attrs.triggerExpanded === 'true', 'aria-expanded="true"');
  check(info.attrs.hintOpacity < 0.05 && info.attrs.hintAriaHidden === 'true', 'подсказка не мешает открытой панели');
  check(info.visible.undo === true && info.hidden.undo === false, '«Отменить» остаётся видна при открытой панели');
  check(info.visible.drawingStart === true && info.hidden.drawingStart === false, '«Для рисования» остаётся видна при открытой панели');
  check(info.visible.photoSave === true && info.hidden.photoSave === false, '«В Фото» остаётся видна при открытой панели');
  const canUndo = info.attrs.undoDisabled === false;
  const expectedFocusables = [
    ...(canUndo ? ['undo'] : []),
    'drawing-start',
    'photo-save',
    'light-animation',
    'light-done',
    'orbit',
    'lamp-select-1',
    'lamp-toggle-1',
    'light-add',
    'light-height',
    'light-brightness',
    'color-white',
    'color-warm',
    'color-cool',
    'light-color-custom',
    'light-type',
    'light-modifier',
  ];
  check(
    JSON.stringify(info.focusables) === JSON.stringify(expectedFocusables),
    'порядок фокуса при открытой панели: «Отменить» (если есть история), «Для рисования», «В Фото», «Анимация», «Готово», схема, лампа 01 и её выключатель, «Добавить свет», высота, яркость, три цвета, свой RGB-цвет, тип света, насадка',
    { focusables: info.focusables },
  );
  check(
    JSON.stringify(info.visibleControls) ===
      JSON.stringify(['undo', ...expectedFocusables.filter((id) => id !== 'undo')]),
    'при открытой панели на экране все элементы этапов 1–4 для одной лампы и только они',
    { visibleControls: info.visibleControls },
  );
  check(info.attrs.panelRole === 'dialog', 'роль панели — dialog');
  check(info.attrs.panelLabelledby === 'light-title' && info.attrs.panelTitle === 'Свет', 'панель подписана словом «Свет»');
  check(info.attrs.doneText === 'Готово', 'кнопка закрытия подписана «Готово»');
  check(info.visible.modelPanel === false && info.hidden.modelPanel === true, 'панель «Модель» скрыта, пока открыта панель «Свет»');
  check(!('hairVisible' in expected), 'в ожидаемом состоянии этапа 6 нет поля hairVisible');
  check(info.attrs.orbitRole === 'slider', 'схема света — доступный slider');
  check(info.attrs.orbitLabel && info.attrs.orbitLabel.includes('Лампа 01 вокруг головы'), 'у схемы есть понятное имя для VoiceOver', {
    label: info.attrs.orbitLabel,
  });
  check(info.attrs.orbitMin === '0' && info.attrs.orbitMax === '359', 'у схемы заданы границы 0…359°');
  check(info.attrs.heightLabel === 'Высота света', 'ползунок подписан «Высота света»');
  check(info.attrs.brightnessLabel === 'Яркость', 'ползунок яркости подписан «Яркость»');
  check(info.attrs.brightnessValue === '100%', 'яркость первой лампы показана как 100%');
  check(info.attrs.brightnessText === '100%', 'озвучка яркости — 100%');
  check(near(parseFloat(info.attrs.brightnessFill), 47.368, 0.05), 'заполнение ползунка яркости соответствует 100 из 10…200', { fill: info.attrs.brightnessFill });
  check(info.attrs.brightnessMin === '10' && info.attrs.brightnessMax === '200' && info.attrs.brightnessStep === '5', 'яркость регулируется в пределах 10…200% с шагом 5%');
  check(info.attrs.lightNumber === '01' && info.attrs.lampActive === 'primary', 'выбрана первая лампа, крупный номер — 01');
  check(info.attrs.lamp1State === 'вкл' && info.attrs.lamp1Selected === 'true' && info.attrs.lamp1ToggleChecked === 'true', 'первая лампа включена, выбрана и отмечена для VoiceOver');
  check(info.attrs.lamp1ToggleRole === 'switch' && info.attrs.lamp1ToggleLabel === 'Лампа 01', 'выключатель первой лампы — доступный switch с именем «Лампа 01»');
  check(info.hidden.lampTile2 === true && info.visible.lampTile2 === false, 'второй лампы по умолчанию нет — её плитка скрыта');
  check(info.visible.lightAdd === true && info.hidden.lightAdd === false && info.attrs.lightAddText === 'Добавить свет' && info.attrs.lightAddHasIcon, 'видна кнопка «Добавить свет» с контурным значком');
  check(info.hidden.lightRemove === true && info.visible.lightRemove === false, 'кнопка удаления второй лампы скрыта, пока второй лампы нет');
  check(
    info.attrs.colors.map((c) => `${c.id}:${c.pressed}:${c.label}:${c.checkVisible}`).join('|') ===
      'white:true:Белый:true|warm:false:Тёплый:false|cool:false:Холодный:false',
    'три цвета белого: выбран «Белый» с галочкой, остальные без отметки',
    { colors: info.attrs.colors },
  );
  check(info.css.orbitTouchAction === 'none', 'схема не отдаёт касания странице');
  check(info.css.rangeTouchAction === 'none', 'ползунок не отдаёт касания странице');
  check(info.css.brightnessTouchAction === 'none', 'ползунок яркости не отдаёт касания странице');

  const p = info.rects.panel;
  const o = info.rects.orbit;
  const h = info.rects.height;
  const b = info.rects.brightness;
  const d = info.rects.done;
  check(p.left >= -0.5 && p.top >= -0.5 && p.right <= info.viewport.w + 0.5 && p.bottom <= info.viewport.h + 0.5, 'панель целиком в пределах экрана', p);
  check(d.height >= 44 && d.width >= 44, 'кнопка «Готово» ≥ 44×44 CSS px', d);
  const sliderMinWidth = info.app.layout === 'side' ? 130 : 140;
  check(h.height >= 44 && h.width >= sliderMinWidth, `ползунок высоты — крупная зона (высота ≥ 44, ширина ≥ ${sliderMinWidth})`, h);
  check(b.height >= 44 && b.width >= sliderMinWidth, `ползунок яркости — крупная зона (высота ≥ 44, ширина ≥ ${sliderMinWidth})`, b);
  const orbitMin = info.app.layout === 'bottom' && info.app.narrow === 'true' ? 140 : 190;
  check(o.width >= orbitMin && o.height >= orbitMin, `круговая схема — крупная зона (≥ ${orbitMin}×${orbitMin})`, o);
  for (const [name, r] of [
    ['done', d],
    ['orbit', o],
    ['height', h],
    ['brightness', b],
    ['lightAdd', info.rects.lightAdd],
    ['lampSelect1', info.rects.lampSelect1],
    ['lampToggle1', info.rects.lampToggle1],
    ...info.rects.colorChips.map((r, index) => [`colorChip${index + 1}`, r]),
  ]) {
    check(
      r.left >= p.left - 0.5 && r.right <= p.right + 0.5 && r.top >= p.top - 0.5 && r.top < p.bottom,
      `элемент «${name}» внутри панели по ширине и начинается в видимой области (низ может уходить под сгиб — панель прокручивается)`,
      { r, p },
    );
  }
  for (const [name, r] of [
    ['лампы 01', info.rects.lampSelect1],
    ['выключателя лампы 01', info.rects.lampToggle1],
    ['Добавить свет', info.rects.lightAdd],
    ['своего цвета', info.rects.customColor],
    ['типа света', info.rects.typeSelect],
    ['насадки', info.rects.modifierSelect],
    ...info.rects.colorChips.map((r, index) => [`цвет ${index + 1}`, r]),
  ]) {
    check(r.width >= 44 && r.height >= 44, `зона «${name}» не меньше 44×44 CSS px`, r);
  }
  for (const [name, r] of [
    ['undo', info.rects.undo],
    ['drawingStart', info.rects.drawingStart],
    ['photoSave', info.rects.photoSave],
  ]) {
    check(!rectsOverlap(r, p), `кнопка «${name}» не перекрывает открытую панель света`, { r, p });
  }
  check(info.panelScroll.w <= info.panelScroll.cw + 1, 'по ширине содержимое панели помещается целиком (вертикальная прокрутка к новым строкам допустима)', info.panelScroll);
  check(info.overflowing.length === 0, 'подписи панели не обрезаны', { overflowing: info.overflowing });
  check(/gradient/.test(info.css.panelBackground) && parseFloat(info.css.panelRadius) >= 20, 'графитовая панель со скруглениями', {
    bg: info.css.panelBackground,
    radius: info.css.panelRadius,
  });
  const doneBg = parseRgb(info.css.doneBg);
  const doneFg = parseRgb(info.css.doneColor);
  const numberFg = parseRgb(info.css.numberColor);
  check(doneBg[0] === 56 && doneBg[1] === 189 && doneBg[2] === 248, 'кнопка «Готово» залита акцентом #38BDF8', { bg: doneBg });
  check(numberFg[0] === 56 && numberFg[1] === 189 && numberFg[2] === 248, 'номер «01» — акцент #38BDF8', { fg: numberFg });
  const doneContrast = contrastRatio(doneFg, doneBg);
  check(doneContrast >= 7, 'тёмный текст на голубой кнопке контрастен (≥ 7:1)', { ratio: +doneContrast.toFixed(2) });
  check(doneFg[0] < 40 && doneFg[1] < 40 && doneFg[2] < 50, 'текст «Готово» тёмный', { fg: doneFg });

  // Остальные подписи на графите: считаем на худшем фоне панели #1c2026 / чуть светлее.
  const panelBg = [34, 38, 45];
  const titleContrast = contrastRatio(parseRgb(info.css.titleColor), panelBg);
  const labelContrast = contrastRatio(parseRgb(info.css.labelColor), panelBg);
  const controlLabelContrast = contrastRatio(parseRgb(info.css.controlLabelColor), panelBg);
  const brightnessValueContrast = contrastRatio(parseRgb(info.css.brightnessValueColor), panelBg);
  const lightAddContrast = contrastRatio(parseRgb(info.css.lightAddColor), panelBg);
  const endsContrast = contrastRatio(parseRgb(info.css.endsColor), panelBg);
  const captionContrast = contrastRatio(parseRgb(info.css.captionColor), panelBg);
  check(titleContrast >= 7, 'заголовок «Свет» контрастен', { ratio: +titleContrast.toFixed(2) });
  check(labelContrast >= 7, 'подпись «Высота света» контрастна', { ratio: +labelContrast.toFixed(2) });
  check(controlLabelContrast >= 7, 'подпись «Цвет» контрастна', { ratio: +controlLabelContrast.toFixed(2) });
  check(brightnessValueContrast >= 4.5, 'значение яркости читаемо (≥ 4.5:1)', { ratio: +brightnessValueContrast.toFixed(2) });
  check(lightAddContrast >= 7, 'надпись «Добавить свет» контрастна (≥ 7:1)', { ratio: +lightAddContrast.toFixed(2) });
  check(endsContrast >= 4.5, 'подписи концов ползунка читаемы (≥ 4.5:1)', { ratio: +endsContrast.toFixed(2) });
  check(captionContrast >= 4.5, 'подпись над схемой читаема (≥ 4.5:1)', { ratio: +captionContrast.toFixed(2) });
  const orbitLabelContrast = contrastRatio(parseRgb(info.css.orbitLabelFill), parseRgb(info.css.orbitDiscFill));
  check(orbitLabelContrast >= 4.5, 'подписи «Затылок»/«Лицо» на схеме читаемы', { ratio: +orbitLabelContrast.toFixed(2) });
  check(parseFloat(info.css.labelFontSize) >= 15, 'шрифт подписи «Высота света» не меньше 15 px');
  check(parseFloat(info.css.hintFontSize) >= 15, 'шрифт подсказки не меньше 15 px');
  check(parseFloat(info.css.triggerFontSize) >= 15, 'шрифт кнопки «Свет» не меньше 15 px');
  const x = Number(info.attrs.lampTransform.match(/translate\(([-\d.]+)\s+([-\d.]+)\)/)?.[1]);
  const y = Number(info.attrs.lampTransform.match(/translate\(([-\d.]+)\s+([-\d.]+)\)/)?.[2]);
  check(Number.isFinite(x) && Number.isFinite(y), 'точка-лампа имеет координаты на схеме', { transform: info.attrs.lampTransform });
  void expected;
}

/**
 * При 200% текста панель света выше доступной высоты и прокручивается только
 * по вертикали. Проверяем, что горизонтальной прокрутки нет, а каждый элемент
 * управления после прокрутки панели оказывается целиком виден и не меньше 44×44.
 */
async function checkLargePanelScroll(page, info, label) {
  check(info.panelScroll.w <= info.panelScroll.cw + 1, `${label}: горизонтальной прокрутки панели нет`, info.panelScroll);
  check(info.panelScroll.h > info.panelScroll.ch + 1, `${label}: при 200% панель прокручивается по вертикали, чтобы все элементы были доступны`, info.panelScroll);
  const selectors = [
    '#light-done',
    '#orbit',
    '#lamp-select-1',
    '#lamp-toggle-1',
    '#light-add',
    '#light-height',
    '#light-brightness',
    '#color-white',
    '#color-warm',
    '#color-cool',
    '#light-color-custom',
    '#light-type',
    '#light-modifier',
  ];
  for (const selector of selectors) {
    const result = await page.evaluate((sel) => {
      const panel = document.getElementById('light-panel');
      const element = document.querySelector(sel);
      if (!panel || !element) return null;
      element.scrollIntoView({ block: 'center', inline: 'nearest' });
      const pr = panel.getBoundingClientRect();
      const r = element.getBoundingClientRect();
      return {
        selector: sel,
        left: +r.left.toFixed(2),
        right: +r.right.toFixed(2),
        top: +r.top.toFixed(2),
        bottom: +r.bottom.toFixed(2),
        width: +r.width.toFixed(2),
        height: +r.height.toFixed(2),
        panelLeft: +pr.left.toFixed(2),
        panelRight: +pr.right.toFixed(2),
        panelTop: +pr.top.toFixed(2),
        panelBottom: +pr.bottom.toFixed(2),
        scrollTop: panel.scrollTop,
      };
    }, selector);
    check(
      result !== null &&
        result.left >= result.panelLeft - 0.5 &&
        result.right <= result.panelRight + 0.5 &&
        result.top >= result.panelTop - 0.5 &&
        result.bottom <= result.panelBottom + 0.5,
      `${label}: «${selector}» целиком виден внутри панели после её прокрутки`,
      result,
    );
    check(
      result.width >= 44 && result.height >= 44,
      `${label}: «${selector}» — зона нажатия не меньше 44×44 CSS px`,
      result,
    );
    await wait(40);
  }
  await page.evaluate(() => {
    const panel = document.getElementById('light-panel');
    if (panel) panel.scrollTop = 0;
  });
  await wait(120);
}

/* ------------------------------------------------------------------ */
/* 1. Портрет: первый запуск, панель, сохранение                       */
/* ------------------------------------------------------------------ */

async function sectionPortraitFresh(shared) {
  const section = '1. Портрет 820×1180';
  await withSession({ viewport: PORTRAIT }, async ({ page }) => {
    const info = await domInfo(page);
    checkShell(info, PORTRAIT, 'bottom');
    checkClosedFresh(info);
    check(info.app.narrow === 'false', 'портрет 820 — широкая нижняя панель');
    check(info.activeElement !== 'light-panel', 'фокус не на скрытой панели');
    check(
      info.bodyText.includes('Проведи пальцем, чтобы повернуть модель') &&
        info.bodyText.includes('Свет') &&
        info.bodyText.includes('Отменить') &&
        info.bodyText.includes('Для рисования') &&
        info.bodyText.includes('В Фото'),
      'на первом экране подсказка и четыре кнопки: «Отменить», «Для рисования», «В Фото», «Свет»',
      { text: info.bodyText },
    );
    check(info.attrs.triggerControls === 'light-panel', 'кнопка «Свет» связана с панелью (aria-controls)');

    // Текущее состояние ещё не записывалось в localStorage (первый запуск без действий).
    check((await readState(page)) === null, 'до первого действия localStorage пуст');

    const fullInitial = await fullShot(page, 'stage6-01-initial-portrait.png');
    const sceneInitial = await sceneShot(page, 'stage6-01-initial-portrait-scene.png');
    shared.portraitInitialFull = fullInitial;
    shared.portraitInitialScene = sceneInitial;

    const single = await analyzeSingle(sceneInitial, PORTRAIT.width, PORTRAIT.height);
    const bboxW = single.alpha.bboxCss[2] - single.alpha.bboxCss[0];
    const bboxH = single.alpha.bboxCss[3] - single.alpha.bboxCss[1];
    check(single.alpha.count > 100000, 'силуэт головы с шеей занимает большую площадь кадра', single.alpha);
    check(bboxW >= PORTRAIT.width * 0.3, 'бюст крупный по ширине (≥ 30% ширины экрана)', { bboxW, viewport: PORTRAIT });
    check(bboxH >= PORTRAIT.height * 0.35, 'голова с шеей крупная по высоте (≥ 35% высоты экрана)', { bboxH, viewport: PORTRAIT });
    check(single.alpha.coverage > 0.07 && single.alpha.coverage < 0.5, 'доля силуэта в кадре разумна (7–50%)', single.alpha.coverage);
    const bboxCenter = [(single.alpha.bboxCss[0] + single.alpha.bboxCss[2]) / 2, (single.alpha.bboxCss[1] + single.alpha.bboxCss[3]) / 2];
    check(
      Math.abs(bboxCenter[0] - 410) < 25 && Math.abs(bboxCenter[1] - 426) < 35,
      'композиция центрирована в свободной области над панелью (центр рамки силуэта)',
      { bboxCenter, centroid: single.alpha.centroidCss, bbox: single.alpha.bboxCss },
    );
    check(single.interior.p95 - single.interior.p05 >= 80, 'в первом кадре есть выраженный светотеневой диапазон', single.interior);
    check(single.interior.sd >= 25, 'светотень объёмная (СКО яркости ≥ 25)', single.interior);
    check(
      single.interior.p95 <= 235,
      'светлая сторона не пересвечена (p95 ≤ 235), черты лица сохраняют рельеф',
      single.interior,
    );
    check(
      single.interior.p05 >= 18,
      'тени не проваливаются в чёрное (p05 ≥ 18): в теневой стороне видна форма',
      single.interior,
    );
    check(single.interior.bandLeftMean - single.interior.bandRightMean >= 15, 'свет слева: левая часть головы освещена сильнее правой', {
      left: single.interior.bandLeftMean,
      right: single.interior.bandRightMean,
    });
    const hintRect = info.rects.hint;
    const silhouette = single.alpha.bboxCss;
    check(hintRect.top > silhouette[3], 'подсказка не перекрывает голову', { hintRect, silhouette });
    check(hintRect.bottom < PORTRAIT.height - 320, 'подсказка находится выше зарезервированного места панели', hintRect);
    // Этап 2: новые кнопки не наезжают на голову и на подсказку, между ними и макушкой есть воздух.
    check(
      !overlapsSilhouette(info.rects.undo, silhouette) &&
        !overlapsSilhouette(info.rects.drawingStart, silhouette) &&
        !overlapsSilhouette(info.rects.analysisTrigger, silhouette) &&
        !overlapsSilhouette(info.rects.photoSave, silhouette) &&
        !overlapsSilhouette(info.rects.trigger, silhouette),
      'портрет: «Отменить», «Для рисования» и «Свет» не перекрывают голову',
      { undo: info.rects.undo, drawingStart: info.rects.drawingStart, trigger: info.rects.trigger, silhouette },
    );
    check(
      hintRect.top - Math.max(info.rects.undo.bottom, info.rects.drawingStart.bottom) >= 8 &&
        !rectsOverlap(info.rects.undo, hintRect) &&
        !rectsOverlap(info.rects.drawingStart, hintRect),
      'портрет: верхние кнопки не перекрывают подсказку и отделены от неё',
      { hint: hintRect, undo: info.rects.undo, drawingStart: info.rects.drawingStart },
    );
    const topGap =
      silhouette[1] -
      Math.max(info.rects.undo.bottom, info.rects.drawingStart.bottom, info.rects.analysisTrigger.bottom, info.rects.photoSave.bottom, info.rects.trigger.bottom);
    check(topGap >= 20, 'портрет: между верхними кнопками и макушкой остаётся воздух ≥ 20 px', { topGap: round(topGap) });

    serialize(section, {
      initial: { silhouette: single.alpha, interior: single.interior, bboxCssWidth: round(bboxW), bboxCssHeight: round(bboxH) },
      hintRect,
      triggerRect: info.rects.trigger,
    });

    /* --- Открытие панели --- */
    await page.locator('#light-trigger').tap();
    await page.waitForSelector('#app[data-panel="open"]');
    await page.waitForTimeout(380);
    const open = await domInfo(page);
    panelContentChecks(open, DEFAULT_STATE);
    check(open.activeElement === 'light-panel', 'фокус перенесён на панель для VoiceOver', { active: open.activeElement });
    check(open.attrs.orbitNow === '322', 'схема показывает исходный азимут 322°', { now: open.attrs.orbitNow });
    check(open.attrs.orbitText === 'спереди слева, выше головы', 'озвучка схемы описывает исходное положение света', {
      text: open.attrs.orbitText,
    });
    check(open.attrs.heightValue === '70', 'ползунок высоты стоит на 70%', { value: open.attrs.heightValue });
    check(open.attrs.heightText === 'выше головы', 'озвучка высоты — «выше головы»', { text: open.attrs.heightText });
    check(open.attrs.heightFill === '70%', 'акцентная часть ползунка заполнена на 70%', { fill: open.attrs.heightFill });

    const expectedLamp = [
      120 + Math.sin((322 * Math.PI) / 180) * 78,
      120 + Math.cos((322 * Math.PI) / 180) * 78,
    ];
    const lampXY = open.attrs.lampTransform.match(/translate\(([-\d.]+)\s+([-\d.]+)\)/).slice(1, 3).map(Number);
    assertNear(lampXY[0], expectedLamp[0], 0.05, 'точка-лампа на схеме в позиции азимута 322° (x)');
    assertNear(lampXY[1], expectedLamp[1], 0.05, 'точка-лампа на схеме в позиции азимута 322° (y)');

    const sceneOpen = await sceneShot(page, 'stage6-02-panel-portrait-scene.png');
    const openDiff = await diffShots(sceneInitial, sceneOpen);
    check(openDiff.diffPixels === 0 && openDiff.maxDiff === 0, 'открытие панели не меняет ни одного пикселя 3D-кадра', openDiff);
    const fullOpen = await fullShot(page, 'stage6-02-panel-portrait.png');

    const panelRect = open.rects.panel;
    const gap = panelRect.top - silhouette[3];
    check(gap >= 20, 'открытая панель не перекрывает голову: зазор до низа силуэта ≥ 20 px', { gap: +gap.toFixed(1), panelRect, silhouette });
    check(panelRect.height === 292, 'высота нижней панели 292 px', panelRect);
    check(Math.abs(panelRect.left - 26) < 1 && Math.abs(panelRect.right - 794) < 1, 'панель по центру, шириной до 768 px', panelRect);
    check(Math.abs(PORTRAIT.height - panelRect.bottom - 12) < 0.6, 'отступ панели от нижнего края 12 px', panelRect);

    // Вне элементов интерфейса кадры страницы совпадают.
    // Исключаем панель и скрываемые кнопки вместе с их мягкими тенями (box-shadow).
    const exclusions = [
      [panelRect.left - 130, panelRect.top - 130, panelRect.right + 130, panelRect.bottom + 130],
      [info.rects.trigger.left - 60, info.rects.trigger.top - 60, info.rects.trigger.right + 60, info.rects.trigger.bottom + 60],
      [info.rects.modelTrigger.left - 70, info.rects.modelTrigger.top - 70, info.rects.modelTrigger.right + 70, info.rects.modelTrigger.bottom + 70],
      [info.rects.analysisTrigger.left - 70, info.rects.analysisTrigger.top - 70, info.rects.analysisTrigger.right + 70, info.rects.analysisTrigger.bottom + 70],
      [info.rects.photoSave.left - 70, info.rects.photoSave.top - 70, info.rects.photoSave.right + 70, info.rects.photoSave.bottom + 70],
      [open.rects.photoSave.left - 70, open.rects.photoSave.top - 70, open.rects.photoSave.right + 70, open.rects.photoSave.bottom + 70],
      [hintRect.left - 60, hintRect.top - 60, hintRect.right + 60, hintRect.bottom + 60],
    ];
    const outside = await diffOutside(fullInitial, fullOpen, PORTRAIT.width, PORTRAIT.height, exclusions);
    // Сам 3D-кадр (sceneDiff выше) — ровно 0 отличий. В полном снимке страницы вне UI
    // Chromium может перерисовать градиент фона с единичными отличиями ±1 уровня (дизеринг).
    check(
      outside.outsideMaxDiff <= 1,
      'вне UI кадры «до» и «после» открытия панели совпадают (3D-кадр — ровно 0; вне UI — не больше ±1 уровня дизеринга)',
      { outsideDiff: outside.outsideDiff, outsideMaxDiff: outside.outsideMaxDiff, outsidePixels: outside.outsidePixels },
    );

    // Состояние не изменилось от открытия панели.
    const afterOpenState = await readStateAfterSave(page, 240);
    check(afterOpenState === null, 'открытие панели не создаёт запись состояния');

    record(section, 'panel', {
      rect: panelRect,
      orbit: open.rects.orbit,
      slider: open.rects.height,
      done: open.rects.done,
      gapToSilhouette: round(gap),
      sceneShotDiff: openDiff,
      outsideUiDiff: { outsideDiff: outside.outsideDiff, outsideMaxDiff: outside.outsideMaxDiff },
    });

    /* --- Закрытие «Готово» --- */
    await page.locator('#light-done').tap();
    await page.waitForSelector('#app[data-panel="closed"]');
    await page.waitForTimeout(340);
    const closed = await domInfo(page);
    checkClosedFresh(closed);
    check(closed.activeElement === 'light-trigger', 'после «Готово» фокус возвращается на кнопку «Свет»', {
      active: closed.activeElement,
    });
    const sceneClosed = await sceneShot(page);
    const closeDiff = await diffShots(sceneInitial, sceneClosed);
    check(closeDiff.diffPixels === 0, 'закрытие панели не меняет 3D-кадр', closeDiff);
    const closedState = await readStateAfterSave(page, 240);
    check(closedState === null, 'открытие и закрытие панели не записывают сцену');

    /* --- Закрытие клавишей Escape --- */
    await page.locator('#light-trigger').tap();
    await page.waitForSelector('#app[data-panel="open"]');
    await page.waitForTimeout(260);
    check((await domInfo(page)).activeElement === 'light-panel', 'панель снова в фокусе после открытия');
    await page.keyboard.press('Escape');
    await page.waitForSelector('#app[data-panel="closed"]');
    await page.waitForTimeout(340);
    const escaped = await domInfo(page);
    checkClosedFresh(escaped);
    check(escaped.activeElement === 'light-trigger', 'Escape закрывает панель и возвращает фокус на «Свет»');

    /* --- Открытая панель не сохраняется между запусками --- */
    await page.locator('#light-trigger').tap();
    await page.waitForSelector('#app[data-panel="open"]');
    await page.waitForTimeout(260);
    await reloadScene(page);
    const reloaded = await domInfo(page);
    checkClosedFresh(reloaded);
    checkShell(reloaded, PORTRAIT, 'bottom');
    const reloadedScene = await sceneShot(page);
    const reloadDiff = await diffShots(sceneInitial, reloadedScene);
    check(reloadDiff.diffPixels === 0, 'после перезагрузки с открытой панелью сцена и кадр те же, панель закрыта', reloadDiff);
    const stored = await readState(page);
    check(stored !== null && !('panel' in stored) && !('panelOpen' in stored), 'в сохранении нет состояния панели', stored);
    assertState(stored, DEFAULT_STATE, 0.001, 'состояние после перезагрузки без действий');
    serialize(section, {
      ...metrics.sections[section].result,
      reopenedClosed: { activeElement: escaped.activeElement, hintOpacity: escaped.attrs.hintOpacity },
      reload: { panelHidden: reloaded.hidden.panel, sceneDiff: reloadDiff.diffPixels, storedKeys: Object.keys(stored).sort() },
    });
  });
}

/* ------------------------------------------------------------------ */
/* 2. Альбомный экран 1180×820: панель справа                          */
/* ------------------------------------------------------------------ */

async function sectionLandscapeFresh(shared) {
  const section = '2. Альбом 1180×820';
  await withSession({ viewport: LANDSCAPE }, async ({ page }) => {
    const info = await domInfo(page);
    checkShell(info, LANDSCAPE, 'side');
    checkClosedFresh(info);
    check(info.app.narrow === 'false', 'широкий альбомный экран');
    const hint = info.rects.hint;
    const freeCenter = (LANDSCAPE.width - 368) / 2;
    assertNear(hint.left + hint.width / 2, freeCenter, 2, 'подсказка центрирована в свободной области слева от будущей панели');
    check(hint.bottom <= LANDSCAPE.height - 8 && hint.top > 700, 'подсказка внизу свободной области', hint);

    const fullInitial = await fullShot(page, 'stage6-03-initial-landscape.png');
    const sceneInitial = await sceneShot(page, 'stage6-03-initial-landscape-scene.png');
    shared.landscapeInitialScene = sceneInitial;
    const single = await analyzeSingle(sceneInitial, LANDSCAPE.width, LANDSCAPE.height);
    const bbox = single.alpha.bboxCss;
    check(bbox[2] - bbox[0] >= LANDSCAPE.width * 0.2, 'бюст крупный в альбомном кадре (≥ 20% ширины)', bbox);
    check(bbox[3] - bbox[1] >= LANDSCAPE.height * 0.45, 'голова с шеей крупная в альбомном кадре (≥ 45% высоты)', bbox);
    check(bbox[2] < LANDSCAPE.width - 368 - 8, 'силуэт целиком в свободной области слева', bbox);
      check(single.interior.bandLeftMean - single.interior.bandRightMean >= 7, 'свет слева читается и в альбомном кадре: освещённая половина остаётся ярче', single.interior);
    check(
      !overlapsSilhouette(info.rects.undo, bbox) &&
        !overlapsSilhouette(info.rects.drawingStart, bbox) &&
        !overlapsSilhouette(info.rects.analysisTrigger, bbox) &&
        !overlapsSilhouette(info.rects.photoSave, bbox) &&
        !overlapsSilhouette(info.rects.trigger, bbox),
      'альбом: «Отменить», «Для рисования» и «Свет» не перекрывают голову',
      { undo: info.rects.undo, drawingStart: info.rects.drawingStart, trigger: info.rects.trigger, bbox },
    );
    const topGapLand =
      bbox[1] -
      Math.max(info.rects.undo.bottom, info.rects.drawingStart.bottom, info.rects.photoSave.bottom, info.rects.trigger.bottom);
    check(topGapLand >= 20, 'альбом: между верхними кнопками и макушкой остаётся воздух ≥ 20 px', { topGap: round(topGapLand) });
    check(!rectsOverlap(info.rects.undo, hint) && !rectsOverlap(info.rects.drawingStart, hint), 'альбом: кнопки не перекрывают подсказку');

    await page.locator('#light-trigger').tap();
    await page.waitForSelector('#app[data-panel="open"]');
    await page.waitForTimeout(380);
    const open = await domInfo(page);
    panelContentChecks(open, DEFAULT_STATE);
    const panelRect = open.rects.panel;
    check(
      Math.abs(panelRect.right - (LANDSCAPE.width - 14)) < 0.7 && Math.abs(panelRect.top - (info.rects.topControls.bottom + 10)) < 0.7,
      'панель прижата к правому краю и начинается под верхними кнопками',
      { panelRect, topControls: info.rects.topControls },
    );
    check(Math.abs(panelRect.width - 332) < 0.7, 'ширина боковой панели 332 px', panelRect);
    check(panelRect.height < LANDSCAPE.height - 28, 'панель целиком помещается по высоте без прокрутки', panelRect);
    check(
      open.rects.orbit.width >= 240 &&
        open.rects.height.width >= 130 &&
        open.rects.brightness.width >= 130,
      'схема и оба ползунка в боковой панели крупные и помещаются в два столбца',
      {
      orbit: open.rects.orbit,
      height: open.rects.height,
        brightness: open.rects.brightness,
      },
    );
    const sceneOpen = await sceneShot(page, 'stage6-04-panel-landscape-scene.png');
    const sceneDiff = await diffShots(sceneInitial, sceneOpen);
    check(sceneDiff.diffPixels === 0, 'открытие боковой панели не меняет 3D-кадр', sceneDiff);
    const fullOpen = await fullShot(page, 'stage6-04-panel-landscape.png');

    const gap = panelRect.left - bbox[2];
    check(gap >= 20, 'открытая боковая панель не перекрывает голову (зазор ≥ 20 px)', { gap: +gap.toFixed(1), panelRect, bbox });
    check(bbox[0] > 8, 'слева силуэт не упирается в край', bbox);

    // Исключаем панель и скрываемые кнопки вместе с их мягкими тенями (box-shadow).
    const exclusions = [
      [panelRect.left - 130, panelRect.top - 130, panelRect.right + 130, panelRect.bottom + 130],
      [info.rects.trigger.left - 60, info.rects.trigger.top - 60, info.rects.trigger.right + 60, info.rects.trigger.bottom + 60],
      [info.rects.modelTrigger.left - 70, info.rects.modelTrigger.top - 70, info.rects.modelTrigger.right + 70, info.rects.modelTrigger.bottom + 70],
      [info.rects.analysisTrigger.left - 70, info.rects.analysisTrigger.top - 70, info.rects.analysisTrigger.right + 70, info.rects.analysisTrigger.bottom + 70],
      [info.rects.photoSave.left - 70, info.rects.photoSave.top - 70, info.rects.photoSave.right + 70, info.rects.photoSave.bottom + 70],
      [open.rects.photoSave.left - 70, open.rects.photoSave.top - 70, open.rects.photoSave.right + 70, open.rects.photoSave.bottom + 70],
      [hint.left - 60, hint.top - 60, hint.right + 60, hint.bottom + 60],
    ];
    const outside = await diffOutside(fullInitial, fullOpen, LANDSCAPE.width, LANDSCAPE.height, exclusions);
    check(
      outside.outsideMaxDiff <= 1,
      'в альбомном окне вне UI кадры совпадают до открытия панели (3D-кадр — ровно 0; вне UI — не больше ±1 уровня дизеринга)',
      { outsideDiff: outside.outsideDiff, outsideMaxDiff: outside.outsideMaxDiff, outsidePixels: outside.outsidePixels },
    );

    await page.locator('#light-done').tap();
    await page.waitForSelector('#app[data-panel="closed"]');
    await page.waitForTimeout(340);
    const closed = await domInfo(page);
    checkClosedFresh(closed);
    check(closed.activeElement === 'light-trigger', 'фокус вернулся на «Свет»');
    const closedScene = await sceneShot(page);
    check((await diffShots(sceneInitial, closedScene)).diffPixels === 0, 'закрытие панели не меняет кадр');

    serialize(section, {
      initial: { silhouette: single.alpha, interior: single.interior },
      panel: {
        rect: panelRect,
        orbit: open.rects.orbit,
        slider: open.rects.height,
        gapToSilhouette: round(gap),
        sceneDiff: sceneDiff.diffPixels,
        outsideUiDiff: { outsideDiff: outside.outsideDiff, outsideMaxDiff: outside.outsideMaxDiff },
      },
    });
  });
}

/* ------------------------------------------------------------------ */
/* 3. Жесты: первый поворот, подсказка, перезагрузка, pinch, колесо     */
/* ------------------------------------------------------------------ */

async function sectionGestures(shared) {
  const section = '3. Жесты и сохранение';
  await withSession({ viewport: PORTRAIT }, async ({ page }) => {
    const initialInfo = await domInfo(page);
    checkClosedFresh(initialInfo);
    const initialScene = await sceneShot(page);
    const initialSingle = await analyzeSingle(initialScene, PORTRAIT.width, PORTRAIT.height);

    /* --- Поворот одним пальцем через CDP --- */
    await touchDrag(page, { x: 410, y: 440 }, { x: 550, y: 470 }, { steps: 12, hold: 14 });
    const rotatedState = await readStateAfterSave(page, 360);
    const expectedYaw = 26 + 140 * 0.32;
    const expectedPitch = -3 + 30 * 0.3;
    assertState(
      rotatedState,
      {
        version: 8,
        yaw: expectedYaw,
        pitch: expectedPitch,
        zoom: 1,
        panX: 0,
        panY: 0,
        azimuth: 322,
        elevation: 36,
        primaryLight: DEFAULT_STATE.primaryLight,
        secondLight: null,
        hasRotated: true,
      },
      0.6,
      'после поворота пальцем',
    );
    const rotatedInfo = await domInfo(page);
    check(rotatedInfo.attrs.hintOpacity < 0.05 && rotatedInfo.attrs.hintAriaHidden === 'true', 'после первого поворота подсказка исчезла', {
      opacity: rotatedInfo.attrs.hintOpacity,
    });
    check(rotatedInfo.rects.trigger && rotatedInfo.visible.trigger, 'кнопка «Свет» осталась на месте');
    const rotatedScene = await sceneShot(page);
    const rotatedFull = await fullShot(page, 'stage6-09-rotated.png');
    const rotSingle = await analyzeSingle(rotatedScene, PORTRAIT.width, PORTRAIT.height);
    const rotCompare = await compareScenes(initialScene, rotatedScene, PORTRAIT.width, PORTRAIT.height);
    check(!rotCompare.alpha.identical && rotCompare.alpha.iou < 0.98, 'поворот изменил силуэт головы', rotCompare.alpha);
    check(rotCompare.interior.changedFraction > 0.2, 'поворот изменил освещённость и форму на изображении', rotCompare.interior);
    check(rotSingle.alpha.bboxCss[2] - rotSingle.alpha.bboxCss[0] !== initialSingle.alpha.bboxCss[2] - initialSingle.alpha.bboxCss[0], 'рамка силуэта изменилась после поворота');

    record(section, 'firstTurn', {
      expectedYaw: round(expectedYaw),
      expectedPitch: round(expectedPitch),
      actual: rotatedState,
      hintOpacity: rotatedInfo.attrs.hintOpacity,
      silhouetteXor: rotCompare.alpha.xor,
      changedFraction: rotCompare.interior.changedFraction,
    });

    /* --- Перезагрузка: сцена и отсутствие подсказки сохраняются --- */
    await reloadScene(page);
    const reloadedInfo = await domInfo(page);
    checkClosedFresh(reloadedInfo, { rotated: true });
    check(reloadedInfo.app.layout === 'bottom', 'после перезагрузки раскладка та же');
    const reloadedState = await readState(page);
    assertState(reloadedState, rotatedState, 0.001, 'состояние после перезагрузки');
    const reloadedScene = await sceneShot(page);
    const reloadDiff = await diffShots(rotatedScene, reloadedScene);
    check(reloadDiff.diffPixels === 0 && reloadDiff.maxDiff === 0, 'после перезапуска кадр повёрнутой головы совпадает попиксельно', reloadDiff);
    await fullShot(page, 'stage6-10-restored.png');
    log(section, `после перезагрузки yaw=${round(reloadedState.yaw)}, pitch=${round(reloadedState.pitch)}, подсказка скрыта, кадр совпал (${reloadDiff.diffPixels} отличий)`);

    /* --- Pinch: масштаб без вращения --- */
    const beforePinchState = await readState(page);
    const beforePinchScene = reloadedScene;
    const beforePinchSingle = await analyzeSingle(beforePinchScene, PORTRAIT.width, PORTRAIT.height);
    await touchPinch(page, { x: 330, y: 426 }, { x: 490, y: 426 }, { x: 295, y: 426 }, { x: 525, y: 426 }, {
      steps: 10,
      hold: 14,
    });
    const afterPinchState = await readStateAfterSave(page, 360);
    const pinchSingle = await analyzeSingle(await sceneShot(page), PORTRAIT.width, PORTRAIT.height);
    const expectedZoom = 1 * (230 / 160);
    assertState(
      afterPinchState,
      {
        yaw: beforePinchState.yaw,
        pitch: beforePinchState.pitch,
        zoom: expectedZoom,
        panX: 0,
        panY: 0,
        azimuth: beforePinchState.azimuth,
        elevation: beforePinchState.elevation,
        hasRotated: true,
      },
      0.03,
      'после разведения пальцев',
    );
    check(afterPinchState.hasRotated === true && beforePinchState.hasRotated === true, 'флаг поворота сохраняется при pinch');
    check(pinchSingle.alpha.areaCss > beforePinchSingle.alpha.areaCss * 1.25, 'pinch увеличил голову на экране (> 25% площади)', {
      before: beforePinchSingle.alpha.areaCss,
      after: pinchSingle.alpha.areaCss,
    });
    const centerShift = Math.hypot(
      pinchSingle.alpha.centroidCss[0] - beforePinchSingle.alpha.centroidCss[0],
      pinchSingle.alpha.centroidCss[1] - beforePinchSingle.alpha.centroidCss[1],
    );
    // Центроид силуэта слегка смещается из-за перспективы (ближние части растут сильнее)
    // и возможного касания края кадра, но камера продолжает смотреть в ту же точку кадра.
    check(centerShift < 40, 'при масштабировании силуэт остаётся около центра кадра (сдвиг центроида < 40 px)', {
      centerShift: round(centerShift),
    });
    const zoomedFull = await fullShot(page, 'stage6-11-zoomed.png');

    /* --- Границы масштаба: сильно свести и развести пальцы --- */
    await touchPinch(page, { x: 290, y: 426 }, { x: 530, y: 426 }, { x: 390, y: 426 }, { x: 430, y: 426 }, {
      steps: 8,
      hold: 12,
    });
    const minState = await readStateAfterSave(page, 360);
    assertNear(minState.zoom, 0.55, 0.001, 'сильное сведение пальцев упирается в нижнюю границу масштаба 0.55');
    assertNear(minState.yaw, beforePinchState.yaw, 0.01, 'pinch внутрь не повернул голову');
    assertNear(minState.pitch, beforePinchState.pitch, 0.01, 'pinch внутрь не наклонил голову');
    const minScene = await sceneShot(page);

    await touchPinch(page, { x: 390, y: 426 }, { x: 430, y: 426 }, { x: 240, y: 426 }, { x: 580, y: 426 }, {
      steps: 10,
      hold: 12,
    });
    const maxState = await readStateAfterSave(page, 360);
    assertNear(maxState.zoom, 1.9, 0.001, 'сильное разведение пальцев упирается в верхнюю границу масштаба 1.9');
    assertNear(maxState.yaw, beforePinchState.yaw, 0.01, 'pinch наружу не повернул голову');
    assertNear(maxState.pitch, beforePinchState.pitch, 0.01, 'pinch наружу не наклонил голову');
    const maxScene = await sceneShot(page);
    const minSingle = await analyzeSingle(minScene, PORTRAIT.width, PORTRAIT.height);
    const maxSingle = await analyzeSingle(maxScene, PORTRAIT.width, PORTRAIT.height);
    check(minSingle.alpha.areaCss < beforePinchSingle.alpha.areaCss * 0.75, 'масштаб 0.55 заметно уменьшает голову', {
      minArea: minSingle.alpha.areaCss,
      base: beforePinchSingle.alpha.areaCss,
    });
    check(maxSingle.alpha.areaCss > beforePinchSingle.alpha.areaCss * 2, 'масштаб 1.9 заметно увеличивает голову', {
      maxArea: maxSingle.alpha.areaCss,
      base: beforePinchSingle.alpha.areaCss,
    });

    await reloadScene(page);
    const persistedZoomState = await readState(page);
    assertState(persistedZoomState, maxState, 0.001, 'масштаб и поза сохраняются после перезагрузки');
    const afterZoomReloadScene = await sceneShot(page);
    const zoomReloadDiff = await diffShots(maxScene, afterZoomReloadScene);
    check(zoomReloadDiff.diffPixels === 0, 'кадр в масштабе 1.9 восстанавливается после перезагрузки попиксельно', zoomReloadDiff);
    const zoomReloadInfo = await domInfo(page);
    checkClosedFresh(zoomReloadInfo, { rotated: true });

    record(section, 'pinch', {
      zoomAfterPinchOut: afterPinchState.zoom,
      expectedZoom,
      yawUnchanged: afterPinchState.yaw,
      pitchUnchanged: afterPinchState.pitch,
      areaBefore: beforePinchSingle.alpha.areaCss,
      areaAfter: pinchSingle.alpha.areaCss,
      zoomMin: minState.zoom,
      zoomMax: maxState.zoom,
      minArea: minSingle.alpha.areaCss,
      maxArea: maxSingle.alpha.areaCss,
      persistedZoom: persistedZoomState.zoom,
      zoomReloadDiff: zoomReloadDiff.diffPixels,
      zoomedShotBytes: zoomedFull.length,
    });
  });

  /* --- Колесо мыши: свежая сессия, подсказка должна остаться --- */
  await withSession({ viewport: PORTRAIT }, async ({ page }) => {
    const info0 = await domInfo(page);
    checkClosedFresh(info0);
    const scene0 = await sceneShot(page);
    const single0 = await analyzeSingle(scene0, PORTRAIT.width, PORTRAIT.height);
    await page.evaluate(() => {
      window.__lastWheel = null;
      window.addEventListener(
        'wheel',
        (event) => {
          window.__lastWheel = { deltaY: event.deltaY, deltaMode: event.deltaMode };
        },
        { capture: true, passive: true },
      );
    });
    await page.mouse.move(410, 440);
    await page.mouse.wheel(0, -300);
    const wheelEvent = await page.evaluate(() => window.__lastWheel);
    check(wheelEvent !== null && wheelEvent.deltaY < 0, 'событие колеса дошло до страницы', wheelEvent);
    // Playwright/Chromium при DPR=2 может уменьшить deltaY события в CSS-пикселях — считаем по факту.
    const wheelPx =
      wheelEvent.deltaMode === 1 ? wheelEvent.deltaY * 16 : wheelEvent.deltaMode === 2 ? wheelEvent.deltaY * 100 : wheelEvent.deltaY;
    const expectedWheelZoom = Math.exp(-Math.max(-600, Math.min(600, wheelPx)) * 0.0014);
    const wheelState = await readStateAfterSave(page, 340);
    assertState(
      wheelState,
      {
        version: 8,
        yaw: 26,
        pitch: -3,
        zoom: expectedWheelZoom,
        panX: 0,
        panY: 0,
        azimuth: 322,
        elevation: 36,
        primaryLight: DEFAULT_STATE.primaryLight,
        secondLight: null,
        hasRotated: false,
      },
      0.025,
      'после колеса мыши',
    );
    const infoWheel = await domInfo(page);
    check(infoWheel.attrs.hintOpacity > 0.95 && infoWheel.attrs.hintAriaHidden === 'false', 'колесо мыши не считается поворотом: подсказка остаётся');
    check(infoWheel.viewport.scrollY === 0 && infoWheel.viewport.scale === 1, 'колесо над сценой не прокручивает и не масштабирует страницу', infoWheel.viewport);
    const wheelScene = await sceneShot(page);
    const wheelSingle = await analyzeSingle(wheelScene, PORTRAIT.width, PORTRAIT.height);
    check(wheelSingle.alpha.areaCss > single0.alpha.areaCss * 1.3, 'колесо вверх приближает голову (> 30% площади)', {
      before: single0.alpha.areaCss,
      after: wheelSingle.alpha.areaCss,
    });
    const wheelCmp = await compareScenes(scene0, wheelScene, PORTRAIT.width, PORTRAIT.height);
    assertNear(wheelState.yaw, 26, 0.001, 'колесо не меняет yaw');
    check(wheelCmp.alpha.iou < 0.97, 'колесо меняет масштаб силуэта');

    for (let i = 0; i < 4; i += 1) {
      await page.mouse.wheel(0, 400);
      await page.waitForTimeout(40);
    }
    const wheelOutState = await readStateAfterSave(page, 340);
    assertNear(wheelOutState.zoom, 0.55, 0.001, 'колесо вниз упирается в нижнюю границу масштаба 0.55');
    assertNear(wheelOutState.yaw, 26, 0.001, 'колесо не поворачивает голову');
    assertNear(wheelOutState.pitch, -3, 0.001, 'колесо не наклоняет голову');
    check(wheelOutState.hasRotated === false, 'колесо не выставляет флаг первого поворота');
    check((await domInfo(page)).attrs.hintOpacity > 0.95, 'подсказка всё ещё видна после масштабирования колесом');

    serialize(section, {
      wheel: {
        eventDeltaY: wheelEvent.deltaY,
        eventDeltaMode: wheelEvent.deltaMode,
        zoomIn: wheelState.zoom,
        expectedIn: round(expectedWheelZoom, 4),
        zoomOutClamped: wheelOutState.zoom,
        areaBefore: single0.alpha.areaCss,
        areaAfterWheelIn: wheelSingle.alpha.areaCss,
        hintKept: true,
      },
    });
  });
}

/* ------------------------------------------------------------------ */
/* 4. Свет на анфас: тени носа, брови, подбородок; рамка неизменна      */
/* ------------------------------------------------------------------ */

function frontState(light) {
  return {
    version: 8,
    yaw: 0,
    pitch: 0,
    zoom: 1,
    panX: 0,
    panY: 0,
    primaryLight: { ...DEFAULT_STATE.primaryLight },
    secondLight: null,
    thirdLight: null,
    subject: 'head_structure',
    backdrop: null,
    surface: null,
    hasRotated: true,
    // Версия 7 строго требует analysis; без него validateState отверг бы
    // снимок и раздел 4 проверял бы сцену по умолчанию вместо анфасного света.
    analysis: { ...DEFAULT_ANALYSIS },
    // Версия 8 так же строго требует composition (этап 23).
    composition: { ...DEFAULT_COMPOSITION },
    ...light,
  };
}

async function captureFrontState(viewport, state, files, { openPanelAndCheck = false } = {}) {
  let result = null;
  await withSession({ viewport, seed: state }, async ({ page }) => {
    const info = await domInfo(page);
    checkShell(info, viewport, viewport.width > viewport.height ? 'side' : 'bottom');
    checkClosedFresh(info, { rotated: true });
    const stored = await readState(page);
    assertState(stored, state, 0.001, `загруженное состояние ${files.name}`);

    const scene = await sceneShot(page, files.scene);
    const single = await analyzeSingle(scene, viewport.width, viewport.height);
    const full = await fullShot(page, files.full);

    let panelResult = null;
    if (openPanelAndCheck) {
      await page.locator('#light-trigger').tap();
      await page.waitForSelector('#app[data-panel="open"]');
      await page.waitForTimeout(380);
      const open = await domInfo(page);
      panelContentChecks(open, state);
      const sceneOpen = await sceneShot(page);
      const sceneDiff = await diffShots(scene, sceneOpen);
      check(sceneDiff.diffPixels === 0, `открытие панели на анфас (${files.name}) не меняет 3D-кадр`, sceneDiff);
      const panelShot = await fullShot(page, files.panel);
      const panel = open.rects.panel;
      const bbox = single.alpha.bboxCss;
      const verticalGap = panel.top - bbox[3];
      const horizontalGap = panel.left - bbox[2];
      if (open.app.layout === 'side') {
        check(horizontalGap >= 16, `анфас ${viewport.width}×${viewport.height}: боковая панель не перекрывает голову (зазор ≥ 16 px)`, {
          horizontalGap,
          panel,
          bbox,
        });
        check(bbox[0] > 8 && bbox[3] < viewport.height - 8, 'анфас целиком в свободной области', bbox);
      } else {
        check(verticalGap >= 16, `анфас ${viewport.width}×${viewport.height}: нижняя панель не перекрывает голову (зазор ≥ 16 px)`, {
          verticalGap,
          panel,
          bbox,
        });
        check(bbox[2] < viewport.width - 8 && bbox[0] > 8, 'анфас по ширине помещается на экране', bbox);
      }
      check(panelShot.length > 10000, 'кадр с открытой панелью на анфас сохранён');
      await page.locator('#light-done').tap();
      await page.waitForSelector('#app[data-panel="closed"]');
      await page.waitForTimeout(250);
      panelResult = {
        panel: { width: panel.width, height: panel.height, left: panel.left, top: panel.top },
        horizontalGap: round(horizontalGap),
        verticalGap: round(verticalGap),
        sceneDiff: sceneDiff.diffPixels,
        artifact: files.panel,
      };
    }
    result = { scene, full, single, info, panelResult };
  });
  return result;
}

async function sectionFrontLighting(shared) {
  const section = '4. Свет на анфас (820×1180)';
  const states = {
    left: frontState({ azimuth: 315, elevation: 22 }),
    right: frontState({ azimuth: 45, elevation: 22 }),
    high: frontState({ azimuth: 0, elevation: 68 }),
    low: frontState({ azimuth: 0, elevation: -42 }),
    mid: frontState({ azimuth: 0, elevation: 15 }),
  };
  const files = {
    left: { name: 'front-left', full: 'stage6-05-front-left.png', scene: 'stage6-05-front-left-scene.png' },
    right: { name: 'front-right', full: 'stage6-06-front-right.png', scene: 'stage6-06-front-right-scene.png' },
    high: { name: 'front-high', full: 'stage6-07-front-high.png', scene: 'stage6-07-front-high-scene.png' },
    low: { name: 'front-low', full: 'stage6-08-front-low.png', scene: 'stage6-08-front-low-scene.png' },
    mid: { name: 'front-mid', full: null, scene: null, panel: 'stage6-panel-front-temp.png' },
  };

  const shots = {};
  for (const key of ['left', 'right', 'high', 'low', 'mid']) {
    const captured = await captureFrontState(PORTRAIT, states[key], files[key], {
      openPanelAndCheck: key === 'mid',
    });
    shots[key] = captured;
    if (key === 'mid') {
      // Переименовываем кадр с панелью на анфас в понятное имя.
      const src = path.join(OUT, files[key].panel);
      if (fs.existsSync(src)) {
        const next = path.join(OUT, 'stage6-panel-front-portrait.png');
        fs.renameSync(src, next);
        delete metrics.artifacts[files[key].panel];
        captured.panelResult.artifact = 'stage6-panel-front-portrait.png';
        metrics.artifacts['stage6-panel-front-portrait.png'] = fs.statSync(next).size;
      }
    }
  }

  const left = shots.left;
  const right = shots.right;
  const high = shots.high;
  const low = shots.low;
  const mid = shots.mid;

  // Все кадры — одна и та же поза и камера: альфа-канал силуэта обязан совпасть.
  const pairs = [
    ['left', left.scene, 'right', right.scene],
    ['left', left.scene, 'high', high.scene],
    ['high', high.scene, 'low', low.scene],
    ['high', high.scene, 'mid', mid.scene],
  ];
  for (const [nameA, a, nameB, b] of pairs) {
    const cmp = await compareScenes(a, b, PORTRAIT.width, PORTRAIT.height);
    // fix5: сравниваем ядро силуэта (alpha === 255) — его не задевают полупрозрачные
    // маркеры ламп, которые перемещаются вместе со светом (см. комментарий в compare).
    check(cmp.alpha.coreXor === 0, `силуэт и камера не меняются: ${nameA} vs ${nameB}`, {
      coreXor: cmp.alpha.coreXor,
      xor: cmp.alpha.xor,
      identical: cmp.alpha.identical,
      iou: cmp.alpha.iou,
    });
    check(cmp.alpha.coreIou === 1, `IoU ядра силуэтов ${nameA}/${nameB} = 1`, { coreIou: cmp.alpha.coreIou, iou: cmp.alpha.iou });
  }
  for (const key of ['left', 'right', 'high', 'low', 'mid']) {
    const st = await analyzeSingle(shots[key].scene, PORTRAIT.width, PORTRAIT.height);
    shots[key].analysis = st;
    check(st.alpha.count > 100000, `кадр ${key}: голова с шеей на месте`);
  }

  const cmpLR = await compareScenes(left.scene, right.scene, PORTRAIT.width, PORTRAIT.height);
  const cmpHL = await compareScenes(high.scene, low.scene, PORTRAIT.width, PORTRAIT.height);
  const cmpHM = await compareScenes(high.scene, mid.scene, PORTRAIT.width, PORTRAIT.height);
  const cmpLM = await compareScenes(left.scene, mid.scene, PORTRAIT.width, PORTRAIT.height);

  // --- Тень носа переходит на другую сторону ---
  const lLeftBox = left.analysis.regions.noseShadowLeft.mean;
  const lRightBox = left.analysis.regions.noseShadowRight.mean;
  const rLeftBox = right.analysis.regions.noseShadowLeft.mean;
  const rRightBox = right.analysis.regions.noseShadowRight.mean;
  check(lLeftBox - lRightBox > 60, 'свет слева: левая щека у носа яркая, правая — в тени от носа (разница > 60)', {
    lLeftBox,
    lRightBox,
  });
  check(rRightBox - rLeftBox > 60, 'свет справа: правая щека у носа яркая, левая — в тени от носа (разница > 60)', {
    rRightBox,
    rLeftBox,
  });
  check(cmpLR.regions.noseShadowLeft.delta < -60, 'перенос света слева направо затемняет левую зону у носа (< −60)', cmpLR.regions.noseShadowLeft);
  check(cmpLR.regions.noseShadowRight.delta > 60, 'перенос света слева направо освещает правую зону у носа (> 60)', cmpLR.regions.noseShadowRight);
  check(cmpLR.regions.noseShadowLeft.changedFraction > 0.6, 'в зоне тени слева изменилось большинство пикселей', cmpLR.regions.noseShadowLeft);
  check(cmpLR.regions.noseShadowRight.changedFraction > 0.6, 'в зоне тени справа изменилось большинство пикселей', cmpLR.regions.noseShadowRight);
  check(cmpLR.interior.changedFraction > 0.35, 'перенос света меняет значительную часть изображения головы', cmpLR.interior);

  // --- Подъём света: тени под бровями и подбородком ---
  const highEyeL = high.analysis.regions.underBrowLeft.mean;
  const highEyeR = high.analysis.regions.underBrowRight.mean;
  const lowEyeL = low.analysis.regions.underBrowLeft.mean;
  const lowEyeR = low.analysis.regions.underBrowRight.mean;
  const midEyeL = mid.analysis.regions.underBrowLeft.mean;
  const midEyeR = mid.analysis.regions.underBrowRight.mean;
  check(lowEyeL - highEyeL > 30, 'верхний свет (68°) затемняет зону под левой бровью сильнее нижнего (−42°) (> 30)', {
    high: highEyeL,
    low: lowEyeL,
  });
  check(lowEyeR - highEyeR > 20, 'верхний свет затемняет зону под правой бровью сильнее нижнего (> 20)', {
    high: highEyeR,
    low: lowEyeR,
  });
  check(midEyeL - highEyeL > 30, 'подъём света с 15° до 68° усиливает тень под левой бровью (> 30)', {
    high: highEyeL,
    mid: midEyeL,
  });
  check(midEyeR - highEyeR > 20, 'подъём света с 15° до 68° усиливает тень под правой бровью (> 20)', {
    high: highEyeR,
    mid: midEyeR,
  });
  const highChin = high.analysis.regions.underChinNeck.mean;
  const lowChin = low.analysis.regions.underChinNeck.mean;
  const midChin = mid.analysis.regions.underChinNeck.mean;
  check(lowChin - highChin > 70, 'верхний свет отбрасывает тень под подбородок на шею сильнее нижнего (> 70)', {
    high: highChin,
    low: lowChin,
  });
  check(midChin - highChin > 15, 'подъём света с 15° до 68° усиливает тень под подбородком (> 15)', {
    high: highChin,
    mid: midChin,
  });
  check(cmpHL.interior.changedFraction > 0.4, 'верхний и нижний свет сильно различаются по всему лицу', cmpHL.interior);
  check(cmpHM.interior.changedFraction > 0.2, 'подъём света меняет заметную часть изображения', cmpHM.interior);

  serialize(section, {
    states: Object.fromEntries(
      Object.entries(states).map(([key, value]) => [key, value]),
    ),
    silhouettes: Object.fromEntries(
      ['left', 'right', 'high', 'low', 'mid'].map((key) => [key, shots[key].analysis.alpha]),
    ),
    leftRight: {
      regions: cmpLR.regions,
      interior: cmpLR.interior,
      leftBoxInLeftLight: lLeftBox,
      rightBoxInLeftLight: lRightBox,
      leftBoxInRightLight: rLeftBox,
      rightBoxInRightLight: rRightBox,
    },
    highLowMid: {
      high: {
        underBrowLeft: highEyeL,
        underBrowRight: highEyeR,
        underChinNeck: highChin,
        upperNeck: high.analysis.regions.upperNeck.mean,
      },
      low: {
        underBrowLeft: lowEyeL,
        underBrowRight: lowEyeR,
        underChinNeck: lowChin,
        upperNeck: low.analysis.regions.upperNeck.mean,
      },
      mid: {
        underBrowLeft: midEyeL,
        underBrowRight: midEyeR,
        underChinNeck: midChin,
        upperNeck: mid.analysis.regions.upperNeck.mean,
      },
      highVsLow: { interior: cmpHL.interior, underChin: cmpHL.regions.underChinNeck },
      highVsMid: { interior: cmpHM.interior, underBrowLeft: cmpHM.regions.underBrowLeft, underBrowRight: cmpHM.regions.underBrowRight, underChin: cmpHM.regions.underChinNeck },
      leftVsMid: { interior: cmpLM.interior },
    },
    panelFrontPortrait: mid.panelResult,
  });

  /* --- Анфас в альбомном окне с открытой боковой панелью --- */
  const land = await captureFrontState(
    LANDSCAPE,
    states.left,
    { name: 'front-left-landscape', full: 'stage6-05-front-left-landscape.png', scene: null, panel: 'stage6-panel-front-landscape.png' },
    { openPanelAndCheck: true },
  );
  serialize(section, {
    ...metrics.sections[section].result,
    landscapeFront: {
      silhouette: land.single.alpha,
      panelFront: land.panelResult,
    },
  });
  shared.frontShots = shots;
}

/* ------------------------------------------------------------------ */
/* 5. Управление светом в панели: схема, высота, 360°, сохранение        */
/* ------------------------------------------------------------------ */

async function orbitPoint(page, azimuthDeg, radiusFactor = 78 / 240) {
  const rect = (await domInfo(page)).rects.orbit;
  const cx = rect.left + rect.width / 2;
  const cy = rect.top + rect.height / 2;
  const radius = rect.width * radiusFactor;
  return {
    x: cx + Math.sin((azimuthDeg * Math.PI) / 180) * radius,
    y: cy + Math.cos((azimuthDeg * Math.PI) / 180) * radius,
    cx,
    cy,
    radius,
  };
}

function expectedLampTransform(azimuthDeg) {
  const az = (azimuthDeg * Math.PI) / 180;
  return {
    x: 120 + Math.sin(az) * 78,
    y: 120 + Math.cos(az) * 78,
  };
}

async function sectionLightControls(shared) {
  const section = '5. Управление светом';
  const seed = frontState({ azimuth: 322, elevation: 36 });
  await withSession({ viewport: LANDSCAPE, seed }, async ({ page }) => {
    const baseInfo = await domInfo(page);
    checkShell(baseInfo, LANDSCAPE, 'side');
    checkClosedFresh(baseInfo, { rotated: true });
    const baseScene = await sceneShot(page);
    const baseSingle = await analyzeSingle(baseScene, LANDSCAPE.width, LANDSCAPE.height);
    const baseState = await readState(page);

    await page.locator('#light-trigger').tap();
    await page.waitForSelector('#app[data-panel="open"]');
    await page.waitForTimeout(380);
    const open = await domInfo(page);
    panelContentChecks(open, seed);
    check(open.activeElement === 'light-panel', 'фокус на панели после открытия');

    /* --- Ведение лампы пальцем по кругу: из 322° в 45° --- */
    const cdpSession = await newCdp(page);
    const touch = makeTouch(cdpSession);
    const start = await orbitPoint(page, 322);
    const end = await orbitPoint(page, 45);
    await touch.start([{ x: start.x, y: start.y, id: 1 }]);
    const sampled = [];
    for (let i = 1; i <= 16; i += 1) {
      await wait(18);
      const az = 322 + ((45 - 322 + 360) % 360) * (i / 16); // 322 → 360 → 45
      const p = await orbitPoint(page, az % 360);
      await touch.move([{ x: p.x, y: p.y, id: 1 }]);
      await page.waitForTimeout(22);
      const now = Number(await page.locator('#orbit').getAttribute('aria-valuenow'));
      sampled.push(now);
    }
    await wait(20);
    await touch.end([]);
    const afterDragState = await readStateAfterSave(page, 360);
    assertNear(afterDragState.azimuth, 45, 1.5, 'ведение точки по кругу выставило азимут ≈ 45°');
    assertState(
      afterDragState,
      { yaw: 0, pitch: 0, zoom: 1, elevation: 36, hasRotated: true },
      0.001,
      'ведение света не меняет позу, масштаб и высоту',
    );
    check(sampled.includes(0) || sampled.some((value, i) => i > 0 && sampled[i - 1] > 300 && value < 60), 'по пути 322°→45° азимут перешёл через 360°→0°', {
      sampled,
    });
    check(sampled.every((value) => Number.isInteger(value) && value >= 0 && value <= 359), 'все промежуточные значения азимута в диапазоне 0…359', sampled);
    const infoAfterDrag = await domInfo(page);
    check(Number(infoAfterDrag.attrs.orbitNow) === Math.floor(afterDragState.azimuth), 'aria-valuenow обновился до фактического азимута', {
      now: infoAfterDrag.attrs.orbitNow,
      azimuth: afterDragState.azimuth,
    });
    check(infoAfterDrag.attrs.orbitText === 'спереди справа, выше головы', 'озвучка схемы стала «спереди справа, выше головы»', {
      text: infoAfterDrag.attrs.orbitText,
    });
    const lampAfterDrag = expectedLampTransform(afterDragState.azimuth);
    const lampXY = infoAfterDrag.attrs.lampTransform.match(/translate\(([-\d.]+)\s+([-\d.]+)\)/).slice(1, 3).map(Number);
    assertNear(lampXY[0], lampAfterDrag.x, 0.1, 'точка-лампа на схеме справа (x при 45°)');
    assertNear(lampXY[1], lampAfterDrag.y, 0.1, 'точка-лампа на схеме спереди справа (y при 45°)');

    const sceneAfterDrag = await sceneShot(page);
    const dragCmp = await compareScenes(baseScene, sceneAfterDrag, LANDSCAPE.width, LANDSCAPE.height);
    check(silhouetteUnchanged(dragCmp), 'при движении света ракурс и кадр не меняются (силуэт совпал, IoU ≥ 0.999)', dragCmp.alpha);
    check(dragCmp.interior.changedFraction > 0.3, 'движение света реально меняет рендер (освещённость)', dragCmp.interior);
    const fullAfterDrag = await fullShot(page, 'stage6-panel-light-right.png');

    /* --- Полный оборот на 360° одной рукой --- */
    // Ждёт, пока доставленный pointermove обновит aria-valuenow около ожидаемого угла
    // (CDP-события и кадры страницы асинхронны, поэтому просто читать сразу нельзя).
    const waitOrbitNear = async (expected) => {
      await page
        .waitForFunction(
          (exp) => {
            const element = document.querySelector('#orbit');
            if (!element) return false;
            const now = Number(element.getAttribute('aria-valuenow'));
            if (!Number.isFinite(now)) return false;
            const delta = (now - exp + 360) % 360;
            return delta <= 4 || delta >= 356;
          },
          expected,
          { timeout: 600 },
        )
        .catch(() => {});
      await page.waitForTimeout(16);
      return Number(await page.locator('#orbit').getAttribute('aria-valuenow'));
    };
    const fullStart = await orbitPoint(page, 350);
    await touch.start([{ x: fullStart.x, y: fullStart.y, id: 1 }]);
    const circleSamples = [await waitOrbitNear(350)];
    for (let step = 1; step <= 36; step += 1) {
      await wait(16);
      const expectedAzimuth = (350 + step * 10) % 360;
      const p = await orbitPoint(page, expectedAzimuth);
      await touch.move([{ x: p.x, y: p.y, id: 1 }]);
      circleSamples.push(await waitOrbitNear(expectedAzimuth));
    }
    await wait(20);
    await touch.end([]);
    await cdpSession.detach();
    const afterCircleState = await readStateAfterSave(page, 360);
    assertNear(afterCircleState.azimuth, 350, 1.2, 'полный оборот на 360° возвращает лампу в исходный азимут 350°');
    check(circleSamples.length === 37, 'замеры полного оборота: 37 точек', { length: circleSamples.length });
    const normalizedSteps = [];
    for (let i = 1; i < circleSamples.length; i += 1) {
      normalizedSteps.push((circleSamples[i] - circleSamples[i - 1] + 360) % 360);
    }
    const monotone = normalizedSteps.every((delta) => delta >= 7 && delta <= 13);
    check(monotone, 'на полном обороте азимут растёт на ≈10° за шаг и проходит через 0°', { samples: circleSamples, normalizedSteps });
    check(circleSamples.some((value, i) => i > 0 && circleSamples[i - 1] > 300 && value < 40), 'полный оборот включает переход 359°→0°', {
      samples: circleSamples,
    });
    assertNear(afterCircleState.yaw, 0, 0.001, 'полный оборот света не трогает голову');
    assertNear(afterCircleState.pitch, 0, 0.001, 'полный оборот света не наклоняет голову');
    const sceneAfterCircle = await sceneShot(page);
    const circleCmp = await compareScenes(baseScene, sceneAfterCircle, LANDSCAPE.width, LANDSCAPE.height);
    // На границе силуэта порог альфа=128 может перевернуть единичные пиксели
    // из-за субпиксельного дизеринга (IoU ≈ 0.9999 даже при точном азимуте 350°).
    // Камера и ракурс неизменны (yaw/pitch проверены выше), поэтому требуем
    // практически тождественный силуэт, а не побитовое равенство его маски.
    check(
      silhouetteUnchanged(circleCmp),
      'полный оборот света не сдвигает камеру и ракурс (силуэт совпал, IoU ≥ 0.999)',
      { iou: circleCmp.alpha.iou, xor: circleCmp.alpha.xor, azimuth: afterCircleState.azimuth },
    );
    assertNear(afterCircleState.azimuth, 350, 1.2, 'после круга азимут 350°');
    const startAt350 = await orbitPoint(page, 350);
    void startAt350;

    /* --- Клавиатура на схеме --- */
    await page.locator('#orbit').focus();
    check((await domInfo(page)).activeElement === 'orbit', 'схема получает фокус с клавиатуры');
    const keyStart = afterCircleState.azimuth;
    await page.locator('#orbit').press('ArrowLeft');
    await page.waitForTimeout(40);
    let keyNow = Number(await page.locator('#orbit').getAttribute('aria-valuenow'));
    const stateAfterLeft = await readStateAfterSave(page, 300);
    assertNear(stateAfterLeft.azimuth, (keyStart - 5 + 360) % 360, 0.2, 'ArrowLeft уменьшает азимут на 5°');
    await page.locator('#orbit').press('Shift+ArrowRight');
    await page.waitForTimeout(40);
    const stateAfterRight = await readStateAfterSave(page, 300);
    assertNear(stateAfterRight.azimuth, (stateAfterLeft.azimuth + 15) % 360, 0.2, 'Shift+ArrowRight увеличивает азимут на 15°');
    keyNow = Number(await page.locator('#orbit').getAttribute('aria-valuenow'));
    check(keyNow === Math.floor(stateAfterRight.azimuth), 'aria-valuenow согласован с состоянием после клавиатуры', {
      keyNow,
      azimuth: stateAfterRight.azimuth,
    });
    await page.locator('#orbit').press('ArrowUp');
    await page.waitForTimeout(40);
    const stateAfterUp = await readStateAfterSave(page, 280);
    assertNear(stateAfterUp.azimuth, (stateAfterRight.azimuth + 5) % 360, 0.2, 'ArrowUp увеличивает азимут на 5°');
    check(stateAfterUp.yaw === 0 && stateAfterUp.pitch === 0 && stateAfterUp.zoom === 1, 'стрелки схемы не меняют голову и масштаб');
    check((await domInfo(page)).viewport.scrollY === 0, 'стрелки не прокручивают страницу');
    const ariaText = await page.locator('#orbit').getAttribute('aria-valuetext');
    check(typeof ariaText === 'string' && ariaText.length > 4 && ariaText.includes('спереди'), 'aria-valuetext обновляется по-русски', { ariaText });

    /* --- Ползунок высоты: Home/End/стрелка и касание --- */
    await page.locator('#light-height').focus();
    check((await domInfo(page)).activeElement === 'light-height', 'ползунок получает фокус');
    await page.locator('#light-height').press('Home');
    const lowState = await readStateAfterSave(page, 320);
    assertNear(lowState.elevation, -55, 0.001, 'Home опускает свет к нижней границе (−55°)');
    const lowInfo = await domInfo(page);
    check(
      lowInfo.attrs.heightText === 'низко, свет снизу' && lowInfo.attrs.heightValue === '0' && lowInfo.attrs.heightFill === '0%',
      'ползунок и озвучка на нижней границе',
      lowInfo.attrs,
    );
    const lowScene = await sceneShot(page, 'stage6-panel-light-low-scene.png');
    const lowCmp = await compareScenes(sceneAfterCircle, lowScene, LANDSCAPE.width, LANDSCAPE.height);
    check(silhouetteUnchanged(lowCmp), 'опускание света не меняет кадр/ракурс (силуэт совпал, IoU ≥ 0.999)', lowCmp.alpha);
    check(lowCmp.interior.changedFraction > 0.2, 'опускание света меняет рендер', lowCmp.interior);

    await page.locator('#light-height').press('End');
    const highState = await readStateAfterSave(page, 320);
    assertNear(highState.elevation, 75, 0.001, 'End поднимает свет к верхней границе (75°)');
    const highInfo = await domInfo(page);
    check(
      highInfo.attrs.heightText === 'высоко, сверху' && highInfo.attrs.heightValue === '100' && highInfo.attrs.heightFill === '100%',
      'ползунок и озвучка на верхней границе',
      highInfo.attrs,
    );
    const highScene = await sceneShot(page, 'stage6-panel-light-high-scene.png');
    const highLowCmp = await compareScenes(lowScene, highScene, LANDSCAPE.width, LANDSCAPE.height);
    check(silhouetteUnchanged(highLowCmp), 'подъём света не меняет кадр/ракурс (силуэт совпал, IoU ≥ 0.999)', highLowCmp.alpha);
    check(highLowCmp.interior.changedFraction > 0.3, 'подъём света заметно меняет рендер', highLowCmp.interior);

    await page.locator('#light-height').press('ArrowLeft');
    const stepState = await readStateAfterSave(page, 300);
    const expectedStep = -55 + 0.99 * 130;
    assertNear(stepState.elevation, expectedStep, 0.05, 'ArrowLeft уменьшает высоту на один шаг (1.3°)');
    check((await domInfo(page)).attrs.heightValue === '99', 'значение ползунка 99 после ArrowLeft');

    const sliderRect = (await domInfo(page)).rects.height;
    await page.touchscreen.tap(sliderRect.left + sliderRect.width * 0.25, sliderRect.top + sliderRect.height / 2);
    await page.waitForTimeout(60);
    const afterTapInfo = await domInfo(page);
    const tapValue = Number(afterTapInfo.attrs.heightValue);
    const tapState = await readStateAfterSave(page, 330);
    check(tapValue >= 12 && tapValue <= 34, 'касание по трети ползунка ставит значение около 25%', { tapValue });
    assertNear(tapState.elevation, -55 + (tapValue / 100) * 130, 0.03, 'касание ползунка меняет высоту света в состоянии');
    assertNear(tapState.azimuth, stepState.azimuth, 0.001, 'ползунок не меняет азимут');
    check(tapState.yaw === 0 && tapState.pitch === 0 && tapState.zoom === 1, 'ползунок не меняет позу и масштаб');
    check(afterTapInfo.attrs.heightFill === `${tapValue}%`, 'заливка ползунка соответствует значению', {
      fill: afterTapInfo.attrs.heightFill,
      value: tapValue,
    });
    const sceneAfterTap = await sceneShot(page);
    const tapCmp = await compareScenes(highScene, sceneAfterTap, LANDSCAPE.width, LANDSCAPE.height);
    check(tapCmp.interior.changedFraction > 0.2 && silhouetteUnchanged(tapCmp), 'касание ползунка меняет свет, но не кадр (силуэт совпал, IoU ≥ 0.999)', {
      interior: tapCmp.interior,
      alpha: { xor: tapCmp.alpha.xor, iou: tapCmp.alpha.iou },
    });

    async function assertLampMatchesState(state, label) {
      const current = await domInfo(page);
      const exp = expectedLampTransform(state.azimuth);
      const xy = current.attrs.lampTransform.match(/translate\(([-\d.]+)\s+([-\d.]+)\)/).slice(1, 3).map(Number);
      assertNear(xy[0], exp.x, 0.15, `${label}: точка-лампа на схеме по x соответствует азимуту ${round(state.azimuth)}`);
      assertNear(xy[1], exp.y, 0.15, `${label}: точка-лампа на схеме по y соответствует азимуту ${round(state.azimuth)}`);
      check(Number(current.attrs.orbitNow) === Math.floor(state.azimuth), `${label}: aria-valuenow соответствует азимуту`, {
        now: current.attrs.orbitNow,
        azimuth: state.azimuth,
      });
      check(current.attrs.heightValue === String(Math.round(((state.elevation + 55) / 130) * 100)), `${label}: ползунок соответствует высоте`, {
        value: current.attrs.heightValue,
        elevation: state.elevation,
      });
    }
    await assertLampMatchesState(tapState, 'после касания ползунка');

    /* --- Перезагрузка: панель закрыта, сцена и свет восстановлены --- */
    const beforeReloadScene = sceneAfterTap;
    const beforeReloadState = tapState;
    await reloadScene(page);
    const infoReload = await domInfo(page);
    checkShell(infoReload, LANDSCAPE, 'side');
    checkClosedFresh(infoReload, { rotated: true });
    const stateReload = await readState(page);
    assertState(stateReload, beforeReloadState, 0.001, 'после перезагрузки сохранились поза, масштаб, азимут и высота');
    const sceneReload = await sceneShot(page);
    const reloadDiff = await diffShots(beforeReloadScene, sceneReload);
    check(reloadDiff.diffPixels === 0 && reloadDiff.maxDiff === 0, 'после перезагрузки рендер света совпадает попиксельно', reloadDiff);

    await page.locator('#light-trigger').tap();
    await page.waitForSelector('#app[data-panel="open"]');
    await page.waitForTimeout(340);
    const reopened = await domInfo(page);
    panelContentChecks(reopened, stateReload);
    await assertLampMatchesState(stateReload, 'после перезагрузки');
    check(Math.floor(stateReload.azimuth) === Number(reopened.attrs.orbitNow), 'после перезагрузки схема показывает сохранённый азимут');
    await page.locator('#light-done').tap();
    await page.waitForSelector('#app[data-panel="closed"]');

    serialize(section, {
      orbitDrag: {
        startAzimuth: 322,
        endAzimuth: afterDragState.azimuth,
        sampledDuringDrag: sampled,
        heightUnchanged: afterDragState.elevation,
        poseUnchanged: { yaw: afterDragState.yaw, pitch: afterDragState.pitch, zoom: afterDragState.zoom },
        sceneChangedFraction: dragCmp.interior.changedFraction,
        silhouetteXor: dragCmp.alpha.xor,
        silhouetteCoreXor: dragCmp.alpha.coreXor,
        screenshot: 'stage6-panel-light-right.png',
        screenshotBytes: fullAfterDrag.length,
      },
      fullCircle: {
        samples: circleSamples,
        normalizedSteps,
        endAzimuth: afterCircleState.azimuth,
        silhouetteXor: circleCmp.alpha.xor,
        silhouetteCoreXor: circleCmp.alpha.coreXor,
      },
      keyboardOrbit: {
        afterLeft: stateAfterLeft.azimuth,
        afterShiftRight: stateAfterRight.azimuth,
        afterUp: stateAfterUp.azimuth,
        ariaText,
      },
      height: {
        low: { elevation: lowState.elevation, value: lowInfo.attrs.heightValue, text: lowInfo.attrs.heightText, sceneBytes: lowScene.length },
        high: { elevation: highState.elevation, value: highInfo.attrs.heightValue, text: highInfo.attrs.heightText, sceneBytes: highScene.length },
        afterArrowLeft: stepState.elevation,
        afterTap: { value: tapValue, elevation: tapState.elevation },
        lowVsCircle: lowCmp.interior,
        highVsLow: highLowCmp.interior,
        highVsTap: tapCmp.interior,
        silhouetteXor: { low: lowCmp.alpha.xor, high: highLowCmp.alpha.xor, tap: tapCmp.alpha.xor },
        silhouetteCoreXor: { low: lowCmp.alpha.coreXor, high: highLowCmp.alpha.coreXor, tap: tapCmp.alpha.coreXor },
      },
      reload: {
        azimuth: stateReload.azimuth,
        elevation: stateReload.elevation,
        yaw: stateReload.yaw,
        pitch: stateReload.pitch,
        zoom: stateReload.zoom,
        sceneDiffPixels: reloadDiff.diffPixels,
        panelClosedAfterReload: infoReload.hidden.panel,
        hintOpacity: infoReload.attrs.hintOpacity,
      },
    });
    void baseSingle;
    void baseState;
  });
}

/* ------------------------------------------------------------------ */
/* 16. Анимация света (fix5)                                           */
/* ------------------------------------------------------------------ */

async function sectionLightAnimation() {
  const section = '16. Анимация света (fix5)';
  // Свежая сессия без seed: localStorage пуст, пока первое действие не сохранит
  // снимок (readState → null до первой отложенной записи). Стартовый азимут —
  // исходный 322° из DEFAULTS (src/state.ts).
  await withSession({ viewport: PORTRAIT }, async ({ page }) => {
    const animationPressed = () => page.locator('#light-animation').getAttribute('aria-pressed');
    const whitePressed = () => page.locator('#color-white').getAttribute('aria-pressed');
    // announce() очищает live-регион сразу и выставляет текст через setTimeout(30 мс),
    // поэтому после каждого действия статус перечитывается заново, а не кэшируется.
    const settleAnnounce = () => page.waitForTimeout(120);
    // Ограниченный опрос сохранения: до первого тика readState отдаёт null, затем
    // отложенная запись (140 мс) пишет сдвинутый азимут. Бюджет 32 × 300 мс ≈ 9,6 с.
    // Скорость 15°/с по секундомеру здесь не проверяется (rAF на SwiftShader
    // нестабилен по времени) — правило шага покрыто tests/lightAnimation.test.ts.
    const waitAzimuthMoved = async (label) => {
      let saved = await readStateAfterSave(page, 300);
      let polls = 1;
      while (polls < 32 && (saved === null || saved.azimuth === 322)) {
        saved = await readStateAfterSave(page, 300);
        polls += 1;
      }
      check(saved !== null && saved.azimuth !== 322, `${label}: сохранённый азимут отличается от исходных 322°`, {
        polls,
        azimuth: saved === null ? null : saved.azimuth,
      });
      return { saved, polls };
    };

    await page.locator('#light-trigger').tap();
    await page.waitForSelector('#app[data-panel="open"]');
    await waitPanelOpaque(page);
    const opened = await domInfo(page);
    check(opened.app.panelKind === 'light', 'открыта панель «Свет» (data-panel-kind="light")', { panelKind: opened.app.panelKind });

    /* --- а. До запуска «Анимация» отпущена --- */
    const initialPressed = await animationPressed();
    check(initialPressed === 'false', 'до запуска «Анимация» отпущена (aria-pressed="false")', { pressed: initialPressed });

    /* --- б. Запуск: кнопка нажата, включение озвучено --- */
    await page.locator('#light-animation').tap();
    await settleAnnounce();
    const started = await domInfo(page);
    const startedPressed = await animationPressed();
    check(startedPressed === 'true', 'после нажатия «Анимация» нажата (aria-pressed="true")', { pressed: startedPressed });
    check(started.attrs.liveStatus.includes('Анимация света включена: лампа обходит модель по кругу.'), 'включение анимации озвучено', {
      live: started.attrs.liveStatus,
    });

    /* --- в. Лампа идёт: сохранённый азимут уходит от 322° --- */
    const firstRun = await waitAzimuthMoved('первый запуск «Анимация»');

    /* --- г. Нажатие на уже выбранный «Белый» останавливает бег, не меняя цвет --- */
    await page.locator('#color-white').tap();
    await settleAnnounce();
    const stopped = await domInfo(page);
    const stoppedPressed = await animationPressed();
    const whiteStillPressed = await whitePressed();
    check(stoppedPressed === 'false', 'ручной выбор уже выбранного цвета отпускает «Анимацию» (aria-pressed="false")', { pressed: stoppedPressed });
    check(stopped.attrs.liveStatus === 'Анимация света остановлена.', 'остановка анимации озвучена', { live: stopped.attrs.liveStatus });
    check(whiteStillPressed === 'true', '«Белый» остаётся выбранным цветом (aria-pressed="true" у #color-white)', { pressed: whiteStillPressed });
    const settledA = await readStateAfterSave(page, 400);
    const settledB = await readStateAfterSave(page, 400);
    const settledAzimuthA = settledA?.azimuth ?? null;
    const settledAzimuthB = settledB?.azimuth ?? null;
    assertNear(settledAzimuthB, settledAzimuthA, 0.01, 'после остановки сохранённый азимут не меняется (два замера с разницей ≈400 мс)');

    /* --- д. Одна «Отменить» возвращает азимут 322° и белый цвет --- */
    await page.locator('#undo').tap();
    const afterColorUndo = await readStateAfterSave(page, 340);
    const colorUndoAzimuth = afterColorUndo?.azimuth ?? null;
    const colorUndoColor = afterColorUndo?.primaryLight.color ?? null;
    check(colorUndoAzimuth === 322, 'после остановки ручным выбором цвета одна «Отменить» возвращает сохранённый азимут 322°', {
      azimuth: colorUndoAzimuth,
    });
    check(colorUndoColor === 'white', 'после отмены цвет ключевой лампы остаётся white', { color: colorUndoColor });

    /* --- е. «Готово» во время бега останавливает его; «Отменить» возвращает 322° --- */
    await page.locator('#light-animation').tap();
    await settleAnnounce();
    const secondRunPressed = await animationPressed();
    check(secondRunPressed === 'true', 'повторный запуск: «Анимация» снова нажата', { pressed: secondRunPressed });
    const secondRun = await waitAzimuthMoved('повторный запуск «Анимация»');
    await page.locator('#light-done').tap();
    await page.waitForSelector('#app[data-panel="closed"]');
    await settleAnnounce();
    const afterDone = await domInfo(page);
    const donePressed = await animationPressed();
    check(donePressed === 'false', '«Готово» во время бега отпускает «Анимацию» (aria-pressed="false")', { pressed: donePressed });
    check(afterDone.attrs.liveStatus === 'Анимация света остановлена.', 'остановка через «Готово» озвучена', { live: afterDone.attrs.liveStatus });
    await page.locator('#undo').tap();
    const afterDoneUndo = await readStateAfterSave(page, 340);
    const doneUndoAzimuth = afterDoneUndo?.azimuth ?? null;
    check(doneUndoAzimuth === 322, 'после «Готово» одна «Отменить» возвращает сохранённый азимут 322°', { azimuth: doneUndoAzimuth });

    /* --- ж. Вход в «Для рисования» с клавиатуры останавливает бег; после возврата «Отменить» возвращает 322° --- */
    await page.locator('#light-trigger').tap();
    await page.waitForSelector('#app[data-panel="open"]');
    await waitPanelOpaque(page);
    await page.locator('#light-animation').tap();
    await settleAnnounce();
    const thirdRunPressed = await animationPressed();
    check(thirdRunPressed === 'true', 'третий запуск: «Анимация» снова нажата', { pressed: thirdRunPressed });
    const thirdRun = await waitAzimuthMoved('запуск перед «Для рисования»');
    await page.locator('#drawing-start').focus();
    await page.keyboard.press('Enter');
    await page.waitForSelector('#app[data-mode="drawing"]');
    await settleAnnounce();
    const drawingPressed = await animationPressed();
    check(drawingPressed === 'false', 'Enter на «Для рисования» во время бега отпускает «Анимацию» (aria-pressed="false")', { pressed: drawingPressed });
    // В режиме рисования «Отменить» скрыта и undoLast не работает (drawingMode.active),
    // поэтому сначала возвращаемся кнопкой «Вернуться», и только затем отменяем шаг бега.
    await returnFromDrawing(page);
    await page.waitForTimeout(320);
    await page.locator('#undo').tap();
    const afterDrawingUndo = await readStateAfterSave(page, 340);
    const drawingUndoAzimuth = afterDrawingUndo?.azimuth ?? null;
    check(drawingUndoAzimuth === 322, 'после «Для рисования» одна «Отменить» возвращает сохранённый азимут 322°', { azimuth: drawingUndoAzimuth });

    serialize(section, {
      initialPressed,
      started: { pressed: startedPressed, live: started.attrs.liveStatus },
      firstRun: { polls: firstRun.polls, azimuth: firstRun.saved?.azimuth ?? null },
      stoppedByColor: { pressed: stoppedPressed, live: stopped.attrs.liveStatus, whitePressed: whiteStillPressed, azimuths: [settledAzimuthA, settledAzimuthB] },
      undoAfterColor: { azimuth: colorUndoAzimuth, color: colorUndoColor },
      done: { pressed: donePressed, live: afterDone.attrs.liveStatus, azimuthBeforeUndo: secondRun.saved?.azimuth ?? null, undoAzimuth: doneUndoAzimuth },
      drawing: { pressed: drawingPressed, azimuthBeforeUndo: thirdRun.saved?.azimuth ?? null, undoAzimuth: drawingUndoAzimuth },
    });
  });
}

/* ------------------------------------------------------------------ */
/* 6. Повреждённое и недоступное хранилище                              */
/* ------------------------------------------------------------------ */

async function sectionStorageRobustness(shared) {
  const section = '6. Хранилище: сбои и восстановление';

  // Битый JSON.
  await withSession({ viewport: PORTRAIT, seed: '{это не json' }, async ({ page }) => {
    const info = await domInfo(page);
    checkShell(info, PORTRAIT, 'bottom');
    checkClosedFresh(info);
    const scene = await sceneShot(page);
    const cmp = await diffShots(shared.portraitInitialScene, scene);
    check(cmp.diffPixels === 0 && cmp.maxDiff === 0, 'при битом JSON показывается исходная сцена (совпадает с первым запуском)', cmp);
    const stateBefore = await page.evaluate((key) => localStorage.getItem(key), KEY);
    check(stateBefore === '{это не json', 'до действия битые данные не перезаписаны');
    await touchDrag(page, { x: 410, y: 440 }, { x: 480, y: 440 }, { steps: 7, hold: 14 });
    const healed = await readStateAfterSave(page, 360);
    assertState(
      healed,
      {
        version: 8,
        yaw: 26 + 70 * 0.32,
        pitch: -3,
        zoom: 1,
        panX: 0,
        panY: 0,
        azimuth: 322,
        elevation: 36,
        primaryLight: DEFAULT_STATE.primaryLight,
        secondLight: null,
        hasRotated: true,
      },
      0.5,
      'после поворота поверх битых данных',
    );
    await reloadScene(page);
    checkClosedFresh(await domInfo(page), { rotated: true });
    const restored = await readState(page);
    assertState(restored, healed, 0.001, 'после перезагрузки сохранённая сцена читается');
    serialize(section, { corruptJson: { recoveredSceneMatchesDefault: true, healedState: healed } });
  });

  // Валидный JSON с недопустимыми значениями.
  await withSession(
    {
      viewport: PORTRAIT,
      seed: { ...DEFAULT_STATE, yaw: 10, pitch: 99, zoom: 5, azimuth: -20, elevation: 200, hasRotated: 'да' },
    },
    async ({ page }) => {
      const info = await domInfo(page);
      checkShell(info, PORTRAIT, 'bottom');
      checkClosedFresh(info);
      const scene = await sceneShot(page);
      const cmp = await diffShots(shared.portraitInitialScene, scene);
      check(cmp.diffPixels === 0, 'снимок с выходом за границы отвергается и заменяется исходной сценой', cmp);
      await touchDrag(page, { x: 410, y: 440 }, { x: 450, y: 440 }, { steps: 5, hold: 14 });
      const healed = await readStateAfterSave(page, 360);
      assertState(
        healed,
        {
          version: 8,
          yaw: 26 + 40 * 0.32,
          pitch: -3,
          zoom: 1,
          panX: 0,
          panY: 0,
          azimuth: 322,
          elevation: 36,
          primaryLight: DEFAULT_STATE.primaryLight,
          secondLight: null,
          hasRotated: true,
        },
        0.5,
        'после действия сохраняется корректный снимок',
      );
      serialize(section, { outOfRange: { recoveredSceneMatchesDefault: true, healedState: healed } });
    },
  );

  // Старый снимок версии 1 (один источник): сцена художника сохраняется и переводится в версию 6 (плоскостная обрубовка).
  await withSession(
    {
      viewport: PORTRAIT,
      seed: { version: 1, yaw: 26, pitch: -3, zoom: 1, azimuth: 322, elevation: 36, hasRotated: true },
    },
    async ({ page }) => {
      const info = await domInfo(page);
      checkShell(info, PORTRAIT, 'bottom');
      checkClosedFresh(info, { rotated: true });
      const scene = await sceneShot(page);
      const cmp = await diffShots(shared.portraitInitialScene, scene);
      check(cmp.diffPixels === 0, 'старый снимок версии 1 открывается с прежним светом и кадром', cmp);
      const before = await page.evaluate((key) => localStorage.getItem(key), KEY);
      check(JSON.parse(before).version === 1, 'до первого действия старый снимок в хранилище не переписан');
      await page.locator('#light-trigger').tap();
      await page.waitForSelector('#app[data-panel="open"]');
      await page.waitForTimeout(300);
      const panel = await domInfo(page);
      check(panel.attrs.lightNumber === '01' && panel.attrs.lamp1State === 'вкл' && panel.attrs.lamp1Selected === 'true', 'старый снимок открывается с одной включённой первой лампой');
      await page.locator('#light-add').tap();
      await page.waitForTimeout(360);
      const migrated = await readState(page);
      check(migrated.version === 8 && migrated.secondLight !== null && migrated.thirdLight === null, 'после первого действия старый снимок сохраняется уже в актуальной версии 8 со второй лампой и thirdLight=null');
      check(migrated.subject === 'head_structure' && !('hairVisible' in migrated), 'старый снимок версии 1 мигрирует в v6: модель — плоскостная обрубовка, полей волос нет');
      check(migrated.azimuth === 322 && migrated.elevation === 36 && stableJson(migrated.primaryLight) === stableJson(DEFAULT_STATE.primaryLight), 'при переводе старого снимка свет первой лампы не изменился (type=window, modifier=none)');
      serialize(section, { legacyV1: { sceneMatches: true, versionAfterAction: migrated.version, migratedSecond: migrated.secondLight } });
    },
  );

  // Хранилище недоступно: getItem/setItem бросают исключения.
  await withSession({ viewport: PORTRAIT, breakStorage: true }, async ({ page }) => {
    const info = await domInfo(page);
    checkShell(info, PORTRAIT, 'bottom');
    checkClosedFresh(info);
    const scene = await sceneShot(page);
    const cmp = await diffShots(shared.portraitInitialScene, scene);
    check(cmp.diffPixels === 0, 'при недоступном localStorage сцена всё равно рисуется с исходными параметрами', cmp);
    await touchDrag(page, { x: 410, y: 440 }, { x: 480, y: 460 }, { steps: 8, hold: 14 });
    await page.waitForTimeout(360);
    const after = await domInfo(page);
    check(after.attrs.hintOpacity < 0.05 && after.attrs.hintAriaHidden === 'true', 'поворот работает и подсказка исчезает без localStorage');
    const changed = await compareScenes(scene, await sceneShot(page), PORTRAIT.width, PORTRAIT.height);
    check(changed.interior.changedFraction > 0.2, 'без localStorage голова реально поворачивается на экране', changed.interior);
    await page.locator('#light-trigger').tap();
    await page.waitForSelector('#app[data-panel="open"]');
    await page.waitForTimeout(300);
    check((await domInfo(page)).visible.panel, 'панель света открывается без localStorage');
    await page.locator('#light-height').focus();
    await page.locator('#light-height').press('Home');
    await page.waitForTimeout(200);
    const el = await domInfo(page);
    check(el.attrs.heightValue === '0' && el.attrs.heightText === 'низко, свет снизу', 'ползунок работает без localStorage', el.attrs);
    await page.locator('#light-done').tap();
    await page.waitForSelector('#app[data-panel="closed"]');
    serialize(section, { storageUnavailable: { sceneDrawn: true, hintDismissed: true, changedFraction: changed.interior.changedFraction, panelWorks: true } });
  });
}

/* ------------------------------------------------------------------ */
/* 7. Отмена последнего изменения (этап 2)                              */
/* ------------------------------------------------------------------ */

const AZIMUTH_NAMES = [
  'спереди',
  'спереди справа',
  'справа',
  'сзади справа',
  'сзади',
  'сзади слева',
  'слева',
  'спереди слева',
];

function describeAzimuthText(degrees) {
  const wrapped = ((degrees % 360) + 360) % 360;
  return AZIMUTH_NAMES[Math.round(wrapped / 45) % 8];
}

function describeElevationText(degrees) {
  if (degrees <= -25) return 'низко, свет снизу';
  if (degrees < 15) return 'на уровне лица';
  if (degrees < 50) return 'выше головы';
  return 'высоко, сверху';
}

function describeLightText(azimuthDeg, elevationDeg) {
  return `${describeAzimuthText(azimuthDeg)}, ${describeElevationText(elevationDeg)}`;
}

/** Один синхронный снимок DOM + localStorage сразу после нажатия (без ожиданий). */
async function syncSnapshot(page) {
  return page.evaluate((key) => {
    const raw = localStorage.getItem(key);
    const orbit = document.getElementById('orbit');
    const range = document.getElementById('light-height');
    const undo = document.getElementById('undo');
    const app = document.getElementById('app');
    const toast = document.getElementById('toast');
    return {
      raw,
      state: raw === null ? null : JSON.parse(raw),
      undoDisabled: undo.disabled,
      undoAriaDisabled: undo.getAttribute('aria-disabled'),
      canUndoData: app.dataset.canUndo,
      mode: app.dataset.mode,
      panel: app.dataset.panel,
      panelHidden: document.getElementById('light-panel').hidden,
      orbitNow: orbit.getAttribute('aria-valuenow'),
      orbitText: orbit.getAttribute('aria-valuetext'),
      lamp: document.getElementById('orbit-lamp').getAttribute('transform'),
      heightValue: range.value,
      heightText: range.getAttribute('aria-valuetext'),
      heightFill: range.style.getPropertyValue('--fill'),
      toastHidden: toast.hidden,
      toastText: toast.textContent.trim(),
      liveStatus: document.getElementById('sr-status').textContent.trim(),
      hintAriaHidden: document.getElementById('hint').getAttribute('aria-hidden'),
      focus: document.activeElement ? document.activeElement.id || document.activeElement.tagName : null,
    };
  }, KEY);
}

/**
 * Ждёт, пока плашка «Изменение отменено» станет видимой: её появление —
 * анимация 0,16 с, а сама плашка скрывается через UNDO_TOAST_MS = 1800 мс.
 * Проверки плашки должны сниматься сразу после отмены, до тяжёлых снимков
 * кадра (полный скриншот + пиксельный дифф на SwiftShader занимают > 1 с).
 */
async function waitToastShown(page) {
  await page.waitForFunction(
    () => {
      const toast = document.getElementById('toast');
      if (!toast || toast.hidden) return false;
      const style = getComputedStyle(toast);
      const rect = toast.getBoundingClientRect();
      return (
        style.display !== 'none' &&
        style.visibility !== 'hidden' &&
        Number(style.opacity) >= 0.99 &&
        rect.width > 0 &&
        rect.height > 0
      );
    },
    null,
    { timeout: 1500 },
  );
}

/**
 * Возврат из «Для рисования» касанием «Вернуться». В полном прогоне идёт много
 * тяжёлых SwiftShader-контекстов, и один синтетический тап под нагрузкой может
 * не дойти до обработчика. Поэтому ждём конкретное состояние с запасом по
 * времени, а если режим не сменился — возвращаемся другим путём пользователя:
 * Enter на сфокусированной «Вернуться» или Escape (оба вызывают exitDrawingMode).
 */
async function returnFromDrawing(page) {
  const modeOf = () => page.evaluate(() => document.getElementById('app').dataset.mode);
  await page.locator('#drawing-return').tap();
  try {
    await page.waitForSelector('#app[data-mode="normal"]', { timeout: 5000 });
    return;
  } catch {
    // Тап не дал перехода — пробуем клавиатуру.
  }
  if ((await modeOf()) === 'drawing') {
    await page.locator('#drawing-return').focus();
    await page.keyboard.press('Enter');
    try {
      await page.waitForSelector('#app[data-mode="normal"]', { timeout: 5000 });
      return;
    } catch {
      // Enter тоже не помог — остаётся Escape.
    }
  }
  if ((await modeOf()) === 'drawing') await page.keyboard.press('Escape');
  await page.waitForSelector('#app[data-mode="normal"]', { timeout: 60000 });
}

/** Проверяет, что точка лампы, aria схемы и ползунок синхронны состоянию. */
function checkPanelSync(snap, expected, label) {
  const exp = expectedLampTransform(expected.azimuth);
  const match = String(snap.lamp).match(/translate\(([-\d.]+)\s+([-\d.]+)\)/);
  check(!!match, `${label}: у точки-лампы есть координаты`, { lamp: snap.lamp });
  const xy = match.slice(1, 3).map(Number);
  assertNear(xy[0], exp.x, 0.12, `${label}: точка-лампа по x соответствует азимуту ${round(expected.azimuth)}°`);
  assertNear(xy[1], exp.y, 0.12, `${label}: точка-лампа по y соответствует азимуту ${round(expected.azimuth)}°`);
  check(Number(snap.orbitNow) === Math.floor(expected.azimuth), `${label}: aria-valuenow схемы = ${Math.floor(expected.azimuth)}`, {
    now: snap.orbitNow,
  });
  check(snap.orbitText === describeLightText(expected.azimuth, expected.elevation), `${label}: aria-valuetext схемы обновлён`, {
    text: snap.orbitText,
    expected: describeLightText(expected.azimuth, expected.elevation),
  });
  const expectedValue = Math.round(((expected.elevation + 55) / 130) * 100);
  check(snap.heightValue === String(expectedValue), `${label}: ползунок высоты = ${expectedValue}`, {
    value: snap.heightValue,
    elevation: expected.elevation,
  });
  check(snap.heightFill === `${expectedValue}%`, `${label}: заливка ползунка = ${expectedValue}%`, { fill: snap.heightFill });
  check(snap.heightText === describeElevationText(expected.elevation), `${label}: aria-valuetext ползунка обновлён`, {
    text: snap.heightText,
  });
}

async function sectionUndo(shared) {
  const section = '7. Отмена последнего изменения';

  /* --- A. Портрет: шаги клавиатуры на схеме, только последний, обратная связь --- */
  await withSession({ viewport: PORTRAIT }, async ({ page }) => {
    const info0 = await domInfo(page);
    checkClosedFresh(info0);
    const scene0 = await sceneShot(page);
    check((await readState(page)) === null, 'отмена: до действий localStorage пуст');
    check(
      info0.attrs.undoDisabled === true && info0.attrs.undoAriaDisabled === 'true' && info0.attrs.undoAriaLabel.includes('Отменить'),
      'история пуста: «Отменить» disabled, aria-disabled="true", имя «Отменить последнее изменение»',
    );
    check(info0.attrs.liveRole === 'status' && info0.attrs.liveStatus === '', 'live-регион для озвучки пуст до первого сообщения');

    await page.locator('#light-trigger').tap();
    await page.waitForSelector('#app[data-panel="open"]');
    await waitPanelOpaque(page);
    const open0 = await domInfo(page);
    panelContentChecks(open0, DEFAULT_STATE);
    check(open0.attrs.undoDisabled === true, 'открытие панели не создаёт шаг истории: «Отменить» всё ещё disabled');

    await page.locator('#orbit').focus();
    check((await domInfo(page)).activeElement === 'orbit', 'схема света в фокусе');

    // Шаг 1: ArrowRight → азимут 327°.
    await page.locator('#orbit').press('ArrowRight');
    await page.waitForTimeout(60);
    const st1 = await readStateAfterSave(page, 280);
    assertNear(st1.azimuth, 327, 0.01, 'ArrowRight: азимут 322°→327°');
    const info1 = await domInfo(page);
    check(info1.attrs.undoDisabled === false && info1.attrs.undoAriaDisabled === 'false' && info1.app.canUndo === 'true', 'после первого изменения «Отменить» стала доступна (disabled снят, aria обновлена)');
    check(
      parseRgb(info1.attrs.undoIconStroke).join(',') === '56,189,248',
      'у доступной «Отменить» контурная иконка подсвечена акцентом #38BDF8',
      { stroke: info1.attrs.undoIconStroke },
    );
    const scene1 = await sceneShot(page);

    // Шаг 2: Shift+ArrowRight → азимут 342°.
    await page.locator('#orbit').press('Shift+ArrowRight');
    const st2 = await readStateAfterSave(page, 280);
    assertNear(st2.azimuth, 342, 0.01, 'Shift+ArrowRight: азимут 327°→342°');
    check((await domInfo(page)).attrs.undoDisabled === false, 'после второго шага «Отменить» по-прежнему доступна');

    // Отмена №1 — снимается только последний шаг (342°→327°).
    await page.locator('#undo').tap();
    let snap = await syncSnapshot(page);
    assertNear(snap.state.azimuth, 327, 0.01, 'первая отмена СРАЗУ (без ожидания сохранения) вернула азимут 327°');
    check(snap.undoDisabled === false && snap.undoAriaDisabled === 'false' && snap.canUndoData === 'true', 'после первой отмены в истории ещё есть шаг: кнопка доступна');
    check(snap.panel === 'open' && snap.panelHidden === false, 'отмена при открытой панели не закрывает панель');
    checkPanelSync(snap, snap.state, 'после первой отмены');
    // Синхронный снимок сразу после тапа (до любых ожиданий и скриншотов): плашка уже включена.
    check(
      snap.toastHidden === false && snap.toastText === 'Изменение отменено',
      'сразу после отмены (синхронный снимок, до любых ожиданий) плашка включена с текстом «Изменение отменено»',
      { hidden: snap.toastHidden, text: snap.toastText },
    );
    // Плашку и озвучку снимаем до тяжёлых снимков кадра: плашка живёт 1,8 с,
    // а скриншот с пиксельным диффом может занять больше секунды.
    await waitToastShown(page);
    const afterUndo1 = await domInfo(page);
    check(afterUndo1.visible.toast === true && afterUndo1.attrs.toastText === 'Изменение отменено', 'после отмены показана неназойливая плашка «Изменение отменено»', { text: afterUndo1.attrs.toastText });
    check(afterUndo1.attrs.liveStatus === 'Изменение отменено', 'VoiceOver получает «Изменение отменено» через role="status"', { live: afterUndo1.attrs.liveStatus });
    check(afterUndo1.attrs.toastAriaHidden === 'true', 'визуальная плашка скрыта от VoiceOver (не дублирует озвучку)');
    check(afterUndo1.activeElement !== 'undo' || afterUndo1.attrs.undoDisabled === false, 'фокус не потерян на отключённой кнопке после отмены', { active: afterUndo1.activeElement });
    check(afterUndo1.visible.panel && afterUndo1.activeElement !== null, 'после отмены фокус остаётся на видимом элементе', { active: afterUndo1.activeElement });
    await waitFrames(page, 2);
    const cmp1 = await diffShots(scene1, await sceneShot(page));
    check(cmp1.diffPixels === 0 && cmp1.maxDiff === 0, 'после первой отмены 3D-кадр совпал с кадром после первого шага (0 отличий)', cmp1);

    // Отмена №2 — возврат к исходной сцене; история пуста → кнопка снова disabled.
    await page.locator('#undo').tap();
    snap = await syncSnapshot(page);
    check(
      snap.state.azimuth === DEFAULT_STATE.azimuth && snap.undoDisabled === true && snap.undoAriaDisabled === 'true' && snap.canUndoData === 'false',
      'вторая отмена синхронно вернула 322°, снова сделала «Отменить» disabled + aria-disabled="true"',
    );
    checkPanelSync(snap, DEFAULT_STATE, 'после второй отмены');
    check(snap.focus !== 'undo', 'после последней отмены фокус не остаётся на отключённой кнопке «Отменить»', { focus: snap.focus });
    await page.waitForTimeout(80);
    snap = await syncSnapshot(page);
    check(snap.liveStatus === 'Изменение отменено', 'после второй отмены озвучка снова срабатывает (текст переустановлен)', { live: snap.liveStatus });
    await waitFrames(page, 2);
    const cmp2 = await diffShots(scene0, await sceneShot(page));
    check(cmp2.diffPixels === 0 && cmp2.maxDiff === 0, 'после отмены всех шагов 3D-кадр совпал с исходным (0 отличий)', cmp2);
    assertState(snap.state, DEFAULT_STATE, 0.001, 'localStorage после двух отмен');
    check(snap.state.hasRotated === false && snap.state.yaw === 26 && snap.state.zoom === 1, 'отмена света не тронула позу, масштаб и подсказку');

    // Ctrl+Z при пустой истории — без эффекта; панель по-прежнему открыта.
    await page.keyboard.press('Control+z');
    await page.waitForTimeout(80);
    snap = await syncSnapshot(page);
    assertNear(snap.state.azimuth, 322, 0.001, 'Ctrl+Z при пустой истории ничего не меняет');
    check(snap.undoDisabled === true && snap.panel === 'open', 'Ctrl+Z при пустой истории не включает кнопку и не закрывает панель');

    // Плашка исчезает сама.
    await page.waitForTimeout(1900);
    const late = await domInfo(page);
    check(late.visible.toast === false && late.hidden.toast === true, 'плашка «Изменение отменено» исчезает сама через ~1.8 с', { toast: late.rects.toast });

    // Закрытие панели после отмен ничего не меняет и не добавляет шагов.
    await page.locator('#light-done').tap();
    await page.waitForSelector('#app[data-panel="closed"]');
    await page.waitForTimeout(320);
    const closed = await domInfo(page);
    checkClosedFresh(closed, { rotated: false, canUndo: false });
    check(closed.activeElement === 'light-trigger', 'после «Готово» фокус на «Свет»');
    const cmpClosed = await diffShots(scene0, await sceneShot(page));
    check(cmpClosed.diffPixels === 0, 'открытие/закрытие панели вокруг отмен не изменили 3D-кадр', cmpClosed);

    record(section, 'keyboard', {
      step1: st1.azimuth,
      step2: st2.azimuth,
      afterUndo1: snap.state.azimuth,
      undo1SceneDiff: cmp1.diffPixels,
      undo2SceneDiff: cmp2.diffPixels,
      liveStatus: afterUndo1.attrs.liveStatus,
      toastText: afterUndo1.attrs.toastText,
      finalState: snap.state,
    });
  });

  /* --- B. Альбом: жест лампы и перетаскивание ползунка — по одному шагу; Ctrl+Z/⌘Z --- */
  const seed = frontState({ azimuth: 322, elevation: 36 });
  await withSession({ viewport: LANDSCAPE, seed }, async ({ page }) => {
    const info0 = await domInfo(page);
    checkShell(info0, LANDSCAPE, 'side');
    checkClosedFresh(info0, { rotated: true, canUndo: false });
    const sceneBase = await sceneShot(page);
    const baseSingle = await analyzeSingle(sceneBase, LANDSCAPE.width, LANDSCAPE.height);
    await page.locator('#light-trigger').tap();
    await page.waitForSelector('#app[data-panel="open"]');
    await waitPanelOpaque(page);
    const open0 = await domInfo(page);
    panelContentChecks(open0, seed);

    // --- Ведение лампы по кругу 322° → 45° одним жестом ---
    const cdpSession = await newCdp(page);
    const touch = makeTouch(cdpSession);
    const start = await orbitPoint(page, 322);
    await touch.start([{ x: start.x, y: start.y, id: 1 }]);
    for (let i = 1; i <= 14; i += 1) {
      await wait(16);
      const az = 322 + (((45 - 322 + 360) % 360) * i) / 14;
      const p = await orbitPoint(page, az % 360);
      await touch.move([{ x: p.x, y: p.y, id: 1 }]);
    }
    await wait(16);
    await touch.end([]);
    await cdpSession.detach();
    const afterOrbit = await readStateAfterSave(page, 320);
    assertNear(afterOrbit.azimuth, 45, 1.5, 'ведение лампы по кругу выставило азимут ≈45°');
    await page.waitForTimeout(60);
    const doneOrbit = await domInfo(page);
    check(doneOrbit.attrs.undoDisabled === false && doneOrbit.attrs.undoAriaDisabled === 'false', 'после ведения лампы «Отменить» доступна');
    check(parseRgb(doneOrbit.attrs.undoIconStroke).join(',') === '56,189,248', 'у доступной «Отменить» иконка — акцент #38BDF8');
    await waitFrames(page, 2);
    const sceneOrbit = await sceneShot(page);
    check((await diffShots(sceneBase, sceneOrbit)).diffPixels > 0, 'ведение лампы действительно изменило рендер');

    // Отмена одним нажатием — весь жест лампы один шаг.
    await page.locator('#undo').tap();
    let snap = await syncSnapshot(page);
    assertNear(snap.state.azimuth, 322, 0.001, 'одна отмена вернула азимут 322° (весь жест лампы — один шаг)');
    check(snap.undoDisabled === true && snap.undoAriaDisabled === 'true' && snap.canUndoData === 'false', 'после отмены жеста лампы история пуста: «Отменить» disabled + aria');
    check(snap.panel === 'open', 'панель осталась открыта после отмены');
    checkPanelSync(snap, seed, 'отмена жеста лампы');
    check(
      snap.toastHidden === false && snap.toastText === 'Изменение отменено',
      'в альбоме сразу после отмены (синхронный снимок, до любых ожиданий) плашка включена с текстом «Изменение отменено»',
      { hidden: snap.toastHidden, text: snap.toastText },
    );
    // Сначала снимаем плашку (она живёт 1,8 с), и только потом делаем тяжёлые снимки кадра.
    await waitToastShown(page);
    const toastInfo = await domInfo(page);
    check(toastInfo.visible.toast === true && toastInfo.attrs.toastText === 'Изменение отменено', 'в альбоме после отмены видна плашка «Изменение отменено»');
    check(!overlapsSilhouette(toastInfo.rects.toast, baseSingle.alpha.bboxCss), 'плашка отмены не перекрывает голову в альбоме', { toast: toastInfo.rects.toast, silhouette: baseSingle.alpha.bboxCss });
    await waitFrames(page, 2);
    const cmpOrbitUndo = await diffShots(sceneBase, await sceneShot(page));
    check(cmpOrbitUndo.diffPixels === 0 && cmpOrbitUndo.maxDiff === 0, 'отмена ведения лампы вернула 3D-кадр к исходному (0 отличий)', cmpOrbitUndo);

    // --- Ползунок высоты: перетаскивание пальцем из 70% в 30% ---
    await page.evaluate(() => {
      window.__heightInputs = 0;
      const range = document.getElementById('light-height');
      range.addEventListener('input', () => {
        window.__heightInputs += 1;
      });
    });
    const slider = (await domInfo(page)).rects.height;
    const sliderY = slider.top + slider.height / 2;
    await touchDrag(
      page,
      { x: slider.left + slider.width * 0.7, y: sliderY },
      { x: slider.left + slider.width * 0.3, y: sliderY },
      { steps: 12, hold: 16 },
    );
    const inputsCount = await page.evaluate(() => window.__heightInputs);
    check(inputsCount >= 3, 'перетаскивание ползунка высоты породило несколько input-событий', { inputsCount });
    await page.waitForTimeout(100);
    const afterHeight = await readStateAfterSave(page, 300);
    check(afterHeight.elevation !== seed.elevation && afterHeight.elevation < 20, 'перетаскивание ползунка изменило высоту света в сторону низа', {
      before: seed.elevation,
      after: afterHeight.elevation,
    });
    assertNear(afterHeight.azimuth, 322, 0.001, 'ползунок не изменил азимут');
    check(afterHeight.yaw === 0 && afterHeight.pitch === 0 && afterHeight.zoom === 1, 'ползунок не изменил позу и масштаб');
    await waitFrames(page, 2);
    const sceneHeight = await sceneShot(page);
    check((await diffShots(sceneBase, sceneHeight)).diffPixels > 0, 'перетаскивание ползунка реально изменило рендер');
    check((await domInfo(page)).attrs.undoDisabled === false, 'после перетаскивания ползунка «Отменить» доступна');

    await page.locator('#undo').tap();
    snap = await syncSnapshot(page);
    assertNear(snap.state.elevation, 36, 0.001, 'одна отмена вернула высоту 36° (весь жест ползунка — один шаг)');
    check(snap.undoDisabled === true && snap.undoAriaDisabled === 'true', 'после отмены высоты история пуста: «Отменить» disabled');
    checkPanelSync(snap, seed, 'отмена перетаскивания ползунка');
    await waitFrames(page, 2);
    const cmpHeightUndo = await diffShots(sceneBase, await sceneShot(page));
    check(cmpHeightUndo.diffPixels === 0 && cmpHeightUndo.maxDiff === 0, 'отмена высоты вернула 3D-кадр к исходному (0 отличий)', cmpHeightUndo);

    // --- Ctrl+Z / ⌘Z: игнорируется в поле ввода, Shift+Ctrl+Z (Redo) не отменяет, вне поля — отменяет ---
    await page.locator('#orbit').focus();
    await page.locator('#orbit').press('ArrowRight');
    await page.waitForTimeout(60);
    const afterKey = await readStateAfterSave(page, 260);
    assertNear(afterKey.azimuth, 327, 0.01, 'ArrowRight на схеме: 322°→327°');
    check((await domInfo(page)).attrs.undoDisabled === false, 'клавиатурный шаг схемы доступен для отмены');

    await page.locator('#light-height').focus();
    check((await domInfo(page)).activeElement === 'light-height', 'ползунок в фокусе перед Ctrl+Z');
    await page.keyboard.press('Control+z');
    await page.waitForTimeout(80);
    let mid = await readState(page);
    assertNear(mid.azimuth, 327, 0.001, 'Ctrl+Z внутри поля ввода игнорируется (азимут остался 327°)');
    check((await domInfo(page)).attrs.undoDisabled === false, 'игнорированный Ctrl+Z не изменил историю');

    await page.locator('#orbit').focus();
    await page.keyboard.press('Control+Shift+z');
    await page.waitForTimeout(60);
    mid = await readState(page);
    assertNear(mid.azimuth, 327, 0.001, 'Ctrl+Shift+Z (Redo) ничего не делает — Redo не добавлен');
    check((await domInfo(page)).attrs.undoDisabled === false, 'после Ctrl+Shift+Z шаг истории на месте');

    await page.keyboard.press('Control+z');
    await page.waitForTimeout(60);
    snap = await syncSnapshot(page);
    assertNear(snap.state.azimuth, 322, 0.001, 'Ctrl+Z вне поля ввода синхронно отменил шаг клавиатуры (327°→322°)');
    check(snap.undoDisabled === true, 'после Ctrl+Z история пуста');

    await page.locator('#orbit').press('ArrowLeft');
    await page.waitForTimeout(60);
    const afterLeft = await readStateAfterSave(page, 260);
    assertNear(afterLeft.azimuth, 317, 0.01, 'ArrowLeft: 322°→317°');
    await page.locator('#orbit').focus();
    await page.keyboard.press('Meta+z');
    await page.waitForTimeout(60);
    snap = await syncSnapshot(page);
    assertNear(snap.state.azimuth, 322, 0.001, 'Meta+Z (⌘Z) синхронно отменил шаг (317°→322°)');
    check(snap.undoDisabled === true, 'после ⌘Z история пуста');

    // Активация «Отменить» с клавиатуры (Enter): после последнего шага фокус переходит на следующую кнопку.
    await page.locator('#orbit').focus();
    await page.locator('#orbit').press('ArrowRight');
    await page.waitForTimeout(60);
    const beforeKbUndo = await readStateAfterSave(page, 260);
    assertNear(beforeKbUndo.azimuth, 327, 0.01, 'ArrowRight: 322°→327° (перед отменой с клавиатуры)');
    await page.locator('#undo').focus();
    check((await domInfo(page)).activeElement === 'undo', '«Отменить» получает фокус с клавиатуры');
    await page.keyboard.press('Enter');
    await page.waitForTimeout(60);
    snap = await syncSnapshot(page);
    assertNear(snap.state.azimuth, 322, 0.001, 'Enter на «Отменить» синхронно отменил шаг (327°→322°)');
    check(snap.undoDisabled === true && snap.focus === 'drawing-start', 'после последней отмены с клавиатуры фокус переведён с отключённой «Отменить» на «Для рисования»', { focus: snap.focus });

    await page.locator('#light-done').tap();
    await page.waitForSelector('#app[data-panel="closed"]');
    await page.waitForTimeout(200);

    record(section, 'panelGestures', {
      orbitEndAzimuth: afterOrbit.azimuth,
      orbitUndoDiffPixels: cmpOrbitUndo.diffPixels,
      heightInputs: inputsCount,
      heightBefore: seed.elevation,
      heightAfter: afterHeight.elevation,
      heightUndoDiffPixels: cmpHeightUndo.diffPixels,
      toastRect: toastInfo.rects.toast,
      keyboardUndo: true,
      metaUndo: true,
    });
  });

  /* --- C. Колесо: серия = один шаг, закрывается перед другим действием; reload очищает историю --- */
  await withSession({ viewport: PORTRAIT }, async ({ page }) => {
    const info0 = await domInfo(page);
    checkClosedFresh(info0);
    const scene0 = await sceneShot(page);
    // Четыре wheel-события подряд за 35 мс каждое (синтетические, чтобы не зависеть от скорости
    // headless-браузера): именно такая серия должна стать одним шагом истории.
    await page.evaluate(() => {
      window.__wheelTimestamps = [];
      const canvas = document.getElementById('scene');
      const fire = (index) => {
        window.__wheelTimestamps.push(performance.now());
        canvas.dispatchEvent(new WheelEvent('wheel', { deltaY: -60, deltaMode: 0, bubbles: true, cancelable: true }));
        if (index < 3) setTimeout(() => fire(index + 1), 35);
      };
      fire(0);
    });
    await page.waitForTimeout(35 * 3 + 420); // пауза больше WHEEL_GROUP_MS закрывает серию
    const wheelGap = await page.evaluate(() => {
      const list = window.__wheelTimestamps;
      return list.length === 4 ? Math.max(...list.slice(1).map((value, i) => value - list[i])) : null;
    });
    check(wheelGap !== null && wheelGap < 300, 'четыре wheel-события уложились в окно группировки (< 300 мс)', { wheelGap });
    const afterWheel = await readStateAfterSave(page, 60);
    check(afterWheel !== null && afterWheel.zoom > 1.3, 'серия из четырёх wheel-событий приблизила голову', { zoom: afterWheel && afterWheel.zoom });
    const infoWheel = await domInfo(page);
    check(infoWheel.attrs.undoDisabled === false, 'после серии колеса «Отменить» доступна');
    check(infoWheel.attrs.hintOpacity > 0.95, 'колесо не считается первым поворотом: подсказка осталась видна');
    const wheelState = { ...afterWheel };

    await page.locator('#undo').tap();
    let snap = await syncSnapshot(page);
    check(
      snap.state.zoom === 1 && snap.undoDisabled === true && snap.undoAriaDisabled === 'true' && snap.canUndoData === 'false',
      'одна отмена вернула масштаб 1 и опустошила историю: вся серия колеса — один шаг',
      { zoom: snap.state.zoom, disabled: snap.undoDisabled },
    );
    check(snap.state.yaw === 26 && snap.state.pitch === -3 && snap.state.azimuth === 322 && snap.state.elevation === 36, 'отмена колеса не тронула другие параметры');
    await waitFrames(page, 2);
    let cmp = await diffShots(scene0, await sceneShot(page));
    check(cmp.diffPixels === 0 && cmp.maxDiff === 0, 'отмена серии колеса вернула 3D-кадр к исходному (0 отличий)', cmp);

    // Серия колеса должна быть закрыта перед следующим (клавиатурным) действием, а не слиться с ним.
    await page.locator('#light-trigger').tap();
    await page.waitForSelector('#app[data-panel="open"]');
    await page.waitForTimeout(280);
    // Колесо и следующий шаг клавиатуры — в одном задании JS, без паузы между ними:
    // серия колеса обязана закрыться перед дискретным шагом, а не слиться с ним.
    const t0 = await page.evaluate(() => {
      const canvas = document.getElementById('scene');
      const orbit = document.getElementById('orbit');
      orbit.focus();
      const before = performance.now();
      canvas.dispatchEvent(new WheelEvent('wheel', { deltaY: -90, deltaMode: 0, bubbles: true, cancelable: true }));
      orbit.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true, cancelable: true }));
      return before;
    });
    void t0;
    await page.waitForTimeout(480);
    const combo = await readStateAfterSave(page, 60);
    check(combo.zoom > 1.05 && Math.abs(combo.azimuth - 327) < 0.01, 'колесо и стрелка схемы оба применились к сцене', {
      zoom: combo.zoom,
      azimuth: combo.azimuth,
    });
    await page.locator('#undo').tap();
    snap = await syncSnapshot(page);
    check(
      Math.abs(snap.state.azimuth - 322) < 0.01 && Math.abs(snap.state.zoom - combo.zoom) < 0.0001,
      'первая отмена сняла только шаг клавиатуры (азимут 322°, масштаб колеса сохранён)',
      { azimuth: snap.state.azimuth, zoom: snap.state.zoom, comboZoom: combo.zoom },
    );
    check(snap.undoDisabled === false, 'после первой отмены остался шаг колеса — кнопка доступна');
    checkPanelSync(snap, snap.state, 'после отмены шага клавиатуры (колесо сохранено)');
    await page.locator('#undo').tap();
    snap = await syncSnapshot(page);
    check(snap.state.zoom === 1 && snap.state.azimuth === 322 && snap.undoDisabled === true, 'вторая отмена вернула масштаб колеса (zoom 1), история пуста');

    // Reload: сцена сохраняется, история в памяти пуста → Undo снова disabled, Ctrl+Z ничего не делает.
    await page.locator('#light-done').tap();
    await page.waitForSelector('#app[data-panel="closed"]');
    await page.waitForTimeout(220);
    await page.mouse.move(410, 440);
    await page.mouse.wheel(0, -110);
    await page.waitForTimeout(420);
    const beforeReload = await readStateAfterSave(page, 60);
    check(beforeReload.zoom > 1.05, 'перед перезагрузкой масштаб изменён колесом', { zoom: beforeReload.zoom });
    await waitFrames(page, 2);
    const sceneBeforeReload = await sceneShot(page);
    await reloadScene(page);
    const afterReloadInfo = await domInfo(page);
    check(afterReloadInfo.app.mode === 'normal', 'после перезагрузки — обычный режим');
    check(
      afterReloadInfo.attrs.undoDisabled === true && afterReloadInfo.attrs.undoAriaDisabled === 'true' && afterReloadInfo.app.canUndo === 'false',
      'после перезагрузки история пуста: «Отменить» снова disabled',
    );
    const afterReloadState = await readState(page);
    assertState(afterReloadState, beforeReload, 0.001, 'после перезагрузки сохранённая сцена с масштабом на месте');
    const cmpReload = await diffShots(sceneBeforeReload, await sceneShot(page));
    check(cmpReload.diffPixels === 0 && cmpReload.maxDiff === 0, 'после перезагрузки кадр совпал попиксельно', cmpReload);
    await page.keyboard.press('Control+z');
    await page.waitForTimeout(80);
    const afterCtrl = await readState(page);
    assertState(afterCtrl, beforeReload, 0.001, 'Ctrl+Z после перезагрузки ничего не отменяет (истории нет)');
    const afterReloadDom = await domInfo(page);
    check(afterReloadDom.attrs.undoDisabled === true, 'после перезагрузки и Ctrl+Z кнопка остаётся disabled');
    checkClosedFresh(afterReloadDom, { rotated: false, canUndo: false });

    record(section, 'wheel', {
      zoomAfterSeries: wheelState.zoom,
      seriesUndoDiffPixels: cmp.diffPixels,
      comboZoom: combo.zoom,
      afterReloadDisabled: afterReloadInfo.attrs.undoDisabled,
      reloadDiffPixels: cmpReload.diffPixels,
    });
  });

  serialize(section, {
    ...metrics.sections[section].keyboard,
    panelGestures: metrics.sections[section].panelGestures,
    wheel: metrics.sections[section].wheel,
  });
}

/* ------------------------------------------------------------------ */
/* 8. Режим «Для рисования» (этап 2)                                   */
/* ------------------------------------------------------------------ */

/** Проверки режима «Для рисования»: на экране только «Вернуться», всё остальное скрыто. */
function checkDrawingUi(info, viewport, label = '', expectFocus = true) {
  check(info.app.mode === 'drawing', `${label}data-mode="drawing"`);
  check(
    info.visibleControls.length === 1 && info.visibleControls[0] === 'drawing-return',
    `${label}в режиме рисования виден ровно один элемент управления — «Вернуться»`,
    { visibleControls: info.visibleControls },
  );
  check(info.visible.undo === false && info.hidden.undo === true, `${label}«Отменить» скрыта`);
  check(info.visible.drawingStart === false && info.hidden.drawingStart === true, `${label}«Для рисования» скрыта`);
  check(info.visible.photoSave === false && info.hidden.photoSave === true, `${label}«В Фото» скрыта`);
  check(info.visible.trigger === false && info.hidden.trigger === true, `${label}«Свет» скрыта`);
  check(info.hidden.topControls === true && info.visible.topControls === false, `${label}верхняя группа кнопок скрыта`);
  check(info.visible.panel === false && info.hidden.panel === true, `${label}панель света скрыта`);
  check(info.visible.hint === false && info.attrs.hintAriaHidden === 'true', `${label}подсказка скрыта`);
  check(info.hidden.drawingLayer === false && info.visible.drawingLayer === true, `${label}слой рисования виден`);
  check(
    info.visible.drawingReturn === true && info.visible.loading === false && info.visible.fatal === false,
    `${label}видна только кнопка «Вернуться» (без загрузки и ошибок)`,
  );
  check(
    info.attrs.drawingReturnText === 'Вернуться' &&
      typeof info.attrs.drawingReturnAriaLabel === 'string' &&
      info.attrs.drawingReturnAriaLabel.includes('Вернуться'),
    `${label}кнопка «Вернуться» подписана и имеет aria-label`,
    info.attrs.drawingReturnAriaLabel,
  );
  check(info.attrs.drawingReturnHasIcon && info.attrs.drawingReturnLabelInside, `${label}у «Вернуться» есть контурная иконка, подпись целиком внутри`);
  check(
    info.attrs.canvasLabel.includes('заблокирован') && info.attrs.canvasLabel.includes('Вернуться'),
    `${label}из подписи сцены VoiceOver узнаёт, что кадр заблокирован и как вернуться`,
    { label: info.attrs.canvasLabel },
  );
  check(
    info.attrs.liveStatus.includes('Режим для рисования') && info.attrs.liveStatus.includes('заблокирован'),
    `${label}объявление режима озвучивается через role="status"`,
    { live: info.attrs.liveStatus },
  );
  const ret = info.rects.drawingReturn;
  check(ret && ret.width >= 44 && ret.height >= 44, `${label}«Вернуться» — крупная зона нажатия (≥ 44×44)`, ret);
  check(
    ret.left >= 8 && ret.top >= 8 && ret.right <= viewport.width - 8 && ret.bottom <= viewport.height - 8,
    `${label}«Вернуться» у края экрана с отступом и целиком видна`,
    ret,
  );
  check(
    info.focusables.length === 1 && info.focusables[0] === 'drawing-return',
    `${label}единственный доступный с клавиатуры элемент — «Вернуться»`,
    { focusables: info.focusables },
  );
  if (expectFocus) {
    check(info.activeElement === 'drawing-return', `${label}фокус на «Вернуться»`, { active: info.activeElement });
  } else {
    check(
      info.activeElement === 'drawing-return' || info.activeElement === 'BODY',
      `${label}фокус не попал на скрытый элемент управления`,
      { active: info.activeElement },
    );
  }
  check(
    info.viewport.scrollX === 0 && info.viewport.scrollY === 0 && info.viewport.scale === 1,
    `${label}страница не прокручена и не масштабирована`,
    info.viewport,
  );
  check(
    info.overflowing.length === 0 && info.controlsOutOfViewport.length === 0,
    `${label}подпись «Вернуться» не обрезана, кнопка внутри окна`,
    { overflowing: info.overflowing },
  );
  const bg = parseRgb(info.attrs.returnBg);
  const fg = parseRgb(info.attrs.returnColor);
  check(bg[0] === 56 && bg[1] === 189 && bg[2] === 248, `${label}«Вернуться» залита акцентом #38BDF8`, { bg });
  check(fg[0] < 40 && fg[1] < 40 && fg[2] < 50, `${label}текст «Вернуться» тёмный`, { fg });
  check(contrastRatio(fg, bg) >= 7, `${label}контраст текста «Вернуться» ≥ 7:1`, { ratio: +contrastRatio(fg, bg).toFixed(2) });
  check(
    parseRgb(info.attrs.returnIconStroke).join(',') === fg.join(','),
    `${label}иконка «Вернуться» цвета текста (контрастна на голубой кнопке)`,
    { stroke: info.attrs.returnIconStroke },
  );
  // В обычном режиме поверх кадра нет других подписей: только «Вернуться» и текст live-региона для VoiceOver.
  const visibleText = info.attrs.liveStatus ? info.bodyText.replace(info.attrs.liveStatus, '').trim() : info.bodyText;
  check(visibleText === 'Вернуться', `${label}видимый текст в режиме рисования — только «Вернуться»`, { text: visibleText });
}

async function sectionDrawingMode(shared) {
  const section = '8. Режим «Для рисования»';

  /* --- A. Портрет: Tab/Enter/Space, блокировка drag/pinch/wheel/клавиш, повторный вход, reload --- */
  await withSession({ viewport: PORTRAIT }, async ({ page }) => {
    const info0 = await domInfo(page);
    checkClosedFresh(info0);
    const scene0 = await sceneShot(page);
    const full0 = await fullShot(page);
    const raw0 = await page.evaluate((key) => localStorage.getItem(key), KEY);
    check(raw0 === null, 'до входа в «Для рисования» localStorage пуст');

    // Клавиатурный доступ: Tab → «Для рисования» (disabled «Отменить» пропущена), Enter → вход, Space → выход.
    await page.keyboard.press('Tab');
    let kbInfo = await domInfo(page);
    check(kbInfo.activeElement === 'drawing-start', 'Tab с клавиатуры попадает на «Для рисования» (disabled «Отменить» пропущена)', { active: kbInfo.activeElement });
    await page.keyboard.press('Enter');
    await page.waitForSelector('#app[data-mode="drawing"]');
    await page.waitForTimeout(140);
    checkDrawingUi(await domInfo(page), PORTRAIT, 'клавиатурный вход: ');
    // fix5: в «Для рисования» учебные маркеры источников света скрыты, поэтому
    // кадр входа отличается от обычного ровно пропавшими маркерами; дальнейшие
    // сравнения идут с кадром, снятым уже внутри режима.
    let cmpScene = await diffShots(scene0, await sceneShot(page));
    check(cmpScene.diffPixels > 0, 'вход с клавиатуры (Enter): маркеры источников света скрыты (fix5)', cmpScene);
    await page.keyboard.press('Space');
    await page.waitForSelector('#app[data-mode="normal"]');
    await page.waitForTimeout(200);
    let outInfo = await domInfo(page);
    checkClosedFresh(outInfo, { rotated: false, canUndo: false });
    check(outInfo.activeElement === 'drawing-start', 'после выхода по Space фокус возвращается на «Для рисования»', { active: outInfo.activeElement });
    cmpScene = await diffShots(scene0, await sceneShot(page));
    check(cmpScene.diffPixels === 0, 'выход с клавиатуры (Space): кадр тот же', cmpScene);

    // Вход касанием из обычного режима (панель закрыта, подсказка видна).
    await page.locator('#drawing-start').tap();
    await page.waitForSelector('#app[data-mode="drawing"]');
    await page.waitForTimeout(160);
    const drawInfo = await domInfo(page);
    checkDrawingUi(drawInfo, PORTRAIT, '');
    const drawingFull = await fullShot(page, 'stage6-05-drawing-portrait.png');
    const drawSceneBase = await sceneShot(page);
    let cmp = await diffShots(scene0, drawSceneBase);
    check(cmp.diffPixels > 0, 'вход в «Для рисования» касанием: маркеры источников света скрыты (fix5)', cmp);
    // Координаты маркеров исходной сцены (портрет 820×1180, zoom 1): ключ ~(260,235),
    // рефлекс ~(646,541). Вне этих областей вход в режим не меняет ни пикселя.
    const markerBoxes = [
      [230, 205, 290, 265],
      [624, 519, 668, 563],
    ];
    const outside = await diffOutside(full0, drawingFull, PORTRAIT.width, PORTRAIT.height, [
      ...controlExclusions([info0, drawInfo]),
      ...markerBoxes,
    ]);
    // Сам 3D-кадр (canvas) внутри режима дальше сверяется попиксельно с 0 отличий.
    // Вход скрывает только маркеры (их области исключены). В полном снимке страницы
    // Chromium иногда перерисовывает градиент фона с разницей ±1 уровень на дизеринге —
    // это не изменение кадра, поэтому здесь допускается только такой шум композитинга.
    check(
      outside.outsideMaxDiff <= 1,
      'вход в «Для рисования»: вне элементов управления и скрытых маркеров кадр страницы тот же (отличия не больше ±1 уровня дизеринга)',
      outside,
    );
    const rawDrawing = await page.evaluate((key) => localStorage.getItem(key), KEY);
    check(rawDrawing === raw0, 'вход в «Для рисования» не создаёт и не меняет сохранение сцены');

    // Попытки управлять сценой внутри режима: drag, pinch, колесо, клавиатура — всё игнорируется.
    await touchDrag(page, { x: 410, y: 440 }, { x: 570, y: 480 }, { steps: 12, hold: 14 });
    await page.waitForTimeout(140);
    cmp = await diffShots(drawSceneBase, await sceneShot(page));
    check(cmp.diffPixels === 0 && cmp.maxDiff === 0, 'drag пальцем в «Для рисования» не меняет кадр (0 отличий)', cmp);
    await touchPinch(page, { x: 332, y: 520 }, { x: 492, y: 520 }, { x: 250, y: 500 }, { x: 570, y: 550 }, { steps: 10, hold: 14 });
    await page.waitForTimeout(140);
    cmp = await diffShots(drawSceneBase, await sceneShot(page));
    check(cmp.diffPixels === 0 && cmp.maxDiff === 0, 'pinch в «Для рисования» не меняет масштаб и кадр (0 отличий)', cmp);
    await page.mouse.move(410, 440);
    await page.mouse.wheel(0, -500);
    await page.waitForTimeout(360);
    cmp = await diffShots(drawSceneBase, await sceneShot(page));
    check(cmp.diffPixels === 0 && cmp.maxDiff === 0, 'колесо в «Для рисования» не меняет кадр (0 отличий)', cmp);
    for (const key of ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', 'Control+z', 'Meta+z']) {
      await page.keyboard.press(key);
    }
    await page.waitForTimeout(140);
    const afterKeys = await domInfo(page);
    checkDrawingUi(afterKeys, PORTRAIT, 'после попыток ввода: ', false);
    // Tab в режиме рисования может уйти из документа, но не попадает на скрытые элементы;
    // первый же Tab с тела страницы возвращает фокус на единственную доступную кнопку.
    if (afterKeys.activeElement === 'BODY') await page.keyboard.press('Tab');
    const afterTab = await domInfo(page);
    check(
      afterTab.activeElement === 'drawing-return' || afterTab.activeElement === 'BODY',
      'Tab в режиме рисования не попадает на скрытые элементы управления',
      { active: afterTab.activeElement },
    );
    if (afterTab.activeElement === 'BODY') {
      await page.keyboard.press('Tab');
      check((await domInfo(page)).activeElement === 'drawing-return', 'Tab с тела страницы попадает на единственную кнопку «Вернуться»');
    }
    await page.touchscreen.tap(410, 900);
    await page.waitForTimeout(100);
    cmp = await diffShots(drawSceneBase, await sceneShot(page));
    check(cmp.diffPixels === 0 && cmp.maxDiff === 0, 'после drag/pinch/колеса/клавиш/касаний кадр в «Для рисования» тот же (0 отличий)', cmp);
    const afterAttempts = await domInfo(page);
    check(afterAttempts.app.mode === 'drawing' && afterAttempts.visibleControls.join(',') === 'drawing-return', 'режим рисования не прервался от случайных касаний и клавиш');
    check(afterAttempts.attrs.undoDisabled === true, 'история не пополнялась: «Отменить» так и осталась disabled');
    const rawAfterAttempts = await page.evaluate((key) => localStorage.getItem(key), KEY);
    check(rawAfterAttempts === raw0 && (await readState(page)) === null, 'попытки ввода в «Для рисования» не записали состояние в localStorage');
    check(afterAttempts.viewport.scrollX === 0 && afterAttempts.viewport.scrollY === 0, 'колесо и касания не прокрутили страницу в режиме рисования');

    // Возврат касанием: интерфейс и подсказка на месте, кадр и состояние — как до входа.
    await page.locator('#drawing-return').tap();
    // Полный прогон идёт через десятки SwiftShader-контекстов: под нагрузкой
    // возврат из «Для рисования» может занять больше стандартных 30 с.
    await page.waitForSelector('#app[data-mode="normal"]', { timeout: 60000 });
    await page.waitForTimeout(300);
    outInfo = await domInfo(page);
    checkClosedFresh(outInfo, { rotated: false, canUndo: false });
    check(outInfo.activeElement === 'drawing-start', 'после «Вернуться» фокус на «Для рисования»', { active: outInfo.activeElement });
    cmp = await diffShots(scene0, await sceneShot(page));
    check(cmp.diffPixels === 0 && cmp.maxDiff === 0, 'после возврата 3D-кадр попиксельно совпал с кадром до входа', cmp);
    const fullBack = await fullShot(page);
    const fullCmpBack = await diffShots(full0, fullBack);
    const fullBackOutside = await diffOutside(full0, fullBack, PORTRAIT.width, PORTRAIT.height, controlExclusions([info0, outInfo]));
    check(
      fullBackOutside.outsideMaxDiff <= 1,
      'после возврата вне элементов управления (кадр, фон, лицо) экран совпал с исходным (отличия не больше ±1 уровня дизеринга, 3D-кадр — ровно 0)',
      { outside: fullBackOutside, fullDiffPixels: fullCmpBack.diffPixels, fullMaxDiff: fullCmpBack.maxDiff },
    );
    check((await page.evaluate((key) => localStorage.getItem(key), KEY)) === raw0, 'вход и выход не записали ничего в localStorage (до первого реального действия)');
    check(outInfo.attrs.canvasLabel === info0.attrs.canvasLabel, 'после возврата подпись сцены для VoiceOver восстановлена');

    // Управление снова работает: поворот меняет сцену и включает «Отменить».
    await touchDrag(page, { x: 410, y: 440 }, { x: 540, y: 470 }, { steps: 12, hold: 14 });
    const rotated = await readStateAfterSave(page, 360);
    check(rotated !== null && rotated.yaw > DEFAULT_STATE.yaw + 20, 'после возврата поворот головы снова работает', { rotated });
    // Даём CSS-переходу цвета кнопки «Отменить» (0.16 с) завершиться, затем читаем стили.
    await page.waitForTimeout(260);
    const infoRot = await domInfo(page);
    check(infoRot.attrs.hintOpacity < 0.05 && infoRot.attrs.hintAriaHidden === 'true', 'после первого поворота подсказка исчезла');
    checkClosedFresh(infoRot, { rotated: true, canUndo: true });
    await waitFrames(page, 2);
    const sceneRot = await sceneShot(page);
    const rawRot = await page.evaluate((key) => localStorage.getItem(key), KEY);

    // Повторный вход — история и состояние не трогаются; выход по Escape.
    await page.locator('#drawing-start').tap();
    await page.waitForSelector('#app[data-mode="drawing"]');
    await page.waitForTimeout(150);
    const inInfo2 = await domInfo(page);
    checkDrawingUi(inInfo2, PORTRAIT, 'повторный вход: ');
    check(inInfo2.attrs.undoDisabled === false, 'повторный вход: скрытая «Отменить» помнит, что история не пуста');
    const sceneRotDrawing = await sceneShot(page);
    cmp = await diffShots(sceneRot, sceneRotDrawing);
    check(cmp.diffPixels > 0, 'повторный вход: маркеры источников света снова скрыты (fix5)', cmp);
    // Внутри режима Ctrl+Z и колесо игнорируются, хотя история не пуста.
    await page.keyboard.press('Control+z');
    await page.keyboard.press('Meta+z');
    await page.mouse.wheel(0, -300);
    await page.waitForTimeout(250);
    cmp = await diffShots(sceneRotDrawing, await sceneShot(page));
    check(cmp.diffPixels === 0 && cmp.maxDiff === 0, 'повторный вход: Ctrl+Z/⌘Z и колесо игнорируются, кадр не изменился', cmp);
    check((await page.evaluate((key) => localStorage.getItem(key), KEY)) === rawRot, 'повторный вход: состояние в localStorage не изменилось');
    await page.keyboard.press('Escape');
    await page.waitForSelector('#app[data-mode="normal"]');
    await page.waitForTimeout(280);
    outInfo = await domInfo(page);
  check(outInfo.visibleControls.join(',') === 'undo,drawing-start,analysis-trigger,model-trigger,photo-save,light-trigger', 'Escape возвращает верхние кнопки (без открытия панели)', { controls: outInfo.visibleControls });
    check(outInfo.activeElement === 'drawing-start', 'после выхода по Escape фокус на «Для рисования»');
    check(outInfo.attrs.undoDisabled === false && outInfo.attrs.undoAriaDisabled === 'false', 'Escape-выход сохранил историю: «Отменить» доступна');
    check(outInfo.attrs.hintOpacity < 0.05, 'подсказка не вернулась (первый поворот уже был)');
    cmp = await diffShots(sceneRot, await sceneShot(page));
    check(cmp.diffPixels === 0, 'после выхода по Escape кадр тот же (0 отличий)', cmp);

    // Отмена единственного шага (поворота) возвращает сцену, но не подсказку.
    await page.locator('#undo').tap();
    const snapUndo = await syncSnapshot(page);
    assertState(snapUndo.state, { yaw: 26, pitch: -3, zoom: 1, azimuth: 322, elevation: 36, hasRotated: true }, 0.001, 'отмена поворота вернула исходные значения, hasRotated=true');
    check(snapUndo.undoDisabled === true && snapUndo.undoAriaDisabled === 'true', 'после отмены поворота история пуста');
    check(snapUndo.hintAriaHidden === 'true', 'подсказка первого поворота не возвращается после отмены');
    await waitFrames(page, 2);
    cmp = await diffShots(scene0, await sceneShot(page));
    check(cmp.diffPixels === 0 && cmp.maxDiff === 0, 'отмена поворота вернула 3D-кадр к исходному (0 отличий)', cmp);

    // Reload посреди режима «Для рисования» → обычный режим, история пуста, сцена сохранена.
    await page.locator('#drawing-start').tap();
    await page.waitForSelector('#app[data-mode="drawing"]');
    await page.waitForTimeout(140);
    await reloadScene(page);
    const reloadInfo = await domInfo(page);
    check(reloadInfo.app.mode === 'normal' && reloadInfo.hidden.drawingLayer === true && reloadInfo.visible.drawingReturn === false, 'после перезагрузки в режиме рисования приложение открылось в обычном режиме');
    checkClosedFresh(reloadInfo, { rotated: true, canUndo: false });
    check(reloadInfo.attrs.undoDisabled === true, 'после перезагрузки история пуста: «Отменить» disabled');
    check(reloadInfo.attrs.hintOpacity < 0.05, 'после перезагрузки подсказка скрыта (поворот уже был)');
    assertState(await readState(page), { yaw: 26, pitch: -3, zoom: 1, azimuth: 322, elevation: 36, hasRotated: true }, 0.001, 'после перезагрузки сохранённая сцена на месте');
    cmp = await diffShots(scene0, await sceneShot(page));
    check(cmp.diffPixels === 0, 'после перезагрузки кадр совпал с исходным', cmp);

    record(section, 'portrait', {
      keyboardEntry: true,
      enteredByTap: true,
      drawingShotBytes: drawingFull.length,
      outsideUiDiff: { outsideDiff: outside.outsideDiff, outsideMaxDiff: outside.outsideMaxDiff },
      fullBackDiff: fullCmpBack.diffPixels,
      rotatedAfterExit: { yaw: rotated.yaw, pitch: rotated.pitch },
      undoAfterEscape: snapUndo.state,
      reloadMode: reloadInfo.app.mode,
    });
  });

  /* --- B. Вход при открытой панели: панель возвращается, история не меняется; reload посреди режима --- */
  await withSession({ viewport: PORTRAIT }, async ({ page }) => {
    const info0 = await domInfo(page);
    checkClosedFresh(info0);
    const scene0 = await sceneShot(page);
    await page.locator('#light-trigger').tap();
    await page.waitForSelector('#app[data-panel="open"]');
    await page.waitForTimeout(300);
    await page.locator('#light-height').focus();
    await page.locator('#light-height').press('ArrowLeft');
    await page.waitForTimeout(60);
    const stateBefore = await readStateAfterSave(page, 300);
    check(stateBefore.elevation < 36, 'перед входом: шаг клавиатуры изменил высоту света', { elevation: stateBefore.elevation });
    await waitFrames(page, 2);
    const sceneBefore = await sceneShot(page);
    const rawBefore = await page.evaluate((key) => localStorage.getItem(key), KEY);
    const openInfo = await domInfo(page);
    panelContentChecks(openInfo, stateBefore);
    check(openInfo.attrs.undoDisabled === false, 'перед входом в режим рисования есть один шаг истории');

    await page.locator('#drawing-start').tap();
    await page.waitForSelector('#app[data-mode="drawing"]');
    await page.waitForTimeout(160);
    const inInfo = await domInfo(page);
    checkDrawingUi(inInfo, PORTRAIT, 'вход при открытой панели: ');
    check(inInfo.hidden.panel === true && inInfo.visible.panel === false, 'панель света закрыта при входе в режим рисования');
    check(inInfo.attrs.undoDisabled === false, 'скрытая «Отменить» помнит, что история не пуста');
    await waitFrames(page, 2);
    const sceneDrawingBase = await sceneShot(page);
    let cmp = await diffShots(sceneBefore, sceneDrawingBase);
    check(cmp.diffPixels > 0, 'вход в «Для рисования» при открытой панели скрывает маркеры источников света (fix5)', cmp);
    check((await page.evaluate((key) => localStorage.getItem(key), KEY)) === rawBefore, 'вход в «Для рисования» не записал и не изменил localStorage');
    const shotDrawingOpen = await fullShot(page, 'stage6-15-drawing-from-panel.png');

    await touchDrag(page, { x: 410, y: 440 }, { x: 540, y: 480 }, { steps: 8, hold: 14 });
    await page.keyboard.press('Control+z');
    await page.waitForTimeout(150);
    check((await page.evaluate((key) => localStorage.getItem(key), KEY)) === rawBefore, 'drag и Ctrl+Z в режиме рисования не изменили сохранённое состояние');
    cmp = await diffShots(sceneDrawingBase, await sceneShot(page));
    check(cmp.diffPixels === 0, 'после попыток ввода кадр в режиме рисования тот же (0 отличий)');

    await returnFromDrawing(page);
    await page.waitForTimeout(320);
    const backInfo = await domInfo(page);
    check(backInfo.app.panel === 'open' && backInfo.visible.panel === true && backInfo.hidden.panel === false, 'после «Вернуться» открытая до входа панель снова открыта');
    check(backInfo.visible.trigger === false && backInfo.hidden.trigger === true, 'пока панель снова открыта, «Свет» скрыта как обычно');
    check(backInfo.attrs.undoDisabled === false && backInfo.attrs.undoAriaDisabled === 'false', 'история не потерялась: «Отменить» по-прежнему доступна');
    check(backInfo.activeElement === 'light-panel', 'после возврата фокус на восстановленной панели', { active: backInfo.activeElement });
    check(backInfo.visible.undo && backInfo.visible.drawingStart, 'кнопки «Отменить» и «Для рисования» снова на экране вместе с панелью');
    assertState(await readStateAfterSave(page, 60), stateBefore, 0.001, 'после возврата состояние сцены и света прежнее');
    checkPanelSync(await syncSnapshot(page), stateBefore, 'после возврата из «Для рисования»');
    await waitFrames(page, 2);
    cmp = await diffShots(sceneBefore, await sceneShot(page));
    check(cmp.diffPixels === 0 && cmp.maxDiff === 0, 'после возврата 3D-кадр попиксельно совпал с кадром до входа', cmp);

    // Одна отмена убирает ровно тот шаг, что был сделан до входа (режим не добавил шагов).
    await page.locator('#undo').tap();
    const snap = await syncSnapshot(page);
    check(snap.state.elevation === 36 && snap.undoDisabled === true && snap.undoAriaDisabled === 'true', 'одна отмена после возврата вернула высоту 36° и опустошила историю — режим не добавил лишних шагов');
    checkPanelSync(snap, DEFAULT_STATE, 'отмена шага, сделанного до входа');
    check(snap.focus !== 'undo', 'фокус не остаётся на отключённой «Отменить» после отмены', { focus: snap.focus });
    await waitFrames(page, 2);
    cmp = await diffShots(scene0, await sceneShot(page));
    check(cmp.diffPixels === 0, 'отмена вернула исходный 3D-кадр', cmp);

    // Reload посреди режима «Для рисования» (панель была открыта) → обычный режим, панель закрыта.
    await page.locator('#drawing-start').tap();
    await page.waitForSelector('#app[data-mode="drawing"]');
    await page.waitForTimeout(140);
    await reloadScene(page);
    const reloadInfo = await domInfo(page);
    check(reloadInfo.app.mode === 'normal' && reloadInfo.app.panel === 'closed' && reloadInfo.hidden.panel === true, 'после перезагрузки в режиме рисования — обычный режим с закрытой панелью');
    checkClosedFresh(reloadInfo, { rotated: false, canUndo: false });
    check(reloadInfo.attrs.undoDisabled === true, 'после перезагрузки история пуста');
    assertState(await readState(page), DEFAULT_STATE, 0.001, 'после перезагрузки сохранена исходная сцена');
    cmp = await diffShots(scene0, await sceneShot(page));
    check(cmp.diffPixels === 0, 'после перезагрузки кадр исходный', cmp);

    record(section, 'panelRestore', {
      elevationBefore: stateBefore.elevation,
      drawingFromPanelBytes: shotDrawingOpen.length,
      panelRestored: backInfo.visible.panel,
      activeAfterReturn: backInfo.activeElement,
      undoAfterReturnDisabled: snap.undoDisabled,
      reloadMode: reloadInfo.app.mode,
    });
  });

  serialize(section, {
    ...metrics.sections[section].portrait,
    panelRestore: metrics.sections[section].panelRestore,
  });
}

/* ------------------------------------------------------------------ */
/* 9. Узкое окно 540×900 (этап 2)                                       */
/* ------------------------------------------------------------------ */

async function sectionNarrow(shared) {
  const section = '9. Узкое окно 540×900';
  await withSession({ viewport: NARROW }, async ({ page }) => {
    const info = await domInfo(page);
    checkShell(info, NARROW, 'bottom');
    check(info.app.narrow === 'true', 'узкое окно включает компактную нижнюю раскладку (data-narrow="true")');
    checkClosedFresh(info);
    const scene = await sceneShot(page);
    const single = await analyzeSingle(scene, NARROW.width, NARROW.height);
    const bbox = single.alpha.bboxCss;
    check(
      !overlapsSilhouette(info.rects.undo, bbox) &&
        !overlapsSilhouette(info.rects.drawingStart, bbox) &&
        !overlapsSilhouette(info.rects.photoSave, bbox) &&
        !overlapsSilhouette(info.rects.trigger, bbox),
      '540×900: «Отменить», «Для рисования» и «Свет» не перекрывают голову',
      { undo: info.rects.undo, drawingStart: info.rects.drawingStart, trigger: info.rects.trigger, bbox },
    );
    check(
      !rectsOverlap(info.rects.undo, info.rects.drawingStart) &&
        !rectsOverlap(info.rects.analysisTrigger, info.rects.undo) &&
        !rectsOverlap(info.rects.analysisTrigger, info.rects.drawingStart) &&
        !rectsOverlap(info.rects.undo, info.rects.trigger) &&
        !rectsOverlap(info.rects.drawingStart, info.rects.trigger) &&
        !rectsOverlap(info.rects.photoSave, info.rects.undo) &&
        !rectsOverlap(info.rects.photoSave, info.rects.drawingStart) &&
        !rectsOverlap(info.rects.photoSave, info.rects.trigger),
      '540×900: кнопки не перекрывают друг друга',
      { undo: info.rects.undo, drawingStart: info.rects.drawingStart, trigger: info.rects.trigger },
    );
    const topGap =
      bbox[1] -
      Math.max(info.rects.undo.bottom, info.rects.drawingStart.bottom, info.rects.analysisTrigger.bottom, info.rects.photoSave.bottom, info.rects.trigger.bottom);
    check(topGap >= 8, '540×900: между верхними кнопками и макушкой остаётся зазор', { topGap: round(topGap), bbox });
    check(info.rects.undo.right <= info.viewport.w - 8 && info.rects.drawingStart.right <= info.viewport.w - 8, '540×900: кнопки помещаются по ширине');
    check(!rectsOverlap(info.rects.hint, info.rects.undo) && !rectsOverlap(info.rects.hint, info.rects.drawingStart), '540×900: подсказка не перекрывает кнопки');
    check(
      info.rects.hint.top >= bbox[3] || info.rects.hint.bottom <= bbox[1],
      '540×900: подсказка не перекрывает голову (снизу или над ней под кнопками — D-02)',
      { hint: info.rects.hint, bbox },
    );
    check(info.rects.hint.left >= 8 && info.rects.hint.right <= NARROW.width - 8, '540×900: подсказка целиком на экране', info.rects.hint);
    const fullClosed = await fullShot(page, 'stage6-07-narrow-closed.png');

    // Открытая панель в узком окне.
    await page.locator('#light-trigger').tap();
    await page.waitForSelector('#app[data-panel="open"]');
    await page.waitForTimeout(360);
    const open = await domInfo(page);
    check(open.app.panel === 'open' && open.visible.panel === true && open.visible.trigger === false, '540×900: панель открыта, «Свет» скрыта');
    check(open.visible.undo && open.visible.drawingStart && open.hidden.trigger === true, '540×900: «Отменить» и «Для рисования» остаются видны при открытой панели');
    const panelRect = open.rects.panel;
    check(
      panelRect.left >= -0.5 && panelRect.right <= NARROW.width + 0.5 && panelRect.bottom <= NARROW.height + 0.5 && panelRect.top >= 0,
      '540×900: панель целиком в пределах экрана',
      panelRect,
    );
    check(
      !rectsOverlap(open.rects.undo, panelRect) &&
        !rectsOverlap(open.rects.drawingStart, panelRect) &&
        !rectsOverlap(open.rects.analysisTrigger, panelRect) &&
        !rectsOverlap(open.rects.photoSave, panelRect) &&
        !rectsOverlap(open.rects.trigger, panelRect),
      '540×900: кнопки не перекрывают открытую панель',
    );
    check(panelRect.top - bbox[3] >= 16, '540×900: открытая панель не перекрывает голову (зазор ≥ 16 px)', { gap: round(panelRect.top - bbox[3]), panelRect, bbox });
    for (const [name, r] of [
      ['done', open.rects.done],
      ['orbit', open.rects.orbit],
      ['height', open.rects.height],
      ['brightness', open.rects.brightness],
      ['lampSelect1', open.rects.lampSelect1],
      ['lampToggle1', open.rects.lampToggle1],
      ['lightAdd', open.rects.lightAdd],
      ...open.rects.colorChips.map((r, index) => [`цвет ${index + 1}`, r]),
    ]) {
      check(
        r.left >= panelRect.left - 0.5 && r.right <= panelRect.right + 0.5 && r.top >= panelRect.top - 0.5 && r.bottom <= panelRect.bottom + 0.5,
        `540×900: «${name}» целиком внутри панели`,
        { r, panelRect },
      );
      check(r.width >= 44 && r.height >= 44, `540×900: «${name}» — зона нажатия не меньше 44×44`, r);
    }
    check(
      open.rects.orbit.width >= 140 &&
        open.rects.height.width >= 140 &&
        open.rects.brightness.width >= 140,
      '540×900: схема и оба ползунка достаточно крупные и помещаются рядом',
      { orbit: open.rects.orbit, height: open.rects.height, brightness: open.rects.brightness },
    );
    check(open.panelScroll.w <= open.panelScroll.cw + 1, '540×900: горизонтальной прокрутки панели нет; новые строки доступны вертикальной прокруткой', open.panelScroll);
    check(open.overflowing.length === 0, '540×900: подписи не обрезаны', { overflowing: open.overflowing });
    check(open.attrs.hintOpacity < 0.05 && open.attrs.hintAriaHidden === 'true', '540×900: подсказка скрыта при открытой панели');
    check(
      JSON.stringify(open.focusables) ===
        JSON.stringify([
          'drawing-start',
          'photo-save',
          'light-animation',
          'light-done',
          'orbit',
          'lamp-select-1',
          'lamp-toggle-1',
          'light-add',
          'light-height',
          'light-brightness',
          'color-white',
          'color-warm',
          'color-cool',
          'light-color-custom',
          'light-type',
          'light-modifier',
        ]),
      '540×900: порядок фокуса в открытой панели — кнопки, «Анимация», «Готово», схема, лампа 01 и выключатель, «Добавить свет», высота, яркость, три цвета, свой RGB-цвет, тип света, насадка',
      { focusables: open.focusables },
    );
    const sceneOpen = await sceneShot(page);
    const sceneDiff = await diffShots(scene, sceneOpen);
    check(sceneDiff.diffPixels === 0 && sceneDiff.maxDiff === 0, '540×900: открытие панели не меняет 3D-кадр (0 отличий)', sceneDiff);
    const fullOpen = await fullShot(page, 'stage6-08-narrow-panel.png');
    const outside = await diffOutside(fullClosed, fullOpen, NARROW.width, NARROW.height, [
      ...controlExclusions([info, open]),
      [panelRect.left - 130, panelRect.top - 130, panelRect.right + 130, panelRect.bottom + 130],
    ]);
    check(
      outside.outsideMaxDiff <= 1,
      '540×900: вне UI кадры до и после открытия панели совпадают (3D-кадр — ровно 0; вне UI — не больше ±1 уровня дизеринга)',
      outside,
    );

    // Управление в узком окне работает: меняем высоту клавиатурой и отменяем.
    await page.locator('#light-height').focus();
    await page.locator('#light-height').press('ArrowLeft');
    await page.waitForTimeout(60);
    const changed = await readStateAfterSave(page, 300);
    check(changed.elevation < 36, '540×900: ползунок высоты работает в узком окне', { elevation: changed.elevation });
    check((await domInfo(page)).attrs.undoDisabled === false, '540×900: после изменения «Отменить» доступна');
    await page.locator('#undo').tap();
    const snap = await syncSnapshot(page);
    check(snap.state.elevation === 36 && snap.undoDisabled === true && snap.panel === 'open', '540×900: отмена синхронно вернула высоту и оставила панель открытой');
    await page.locator('#light-done').tap();
    await page.waitForSelector('#app[data-panel="closed"]');
    await page.waitForTimeout(300);
    const closedAgain = await domInfo(page);
    checkClosedFresh(closedAgain, { rotated: false, canUndo: false });

    // «Для рисования» в узком окне: только «Вернуться», кадр тот же.
    await page.locator('#drawing-start').tap();
    await page.waitForSelector('#app[data-mode="drawing"]');
    await page.waitForTimeout(160);
    checkDrawingUi(await domInfo(page), NARROW, '540×900: ');
    const drawingNarrow = await fullShot(page, 'stage6-06-drawing-narrow.png');
    const sceneNarrowDrawing = await sceneShot(page);
    const cmpDraw = await diffShots(scene, sceneNarrowDrawing);
    check(cmpDraw.diffPixels > 0, '540×900: вход в «Для рисования» скрывает маркеры источников света (fix5)', cmpDraw);
    await touchDrag(page, { x: 270, y: 300 }, { x: 420, y: 330 }, { steps: 10, hold: 14 });
    await page.waitForTimeout(120);
    const cmpBlocked = await diffShots(sceneNarrowDrawing, await sceneShot(page));
    check(cmpBlocked.diffPixels === 0, '540×900: drag в «Для рисования» не меняет кадр', cmpBlocked);
    const rawNarrow = await page.evaluate((key) => localStorage.getItem(key), KEY);
    check(JSON.parse(rawNarrow).yaw === 26 && JSON.parse(rawNarrow).zoom === 1, '540×900: состояние не изменилось от drag в режиме рисования');
    await returnFromDrawing(page);
    await page.waitForTimeout(300);
    const back = await domInfo(page);
    checkClosedFresh(back, { rotated: false, canUndo: false });
    const cmpBack = await diffShots(scene, await sceneShot(page));
    check(cmpBack.diffPixels === 0, '540×900: после «Вернуться» кадр тот же', cmpBack);

    record(section, 'result', {
      silhouetteBBox: bbox,
      topGap: round(topGap),
      panel: panelRect,
      panelGap: round(panelRect.top - bbox[3]),
      orbit: open.rects.orbit,
      slider: open.rects.height,
      panelScroll: open.panelScroll,
      sceneDiffOnOpen: sceneDiff.diffPixels,
      outsideUiDiff: { outsideDiff: outside.outsideDiff, outsideMaxDiff: outside.outsideMaxDiff },
      artifacts: { closed: 'stage6-07-narrow-closed.png', panel: 'stage6-08-narrow-panel.png', drawing: 'stage6-06-drawing-narrow.png' },
      drawingShotBytes: drawingNarrow.length,
    });
  });
}

/* ------------------------------------------------------------------ */
/* 10. Увеличенный текст 200% (этап 2)                                  */
/* ------------------------------------------------------------------ */

/** Увеличивает базовый размер шрифта в 2 раза (аналог настройки «Размер шрифта 200%» в браузере). */
async function applyLargeText(page) {
  await page.addStyleTag({ content: 'html{font-size:32px !important}' });
  await page.waitForFunction(() => document.getElementById('app').dataset.textScale === 'large', null, { timeout: 4000 });
  await page.waitForTimeout(380);
}

async function sectionTextScale(shared) {
  const section = '10. Увеличенный текст 200%';

  /* --- Портрет 820×1180: кнопки одной строкой, текст вдвое крупнее, панель перестраивается --- */
  await withSession({ viewport: PORTRAIT, seed: { ...DEFAULT_STATE, hasRotated: true } }, async ({ page }) => {
    const infoDefault = await domInfo(page);
    checkClosedFresh(infoDefault, { rotated: true, canUndo: false });
    const sceneDefault = await sceneShot(page);
    const singleDefault = await analyzeSingle(sceneDefault, PORTRAIT.width, PORTRAIT.height);

    await applyLargeText(page);
    const info = await domInfo(page);
    checkShell(info, PORTRAIT, 'bottom');
    checkClosedFresh(info, { rotated: true, canUndo: false });
    check(info.app.textScale === 'large', 'портрет 200%: приложение распознало крупный текст (data-text-scale="large")');
    for (const [name, value, expected] of [
      ['«Отменить»', info.attrs.undoFontSize, 34],
      ['«Для рисования»', info.attrs.drawingFontSize, 34],
      ['«Свет»', info.css.triggerFontSize, 34],
      ['подпись ползунка', info.css.labelFontSize, 30],
      ['заголовок «Свет»', info.css.lightTitleFontSize, 42],
      ['номер «01»', info.css.lightNumberFontSize, 60],
      ['подсказка (скрыта)', info.css.hintFontSize, 34],
    ]) {
      assertNear(parseFloat(value), expected, 0.6, `портрет 200%: кегль «${name}» увеличен вдвое (${expected}px)`);
    }
    check(info.rects.undo.width > infoDefault.rects.undo.width * 1.25, 'портрет 200%: кнопка «Отменить» выросла вместе с текстом', { before: infoDefault.rects.undo.width, after: info.rects.undo.width });
    check(info.rects.drawingStart.width > infoDefault.rects.drawingStart.width * 1.25, 'портрет 200%: кнопка «Для рисования» выросла вместе с текстом', { before: infoDefault.rects.drawingStart.width, after: info.rects.drawingStart.width });
    check(info.overflowing.length === 0 && info.controlsOutOfViewport.length === 0, 'портрет 200%: подписи не обрезаны, кнопки внутри экрана', { overflowing: info.overflowing });
    check(
      info.rects.drawingStart.top === info.rects.undo.top && info.rects.analysisTrigger.top === info.rects.undo.top,
      'портрет 200%: «Отменить», «Для рисования» и «Анализ» остаются в одной строке слева',
      { undo: info.rects.undo, drawingStart: info.rects.drawingStart, analysis: info.rects.analysisTrigger },
    );
    for (const [name, r] of [['undo', info.rects.undo], ['drawingStart', info.rects.drawingStart], ['analysisTrigger', info.rects.analysisTrigger], ['trigger', info.rects.trigger]]) {
      check(r.height >= 44 && r.width >= 44, `портрет 200%: кнопка «${name}» остаётся крупной зоной ≥44×44`, r);
      check(r.right <= PORTRAIT.width - 8, `портрет 200%: кнопка «${name}» внутри правого края`, r);
    }
    check(
      !rectsOverlap(info.rects.undo, info.rects.drawingStart) &&
        !rectsOverlap(info.rects.drawingStart, info.rects.trigger) &&
        !rectsOverlap(info.rects.undo, info.rects.trigger) &&
        !rectsOverlap(info.rects.analysisTrigger, info.rects.undo) &&
        !rectsOverlap(info.rects.analysisTrigger, info.rects.drawingStart) &&
        !rectsOverlap(info.rects.analysisTrigger, info.rects.trigger) &&
        !rectsOverlap(info.rects.photoSave, info.rects.undo) &&
        !rectsOverlap(info.rects.photoSave, info.rects.drawingStart) &&
        !rectsOverlap(info.rects.photoSave, info.rects.trigger),
      'портрет 200%: кнопки не перекрывают друг друга',
      { undo: info.rects.undo, drawingStart: info.rects.drawingStart, trigger: info.rects.trigger },
    );
    const sceneLarge = await sceneShot(page);
    const cmpFrame = await diffShots(sceneDefault, sceneLarge);
    const single = await analyzeSingle(sceneLarge, PORTRAIT.width, PORTRAIT.height);
    const bbox = single.alpha.bboxCss;
    // С пятой кнопкой «Модель» шапка при 200% текста переносится в несколько рядов:
    // «Свет», «В Фото» и «Модель» встают столбцом справа. Кадр получает верхний
    // резерв (computeTopReserve) и силуэт опускается вниз — прежний инвариант
    // «0 отличий» при 200% больше не действует, но кнопки не перекрывают голову.
    check(
      info.rects.photoSave.top > info.rects.undo.top + 10 && info.rects.modelTrigger.top > info.rects.photoSave.top + 10,
      'портрет 200%: с пятой кнопкой шапка переносится в несколько рядов («Свет», «В Фото», «Модель» — столбцом справа)',
      { undo: info.rects.undo, trigger: info.rects.trigger, photo: info.rects.photoSave, model: info.rects.modelTrigger },
    );
    check(
      bbox[1] > singleDefault.alpha.bboxCss[1] + 20,
      'портрет 200%: из-за переноса кнопок кадр получает верхний резерв и силуэт опускается вниз (больше чем на 20 px)',
      { before: singleDefault.alpha.bboxCss, after: bbox },
    );
    check(
      cmpFrame.diffPixels > 100000,
      'портрет 200%: кадр с верхним резервом отличается от кадра до увеличения текста (не 0 отличий)',
      { diffPixels: cmpFrame.diffPixels, maxDiff: cmpFrame.maxDiff },
    );
    check(
        !overlapsSilhouette(info.rects.undo, bbox) &&
        !overlapsSilhouette(info.rects.drawingStart, bbox) &&
        !overlapsSilhouette(info.rects.analysisTrigger, bbox) &&
        !overlapsSilhouette(info.rects.photoSave, bbox) &&
        !overlapsSilhouette(info.rects.trigger, bbox),
      'портрет 200%: увеличенные кнопки не перекрывают голову',
      { bbox },
    );
    check(
      bbox[1] -
        Math.max(info.rects.undo.bottom, info.rects.drawingStart.bottom, info.rects.analysisTrigger.bottom, info.rects.photoSave.bottom, info.rects.trigger.bottom) >=
        12,
      'портрет 200%: между кнопками и макушкой остаётся зазор ≥ 12 px',
      { bbox, photo: info.rects.photoSave },
    );
    const fullLarge = await fullShot(page, 'stage6-09-text-200.png');

    // Открытая панель при 200% тексте: перестраивается, ничего не обрезано и не перекрывает голову.
    await page.locator('#light-trigger').tap();
    await page.waitForSelector('#app[data-panel="open"]');
    await page.waitForTimeout(380);
    const open = await domInfo(page);
    check(open.visible.panel === true && open.visible.undo === true && open.visible.drawingStart === true, 'портрет 200%: панель открыта, кнопки «Отменить» и «Для рисования» видны');
    const p = open.rects.panel;
    check(p.left >= -0.5 && p.right <= PORTRAIT.width + 0.5 && p.bottom <= PORTRAIT.height + 0.5 && p.top >= 0, 'портрет 200%: панель целиком в пределах экрана', p);
    check(open.panelScroll.w <= open.panelScroll.cw + 1, 'портрет 200%: горизонтальной прокрутки панели нет', open.panelScroll);
    check(open.panelScroll.h > open.panelScroll.ch + 1, 'портрет 200%: при крупном тексте панель прокручивается по вертикали', open.panelScroll);
    check(open.overflowing.length === 0, 'портрет 200%: ни одна подпись панели не обрезана', { overflowing: open.overflowing });
    for (const [name, r] of [['done', open.rects.done], ['orbit', open.rects.orbit], ['height', open.rects.height]]) {
      check(r.left >= p.left - 0.5 && r.right <= p.right + 0.5, `портрет 200%: «${name}» помещается по ширине панели`, { r, p });
      check(r.width >= 44 && r.height >= 44, `портрет 200%: «${name}» — зона нажатия ≥ 44×44`, r);
    }
    check(
      !rectsOverlap(open.rects.undo, p) &&
        !rectsOverlap(open.rects.drawingStart, p) &&
        !rectsOverlap(open.rects.analysisTrigger, p) &&
        !rectsOverlap(open.rects.photoSave, p),
      'портрет 200%: кнопки не перекрывают открытую панель',
    );
    check(p.top - bbox[3] >= 16, 'портрет 200%: открытая панель не перекрывает голову (зазор ≥ 16 px)', { gap: round(p.top - bbox[3]), p, bbox });
    const sceneOpenLarge = await sceneShot(page);
    const cmpOpenLarge = await diffShots(sceneLarge, sceneOpenLarge);
    check(cmpOpenLarge.diffPixels === 0 && cmpOpenLarge.maxDiff === 0, 'портрет 200%: открытие панели не меняет 3D-кадр (0 отличий)', cmpOpenLarge);
    const fullPanelLarge = await fullShot(page, 'stage6-10-text-200-panel.png');
    await checkLargePanelScroll(page, open, 'портрет 200%');
    // Ползунок и схема работают при крупном тексте.
    await page.locator('#light-height').focus();
    await page.locator('#light-height').press('ArrowLeft');
    await page.waitForTimeout(60);
    const changedLarge = await readStateAfterSave(page, 300);
    check(changedLarge.elevation < 36, 'портрет 200%: ползунок работает при крупном тексте', { elevation: changedLarge.elevation });
    await page.locator('#undo').tap();
    const snapLarge = await syncSnapshot(page);
    check(snapLarge.state.elevation === 36 && snapLarge.undoDisabled === true, 'портрет 200%: отмена синхронно возвращает высоту 36°');
    await page.locator('#light-done').tap();
    await page.waitForSelector('#app[data-panel="closed"]');
    await page.waitForTimeout(280);
    checkClosedFresh(await domInfo(page), { rotated: true, canUndo: false });

    record(section, 'portrait', {
      textScale: info.app.textScale,
      fontSizes: { undo: info.attrs.undoFontSize, label: info.css.labelFontSize, title: info.css.lightTitleFontSize },
      controls: { undo: info.rects.undo, drawingStart: info.rects.drawingStart, trigger: info.rects.trigger },
      frameDiffPixels: cmpFrame.diffPixels,
      panel: p,
      panelScroll: open.panelScroll,
      panelGap: round(p.top - bbox[3]),
      openDiffPixels: cmpOpenLarge.diffPixels,
      artifacts: { closed: 'stage6-09-text-200.png', panel: 'stage6-10-text-200-panel.png' },
      bytes: { closed: fullLarge.length, panel: fullPanelLarge.length },
    });
  });

  /* --- Альбом 1180×820 при 200% --- */
  await withSession({ viewport: LANDSCAPE, seed: { ...DEFAULT_STATE, hasRotated: true } }, async ({ page }) => {
    const infoDefault = await domInfo(page);
    checkClosedFresh(infoDefault, { rotated: true, canUndo: false });
    const sceneDefault = await sceneShot(page);
    await applyLargeText(page);
    const info = await domInfo(page);
    checkShell(info, LANDSCAPE, 'side');
    checkClosedFresh(info, { rotated: true, canUndo: false });
    check(info.app.textScale === 'large', 'альбом 200%: крупный текст распознан');
    assertNear(parseFloat(info.attrs.drawingFontSize), 34, 0.6, 'альбом 200%: кегль «Для рисования» 34px');
    assertNear(parseFloat(info.css.labelFontSize), 30, 0.6, 'альбом 200%: кегль подписи ползунка 30px');
    check(info.overflowing.length === 0 && info.controlsOutOfViewport.length === 0, 'альбом 200%: подписи не обрезаны, кнопки внутри экрана', { overflowing: info.overflowing });
    check(
      info.rects.drawingStart.top === info.rects.undo.top &&
        info.rects.analysisTrigger.top === info.rects.undo.top &&
        info.rects.photoSave.top === info.rects.trigger.top &&
        !rectsOverlap(info.rects.drawingStart, info.rects.trigger) &&
        !rectsOverlap(info.rects.undo, info.rects.drawingStart) &&
        !rectsOverlap(info.rects.analysisTrigger, info.rects.undo) &&
        !rectsOverlap(info.rects.analysisTrigger, info.rects.drawingStart) &&
        !rectsOverlap(info.rects.photoSave, info.rects.trigger) &&
        !rectsOverlap(info.rects.photoSave, info.rects.undo) &&
        !rectsOverlap(info.rects.photoSave, info.rects.drawingStart),
      'альбом 200%: кнопки в одной строке и не перекрываются',
      { undo: info.rects.undo, drawingStart: info.rects.drawingStart, trigger: info.rects.trigger },
    );
    const sceneLarge = await sceneShot(page);
    const cmpFrame = await diffShots(sceneDefault, sceneLarge);
    check(cmpFrame.diffPixels === 0, 'альбом 200%: 3D-кадр не изменился от увеличения текста (0 отличий)', cmpFrame);
    const single = await analyzeSingle(sceneLarge, LANDSCAPE.width, LANDSCAPE.height);
    const bbox = single.alpha.bboxCss;
    check(
      !overlapsSilhouette(info.rects.undo, bbox) &&
        !overlapsSilhouette(info.rects.drawingStart, bbox) &&
        !overlapsSilhouette(info.rects.analysisTrigger, bbox) &&
        !overlapsSilhouette(info.rects.photoSave, bbox) &&
        !overlapsSilhouette(info.rects.trigger, bbox),
      'альбом 200%: увеличенные кнопки не перекрывают голову',
      { bbox },
    );
    check(
      bbox[1] -
        Math.max(info.rects.undo.bottom, info.rects.drawingStart.bottom, info.rects.analysisTrigger.bottom, info.rects.photoSave.bottom, info.rects.trigger.bottom) >=
        12,
      'альбом 200%: между кнопками и макушкой остаётся зазор ≥ 12 px',
      { bbox, photo: info.rects.photoSave },
    );
    const fullLarge = await fullShot(page, 'stage6-11-text-200-landscape.png');

    await page.locator('#light-trigger').tap();
    await page.waitForSelector('#app[data-panel="open"]');
    await page.waitForTimeout(380);
    const open = await domInfo(page);
    const p = open.rects.panel;
    check(open.visible.panel === true, 'альбом 200%: панель открыта');
    check(p.left >= -0.5 && p.right <= LANDSCAPE.width + 0.5 && p.top >= -0.5 && p.bottom <= LANDSCAPE.height + 0.5, 'альбом 200%: панель целиком в пределах экрана', p);
    check(open.panelScroll.w <= open.panelScroll.cw + 1, 'альбом 200%: горизонтальной прокрутки панели нет', open.panelScroll);
    check(open.panelScroll.h > open.panelScroll.ch + 1, 'альбом 200%: при крупном тексте панель прокручивается по вертикали', open.panelScroll);
    check(open.overflowing.length === 0, 'альбом 200%: ни одна подпись панели не обрезана', { overflowing: open.overflowing });
    check(
      !rectsOverlap(open.rects.undo, p) &&
        !rectsOverlap(open.rects.drawingStart, p) &&
        !rectsOverlap(open.rects.analysisTrigger, p) &&
        !rectsOverlap(open.rects.photoSave, p),
      'альбом 200%: кнопки не перекрывают открытую панель',
    );
    check(p.left - bbox[2] >= 16, 'альбом 200%: открытая боковая панель не перекрывает голову (зазор ≥ 16 px)', { gap: round(p.left - bbox[2]), p, bbox });
    for (const [name, r] of [['done', open.rects.done], ['orbit', open.rects.orbit], ['height', open.rects.height]]) {
      check(r.left >= p.left - 0.5 && r.right <= p.right + 0.5, `альбом 200%: «${name}» помещается по ширине панели`, { r, p });
      check(r.width >= 44 && r.height >= 44, `альбом 200%: «${name}» — зона нажатия ≥ 44×44`, r);
    }
    const cmpOpen = await diffShots(sceneLarge, await sceneShot(page));
    check(cmpOpen.diffPixels === 0, 'альбом 200%: открытие панели не меняет 3D-кадр (0 отличий)', cmpOpen);
    const fullPanelLarge = await fullShot(page, 'stage6-12-text-200-landscape-panel.png');
    await checkLargePanelScroll(page, open, 'альбом 200%');

    record(section, 'landscape', {
      frameDiffPixels: cmpFrame.diffPixels,
      buttons: { undo: info.rects.undo, drawingStart: info.rects.drawingStart, trigger: info.rects.trigger },
      panel: p,
      panelScroll: open.panelScroll,
      panelGap: round(p.left - bbox[2]),
      artifacts: { closed: 'stage6-11-text-200-landscape.png', panel: 'stage6-12-text-200-landscape-panel.png' },
      bytes: { closed: fullLarge.length, panel: fullPanelLarge.length },
    });
  });

  /* --- Узкое окно 540×900 + 200%: кнопки переносятся, кадр опускается, ничего не перекрывается --- */
  await withSession({ viewport: NARROW }, async ({ page }) => {
    await applyLargeText(page);
    const info = await domInfo(page);
    checkShell(info, NARROW, 'bottom');
    checkClosedFresh(info, { rotated: false, canUndo: false });
    check(info.app.textScale === 'large' && info.app.narrow === 'true', 'узкое окно 200%: крупный текст в узкой раскладке распознан');
    check(
      info.rects.drawingStart.top === info.rects.undo.top && info.rects.analysisTrigger.top > info.rects.undo.top,
      'узкое окно 200%: «Отменить» и «Для рисования» в первой строке, «Анализ» переносится на вторую',
      { undo: info.rects.undo, drawingStart: info.rects.drawingStart, analysis: info.rects.analysisTrigger },
    );
    check(
      !rectsOverlap(info.rects.undo, info.rects.drawingStart) &&
        !rectsOverlap(info.rects.drawingStart, info.rects.trigger) &&
        !rectsOverlap(info.rects.analysisTrigger, info.rects.undo) &&
        !rectsOverlap(info.rects.analysisTrigger, info.rects.drawingStart) &&
        !rectsOverlap(info.rects.analysisTrigger, info.rects.trigger) &&
        !rectsOverlap(info.rects.photoSave, info.rects.undo) &&
        !rectsOverlap(info.rects.photoSave, info.rects.drawingStart) &&
        !rectsOverlap(info.rects.photoSave, info.rects.trigger),
      'узкое окно 200%: кнопки в две строки не перекрывают друг друга',
    );
    check(info.overflowing.length === 0 && info.controlsOutOfViewport.length === 0, 'узкое окно 200%: подписи не обрезаны, кнопки внутри экрана', { overflowing: info.overflowing });
    const scene = await sceneShot(page);
    const single = await analyzeSingle(scene, NARROW.width, NARROW.height);
    const bbox = single.alpha.bboxCss;
    const controlsBottom = Math.max(
      info.rects.undo.bottom,
      info.rects.drawingStart.bottom,
      info.rects.analysisTrigger.bottom,
      info.rects.photoSave.bottom,
      info.rects.trigger.bottom,
    );
    check(controlsBottom + 4 <= bbox[1], 'узкое окно 200%: двухстрочные кнопки не перекрывают голову — кадр опущен (topReserve)', { controlsBottom, silhouetteTop: bbox[1] });
    check(
      !overlapsSilhouette(info.rects.undo, bbox) &&
        !overlapsSilhouette(info.rects.drawingStart, bbox) &&
        !overlapsSilhouette(info.rects.analysisTrigger, bbox) &&
        !overlapsSilhouette(info.rects.photoSave, bbox) &&
        !overlapsSilhouette(info.rects.trigger, bbox),
      'узкое окно 200%: ни одна кнопка не перекрывает голову',
      { bbox },
    );
    check(info.attrs.hintOpacity > 0.95 && info.attrs.hintAriaHidden === 'false', 'узкое окно 200%: подсказка первого запуска видна');
    check(
      !rectsOverlap(info.rects.hint, info.rects.undo) &&
        !rectsOverlap(info.rects.hint, info.rects.drawingStart) &&
        (info.rects.hint.top >= bbox[3] || info.rects.hint.bottom <= bbox[1]),
      'узкое окно 200%: подсказка не перекрывает голову (снизу или над ней под кнопками — D-02) и кнопки',
      { hint: info.rects.hint, bbox },
    );
    check(info.rects.hint.left >= 8 && info.rects.hint.right <= NARROW.width - 8 && info.rects.hint.bottom <= NARROW.height - 8, 'узкое окно 200%: подсказка целиком на экране', info.rects.hint);
    const fullLarge = await fullShot(page, 'stage6-13-text-200-narrow.png');

    await page.locator('#light-trigger').tap();
    await page.waitForSelector('#app[data-panel="open"]');
    await page.waitForTimeout(380);
    const open = await domInfo(page);
    const p = open.rects.panel;
    check(open.visible.panel === true, 'узкое окно 200%: панель открыта');
    check(p.left >= -0.5 && p.right <= NARROW.width + 0.5 && p.bottom <= NARROW.height + 0.5 && p.top >= 0, 'узкое окно 200%: панель целиком в пределах экрана', p);
    check(open.panelScroll.w <= open.panelScroll.cw + 1, 'узкое окно 200%: горизонтальной прокрутки панели нет', open.panelScroll);
    check(open.panelScroll.h > open.panelScroll.ch + 1, 'узкое окно 200%: при крупном тексте панель прокручивается по вертикали', open.panelScroll);
    check(open.overflowing.length === 0, 'узкое окно 200%: ни одна подпись панели не обрезана', { overflowing: open.overflowing });
    check(
      !rectsOverlap(open.rects.undo, p) &&
        !rectsOverlap(open.rects.drawingStart, p) &&
        !rectsOverlap(open.rects.analysisTrigger, p) &&
        !rectsOverlap(open.rects.photoSave, p),
      'узкое окно 200%: кнопки не перекрывают открытую панель',
    );
    check(p.top - bbox[3] >= 16, 'узкое окно 200%: открытая панель не перекрывает голову (зазор ≥ 16 px)', { gap: round(p.top - bbox[3]), p, bbox });
    for (const [name, r] of [['done', open.rects.done], ['orbit', open.rects.orbit], ['height', open.rects.height]]) {
      check(r.left >= p.left - 0.5 && r.right <= p.right + 0.5, `узкое окно 200%: «${name}» помещается по ширине панели`, { r, p });
      check(r.width >= 44 && r.height >= 44, `узкое окно 200%: «${name}» — зона нажатия ≥ 44×44`, r);
    }
    const cmpOpen = await diffShots(scene, await sceneShot(page));
    check(cmpOpen.diffPixels === 0 && cmpOpen.maxDiff === 0, 'узкое окно 200%: открытие панели не меняет 3D-кадр (0 отличий)', cmpOpen);
    const fullPanelLarge = await fullShot(page, 'stage6-14-text-200-narrow-panel.png');
    await checkLargePanelScroll(page, open, 'узкое окно 200%');

    record(section, 'narrow200', {
      buttons: { undo: info.rects.undo, drawingStart: info.rects.drawingStart, trigger: info.rects.trigger },
      silhouetteBBox: bbox,
      controlsBottom: round(controlsBottom),
      panel: p,
      panelScroll: open.panelScroll,
      panelGap: round(p.top - bbox[3]),
      openDiffPixels: cmpOpen.diffPixels,
      artifacts: { closed: 'stage6-13-text-200-narrow.png', panel: 'stage6-14-text-200-narrow-panel.png' },
      bytes: { closed: fullLarge.length, panel: fullPanelLarge.length },
    });
  });

  serialize(section, {
    portrait: metrics.sections[section].portrait,
    landscape: metrics.sections[section].landscape,
    narrow200: metrics.sections[section].narrow200,
  });
}

/* ------------------------------------------------------------------ */
/* 11. Снимок «В Фото»: пять форматов, PNG и запасной путь в «Файлы»   */
/* ------------------------------------------------------------------ */

function pngInfo(buffer) {
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  return {
    isPng: buffer.length > 26 && buffer.subarray(0, 8).equals(signature),
    width: buffer.length > 26 ? buffer.readUInt32BE(16) : 0,
    height: buffer.length > 26 ? buffer.readUInt32BE(20) : 0,
    bitDepth: buffer.length > 26 ? buffer[24] : 0,
    colorType: buffer.length > 26 ? buffer[25] : -1,
  };
}

function lumaOf([r, g, b]) {
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** Пять фиксированных форматов снимка (совпадает с src/photoExport.ts). */
const PHOTO_RATIO_SPECS = [
  { id: '1:1', buttonId: 'photo-ratio-1-1', width: 2360, height: 2360, hint: 'квадрат', artifact: 'stage6-photo-1x1.png' },
  { id: '4:5', buttonId: 'photo-ratio-4-5', width: 1888, height: 2360, hint: 'портрет', artifact: 'stage6-photo-4x5.png' },
  { id: '2:3', buttonId: 'photo-ratio-2-3', width: 1572, height: 2358, hint: 'портрет', artifact: 'stage6-16-export-portrait.png' },
  { id: '3:4', buttonId: 'photo-ratio-3-4', width: 1770, height: 2360, hint: 'портрет', artifact: 'stage6-photo-3x4.png' },
  { id: '16:9', buttonId: 'photo-ratio-16-9', width: 2368, height: 1332, hint: 'альбом', artifact: 'stage6-photo-16x9.png' },
];
/** Шестой, свободный формат: PNG повторяет пропорции свободной области кадра. */
const FREE_PHOTO_SPEC = { id: 'free', buttonId: 'photo-ratio-free', hint: 'как на экране' };
/** Все форматы в порядке кнопок диалога «Формат снимка». */
const PHOTO_FORMAT_IDS = ['free', '1:1', '4:5', '2:3', '3:4', '16:9'];
/** Три вида снимка в порядке чипов (совпадает с index.html и src/photoExport.ts). */
const PHOTO_VARIANT_IDS = ['clean', 'tonal', 'study'];
const PHOTO_VARIANT_TEXTS = { clean: 'Чистый', tonal: 'С тоном', study: 'Учебный' };

/**
 * В headless-Edge нет настоящего меню «Поделиться», а обычный navigator.share
 * там может ждать системное окно бесконечно. Подменяем только сам вызов
 * меню: страница по-прежнему готовит настоящий файл и сама решает, что
 * показать. Режимы: resolve, abort, denied, fail, throw, none (canShare=false).
 * Каждый вызов share получает уже готовый File из выбранного формата.
 */
async function installShareStub(page, mode = 'resolve') {
  await page.evaluate((mode) => {
    window.__shareCalls = [];
    window.__shareMode = mode;
    const isPngShareData = (data) =>
      Boolean(
        data &&
          Array.isArray(data.files) &&
          data.files.length === 1 &&
          data.files[0] instanceof File &&
          data.files[0].type === 'image/png',
      );
    Object.defineProperty(navigator, 'canShare', {
      configurable: true,
      value: (data) => window.__shareMode !== 'none' && isPngShareData(data),
    });
    Object.defineProperty(navigator, 'share', {
      configurable: true,
      value: (data) => {
        window.__shareCalls.push(data);
        const current = window.__shareMode;
        if (current === 'abort') return Promise.reject(new DOMException('Закрыто пользователем', 'AbortError'));
        if (current === 'denied') return Promise.reject(new DOMException('Доступ запрещён', 'NotAllowedError'));
        if (current === 'fail') return Promise.reject(new DOMException('Сбой передачи', 'TypeError'));
        if (current === 'throw') throw new Error('Синхронный сбой меню');
        return Promise.resolve();
      },
    });
  }, mode);
}

async function readSharedFile(page, index = 0) {
  const raw = await page.evaluate(async (index) => {
    const call = window.__shareCalls[index];
    if (!call) return null;
    const file = call.files[0];
    const dataUrl = await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = () => reject(reader.error);
      reader.readAsDataURL(file);
    });
    return {
      count: window.__shareCalls.length,
      title: call.title ?? null,
      text: call.text ?? null,
      fileCount: call.files.length,
      name: file.name,
      type: file.type,
      size: file.size,
      lastModified: file.lastModified,
      dataUrl,
    };
  }, index);
  check(raw !== null, `вызов системного меню №${index + 1} записан`, { index });
  const { dataUrl, ...meta } = raw;
  return { meta, buffer: Buffer.from(dataUrl.slice(dataUrl.indexOf(',') + 1), 'base64') };
}

/** Состояние окна выбора формата «В Фото»: форматы, виды снимка, кнопки, фокус, размеры. */
async function formatInfo(page) {
  return page.evaluate(() => {
    const dialog = document.querySelector('#photo-format');
    const visible = (element) => {
      if (!element) return false;
      const r = element.getBoundingClientRect();
      const st = getComputedStyle(element);
      return (
        r.width > 0 &&
        r.height > 0 &&
        st.display !== 'none' &&
        st.visibility !== 'hidden' &&
        Number(st.opacity) > 0.05 &&
        !element.closest('[hidden]')
      );
    };
    const rect = (element) => {
      const r = element.getBoundingClientRect();
      return {
        x: +r.x.toFixed(2),
        y: +r.y.toFixed(2),
        width: +r.width.toFixed(2),
        height: +r.height.toFixed(2),
        left: +r.left.toFixed(2),
        right: +r.right.toFixed(2),
        top: +r.top.toFixed(2),
        bottom: +r.bottom.toFixed(2),
      };
    };
    const buttons = [...dialog.querySelectorAll('[data-ratio]')].map((button) => {
      const label = button.querySelector('.ratio-name');
      const hint = button.querySelector('.ratio-hint');
      const glyph = button.querySelector('.ratio-glyph');
      const labelRect = label ? label.getBoundingClientRect() : null;
      const buttonRect = button.getBoundingClientRect();
      const glyphRect = glyph ? glyph.getBoundingClientRect() : null;
      return {
        id: button.id,
        ratio: button.dataset.ratio,
        tag: button.tagName,
        type: button.getAttribute('type'),
        text: button.innerText.trim().replace(/\s+/g, ' '),
        label: label ? label.textContent.trim() : null,
        hint: hint ? hint.textContent.trim() : null,
        ariaLabel: button.getAttribute('aria-label') || '',
        pressed: button.getAttribute('aria-pressed'),
        rect: rect(button),
        glyph: glyphRect
          ? {
              x: +glyphRect.x.toFixed(2),
              y: +glyphRect.y.toFixed(2),
              width: +glyphRect.width.toFixed(2),
              height: +glyphRect.height.toFixed(2),
            }
          : null,
        glyphAspect: glyphRect && glyphRect.height > 0 ? +(glyphRect.width / glyphRect.height).toFixed(3) : 0,
        visible: visible(button),
        labelInside: Boolean(
          labelRect &&
            labelRect.width > 0 &&
            labelRect.height > 0 &&
            labelRect.left >= buttonRect.left - 0.5 &&
            labelRect.right <= buttonRect.right + 0.5 &&
            labelRect.top >= buttonRect.top - 0.5 &&
            labelRect.bottom <= buttonRect.bottom + 0.5,
        ),
        overflowing: button.scrollWidth > button.clientWidth + 1 || button.scrollHeight > button.clientHeight + 1,
      };
    });
    const variants = [...dialog.querySelectorAll('[data-photo-variant]')].map((button) => {
      const buttonRect = button.getBoundingClientRect();
      const range = document.createRange();
      range.selectNodeContents(button);
      const textRect = range.getBoundingClientRect();
      return {
        id: button.id,
        variant: button.dataset.photoVariant,
        tag: button.tagName,
        type: button.getAttribute('type'),
        text: button.innerText.trim().replace(/\s+/g, ' '),
        ariaLabel: button.getAttribute('aria-label') || '',
        pressed: button.getAttribute('aria-pressed'),
        visible: visible(button),
        rect: rect(button),
        labelInside:
          textRect.width > 0 &&
          textRect.left >= buttonRect.left - 0.5 &&
          textRect.right <= buttonRect.right + 0.5 &&
          textRect.top >= buttonRect.top - 0.5 &&
          textRect.bottom <= buttonRect.bottom + 0.5,
        overflowing: button.scrollWidth > button.clientWidth + 1 || button.scrollHeight > button.clientHeight + 1,
      };
    });
    const measureAction = (element) => {
      const r = element.getBoundingClientRect();
      const range = document.createRange();
      range.selectNodeContents(element);
      const tr = range.getBoundingClientRect();
      return {
        id: element.id,
        text: element.textContent.trim(),
        visible: visible(element),
        rect: rect(element),
        overflowing: element.scrollWidth > element.clientWidth + 1 || element.scrollHeight > element.clientHeight + 1,
        labelInside:
          tr.width > 0 &&
          tr.left >= r.left - 0.5 &&
          tr.right <= r.right + 0.5 &&
          tr.top >= r.top - 0.5 &&
          tr.bottom <= r.bottom + 0.5,
      };
    };
    const cancel = dialog.querySelector('#photo-format-cancel');
    const save = dialog.querySelector('#photo-format-save');
    const title = dialog.querySelector('#photo-format-title');
    const note = dialog.querySelector('#photo-format-note');
    return {
      open: dialog.open === true,
      tag: dialog.tagName,
      role: dialog.getAttribute('role'),
      modal: dialog.matches(':modal'),
      labelledby: dialog.getAttribute('aria-labelledby'),
      describedby: dialog.getAttribute('aria-describedby'),
      title: title ? title.textContent.trim() : null,
      note: note ? note.textContent.trim().replace(/\s+/g, ' ') : null,
      bodyText: dialog.innerText.replace(/\s+/g, ' ').trim(),
      dialogRect: rect(dialog),
      titleRect: rect(title),
      scroll: {
        top: +dialog.scrollTop.toFixed(2),
        w: dialog.scrollWidth,
        cw: dialog.clientWidth,
        h: dialog.scrollHeight,
        ch: dialog.clientHeight,
      },
      buttons,
      variants,
      groups: [...dialog.querySelectorAll('.photo-format-group-label')].map((element) =>
        element.textContent.trim().replace(/\s+/g, ' '),
      ),
      cancel: measureAction(cancel),
      save: measureAction(save),
      activeElement: document.activeElement ? document.activeElement.id || document.activeElement.tagName : null,
      shareCalls: window.__shareCalls ? window.__shareCalls.length : 0,
    };
  });
}

/** Состояние запасного диалога «Не удалось сохранить…»: прокрутка, заголовок, кнопки. */
async function fallbackInfo(page) {
  return page.evaluate(() => {
    const dialog = document.querySelector('#save-fallback');
    const title = dialog.querySelector('.save-fallback-title');
    const rect = (element) => {
      const r = element.getBoundingClientRect();
      return {
        left: +r.left.toFixed(2),
        top: +r.top.toFixed(2),
        right: +r.right.toFixed(2),
        bottom: +r.bottom.toFixed(2),
        width: +r.width.toFixed(2),
        height: +r.height.toFixed(2),
      };
    };
    return {
      open: dialog.open === true,
      dialogRect: rect(dialog),
      titleRect: rect(title),
      scroll: {
        top: +dialog.scrollTop.toFixed(2),
        w: dialog.scrollWidth,
        cw: dialog.clientWidth,
        h: dialog.scrollHeight,
        ch: dialog.clientHeight,
      },
      files: rect(dialog.querySelector('#save-to-files')),
      close: rect(dialog.querySelector('#save-fallback-close')),
      activeElement: document.activeElement ? document.activeElement.id || document.activeElement.tagName : null,
    };
  });
}

async function openPhotoFormat(page) {
  await page.locator('#photo-save').tap();
  await page.waitForFunction(() => document.querySelector('#photo-format').open, null, { timeout: 4000 });
  await page.waitForTimeout(70);
}

/** Выбор формата в открытом диалоге «В Фото» — только интерфейс, без экспорта. */
async function choosePhotoFormat(page, ratioId) {
  await page.locator(`#photo-ratio-${ratioId.replace(':', '-')}`).click();
  await page.waitForTimeout(35);
}

/** Выбор вида снимка в открытом диалоге: clean | tonal | study. */
async function choosePhotoVariant(page, variant) {
  await page.locator(`#photo-variant-${variant}`).click();
  await page.waitForTimeout(35);
}

/** Нажатие главного действия диалога «Сохранить PNG». */
async function submitPhotoFormat(page) {
  await page.locator('#photo-format-save').tap();
  await page.waitForFunction(() => !document.querySelector('#photo-format').open, null, { timeout: 8000 });
}

/** Экспорт «В Фото» на сенсорном профиле: выбор → системное меню «Поделиться» → файл. */
async function shareViaFormat(page, ratioId, expectedCalls, variant = 'clean') {
  await choosePhotoFormat(page, ratioId);
  if (variant !== 'clean') await choosePhotoVariant(page, variant);
  await page.locator('#photo-format-save').tap();
  await page.waitForFunction(
    (n) => window.__shareCalls && window.__shareCalls.length >= n,
    expectedCalls,
    { timeout: 25000 },
  );
  await page.waitForTimeout(80);
  return readSharedFile(page, expectedCalls - 1);
}

/** Экспорт «В Фото» на компьютере: выбор → прямое скачивание PNG (без меню «Поделиться»). */
async function downloadViaFormat(page, ratioId, variant = 'clean') {
  await choosePhotoFormat(page, ratioId);
  if (variant !== 'clean') await choosePhotoVariant(page, variant);
  const downloadPromise = page.waitForEvent('download', { timeout: 30000 });
  await page.locator('#photo-format-save').click();
  const download = await downloadPromise;
  const filePath = await download.path();
  const buffer = fs.readFileSync(filePath);
  return {
    meta: { name: download.suggestedFilename(), type: 'image/png', count: 0 },
    buffer,
  };
}

async function waitNoticeShown(page) {
  // Таймерный опрос, а не rAF: под нагрузкой (несколько прогонов SwiftShader сразу)
  // кадр может заняться дольше, чем живёт плашка (SAVE_NOTICE_MS = 3600 мс), и
  // rAF-опрос Playwright успевает просмотреть окно, когда она уже скрыта.
  await page.waitForFunction(() => !document.querySelector('#save-notice').hidden, null, { timeout: 4000, polling: 100 });
}

function checkDialogFits(fmt, viewport, label) {
  const r = fmt.dialogRect;
  check(
    fmt.open === true &&
      r.width > 300 &&
      r.left >= -0.5 &&
      r.right <= viewport.width + 0.5 &&
      r.top >= -0.5 &&
      r.bottom <= viewport.height + 0.5,
    `${label}: окно выбора формата целиком на экране`,
    r,
  );
  check(fmt.scroll.w <= fmt.scroll.cw + 1, `${label}: нет горизонтальной прокрутки и обрезанных подписей`, fmt.scroll);
}

function checkFormatButtonsHealthy(fmt, label) {
  check(
    fmt.buttons.length === 6 && fmt.buttons.every((b) => b.visible),
    `${label}: все шесть кнопок формата на месте и видны`,
    fmt.buttons.map((b) => ({ id: b.id, visible: b.visible })),
  );
  for (const b of fmt.buttons) {
    check(
      b.rect.width >= 44 && b.rect.height >= 44 && b.labelInside && !b.overflowing,
      `${label}: кнопка ${b.ratio} — зона ≥44×44, подпись внутри и не обрезана`,
      { rect: b.rect, labelInside: b.labelInside, overflowing: b.overflowing },
    );
  }
  check(
    fmt.variants.length === 3 && fmt.variants.every((v) => v.visible),
    `${label}: три вида снимка («Чистый», «С тоном», «Учебный») на месте и видны`,
    fmt.variants.map((v) => ({ id: v.id, visible: v.visible })),
  );
  for (const v of fmt.variants) {
    check(
      v.rect.width >= 44 && v.rect.height >= 44 && v.labelInside && !v.overflowing,
      `${label}: вид «${v.text}» — зона ≥44×44, подпись внутри и не обрезана`,
      { rect: v.rect, labelInside: v.labelInside, overflowing: v.overflowing },
    );
  }
  for (const [name, action, expected] of [
    ['Отмена', fmt.cancel, 'Отмена'],
    ['Сохранить PNG', fmt.save, 'Сохранить PNG'],
  ]) {
    check(
      action.visible &&
        action.text === expected &&
        action.rect.width >= 44 &&
        action.rect.height >= 44 &&
        action.labelInside &&
        !action.overflowing,
      `${label}: кнопка «${name}» видна, крупная и с целой подписью`,
      action,
    );
  }
}

/** Чётный размер PNG «Свободно» по тем же правилам, что freePngSize в photoExport.ts. */
function expectedFreePngSize(cropW, cropH, longSide = 2360) {
  const scale = longSide / Math.max(cropW, cropH);
  const even = (value) => Math.max(2, 2 * Math.round((value * scale) / 2));
  return { width: even(cropW), height: even(cropH) };
}

function photoRatioButtonId(ratioId) {
  return `photo-ratio-${ratioId.replace(':', '-')}`;
}

function parseCssRgba(value) {
  const nums = (String(value).match(/[\d.]+/g) || []).map(Number);
  return { r: nums[0] ?? 0, g: nums[1] ?? 0, b: nums[2] ?? 0, a: nums[3] ?? 1 };
}

/**
 * Свободная область окна по тем же формулам, что layoutInfo/freeStageRect
 * (src/framing.ts, src/composition.ts): размер canvas за вычетом
 * зарезервированных панелью полос и --reserve-top из CSS.
 */
async function visibleFreeArea(page) {
  return page.evaluate(() => {
    const app = document.getElementById('app');
    const canvas = document.getElementById('scene');
    const w = Math.max(1, Math.round(canvas.clientWidth || innerWidth || 1));
    const h = Math.max(1, Math.round(canvas.clientHeight || innerHeight || 1));
    const reserveTop = parseFloat(getComputedStyle(app).getPropertyValue('--reserve-top')) || 0;
    const phoneLandscape = h <= 500 && w > h && w <= 960 && w >= h * 1.6;
    let reserveRight = 0;
    let reserveBottom = 0;
    if (phoneLandscape) {
      reserveRight = 300 + 14 + 22;
    } else if (w <= 480 && w < h) {
      const free = Math.max(0, h - 12 - 24);
      const panel = Math.min(340, Math.floor(free * 0.38));
      reserveBottom = panel + 12 + 24;
    } else if (w >= 900 && w > h) {
      reserveRight = 332 + 14 + 22;
    } else {
      const narrow = w <= 639;
      const panel = narrow ? 376 : 292;
      reserveBottom = panel + 12 + 24;
    }
    const usableWidth = Math.max(1, w - reserveRight);
    const usableHeight = Math.max(1, h - reserveBottom - reserveTop);
    return { width: w, height: h, reserveTop, reserveRight, reserveBottom, usableWidth, usableHeight, aspect: usableWidth / usableHeight };
  });
}

/** Геометрия и стиль SVG-оверлея композиции (свободная область, рамка формата). */
async function photoOverlayInfo(page) {
  return page.evaluate(() => {
    const overlay = document.getElementById('composition-overlay');
    const box = (element) => {
      const r = element.getBoundingClientRect();
      return {
        x: +r.x.toFixed(3),
        y: +r.y.toFixed(3),
        width: +r.width.toFixed(3),
        height: +r.height.toFixed(3),
        left: +r.left.toFixed(3),
        top: +r.top.toFixed(3),
        right: +r.right.toFixed(3),
        bottom: +r.bottom.toFixed(3),
      };
    };
    const frameEl = overlay.querySelector('.composition-frame');
    const underEl = overlay.querySelector('.composition-frame-underlay');
    const maskEl = overlay.querySelector('.composition-frame-mask');
    const styleOf = (element) => (element ? getComputedStyle(element) : null);
    return {
      hidden: overlay.hasAttribute('hidden'),
      free: box(overlay),
      frame: frameEl ? box(frameEl) : null,
      frameCount: overlay.querySelectorAll('.composition-frame').length,
      guideLines: overlay.querySelectorAll('.composition-guide').length,
      guideUnderlays: overlay.querySelectorAll('.composition-guide-underlay').length,
      frameStyle: frameEl
        ? { stroke: styleOf(frameEl).stroke, strokeWidth: parseFloat(styleOf(frameEl).strokeWidth) }
        : null,
      underStyle: underEl
        ? { stroke: styleOf(underEl).stroke, strokeWidth: parseFloat(styleOf(underEl).strokeWidth) }
        : null,
      maskFill: maskEl ? styleOf(maskEl).fill : null,
      sightingLine: overlay.querySelector('.composition-sighting-line') !== null,
    };
  });
}

async function sectionPhotoSave(shared) {
  const section = '11. Снимок «В Фото» и запасной путь в «Файлы»';
  const ratioBuffers = {};
  const photoNamePattern = /^Студия света — \d{2}\.\d{2}\.\d{4} \d{2}-\d{2}-\d{2}\.png$/u;

  /* --- 1. Окно выбора: шесть форматов, три вида снимка, предвыбор из рамки, изоляция --- */
  await withSession({ viewport: PORTRAIT, seed: { ...DEFAULT_STATE, hasRotated: true } }, async ({ page }) => {
    const raw0 = await page.evaluate((key) => localStorage.getItem(key), KEY);
    const scene0 = await sceneShot(page);
    const info0 = await domInfo(page);
    const freeArea = await visibleFreeArea(page);
    await installShareStub(page, 'resolve');
    const closed = await formatInfo(page);
    check(
      closed.open === false && closed.buttons.every((b) => !b.visible) && closed.variants.every((v) => !v.visible),
      'до нажатия «В Фото» окно выбора закрыто, кнопок форматов и видов не видно',
    );
    check(
      !info0.visibleControls.some(
        (item) =>
          String(item).startsWith('photo-ratio-') ||
          String(item).startsWith('photo-variant-') ||
          item === 'photo-format-cancel' ||
          item === 'photo-format-save',
      ),
      'закрытое окно не добавляет видимых элементов управления',
      { visibleControls: info0.visibleControls },
    );
    check(
      !info0.visibleControls.some((item) => String(item).startsWith('photo-ratio-')),
      'в верхней строке по-прежнему только «В Фото», без шестого формата на главном экране',
      { visibleControls: info0.visibleControls },
    );

    await openPhotoFormat(page);
    const fmt = await formatInfo(page);
    check(
      fmt.open === true && fmt.tag === 'DIALOG' && fmt.role === 'dialog' && fmt.modal === true,
      '«В Фото» открывает модальное окно выбора формата (dialog, role="dialog")',
      { open: fmt.open, tag: fmt.tag, role: fmt.role, modal: fmt.modal },
    );
    check(
      fmt.labelledby === 'photo-format-title' && fmt.title === 'Формат снимка',
      'у окна формата понятный заголовок «Формат снимка»',
      { title: fmt.title, labelledby: fmt.labelledby },
    );
    check(
      fmt.describedby === 'photo-format-note' &&
        fmt.note.includes('рамк') &&
        fmt.note.includes('композици') &&
        fmt.note.includes('компьютер') &&
        fmt.note.includes('скача') &&
        fmt.note.includes('«Поделиться»') &&
        fmt.note.includes('«Сохранить изображение»'),
      'пояснение говорит: снимок повторяет рамку композиции; на компьютере PNG скачается, на телефоне откроется «Поделиться» → «Сохранить изображение»',
      fmt.note,
    );
    check(
      fmt.groups.join('|') === 'Формат|Снимок',
      'в окне две подписанные группы: «Формат» и «Снимок»',
      fmt.groups,
    );
    check(
      fmt.buttons.length === 6 && fmt.buttons.map((b) => b.ratio).join(',') === PHOTO_FORMAT_IDS.join(','),
      'в окне ровно шесть форматов в порядке: Свободно, 1:1, 4:5, 2:3, 3:4, 16:9',
      fmt.buttons.map((b) => b.ratio),
    );
    check(
      fmt.buttons.map((b) => b.id).join(',') === PHOTO_FORMAT_IDS.map(photoRatioButtonId).join(','),
      'у каждого формата свой id кнопки (photo-ratio-free, photo-ratio-1-1, …)',
      fmt.buttons.map((b) => b.id),
    );
    check(
      fmt.buttons.map((b) => b.text).join('|') ===
        'Свободно как на экране|1:1 квадрат|4:5 портрет|2:3 портрет|3:4 портрет|16:9 альбом',
      'кнопки подписаны: «Свободно» (как на экране), пропорция и слово (квадрат, портрет, альбом)',
      fmt.buttons.map((b) => b.text),
    );
    check(
      fmt.buttons.every((b) => b.tag === 'BUTTON' && b.type === 'button') &&
        fmt.buttons.every((b) => b.ariaLabel.includes(b.label) && b.ariaLabel.includes('формат снимка')),
      'кнопки форматов — настоящие button[type=button] с понятным aria-label о выборе формата снимка',
      fmt.buttons.map((b) => ({ tag: b.tag, label: b.ariaLabel })),
    );
    check(
      fmt.buttons.filter((b) => b.pressed === 'true').map((b) => b.ratio).join(',') === 'free',
      'при свободной рамке по умолчанию выбран формат «Свободно»',
      fmt.buttons.map((b) => `${b.ratio}:${b.pressed}`),
    );
    check(
      fmt.variants.length === 3 &&
        fmt.variants.map((v) => v.variant).join(',') === PHOTO_VARIANT_IDS.join(',') &&
        fmt.variants.map((v) => v.text).join('|') === 'Чистый|С тоном|Учебный',
      'в группе «Снимок» три варианта в порядке: «Чистый», «С тоном», «Учебный»',
      fmt.variants.map((v) => ({ id: v.variant, text: v.text })),
    );
    check(
      fmt.variants.every((v) => v.tag === 'BUTTON' && v.type === 'button' && v.ariaLabel.length > 8) &&
        fmt.variants.filter((v) => v.pressed === 'true').map((v) => v.variant).join(',') === 'clean',
      'по умолчанию выбран «Чистый»; у каждого вида есть aria-label для VoiceOver',
      fmt.variants.map((v) => ({ variant: v.variant, pressed: v.pressed, ariaLabel: v.ariaLabel })),
    );
    check(
      fmt.activeElement === 'photo-ratio-free',
      'первый фокус — на формате из рамки композиции («Свободно»)',
      fmt.activeElement,
    );
    check(
      Math.abs(fmt.buttons[0].glyphAspect - freeArea.aspect) < 0.02,
      'глиф «Свободно» показывает фактические пропорции свободной области своего окна',
      { glyphAspect: fmt.buttons[0].glyphAspect, expected: +freeArea.aspect.toFixed(3), freeArea },
    );
    check(
      fmt.shareCalls === 0 && fmt.buttons.filter((b) => b.visible).length === 6 && fmt.variants.every((v) => v.visible),
      'при открытии окна меню «Поделиться» не вызывается, все шесть форматов и три вида видны',
    );
    checkDialogFits(fmt, PORTRAIT, 'портрет 820×1180');
    checkFormatButtonsHealthy(fmt, 'портрет 820×1180');
    check(
      new Set(fmt.buttons.slice(1).map((b) => b.glyphAspect.toFixed(2))).size === 5,
      'значок-рамка у каждого из пяти фиксированных форматов своей пропорции',
      fmt.buttons.slice(1).map((b) => ({ ratio: b.ratio, aspect: b.glyphAspect })),
    );
    for (const spec of PHOTO_RATIO_SPECS) {
      const b = fmt.buttons.find((item) => item.ratio === spec.id);
      check(
        Boolean(b) &&
          b.ariaLabel.includes(spec.id) &&
          b.ariaLabel.includes(spec.hint) &&
          Math.abs(b.glyphAspect - spec.width / spec.height) < 0.02,
        `кнопка ${spec.id}: пропорция и слово в aria-label, значок имеет выбранную пропорцию`,
        b ? { ariaLabel: b.ariaLabel, glyphAspect: b.glyphAspect, expected: +(spec.width / spec.height).toFixed(3) } : null,
      );
    }
    const freeGlyphAspect = fmt.buttons[0].glyphAspect;

    // Выбор чипов в диалоге — только интерфейс: состояние, история, рамка и кадр не меняются.
    await choosePhotoFormat(page, '2:3');
    let sel = await formatInfo(page);
    check(
      sel.buttons.filter((b) => b.pressed === 'true').map((b) => b.ratio).join(',') === '2:3',
      'клик по «2:3» переключает выбранный формат (aria-pressed только у него)',
      sel.buttons.map((b) => `${b.ratio}:${b.pressed}`),
    );
    check(sel.shareCalls === 0 && sel.activeElement === 'photo-ratio-2-3', 'выбор формата не запускает экспорт и не закрывает окно', sel);
    const stateAfterSelect = await readState(page);
    const rawAfterSelect = await page.evaluate((key) => localStorage.getItem(key), KEY);
    check(
      rawAfterSelect === raw0 && JSON.stringify(stateAfterSelect.composition) === JSON.stringify(DEFAULT_COMPOSITION),
      'выбор формата в диалоге не меняет state.composition и localStorage',
      { composition: stateAfterSelect.composition },
    );
    const overlayAfterSelect = await photoOverlayInfo(page);
    check(
      overlayAfterSelect.hidden === true && overlayAfterSelect.frameCount === 0 && overlayAfterSelect.guideLines === 0,
      'выбор формата в диалоге не рисует рамку/направляющие на экране',
      overlayAfterSelect,
    );
    await choosePhotoVariant(page, 'tonal');
    let selVariant = await formatInfo(page);
    check(
      selVariant.variants.filter((v) => v.pressed === 'true').map((v) => v.variant).join(',') === 'tonal',
      'клик по «С тоном» переключает вид снимка (aria-pressed только у него)',
      selVariant.variants.map((v) => `${v.variant}:${v.pressed}`),
    );
    await choosePhotoVariant(page, 'study');
    selVariant = await formatInfo(page);
    check(
      selVariant.variants.filter((v) => v.pressed === 'true').map((v) => v.variant).join(',') === 'study' &&
        selVariant.shareCalls === 0 &&
        selVariant.open === true,
      'клик по «Учебный» выбирает вид, но не экспортирует и не закрывает окно',
      selVariant.variants.map((v) => `${v.variant}:${v.pressed}`),
    );
    await choosePhotoFormat(page, '4:5');
    const stateAfterChips = await domInfo(page);
    check(
      (await page.evaluate((key) => localStorage.getItem(key), KEY)) === raw0 &&
        stateAfterChips.attrs.undoDisabled === true &&
        stateAfterChips.app.canUndo === 'false',
      'перебор форматов и видов в диалоге не меняет сцену, историю отмены и localStorage',
      { undoDisabled: stateAfterChips.attrs.undoDisabled, canUndo: stateAfterChips.app.canUndo },
    );
    const cmpChips = await diffShots(scene0, await sceneShot(page));
    check(cmpChips.diffPixels === 0, 'под открытым окном формата 3D-кадр не изменился ни на пиксель', cmpChips);

    const shotDialog = await fullShot(page, 'stage6-22-format-dialog.png');
    check(shotDialog.length > 100_000, 'кадр окна выбора формата сохранён как артефакт', {
      bytes: shotDialog.length,
    });

    // Пока окно открыто, стрелки, PageUp/Down, Home/End, Ctrl+Z и колесо не меняют сцену.
    for (const key of ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'PageDown', 'PageUp', 'Home', 'End']) {
      await page.keyboard.press(key);
    }
    await page.keyboard.press('Control+z');
    await page.mouse.move(60, 300);
    await page.mouse.wheel(0, -260);
    await page.waitForTimeout(380);
    const fmtAfterKeys = await formatInfo(page);
    const afterKeys = await domInfo(page);
    check(fmtAfterKeys.open === true && fmtAfterKeys.shareCalls === 0, 'после клавиш и колеса окно формата всё ещё открыто, меню не вызвано');
    check(
      (await page.evaluate((key) => localStorage.getItem(key), KEY)) === raw0 &&
        afterKeys.attrs.undoDisabled === true &&
        afterKeys.app.canUndo === 'false',
      'пока окно формата открыто, стрелки, PageUp/PageDown, Home/End, Ctrl+Z и колесо не меняют сцену, свет и историю',
      { undoDisabled: afterKeys.attrs.undoDisabled },
    );
    const cmpKeys = await diffShots(scene0, await sceneShot(page));
    check(cmpKeys.diffPixels === 0, 'под открытым окном формата после клавиш 3D-кадр не изменился ни на пиксель', cmpKeys);

    // Escape закрывает только окно формата.
    await page.keyboard.press('Escape');
    await page.waitForFunction(() => !document.querySelector('#photo-format').open, null, { timeout: 2000 });
    await page.waitForTimeout(110);
    const afterEsc = await domInfo(page);
    const fmtEsc = await formatInfo(page);
    check(fmtEsc.open === false, 'Escape закрывает окно выбора формата');
    check(
      afterEsc.visible.saveNotice === true &&
        afterEsc.attrs.saveNoticeText === 'Сохранение отменено. Сцена осталась прежней.' &&
        afterEsc.attrs.liveStatus === 'Сохранение отменено. Сцена осталась прежней.',
      'отмена выбора формата сообщает и озвучивает: «Сохранение отменено. Сцена осталась прежней.»',
      { notice: afterEsc.attrs.saveNoticeText, live: afterEsc.attrs.liveStatus },
    );
    check(afterEsc.activeElement === 'photo-save', 'после Escape фокус вернулся на «В Фото»', {
      active: afterEsc.activeElement,
    });
    check(
      (await page.evaluate((key) => localStorage.getItem(key), KEY)) === raw0 &&
        afterEsc.attrs.undoDisabled === true &&
        (await page.evaluate(() => window.__shareCalls.length)) === 0,
      'отмена не изменила сцену, историю и localStorage; системное меню не вызывалось',
    );
    const cmpEsc = await diffShots(scene0, await sceneShot(page));
    check(cmpEsc.diffPixels === 0, 'после отмены окна формата 3D-кадр прежний', cmpEsc);

    // Повторное открытие снова берёт выбор из state.composition.frame («Свободно») и «Чистый».
    await openPhotoFormat(page);
    const fmtSecond = await formatInfo(page);
    check(
      fmtSecond.open === true &&
        fmtSecond.activeElement === 'photo-ratio-free' &&
        fmtSecond.buttons.filter((b) => b.pressed === 'true').map((b) => b.ratio).join(',') === 'free' &&
        fmtSecond.variants.filter((v) => v.pressed === 'true').map((v) => v.variant).join(',') === 'clean',
      'повторное «В Фото» открывает выбор с предвыбором «Свободно» и «Чистый» (выбор в диалоге не запоминается)',
      {
        active: fmtSecond.activeElement,
        formats: fmtSecond.buttons.filter((b) => b.pressed === 'true').map((b) => b.ratio),
        variants: fmtSecond.variants.filter((v) => v.pressed === 'true').map((v) => v.variant),
      },
    );
    await page.locator('#photo-format-cancel').tap();
    await page.waitForFunction(() => !document.querySelector('#photo-format').open, null, { timeout: 2000 });
    await page.waitForTimeout(110);
    const afterCancel = await domInfo(page);
    check(
      afterCancel.activeElement === 'photo-save' &&
        afterCancel.attrs.saveNoticeText === 'Сохранение отменено. Сцена осталась прежней.' &&
        (await page.evaluate(() => window.__shareCalls.length)) === 0,
      'кнопка «Отмена» закрывает выбор формата без экспорта, фокус возвращается на «В Фото»',
      { active: afterCancel.activeElement, notice: afterCancel.attrs.saveNoticeText },
    );

    // Касание затемнённой подложки вне окна — тоже отмена.
    await openPhotoFormat(page);
    await page.touchscreen.tap(12, 12);
    await page.waitForTimeout(160);
    const fmtBackdrop = await formatInfo(page);
    const afterBackdrop = await domInfo(page);
    check(
      fmtBackdrop.open === false &&
        afterBackdrop.activeElement === 'photo-save' &&
        afterBackdrop.attrs.saveNoticeText === 'Сохранение отменено. Сцена осталась прежней.' &&
        (await page.evaluate(() => window.__shareCalls.length)) === 0,
      'касание вне окна формата закрывает его как отмена и возвращает фокус на «В Фото»',
      { open: fmtBackdrop.open, active: afterBackdrop.activeElement, notice: afterBackdrop.attrs.saveNoticeText },
    );

    record(section, 'formatDialog', {
      title: fmt.title,
      note: fmt.note,
      dialog: fmt.dialogRect,
      activeElement: fmt.activeElement,
      freeGlyphAspect,
      buttons: fmt.buttons.map((b) => ({ id: b.id, ratio: b.ratio, text: b.text, ariaLabel: b.ariaLabel, pressed: b.pressed, rect: b.rect, glyphAspect: b.glyphAspect })),
      variants: fmt.variants.map((v) => ({ id: v.id, text: v.text, ariaLabel: v.ariaLabel, pressed: v.pressed, rect: v.rect })),
      cancel: fmt.cancel.rect,
      save: fmt.save.rect,
      artifact: 'stage6-22-format-dialog.png',
      escapeNotice: afterEsc.attrs.saveNoticeText,
      backdropCancelled: fmtBackdrop.open === false,
    });
  });

  /* --- 1б. Предвыбор из не-свободной рамки; выбор в диалоге не трогает экранную рамку --- */
  await withSession(
    {
      viewport: PORTRAIT,
      seed: {
        ...DEFAULT_STATE,
        hasRotated: true,
        composition: { guide: 'thirds', frame: '2:3', silhouette: false },
      },
    },
    async ({ page }) => {
      const raw0 = await page.evaluate((key) => localStorage.getItem(key), KEY);
      const scene0 = await sceneShot(page);
      const overlay0 = await photoOverlayInfo(page);
      check(
        overlay0.hidden === false && overlay0.frame !== null && Math.abs(overlay0.frame.width / overlay0.frame.height - 1572 / 2358) < 0.002,
        'исходно на экране рамка 2:3 и направляющие',
        { frame: overlay0.frame },
      );
      await installShareStub(page, 'resolve');
      await openPhotoFormat(page);
      const fmt = await formatInfo(page);
      check(
        fmt.open === true &&
          fmt.activeElement === 'photo-ratio-2-3' &&
          fmt.buttons.filter((b) => b.pressed === 'true').map((b) => b.ratio).join(',') === '2:3' &&
          fmt.variants.filter((v) => v.pressed === 'true').map((v) => v.variant).join(',') === 'clean',
        'при рамке 2:3 на экране диалог предвыбирает 2:3 (фокус на нём) и «Чистый»',
        { active: fmt.activeElement, pressed: fmt.buttons.filter((b) => b.pressed === 'true').map((b) => b.ratio) },
      );
      // Клик по другому формату в диалоге: меняется только выбор, не экранная рамка/state/история.
      await choosePhotoFormat(page, '4:5');
      await page.waitForTimeout(140);
      const sel = await formatInfo(page);
      const overlay1 = await photoOverlayInfo(page);
      const raw1 = await page.evaluate((key) => localStorage.getItem(key), KEY);
      const state1 = await readState(page);
      check(
        sel.buttons.filter((b) => b.pressed === 'true').map((b) => b.ratio).join(',') === '4:5' && sel.shareCalls === 0,
        'выбор 4:5 в диалоге меняет только aria-pressed (экспорт ещё не запущен)',
        sel.buttons.map((b) => `${b.ratio}:${b.pressed}`),
      );
      check(
        raw1 === raw0 &&
          state1.composition.frame === '2:3' &&
          state1.composition.guide === 'thirds' &&
          JSON.stringify(overlay1.frame) === JSON.stringify(overlay0.frame) &&
          overlay1.guideLines === overlay0.guideLines &&
          overlay1.frameCount === 1,
        'выбор 4:5 в диалоге не меняет state.composition.frame, SVG-рамку 2:3, направляющие, историю и localStorage',
        { stateFrame: state1.composition.frame, before: overlay0.frame, after: overlay1.frame },
      );
      const cmpScene = await diffShots(scene0, await sceneShot(page));
      check(cmpScene.diffPixels === 0, 'выбор другого формата в диалоге не меняет 3D-кадр под ним', cmpScene);

      // Отмена: рамка 2:3 остаётся на месте и после закрытия диалога.
      await page.locator('#photo-format-cancel').tap();
      await page.waitForFunction(() => !document.querySelector('#photo-format').open, null, { timeout: 2000 });
      await page.waitForTimeout(140);
      const overlayAfterCancel = await photoOverlayInfo(page);
      check(
        overlayAfterCancel.hidden === false &&
          JSON.stringify(overlayAfterCancel.frame) === JSON.stringify(overlay0.frame) &&
          overlayAfterCancel.guideLines === overlay0.guideLines,
        'после отмены диалога экранная рамка 2:3 и направляющие не изменились',
        { frame: overlayAfterCancel.frame },
      );

      // Экспорт выбранного в диалоге 4:5 (≠ экранной рамке 2:3): PNG 1888×2360, state по-прежнему 2:3.
      await openPhotoFormat(page);
      const fmtAgain = await formatInfo(page);
      check(
        fmtAgain.activeElement === 'photo-ratio-2-3' && fmtAgain.buttons.filter((b) => b.pressed === 'true').map((b) => b.ratio).join(',') === '2:3',
        'повторное открытие снова предвыбирает рамку с экрана 2:3, а не прошлый выбор в диалоге',
        fmtAgain.buttons.filter((b) => b.pressed === 'true').map((b) => b.ratio),
      );
      const chosen = await shareViaFormat(page, '4:5', 1);
      await waitNoticeShown(page);
      const chosenPng = pngInfo(chosen.buffer);
      const afterExport = await readState(page);
      const overlayAfterExport = await photoOverlayInfo(page);
      check(
        chosenPng.isPng && chosenPng.width === 1888 && chosenPng.height === 2360,
        'выбор 4:5 в диалоге экспортирует PNG выбранного формата 4:5 — 1888×2360',
        chosenPng,
      );
      check(
        afterExport.composition.frame === '2:3' &&
          afterExport.composition.guide === 'thirds' &&
          (await page.evaluate((key) => localStorage.getItem(key), KEY)) === raw0 &&
          JSON.stringify(overlayAfterExport.frame) === JSON.stringify(overlay0.frame),
        'экспорт 4:5 из диалога при экранной рамке 2:3 не меняет composition, рамку и localStorage',
        { frame: afterExport.composition.frame, overlayFrame: overlayAfterExport.frame },
      );
      record(section, 'dialogVsFrame', {
        stateFrame: afterExport.composition.frame,
        exported: '4:5',
        png: chosenPng,
        frameBefore: overlay0.frame,
        frameAfter: overlayAfterExport.frame,
      });
    },
  );

  /* --- 2. Шесть форматов: размеры, содержание, фон, «Свободно» по площади кадра --- */
  await withSession(
    {
      viewport: PORTRAIT,
      seed: {
        ...DEFAULT_STATE,
        hasRotated: true,
        composition: { guide: 'thirds', frame: 'free', silhouette: false },
      },
    },
    async ({ page }) => {
      const raw0 = await page.evaluate((key) => localStorage.getItem(key), KEY);
      const scene0 = await sceneShot(page);
      const overlay0 = await photoOverlayInfo(page);
      const free = overlay0.free;
      check(
        overlay0.hidden === false &&
          free.width >= PORTRAIT.width - 0.5 &&
          free.height >= PORTRAIT.height * 0.6 &&
          free.x >= -0.5 &&
          free.y >= -0.5 &&
          free.right <= PORTRAIT.width + 0.5 &&
          free.bottom <= PORTRAIT.height + 0.5,
        'свободная область занимает всю ширину и большую часть высоты портретного окна (место панели зарезервировано)',
        { free, viewport: PORTRAIT },
      );
      await installShareStub(page, 'resolve');
      const summaries = [];
      let callIndex = 0;
      for (const spec of [{ id: 'free', buttonId: 'photo-ratio-free', artifact: 'stage6-photo-free.png' }, ...PHOTO_RATIO_SPECS]) {
        callIndex += 1;
        await openPhotoFormat(page);
        const fmt = await formatInfo(page);
        check(
          fmt.open === true &&
            fmt.activeElement === 'photo-ratio-free' &&
            fmt.buttons.filter((b) => b.pressed === 'true').map((b) => b.ratio).join(',') === 'free',
          `формат ${spec.id}: окно открыто с предвыбором рамки с экрана («Свободно»), фокус на «Свободно»`,
          { active: fmt.activeElement, pressed: fmt.buttons.filter((b) => b.pressed === 'true').map((b) => b.ratio) },
        );
        const startedAt = Date.now();
        const sharedFile = await shareViaFormat(page, spec.id, callIndex);
        await waitNoticeShown(page);
        await page.waitForTimeout(60);
        const noticeAtShare = await page.evaluate(() => {
          const el = document.getElementById('save-notice');
          return { hidden: el.hidden, text: el.textContent.trim(), opacity: Number(getComputedStyle(el).opacity) };
        });
        // Плашка «Снимок передан» живёт 3.6 с, а разбор PNG ниже тяжёлый: снимок
        // состояния интерфейса делаем сразу, до пиксельных проверок.
        const afterShare = await domInfo(page);
        check(
          noticeAtShare.hidden === false && noticeAtShare.opacity >= 0.99 && noticeAtShare.text === 'Снимок передан. Проверьте «Фото».',
          `формат ${spec.id}: после передачи видна плашка «Снимок передан. Проверьте «Фото».»`,
          noticeAtShare,
        );
        const buffer = sharedFile.buffer;
        ratioBuffers[spec.id] = buffer;
        const png = pngInfo(buffer);
        let dimsOk;
        let dimsDetail;
        if (spec.id === 'free') {
          const expected = expectedFreePngSize(free.width, free.height);
          const idealW = (free.width * 2360) / Math.max(free.width, free.height);
          const idealH = (free.height * 2360) / Math.max(free.width, free.height);
          const aspectErr = Math.abs(png.width / png.height - free.width / free.height);
          // Относительная ошибка пропорции: короткая сторона округлена до
          // чётного (≤1 px), длинная ровно 2360. Граница 1/(короткая−1) — та же,
          // что в freePngSize/тестах photoExport.
          const relativeAspectErr = aspectErr / (free.width / free.height);
          const aspectTolerance = 1 / (Math.min(png.width, png.height) - 1) + 1e-12;
          dimsOk =
            png.isPng &&
            png.width === expected.width &&
            png.height === expected.height &&
            png.width % 2 === 0 &&
            png.height % 2 === 0 &&
            png.width >= 2 &&
            png.height >= 2 &&
            Math.abs(png.width - idealW) <= 1 + 1e-6 &&
            Math.abs(png.height - idealH) <= 1 + 1e-6 &&
            Math.abs(Math.max(png.width, png.height) - 2360) <= 1 &&
            relativeAspectErr <= aspectTolerance;
          dimsDetail = { png, expected, ideal: [idealW, idealH], aspectErr, relativeAspectErr, aspectTolerance, free };
        } else {
          const aspectErr = Math.abs(png.width / png.height - free.width / free.height);
          dimsOk = png.isPng && png.width === spec.width && png.height === spec.height;
          dimsDetail = { png, expected: [spec.width, spec.height], cropFreeAspect: free.width / free.height };
          void aspectErr;
        }
        check(dimsOk, `формат ${spec.id}: PNG ровно ${spec.id === 'free' ? expectedFreePngSize(free.width, free.height).width + '×' + expectedFreePngSize(free.width, free.height).height : spec.width + '×' + spec.height}`, dimsDetail);
        check(png.bitDepth === 8 && png.colorType === 6, `формат ${spec.id}: PNG 8 бит RGBA`, png);
        check(
          sharedFile.meta.count === callIndex &&
            sharedFile.meta.title === 'Студия света' &&
            sharedFile.meta.text === null &&
            sharedFile.meta.fileCount === 1 &&
            sharedFile.meta.type === 'image/png',
          `формат ${spec.id}: в системное меню передан один PNG-файл с заголовком «Студия света»`,
          sharedFile.meta,
        );
        check(photoNamePattern.test(sharedFile.meta.name), `формат ${spec.id}: понятное имя PNG с датой и временем`, sharedFile.meta.name);
        check(
          sharedFile.meta.lastModified >= startedAt - 1000 && sharedFile.meta.lastModified <= Date.now() + 1000,
          `формат ${spec.id}: файл помечен временем снимка`,
          { lastModified: sharedFile.meta.lastModified, startedAt },
        );
        check(
          sharedFile.meta.size === buffer.length && buffer.length > 300_000,
          `формат ${spec.id}: размер файла совпадает с PNG и это полноразмерный снимок`,
          { size: sharedFile.meta.size, bytes: buffer.length },
        );
        const opaque = await opaqueStats(buffer);
        check(
          opaque.nonOpaque === 0 && opaque.width === png.width && opaque.height === png.height,
          `формат ${spec.id}: PNG непрозрачный по всему кадру`,
          opaque,
        );
        check(
          opaque.meanLuma > 100 &&
            opaque.meanLuma < 190 &&
            opaque.sdLuma >= 12 &&
            opaque.minLuma < 110 &&
            opaque.maxLuma > 195 &&
            opaque.maxLuma - opaque.minLuma > 100,
          `формат ${spec.id}: серый фон и объёмный бюст со светотенью (не пустой и не пересвеченный)`,
          opaque,
        );
        const comp = await photoComposition(buffer);
        check(
          comp.subjectPixels > 15_000 && comp.subjectFraction > 0.01 && comp.subjectFraction < 0.85,
          `формат ${spec.id}: бюст занимает заметную часть снимка`,
          { subjectPixels: comp.subjectPixels, subjectFraction: comp.subjectFraction, subjectBbox: comp.subjectBbox },
        );
        const cornerPixel = await pixelAt(buffer, 8, 3.5, 100, 100);
        check(
          lumaOf(cornerPixel.rgba) > 105 && Math.abs(cornerPixel.rgba[0] - cornerPixel.rgba[2]) < 16,
          `формат ${spec.id}: в углу снимка серый фон, а не тёмный интерфейс`,
          cornerPixel,
        );
        const after = afterShare;
        check(
          after.attrs.saveNoticeText === 'Снимок передан. Проверьте «Фото».' &&
            after.attrs.liveStatus === 'Снимок передан. Проверьте «Фото».' &&
            after.visible.saveFallback === false &&
            after.attrs.saveFallbackOpen === false,
          `формат ${spec.id}: после передачи — «Снимок передан. Проверьте «Фото».» (вслух тоже), без окна ошибки`,
          { notice: after.attrs.saveNoticeText, live: after.attrs.liveStatus },
        );
        check(
          after.activeElement === 'photo-save' && after.visible.photoSave === true && after.attrs.photoDisabled === false,
          `формат ${spec.id}: окно формата закрыто, «В Фото» снова доступна и в фокусе`,
          { active: after.activeElement, disabled: after.attrs.photoDisabled },
        );
        check(
          (await page.evaluate((key) => localStorage.getItem(key), KEY)) === raw0 &&
            after.attrs.undoDisabled === true &&
            after.app.canUndo === 'false',
          `формат ${spec.id}: снимок не меняет сцену, историю и localStorage`,
        );
        fs.writeFileSync(path.join(OUT, spec.artifact), buffer);
        metrics.artifacts[spec.artifact] = buffer.length;
        summaries.push({
          id: spec.id,
          dims: [png.width, png.height],
          bytes: buffer.length,
          name: sharedFile.meta.name,
          meanLuma: opaque.meanLuma,
          sdLuma: opaque.sdLuma,
          minLuma: opaque.minLuma,
          maxLuma: opaque.maxLuma,
          subjectWidth: comp.subjectWidth,
          subjectHeight: comp.subjectHeight,
          subjectPixels: comp.subjectPixels,
          subjectFraction: comp.subjectFraction,
          margins: comp.margins,
          artifact: spec.artifact,
        });
      }
      check(
        new Set(summaries.map((item) => item.dims.join('×'))).size === 6,
        'шесть форматов (включая «Свободно») дают шесть разных размеров PNG',
        summaries.map((item) => `${item.id}: ${item.dims.join('×')}`),
      );
      check(
        JSON.stringify(Object.keys(ratioBuffers)) === JSON.stringify(['free', ...PHOTO_RATIO_SPECS.map((spec) => spec.id)]),
        'в одном сеансе сохранены все шесть форматов: Свободно, 1:1, 4:5, 2:3, 3:4, 16:9',
        Object.keys(ratioBuffers),
      );
      check(
        Math.abs(Math.max(...summaries[0].dims) - 2360) <= 1 && summaries[0].dims[1] > summaries[0].dims[0],
        '«Свободно» в портретном окне: длинная сторона ровно 2360 px, пропорции свободной области (портрет)',
        { dims: summaries[0].dims, free },
      );
      const cmpScene = await diffShots(scene0, await sceneShot(page));
      check(cmpScene.diffPixels === 0 && cmpScene.maxDiff === 0, 'после шести снимков 3D-кадр на экране не изменился ни на пиксель', cmpScene);
      const overlayAfter = await photoOverlayInfo(page);
      check(
        overlayAfter.hidden === false && JSON.stringify(overlayAfter.frame) === JSON.stringify(overlay0.frame) && overlayAfter.guideLines === overlay0.guideLines,
        'после шести снимков рамка/направляющие композиции на экране те же',
        { before: overlay0, after: overlayAfter },
      );
      record(section, 'photoRatios', summaries);
    },
  );

  /* --- 3. Открытая панель «Свет» не попадает в снимок и не меняет его --- */
  await withSession({ viewport: PORTRAIT, seed: { ...DEFAULT_STATE, hasRotated: true } }, async ({ page }) => {
    const raw0 = await page.evaluate((key) => localStorage.getItem(key), KEY);
    await installShareStub(page, 'resolve');
    await openPhotoFormat(page);
    const closedShare = await shareViaFormat(page, '4:5', 1);
    await waitNoticeShown(page);
    await page.waitForTimeout(70);
    check(
      pngInfo(closedShare.buffer).width === 1888 && pngInfo(closedShare.buffer).height === 2360,
      'контрольный снимок 4:5 при закрытой панели — 1888×2360',
    );

    await page.locator('#light-trigger').tap();
    await page.waitForSelector('#app[data-panel="open"]');
    await page.waitForTimeout(380);
    const opened = await domInfo(page);
    check(
      opened.visible.panel === true &&
        opened.visible.photoSave === true &&
        !rectsOverlap(opened.rects.photoSave, opened.rects.panel),
      'при открытой панели «Свет» кнопка «В Фото» остаётся видна и не перекрывает панель',
      { photo: opened.rects.photoSave, panel: opened.rects.panel },
    );
    await openPhotoFormat(page);
    const fmtOnPanel = await formatInfo(page);
    check(
      fmtOnPanel.open === true && fmtOnPanel.activeElement === 'photo-ratio-free',
      'над открытой панелью окно формата открывается с предвыбором «Свободно» (рамка с экрана)',
      fmtOnPanel.activeElement,
    );
    const behind = await page.evaluate(() => ({
      panelHidden: document.querySelector('#light-panel').hidden,
      appPanel: document.querySelector('#app').dataset.panel,
    }));
    check(behind.panelHidden === false && behind.appPanel === 'open', 'открытие окна формата не закрывает панель света под ним', behind);
    const openShare = await shareViaFormat(page, '4:5', 2);
    await waitNoticeShown(page);
    await page.waitForTimeout(70);
    const cmpPanel = await diffShots(closedShare.buffer, openShare.buffer);
    check(
      cmpPanel.diffPixels === 0 && cmpPanel.maxDiff === 0,
      'открытая панель «Свет» не попадает в снимок: PNG 4:5 при открытой и закрытой панели попиксельно одинаков (0 отличий)',
      cmpPanel,
    );
    const afterPanel = await domInfo(page);
    check(
      afterPanel.app.panel === 'open' &&
        afterPanel.visible.panel === true &&
        afterPanel.visible.photoSave === true &&
        afterPanel.activeElement === 'photo-save',
      'после снимка с открытой панелью она остаётся открытой, «В Фото» на месте',
      { panel: afterPanel.app.panel, active: afterPanel.activeElement },
    );
    check(
      afterPanel.attrs.saveNoticeText === 'Снимок передан. Проверьте «Фото».' &&
        (await page.evaluate((key) => localStorage.getItem(key), KEY)) === raw0 &&
        afterPanel.attrs.undoDisabled === true &&
        afterPanel.app.canUndo === 'false',
      'снимок при открытой панели не меняет сцену, лампу, историю и localStorage',
    );
    record(section, 'panelOpen', {
      diffPixels: cmpPanel.diffPixels,
      maxDiff: cmpPanel.maxDiff,
      bytes: closedShare.buffer.length,
    });
  });

  /* --- 4. Второй снимок при другом положении лампы: тот же формат и ракурс, другие тени --- */
  await withSession({ viewport: PORTRAIT, seed: { ...DEFAULT_STATE, hasRotated: true } }, async ({ page }) => {
    const raw0 = await page.evaluate((key) => localStorage.getItem(key), KEY);
    const state0 = await readState(page);
    const scene0 = await sceneShot(page);
    await installShareStub(page, 'resolve');
    await openPhotoFormat(page);
    const firstShare = await shareViaFormat(page, '2:3', 1);
    await waitNoticeShown(page);
    await page.waitForTimeout(70);
    const bufferA = firstShare.buffer;
    check(
      pngInfo(bufferA).width === 1572 && pngInfo(bufferA).height === 2358,
      'первый снимок 2:3 — PNG 1572×2358',
      pngInfo(bufferA),
    );
    const cmpWithMain = await diffShots(bufferA, ratioBuffers['2:3']);
    check(
      cmpWithMain.diffPixels === 0 && cmpWithMain.maxDiff === 0,
      'PNG 2:3 из нового сеанса попиксельно совпадает с прежним снимком 2:3 (кадр и кроп детерминированы)',
      cmpWithMain,
    );

    // Лампа управляется в открытой панели «Свет».
    await page.locator('#light-trigger').tap();
    await page.waitForSelector('#app[data-panel="open"]');
    await page.waitForTimeout(380);
    await page.locator('#orbit').focus();
    for (let index = 0; index < 6; index += 1) await page.locator('#orbit').press('ArrowRight');
    const stateLight = await readStateAfterSave(page, 350);
    const rawLight = await page.evaluate((key) => localStorage.getItem(key), KEY);
    check(
      stateLight.azimuth !== state0.azimuth &&
        stateLight.yaw === state0.yaw &&
        stateLight.pitch === state0.pitch &&
        stateLight.zoom === state0.zoom &&
        stateLight.elevation === state0.elevation,
      'перед вторым снимком изменено только положение лампы; ракурс, масштаб и высота прежние',
      { before: state0, after: stateLight },
    );
    const infoLight = await domInfo(page);
    check(infoLight.attrs.undoDisabled === false, 'поворот лампы стал шагом истории — снимок его не добавлял');
    await openPhotoFormat(page);
    const secondShare = await shareViaFormat(page, '2:3', 2);
    await waitNoticeShown(page);
    await page.waitForTimeout(70);
    const bufferB = secondShare.buffer;
    check(
      (await page.evaluate((key) => localStorage.getItem(key), KEY)) === rawLight &&
        (await domInfo(page)).attrs.undoDisabled === false,
      'второй снимок не меняет сцену, положение лампы и историю',
    );
    const pngB = pngInfo(bufferB);
    check(
      pngB.isPng && pngB.width === 1572 && pngB.height === 2358,
      'второй PNG — того же формата 2:3, 1572×2358',
      pngB,
    );
    const diffAB = await diffShots(bufferA, bufferB);
    check(
      diffAB.diffPixels > 50_000 && diffAB.maxDiff >= 20,
      'два снимка 2:3 при разном положении лампы действительно различаются — тени изменились',
      { diffPixels: diffAB.diffPixels, maxDiff: diffAB.maxDiff },
    );
    const compA = await photoComposition(bufferA);
    const compB = await photoComposition(bufferB);
    check(
      Math.abs(compA.subjectWidth - compB.subjectWidth) <= 4 &&
        Math.abs(compA.subjectHeight - compB.subjectHeight) <= 4 &&
        Math.abs(compA.margins.left - compB.margins.left) <= 0.01 &&
        Math.abs(compA.margins.bottom - compB.margins.bottom) <= 0.01,
      'во втором снимке бюст стоит там же и того же размера — кадр и масштаб не сдвинулись',
      {
        first: { w: compA.subjectWidth, h: compA.subjectHeight, margins: compA.margins },
        second: { w: compB.subjectWidth, h: compB.subjectHeight, margins: compB.margins },
      },
    );
    const cmpPose = await compareScenes(scene0, await sceneShot(page), PORTRAIT.width, PORTRAIT.height);
    check(
      silhouetteUnchanged(cmpPose),
      'силуэт и ракурс на экране после смены лампы те же (IoU ≥ 0.999)',
      { iou: cmpPose.alpha.iou, xor: cmpPose.alpha.xor },
    );
    check(
      cmpPose.interior.changedFraction > 0.01,
      'на экране заметная доля освещённой поверхности изменила яркость — свет и тени пересчитаны',
      cmpPose.interior,
    );
    fs.writeFileSync(path.join(OUT, 'stage6-17-export-portrait-other-light.png'), bufferB);
    metrics.artifacts['stage6-17-export-portrait-other-light.png'] = bufferB.length;
    record(section, 'photoOtherLight', {
      firstBytes: bufferA.length,
      secondBytes: bufferB.length,
      dims: [pngB.width, pngB.height],
      sameAsPrevious2x3: cmpWithMain.diffPixels === 0,
      lightA: { azimuth: state0.azimuth, elevation: state0.elevation },
      lightB: { azimuth: stateLight.azimuth, elevation: stateLight.elevation },
      diff: { diffPixels: diffAB.diffPixels, maxDiff: diffAB.maxDiff },
      subjectFirst: { w: compA.subjectWidth, h: compA.subjectHeight, margins: compA.margins },
      subjectSecond: { w: compB.subjectWidth, h: compB.subjectHeight, margins: compB.margins },
      silhouetteXor: cmpPose.alpha.xor,
      silhouetteCoreXor: cmpPose.alpha.coreXor,
      artifact: 'stage6-17-export-portrait-other-light.png',
    });
  });

  /* --- 5. Компьютер: «В Фото» сразу скачивает PNG, даже если share API есть --- */
  await withSession({ viewport: PORTRAIT, desktop: true, seed: { ...DEFAULT_STATE, hasRotated: true } }, async ({ page }) => {
    const raw0 = await page.evaluate((key) => localStorage.getItem(key), KEY);
    const scene0 = await sceneShot(page);
    const info0 = await domInfo(page);
    // Стаб системного меню установлен намеренно: компьютер обязан скачать файл сам.
    await installShareStub(page, 'resolve');
    await page.locator('#photo-save').click();
    await page.waitForFunction(() => document.querySelector('#photo-format').open === true, null, { timeout: 5000 });
    await page.waitForTimeout(90);
    const fmt = await formatInfo(page);
    check(fmt.open === true && fmt.activeElement === 'photo-ratio-free' && fmt.shareCalls === 0, 'компьютер: окно формата открыто, фокус на «Свободно», share ещё не вызван', fmt.activeElement);
    const downloadPromise = page.waitForEvent('download', { timeout: 30000 });
    await choosePhotoFormat(page, '2:3');
    await page.locator('#photo-format-save').click();
    const download = await downloadPromise;
    const savedPath = path.join(OUT, 'stage6-photo-desktop-2-3.png');
    await download.saveAs(savedPath);
    metrics.artifacts['stage6-photo-desktop-2-3.png'] = fs.statSync(savedPath).size;
    const downloaded = fs.readFileSync(savedPath);
    const png = pngInfo(downloaded);
    check(
      png.isPng && png.width === 1572 && png.height === 2358 && photoNamePattern.test(download.suggestedFilename()),
      'компьютер: «Сохранить PNG» сразу скачивает файл 2:3 — 1572×2358 с понятным именем',
      { png, name: download.suggestedFilename() },
    );
    await waitNoticeShown(page);
    const notice = await page.evaluate(() => {
      const el = document.getElementById('save-notice');
      return { hidden: el.hidden, text: el.textContent.trim(), opacity: Number(getComputedStyle(el).opacity) };
    });
    await page.waitForTimeout(90);
    const after = await domInfo(page);
    check(
      notice.hidden === false && notice.opacity >= 0.99 && notice.text === 'Снимок сохраняется в «Загрузки».' && after.attrs.liveStatus === 'Снимок сохраняется в «Загрузки».',
      'компьютер: показана и озвучена плашка «Снимок сохраняется в «Загрузки».»',
      { notice, live: after.attrs.liveStatus },
    );
    check(
      after.attrs.saveFallbackOpen === false &&
        after.visible.saveFallback === false &&
        (await page.evaluate(() => window.__shareCalls.length)) === 0 &&
        after.activeElement === 'photo-save',
      'компьютер: системное меню не вызывалось, окна ошибки нет, фокус вернулся на «В Фото»',
      { fallback: after.attrs.saveFallbackOpen, shareCalls: after.attrs.shareCalls, active: after.activeElement },
    );
    const opaque = await opaqueStats(downloaded);
    check(opaque.nonOpaque === 0 && opaque.sdLuma >= 12 && opaque.maxLuma > 195, 'компьютер: скачанный PNG непрозрачный, с фоном и объёмной моделью', opaque);
    check(
      (await page.evaluate((key) => localStorage.getItem(key), KEY)) === raw0 &&
        after.attrs.undoDisabled === info0.attrs.undoDisabled &&
        after.app.canUndo === 'false',
      'компьютер: скачивание не меняет сцену, историю и localStorage',
    );
    const cmpScene = await diffShots(scene0, await sceneShot(page));
    check(cmpScene.diffPixels === 0 && cmpScene.maxDiff === 0, 'компьютер: после скачивания 3D-кадр не изменился', cmpScene);

    // Второй формат на компьютере — «Свободно»: размер следует свободной области окна.
    const freeArea = await visibleFreeArea(page);
    const freeW = freeArea.usableWidth;
    const freeH = freeArea.usableHeight;
    const expectedFree = expectedFreePngSize(freeW, freeH);
    await page.locator('#photo-save').click();
    await page.waitForFunction(() => document.querySelector('#photo-format').open === true, null, { timeout: 5000 });
    await page.waitForTimeout(90);
    const freeDownloadPromise = page.waitForEvent('download', { timeout: 30000 });
    await page.locator('#photo-format-save').click();
    const freeDownload = await freeDownloadPromise;
    const freePath = path.join(OUT, 'stage6-photo-desktop-free.png');
    await freeDownload.saveAs(freePath);
    metrics.artifacts['stage6-photo-desktop-free.png'] = fs.statSync(freePath).size;
    const freeBuffer = fs.readFileSync(freePath);
    const freePng = pngInfo(freeBuffer);
    check(
      freePng.isPng &&
        freePng.width === expectedFree.width &&
        freePng.height === expectedFree.height &&
        freePng.width % 2 === 0 &&
        freePng.height % 2 === 0 &&
        Math.abs(Math.max(freePng.width, freePng.height) - 2360) <= 1,
      `компьютер: «Свободно» скачивает PNG по пропорции свободной области — ${expectedFree.width}×${expectedFree.height}`,
      { freePng, expectedFree, free: [freeW, freeH] },
    );
    await waitNoticeShown(page);
    const afterFree = await domInfo(page);
    check(
      afterFree.attrs.saveFallbackOpen === false &&
        (await page.evaluate(() => window.__shareCalls.length)) === 0 &&
        afterFree.activeElement === 'photo-save' &&
        (await page.evaluate((key) => localStorage.getItem(key), KEY)) === raw0,
      'компьютер: «Свободно» тоже скачивается напрямую, без меню и без окна ошибки',
      { active: afterFree.activeElement },
    );
    const compFree = await photoComposition(freeBuffer);
    check(compFree.subjectPixels > 15_000, 'компьютер: в PNG «Свободно» есть модель и фон', { subjectPixels: compFree.subjectPixels });
    record(section, 'desktopDownload', {
      png,
      freePng,
      expectedFree,
      opaque,
      shareCalls: 0,
      artifacts: ['stage6-photo-desktop-2-3.png', 'stage6-photo-desktop-free.png'],
    });
  });

  /* --- 6. Сенсор без системного меню: сразу скачивание, без окна ошибки --- */
  await withSession({ viewport: PORTRAIT, seed: { ...DEFAULT_STATE, hasRotated: true } }, async ({ page }) => {
    const raw0 = await page.evaluate((key) => localStorage.getItem(key), KEY);
    const scene0 = await sceneShot(page);
    await installShareStub(page, 'none');
    await openPhotoFormat(page);
    await choosePhotoFormat(page, '1:1');
    const downloadPromise = page.waitForEvent('download', { timeout: 15000 });
    await page.locator('#photo-format-save').tap();
    const download = await downloadPromise;
    const savePath = path.join(OUT, 'stage6-photo-touch-noshare-1x1.png');
    await download.saveAs(savePath);
    metrics.artifacts['stage6-photo-touch-noshare-1x1.png'] = fs.statSync(savePath).size;
    await waitNoticeShown(page);
    await page.waitForTimeout(100);
    const downloaded = fs.readFileSync(savePath);
    const png = pngInfo(downloaded);
    const after = await domInfo(page);
    check(
      png.isPng && png.width === 2360 && png.height === 2360 && photoNamePattern.test(download.suggestedFilename()),
      'сенсор без системного меню: PNG 1:1 2360×2360 сразу скачивается с понятным именем',
      { png, name: download.suggestedFilename() },
    );
    check(
      after.attrs.saveFallbackOpen === false &&
        after.visible.saveFallback === false &&
        (await page.evaluate(() => window.__shareCalls.length)) === 0,
      'неподдерживаемое системное меню не открывает окно ошибки и не вызывает share',
      { fallbackOpen: after.attrs.saveFallbackOpen, shareCalls: await page.evaluate(() => window.__shareCalls.length) },
    );
    check(
      after.visible.saveNotice === true &&
        after.attrs.saveNoticeText === 'Снимок сохраняется в «Загрузки».' &&
        after.attrs.liveStatus === 'Снимок сохраняется в «Загрузки».' &&
        after.activeElement === 'photo-save',
      'сенсор без меню: короткая плашка о скачивании, фокус на «В Фото»',
      { notice: after.attrs.saveNoticeText, active: after.activeElement },
    );
    check(
      (await page.evaluate((key) => localStorage.getItem(key), KEY)) === raw0 &&
        after.attrs.undoDisabled === true &&
        (await diffShots(scene0, await sceneShot(page))).diffPixels === 0,
      'скачивание на сенсоре не меняет сцену, историю и localStorage',
    );
    record(section, 'touchNoShare', { png, fallbackOpened: false, shareCalls: 0 });
  });

  /* --- 7. Отказ доступа: запасное окно «Файлы», затем повторный снимок --- */
  await withSession({ viewport: PORTRAIT, seed: { ...DEFAULT_STATE, hasRotated: true } }, async ({ page }) => {
    const raw0 = await page.evaluate((key) => localStorage.getItem(key), KEY);
    const scene0 = await sceneShot(page);
    const info0 = await domInfo(page);
    await installShareStub(page, 'denied');
    await openPhotoFormat(page);
    await choosePhotoFormat(page, '4:5');
    await page.locator('#photo-format-save').tap();
    await page.waitForFunction(() => document.querySelector('#save-fallback').open, null, { timeout: 12000 });
    await page.waitForTimeout(90);
    const fmtAfter = await formatInfo(page);
    const info = await domInfo(page);
    check(fmtAfter.open === false, 'при отказе доступа окно формата закрывается перед запасным окном «Файлы»', {
      formatOpen: fmtAfter.open,
    });
    check(info.attrs.saveFallbackOpen === true && info.visible.saveFallback === true, 'при отказе доступа открывается окно запасного сохранения');
    check(info.attrs.saveFallbackRole === 'alertdialog', 'запасное окно — alertdialog для VoiceOver', {
      role: info.attrs.saveFallbackRole,
    });
    check(
      info.attrs.saveFallbackLabelledby === 'save-fallback-title' && info.attrs.saveFallbackTitle === 'Не удалось сохранить в «Фото»',
      'у окна запасного сохранения понятный заголовок',
      info.attrs.saveFallbackTitle,
    );
    check(
      info.attrs.saveFallbackText.includes('Доступ к «Фото» не разрешён') &&
        info.attrs.saveFallbackText.includes('Сцена осталась на месте') &&
        info.attrs.saveFallbackText.includes('«Файлы»') &&
        info.attrs.saveFallbackText.includes('PNG'),
      'окно объясняет причину отказа, успокаивает о сцене и предлагает PNG в «Файлы»',
      info.attrs.saveFallbackText,
    );
    check(
      info.attrs.saveHintHidden === false &&
        info.attrs.saveHintText.includes('Настройк') &&
        info.attrs.saveHintText.includes('Safari') &&
        info.attrs.saveHintText.includes('«Фото»') &&
        info.attrs.saveHintText.includes('«Файлы»'),
      'при отказе доступа подсказка говорит проверить разрешение в Настройках iPad или сохранить в «Файлы»',
      info.attrs.saveHintText,
    );
    check(
      info.attrs.saveFilesText === 'Сохранить в «Файлы»' && info.attrs.saveFallbackCloseText === 'Закрыть',
      'в окне две понятные кнопки: «Сохранить в «Файлы»» и «Закрыть»',
    );
    check(
      info.activeElement === 'save-to-files' &&
        (await page.evaluate(() => window.__shareCalls.length)) === 1 &&
        info.visible.saveNotice === false,
      'фокус на главном действии — «Сохранить в «Файлы»»; share вызван один раз, ложного успеха нет',
      { active: info.activeElement, shareCalls: await page.evaluate(() => window.__shareCalls.length) },
    );
    check(info.attrs.liveStatus === info.attrs.saveFallbackText, 'VoiceOver слышит объяснение и вариант с «Файлами»', { live: info.attrs.liveStatus });
    const dialog = info.rects.saveFallback;
    check(
      dialog.width > 300 && dialog.width <= 560.5 && dialog.left >= 0 && dialog.right <= PORTRAIT.width + 0.5 && dialog.top >= 0 && dialog.bottom <= PORTRAIT.height + 0.5,
      'окно сохранения целиком на экране, не шире 560 px',
      dialog,
    );
    check(
      info.rects.saveToFiles.width >= 44 && info.rects.saveToFiles.height >= 44 && info.rects.saveFallbackClose.width >= 44 && info.rects.saveFallbackClose.height >= 44,
      'кнопки окна — крупные зоны нажатия',
      { files: info.rects.saveToFiles, close: info.rects.saveFallbackClose },
    );
    check(
      (await page.evaluate((key) => localStorage.getItem(key), KEY)) === raw0 && info.attrs.undoDisabled === info0.attrs.undoDisabled,
      'открытое окно не меняет сцену, историю и localStorage',
    );
    const cmpSceneDialog = await diffShots(scene0, await sceneShot(page));
    check(cmpSceneDialog.diffPixels === 0 && cmpSceneDialog.maxDiff === 0, 'под окном остался тот же 3D-кадр — сцена сохранена', cmpSceneDialog);
    const fallbackShot = await fullShot(page, 'stage6-18-fallback-files.png');
    check(fallbackShot.length > 100_000, 'кадр запасного окна сохранён как артефакт', { bytes: fallbackShot.length });

    const downloadPromise = page.waitForEvent('download', { timeout: 10000 });
    await page.locator('#save-to-files').tap();
    const download = await downloadPromise;
    const noticeAfterFiles = await page.evaluate(() => {
      const el = document.getElementById('save-notice');
      return { hidden: el.hidden, text: el.textContent.trim(), opacity: Number(getComputedStyle(el).opacity) };
    });
    check(
      noticeAfterFiles.hidden === false && noticeAfterFiles.opacity >= 0.99 && noticeAfterFiles.text === 'Снимок сохраняется в «Файлы».',
      'сразу после запуска записи видна плашка «Снимок сохраняется в «Файлы».»',
      noticeAfterFiles,
    );
    const savePath = path.join(OUT, 'stage6-export-files.png');
    await download.saveAs(savePath);
    const downloaded = fs.readFileSync(savePath);
    const downloadedInfo = pngInfo(downloaded);
    check(photoNamePattern.test(download.suggestedFilename()), '«Файлы» получают PNG с понятным именем', download.suggestedFilename());
    check(
      downloadedInfo.isPng && downloadedInfo.width === 1888 && downloadedInfo.height === 2360,
      'файл для «Файлов» — PNG формата 4:5, 1888×2360',
      downloadedInfo,
    );
    const cmpDownload = await diffShots(downloaded, ratioBuffers['4:5']);
    check(
      cmpDownload.diffPixels === 0 && cmpDownload.maxDiff === 0,
      'PNG для «Файлов» попиксельно совпадает с чистым снимком «В Фото» того же формата 4:5',
      cmpDownload,
    );
    metrics.artifacts['stage6-export-files.png'] = downloaded.length;
    await page.waitForTimeout(300);
    const afterFiles = await domInfo(page);
    check(afterFiles.attrs.saveFallbackOpen === false && afterFiles.visible.saveFallback === false, 'после запуска записи окно закрывается');
    check(afterFiles.attrs.saveNoticeText === 'Снимок сохраняется в «Файлы».', 'показано сообщение о сохранении в «Файлы» (не в «Фото»)', {
      notice: afterFiles.attrs.saveNoticeText,
    });
    check(afterFiles.activeElement === 'photo-save', 'после закрытия окна фокус вернулся на «В Фото»', { active: afterFiles.activeElement });
    check(
      (await page.evaluate((key) => localStorage.getItem(key), KEY)) === raw0 && afterFiles.attrs.undoDisabled === info0.attrs.undoDisabled,
      'запись в «Файлы» не меняет сцену и историю',
    );
    const cmpAfterFiles = await diffShots(scene0, await sceneShot(page));
    check(cmpAfterFiles.diffPixels === 0, 'после запасного сохранения 3D-кадр не изменился', cmpAfterFiles);

    // После запасного пути «В Фото» снова работает и предвыбирает рамку с экрана.
    await installShareStub(page, 'resolve');
    await openPhotoFormat(page);
    const retryFmt = await formatInfo(page);
    check(
      retryFmt.open === true && retryFmt.activeElement === 'photo-ratio-free' && retryFmt.shareCalls === 0,
      'после «Файлов» повторное «В Фото» снова показывает выбор с фокусом на «Свободно»',
      { open: retryFmt.open, active: retryFmt.activeElement, shareCalls: retryFmt.shareCalls },
    );
    const retryShare = await shareViaFormat(page, '2:3', 1);
    await waitNoticeShown(page);
    await page.waitForTimeout(70);
    const retry = await domInfo(page);
    check(
      pngInfo(retryShare.buffer).width === 1572 &&
        pngInfo(retryShare.buffer).height === 2358 &&
        retry.attrs.saveFallbackOpen === false &&
        retry.attrs.saveNoticeText === 'Снимок передан. Проверьте «Фото».' &&
        retry.activeElement === 'photo-save',
      'после «Файлов» повторный снимок 2:3 снова передаётся в меню «Поделиться»',
      { dims: pngInfo(retryShare.buffer), notice: retry.attrs.saveNoticeText },
    );

    record(section, 'filesFallback', {
      dialog,
      file: { name: download.suggestedFilename(), bytes: downloaded.length, png: downloadedInfo },
      matchesPhotoExport4x5: cmpDownload.diffPixels === 0,
      artifact: 'stage6-18-fallback-files.png',
      formatClosedBeforeFallback: fmtAfter.open === false,
    });
  });

  /* --- 8. Отмена меню, синхронный сбой и восстановление после них --- */
  await withSession({ viewport: PORTRAIT, seed: { ...DEFAULT_STATE, hasRotated: true } }, async ({ page }) => {
    const raw0 = await page.evaluate((key) => localStorage.getItem(key), KEY);
    const scene0 = await sceneShot(page);
    const info0 = await domInfo(page);

    await installShareStub(page, 'abort');
    await openPhotoFormat(page);
    const abortedShare = await shareViaFormat(page, '3:4', 1);
    await waitNoticeShown(page);
    await page.waitForTimeout(70);
    const aborted = await domInfo(page);
    check(
      pngInfo(abortedShare.buffer).width === 1770 && pngInfo(abortedShare.buffer).height === 2360 && aborted.attrs.saveFallbackOpen === false,
      'закрытое пользователем меню — не ошибка: окно «Файлы» не открывается, PNG был формата 3:4 1770×2360',
      { notice: aborted.attrs.saveNoticeText, dialog: aborted.attrs.saveFallbackOpen, png: pngInfo(abortedShare.buffer) },
    );
    check(
      aborted.attrs.saveNoticeText === 'Сохранение отменено. Сцена осталась прежней.' &&
        aborted.attrs.liveStatus === 'Сохранение отменено. Сцена осталась прежней.' &&
        (await page.evaluate((key) => localStorage.getItem(key), KEY)) === raw0 &&
        aborted.activeElement === 'photo-save',
      'отмена меню озвучена, сцена, свет и история не изменились, фокус на «В Фото»',
      { live: aborted.attrs.liveStatus, active: aborted.activeElement },
    );
    const cmpAbortScene = await diffShots(scene0, await sceneShot(page));
    check(cmpAbortScene.diffPixels === 0, 'после отмены меню 3D-кадр прежний', cmpAbortScene);

    // Панель света открыта; синхронный сбой системного меню не должен сломать её и Escape.
    await page.locator('#light-trigger').tap();
    await page.waitForSelector('#app[data-panel="open"]');
    await page.waitForTimeout(360);
    const panelBefore = await domInfo(page);
    check(panelBefore.visible.panel === true && panelBefore.visible.photoSave === true, 'перед сбоем панель света и «В Фото» открыты');
    await installShareStub(page, 'throw');
    await openPhotoFormat(page);
    await choosePhotoFormat(page, '1:1');
    await page.locator('#photo-format-save').tap();
    await page.waitForFunction(() => document.querySelector('#save-fallback').open, null, { timeout: 8000 });
    await page.waitForTimeout(90);
    const failed = await domInfo(page);
    check(
      failed.attrs.saveFallbackText.includes('не получилось') &&
        failed.attrs.saveFallbackText.includes('Сцена осталась на месте') &&
        failed.attrs.saveFallbackText.includes('«Файлы»') &&
        failed.attrs.saveHintHidden === true,
      'при синхронном сбое окно говорит, что не получилось, и предлагает «Файлы»',
      failed.attrs.saveFallbackText,
    );
    check(
      failed.app.panel === 'open' && failed.visible.panel === true && failed.visible.photoSave === true && failed.activeElement === 'save-to-files',
      'сбой сохранения не закрывает панель света и не прячет кнопки; фокус в окне «Файлы»',
      { panel: failed.app.panel, active: failed.activeElement },
    );
    await page.keyboard.press('Escape');
    await page.waitForFunction(() => !document.querySelector('#save-fallback').open, null, { timeout: 2000 });
    await page.waitForTimeout(120);
    const afterEscape = await domInfo(page);
    check(afterEscape.app.panel === 'open' && afterEscape.visible.panel === true, 'Escape закрывает только окно сохранения, а не панель света под ним', {
      panel: afterEscape.app.panel,
    });
    check(afterEscape.activeElement === 'photo-save', 'после Escape фокус возвращается на «В Фото»', { active: afterEscape.activeElement });
    check(
      afterEscape.attrs.undoDisabled === info0.attrs.undoDisabled && (await page.evaluate((key) => localStorage.getItem(key), KEY)) === raw0,
      'сбой и Escape не изменили историю, лампу и localStorage',
    );
    const cmpFailedScene = await diffShots(scene0, await sceneShot(page));
    check(cmpFailedScene.diffPixels === 0, 'после сбоя и Escape 3D-кадр остался прежним', cmpFailedScene);

    // После сбоя состояние не «залипло»: следующий снимок снова работает.
    await installShareStub(page, 'resolve');
    await openPhotoFormat(page);
    const recovered = await shareViaFormat(page, '2:3', 1);
    await waitNoticeShown(page);
    await page.waitForTimeout(100);
    const afterRecover = await domInfo(page);
    check(
      pngInfo(recovered.buffer).width === 1572 &&
        pngInfo(recovered.buffer).height === 2358 &&
        afterRecover.attrs.saveFallbackOpen === false &&
        afterRecover.attrs.saveNoticeText === 'Снимок передан. Проверьте «Фото».' &&
        afterRecover.activeElement === 'photo-save',
      'после синхронного сбоя следующий снимок снова передаётся (photoBusy сброшен)',
      { png: pngInfo(recovered.buffer), notice: afterRecover.attrs.saveNoticeText, active: afterRecover.activeElement },
    );
    check(
      (await page.evaluate((key) => localStorage.getItem(key), KEY)) === raw0 && afterRecover.app.panel === 'open',
      'восстановление после сбоя не меняет сцену и оставляет панель открытой',
    );

    record(section, 'errors', {
      denied: { formatClosedBeforeFallback: true, shareCalls: 1 },
      abortedNotice: aborted.attrs.saveNoticeText,
      abortedPngDims: pngInfo(abortedShare.buffer),
      failed: { text: failed.attrs.saveFallbackText, panelStayedOpenAfterEscape: afterEscape.app.panel === 'open' },
      recoveredDims: pngInfo(recovered.buffer),
    });
  });

  /* --- 9. Альбом, узкое окно и крупный текст: рамка и PNG следуют экранной композиции --- */
  await withSession({ viewport: LANDSCAPE, seed: { ...DEFAULT_STATE, hasRotated: true } }, async ({ page }) => {
    const raw0 = await page.evaluate((key) => localStorage.getItem(key), KEY);
    await page.locator('#light-trigger').tap();
    await page.waitForSelector('#app[data-panel="open"]');
    await page.waitForTimeout(380);
    const open = await domInfo(page);
    check(
      open.visible.panel === true &&
        open.visible.photoSave === true &&
        !rectsOverlap(open.rects.photoSave, open.rects.panel) &&
        open.rects.panel.top >= open.rects.photoSave.bottom,
      'альбом: боковая панель начинается ниже «В Фото» и не перекрывает её',
      { photo: open.rects.photoSave, panel: open.rects.panel },
    );
    await installShareStub(page, 'resolve');
    await openPhotoFormat(page);
    const fmt = await formatInfo(page);
    checkDialogFits(fmt, LANDSCAPE, 'альбом 1180×820');
    checkFormatButtonsHealthy(fmt, 'альбом 1180×820');
    check(
      fmt.activeElement === 'photo-ratio-free',
      'альбом: первый фокус — на «Свободно» (рамка с экрана), а не на 16:9',
      fmt.activeElement,
    );
    const panelBehind = await page.evaluate(() => document.querySelector('#app').dataset.panel);
    check(panelBehind === 'open', 'альбом: при открытии окна формата панель света остаётся открытой', { panel: panelBehind });
    const pageShotLandscape = await fullShot(page, 'stage6-23-format-dialog-landscape.png');
    check(pageShotLandscape.length > 100_000, 'альбом: кадр окна формата сохранён', { bytes: pageShotLandscape.length });
    const sharedFile = await shareViaFormat(page, '16:9', 1);
    await waitNoticeShown(page);
    await page.waitForTimeout(70);
    const png = pngInfo(sharedFile.buffer);
    check(png.isPng && png.width === 2368 && png.height === 1332, 'альбом: формат 16:9 даёт PNG 2368×1332', png);
    const opaque = await opaqueStats(sharedFile.buffer);
    check(opaque.nonOpaque === 0 && opaque.minLuma < 110 && opaque.maxLuma > 195, 'альбом: PNG 16:9 непрозрачный, с бюстом и светотенью', opaque);
    const cmp = await diffShots(sharedFile.buffer, ratioBuffers['16:9']);
    check(
      cmp.diffPixels > 50_000,
      'альбом 1180×820 и портрет 820×1180 дают разные PNG 16:9: кроп следует за экранной композицией, а не центрирует бюст',
      { diffPixels: cmp.diffPixels, maxDiff: cmp.maxDiff },
    );
    const after = await domInfo(page);
    check(
      after.app.panel === 'open' &&
        after.visible.panel === true &&
        after.attrs.saveNoticeText === 'Снимок передан. Проверьте «Фото».' &&
        after.activeElement === 'photo-save',
      'альбом: панель осталась открыта после снимка, «В Фото» в фокусе, сообщение об успехе',
      { panel: after.app.panel, notice: after.attrs.saveNoticeText, active: after.activeElement },
    );
    check(
      (await page.evaluate((key) => localStorage.getItem(key), KEY)) === raw0 && after.attrs.undoDisabled === true && after.app.canUndo === 'false',
      'альбом: снимок 16:9 не меняет сцену, историю и localStorage',
    );
    fs.writeFileSync(path.join(OUT, 'stage6-20-export-landscape.png'), sharedFile.buffer);
    metrics.artifacts['stage6-20-export-landscape.png'] = sharedFile.buffer.length;
    record(section, 'landscape', {
      file: { name: sharedFile.meta.name, bytes: sharedFile.meta.size, png },
      opaque,
      differsFromPortrait: cmp.diffPixels,
      dialog: fmt.dialogRect,
      dialogArtifact: 'stage6-23-format-dialog-landscape.png',
      artifact: 'stage6-20-export-landscape.png',
    });
  });

  await withSession({ viewport: NARROW, seed: { ...DEFAULT_STATE, hasRotated: true } }, async ({ page }) => {
    const raw0 = await page.evaluate((key) => localStorage.getItem(key), KEY);
    await installShareStub(page, 'resolve');
    await openPhotoFormat(page);
    const fmt = await formatInfo(page);
    checkDialogFits(fmt, NARROW, 'узкое окно 540×900');
    checkFormatButtonsHealthy(fmt, 'узкое окно 540×900');
    check(fmt.activeElement === 'photo-ratio-free', 'узкое окно 540×900: первый фокус — на «Свободно»', fmt.activeElement);
    check(
      fmt.buttons.every((b) => b.rect.top >= fmt.dialogRect.top && b.rect.bottom <= fmt.dialogRect.bottom) &&
        fmt.variants.every((v) => v.rect.top >= fmt.dialogRect.top && v.rect.bottom <= fmt.dialogRect.bottom),
      'узкое окно 540×900: все шесть форматов и три вида снимка в пределах окна без прокрутки',
      { buttons: fmt.buttons.map((b) => b.rect), variants: fmt.variants.map((v) => v.rect), dialog: fmt.dialogRect },
    );
    const sharedFile = await shareViaFormat(page, '4:5', 1);
    await waitNoticeShown(page);
    await page.waitForTimeout(70);
    const png = pngInfo(sharedFile.buffer);
    check(png.isPng && png.width === 1888 && png.height === 2360, 'узкое окно: формат 4:5 даёт PNG 1888×2360', png);
    const opaque = await opaqueStats(sharedFile.buffer);
    check(opaque.nonOpaque === 0 && opaque.minLuma < 110 && opaque.maxLuma > 195, 'узкое окно: PNG 4:5 непрозрачный, с бюстом и светотенью', opaque);
    const cmp = await diffShots(sharedFile.buffer, ratioBuffers['4:5']);
    check(
      cmp.diffPixels > 50_000,
      'узкое окно 540×900 даёт другой PNG 4:5, чем портрет 820×1180: снимок следует за свободной областью своего окна',
      { diffPixels: cmp.diffPixels, maxDiff: cmp.maxDiff },
    );
    check(
      (await page.evaluate((key) => localStorage.getItem(key), KEY)) === raw0 && (await domInfo(page)).attrs.undoDisabled === true,
      'узкое окно: снимок не меняет сцену и историю',
    );
    fs.writeFileSync(path.join(OUT, 'stage6-21-export-narrow.png'), sharedFile.buffer);
    metrics.artifacts['stage6-21-export-narrow.png'] = sharedFile.buffer.length;

    // Тот же узкий экран с текстом 200%: окно умещается, кнопки доступны, подписи целы.
    await applyLargeText(page);
    await page.waitForTimeout(140);
    await openPhotoFormat(page);
    await page.waitForTimeout(100);
    const fmt2 = await formatInfo(page);
    checkDialogFits(fmt2, NARROW, 'узкое окно 540×900, текст 200%');
    checkFormatButtonsHealthy(fmt2, 'узкое окно 540×900, текст 200%');
    check(
      fmt2.buttons.every((b) => b.rect.left >= fmt2.dialogRect.left - 0.5 && b.rect.right <= fmt2.dialogRect.right + 0.5) &&
        fmt2.variants.every((v) => v.rect.left >= fmt2.dialogRect.left - 0.5 && v.rect.right <= fmt2.dialogRect.right + 0.5),
      'узкое окно 540×900, текст 200%: кнопки форматов и видов не выходят за окно по ширине',
      { buttons: fmt2.buttons.map((b) => ({ ratio: b.ratio, rect: b.rect })), variants: fmt2.variants.map((v) => ({ variant: v.variant, rect: v.rect })) },
    );
    check(
      fmt2.cancel.rect.right <= fmt2.dialogRect.right + 0.5 &&
        fmt2.cancel.rect.left >= fmt2.dialogRect.left - 0.5 &&
        fmt2.save.rect.right <= fmt2.dialogRect.right + 0.5 &&
        fmt2.save.rect.left >= fmt2.dialogRect.left - 0.5,
      'узкое окно 540×900, текст 200%: «Отмена» и «Сохранить PNG» внутри окна',
      { cancel: fmt2.cancel.rect, save: fmt2.save.rect, dialog: fmt2.dialogRect },
    );
    const shotNarrowLarge = await fullShot(page, 'stage6-23-format-dialog-narrow-text200.png');
    check(shotNarrowLarge.length > 100_000, 'узкое окно с текстом 200%: кадр окна формата сохранён', { bytes: shotNarrowLarge.length });
    await page.keyboard.press('Escape');
    await page.waitForFunction(() => !document.querySelector('#photo-format').open, null, { timeout: 2000 });
    await page.waitForTimeout(100);
    const afterNarrow = await domInfo(page);
    check(
      (await page.evaluate(() => window.__shareCalls.length)) === 1 &&
        afterNarrow.activeElement === 'photo-save' &&
        afterNarrow.attrs.saveNoticeText === 'Сохранение отменено. Сцена осталась прежней.',
      'узкое окно, текст 200%: Escape закрывает окно формата без лишнего вызова меню',
      { active: afterNarrow.activeElement, notice: afterNarrow.attrs.saveNoticeText },
    );
    record(section, 'narrow', {
      file: { name: sharedFile.meta.name, bytes: sharedFile.meta.size, png },
      opaque,
      differsFromPortrait: cmp.diffPixels,
      dialog: fmt.dialogRect,
      dialogText200: fmt2.dialogRect,
      dialogText200Scroll: fmt2.scroll,
      artifact: 'stage6-21-export-narrow.png',
      artifactText200: 'stage6-23-format-dialog-narrow-text200.png',
    });
  });

  await withSession({ viewport: PORTRAIT, seed: { ...DEFAULT_STATE, hasRotated: true } }, async ({ page }) => {
    const raw0 = await page.evaluate((key) => localStorage.getItem(key), KEY);
    await applyLargeText(page);
    await installShareStub(page, 'resolve');
    const infoBefore = await domInfo(page);
    check(infoBefore.app.textScale === 'large', 'портрет 200%: крупный текст включён');
    // Крупный текст меняет раскладку и свободную область — снимок обязан
    // совпадать с рамкой именно этого экрана, а не с обычным 100%-кадром.
    const largeArea = await visibleFreeArea(page);
    const largeCleanShot = await cleanPageShot(page, 'stage23-preview-portrait-text200.png');
    await openPhotoFormat(page);
    const fmt = await formatInfo(page);
    checkDialogFits(fmt, PORTRAIT, 'портрет 820×1180, текст 200%');
    checkFormatButtonsHealthy(fmt, 'портрет 820×1180, текст 200%');
    check(
      fmt.buttons.every((b) => b.rect.left >= fmt.dialogRect.left && b.rect.right <= fmt.dialogRect.right) && fmt.dialogRect.width <= 600.5,
      'портрет 200%: кнопки форматов внутри окна шириной не более 600 px',
      { dialog: fmt.dialogRect, buttons: fmt.buttons.map((b) => b.rect) },
    );
    const shotLarge = await fullShot(page, 'stage6-23-format-dialog-text200.png');
    check(shotLarge.length > 100_000, 'портрет 200%: кадр окна формата сохранён', { bytes: shotLarge.length });
    const sharedFile = await shareViaFormat(page, '2:3', 1);
    await waitNoticeShown(page);
    await page.waitForTimeout(60);
    const after = await domInfo(page);
    const png = pngInfo(sharedFile.buffer);
    check(png.isPng && png.width === 1572 && png.height === 2358, 'портрет 200%: формат 2:3 даёт PNG 1572×2358', png);
    const opaqueLarge = await opaqueStats(sharedFile.buffer);
    check(opaqueLarge.nonOpaque === 0 && opaqueLarge.sdLuma >= 12, 'портрет 200%: PNG 2:3 непрозрачный, с фоном и объёмной моделью', opaqueLarge);
    check(
      after.attrs.saveNoticeText === 'Снимок передан. Проверьте «Фото».' &&
        after.activeElement === 'photo-save' &&
        (await page.evaluate((key) => localStorage.getItem(key), KEY)) === raw0 &&
        after.attrs.undoDisabled === true,
      'портрет 200%: снимок 2:3 передан, сцена, история и localStorage не изменились',
      { notice: after.attrs.saveNoticeText, active: after.activeElement },
    );
    // «Свободно» при 200%: PNG по свободной области этого экрана и сверка с чистым скриншотом.
    await openPhotoFormat(page);
    const freeShare = await shareViaFormat(page, 'free', 2);
    await waitNoticeShown(page);
    const freeLarge = pngInfo(freeShare.buffer);
    const largeFree = { x: 0, y: largeArea.reserveTop, width: largeArea.usableWidth, height: largeArea.usableHeight };
    const expectedLarge = expectedFreePngSize(largeArea.usableWidth, largeArea.usableHeight);
    check(
      freeLarge.isPng && freeLarge.width === expectedLarge.width && freeLarge.height === expectedLarge.height,
      'портрет 200%: «Свободно» отдаёт PNG по свободной области крупного текста',
      { png: freeLarge, expected: expectedLarge, largeArea },
    );
    const cmpLarge = await compareRegion(freeShare.buffer, largeCleanShot, {
      shotCssWidth: PORTRAIT.width,
      shotCssHeight: PORTRAIT.height,
      crop: largeFree,
      targetWidth: 240,
      targetHeight: Math.round((240 * freeLarge.height) / freeLarge.width),
    });
    check(
      cmpLarge.meanAbs <= 10 && cmpLarge.over32 <= 0.04 && cmpLarge.lumaCorr >= 0.97,
      'портрет 200%: PNG «Свободно» совпадает с областью экрана без интерфейса и текста (среднее |Δ| ≤ 10/255, корреляция ≥ 0.97)',
      cmpLarge,
    );
    record(section, 'text200', {
      dialog: fmt.dialogRect,
      scroll: fmt.scroll,
      file: { name: sharedFile.meta.name, bytes: sharedFile.meta.size, png },
      freeLarge,
      largeArea,
      cmpLarge,
      artifact: 'stage6-23-format-dialog-text200.png',
    });
  });

  /* --- 10. Совпадение предпросмотра (рамка на экране) и PNG на трёх размерах окна --- */
  const previewMatrix = [];
  const previewCases = [
    ['portrait', PORTRAIT],
    ['landscape', LANDSCAPE],
    ['narrow', NARROW],
  ];
  for (const [name, viewport] of previewCases) {
    for (const format of ['free', '2:3', '16:9']) {
      await withSession(
        {
          viewport,
          seed: {
            ...DEFAULT_STATE,
            hasRotated: true,
            composition: { guide: 'thirds', frame: format, silhouette: false },
          },
        },
        async ({ page }) => {
          const label = `${name} ${viewport.width}×${viewport.height}, формат ${format}`;
          const raw0 = await page.evaluate((key) => localStorage.getItem(key), KEY);
          const scene0 = await sceneShot(page);
          await page.waitForFunction(
            () => !document.getElementById('composition-overlay').hasAttribute('hidden'),
            null,
            { timeout: 4000 },
          );
          const overlay = await photoOverlayInfo(page);
          const crop = format === 'free' ? overlay.free : overlay.frame;
          check(
            overlay.hidden === false && crop !== null && crop.width > 100 && crop.height > 100,
            `${label}: рамка будущего снимка видна на экране`,
            { frame: overlay.frame, free: overlay.free },
          );
          check(
            crop.x >= -0.5 &&
              crop.y >= -0.5 &&
              crop.left >= overlay.free.left - 0.5 &&
              crop.top >= overlay.free.top - 0.5 &&
              crop.right <= overlay.free.right + 0.5 &&
              crop.bottom <= overlay.free.bottom + 0.5 &&
              crop.right <= viewport.width + 0.5 &&
              crop.bottom <= viewport.height + 0.5,
            `${label}: рамка целиком внутри свободной области и окна`,
            { crop, free: overlay.free },
          );
          // Стиль рамки: лёгкое затемнение вне (объекты видны), светлый штрих + тёмная подложка (читается на светлом и тёмном).
          if (format === 'free') {
            check(
              overlay.frameStyle === null && overlay.underStyle === null && overlay.maskFill === null,
              `${label}: «Свободно» — вся свободная область без рамки и затемнения`,
              { frame: overlay.frameStyle, under: overlay.underStyle, mask: overlay.maskFill },
            );
          } else {
            const mask = parseCssRgba(overlay.maskFill);
            const light = parseCssRgba(overlay.frameStyle.stroke);
            const dark = parseCssRgba(overlay.underStyle.stroke);
            check(
              mask.a >= 0.15 && mask.a <= 0.24 && mask.r <= 24 && mask.g <= 24 && mask.b <= 24,
              `${label}: затемнение вне рамки лёгкое (альфа ${mask.a} ≤ 0.24) — объекты за пределами рамки видны`,
              { maskFill: overlay.maskFill },
            );
            check(
              light.r >= 240 && light.g >= 240 && light.b >= 240 && light.a >= 0.85 && overlay.frameStyle.strokeWidth >= 1 &&
                dark.r <= 30 && dark.g <= 30 && dark.b <= 30 && dark.a >= 0.55 && overlay.underStyle.strokeWidth >= 3.5 &&
                overlay.underStyle.strokeWidth > overlay.frameStyle.strokeWidth,
              `${label}: рамка — светлый штрих поверх более широкой тёмной подложки (различима на светлом и тёмном фоне)`,
              { frame: overlay.frameStyle, under: overlay.underStyle },
            );
          }
          check(
            (format === 'free' ? overlay.frameCount === 0 : overlay.frameCount === 1) &&
              overlay.guideLines === 4 &&
              overlay.guideUnderlays === 4,
            `${label}: на экране ${format === 'free' ? 'нет рамки формата (свободный кадр)' : 'одна рамка формата'} и направляющие «Трети» (4 линии с подложками)`,
            { frameCount: overlay.frameCount, guideLines: overlay.guideLines, guideUnderlays: overlay.guideUnderlays },
          );
          const guideLinesInside =
            format === 'free'
              ? true
              : await page.evaluate(() => {
                  const overlayEl = document.getElementById('composition-overlay');
                  const frameEl = overlayEl.querySelector('.composition-frame');
                  if (!frameEl) return false;
                  const f = frameEl.getBoundingClientRect();
                  const lines = [...overlayEl.querySelectorAll('.composition-guide')].map((el) => el.getBoundingClientRect());
                  return (
                    lines.length === 4 &&
                    lines.every((r) => r.left >= f.left - 0.6 && r.right <= f.right + 0.6 && r.top >= f.top - 0.6 && r.bottom <= f.bottom + 0.6)
                  );
                });
          check(guideLinesInside, `${label}: направляющие третей рассчитаны от выбранной рамки и лежат внутри неё`);

          // Скриншот без интерфейса и без SVG-оверлея: только сцена и фон.
          const cleanShot = await cleanPageShot(page, `stage23-preview-${name}-${format.replace(':', '-')}.png`);
          check(cleanShot.length > 50_000, `${label}: чистый кадр экрана снят для сравнения`, { bytes: cleanShot.length });

          await installShareStub(page, 'resolve');
          await openPhotoFormat(page);
          const fmt = await formatInfo(page);
          const expectedFocus = photoRatioButtonId(format);
          check(
            fmt.open === true &&
              fmt.activeElement === expectedFocus &&
              fmt.buttons.filter((b) => b.pressed === 'true').map((b) => b.ratio).join(',') === format &&
              fmt.variants.filter((v) => v.pressed === 'true').map((v) => v.variant).join(',') === 'clean',
            `${label}: диалог «В Фото» предвыбирает формат экранной рамки (${format}) и «Чистый»`,
            { active: fmt.activeElement, pressed: fmt.buttons.filter((b) => b.pressed === 'true').map((b) => b.ratio) },
          );
          const exported = await shareViaFormat(page, format, 1);
          await waitNoticeShown(page);
          await page.waitForTimeout(60);
          // Снимок интерфейса до тяжёлого пиксельного разбора (плашка живёт 3.6 с).
          const after = await domInfo(page);
          const png = pngInfo(exported.buffer);
          if (format === 'free') {
            const expected = expectedFreePngSize(crop.width, crop.height);
            const aspectErr = Math.abs(png.width / png.height - crop.width / crop.height);
            const relativeErr = aspectErr / (crop.width / crop.height);
            const tolerance = 1 / (Math.min(png.width, png.height) - 1) + 1e-12;
            check(
              png.isPng && png.width === expected.width && png.height === expected.height && png.width % 2 === 0 && png.height % 2 === 0 &&
                relativeErr <= tolerance,
              `${label}: PNG «Свободно» ${png.width}×${png.height} повторяет пропорции свободной области ${crop.width.toFixed(1)}×${crop.height.toFixed(1)} (Δаспекта ${aspectErr.toExponential(2)}, относительная ${relativeErr.toExponential(2)} ≤ ${tolerance.toExponential(2)})`,
              { png, expected, crop: [crop.width, crop.height], aspectErr, relativeErr, tolerance },
            );
          } else {
            const spec = PHOTO_RATIO_SPECS.find((item) => item.id === format);
            const cropAspect = crop.width / crop.height;
            const aspectErr = Math.abs(png.width / png.height - cropAspect);
            check(
              png.isPng && png.width === spec.width && png.height === spec.height && aspectErr < 0.002,
              `${label}: PNG ${png.width}×${png.height}, аспект совпадает с рамкой на экране (Δ ${aspectErr.toExponential(2)})`,
              { png, cropAspect, pngAspect: png.width / png.height, aspectErr },
            );
          }
          const opaque = await opaqueStats(exported.buffer);
          check(opaque.nonOpaque === 0, `${label}: экспортированный PNG полностью непрозрачный`, opaque);
          // Сравнение: PNG против области рамки на чистом скриншоте (без оверлея/UI).
          const targetWidth = 240;
          const targetHeight = Math.max(40, Math.round((targetWidth * png.height) / png.width));
          const cmp = await compareRegion(exported.buffer, cleanShot, {
            shotCssWidth: viewport.width,
            shotCssHeight: viewport.height,
            crop,
            targetWidth,
            targetHeight,
          });
          // Допуск: экран (DPR до 1.5 у сенсорного профиля, без MSAA) и экспорт (1572–2368 px,
          // собственный ресэмплинг) идут разными путями; CSS-градиент и 2D-градиент считаются
          // разными движками. Общий ресайз до 240 px сглаживает субпиксельные края, поэтому
          // среднее отличие каналов ≤ 10/255, >96% пикселей в пределах 32/255 (субпиксельные
          // края модели и штрихов), корреляция яркостей ≥ 0.97.
          check(
            cmp.meanAbs <= 10 && cmp.over32 <= 0.04 && cmp.lumaCorr >= 0.97,
            `${label}: PNG совпадает с областью рамки на экране (среднее |Δ| ${cmp.meanAbs}/255, >32 у ${(cmp.over32 * 100).toFixed(1)}% пикселей, корреляция ${cmp.lumaCorr})`,
            cmp,
          );
          check(
            after.attrs.saveNoticeText === 'Снимок передан. Проверьте «Фото».' &&
              after.activeElement === 'photo-save' &&
              after.attrs.saveFallbackOpen === false &&
              (await page.evaluate((key) => localStorage.getItem(key), KEY)) === raw0 &&
              (await diffShots(scene0, await sceneShot(page))).diffPixels === 0,
            `${label}: экспорт не изменил сцену, историю, localStorage и экранный кадр`,
          );
          const overlayAfter = await photoOverlayInfo(page);
          check(
            JSON.stringify(overlayAfter.frame) === JSON.stringify(overlay.frame) &&
              overlayAfter.guideLines === overlay.guideLines &&
              overlayAfter.hidden === false,
            `${label}: после экспорта экранная рамка и направляющие не сдвинулись`,
            { before: overlay.frame, after: overlayAfter.frame },
          );
          fs.writeFileSync(path.join(OUT, `stage23-match-${name}-${format.replace(':', '-')}.png`), exported.buffer);
          metrics.artifacts[`stage23-match-${name}-${format.replace(':', '-')}.png`] = exported.buffer.length;
          previewMatrix.push({
            viewport: `${viewport.width}×${viewport.height}`,
            format,
            crop: [crop.x, crop.y, crop.width, crop.height],
            png: [png.width, png.height],
            cmp,
          });
        },
      );
    }
  }
  check(
    previewMatrix.length === 9 && previewMatrix.every((item) => item.cmp.meanAbs <= 10 && item.cmp.lumaCorr >= 0.97),
    'все девять сочетаний (3 размера окна × Свободно/2:3/16:9): PNG совпадает с рамкой на экране',
    previewMatrix,
  );
  check(
    previewMatrix
      .filter((item) => item.format !== 'free')
      .every((item) => {
        const spec = PHOTO_RATIO_SPECS.find((entry) => entry.id === item.format);
        return item.png[0] === spec.width && item.png[1] === spec.height;
      }) &&
      previewMatrix.filter((item) => item.format === 'free').every((item) => Math.abs(Math.max(...item.png) - 2360) <= 1),
    'фиксированные форматы дают постоянные размеры PNG на всех окнах, «Свободно» — длинную сторону ≈2360 и размер по своему окну',
    previewMatrix.map((item) => ({ viewport: item.viewport, format: item.format, png: item.png })),
  );
  record(section, 'previewMatch', previewMatrix);

  /* --- 11. Виды снимка: чистый / с тоном / учебный и учебный с визиром --- */
  await withSession(
    {
      viewport: PORTRAIT,
      seed: {
        ...DEFAULT_STATE,
        hasRotated: true,
        composition: { guide: 'thirds', frame: '2:3', silhouette: false },
        analysis: { mode: 'tones2', threshold: 50, squint: 0, mirrored: false },
      },
    },
    async ({ page }) => {
      const raw0 = await page.evaluate((key) => localStorage.getItem(key), KEY);
      const scene0 = await sceneShot(page);
      await installShareStub(page, 'resolve');
      await openPhotoFormat(page);
      const fmt = await formatInfo(page);
      check(
        fmt.activeElement === 'photo-ratio-2-3' && fmt.variants.filter((v) => v.pressed === 'true').map((v) => v.variant).join(',') === 'clean',
        'виды снимка: при рамке 2:3 и анализе «2 тона» открыт диалог с предвыбором 2:3 и «Чистый»',
        { active: fmt.activeElement, variants: fmt.variants.map((v) => `${v.variant}:${v.pressed}`) },
      );
      // 1) Чистый PNG при включённом на экране анализе «2 тона»: анализа в снимке нет.
      const clean = await shareViaFormat(page, '2:3', 1, 'clean');
      await waitNoticeShown(page);
      await page.waitForTimeout(60);
      const cleanStats = await photoToneStats(clean.buffer);
      check(
        cleanStats.nonOpaque === 0 &&
          cleanStats.pureBlack + cleanStats.pureWhite < 10_000 &&
          cleanStats.mid + cleanStats.colored === cleanStats.pixels,
        'чистый PNG при экранном анализе «2 тона» не квантован: нет массовых чистых 0/255, полутона модели сохранены',
        cleanStats,
      );
      check((await readState(page)).analysis.mode === 'tones2', 'чистый PNG не меняет анализ сцены (режим «2 тона» остался)');

      // 2) «С тоном»: анализ применяется принудительно, даже если бы на экране был «Оригинал».
      await openPhotoFormat(page);
      const tonal = await shareViaFormat(page, '2:3', 2, 'tonal');
      await waitNoticeShown(page);
      await page.waitForTimeout(60);
      const tonalStats = await photoToneStats(tonal.buffer);
      check(
        tonalStats.nonOpaque === 0 &&
          tonalStats.mid === 0 &&
          tonalStats.pureBlack > 50_000 &&
          tonalStats.pureWhite > 100_000 &&
          tonalStats.colored < tonalStats.pixels,
        '«С тоном» экспортирует PNG с применённым анализом «2 тона»: все серые пиксели модели — чистые 0/255 (mid = 0)',
        tonalStats,
      );
      const cleanVsTonal = await diffShots(clean.buffer, tonal.buffer);
      check(cleanVsTonal.diffPixels > 100_000, 'чистый PNG и PNG «С тоном» заметно различаются (квантование применено только во втором)', {
        diffPixels: cleanVsTonal.diffPixels,
      });
      check(
        (await page.evaluate((key) => localStorage.getItem(key), KEY)) === raw0 && (await readState(page)).analysis.mode === 'tones2',
        'экспорт «С тоном» не меняет сохранённый анализ и сцену',
      );

      // 3) «Учебный»: тот же обработанный кадр + направляющие; тон берётся с экрана.
      await openPhotoFormat(page);
      const study = await shareViaFormat(page, '2:3', 3, 'study');
      await waitNoticeShown(page);
      await page.waitForTimeout(60);
      const afterStudy = await domInfo(page);
      const studyStats = await photoToneStats(study.buffer);
      check(
        studyStats.nonOpaque === 0 && studyStats.mid === 0 && studyStats.pureBlack > 40_000,
        '«Учебный» при экранном анализе «2 тона» сохраняет тональную обработку (mid = 0)',
        studyStats,
      );
      const tonalVsStudy = await diffShots(tonal.buffer, study.buffer);
      check(tonalVsStudy.diffPixels > 2000, '«Учебный» отличается от «С тоном» нарисованными направляющими и линиями', {
        diffPixels: tonalVsStudy.diffPixels,
        maxDiff: tonalVsStudy.maxDiff,
      });
      const guideX = Math.round(1572 / 3);
      const guideY = Math.round(2358 / 3);
      const studyLinePixel = await pixelAt(study.buffer, guideX, Math.round(2358 * 0.2), 1572, 2358);
      const tonalLinePixel = await pixelAt(tonal.buffer, guideX, Math.round(2358 * 0.2), 1572, 2358);
      const studyRowPixel = await pixelAt(study.buffer, Math.round(1572 * 0.15), guideY, 1572, 2358);
      const tonalRowPixel = await pixelAt(tonal.buffer, Math.round(1572 * 0.15), guideY, 1572, 2358);
      check(
        lumaOf(studyLinePixel.rgba) - lumaOf(tonalLinePixel.rgba) > 25 &&
          lumaOf(studyRowPixel.rgba) - lumaOf(tonalRowPixel.rgba) > 25,
        'в «Учебном» вертикальная и горизонтальная направляющие третей нарисованы точно на 1/3 и 2/3 PNG и светлее чистого кадра',
        {
          vertical: { study: studyLinePixel.rgba, tonal: tonalLinePixel.rgba },
          horizontal: { study: studyRowPixel.rgba, tonal: tonalRowPixel.rgba },
        },
      );
      const afterVariants = afterStudy;
      check(
        afterVariants.attrs.saveNoticeText === 'Снимок передан. Проверьте «Фото».' &&
          afterVariants.activeElement === 'photo-save' &&
          afterVariants.attrs.saveFallbackOpen === false &&
          (await page.evaluate((key) => localStorage.getItem(key), KEY)) === raw0,
        'три вида снимка переданы без ошибок и не изменили сцену/историю/localStorage',
      );
      const cmpScene = await diffShots(scene0, await sceneShot(page));
      check(cmpScene.diffPixels === 0, 'после трёх видов снимка экранный кадр анализа «2 тона» не изменился', cmpScene);
      fs.writeFileSync(path.join(OUT, 'stage23-photo-clean-2-3.png'), clean.buffer);
      metrics.artifacts['stage23-photo-clean-2-3.png'] = clean.buffer.length;
      fs.writeFileSync(path.join(OUT, 'stage23-photo-tonal-2-3.png'), tonal.buffer);
      metrics.artifacts['stage23-photo-tonal-2-3.png'] = tonal.buffer.length;
      fs.writeFileSync(path.join(OUT, 'stage23-photo-study-2-3.png'), study.buffer);
      metrics.artifacts['stage23-photo-study-2-3.png'] = study.buffer.length;
      record(section, 'variants', { cleanStats, tonalStats, studyStats, cleanVsTonal, tonalVsStudy, guideX, guideY, artifacts: ['stage23-photo-clean-2-3.png', 'stage23-photo-tonal-2-3.png', 'stage23-photo-study-2-3.png'] });
    },
  );

  /* --- 12. Учебный снимок с визиром: линия, концы и подпись; чистый PNG не меняется --- */
  await withSession(
    {
      viewport: PORTRAIT,
      desktop: true,
      seed: {
        ...DEFAULT_STATE,
        hasRotated: true,
        composition: { guide: 'thirds', frame: '2:3', silhouette: false },
      },
    },
    async ({ page }) => {
      const raw0 = await page.evaluate((key) => localStorage.getItem(key), KEY);
      await page.locator('#photo-save').click();
      await page.waitForFunction(() => document.querySelector('#photo-format').open === true, null, { timeout: 5000 });
      await page.waitForTimeout(90);
      const cleanBefore = await downloadViaFormat(page, '2:3', 'clean');
      await waitNoticeShown(page);
      await page.waitForTimeout(80);
      const cleanPng = pngInfo(cleanBefore.buffer);
      check(cleanPng.isPng && cleanPng.width === 1572 && cleanPng.height === 2358, 'учебный сценарий: чистый PNG 2:3 — 1572×2358', cleanPng);

      // «С тоном» при «Оригинале» на экране: анализ не квантует, вид обычный.
      await page.locator('#photo-save').click();
      await page.waitForFunction(() => document.querySelector('#photo-format').open === true, null, { timeout: 5000 });
      await page.waitForTimeout(90);
      const tonalOriginal = await downloadViaFormat(page, '2:3', 'tonal');
      await waitNoticeShown(page);
      await page.waitForTimeout(80);
      const tonalStats = await photoToneStats(tonalOriginal.buffer);
      check(
        tonalStats.nonOpaque === 0 && tonalStats.pureBlack + tonalStats.pureWhite < 10_000,
        '«С тоном» при экранном «Оригинале» не квантует кадр (чистых 0/255 меньше 10 000): тональный анализ применяется как настроен',
        tonalStats,
      );
      const tonalVsClean = await diffShots(tonalOriginal.buffer, cleanBefore.buffer);
      check(
        tonalVsClean.diffPixels <= 0.05 * tonalVsClean.totalPixels && tonalVsClean.maxDiff <= 48,
        '«С тоном» при «Оригинале» визуально совпадает с чистым (отличия ≤5% пикселей и ≤48/255 — иной путь рендера и дизеринг)',
        {
          diffPixels: tonalVsClean.diffPixels,
          share: +(tonalVsClean.diffPixels / tonalVsClean.totalPixels).toFixed(4),
          maxDiff: tonalVsClean.maxDiff,
        },
      );
      await page.locator('#photo-save').click();
      await page.waitForFunction(() => document.querySelector('#photo-format').open === true, null, { timeout: 5000 });
      await page.waitForTimeout(90);
      const studyBefore = await downloadViaFormat(page, '2:3', 'study');
      await waitNoticeShown(page);
      await page.waitForTimeout(80);
      const studyBeforeVsClean = await diffShots(cleanBefore.buffer, studyBefore.buffer);
      check(studyBeforeVsClean.diffPixels > 2000, 'учебный PNG без визира уже содержит направляющие (отличается от чистого)', {
        diffPixels: studyBeforeVsClean.diffPixels,
      });

      // Рисуем визир на экране: панель «Анализ» → «Композиция» → «Визир» → линия мышью.
      await compositionOpen(page);
      await compositionTab(page, 'composition');
      await compositionToggle(page, 'sighting');
      await page.waitForTimeout(200);
      const overlayRect = await page.evaluate(() => {
        const r = document.getElementById('composition-overlay').getBoundingClientRect();
        return { left: r.left, top: r.top, width: r.width, height: r.height };
      });
      const pointA = { x: overlayRect.left + overlayRect.width * 0.38, y: overlayRect.top + overlayRect.height * 0.42 };
      const pointB = { x: overlayRect.left + overlayRect.width * 0.58, y: overlayRect.top + overlayRect.height * 0.52 };
      await page.mouse.move(pointA.x, pointA.y);
      await page.mouse.down();
      await page.mouse.move((pointA.x + pointB.x) / 2, (pointA.y + pointB.y) / 2, { steps: 4 });
      await page.mouse.move(pointB.x, pointB.y, { steps: 6 });
      await page.mouse.up();
      await page.waitForTimeout(260);
      const overlayAfterDraw = await page.evaluate(() => ({
        line: document.querySelector('#composition-overlay .composition-sighting-line') !== null,
        draft: document.querySelector('#composition-overlay .composition-sighting.is-draft') !== null,
        lineCount: document.querySelectorAll('#composition-overlay .composition-sighting-line').length,
        readout: document.getElementById('composition-readout').textContent.trim(),
        readoutKind: document.getElementById('composition-readout').dataset.kind || null,
      }));
      check(
        overlayAfterDraw.line === true && overlayAfterDraw.lineCount === 1 && overlayAfterDraw.readoutKind === 'sighting' && /к вертикали/.test(overlayAfterDraw.readout),
        'визир: на экране есть линия замера и подпись с углом/длиной/пропорцией',
        overlayAfterDraw,
      );

      // Учебный снимок с визиром: та же рамка 2:3, направляющие и линия с подписью.
      await page.locator('#photo-save').click();
      await page.waitForFunction(() => document.querySelector('#photo-format').open === true, null, { timeout: 5000 });
      await page.waitForTimeout(90);
      const studyAfter = await downloadViaFormat(page, '2:3', 'study');
      await waitNoticeShown(page);
      await page.waitForTimeout(80);
      const studyDelta = await diffShots(studyBefore.buffer, studyAfter.buffer);
      check(studyDelta.diffPixels > 300, 'учебный PNG с визиром отличается от учебного без визира (добавлены линия, концы и подпись)', {
        diffPixels: studyDelta.diffPixels,
        maxDiff: studyDelta.maxDiff,
      });
      // Координаты линии в PNG: overlay → окно → кроп 2:3 → масштаб PNG.
      const crop = await page.evaluate(() => {
        const f = document.querySelector('#composition-overlay .composition-frame').getBoundingClientRect();
        return { x: f.x, y: f.y, width: f.width, height: f.height };
      });
      const scaleX = 1572 / crop.width;
      const scaleY = 2358 / crop.height;
      // main.ts переводит локальные координаты оверлея в окно (overlay.x + a.x)
      // и затем в PNG: (окно − crop) × масштаб. overlay.x = 0 (app inset 0).
      const midPng = {
        x: Math.round(((pointA.x + pointB.x) / 2 - crop.x) * scaleX),
        y: Math.round(((pointA.y + pointB.y) / 2 - crop.y) * scaleY),
      };
      const beforeMid = await pixelAt(studyBefore.buffer, midPng.x, midPng.y, 1572, 2358);
      const afterMid = await pixelAt(studyAfter.buffer, midPng.x, midPng.y, 1572, 2358);
      const midDelta = Math.max(...afterMid.rgba.slice(0, 3).map((v, i) => Math.abs(v - beforeMid.rgba[i])));
      check(
        midPng.x > 0 && midPng.x < 1572 && midPng.y > 0 && midPng.y < 2358 && midDelta > 25,
        'учебный PNG: линия визира проходит через ожидаемую точку PNG (середина линии A→B)',
        { midPng, before: beforeMid.rgba, after: afterMid.rgba, midDelta, crop, scaleX: +scaleX.toFixed(4), scaleY: +scaleY.toFixed(4) },
      );
      // Подпись замера: в окрестности середины линии добавлено много пикселей (буквы с обводкой).
      const labelBox = await page.evaluate(
        ({ a, b }) => {
          const e = document.getElementById('composition-overlay');
          const r = e.getBoundingClientRect();
          return { left: Math.min(a.x, b.x) - r.left, right: Math.max(a.x, b.x) - r.left, top: Math.min(a.y, b.y) - r.top, bottom: Math.max(a.y, b.y) - r.top };
        },
        { a: pointA, b: pointB },
      );
      const labelDelta = await diffShots(studyBefore.buffer, studyAfter.buffer);
      check(
        labelDelta.diffPixels > 500,
        'учебный PNG: подпись формата замера (угол · % высоты · пропорция) добавляет заметное число пикселей вокруг линии',
        { diffPixels: labelDelta.diffPixels, lineBoxCss: labelBox },
      );
      // Чистый снимок после визира: ни направляющих, ни линии, ни подписи — попиксельно тот же.
      await page.locator('#photo-save').click();
      await page.waitForFunction(() => document.querySelector('#photo-format').open === true, null, { timeout: 5000 });
      await page.waitForTimeout(90);
      const cleanAfter = await downloadViaFormat(page, '2:3', 'clean');
      await waitNoticeShown(page);
      await page.waitForTimeout(80);
      const cleanSame = await diffShots(cleanBefore.buffer, cleanAfter.buffer);
      check(
        cleanSame.diffPixels === 0 && cleanSame.maxDiff === 0,
        'чистый PNG после визира и учебных снимков попиксельно равен исходному чистому: линия, подпись и направляющие не прожигаются',
        cleanSame,
      );
      const afterStudyDom = await page.evaluate(() => ({
        sightingLine: document.querySelector('#composition-overlay .composition-sighting-line') !== null,
        readout: document.getElementById('composition-readout').textContent.trim(),
        readoutKind: document.getElementById('composition-readout').dataset.kind || null,
      }));
      const rawAfter = await page.evaluate((key) => localStorage.getItem(key), KEY);
      check(
        afterStudyDom.sightingLine === true && rawAfter === raw0 && afterStudyDom.readoutKind === 'sighting',
        'учебные снимки не стирают замер визира, не меняют анализ, композицию и localStorage',
        afterStudyDom,
      );
      fs.writeFileSync(path.join(OUT, 'stage23-photo-study-sighting.png'), studyAfter.buffer);
      metrics.artifacts['stage23-photo-study-sighting.png'] = studyAfter.buffer.length;
      record(section, 'studyOverlay', {
        studyDelta: studyDelta.diffPixels,
        midPng,
        midDelta,
        labelDiffPixels: labelDelta.diffPixels,
        cleanSame: cleanSame.diffPixels,
        tonalVsClean: tonalVsClean.diffPixels,
        artifact: 'stage23-photo-study-sighting.png',
      });
    },
  );

  const current = metrics.sections[section] ?? {};
  serialize(section, { ...current });
}

/* ------------------------------------------------------------------ */
/* 12. Приближение и перемещение кадра (исправление проверки на iPad)   */
/* ------------------------------------------------------------------ */

async function sectionZoomPanFix() {
  const section = '12. Приближение и перемещение кадра';
  await withSession({ viewport: PORTRAIT }, async ({ page }) => {
    const info0 = await domInfo(page);
    checkClosedFresh(info0);
    const label = info0.attrs.canvasLabel || '';
    check(
      /двумя пальцами/.test(label) &&
        /перемест/.test(label) &&
        /увеличенн/.test(label) &&
        /прав[а-я]+ кнопк/.test(label),
      'VoiceOver-подпись сцены объясняет: двумя пальцами масштаб, ими же вместе — перемещение увеличенного кадра, правая кнопка мыши тоже перемещает',
      { label },
    );

    const initialScene = await sceneShot(page);
    const initialSingle = await analyzeSingle(initialScene, PORTRAIT.width, PORTRAIT.height);

    // Симметричное разведение пальцев вокруг центра головы: масштаб 1 → 1.9.
    await touchPinch(page, { x: 375, y: 426 }, { x: 445, y: 426 }, { x: 245, y: 426 }, { x: 575, y: 426 }, {
      steps: 10,
      hold: 14,
    });
    const zoomed = await readStateAfterSave(page, 360);
    assertState(
      zoomed,
      {
        version: 8,
        yaw: 26,
        pitch: -3,
        zoom: 1.9,
        panX: 0,
        panY: 0,
        azimuth: 322,
        elevation: 36,
        primaryLight: DEFAULT_STATE.primaryLight,
        secondLight: null,
        hasRotated: false,
      },
      0.04,
      'после симметричного приближения до 1.9',
    );
    const croppedScene = await sceneShot(page, 'stage6-12-zoom-cropped.png');
    const cropped = await analyzeSingle(croppedScene, PORTRAIT.width, PORTRAIT.height);
    check(
      cropped.alpha.areaCss > initialSingle.alpha.areaCss * 2,
      'масштаб 1.9 заметно увеличивает голову (площадь больше чем в 2 раза)',
      { before: initialSingle.alpha.areaCss, after: cropped.alpha.areaCss },
    );
    check(
      cropped.alpha.bboxCss[1] < initialSingle.alpha.bboxCss[1] - 100 && cropped.alpha.bboxCss[1] >= 0,
      'масштаб 1.9 поднимает макушку обрубовки к верхнему краю кадра (больше чем на 100 px выше исходного положения)',
      { before: initialSingle.alpha.bboxCss, after: cropped.alpha.bboxCss },
    );

    // Два пальца вместе вниз на 110 px: раньше это никак не двигало кадр.
    await touchTwoDrag(page, { x: 360, y: 300 }, { x: 460, y: 300 }, { x: 360, y: 410 }, { x: 460, y: 410 }, {
      steps: 12,
      hold: 16,
    });
    const panned = await readStateAfterSave(page, 360);
    check(zoomed !== null && panned !== null, 'после жеста перемещения состояние сохранено');
    check(panned.zoom > 1.8 && panned.zoom <= 1.901, 'перемещение двумя пальцами сохраняет приближение (около 1.9)', {
      zoom: panned.zoom,
    });
    assertNear(panned.panX, 0, 0.06, 'симметричное движение двух пальцев вниз не сдвигает кадр по горизонтали');
    check(panned.panY > 0.5, 'два пальца вместе вниз перемещают увеличенный кадр вниз (panY > 0.5)', {
      panY: panned.panY,
    });
    assertNear(panned.yaw, 26, 0.001, 'перемещение двумя пальцами не поворачивает голову по yaw');
    assertNear(panned.pitch, -3, 0.001, 'перемещение двумя пальцами не наклоняет голову по pitch');
    assertNear(panned.azimuth, 322, 0.001, 'перемещение кадра не двигает первую лампу');
    assertNear(panned.elevation, 36, 0.001, 'перемещение кадра не меняет высоту света');
    const pannedScene = await sceneShot(page, 'stage6-12-zoom-after-pan.png');
    const pannedSingle = await analyzeSingle(pannedScene, PORTRAIT.width, PORTRAIT.height);
    check(
        pannedSingle.alpha.bboxCss[1] > cropped.alpha.bboxCss[1] + 15,
        'после движения двумя пальцами вниз верх силуэта опускается больше чем на 15 px',
      { before: cropped.alpha.bboxCss, after: pannedSingle.alpha.bboxCss },
    );
    check(
        pannedSingle.alpha.bboxCss[1] > 12,
        'макушка после перемещения видна целиком, с запасом от верхнего края',
      { bbox: pannedSingle.alpha.bboxCss },
    );

    // Отмена: весь жест перемещения — один шаг, возвращает точный кадр 1.9 без сдвига.
    await page.locator('#undo').tap();
    await page.waitForTimeout(140);
    const afterUndo = await readStateAfterSave(page, 260);
    assertNear(afterUndo.zoom, 1.9, 0.001, 'отмена перемещения возвращает точный масштаб 1.9');
    assertNear(afterUndo.panX, 0, 0.001, 'отмена перемещения возвращает panX = 0');
    assertNear(afterUndo.panY, 0, 0.001, 'отмена перемещения возвращает panY = 0');
    await waitFrames(page, 2);
    const undoDiff = await diffShots(croppedScene, await sceneShot(page));
    check(
      undoDiff.diffPixels === 0 && undoDiff.maxDiff === 0,
      'после одной отмены кадр совпадает с исходным увеличенным кадром до перемещения (0 отличий)',
      undoDiff,
    );

    // Повторяем перемещение и проверяем сохранение кадра после перезагрузки.
    await touchTwoDrag(page, { x: 360, y: 300 }, { x: 460, y: 300 }, { x: 360, y: 410 }, { x: 460, y: 410 }, {
      steps: 12,
      hold: 16,
    });
    const pannedAgain = await readStateAfterSave(page, 360);
    check(pannedAgain.panY > 0.5 && pannedAgain.zoom > 1.8, 'повторное перемещение снова сдвигает увеличенный кадр вниз', {
      zoom: pannedAgain.zoom,
      panY: pannedAgain.panY,
    });
    const pannedAgainScene = await sceneShot(page);
    await reloadScene(page);
    const reloadedState = await readState(page);
    assertState(reloadedState, pannedAgain, 0.001, 'масштаб и сдвиг кадра сохраняются после перезагрузки');
    const reloadDiff = await diffShots(pannedAgainScene, await sceneShot(page));
    check(
      reloadDiff.diffPixels === 0 && reloadDiff.maxDiff === 0,
      'после перезагрузки увеличенный и перемещённый кадр совпадает попиксельно',
      reloadDiff,
    );
    checkClosedFresh(await domInfo(page), { rotated: false, canUndo: false });

    // Правая кнопка мыши на компьютере тоже перемещает увеличенный кадр.
    const beforeMouse = await readState(page);
    await page.mouse.move(410, 300);
    await page.mouse.down({ button: 'right' });
    await page.mouse.move(355, 215, { steps: 8 });
    await page.mouse.up({ button: 'right' });
    await page.waitForTimeout(140);
    const afterMouse = await readStateAfterSave(page, 300);
    check(
      afterMouse.panX < beforeMouse.panX - 0.2 && afterMouse.panY < beforeMouse.panY - 0.3,
      'перетаскивание правой кнопкой мыши влево-вверх перемещает увеличенный кадр в ту же сторону',
      { before: { panX: beforeMouse.panX, panY: beforeMouse.panY }, after: { panX: afterMouse.panX, panY: afterMouse.panY } },
    );
    assertNear(afterMouse.zoom, beforeMouse.zoom, 0.001, 'правая кнопка мыши не меняет масштаб');
    assertNear(afterMouse.yaw, 26, 0.001, 'правая кнопка мыши не поворачивает голову');
    assertNear(afterMouse.pitch, -3, 0.001, 'правая кнопка мыши не наклоняет голову');
    assertState(
      { light: afterMouse.primaryLight, second: afterMouse.secondLight, azimuth: afterMouse.azimuth, elevation: afterMouse.elevation },
      { light: beforeMouse.primaryLight, second: beforeMouse.secondLight, azimuth: beforeMouse.azimuth, elevation: beforeMouse.elevation },
      0.001,
      'правая кнопка мыши не меняет свет',
    );

    // Возврат к zoom ≤ 1 сбрасывает сдвиг и снова центрирует голову.
    await touchPinch(page, { x: 300, y: 426 }, { x: 520, y: 426 }, { x: 402, y: 426 }, { x: 418, y: 426 }, {
      steps: 8,
      hold: 12,
    });
    const reset = await readStateAfterSave(page, 320);
    check(reset.zoom <= 1.001, 'сильное сведение пальцев уменьшает масштаб не больше чем до 0.55…1', { zoom: reset.zoom });
    check(reset.panX === 0 && reset.panY === 0, 'при уменьшении до zoom ≤ 1 сдвиг кадра сбрасывается — голова снова в центре', {
      panX: reset.panX,
      panY: reset.panY,
    });
    check(reset.zoom === 0.55, 'при сильном сведении пальцев масштаб упирается в нижнюю границу 0.55', { zoom: reset.zoom });
    const resetSingle = await analyzeSingle(await sceneShot(page), PORTRAIT.width, PORTRAIT.height);
    check(
      resetSingle.alpha.bboxCss[0] > 8 &&
        resetSingle.alpha.bboxCss[1] > 8 &&
        resetSingle.alpha.bboxCss[2] < PORTRAIT.width - 8 &&
        resetSingle.alpha.bboxCss[3] < PORTRAIT.height - 8,
      'после уменьшения и сброса сдвига бюст снова целиком в кадре с полями',
      { bbox: resetSingle.alpha.bboxCss },
    );

    // Возвращаем ровно исходный масштаб 1 симметричным разведением вокруг центра.
    await touchPinch(page, { x: 355, y: 426 }, { x: 465, y: 426 }, { x: 310, y: 426 }, { x: 510, y: 426 }, {
      steps: 10,
      hold: 14,
    });
    const unit = await readStateAfterSave(page, 340);
    assertNear(unit.zoom, 1, 0.002, 'симметричное разведение от 0.55 возвращает исходный масштаб 1');
    assertNear(unit.panX, 0, 0.01, 'симметричное разведение вокруг центра не сдвигает кадр по x');
    assertNear(unit.panY, 0, 0.01, 'симметричное разведение вокруг центра не сдвигает кадр по y');

    // Приближение вокруг точки между пальцами: точка остаётся под пальцами (не только центр экрана).
    const fromX = 500;
    const fromY = 300;
    await touchPinch(page, { x: 485, y: fromY }, { x: 515, y: fromY }, { x: 479, y: fromY }, { x: 521, y: fromY }, {
      steps: 10,
      hold: 14,
    });
    const anchored = await readStateAfterSave(page, 360);
    assertNear(anchored.zoom, 1.4, 0.01, 'разведение пальцев вокруг верхней правой точки приближает с 1 до 1.4');
    check(anchored.panX < -0.2 && anchored.panY > 0.3, 'приближение вокруг точки справа-сверху сдвигает кадр влево-вниз в пределах допуска', {
      panX: anchored.panX,
      panY: anchored.panY,
      zoom: anchored.zoom,
    });
    const pxOld = 62;
    const pxNew = 62 * anchored.zoom;
    const worldX = (fromX - 410) / pxOld;
    const worldY = (fromY - 426) / pxOld;
    const projectedX = 410 + (anchored.panX + worldX) * pxNew;
    const projectedY = 426 + (anchored.panY + worldY) * pxNew;
    assertNear(projectedX, fromX, 4, 'точка под серединой пальцев остаётся на том же месте по x после приближения');
    assertNear(projectedY, fromY, 4, 'точка под серединой пальцев остаётся на том же месте по y после приближения');
    assertNear(anchored.yaw, 26, 0.001, 'приближение вокруг точки не поворачивает голову');

    // Симметрично доводим до максимума 1.9 перед проверкой границ перемещения.
    await touchPinch(page, { x: 360, y: 426 }, { x: 460, y: 426 }, { x: 310, y: 426 }, { x: 510, y: 426 }, {
      steps: 10,
      hold: 14,
    });
    const atMax = await readStateAfterSave(page, 340);
    assertNear(atMax.zoom, 1.9, 0.01, 'симметричное разведение доводит масштаб до 1.9');

    // Упор в границы: кадр нельзя утащить бесконечно далеко.
    await touchTwoDrag(page, { x: 280, y: 280 }, { x: 350, y: 280 }, { x: 730, y: 700 }, { x: 800, y: 700 }, {
      steps: 12,
      hold: 12,
    });
    const panBounds = (state) => {
      const z = state.zoom;
      const px = 62 * z;
      return { z, maxX: ((z - 1) * 410 * 0.5) / px, maxY: ((z - 1) * 426 * 0.5) / px };
    };
    let bounded = await readStateAfterSave(page, 320);
    let bounds = panBounds(bounded);
    // Под нагрузкой браузер может склеивать часть pointermove; повторяем жест,
    // пока кадр действительно не упрётся в границу (сама граница проверяется ниже).
    for (let attempt = 0; attempt < 2 && (bounded.panX < bounds.maxX * 0.8 || bounded.panY < bounds.maxY * 0.8); attempt += 1) {
      await touchTwoDrag(page, { x: 290, y: 330 }, { x: 360, y: 330 }, { x: 750, y: 730 }, { x: 820, y: 730 }, {
        steps: 14,
        hold: 18,
      });
      bounded = await readStateAfterSave(page, 400);
      bounds = panBounds(bounded);
    }
    const { z: zB, maxX, maxY } = bounds;
    check(zB > 1.75 && zB <= 1.901, 'сильное перемещение сохраняет приближение около 1.8–1.9', { zoom: zB });
    check(
      bounded.panX <= maxX + 0.03 && bounded.panX >= maxX * 0.7 && bounded.panY <= maxY + 0.03 && bounded.panY >= maxY * 0.7,
      'кадр упирается в допустимые границы перемещения и не уезжает бесконечно',
      { panX: bounded.panX, panY: bounded.panY, maxX, maxY },
    );
    assertNear(bounded.yaw, 26, 0.001, 'упор в границу перемещения не поворачивает голову');
    assertNear(bounded.pitch, -3, 0.001, 'упор в границу перемещения не наклоняет голову');
    await sceneShot(page, 'stage6-12-zoom-bounded.png');
    const endInfo = await domInfo(page);
    check(endInfo.viewport.scale === 1 && endInfo.viewport.scrollX === 0 && endInfo.viewport.scrollY === 0, 'жесты масштаба и перемещения не масштабируют и не прокручивают страницу', endInfo.viewport);

    serialize(section, {
      zoom: { from: 1, to: 1.9, bboxCropped: cropped.alpha.bboxCss, areaBefore: initialSingle.alpha.areaCss, areaAfter: cropped.alpha.areaCss },
      panDown: {
        zoom: panned.zoom,
        panX: panned.panX,
        panY: panned.panY,
        bboxAfter: pannedSingle.alpha.bboxCss,
        undoDiff: undoDiff.diffPixels,
        reloadDiff: reloadDiff.diffPixels,
      },
      mousePan: { before: { panX: beforeMouse.panX, panY: beforeMouse.panY }, after: { panX: afterMouse.panX, panY: afterMouse.panY } },
      reset: { zoom: reset.zoom, panX: reset.panX, panY: reset.panY, bbox: resetSingle.alpha.bboxCss },
      anchored: { zoom: anchored.zoom, panX: anchored.panX, panY: anchored.panY, projectedX: round(projectedX), projectedY: round(projectedY) },
      bounded: { zoom: zB, panX: bounded.panX, panY: bounded.panY, maxX: round(maxX, 3), maxY: round(maxY, 3) },
      artifacts: ['stage6-12-zoom-cropped.png', 'stage6-12-zoom-after-pan.png', 'stage6-12-zoom-bounded.png'],
    });
  });

  // Снимок «В Фото» при приближении учитывает и перемещение кадра: если художник
  // сдвинул увеличенный кадр к макушке, PNG показывает то же место, а не центр.
  await withSession({ viewport: PORTRAIT }, async ({ page }) => {
    await touchPinch(page, { x: 375, y: 426 }, { x: 445, y: 426 }, { x: 245, y: 426 }, { x: 575, y: 426 }, {
      steps: 10,
      hold: 14,
    });
    const centeredState = await readStateAfterSave(page, 340);
    assertNear(centeredState.zoom, 1.9, 0.01, 'фото-проверка: масштаб 1.9');
    await installShareStub(page, 'resolve');
    await openPhotoFormat(page);
    const centered = await shareViaFormat(page, '2:3', 1);
    await waitNoticeShown(page);
    const centeredPng = pngInfo(centered.buffer);
    check(centeredPng.width === 1572 && centeredPng.height === 2358, 'фото-проверка: центрированный PNG 2:3 нужного размера', centeredPng);

    await touchTwoDrag(page, { x: 360, y: 300 }, { x: 460, y: 300 }, { x: 360, y: 410 }, { x: 460, y: 410 }, {
      steps: 12,
      hold: 16,
    });
    const pannedState = await readStateAfterSave(page, 360);
    check(pannedState.zoom > 1.8 && pannedState.panY > 0.5, 'фото-проверка: кадр приближен и сдвинут вниз к макушке', {
      zoom: pannedState.zoom,
      panY: pannedState.panY,
    });
    await openPhotoFormat(page);
    const panned = await shareViaFormat(page, '2:3', 2);
    await waitNoticeShown(page);
    const panPhotoCmp = await diffShots(centered.buffer, panned.buffer);
    check(
      panPhotoCmp.diffPixels > 20_000,
      'PNG 2:3 учитывает перемещение увеличенного кадра: сдвинутый к макушке снимок отличается от центрированного',
      panPhotoCmp,
    );
    fs.writeFileSync(path.join(OUT, 'stage6-12-photo-panned.png'), panned.buffer);
    metrics.artifacts['stage6-12-photo-panned.png'] = panned.buffer.length;
    const afterPhoto = await readStateAfterSave(page, 320);
    check(
      afterPhoto.zoom === pannedState.zoom && afterPhoto.panX === pannedState.panX && afterPhoto.panY === pannedState.panY,
      'снимок не меняет масштаб и положение увеличенного кадра',
      { before: { zoom: pannedState.zoom, panX: pannedState.panX, panY: pannedState.panY }, after: { zoom: afterPhoto.zoom, panX: afterPhoto.panX, panY: afterPhoto.panY } },
    );
    record(section, 'photoPan', {
      centeredPng,
      pannedState: { zoom: pannedState.zoom, panX: pannedState.panX, panY: pannedState.panY },
      changedPixels: panPhotoCmp.diffPixels,
      maxDiff: panPhotoCmp.maxDiff,
      artifact: 'stage6-12-photo-panned.png',
    });
  });
}

/* ------------------------------------------------------------------ */
/* 13. Второй источник света (этап 4)                                  */
/* ------------------------------------------------------------------ */

async function sectionSecondLight() {
  const section = '13. Второй источник (этап 4)';
  const bothDefault = withSecondLight();
  const lampPoint = (azimuth) => [
    120 + Math.sin((azimuth * Math.PI) / 180) * 78,
    120 + Math.cos((azimuth * Math.PI) / 180) * 78,
  ];
  const pressedColors = (info) => info.attrs.colors.filter((color) => color.pressed === 'true').map((color) => color.id);
  const checkedColors = (info) => info.attrs.colors.filter((color) => color.checkVisible).map((color) => color.id);

  /* --- A. Основной сценарий художника: тёплый боковой + холодный задний --- */
  await withSession({ viewport: PORTRAIT, seed: { ...DEFAULT_STATE, hasRotated: true } }, async ({ page }) => {
    const baseScene = await sceneShot(page);
    const info0 = await domInfo(page);
    checkClosedFresh(info0, { rotated: true, canUndo: false });
    check(info0.attrs.undoDisabled === true, 'до добавления света история пуста');
    const rawBefore = await page.evaluate((key) => localStorage.getItem(key), KEY);

    await page.locator('#light-trigger').tap();
    await page.waitForSelector('#app[data-panel="open"]');
    await waitPanelOpaque(page);
    let ui = await domInfo(page);
    check(ui.attrs.lightNumber === '01' && ui.attrs.lampActive === 'primary', 'в панели одна лампа 01, она выбрана');
    check(ui.visible.lightAdd === true && ui.hidden.lampTile2 === true && ui.visible.lampTile2 === false, 'видны «Добавить свет» и одна лампа; вторая плитка скрыта');
    check(ui.attrs.orbitOtherHidden === true && ui.hidden.lightRemove === true, 'второй точки на схеме и удаления нет, пока второй лампы нет');
    check(JSON.stringify(ui.focusables) === JSON.stringify(['drawing-start', 'photo-save', 'light-animation', 'light-done', 'orbit', 'lamp-select-1', 'lamp-toggle-1', 'light-add', 'light-height', 'light-brightness', 'color-white', 'color-warm', 'color-cool', 'light-color-custom', 'light-type', 'light-modifier']), 'порядок фокуса в панели с одной лампой корректен (включая свой цвет, тип света и насадку)', { focusables: ui.focusables });
    check((await page.evaluate((key) => localStorage.getItem(key), KEY)) === rawBefore, 'открытие панели не переписывает сохранение');

    // 1. Тёплый цвет первой лампы.
    await page.locator('#color-warm').tap();
    await page.waitForTimeout(300);
    let state = await readStateAfterSave(page, 320);
    assertState(
      state,
      {
        version: 8,
        azimuth: 322,
        elevation: 36,
        primaryLight: { enabled: true, intensity: 100, color: 'warm' },
        secondLight: null,
      },
      0.001,
      'после выбора тёплого цвета первой лампой',
    );
    ui = await domInfo(page);
    check(pressedColors(ui).join(',') === 'warm' && checkedColors(ui).join(',') === 'warm', 'выбран «Тёплый»: нажатая кнопка и галочка только у него', { colors: ui.attrs.colors });
    const warmOnlyScene = await sceneShot(page, 'stage6-13-warm-only.png');
    const warmCmp = await compareScenes(baseScene, warmOnlyScene, PORTRAIT.width, PORTRAIT.height);
    check(warmCmp.interior.changedFraction > 0.5 && warmCmp.alpha.coreXor === 0, 'тёплый цвет меняет светотень без изменения силуэта', {
      changed: warmCmp.interior.changedFraction,
      coreXor: warmCmp.alpha.coreXor,
      xor: warmCmp.alpha.xor,
    });

    // 2. «Добавить свет»: появляется независимая вторая лампа, выбранная автоматически.
    await page.locator('#light-add').tap();
    await page.waitForTimeout(380);
    state = await readStateAfterSave(page, 320);
    assertState(
      state,
      {
        version: 8,
        yaw: 26,
        pitch: -3,
        zoom: 1,
        panX: 0,
        panY: 0,
        azimuth: 322,
        elevation: 36,
        primaryLight: { enabled: true, intensity: 100, color: 'warm' },
        secondLight: SECOND_LIGHT_DEFAULT,
        hasRotated: true,
      },
      0.001,
      'после «Добавить свет»: вторая лампа по умолчанию, первая не изменилась',
    );
    check(state !== null && state.secondLight !== null, 'вторая лампа сохраняется в состоянии');
    ui = await domInfo(page);
    check(ui.visible.lampTile2 === true && ui.hidden.lampTile2 === false && ui.hidden.lampTile3 === true && ui.visible.lightAdd === true && ui.hidden.lightAdd === false, 'после добавления видны обе лампы; третья плитка пока скрыта, «Добавить свет» остаётся для третьей лампы');
    check(ui.hidden.lightRemove === false && ui.visible.lightRemove === true, 'у второй лампы появилась кнопка удаления');
    check(ui.attrs.lightNumber === '02' && ui.attrs.lampActive === 'second', 'выбранная лампа стала второй, крупный номер — 02');
    check(ui.attrs.lamp2TileActive === 'true' && ui.attrs.lamp2Selected === 'true' && ui.attrs.lamp2State === 'вкл' && ui.attrs.lamp2TileEnabled === 'true', 'вторая плитка активна, включена и отмечена для VoiceOver');
    check(ui.attrs.lamp1TileActive === 'false' && ui.attrs.lamp1Selected === 'false' && ui.attrs.lamp1State === 'вкл', 'первая плитка осталась включённой, но не выбрана');
    check(ui.activeElement === 'lamp-select-2', 'после добавления фокус переведён на выбранную вторую лампу, а не потерян', { active: ui.activeElement });
    check(ui.attrs.orbitLabel === 'Лампа 02 вокруг головы, вид сверху', 'схема теперь управляет второй лампой (имя для VoiceOver)', { label: ui.attrs.orbitLabel });
    check(ui.attrs.orbitNow === '120', 'схема показывает азимут второй лампы 120°', { now: ui.attrs.orbitNow });
    check(ui.attrs.orbitText === describeLightText(120, 24), 'озвучка схемы соответствует второй лампе (120°, 24°)', { text: ui.attrs.orbitText });
    const secondPoint = lampPoint(120);
    let xy = translateXY(ui.attrs.lampTransform);
    assertNear(xy[0], secondPoint[0], 0.08, 'точка-лампа на схеме стоит на азимуте второй лампы 120° (x)');
    assertNear(xy[1], secondPoint[1], 0.08, 'точка-лампа на схеме стоит на азимуте второй лампы 120° (y)');
    const firstPoint = lampPoint(322);
    xy = translateXY(ui.attrs.orbitOtherTransform);
    check(ui.attrs.orbitOtherHidden === false && xy !== null, 'на схеме видна вторая точка — первая лампа');
    assertNear(xy[0], firstPoint[0], 0.08, 'точка первой лампы на схеме осталась на азимуте 322° (x)');
    assertNear(xy[1], firstPoint[1], 0.08, 'точка первой лампы на схеме осталась на азимуте 322° (y)');
    check(ui.attrs.heightValue === '61' && ui.attrs.heightText === describeElevationText(24), 'ползунок высоты показывает вторую лампу: 24°', { value: ui.attrs.heightValue, text: ui.attrs.heightText });
    check(ui.attrs.brightnessValue === '65%' && ui.attrs.brightnessText === '65%', 'ползунок яркости показывает вторую лампу: 65%', { value: ui.attrs.brightnessValue, text: ui.attrs.brightnessText });
    check(near(parseFloat(ui.attrs.brightnessFill), ((65 - 10) / 190) * 100, 0.1), 'заливка яркости соответствует 65 из 10…200', { fill: ui.attrs.brightnessFill });
    check(pressedColors(ui).join(',') === 'cool' && checkedColors(ui).join(',') === 'cool', 'у второй лампы выбран «Холодный» с галочкой; тёплый цвет первой не сброшен', { colors: ui.attrs.colors });
    check(ui.panelScroll.w <= ui.panelScroll.cw + 1, 'у панели с двумя лампами нет горизонтальной прокрутки (вертикальная прокрутка к новым строкам допустима)', ui.panelScroll);
    check(ui.overflowing.length === 0, 'подписи панели с двумя лампами не обрезаны', { overflowing: ui.overflowing });

    const bothDefaultScene = await sceneShot(page, 'stage6-13-two-lights.png');
    const bothCmp = await compareScenes(warmOnlyScene, bothDefaultScene, PORTRAIT.width, PORTRAIT.height);
    check(bothCmp.alpha.coreXor === 0, 'добавление второй лампы не меняет силуэт и ракурс', {
      coreXor: bothCmp.alpha.coreXor,
      xor: bothCmp.alpha.xor,
      iou: bothCmp.alpha.iou,
    });
    check(bothCmp.interior.changedFraction > 0.01, 'вторая лампа реально добавляет свет в сцену (изменение освещения > 1% пикселей)', { changed: bothCmp.interior.changedFraction });

    // 3. Яркость второй лампы: 65% → 70% (ArrowRight), первая не меняется.
    await page.locator('#light-brightness').focus();
    await page.locator('#light-brightness').press('ArrowRight');
    await page.waitForTimeout(280);
    state = await readStateAfterSave(page, 320);
    check(state.secondLight.intensity === 70 && state.primaryLight.intensity === 100, 'яркость второй лампы изменена на 70%, яркость первой осталась 100%', { second: state.secondLight.intensity, primary: state.primaryLight.intensity });
    ui = await domInfo(page);
    check(ui.attrs.brightnessValue === '70%' && ui.attrs.brightnessText === '70%', 'подпись и озвучка яркости показывают 70%', { value: ui.attrs.brightnessValue, text: ui.attrs.brightnessText });
    check(near(parseFloat(ui.attrs.brightnessFill), ((70 - 10) / 190) * 100, 0.1), 'заливка ползунка яркости обновилась до 70%', { fill: ui.attrs.brightnessFill });

    // 4. Положение второй лампы: азимут 120°→125°, высота 24°→29,5°; первая не двигается.
    await page.locator('#orbit').focus();
    await page.locator('#orbit').press('ArrowRight');
    await page.locator('#light-height').focus();
    for (let i = 0; i < 4; i += 1) await page.locator('#light-height').press('ArrowUp');
    await page.waitForTimeout(280);
    state = await readStateAfterSave(page, 320);
    check(state.secondLight.azimuth === 125 && near(state.secondLight.elevation, 29.5, 0.01), 'положение второй лампы изменено: 125°, 29,5°', { az: state.secondLight.azimuth, el: state.secondLight.elevation });
    check(state.azimuth === 322 && state.elevation === 36, 'положение первой лампы осталось 322°, 36°', { az: state.azimuth, el: state.elevation });
    ui = await domInfo(page);
    check(ui.attrs.orbitNow === '125' && ui.attrs.orbitText === describeLightText(125, 29.5), 'схема показывает новое положение второй лампы (125°, 29,5°)', { now: ui.attrs.orbitNow, text: ui.attrs.orbitText });
    const movedSecondPoint = lampPoint(125);
    xy = translateXY(ui.attrs.lampTransform);
    assertNear(xy[0], movedSecondPoint[0], 0.08, 'точка второй лампы на схеме сдвинулась на 125° (x)');
    assertNear(xy[1], movedSecondPoint[1], 0.08, 'точка второй лампы на схеме сдвинулась на 125° (y)');
    xy = translateXY(ui.attrs.orbitOtherTransform);
    assertNear(xy[0], firstPoint[0], 0.08, 'первая лампа на схеме осталась на месте (x)');
    assertNear(xy[1], firstPoint[1], 0.08, 'первая лампа на схеме осталась на месте (y)');
    const bothAdjustedScene = await sceneShot(page, 'stage6-13-both-adjust.png');
    const adjustedCmp = await compareScenes(bothDefaultScene, bothAdjustedScene, PORTRAIT.width, PORTRAIT.height);
    const adjustedDiff = await diffShots(bothDefaultScene, bothAdjustedScene);
    check(adjustedDiff.diffPixels > 1000 && adjustedCmp.alpha.coreXor === 0, 'новая яркость и положение второй лампы меняют светотень (больше 1000 пикселей), не меняя силуэт', {
      changedPixels: adjustedDiff.diffPixels,
      maxDiff: adjustedDiff.maxDiff,
      coreXor: adjustedCmp.alpha.coreXor,
      xor: adjustedCmp.alpha.xor,
    });
    const primarySnapshot = JSON.stringify({ light: state.primaryLight, azimuth: state.azimuth, elevation: state.elevation });
    const secondSnapshot = JSON.stringify(state.secondLight);

    // 5. Выключаем только вторую лампу — картина с одной первой лампой совпадает с прежней попиксельно.
    await page.locator('#lamp-toggle-2').tap();
    await page.waitForTimeout(300);
    const offSecond = await readStateAfterSave(page, 320);
    check(offSecond.secondLight.enabled === false && offSecond.primaryLight.enabled === true, 'выключена только вторая лампа: первая остаётся включённой', { second: offSecond.secondLight.enabled, primary: offSecond.primaryLight.enabled });
    check(
      JSON.stringify({ light: offSecond.primaryLight, azimuth: offSecond.azimuth, elevation: offSecond.elevation }) === primarySnapshot,
      'при выключении второй лампы положение, яркость и цвет первой не изменились',
    );
    check(
      JSON.stringify({ ...offSecond.secondLight, enabled: true }) === secondSnapshot,
      'у выключенной второй лампы сохранились её положение, яркость и цвет',
    );
    ui = await domInfo(page);
    check(ui.attrs.lamp2State === 'выкл' && ui.attrs.lamp2ToggleChecked === 'false' && ui.attrs.lamp2TileEnabled === 'false', 'интерфейс показывает вторую лампу выключенной (текст, switch, плитка)', { state: ui.attrs.lamp2State, checked: ui.attrs.lamp2ToggleChecked });
    check(ui.attrs.lamp1State === 'вкл' && ui.attrs.lamp1TileEnabled === 'true', 'первая лампа в интерфейсе по-прежнему включена');
    check(ui.attrs.lampActive === 'second' && ui.attrs.lightNumber === '02' && ui.attrs.lampActiveEnabled === 'false', 'выбранная вторая лампа остаётся выбранной и помечена выключенной');
    const offSecondScene = await sceneShot(page, 'stage6-13-second-off.png');
    const offSecondDiff = await diffShots(warmOnlyScene, offSecondScene);
    check(
      offSecondDiff.diffPixels === 0 && offSecondDiff.maxDiff === 0,
      'выключение второй лампы возвращает исходную картину с одной тёплой первой лампой (0 отличий попиксельно)',
      offSecondDiff,
    );

    // Включаем обратно — возвращается картина с двумя лампами.
    await page.locator('#lamp-toggle-2').tap();
    await page.waitForTimeout(300);
    const onSecond = await readStateAfterSave(page, 320);
    check(onSecond.secondLight.enabled === true && JSON.stringify(onSecond) === JSON.stringify(state), 'включение второй лампы возвращает её прежние настройки');
    const onSecondDiff = await diffShots(bothAdjustedScene, await sceneShot(page));
    check(onSecondDiff.diffPixels === 0 && onSecondDiff.maxDiff === 0, 'после повторного включения второй лампы кадр совпадает с прежним кадром двух ламп (0 отличий)', onSecondDiff);

    // 6. Первая лампа тоже выключается отдельно, вторая продолжает светить.
    await page.locator('#lamp-toggle-1').tap();
    await page.waitForTimeout(300);
    const offFirst = await readStateAfterSave(page, 320);
    check(offFirst.primaryLight.enabled === false && offFirst.secondLight.enabled === true, 'первая лампа выключена отдельно, вторая остаётся включённой', { first: offFirst.primaryLight.enabled, second: offFirst.secondLight.enabled });
    ui = await domInfo(page);
    check(ui.attrs.lamp1State === 'выкл' && ui.attrs.lamp1ToggleChecked === 'false' && ui.attrs.lamp2State === 'вкл' && ui.attrs.lamp2ToggleChecked === 'true', 'интерфейс отражает выключенную первую и включённую вторую', { first: ui.attrs.lamp1State, second: ui.attrs.lamp2State });
    check(ui.attrs.lampActive === 'second' && ui.attrs.lampActiveEnabled === 'true', 'выбранная вторая лампа остаётся активной и включённой');
    const firstOffScene = await sceneShot(page);
    const firstOffCmp = await compareScenes(bothAdjustedScene, firstOffScene, PORTRAIT.width, PORTRAIT.height);
    check(firstOffCmp.interior.changedFraction > 0.25 && firstOffCmp.alpha.coreXor === 0, 'выключение первой лампы заметно меняет светотень, вторая лампа остаётся источником света', {
      changed: firstOffCmp.interior.changedFraction,
      coreXor: firstOffCmp.alpha.coreXor,
      xor: firstOffCmp.alpha.xor,
    });
    check(JSON.stringify(offFirst.secondLight) === JSON.stringify(state.secondLight), 'выключение первой лампы не изменило настройки второй');
    await page.locator('#lamp-toggle-1').tap();
    await page.waitForTimeout(300);
    const backOnFirst = await readStateAfterSave(page, 320);
    check(JSON.stringify(backOnFirst) === JSON.stringify(state), 'включение первой лампы возвращает обе лампы к прежним настройкам');
    check((await diffShots(bothAdjustedScene, await sceneShot(page))).diffPixels === 0, 'после включения первой лампы кадр снова совпадает с исходным кадром двух ламп');

    // 7. Выбор первой лампы: её настройки открываются в панели, вторая не меняется.
    await page.locator('#lamp-select-1').tap();
    await page.waitForTimeout(220);
    ui = await domInfo(page);
    check(ui.attrs.lightNumber === '01' && ui.attrs.lampActive === 'primary' && ui.activeElement === 'lamp-select-1', 'выбрана первая лампа: номер 01, фокус на её кнопке', { number: ui.attrs.lightNumber, active: ui.activeElement });
    check(ui.attrs.orbitLabel === 'Лампа 01 вокруг головы, вид сверху' && ui.attrs.orbitNow === '322' && ui.attrs.orbitText === describeLightText(322, 36), 'схема переключилась на первую лампу (322°, 36°)', { label: ui.attrs.orbitLabel, text: ui.attrs.orbitText });
    check(ui.attrs.brightnessValue === '100%' && pressedColors(ui).join(',') === 'warm', 'панель показывает яркость 100% и тёплый цвет первой лампы', { brightness: ui.attrs.brightnessValue, colors: pressedColors(ui) });
    xy = translateXY(ui.attrs.orbitOtherTransform);
    const otherSecondPoint = lampPoint(125);
    assertNear(xy[0], otherSecondPoint[0], 0.08, 'на схеме вторая (невыбранная) лампа отмечена на 125° (x)');
    assertNear(xy[1], otherSecondPoint[1], 0.08, 'на схеме вторая (невыбранная) лампа отмечена на 125° (y)');
    check(ui.attrs.lamp1TileActive === 'true' && ui.attrs.lamp2TileActive === 'false' && ui.attrs.lamp1Selected === 'true' && ui.attrs.lamp2Selected === 'false', 'активная плитка переключилась на первую лампу');

    await page.locator('#light-brightness').focus();
    await page.locator('#light-brightness').press('ArrowLeft');
    await page.locator('#orbit').focus();
    await page.locator('#orbit').press('ArrowLeft');
    await page.waitForTimeout(300);
    state = await readStateAfterSave(page, 320);
    check(state.primaryLight.intensity === 95 && state.primaryLight.color === 'warm' && state.primaryLight.enabled === true, 'у первой лампы яркость 95%, цвет тёплый, включена', state.primaryLight);
    check(state.azimuth === 317 && state.elevation === 36, 'положение первой лампы изменено на 317°, 36°', { az: state.azimuth, el: state.elevation });
    check(JSON.stringify(state.secondLight) === secondSnapshot, 'изменение первой лампы не затронуло вторую (125°, 29,5°, 70%, холодный)', state.secondLight);
    const editedBothScene = await sceneShot(page, 'stage6-13-both-edited.png');
    check((await diffShots(bothAdjustedScene, editedBothScene)).diffPixels > 0, 'изменение яркости и положения первой лампы меняет кадр двух ламп');

    // 8. Удаление второй лампы: остаётся первая со своими настройками; отмена возвращает вторую.
    await page.locator('#lamp-toggle-2').tap();
    await page.waitForTimeout(280);
    const primaryOnly = await readStateAfterSave(page, 320);
    check(primaryOnly.secondLight.enabled === false, 'перед удалением вторая лампа выключена');
    const primaryOnlyScene = await sceneShot(page);
    await page.locator('#light-remove').tap();
    await page.waitForTimeout(320);
    const removed = await readStateAfterSave(page, 320);
    check(removed.secondLight === null, 'вторая лампа удалена из состояния');
    check(
      JSON.stringify({ light: removed.primaryLight, azimuth: removed.azimuth, elevation: removed.elevation }) ===
        JSON.stringify({ light: primaryOnly.primaryLight, azimuth: primaryOnly.azimuth, elevation: primaryOnly.elevation }),
      'удаление второй лампы не изменило первую лампу (тёплая, 95%, 317°, 36°)',
    );
    ui = await domInfo(page);
    check(ui.hidden.lampTile2 === true && ui.visible.lampTile2 === false && ui.hidden.lightAdd === false && ui.visible.lightAdd === true && ui.hidden.lightRemove === true, 'после удаления осталась одна лампа, «Добавить свет» снова видна, удаление скрыто');
    check(ui.attrs.lightNumber === '01' && ui.attrs.lampActive === 'primary' && ui.attrs.orbitOtherHidden === true, 'панель и схема вернулись к одной первой лампе', { number: ui.attrs.lightNumber, otherHidden: ui.attrs.orbitOtherHidden });
    check(ui.activeElement === 'lamp-select-1', 'после удаления второй лампы фокус переведён на первую лампу', { active: ui.activeElement });
    const afterRemoveScene = await sceneShot(page, 'stage6-13-after-remove.png');
    const removeCmp = await diffShots(primaryOnlyScene, afterRemoveScene);
    check(removeCmp.diffPixels === 0 && removeCmp.maxDiff === 0, 'удаление выключенной второй лампы не меняет кадр с одной первой лампой (0 отличий)', removeCmp);

    await page.locator('#undo').tap();
    await page.waitForTimeout(320);
    const undoRemove = await readStateAfterSave(page, 320);
    check(undoRemove.secondLight !== null && undoRemove.secondLight.enabled === false && undoRemove.secondLight.azimuth === 125 && near(undoRemove.secondLight.elevation, 29.5, 0.01) && undoRemove.secondLight.intensity === 70 && undoRemove.secondLight.color === 'cool', 'отмена удаления возвращает вторую лампу со всеми её настройками', undoRemove.secondLight);
    check(JSON.stringify({ light: undoRemove.primaryLight, azimuth: undoRemove.azimuth, elevation: undoRemove.elevation }) === JSON.stringify({ light: removed.primaryLight, azimuth: removed.azimuth, elevation: removed.elevation }), 'отмена удаления не меняет первую лампу');
    ui = await domInfo(page);
    check(ui.visible.lampTile2 === true && ui.visible.lightAdd === true && ui.attrs.lamp2State === 'выкл' && ui.attrs.lampActive === 'primary', 'после отмены удаления обе плитки на месте, «Добавить свет» снова доступна для третьей, вторая выключена, выбрана первая');
    check((await diffShots(primaryOnlyScene, await sceneShot(page))).diffPixels === 0, 'кадр после отмены удаления совпадает с кадром с выключенной второй лампой');

    // Включаем вторую обратно, чтобы сохранить сцену с двумя включёнными лампами.
    await page.locator('#lamp-toggle-2').tap();
    await page.waitForTimeout(320);
    const finalState = await readStateAfterSave(page, 340);
    check(finalState.secondLight.enabled === true && finalState.secondLight.azimuth === 125 && finalState.secondLight.intensity === 70, 'вторая лампа снова включена со всеми настройками');
    check(finalState.primaryLight.intensity === 95 && finalState.azimuth === 317 && finalState.primaryLight.color === 'warm', 'первая лампа сохраняет тёплый цвет, яркость 95% и азимут 317°');
    const finalScene = await sceneShot(page, 'stage6-13-final-two-lights.png');
    serialize(section, {
      acceptance: {
        warmOnlyBytes: warmOnlyScene.length,
        bothDefaultBytes: bothDefaultScene.length,
        bothAdjustedBytes: bothAdjustedScene.length,
        warmChangeFraction: round(warmCmp.interior.changedFraction, 4),
        secondAddChangeFraction: round(bothCmp.interior.changedFraction, 4),
        secondOffDiff: offSecondDiff.diffPixels,
        secondOnDiff: onSecondDiff.diffPixels,
        firstOffChange: round(firstOffCmp.interior.changedFraction, 4),
        afterRemoveSceneDiff: removeCmp.diffPixels,
        finalState,
        artifacts: ['stage6-13-warm-only.png', 'stage6-13-two-lights.png', 'stage6-13-both-adjust.png', 'stage6-13-second-off.png', 'stage6-13-both-edited.png', 'stage6-13-final-two-lights.png'],
      },
    });

    // 9. Перезагрузка: обе лампы и все их параметры сохраняются; выбор лампы — только интерфейс.
    await reloadScene(page);
    const persisted = await readState(page);
    assertState(persisted, finalState, 0.001, 'после перезагрузки сохранились обе лампы и все их параметры');
    check((await diffShots(finalScene, await sceneShot(page))).diffPixels === 0, 'после перезагрузки кадр с двумя лампами совпадает попиксельно');
    checkClosedFresh(await domInfo(page), { rotated: true, canUndo: false });
    await page.locator('#light-trigger').tap();
    await page.waitForSelector('#app[data-panel="open"]');
    await page.waitForTimeout(340);
    ui = await domInfo(page);
    check(ui.visible.lampTile2 === true && ui.visible.lightAdd === true && ui.attrs.lightNumber === '01' && ui.attrs.lampActive === 'primary', 'после перезагрузки панель открывается с двумя лампами и доступной «Добавить свет»; выбрана первая (выбор в память не пишется)');
    check(ui.attrs.lamp1TileEnabled === 'true' && ui.attrs.lamp2TileEnabled === 'true' && ui.attrs.lamp1State === 'вкл' && ui.attrs.lamp2State === 'вкл', 'обе лампы после перезагрузки включены');
    check(ui.attrs.lamp1TileActive === 'true' && ui.attrs.lamp2TileActive === 'false', 'первая плитка активна после перезагрузки');
    check(ui.attrs.orbitOtherHidden === false && ui.attrs.orbitLabel === 'Лампа 01 вокруг головы, вид сверху', 'на схеме после перезагрузки обе лампы, управление первой');
    check(ui.attrs.brightnessValue === '95%' && pressedColors(ui).join(',') === 'warm' && ui.attrs.orbitNow === '317', 'панель после перезагрузки показывает настройки первой лампы (95%, тёплый, 317°)');
    await page.locator('#lamp-select-2').tap();
    await page.waitForTimeout(200);
    ui = await domInfo(page);
    check(ui.attrs.lightNumber === '02' && ui.attrs.lampActive === 'second' && ui.attrs.brightnessValue === '70%' && pressedColors(ui).join(',') === 'cool' && ui.attrs.orbitNow === '125', 'после перезагрузки настройки второй лампы на месте (70%, холодный, 125°)');
    check(ui.attrs.lamp1TileActive === 'false' && ui.attrs.lamp2TileActive === 'true', 'выбор второй лампы после перезагрузки работает');

    // 10. «В Фото» с двумя лампами: второй свет входит в PNG, выключение возвращает прежний снимок.
    await installShareStub(page, 'resolve');
    await openPhotoFormat(page);
    const photoBoth = await shareViaFormat(page, '2:3', 1);
    await waitNoticeShown(page);
    await page.waitForTimeout(100);
    const pngBoth = pngInfo(photoBoth.buffer);
    check(pngBoth.isPng && pngBoth.width === 1572 && pngBoth.height === 2358, 'снимок 2:3 с двумя лампами — настоящий PNG 1572×2358', pngBoth);
    const photoBothStats = await opaqueStats(photoBoth.buffer);
    check(
      photoBothStats.nonOpaque === 0 && photoBothStats.minLuma < 80 && photoBothStats.maxLuma > 180 && photoBothStats.sdLuma > 10,
      'PNG с двумя лампами непрозрачный, с объёмной светотенью',
      photoBothStats,
    );
    fs.writeFileSync(path.join(OUT, 'stage6-13-photo-two-lights.png'), photoBoth.buffer);
    metrics.artifacts['stage6-13-photo-two-lights.png'] = photoBoth.buffer.length;
    const afterPhotoState = await readStateAfterSave(page, 300);
    assertState(afterPhotoState, finalState, 0.001, 'снимок с двумя лампами не меняет сцену и не добавляет шагов');

    await page.locator('#lamp-toggle-2').tap();
    await page.waitForTimeout(320);
    await openPhotoFormat(page);
    const photoPrimary = await shareViaFormat(page, '2:3', 2);
    await waitNoticeShown(page);
    await page.waitForTimeout(120);
    const photoCmp = await diffShots(photoBoth.buffer, photoPrimary.buffer);
    check(photoCmp.diffPixels > 5000, 'выключение второй лампы меняет уже готовый PNG: второй источник действительно входит в снимок', { changedPixels: photoCmp.diffPixels, maxDiff: photoCmp.maxDiff });
    fs.writeFileSync(path.join(OUT, 'stage6-13-photo-primary-only.png'), photoPrimary.buffer);
    metrics.artifacts['stage6-13-photo-primary-only.png'] = photoPrimary.buffer.length;

    await page.locator('#lamp-toggle-2').tap();
    await page.waitForTimeout(320);
    await openPhotoFormat(page);
    const photoAgain = await shareViaFormat(page, '2:3', 3);
    await waitNoticeShown(page);
    const photoAgainCmp = await diffShots(photoBoth.buffer, photoAgain.buffer);
    check(photoAgainCmp.diffPixels === 0 && photoAgainCmp.maxDiff === 0, 'после включения второй лампы PNG снова попиксельно совпадает с первым снимком двух ламп', photoAgainCmp);
    const stateAfterPhotos = await readStateAfterSave(page, 300);
    check(stateAfterPhotos.secondLight.enabled === true && stateAfterPhotos.primaryLight.intensity === 95 && stateAfterPhotos.azimuth === 317, 'после трёх снимков обе лампы и их настройки на месте', { primary: stateAfterPhotos.primaryLight, second: stateAfterPhotos.secondLight, azimuth: stateAfterPhotos.azimuth });
    check(
      (await page.evaluate(() => window.__shareCalls.length)) === 3 &&
        (await page.evaluate((key) => JSON.parse(localStorage.getItem(key)).secondLight.enabled, KEY)) === true,
      'системное меню вызывалось три раза, сохранённая сцена с двумя лампами не пострадала',
    );
    serialize(section, {
      reload: {
        state: persisted,
        sceneDiff: 0,
        panelSelection: 'primary',
        secondSettingsAfterSelect: { brightness: 70, color: 'cool', azimuth: 125 },
      },
      photo: {
        dims: pngBoth,
        opaque: photoBothStats,
        bothVsPrimaryChanged: photoCmp.diffPixels,
        bothVsAgainSame: photoAgainCmp.diffPixels === 0,
        shareCalls: 3,
        artifacts: ['stage6-13-photo-two-lights.png', 'stage6-13-photo-primary-only.png'],
      },
    });
  });

  /* --- B. Отмена: добавление, яркость, цвет, включение и положение второй лампы — по одному шагу --- */
  await withSession({ viewport: PORTRAIT, seed: { ...DEFAULT_STATE, hasRotated: true } }, async ({ page }) => {
    const baseScene = await sceneShot(page);
    await page.locator('#light-trigger').tap();
    await page.waitForSelector('#app[data-panel="open"]');
    await waitPanelOpaque(page);
    await page.locator('#light-add').tap();
    await page.waitForTimeout(340);
    const addedState = await readStateAfterSave(page, 300);
    assertState(addedState, { version: 8, primaryLight: DEFAULT_STATE.primaryLight, secondLight: SECOND_LIGHT_DEFAULT }, 0.001, 'B: после добавления вторая лампа по умолчанию');
    const twoDefaultScene = await sceneShot(page);

    // Отмена добавления: лампы снова одна, кадр — исходный.
    await page.locator('#undo').tap();
    await page.waitForTimeout(280);
    let snap = await syncSnapshot(page);
    check(snap.state.secondLight === null && snap.state.primaryLight.enabled === true, 'B: одна отмена убирает добавленную вторую лампу');
    let ui = await domInfo(page);
    check(ui.hidden.lampTile2 === true && ui.visible.lightAdd === true && ui.attrs.lightNumber === '01' && ui.attrs.orbitOtherHidden === true, 'B: после отмены добавления интерфейс снова показывает одну лампу', { addHidden: ui.hidden.lightAdd, tile2Hidden: ui.hidden.lampTile2 });
    check(snap.undoDisabled === true, 'B: после отмены добавления история пуста');
    check((await diffShots(baseScene, await sceneShot(page))).diffPixels === 0, 'B: после отмены добавления кадр снова совпадает с исходным');

    // Снова добавляем вторую и проверяем один шаг на перетаскивание ползунка яркости.
    await page.locator('#light-add').tap();
    await page.waitForTimeout(320);
    await page.evaluate(() => {
      window.__brightnessInputs = 0;
      document.getElementById('light-brightness').addEventListener('input', () => {
        window.__brightnessInputs += 1;
      });
    });
    const slider = (await domInfo(page)).rects.brightness;
    const sliderY = slider.top + slider.height / 2;
    await touchDrag(
      page,
      { x: slider.left + slider.width * 0.29, y: sliderY },
      { x: slider.left + slider.width * 0.8, y: sliderY },
      { steps: 12, hold: 16 },
    );
    const inputsCount = await page.evaluate(() => window.__brightnessInputs);
    check(inputsCount >= 3, 'B: перетаскивание ползунка яркости порождает несколько событий input', { inputsCount });
    await page.waitForTimeout(120);
    const draggedState = await readStateAfterSave(page, 320);
    check(draggedState.secondLight.intensity > 100 && draggedState.primaryLight.intensity === 100, 'B: перетаскивание яркости изменило только вторую лампу', { second: draggedState.secondLight.intensity, primary: draggedState.primaryLight.intensity });
    ui = await domInfo(page);
    check(ui.attrs.brightnessValue === `${Math.round(draggedState.secondLight.intensity)}%`, 'B: подпись яркости синхронна состоянию после перетаскивания', { shown: ui.attrs.brightnessValue, value: draggedState.secondLight.intensity });
    check(ui.attrs.undoDisabled === false, 'B: после перетаскивания яркости «Отменить» доступна');
    await page.locator('#undo').tap();
    await page.waitForTimeout(280);
    snap = await syncSnapshot(page);
    check(snap.state.secondLight !== null && snap.state.secondLight.intensity === 65 && snap.state.primaryLight.intensity === 100, 'B: одна отмена возвращает яркость второй лампы 65%, не удаляя её и не меняя первую', { state: snap.state.secondLight });
    await waitFrames(page, 2);
    check((await diffShots(twoDefaultScene, await sceneShot(page))).diffPixels === 0, 'B: после отмены перетаскивания яркости кадр снова совпадает с исходным кадром двух ламп');

    // Цвет второй лампы — один шаг.
    await page.locator('#color-warm').tap();
    await page.waitForTimeout(280);
    let state = await readStateAfterSave(page, 300);
    check(state.secondLight.color === 'warm' && state.primaryLight.color === 'white', 'B: цвет второй лампы изменён на тёплый, первая осталась белой');
    await page.locator('#undo').tap();
    await page.waitForTimeout(260);
    state = await readState(page);
    check(state.secondLight.color === 'cool' && state.primaryLight.color === 'white', 'B: отмена цвета вернула второй лампе холодный цвет');
    check((await diffShots(twoDefaultScene, await sceneShot(page))).diffPixels === 0, 'B: кадр после отмены цвета совпал с исходным');

    // Включение/выключение второй лампы — отдельный шаг.
    await page.locator('#lamp-toggle-2').tap();
    await page.waitForTimeout(260);
    state = await readState(page);
    check(state.secondLight.enabled === false, 'B: выключение второй лампы изменило её enabled');
    await page.locator('#undo').tap();
    await page.waitForTimeout(260);
    state = await readState(page);
    check(state.secondLight.enabled === true && state.primaryLight.enabled === true, 'B: отмена включила вторую лампу обратно');
    check((await diffShots(twoDefaultScene, await sceneShot(page))).diffPixels === 0, 'B: после отмены выключения кадр снова совпал с исходным кадром двух ламп');

    // Клавиатурное изменение положения второй лампы — отдельный шаг.
    await page.locator('#orbit').focus();
    await page.locator('#orbit').press('ArrowRight');
    await page.waitForTimeout(260);
    state = await readState(page);
    check(state.secondLight.azimuth === 125 && state.azimuth === 322, 'B: ArrowRight сдвинул только вторую лампу на 125°, первая осталась 322°');
    await page.locator('#undo').tap();
    await page.waitForTimeout(260);
    state = await readState(page);
    check(state.secondLight.azimuth === 120, 'B: отмена вернула азимут второй лампы 120°');
    check((await diffShots(twoDefaultScene, await sceneShot(page))).diffPixels === 0, 'B: после отмены положения кадр совпал с исходным кадром двух ламп');

    serialize(section, {
      undo: {
        brightnessInputs: inputsCount,
        brightnessAfterDrag: draggedState.secondLight.intensity,
        stepByStepUndo: true,
        finalSecondLight: state.secondLight,
      },
    });
  });

  /* --- C. Вёрстка панели с двумя лампами в альбоме и узком окне --- */
  for (const [name, viewport] of [
    ['landscape', LANDSCAPE],
    ['narrow', NARROW],
  ]) {
    await withSession({ viewport, seed: { ...DEFAULT_STATE, hasRotated: true } }, async ({ page }) => {
      const baseInfo = await domInfo(page);
      const beforeScene = await sceneShot(page);
      await page.locator('#light-trigger').tap();
      await page.waitForSelector('#app[data-panel="open"]');
      await page.waitForTimeout(340);
      await page.locator('#light-add').tap();
      await page.waitForTimeout(360);
      const ui = await domInfo(page);
      const p = ui.rects.panel;
      check(p.left >= -0.5 && p.top >= -0.5 && p.right <= viewport.width + 0.5 && p.bottom <= viewport.height + 0.5, `13-${name}: панель с двумя лампами целиком в пределах экрана`, p);
      check(ui.panelScroll.w <= ui.panelScroll.cw + 1, `13-${name}: горизонтальной прокрутки панели с двумя лампами нет (новые строки доступны вертикальной прокруткой)`, ui.panelScroll);
      check(ui.overflowing.length === 0, `13-${name}: подписи панели с двумя лампами не обрезаны`, { overflowing: ui.overflowing });
      check(ui.attrs.lightNumber === '02' && ui.attrs.lampActive === 'second' && ui.visible.lampTile2 && ui.visible.lightAdd && ui.hidden.lampTile3 && ui.visible.lightRemove, `13-${name}: после добавления выбрана вторая лампа, обе плитки, удаление и «Добавить свет» (для третьей) видны`, { number: ui.attrs.lightNumber, active: ui.attrs.lampActive });
      check(ui.attrs.colors.every((color) => color.label && color.label.length > 0), `13-${name}: подписи трёх цветов на месте`, ui.attrs.colors);
      for (const [label, r] of [
        ['первая лампа', ui.rects.lampSelect1],
        ['выключатель первой', ui.rects.lampToggle1],
        ['вторая лампа', ui.rects.lampSelect2],
        ['выключатель второй', ui.rects.lampToggle2],
        ['удалить вторую', ui.rects.lightRemove],
        ...ui.rects.colorChips.map((rect, index) => [`цвет ${index + 1}`, rect]),
        ['яркость', ui.rects.brightness],
        ['высота', ui.rects.height],
      ]) {
        check(
          r.left >= p.left - 0.5 && r.right <= p.right + 0.5 && r.top >= p.top - 0.5 && r.bottom <= p.bottom + 0.5,
          `13-${name}: «${label}» целиком внутри панели`,
          { r, p },
        );
        check(r.width >= 44 && r.height >= 44, `13-${name}: «${label}» — зона не меньше 44×44`, r);
      }
      const openScene = await sceneShot(page);
      const single = await analyzeSingle(openScene, viewport.width, viewport.height);
      const bbox = single.alpha.bboxCss;
      if (name === 'landscape') check(p.left - bbox[2] >= 16, '13-landscape: панель с двумя лампами не перекрывает голову (зазор ≥ 16 px)', { gap: round(p.left - bbox[2]), p, bbox });
      else check(p.top - bbox[3] >= 16, '13-narrow: панель с двумя лампами не перекрывает голову (зазор ≥ 16 px)', { gap: round(p.top - bbox[3]), p, bbox });
      const openCmp = await diffShots(beforeScene, openScene);
      check(openCmp.diffPixels > 100, `13-${name}: вторая лампа реально меняет освещение кадра`, { changed: openCmp.diffPixels });
      check(ui.attrs.lamp1TileEnabled === 'true' && ui.attrs.lamp1State === 'вкл' && ui.attrs.lamp2TileEnabled === 'true' && ui.attrs.lamp2State === 'вкл', `13-${name}: обе лампы включены и их состояние читается`, { first: ui.attrs.lamp1State, second: ui.attrs.lamp2State });
      await fullShot(page, `stage6-13-panel-two-lamps-${name}.png`);
      void baseInfo;
      record(section, `layout_${name}`, { panel: p, panelScroll: ui.panelScroll, number: ui.attrs.lightNumber, active: ui.attrs.lampActive, slots: { first: ui.rects.lampSelect1, second: ui.rects.lampSelect2 }, brightness: ui.rects.brightness, artifact: `stage6-13-panel-two-lamps-${name}.png` });
    });
  }

  const current = metrics.sections[section] ?? {};
  serialize(section, { ...current });
}

/* ------------------------------------------------------------------ */
/* 14. Поворот головы после работы со светом (замечание с iPad)        */
/* ------------------------------------------------------------------ */

async function sectionRotationAfterLight(shared) {
  const section = '14. Поворот после работы со светом';
  await withSession({ viewport: PORTRAIT }, async ({ page }) => {
    const initial = await sceneShot(page);
    const rawBefore = await readState(page);
    check(rawBefore === null, 'в начале раздела история и сохранение пусты');

    // 1. Обычный поворот одним пальцем до работы со светом.
    await touchDrag(page, { x: 410, y: 440 }, { x: 470, y: 460 }, { steps: 8, hold: 14 });
    let state = await readStateAfterSave(page, 360);
    check(state !== null && state.hasRotated === true, 'первое касание повернуло голову и отметило hasRotated');
    assertNear(state.yaw, 26 + 60 * 0.32, 1, 'первый поворот: yaw вырос на 60 px × 0.32°/px');
    assertNear(state.pitch, -3 + 20 * 0.3, 1, 'первый поворот: наклон вырос на 20 px × 0.3°/px');
    const afterFirst = await sceneShot(page);
    const firstCmp = await compareScenes(initial, afterFirst, PORTRAIT.width, PORTRAIT.height);
    check(firstCmp.interior.changedFraction > 0.2, 'первый поворот заметно меняет кадр', firstCmp.interior);
    const firstYaw = state.yaw;
    const firstPitch = state.pitch;

    // 2. Открываем «Свет», добавляем вторую лампу; голова и ракурс на месте.
    await page.locator('#light-trigger').tap();
    await page.waitForSelector('#app[data-panel="open"]');
    await page.waitForTimeout(360);
    await page.locator('#light-add').tap();
    await page.waitForTimeout(380);
    state = await readStateAfterSave(page, 320);
    check(
      state !== null &&
        state.secondLight !== null &&
        state.secondLight.enabled === true &&
        state.secondLight.azimuth === 120 &&
        state.secondLight.elevation === 24,
      'после «Добавить свет» вторая лампа включена в положении сзади справа (120°, 24°)',
      state && state.secondLight,
    );
    assertNear(state.yaw, firstYaw, 0.01, 'добавление света не меняет уже выбранный поворот головы (yaw)');
    assertNear(state.pitch, firstPitch, 0.01, 'добавление света не меняет уже выбранный наклон (pitch)');
    const withTwoLights = await sceneShot(page);
    const lightCmp = await compareScenes(afterFirst, withTwoLights, PORTRAIT.width, PORTRAIT.height);
    check(lightCmp.interior.changedFraction > 0.01, 'вторая лампа реально меняет освещение нового бюста (> 1% пикселей)', lightCmp.interior);

    // 3. Сразу после добавления света ведём одним пальцем по холсту при открытой панели.
    await touchDrag(page, { x: 400, y: 450 }, { x: 440, y: 465 }, { steps: 7, hold: 14 });
    state = await readStateAfterSave(page, 360);
    assertNear(state.yaw, firstYaw + 40 * 0.32, 1, 'после добавления второй лампы палец снова вращает голову (yaw)');
    assertNear(state.pitch, firstPitch + 15 * 0.3, 1, 'после добавления второй лампы палец снова наклоняет голову (pitch)');
    check(state.secondLight !== null && state.secondLight.enabled === true, 'поворот после добавления света не выключил вторую лампу');
    const afterLightDrag = await sceneShot(page);
    const lightDragCmp = await compareScenes(withTwoLights, afterLightDrag, PORTRAIT.width, PORTRAIT.height);
    check(lightDragCmp.interior.changedFraction > 0.2, 'поворот после добавления света действительно перерисовал голову', lightDragCmp.interior);
    const beforeAdjust = { yaw: state.yaw, pitch: state.pitch };

    // 4. Настраиваем обе лампы (яркость, высота, азимут) — кадр не замирает.
    await page.locator('#light-brightness').focus();
    await page.locator('#light-brightness').press('ArrowRight');
    await page.locator('#light-brightness').press('ArrowRight');
    await page.locator('#light-height').focus();
    await page.locator('#light-height').press('ArrowUp');
    await page.locator('#orbit').focus();
    await page.locator('#orbit').press('ArrowRight');
    await page.waitForTimeout(380);
    state = await readStateAfterSave(page, 340);
    check(
      state.secondLight !== null &&
        state.secondLight.intensity === 75 &&
        state.secondLight.azimuth === 125 &&
        near(state.secondLight.elevation, 25.6, 0.02),
      'настройки второй лампы применились: 75%, 125°, 25,6°',
      state.secondLight,
    );
    assertNear(state.yaw, beforeAdjust.yaw, 0.01, 'настройка света не сбивает поворот головы');
    assertNear(state.pitch, beforeAdjust.pitch, 0.01, 'настройка света не сбивает наклон головы');
    const adjustedScene = await sceneShot(page);
    const adjustDiff = await diffShots(afterLightDrag, adjustedScene);
    check(adjustDiff.diffPixels > 1000, 'изменение яркости/положения второй лампы перерисовало кадр', adjustDiff);
    const adjustedFirstLight = state.primaryLight;
    const adjustedSecondLight = state.secondLight;

    // 5. Закрываем панель «Готово» и снова вращаем одним пальцем.
    await page.locator('#light-done').tap();
    await page.waitForSelector('#app[data-panel="closed"]');
    await page.waitForTimeout(320);
    await touchDrag(page, { x: 420, y: 430 }, { x: 460, y: 445 }, { steps: 7, hold: 14 });
    state = await readStateAfterSave(page, 360);
    assertNear(state.yaw, beforeAdjust.yaw + 40 * 0.32, 1, 'после «Готово» палец снова вращает голову (yaw)');
    assertNear(state.pitch, beforeAdjust.pitch + 15 * 0.3, 1, 'после «Готово» палец снова наклоняет голову (pitch)');
    check(
      JSON.stringify(state.primaryLight) === JSON.stringify(adjustedFirstLight) &&
        JSON.stringify(state.secondLight) === JSON.stringify(adjustedSecondLight),
      'поворот после закрытия панели не меняет настройки обеих ламп',
    );
    const afterPanelClosed = await sceneShot(page);
    check(
      (await diffShots(adjustedScene, afterPanelClosed)).diffPixels > 1000,
      'после закрытия панели поворот действительно изменил кадр',
    );
    const beforeStaleYaw = state.yaw;

    // 6. Имитируем сбой Safari: pointerup потерян, а следующий палец снова основной.
    await page.evaluate(() => {
      const canvas = document.getElementById('scene');
      const fire = (type, id, x, y) => {
        canvas.dispatchEvent(
          new PointerEvent(type, {
            pointerId: id,
            pointerType: 'touch',
            isPrimary: true,
            bubbles: true,
            cancelable: true,
            clientX: x,
            clientY: y,
            buttons: type === 'pointerup' ? 0 : 1,
          }),
        );
      };
      fire('pointerdown', 51, 400, 430);
      fire('pointermove', 51, 450, 430);
      // pointerup намеренно не отправляем — указатель 51 «завис» в трекере.
    });
    await page.waitForTimeout(160);
    let staleState = await readStateAfterSave(page, 360);
    assertNear(staleState.yaw, beforeStaleYaw + 50 * 0.32, 0.2, 'зависший указатель 51 успел повернуть голову на 16°');

    await page.evaluate(() => {
      const canvas = document.getElementById('scene');
      const fire = (type, id, x, y) => {
        canvas.dispatchEvent(
          new PointerEvent(type, {
            pointerId: id,
            pointerType: 'touch',
            isPrimary: true,
            bubbles: true,
            cancelable: true,
            clientX: x,
            clientY: y,
            buttons: type === 'pointerup' ? 0 : 1,
          }),
        );
      };
      // Новое основное касание при «зависшем» 51: трекер обязан начать новый поворот,
      // а не считать это вторым пальцем и не пытаться масштабировать.
      fire('pointerdown', 52, 400, 430);
      fire('pointermove', 52, 430, 430);
      fire('pointerup', 52, 430, 430);
    });
    await page.waitForTimeout(180);
    state = await readStateAfterSave(page, 360);
    assertNear(
      state.yaw,
      staleState.yaw + 30 * 0.32,
      0.2,
      'новое основное касание после потерянного pointerup снова вращает голову, а не замирает',
    );
    assertNear(state.zoom, 1, 0.0001, 'сброс зависшего указателя не вызвал ложный pinch (zoom = 1)');
    check(
      JSON.stringify(state.primaryLight) === JSON.stringify(adjustedFirstLight) &&
        JSON.stringify(state.secondLight) === JSON.stringify(adjustedSecondLight),
      'восстановление после зависшего указателя не меняет лампы',
    );

    // 7. pointerup вне холста (например, палец ушёл на панель) тоже завершает жест.
    await page.evaluate(() => {
      const canvas = document.getElementById('scene');
      const down = new PointerEvent('pointerdown', {
        pointerId: 53,
        pointerType: 'touch',
        isPrimary: true,
        bubbles: true,
        cancelable: true,
        clientX: 400,
        clientY: 430,
        buttons: 1,
      });
      const move = new PointerEvent('pointermove', {
        pointerId: 53,
        pointerType: 'touch',
        isPrimary: true,
        bubbles: true,
        cancelable: true,
        clientX: 425,
        clientY: 430,
        buttons: 1,
      });
      canvas.dispatchEvent(down);
      canvas.dispatchEvent(move);
      // Без захвата холста pointerup приходит уже на body — ловим его на window.
      document.body.dispatchEvent(
        new PointerEvent('pointerup', {
          pointerId: 53,
          pointerType: 'touch',
          isPrimary: true,
          bubbles: true,
          cancelable: true,
          clientX: 425,
          clientY: 430,
          buttons: 0,
        }),
      );
    });
    await page.waitForTimeout(180);
    const beforeOutsideEnd = state.yaw;
    state = await readStateAfterSave(page, 360);
    assertNear(state.yaw, beforeOutsideEnd + 25 * 0.32, 0.2, 'pointerup вне холста учитывает последний сдвиг и закрывает жест');

    // 8. Следующее обычное касание после этого снова работает.
    await touchDrag(page, { x: 430, y: 430 }, { x: 442, y: 430 }, { steps: 4, hold: 14 });
    state = await readStateAfterSave(page, 360);
    assertNear(state.yaw, beforeOutsideEnd + 25 * 0.32 + 12 * 0.32, 1, 'после pointerup вне холста новый палец продолжает вращать голову');

    serialize(section, {
      beforeLightYaw: firstYaw,
      afterAddLightYaw: beforeStaleYaw,
      lightChangeFraction: round(lightCmp.interior.changedFraction, 4),
      rotationAfterLightFraction: round(lightDragCmp.interior.changedFraction, 4),
      adjustedSecondLight,
      recoveredFromStalePointer: true,
      windowPointerEndHandled: true,
      finalYaw: state.yaw,
    });
  });
}

/* ------------------------------------------------------------------ */
/* 15. Выбор модели: 13 моделей (плоскостная обрубовка, Давид, 2 анатомические головы, череп,
 *     4 фрагмента, яблоко, лимон, куб, шар); гипсовый женский бюст убран 23.12.2026. */
/* ------------------------------------------------------------------ */

const SUBJECT_CARDS = ['model-card-head_structure', 'model-card-david', 'model-card-female_anatomy', 'model-card-male_anatomy', 'model-card-skull', 'model-card-lips', 'model-card-eye', 'model-card-nose', 'model-card-ear', 'model-card-apple', 'model-card-lemon', 'model-card-cube', 'model-card-sphere'];

/** Дождаться, пока выбранная модель загрузится/построится и кадр отрисуется. */
async function waitSubjectSettled(page) {
  await page.waitForFunction(() => document.getElementById('loading').hidden === true, null, { timeout: 30000 });
  await waitFrames(page, 2);
  await page.waitForTimeout(280);
}

/**
 * Ждёт, пока открытая панель (свет или модель) полностью проявится: CSS-анимация
 * panel-in длится 0.18 с, и до её конца computed opacity меньше 1. Ожидание по
 * фактической opacity надёжнее фиксированной паузы: при медленном кадре или
 * нагрузке пауза может истечь раньше, чем панель станет видимой для проверок и
 * снимков (при prefers-reduced-motion анимации нет и opacity сразу равна 1).
 */
async function waitPanelOpaque(page) {
  await page.waitForFunction(
    () => {
      const app = document.getElementById('app');
      if (!app || app.dataset.panel !== 'open') return false;
      const panel = document.getElementById(app.dataset.panelKind === 'model' ? 'model-panel' : 'light-panel');
      if (!panel || panel.hidden) return false;
      const style = getComputedStyle(panel);
      return style.display !== 'none' && style.visibility !== 'hidden' && Number(style.opacity) >= 0.999;
    },
    null,
    { timeout: 5000 },
  );
}

async function openModelPanel(page) {
  await page.locator('#model-trigger').tap();
  await page.waitForFunction(() => document.getElementById('app').dataset.panelKind === 'model', null, { timeout: 4000 });
  await waitPanelOpaque(page);
}

/** Разметка открытой панели «Модель»: группа карточек, aria-pressed, размеры, миниатюры. */
function modelPanelChecks(info, expectedSubject, label = '') {
  const p = info.rects.modelPanel;
  check(info.app.panel === 'open' && info.app.panelKind === 'model', `${label}открыта панель «Модель» (data-panel-kind="model")`, info.app);
  check(info.visible.modelPanel === true && info.hidden.modelPanel === false, `${label}панель «Модель» видна`);
  check(info.hidden.panel === true && info.visible.panel === false, `${label}панель «Свет» в это время скрыта`);
  check(
    info.visible.trigger === false && info.visible.modelTrigger === false && info.attrs.modelExpanded === 'true',
    `${label}кнопки «Свет» и «Модель» скрыты, у «Модель» aria-expanded="true"`,
    { trigger: info.visible.trigger, modelTrigger: info.visible.modelTrigger, expanded: info.attrs.modelExpanded },
  );
  check(
    info.attrs.modelRole === 'dialog' && info.attrs.modelLabelledby === 'model-title' && info.attrs.modelTitleText === 'Сцена',
    `${label}панель — dialog с заголовком «Сцена»`,
    { role: info.attrs.modelRole, title: info.attrs.modelTitleText },
  );
  check(
    info.attrs.modelDoneText === 'Готово' && info.rects.modelDone && info.rects.modelDone.width >= 44 && info.rects.modelDone.height >= 44,
    `${label}кнопка «Готово» не меньше 44×44`,
    info.rects.modelDone,
  );
  check(
    info.attrs.modelGridRole === 'group' && info.attrs.modelGridLabelledby === 'model-note',
    `${label}карточки — role="group" с подписью «Выберите, что рисуете…»`,
    { role: info.attrs.modelGridRole, labelledby: info.attrs.modelGridLabelledby },
  );
  check(
    info.attrs.modelPressed === SUBJECT_IDS.map((id) => `${id}:${id === expectedSubject ? 'true' : 'false'}`).join('|'),
    `${label}aria-pressed отмечает ровно выбранную модель (${expectedSubject})`,
    { pressed: info.attrs.modelPressed },
  );
  check(
    info.attrs.modelCardLabels.length === SUBJECT_IDS.length && info.attrs.modelCardLabels.every((x) => typeof x === 'string' && x.length > 3),
    `${label}у всех четырнадцати карточек есть доступные имена`,
    info.attrs.modelCardLabels,
  );
  check(
    info.rects.modelCards.length === SUBJECT_IDS.length && info.rects.modelCards.every((r) => r.width >= 44 && r.height >= 44),
    `${label}все четырнадцать карточек — зоны не меньше 44×44`,
    info.rects.modelCards,
  );
  check(
    Array.isArray(info.attrs.modelThumbsReady) && info.attrs.modelThumbsReady.length === SUBJECT_IDS.length && info.attrs.modelThumbsReady.every(Boolean),
    `${label}все четырнадцать миниатюр загрузились (naturalWidth > 0)`,
    info.attrs.modelThumbsReady,
  );
  const insideHorizontally = (r) => r.left >= p.left - 0.5 && r.right <= p.right + 0.5;
  const inside = (r) => insideHorizontally(r) && r.top >= p.top - 0.5 && r.bottom <= p.bottom + 0.5;
  const allInside = info.rects.modelCards.every(inside) && inside(info.rects.modelDone);
  const scrollable = info.modelScroll.h > info.modelScroll.ch + 1;
  check(
    info.rects.modelCards.every(insideHorizontally) && inside(info.rects.modelDone) && (allInside || scrollable),
    `${label}карточки по ширине внутри панели, «Готово» видна целиком; при нехватке высоты панель прокручивается по вертикали`,
    { p, cards: info.rects.modelCards, done: info.rects.modelDone, scroll: info.modelScroll },
  );
  check(p.left >= -0.5 && p.top >= -0.5 && p.right <= info.viewport.w + 0.5 && p.bottom <= info.viewport.h + 0.5, `${label}панель «Модель» целиком в пределах экрана`, p);
  check(info.overflowing.length === 0, `${label}подписи панели не обрезаны`, { overflowing: info.overflowing });
  check(info.controlsOutOfViewport.length === 0, `${label}все видимые элементы управления внутри окна`, info.controlsOutOfViewport);
  check(info.modelScroll.w <= info.modelScroll.cw + 1, `${label}горизонтальной прокрутки панели «Модель» нет`, info.modelScroll);
  check(!rectsOverlap(info.rects.modelPanel, info.rects.topControls), `${label}панель «Модель» не перекрывает верхние кнопки`, { panel: p, top: info.rects.topControls });
}

/**
 * fix4-fix1: метрики переноса подписей всех карточек панели «Модель».
 * Для каждой подписи («model-name» и «model-kind») возвращает число строк, ширину
 * текстовой области и содержимого (обрезка), кегль, число символов на каждой строке
 * и список слов, разорванных переносом между строками. Строка из одного символа
 * («о» на второй строке) ловится через minCharsPerLine < 2; разрыв слова — через
 * brokenWords.length > 0 (у «Микеланджело» до fix4-fix1 было 2 строки и перенос «о»).
 */
async function modelLabelMetrics(page) {
  return page.evaluate(() => {
    const cards = Array.from(document.querySelectorAll('#model-grid .model-card'));
    return cards.map((card) => {
      const labels = {};
      for (const cls of ['model-name', 'model-kind']) {
        const el = card.querySelector(`.${cls}`);
        if (!el || !el.firstChild) {
          labels[cls] = { text: '', fontSize: '0px', lines: 0, brokenWords: ['missing'], minCharsPerLine: 0, charsPerLine: [], clientW: 0, scrollW: 9999, clientH: 0, scrollH: 9999, whiteSpace: '' };
          continue;
        }
        const node = el.firstChild;
        const text = String(el.textContent || '');
        const style = getComputedStyle(el);
        const all = document.createRange();
        all.selectNodeContents(el);
        const lines = Array.from(all.getClientRects()).filter((r) => r.width > 0.1 && r.height > 0.1).length;
        const byLine = new Map();
        for (let i = 0; i < text.length; i += 1) {
          if (text[i] === ' ') continue;
          const r = document.createRange();
          r.setStart(node, i);
          r.setEnd(node, i + 1);
          const b = r.getBoundingClientRect();
          if (b.width <= 0.05 || b.height <= 0.05) continue;
          const key = Math.round(b.top);
          byLine.set(key, (byLine.get(key) || 0) + 1);
        }
        const brokenWords = [];
        let idx = 0;
        for (const word of text.split(' ')) {
          if (word.length > 0) {
            const r = document.createRange();
            r.setStart(node, idx);
            r.setEnd(node, idx + word.length);
            const rects = Array.from(r.getClientRects()).filter((x) => x.width > 0.1 && x.height > 0.1);
            const tops = new Set(rects.map((x) => Math.round(x.top)));
            if (tops.size > 1) brokenWords.push(word);
          }
          idx += word.length + 1;
        }
        const perLine = Array.from(byLine.values());
        labels[cls] = {
          text,
          fontSize: style.fontSize,
          lines,
          brokenWords,
          minCharsPerLine: perLine.length ? Math.min(...perLine) : 0,
          charsPerLine: perLine,
          clientW: el.clientWidth,
          scrollW: el.scrollWidth,
          clientH: el.clientHeight,
          scrollH: el.scrollHeight,
          whiteSpace: style.whiteSpace,
        };
      }
      return { id: card.dataset.subject || '', labels };
    });
  });
}

/** Короткая сводка для журнала/метрик: строки, разорванные слова, обрезка, кегль. */
function summarizeLabels(cards) {
  return cards.map((card) => ({
    id: card.id,
    lines: Object.fromEntries(Object.entries(card.labels).map(([cls, l]) => [cls, l.lines])),
    broken: Object.entries(card.labels).filter(([, l]) => l.brokenWords.length > 0).map(([cls, l]) => `${cls}:${l.brokenWords.join('+')}`),
    minChars: Math.min(...Object.values(card.labels).map((l) => l.minCharsPerLine)),
    // Горизонтальная обрезка (nowrap/ellipsis) видна как scrollWidth > clientWidth. Высоту
    // не сравниваем: при 200% чернильный выступ шрифта даёт scrollHeight на 2 px больше
    // content-box, но overflow visible — текст не обрезан (строки считаются по Range).
    clipped: Object.entries(card.labels).filter(([, l]) => l.scrollW > l.clientW + 1).map(([cls]) => cls),
    fontSizes: Object.fromEntries(Object.entries(card.labels).map(([cls, l]) => [cls, l.fontSize])),
  }));
}

/** Все 14 карточек: обе подписи непусты, не обрезаны, без разрыва слов и строк из одной буквы. */
function labelsHealthy(cards) {
  return (
    cards.length === SUBJECT_IDS.length &&
    cards.every((card) =>
      Object.values(card.labels).every(
        (l) => l.text.length > 0 && l.lines >= 1 && l.brokenWords.length === 0 && l.minCharsPerLine >= 2 && l.scrollW <= l.clientW + 1,
      ),
    )
  );
}

async function sectionModelChoice(shared) {
  const section = '15. Выбор модели (этап 6)';
  void shared;

  /* --- A. Портрет: панель «Модель», выбор Давида пальцем, «Готово», отмена --- */
  await withSession({ viewport: PORTRAIT, seed: { ...DEFAULT_STATE, hasRotated: true } }, async ({ page }) => {
    const infoClosed = await domInfo(page);
    checkShell(infoClosed, PORTRAIT, 'bottom');
    checkClosedFresh(infoClosed, { rotated: true, canUndo: false });
    check(/плоскостн[а-я]* обрубовк[а-я]*/i.test(infoClosed.attrs.canvasLabel), 'VoiceOver-подпись по умолчанию описывает плоскостную обрубовку Head Planes - Reference', { label: infoClosed.attrs.canvasLabel });
    check(!/причёс|волос/i.test(infoClosed.attrs.canvasLabel) && !/причёс|волос/i.test(infoClosed.bodyText), 'в подписи холста и тексте страницы нет волос/причёски');
    const sceneHoudon = await sceneShot(page, 'stage6-15-default-houdon-scene.png');
    await fullShot(page, 'stage6-15-default-houdon.png');

    await openModelPanel(page);
    const open = await domInfo(page);
    modelPanelChecks(open, 'head_structure', 'портрет: ');
    const labelsPortrait = await modelLabelMetrics(page);
    check(
      labelsHealthy(labelsPortrait),
      'портрет 820×1180: все 14 подписей (имена и пояснения) видны целиком — слова не разорваны, строк из одной буквы и обрезки нет',
      summarizeLabels(labelsPortrait),
    );
    record(section, 'labels_820x1180', { ok: labelsHealthy(labelsPortrait), cards: summarizeLabels(labelsPortrait) });
    check(open.activeElement === 'model-panel', 'фокус после открытия — на панели «Модель»', { active: open.activeElement });
    check(open.modelScroll.h > open.modelScroll.ch + 1 && open.modelScroll.w <= open.modelScroll.cw + 1, 'портрет: панель «Модель» с 14 карточками прокручивается по вертикали, горизонтальной прокрутки нет', open.modelScroll);
    const openDiff = await diffShots(sceneHoudon, await sceneShot(page));
    check(openDiff.diffPixels === 0 && openDiff.maxDiff === 0, 'открытие панели «Модель» не меняет 3D-кадр', openDiff);
    await fullShot(page, 'stage6-15-model-panel.png');

    // Выбор Давида касанием: сцена, состояние, подписи и один шаг истории.
    await page.locator('#model-card-david').tap();
    await waitSubjectSettled(page);
    const stateDavid = await readStateAfterSave(page, 320);
    assertState(stateDavid, { ...DEFAULT_STATE, subject: 'david', hasRotated: true }, 0.001, 'после выбора Давида');
    const afterDavid = await domInfo(page);
    modelPanelChecks(afterDavid, 'david', 'после выбора Давида: ');
    check(afterDavid.app.panelKind === 'model' && afterDavid.visible.modelPanel === true, 'после выбора панель «Модель» остаётся открытой');
    check(afterDavid.attrs.undoDisabled === false && afterDavid.app.canUndo === 'true', 'выбор модели — шаг истории: «Отменить» доступна');
    check(/Давид/.test(afterDavid.attrs.canvasLabel), 'подпись холста для VoiceOver обновилась на Давида', { label: afterDavid.attrs.canvasLabel });
    check((afterDavid.attrs.modelAriaLabel || '').includes('Давид'), 'имя кнопки «Модель» содержит выбранную модель', { label: afterDavid.attrs.modelAriaLabel });
    check(afterDavid.attrs.liveStatus.includes('Давид'), 'выбор озвучен через live-регион', { live: afterDavid.attrs.liveStatus });
    const sceneDavid = await sceneShot(page, 'stage6-15-david-scene.png');
    const davidVsHoudon = await diffShots(sceneHoudon, sceneDavid);
    check(davidVsHoudon.diffPixels > 30000, 'кадр Давида заметно отличается от обрубовки', { diffPixels: davidVsHoudon.diffPixels });
    await fullShot(page, 'stage6-15-david-panel.png');

    // «Готово» закрывает панель и возвращает фокус на «Модель».
    await page.locator('#model-done').tap();
    await page.waitForSelector('#app[data-panel="closed"]');
    await page.waitForTimeout(300);
    const closedDavid = await domInfo(page);
    check(closedDavid.app.panelKind === 'none' && closedDavid.visible.modelPanel === false && closedDavid.hidden.modelPanel === true, '«Готово» закрывает панель «Модель»');
    check(closedDavid.attrs.modelExpanded === 'false', 'после закрытия aria-expanded="false" у кнопки «Модель»');
    check(closedDavid.activeElement === 'model-trigger', 'фокус возвращён на кнопку «Модель»', { active: closedDavid.activeElement });
    checkClosedFresh(closedDavid, { rotated: true, canUndo: true });
    const closedDiff = await diffShots(sceneDavid, await sceneShot(page));
    check(closedDiff.diffPixels === 0 && closedDiff.maxDiff === 0, 'закрытие панели не меняет кадр Давида', closedDiff);

    // Отмена возвращает обрубовку.
    await page.locator('#undo').tap();
    await waitSubjectSettled(page);
    const stateUndone = await readStateAfterSave(page, 320);
    assertState(stateUndone, { ...DEFAULT_STATE, subject: 'head_structure', hasRotated: true }, 0.001, 'после отмены выбора модели');
    const undone = await domInfo(page);
    check(undone.attrs.canvasLabel === infoClosed.attrs.canvasLabel && undone.attrs.modelAriaLabel === infoClosed.attrs.modelAriaLabel, 'отмена вернула подпись холста и кнопки «Модель» к исходным');
    check(undone.attrs.undoDisabled === true && undone.app.canUndo === 'false', 'после отмены история пуста');
    const undoDiff = await diffShots(sceneHoudon, await sceneShot(page));
    check(undoDiff.diffPixels === 0 && undoDiff.maxDiff === 0, 'отмена выбора возвращает попиксельно ту же обрубовку', undoDiff);

    record(section, 'panelAndUndo', {
      stateAfterDavid: stateDavid.subject,
      stateAfterUndo: stateUndone.subject,
      davidDiffPixels: davidVsHoudon.diffPixels,
      undoDiffPixels: undoDiff.diffPixels,
      artifacts: ['stage6-15-default-houdon.png', 'stage6-15-model-panel.png', 'stage6-15-david-scene.png', 'stage6-15-david-panel.png'],
    });
  });

  /* --- B. Клавиатура, reload, куб и шар --- */
  await withSession({ viewport: PORTRAIT, seed: { ...DEFAULT_STATE, subject: 'david', hasRotated: true } }, async ({ page }) => {
    const info = await domInfo(page);
    check(info.attrs.canvasLabel.includes('Давид'), 'из localStorage поднялась выбранная модель Давида');
    const sceneDavid = await sceneShot(page);
    await openModelPanel(page);
    const open = await domInfo(page);
    modelPanelChecks(open, 'david', 'reload: ');

    // Клавиатура: фокус на карточку «Анатомия женщины», Space выбирает.
    await page.locator('#model-card-female_anatomy').focus();
    await page.keyboard.press('Space');
    await waitSubjectSettled(page);
    const stateAnatomy = await readStateAfterSave(page, 320);
    assertState(stateAnatomy, { ...DEFAULT_STATE, subject: 'female_anatomy', hasRotated: true }, 0.001, 'после выбора «Анатомии женщины» с клавиатуры');
    const afterAnatomy = await domInfo(page);
    modelPanelChecks(afterAnatomy, 'female_anatomy', 'клавиатура: ');
    check(afterAnatomy.activeElement === 'model-card-female_anatomy', 'фокус остаётся на выбранной карточке', { active: afterAnatomy.activeElement });
    check(afterAnatomy.attrs.liveStatus.includes('анатомия женщины'), 'выбор «Анатомии женщины» озвучен', { live: afterAnatomy.attrs.liveStatus });
    check(/анатомическ[а-я]* голова женщины/.test(afterAnatomy.attrs.canvasLabel) && !/Афродит|Фаустин|пучк|Иль[яи]/.test(afterAnatomy.attrs.canvasLabel), 'подпись холста описывает анатомическую голову женщины (без удалённых моделей и прежних имён)', { label: afterAnatomy.attrs.canvasLabel });
    check((afterAnatomy.attrs.modelAriaLabel || '').includes('Анатомия женщины'), 'имя кнопки «Модель» содержит «Анатомия женщины»', { label: afterAnatomy.attrs.modelAriaLabel });
    check(!/Афродит|Фаустин|пучк|Портрет модели|Иль[яи]/i.test(afterAnatomy.bodyText) && !/античн[а-я]* голова/i.test(afterAnatomy.bodyText), 'в тексте страницы с выбранной моделью нет удалённых моделей и прежних подписей Афродиты и Фаустины', { text: afterAnatomy.bodyText });
    check(afterAnatomy.attrs.undoDisabled === false, 'выбор с клавиатуры — шаг отмены');
    const sceneAnatomy = await sceneShot(page, 'stage6-15-anatomy-scene.png');
    const anatomyVsDavid = await diffShots(sceneDavid, sceneAnatomy);
    check(anatomyVsDavid.diffPixels > 30000, 'кадр «Анатомии женщины» заметно отличается от Давида', { diffPixels: anatomyVsDavid.diffPixels });
    await fullShot(page, 'stage6-15-anatomy-panel.png');

    // reload сохраняет «Анатомию женщины» и тот же кадр.
    await reloadScene(page);
    const reloaded = await domInfo(page);
    check(reloaded.attrs.canvasLabel.includes('анатомическая голова женщины'), 'после reload остаётся «Анатомия женщины»', { label: reloaded.attrs.canvasLabel });
    check((await readState(page)).subject === 'female_anatomy', 'после reload subject=female_anatomy в localStorage');
    const reloadDiff = await diffShots(sceneAnatomy, await sceneShot(page));
    check(reloadDiff.diffPixels === 0 && reloadDiff.maxDiff === 0, 'после reload кадр «Анатомии женщины» попиксельно тот же', reloadDiff);

    // Enter на карточке куба, затем шара.
    await openModelPanel(page);
    await page.locator('#model-card-cube').focus();
    await page.keyboard.press('Enter');
    await waitSubjectSettled(page);
    check((await readStateAfterSave(page, 320)).subject === 'cube', 'Enter на карточке выбирает куб и сохраняет subject=cube');
    const sceneCube = await sceneShot(page, 'stage6-15-cube-scene.png');
    const cubeSingle = await analyzeSingle(sceneCube, PORTRAIT.width, PORTRAIT.height);
    check(cubeSingle.alpha.count > 40000 && cubeSingle.interior.p95 - cubeSingle.interior.p05 >= 40, 'куб отрисован: заметный силуэт и светотень', { alpha: cubeSingle.alpha.count, interior: [cubeSingle.interior.p05, cubeSingle.interior.p95] });
    await page.locator('#model-card-sphere').focus();
    await page.keyboard.press('Enter');
    await waitSubjectSettled(page);
    check((await readStateAfterSave(page, 320)).subject === 'sphere', 'Enter на карточке выбирает шар и сохраняет subject=sphere');
    const sceneSphere = await sceneShot(page, 'stage6-15-sphere-scene.png');
    const sphereSingle = await analyzeSingle(sceneSphere, PORTRAIT.width, PORTRAIT.height);
    check(sphereSingle.alpha.count > 40000 && sphereSingle.interior.p95 - sphereSingle.interior.p05 >= 40, 'шар отрисован: заметный силуэт и светотень', { alpha: sphereSingle.alpha.count, interior: [sphereSingle.interior.p05, sphereSingle.interior.p95] });
    // fix3: академический тон на шаре вдоль диаметра к ключевой лампе (портрет 820×1180@2,
    // штатный свет: азимут 322°, высота 36°). Проверяем не «средний квадрат», а сам профиль:
    // мягкий блик → плавный полутон → ядро тени → рефлекс у теневого края → край силуэта.
    const sphereGrad = await sphereProfile(sceneSphere, PORTRAIT.width, PORTRAIT.height, DEFAULT_STATE.azimuth, DEFAULT_STATE.elevation);
    check(sphereGrad !== null && sphereGrad.radiusPx > 150, 'шар: профиль яркости по диаметру к источнику снят', sphereGrad && { radiusPx: sphereGrad.radiusPx, center: sphereGrad.center });
    check(sphereGrad && sphereGrad.peakLuma >= 200 && sphereGrad.peakLuma <= 250, 'шар: светлое пятно и мягкий блик не пересвечены (пик 200…250)', sphereGrad && { peakLuma: sphereGrad.peakLuma, peakT: sphereGrad.peakT });
    check(sphereGrad && sphereGrad.contrastLuma >= 100, 'шар: светотеневой диапазон от блика до ядра тени ≥ 100 единиц яркости', sphereGrad && { contrastLuma: sphereGrad.contrastLuma, peakLuma: sphereGrad.peakLuma, shadowMinLuma: sphereGrad.shadowMinLuma });
    check(sphereGrad && sphereGrad.shadowMinLuma >= 30 && sphereGrad.shadowMinLuma <= sphereGrad.peakLuma - 100, 'шар: ядро собственной тени тёмное, но не провалено в чёрное (≥ 30)', sphereGrad && { shadowMinLuma: sphereGrad.shadowMinLuma, shadowMinT: sphereGrad.shadowMinT });
    check(sphereGrad && sphereGrad.shadowMinT >= 0.35 && sphereGrad.shadowMinT <= 0.75, 'шар: минимум яркости (ядро собственной тени) лежит между центром и теневым краем', sphereGrad && { shadowMinT: sphereGrad.shadowMinT });
    // fix5: bounceFactor поднят 0.18 → 0.30. Порог 15 единиц / 25% — намеренно
    // консервативный smoke-минимум: он подтверждает, что рефлекс на месте, но
    // НЕ отличает 0.30 от 0.18 (на fix3 было 33.62 единицы и +54.9%). Для
    // регрессии смотреть reflexRise/reflexRisePct в stage6-metrics.json и
    // перемерить на машине художника; в этом окружении браузер не запускался.
    check(
      sphereGrad && sphereGrad.reflexRise >= 15 && sphereGrad.reflexRisePct >= 25 && sphereGrad.reflexT - sphereGrad.shadowMinT >= 0.2,
      'шар: у теневого края читается рефлекс — яркость заметно поднимается после ядра тени (≥ 15 единиц и ≥ 25%; консервативный smoke-минимум)',
      sphereGrad && { shadowMinT: sphereGrad.shadowMinT, shadowMinLuma: sphereGrad.shadowMinLuma, reflexT: sphereGrad.reflexT, reflexLuma: sphereGrad.reflexLuma, reflexRise: sphereGrad.reflexRise, reflexRisePct: sphereGrad.reflexRisePct },
    );
    check(sphereGrad && sphereGrad.bumps === 0 && sphereGrad.maxBump <= 0.6, 'шар: светлая сторона и полутон монотонны вдоль диаметра (нет обратных скачков > 0.6)', sphereGrad && { bumps: sphereGrad.bumps, maxBump: sphereGrad.maxBump });
    check(sphereGrad && sphereGrad.flatRuns === 0, 'шар: на плавном градиенте нет ступенек/полок 8-битного вывода (dithering)', sphereGrad && { flatRuns: sphereGrad.flatRuns, flatSamples: sphereGrad.flatSamples, maxStep: sphereGrad.maxStep });
    check(sphereGrad && sphereGrad.maxStep <= 5.2, 'шар: шаг яркости между соседними выборками (1% радиуса) ≤ 5.2 — переход плавный', sphereGrad && { maxStep: sphereGrad.maxStep });
    record(section, 'sphereTone', sphereGrad && { radiusPx: sphereGrad.radiusPx, peakT: sphereGrad.peakT, peakLuma: sphereGrad.peakLuma, centerLuma: sphereGrad.centerLuma, luma50: sphereGrad.luma50, luma70: sphereGrad.luma70, luma85: sphereGrad.luma85, luma97: sphereGrad.luma97, shadowMinT: sphereGrad.shadowMinT, shadowMinLuma: sphereGrad.shadowMinLuma, reflexT: sphereGrad.reflexT, reflexLuma: sphereGrad.reflexLuma, reflexRise: sphereGrad.reflexRise, reflexRisePct: sphereGrad.reflexRisePct, contrastLuma: sphereGrad.contrastLuma, bumps: sphereGrad.bumps, maxBump: sphereGrad.maxBump, maxStep: sphereGrad.maxStep, flatRuns: sphereGrad.flatRuns, flatSamples: sphereGrad.flatSamples, profile: sphereGrad.profile });
    const cubeSphere = await diffShots(sceneCube, sceneSphere);
    check(cubeSphere.diffPixels > 20000, 'кадры куба и шара различаются', { diffPixels: cubeSphere.diffPixels });
    await fullShot(page, 'stage6-15-sphere-panel.png');

    record(section, 'keyboardReload', {
      anatomyTail: stateAnatomy.subject,
      cubeAlpha: cubeSingle.alpha.count,
      sphereAlpha: sphereSingle.alpha.count,
      cubeSphereDiff: cubeSphere.diffPixels,
      reloadDiff: reloadDiff.diffPixels,
      anatomyVsDavidDiff: anatomyVsDavid.diffPixels,
      artifacts: ['stage6-15-anatomy-scene.png', 'stage6-15-anatomy-panel.png', 'stage6-15-cube-scene.png', 'stage6-15-sphere-scene.png'],
    });
  });

  /* --- B2. Яблоко и лимон (kind 'prop'): выбор касанием и клавиатурой, отмена, reload --- */
  await withSession({ viewport: PORTRAIT, seed: { ...DEFAULT_STATE, hasRotated: true } }, async ({ page }) => {
    const sceneHoudon = await sceneShot(page);
    await openModelPanel(page);

    // Яблоко: касание карточки, озвучка, подпись холста, отличный кадр.
    await page.locator('#model-card-apple').tap();
    await waitSubjectSettled(page);
    const stateApple = await readStateAfterSave(page, 340);
    assertState(stateApple, { ...DEFAULT_STATE, subject: 'apple', hasRotated: true }, 0.001, 'после выбора яблока');
    const afterApple = await domInfo(page);
    modelPanelChecks(afterApple, 'apple', 'яблоко: ');
    check(/яблок[а-я]*/i.test(afterApple.attrs.canvasLabel), 'подпись холста для VoiceOver описывает яблоко', { label: afterApple.attrs.canvasLabel });
    check((afterApple.attrs.modelAriaLabel || '').includes('Яблоко'), 'имя кнопки «Модель» содержит «Яблоко»', { label: afterApple.attrs.modelAriaLabel });
    check(afterApple.attrs.liveStatus.includes('яблоко'), 'выбор яблока озвучен через live-регион', { live: afterApple.attrs.liveStatus });
    check(afterApple.attrs.undoDisabled === false && afterApple.app.canUndo === 'true', 'выбор яблока — шаг истории: «Отменить» доступна');
    const sceneApple = await sceneShot(page, 'stage6-15-apple-scene.png');
    const appleSingle = await analyzeSingle(sceneApple, PORTRAIT.width, PORTRAIT.height);
    check(
      appleSingle.alpha.count > 40000 && appleSingle.interior.p95 - appleSingle.interior.p05 >= 40,
      'яблоко отрисовано: заметный силуэт и светотень',
      { alpha: appleSingle.alpha.count, interior: [appleSingle.interior.p05, appleSingle.interior.p95] },
    );
    const appleVsHoudon = await diffShots(sceneHoudon, sceneApple);
    check(appleVsHoudon.diffPixels > 30000, 'кадр яблока заметно отличается от обрубовки', { diffPixels: appleVsHoudon.diffPixels });
    await fullShot(page, 'stage6-15-apple-panel.png');

    // reload сохраняет яблоко и тот же кадр.
    await reloadScene(page);
    const reloadedApple = await domInfo(page);
    check(reloadedApple.attrs.canvasLabel.includes('яблок'), 'после reload остаётся выбранным яблоко', { label: reloadedApple.attrs.canvasLabel });
    check((await readState(page)).subject === 'apple', 'после reload subject=apple в localStorage');
    const reloadAppleDiff = await diffShots(sceneApple, await sceneShot(page));
    check(reloadAppleDiff.diffPixels === 0 && reloadAppleDiff.maxDiff === 0, 'после reload кадр яблока попиксельно тот же', reloadAppleDiff);

    // Лимон: клавиатура (фокус на карточке, Space), затем отмена возвращает яблоко.
    await openModelPanel(page);
    await page.locator('#model-card-lemon').focus();
    await page.keyboard.press('Space');
    await waitSubjectSettled(page);
    const stateLemon = await readStateAfterSave(page, 340);
    assertState(stateLemon, { ...DEFAULT_STATE, subject: 'lemon', hasRotated: true }, 0.001, 'после выбора лимона с клавиатуры');
    const afterLemon = await domInfo(page);
    modelPanelChecks(afterLemon, 'lemon', 'лимон: ');
    check(afterLemon.activeElement === 'model-card-lemon', 'фокус остаётся на карточке лимона', { active: afterLemon.activeElement });
    check(/лимон[а-я]*/i.test(afterLemon.attrs.canvasLabel), 'подпись холста для VoiceOver описывает лимон', { label: afterLemon.attrs.canvasLabel });
    check((afterLemon.attrs.modelAriaLabel || '').includes('Лимон'), 'имя кнопки «Модель» содержит «Лимон»', { label: afterLemon.attrs.modelAriaLabel });
    check(afterLemon.attrs.liveStatus.includes('лимон'), 'выбор лимона озвучен через live-регион', { live: afterLemon.attrs.liveStatus });
    const sceneLemon = await sceneShot(page, 'stage6-15-lemon-scene.png');
    const lemonSingle = await analyzeSingle(sceneLemon, PORTRAIT.width, PORTRAIT.height);
    check(
      lemonSingle.alpha.count > 40000 && lemonSingle.interior.p95 - lemonSingle.interior.p05 >= 40,
      'лимон отрисован: заметный силуэт и светотень',
      { alpha: lemonSingle.alpha.count, interior: [lemonSingle.interior.p05, lemonSingle.interior.p95] },
    );
    const lemonVsApple = await diffShots(sceneApple, sceneLemon);
    check(lemonVsApple.diffPixels > 30000, 'кадр лимона заметно отличается от яблока', { diffPixels: lemonVsApple.diffPixels });
    await fullShot(page, 'stage6-15-lemon-panel.png');
    await page.locator('#undo').tap();
    await waitSubjectSettled(page);
    const stateUndoApple = await readStateAfterSave(page, 340);
    check(stateUndoApple.subject === 'apple', 'отмена после выбора лимона возвращает яблоко', { subject: stateUndoApple.subject });
    const undoApple = await domInfo(page);
    modelPanelChecks(undoApple, 'apple', 'после отмены лимона: ');
    const undoAppleDiff = await diffShots(sceneApple, await sceneShot(page));
    check(undoAppleDiff.diffPixels === 0 && undoAppleDiff.maxDiff === 0, 'отмена возвращает попиксельно тот же кадр яблока', undoAppleDiff);
    record(section, 'propsAppleLemon', {
      appleAlpha: appleSingle.alpha.count,
      lemonAlpha: lemonSingle.alpha.count,
      appleVsHoudonDiff: appleVsHoudon.diffPixels,
      lemonVsAppleDiff: lemonVsApple.diffPixels,
      reloadAppleDiff: reloadAppleDiff.diffPixels,
      undoAppleDiff: undoAppleDiff.diffPixels,
      artifacts: ['stage6-15-apple-scene.png', 'stage6-15-apple-panel.png', 'stage6-15-lemon-scene.png', 'stage6-15-lemon-panel.png'],
    });
  });

  /* --- B3. Новые модели этапа 7: череп, гипсовая девушка, губы, глаз, нос, ухо --- */
  const NEW_MODELS_7 = [
    { id: 'skull', name: 'Череп', canvas: /череп/i, live: /череп/i },
    { id: 'lips', name: 'Губы', canvas: /губ[а-я]*/i, live: /губы/i },
    { id: 'eye', name: 'Глаз', canvas: /фрагмент глаза/i, live: /глаз/i },
    { id: 'nose', name: 'Нос', canvas: /фрагмент лица с носом/i, live: /нос/i },
    { id: 'ear', name: 'Ухо', canvas: /рельеф уха/i, live: /ухо/i },
  ];
  await withSession({ viewport: PORTRAIT, seed: { ...DEFAULT_STATE, hasRotated: true } }, async ({ page }) => {
    const sceneDefault = await sceneShot(page);
    await openModelPanel(page);
    const records7 = {};
    for (const model of NEW_MODELS_7) {
      const card = page.locator(`#model-card-${model.id}`);
      await card.scrollIntoViewIfNeeded();
      await card.tap();
      await waitSubjectSettled(page);
      const chosen = await readStateAfterSave(page, 340);
      assertState(chosen, { ...DEFAULT_STATE, subject: model.id, hasRotated: true }, 0.001, `этап 7: после выбора «${model.name}»`);
      const after = await domInfo(page);
      modelPanelChecks(after, model.id, `${model.id}: `);
      check(model.canvas.test(after.attrs.canvasLabel), `${model.id}: подпись холста для VoiceOver описывает модель`, { label: after.attrs.canvasLabel });
      check((after.attrs.modelAriaLabel || '').includes(model.name), `${model.id}: имя кнопки «Модель» содержит «${model.name}»`, { label: after.attrs.modelAriaLabel });
      check(model.live.test(after.attrs.liveStatus), `${model.id}: выбор озвучен через live-регион`, { live: after.attrs.liveStatus });
      check(after.attrs.undoDisabled === false && after.app.canUndo === 'true', `${model.id}: выбор — шаг истории, «Отменить» доступна`);
      const shot = await sceneShot(page, `stage6-15-${model.id}-scene.png`);
      const single = await analyzeSingle(shot, PORTRAIT.width, PORTRAIT.height);
      check(single.alpha.count > 20000 && single.interior.p95 - single.interior.p05 >= 30, `${model.id}: модель отрисована — заметный силуэт и светотень`, { alpha: single.alpha.count, interior: [single.interior.p05, single.interior.p95] });
      const vsDefault = await diffShots(sceneDefault, shot);
      check(vsDefault.diffPixels > 15000, `${model.id}: кадр заметно отличается от обрубовки`, { diffPixels: vsDefault.diffPixels });
      await fullShot(page, `stage6-15-${model.id}-panel.png`);
      await page.locator('#undo').tap();
      await waitSubjectSettled(page);
      const undone = await readStateAfterSave(page, 340);
      assertState(undone, { ...DEFAULT_STATE, hasRotated: true }, 0.001, `этап 7: отмена после «${model.name}» возвращает обрубовку`);
      const undoInfo = await domInfo(page);
      check(undoInfo.attrs.modelPressed.startsWith('head_structure:true'), `${model.id}: после отмены снова выбрана обрубовка`);
      const undoDiff = await diffShots(sceneDefault, await sceneShot(page));
      check(undoDiff.diffPixels === 0 && undoDiff.maxDiff === 0, `${model.id}: отмена возвращает попиксельно тот же кадр обрубовки`, undoDiff);
      records7[model.id] = { alpha: single.alpha.count, vsDefault: vsDefault.diffPixels, undoDiff: undoDiff.diffPixels };
    }
    record(section, 'newModelsStage7', records7);
  });

  /* --- C. «Для рисования» и «В Фото» с выбранной моделью --- */
  await withSession({ viewport: PORTRAIT, seed: { ...DEFAULT_STATE, hasRotated: true } }, async ({ page }) => {
    await openModelPanel(page);
    await page.locator('#model-card-cube').tap();
    await waitSubjectSettled(page);
    const sceneCube = await sceneShot(page);
    await page.locator('#drawing-start').tap();
    await page.waitForSelector('#app[data-mode="drawing"]');
    await page.waitForTimeout(220);
    const sceneCubeDrawing = await sceneShot(page);
    const cubeEnter = await diffShots(sceneCube, sceneCubeDrawing);
    check(cubeEnter.diffPixels > 0, 'куб: вход в «Для рисования» скрывает маркеры источников света (fix5)', cubeEnter);
    const drawing = await domInfo(page);
    check(drawing.visibleControls.length === 1 && drawing.visibleControls[0] === 'drawing-return', 'в «Для рисования» видна только «Вернуться»');
    check(drawing.hidden.modelPanel === true && drawing.visible.modelPanel === false && drawing.visible.modelTrigger === false, 'панель «Модель» и кнопка «Модель» скрыты в «Для рисования»');
    check(/заблокирован/i.test(drawing.attrs.canvasLabel), 'в «Для рисования» подпись холста сообщает о блокировке кадра', { label: drawing.attrs.canvasLabel });
    const cubeStateBefore = await readState(page);
    await touchDrag(page, { x: 410, y: 360 }, { x: 560, y: 390 }, { steps: 8, hold: 14 });
    await page.waitForTimeout(140);
    const drawingDiff = await diffShots(sceneCubeDrawing, await sceneShot(page));
    check(drawingDiff.diffPixels === 0 && drawingDiff.maxDiff === 0, 'касание в «Для рисования» не меняет кадр куба', drawingDiff);
    const cubeStateDuring = await readState(page);
    check(JSON.stringify(cubeStateDuring) === JSON.stringify(cubeStateBefore), 'состояние сцены в «Для рисования» не меняется');
    await returnFromDrawing(page);
    await page.waitForTimeout(360);
    const afterDrawing = await domInfo(page);
    check(afterDrawing.app.panel === 'open' && afterDrawing.app.panelKind === 'model' && afterDrawing.visible.modelPanel === true, 'после «Вернуться» снова открыта панель «Модель»', afterDrawing.app);
    check(afterDrawing.activeElement === 'model-panel', 'фокус после возврата — на панели «Модель»', { active: afterDrawing.activeElement });
    modelPanelChecks(afterDrawing, 'cube', 'после «Для рисования»: ');
    const backDiff = await diffShots(sceneCube, await sceneShot(page));
    check(backDiff.diffPixels === 0 && backDiff.maxDiff === 0, 'после выхода из «Для рисования» кадр тот же', backDiff);
    await page.locator('#model-done').tap();
    await page.waitForSelector('#app[data-panel="closed"]');
    await page.waitForTimeout(260);

    // «В Фото» с кубом: настоящий PNG 1:1, состояние и модель не меняются.
    await installShareStub(page, 'resolve');
    await openPhotoFormat(page);
    const photoFile = await shareViaFormat(page, '1:1', 1);
    await waitNoticeShown(page);
    const photoPng = pngInfo(photoFile.buffer);
    check(photoPng.isPng && photoPng.width === 2360 && photoPng.height === 2360, '«В Фото» с кубом отдаёт PNG 2360×2360', photoPng);
    fs.writeFileSync(path.join(OUT, 'stage6-15-cube-photo-1x1.png'), photoFile.buffer);
    metrics.artifacts['stage6-15-cube-photo-1x1.png'] = photoFile.buffer.length;
    const photoScene = await pixelAt(photoFile.buffer, 1180, 1180, 2360, 2360);
    check(photoScene && photoScene.rgba[3] === 255 && photoScene.rgba[0] !== photoScene.rgba[2], 'снимок куба непрозрачный и не пустой', photoScene);
    check((await readStateAfterSave(page, 320)).subject === 'cube', 'снимок не меняет выбранную модель');

    record(section, 'drawingAndPhoto', { photo: photoPng, drawingDiff: drawingDiff.diffPixels, backDiff: backDiff.diffPixels, artifact: 'stage6-15-cube-photo-1x1.png' });
  });

  /* --- D. Раскладки 820×1180, 1180×820, 540×900: панель «Модель» без прокрутки --- */
  for (const [name, viewport, layout] of [['портрет', PORTRAIT, 'bottom'], ['альбом', LANDSCAPE, 'side'], ['узкое', NARROW, 'bottom']]) {
    await withSession({ viewport, seed: { ...DEFAULT_STATE, hasRotated: true } }, async ({ page }) => {
      const info = await domInfo(page);
      checkShell(info, viewport, layout);
      checkClosedFresh(info, { rotated: true });
      await openModelPanel(page);
      const open = await domInfo(page);
      modelPanelChecks(open, 'head_structure', `${name} ${viewport.width}×${viewport.height}: `);
      const labelMetrics = await modelLabelMetrics(page);
      const labelSummary = summarizeLabels(labelMetrics);
      const labelsOk = labelsHealthy(labelMetrics);
      check(
        labelsOk,
        `${name} ${viewport.width}×${viewport.height}: все 14 подписей (имена и пояснения) не обрезаны, переносятся только целыми словами, без строк из одной буквы`,
        labelSummary,
      );
      if (name === 'альбом') {
        const davidKind = labelMetrics.find((card) => card.id === 'david')?.labels['model-kind'];
        check(
          davidKind && davidKind.text === 'Микеланджело' && davidKind.lines === 1 && davidKind.brokenWords.length === 0 && davidKind.scrollW <= davidKind.clientW + 1,
          'альбом 1180×820, боковая панель: подпись «Микеланджело» помещается в одну строку целиком (без переноса «о»)',
          davidKind && { text: davidKind.text, fontSize: davidKind.fontSize, lines: davidKind.lines, scrollW: davidKind.scrollW, clientW: davidKind.clientW, brokenWords: davidKind.brokenWords },
        );
      }
      record(section, `labels_${viewport.width}x${viewport.height}`, { ok: labelsOk, cards: labelSummary });
      check(open.modelScroll.h > open.modelScroll.ch + 1 && open.modelScroll.w <= open.modelScroll.cw + 1, `${name}: панель «Модель» с 14 карточками прокручивается по вертикали, горизонтальной прокрутки нет`, open.modelScroll);
      await fullShot(page, `stage6-15-model-${viewport.width}x${viewport.height}.png`);
      await page.locator('#model-card-sphere').tap();
      await waitSubjectSettled(page);
      check((await readStateAfterSave(page, 320)).subject === 'sphere', `${name}: касание карточки выбирает шар`);
      modelPanelChecks(await domInfo(page), 'sphere', `${name} после выбора: `);
      await page.locator('#model-done').tap();
      await page.waitForSelector('#app[data-panel="closed"]');
      await page.waitForTimeout(220);
      checkClosedFresh(await domInfo(page), { rotated: true, canUndo: true });
      record(section, `layout_${viewport.width}x${viewport.height}`, { panel: open.rects.modelPanel, scroll: open.modelScroll, cards: open.rects.modelCards.length });
    });
  }

  /* --- E. Текст 200%: панель «Модель» прокручивается по вертикали, карточки доступны --- */
  await withSession({ viewport: PORTRAIT, seed: { ...DEFAULT_STATE, hasRotated: true } }, async ({ page }) => {
    await applyLargeText(page);
    await openModelPanel(page);
    const info = await domInfo(page);
    const labelsLarge = await modelLabelMetrics(page);
    check(
      labelsHealthy(labelsLarge),
      'текст 200%: все 14 подписей (имена и пояснения) видны целиком — слова не разорваны, строк из одной буквы и обрезки нет; вертикальная прокрутка панели допустима',
      summarizeLabels(labelsLarge),
    );
    record(section, 'labels_200pct', { ok: labelsHealthy(labelsLarge), cards: summarizeLabels(labelsLarge) });
    check(info.app.textScale === 'large', 'текст 200%: приложение распознало крупный шрифт');
    check(info.modelScroll.w <= info.modelScroll.cw + 1, 'текст 200%: горизонтальной прокрутки панели «Модель» нет', info.modelScroll);
    check(info.modelScroll.h > info.modelScroll.ch + 1, 'текст 200%: панель «Модель» прокручивается по вертикали', info.modelScroll);
    check(info.overflowing.length === 0, 'текст 200%: подписи панели «Модель» не обрезаны', { overflowing: info.overflowing });
    for (const selector of ['#model-done', ...SUBJECT_CARDS.map((id) => `#${id}`)]) {
      const result = await page.evaluate((sel) => {
        const panel = document.getElementById('model-panel');
        const element = document.querySelector(sel);
        if (!panel || !element) return null;
        element.scrollIntoView({ block: 'center', inline: 'nearest' });
        const pr = panel.getBoundingClientRect();
        const r = element.getBoundingClientRect();
        return { selector: sel, left: +r.left.toFixed(2), right: +r.right.toFixed(2), top: +r.top.toFixed(2), bottom: +r.bottom.toFixed(2), width: +r.width.toFixed(2), height: +r.height.toFixed(2), panelLeft: +pr.left.toFixed(2), panelRight: +pr.right.toFixed(2), panelTop: +pr.top.toFixed(2), panelBottom: +pr.bottom.toFixed(2) };
      }, selector);
      check(
        result !== null && result.left >= result.panelLeft - 0.5 && result.right <= result.panelRight + 0.5 && result.top >= result.panelTop - 0.5 && result.bottom <= result.panelBottom + 0.5,
        `текст 200%: «${selector}» целиком виден внутри панели после прокрутки`,
        result,
      );
      check(result !== null && result.width >= 44 && result.height >= 44, `текст 200%: «${selector}» — зона не меньше 44×44`, result);
      await wait(40);
    }
    await page.evaluate(() => {
      const panel = document.getElementById('model-panel');
      if (panel) panel.scrollTop = 0;
    });
    await page.waitForTimeout(160);
    await fullShot(page, 'stage6-15-model-text200.png');
    await page.locator('#model-card-david').tap();
    await waitSubjectSettled(page);
    check((await readStateAfterSave(page, 300)).subject === 'david', 'текст 200%: карточка Давида выбирается');
    record(section, 'text200', { scroll: info.modelScroll, artifact: 'stage6-15-model-text200.png' });
  });

  /* --- F. Миграция снимка версии 3 (с hairVisible) в версию 6 --- */
  await withSession(
    {
      viewport: PORTRAIT,
      seed: {
        version: 3,
        yaw: 48,
        pitch: 5,
        zoom: 1.37,
        panX: 0.2,
        panY: -0.1,
        azimuth: 100,
        elevation: 20,
        primaryLight: { enabled: false, intensity: 85, color: 'warm' },
        secondLight: { enabled: true, intensity: 65, color: 'cool', azimuth: 210, elevation: -15 },
        hairVisible: false,
        hasRotated: true,
      },
    },
    async ({ page }) => {
      const info = await domInfo(page);
      checkShell(info, PORTRAIT, 'bottom');
      checkClosedFresh(info, { rotated: true });
      const before = await page.evaluate((key) => localStorage.getItem(key), KEY);
      check(JSON.parse(before).version === 3 && JSON.parse(before).hairVisible === false, 'до первого действия старый снимок версии 3 не переписан');
      check(/плоскостн[а-я]* обрубовк[а-я]*/i.test(info.attrs.canvasLabel), 'снимок версии 3 без subject открывается с плоскостной обрубовкой (новый DEFAULT_SUBJECT)');
      const labelBefore = info.attrs.canvasLabel;
      const storedBefore = await readState(page);
      await touchDrag(page, { x: 410, y: 440 }, { x: 450, y: 440 }, { steps: 5, hold: 14 });
      const migrated = await readStateAfterSave(page, 380);
      check(migrated.version === 8 && migrated.subject === 'head_structure' && migrated.thirdLight === null, 'после первого действия снимок v3 сохраняется как v8 с subject=head_structure и thirdLight=null', { version: migrated.version, subject: migrated.subject, thirdLight: migrated.thirdLight });
      check(!('hairVisible' in migrated), 'hairVisible из старого снимка отброшен');
      check(migrated.azimuth === 100 && migrated.elevation === 20, 'азимут и высота первой лампы сохранены', { azimuth: migrated.azimuth, elevation: migrated.elevation });
      const legacyLight = (lamp, withPosition) => ({
        enabled: lamp.enabled,
        intensity: lamp.intensity,
        color: lamp.color,
        ...(withPosition ? { azimuth: lamp.azimuth, elevation: lamp.elevation } : {}),
      });
      check(
        stableJson(migrated.primaryLight) === stableJson({ ...legacyLight(storedBefore.primaryLight, false), type: 'sun', modifier: 'none' }) &&
          stableJson(migrated.secondLight) === stableJson({ ...legacyLight(storedBefore.secondLight, true), type: 'sun', modifier: 'none' }),
        'настройки обеих ламп сохранены при миграции; прежний прямой свет стал type=sun, modifier=none',
        { primary: migrated.primaryLight, second: migrated.secondLight },
      );
      check(migrated.pitch === 5 && migrated.zoom === 1.37 && Math.abs(migrated.panX - 0.2) < 0.001 && Math.abs(migrated.panY + 0.1) < 0.001, 'наклон, масштаб и сдвиг кадра сохранены', { pitch: migrated.pitch, zoom: migrated.zoom, panX: migrated.panX, panY: migrated.panY });
      check(Math.abs(migrated.yaw - 48) > 1, 'поворот после жеста сохранён поверх мигрированных значений', { yaw: migrated.yaw });
      await reloadScene(page);
      const reloaded = await domInfo(page);
      check(reloaded.attrs.canvasLabel === labelBefore, 'после reload мигрированный снимок v5 открывается с той же моделью');
      check((await readState(page)).version === 8, 'после reload версия снимка остаётся 8');
      record(section, 'migrationV3', { from: JSON.parse(before).version, to: migrated.version, subject: migrated.subject, azimuth: migrated.azimuth, elevation: migrated.elevation, zoom: migrated.zoom });
    },
  );

  /* --- G. Совместимость: снимок v4 с прежним subject: 'aphrodite' показывает «Анатомию женщины» --- */
  // Афродиту заменили на Фаустину (fix2), затем Фаустину убрали (fix4, 19.12.2026, вечер),
  // а 21.12.2026 по просьбе художника убрали «Портрет модели» (model_woman) и «Илью» (ilya).
  // Старый снимок v4 не должен терять свет, позу, лампы и кадр: при чтении 'aphrodite',
  // 'faustina' и 'model_woman' → 'female_anatomy' («Анатомия женщины»), 'ilya' → 'male_anatomy'
  // («Анатомия мужчины»). Первое же действие сохраняет актуальный subject. До действия
  // сырые байты не тронуты.
  const legacyAphroditeSeed = {
    version: 4,
    yaw: 48,
    pitch: 5,
    zoom: 1.37,
    panX: 0.2,
    panY: -0.1,
    azimuth: 100,
    elevation: 20,
    primaryLight: { enabled: true, intensity: 85, color: 'warm' },
    secondLight: { enabled: true, intensity: 70, color: 'warm', azimuth: 210, elevation: -15 },
    subject: 'aphrodite',
    hasRotated: true,
  };
  let legacyAphroditeScene = null;
  await withSession({ viewport: PORTRAIT, seed: legacyAphroditeSeed }, async ({ page }) => {
    const info = await domInfo(page);
    checkShell(info, PORTRAIT, 'bottom');
    checkClosedFresh(info, { rotated: true });
    check(/анатомическ[а-я]* голова женщины/.test(info.attrs.canvasLabel) && !/Афродит|Фаустин|пучк|Иль[яи]/.test(info.attrs.canvasLabel), 'снимок v4 с subject=aphrodite открывается как «Анатомия женщины» (без удалённых моделей и прежних имён)', { label: info.attrs.canvasLabel });
    check((info.attrs.modelAriaLabel || '').includes('Анатомия женщины'), 'кнопка «Модель» для снимка с aphrodite называет «Анатомия женщины»', { label: info.attrs.modelAriaLabel });
    for (const removedId of ['aphrodite', 'faustina', 'model_woman', 'ilya', 'female_plaster']) {
      check((await page.locator(`#model-card-${removedId}`).count()) === 0, `в панели нет карточки удалённой модели ${removedId}`);
    }
    check((await page.locator('#model-card-female_anatomy').count()) === 1, 'в панели есть карточка female_anatomy');
    await openModelPanel(page);
    modelPanelChecks(await domInfo(page), 'female_anatomy', 'снимок aphrodite: ');
    await page.locator('#model-done').tap();
    await page.waitForSelector('#app[data-panel="closed"]');
    await page.waitForTimeout(240);
    const before = await readState(page);
    check(before.subject === 'aphrodite' && before.azimuth === 100 && before.elevation === 20, 'до первого действия прежний снимок не переписан (subject=aphrodite, свет на месте)', { subject: before.subject, azimuth: before.azimuth, elevation: before.elevation });
    legacyAphroditeScene = await sceneShot(page, 'stage6-15-anatomy-legacy-aphrodite-scene.png');
    await touchDrag(page, { x: 410, y: 440 }, { x: 450, y: 440 }, { steps: 5, hold: 14 });
    const saved = await readStateAfterSave(page, 380);
    check(saved.version === 8 && saved.subject === 'female_anatomy', 'после первого действия снимок сохраняет актуальный subject=female_anatomy уже в версии 8', { version: saved.version, subject: saved.subject });
    check(saved.azimuth === 100 && saved.elevation === 20, 'азимут и высота первой лампы сохранены при aphrodite→female_anatomy', { azimuth: saved.azimuth, elevation: saved.elevation });
    const legacyView = (lamp, withPosition) => ({
      enabled: lamp.enabled,
      intensity: lamp.intensity,
      color: lamp.color,
      ...(withPosition ? { azimuth: lamp.azimuth, elevation: lamp.elevation } : {}),
    });
    check(
      stableJson(saved.primaryLight) === stableJson({ ...legacyView(before.primaryLight, false), type: 'sun', modifier: 'none' }) &&
        stableJson(saved.secondLight) === stableJson({ ...legacyView(before.secondLight, true), type: 'sun', modifier: 'none' }),
      'настройки обеих ламп сохранены при aphrodite→female_anatomy; прежний прямой свет стал type=sun, modifier=none',
      { primary: saved.primaryLight, second: saved.secondLight },
    );
    check(saved.pitch === 5 && saved.zoom === 1.37 && Math.abs(saved.panX - 0.2) < 0.001 && Math.abs(saved.panY + 0.1) < 0.001, 'наклон, масштаб и сдвиг кадра сохранены при aphrodite→female_anatomy', { pitch: saved.pitch, zoom: saved.zoom, panX: saved.panX, panY: saved.panY });
    check(saved.thirdLight === null && saved.backdrop === null && saved.surface === null, 'при миграции v4 добавлены thirdLight=null, backdrop=null и surface=null', { thirdLight: saved.thirdLight, backdrop: saved.backdrop, surface: saved.surface });
    check(saved.hasRotated === true && Math.abs(saved.yaw - before.yaw) > 1, 'поворот после жеста сохранён поверх прежней позы', { yawBefore: before.yaw, yawAfter: saved.yaw });
    await reloadScene(page);
    const reloaded = await domInfo(page);
    check(reloaded.attrs.canvasLabel.includes('анатомическая голова женщины') && !/Афродит|Фаустин|пучк|Иль[яи]/.test(reloaded.attrs.canvasLabel), 'после reload снимок остаётся с «Анатомией женщины»', { label: reloaded.attrs.canvasLabel });
    check((await readState(page)).subject === 'female_anatomy', 'после reload в localStorage subject=female_anatomy (а не aphrodite)');
    record(section, 'legacyAphrodite', { savedSubject: saved.subject, azimuth: saved.azimuth, elevation: saved.elevation, yawBefore: before.yaw, yawAfter: saved.yaw, artifact: 'stage6-15-anatomy-legacy-aphrodite-scene.png' });
  });
  // Тот же снимок, но с явным subject: 'female_anatomy', даёт попиксельно тот же кадр.
  await withSession({ viewport: PORTRAIT, seed: { ...legacyAphroditeSeed, subject: 'female_anatomy' } }, async ({ page }) => {
    const explicitScene = await sceneShot(page, 'stage6-15-anatomy-explicit-scene.png');
    const legacyVsExplicit = await diffShots(legacyAphroditeScene, explicitScene);
    check(legacyVsExplicit.diffPixels === 0 && legacyVsExplicit.maxDiff === 0, 'снимок с прежним subject=aphrodite даёт попиксельно тот же кадр, что и явный subject=female_anatomy с теми же светом и позой', legacyVsExplicit);
    record(section, 'legacyAphroditePixels', { diffPixels: legacyVsExplicit.diffPixels, maxDiff: legacyVsExplicit.maxDiff });
  });
  // Снимок v4 с удалённым subject: 'model_woman' читается так же, как aphrodite → female_anatomy.
  await withSession({ viewport: PORTRAIT, seed: { ...legacyAphroditeSeed, subject: 'model_woman' } }, async ({ page }) => {
    const info = await domInfo(page);
    check(/анатомическ[а-я]* голова женщины/.test(info.attrs.canvasLabel) && (info.attrs.modelAriaLabel || '').includes('Анатомия женщины') && !/пучк|Портрет модели/.test(info.attrs.canvasLabel + info.attrs.modelAriaLabel), 'снимок v4 с subject=model_woman открывается как «Анатомия женщины»', { label: info.attrs.canvasLabel, aria: info.attrs.modelAriaLabel });
    const before = await readState(page);
    check(before.subject === 'model_woman' && before.azimuth === 100 && before.elevation === 20, 'до первого действия снимок с model_woman не переписан', { subject: before.subject });
    const scene = await sceneShot(page);
    const same = await diffShots(legacyAphroditeScene, scene);
    check(same.diffPixels === 0 && same.maxDiff === 0, 'снимок с subject=model_woman даёт попиксельно тот же кадр, что и aphrodite → female_anatomy', same);
    record(section, 'legacyModelWoman', { savedSubject: before.subject, diffPixels: same.diffPixels, maxDiff: same.maxDiff });
  });

  // Снимок v4 с удалённым subject: 'ilya' читается как «Анатомия мужчины» (male_anatomy):
  // подпись, карточки, свет, поза, обе лампы и кадр сохраняются, первое действие пишет male_anatomy.
  let legacyIlyaScene = null;
  await withSession({ viewport: PORTRAIT, seed: { ...legacyAphroditeSeed, subject: 'ilya' } }, async ({ page }) => {
    const info = await domInfo(page);
    checkShell(info, PORTRAIT, 'bottom');
    checkClosedFresh(info, { rotated: true });
    check(/анатомическ[а-я]* голова мужчины/.test(info.attrs.canvasLabel) && !/Афродит|Фаустин|пучк|Иль[яи]/.test(info.attrs.canvasLabel), 'снимок v4 с subject=ilya открывается как «Анатомия мужчины» (без удалённых моделей и прежних имён)', { label: info.attrs.canvasLabel });
    check((info.attrs.modelAriaLabel || '').includes('Анатомия мужчины'), 'кнопка «Модель» для снимка с ilya называет «Анатомия мужчины»', { label: info.attrs.modelAriaLabel });
    check((await page.locator('#model-card-ilya').count()) === 0 && (await page.locator('#model-card-model_woman').count()) === 0 && (await page.locator('#model-card-male_anatomy').count()) === 1, 'в панели только актуальные карточки: карточек ilya и model_woman нет');
    await openModelPanel(page);
    modelPanelChecks(await domInfo(page), 'male_anatomy', 'снимок ilya: ');
    await page.locator('#model-done').tap();
    await page.waitForSelector('#app[data-panel="closed"]');
    await page.waitForTimeout(240);
    const before = await readState(page);
    check(before.subject === 'ilya' && before.azimuth === 100 && before.elevation === 20, 'до первого действия прежний снимок с ilya не переписан (свет на месте)', { subject: before.subject, azimuth: before.azimuth, elevation: before.elevation });
    legacyIlyaScene = await sceneShot(page, 'stage6-15-anatomy-legacy-ilya-scene.png');
    const legacyIlyaImage = await analyzeSingle(legacyIlyaScene, PORTRAIT.width, PORTRAIT.height);
    check(legacyIlyaImage.alpha.count > 40000 && legacyIlyaImage.interior.p95 - legacyIlyaImage.interior.p05 >= 40, '«Анатомия мужчины» из снимка с ilya отрисована: заметный силуэт и светотень', { alpha: legacyIlyaImage.alpha.count, interior: [legacyIlyaImage.interior.p05, legacyIlyaImage.interior.p95] });
    await touchDrag(page, { x: 410, y: 440 }, { x: 450, y: 440 }, { steps: 5, hold: 14 });
    const saved = await readStateAfterSave(page, 380);
    check(saved.version === 8 && saved.subject === 'male_anatomy', 'после первого действия снимок с ilya сохраняет актуальный subject=male_anatomy уже в версии 8', { version: saved.version, subject: saved.subject });
    check(saved.azimuth === 100 && saved.elevation === 20, 'азимут и высота первой лампы сохранены при ilya→male_anatomy', { azimuth: saved.azimuth, elevation: saved.elevation });
    const legacyIlyaView = (lamp, withPosition) => ({
      enabled: lamp.enabled,
      intensity: lamp.intensity,
      color: lamp.color,
      ...(withPosition ? { azimuth: lamp.azimuth, elevation: lamp.elevation } : {}),
    });
    check(
      stableJson(saved.primaryLight) === stableJson({ ...legacyIlyaView(before.primaryLight, false), type: 'sun', modifier: 'none' }) &&
        stableJson(saved.secondLight) === stableJson({ ...legacyIlyaView(before.secondLight, true), type: 'sun', modifier: 'none' }),
      'настройки обеих ламп сохранены при ilya→male_anatomy; прежний прямой свет стал type=sun, modifier=none',
      { primary: saved.primaryLight, second: saved.secondLight },
    );
    check(saved.pitch === 5 && saved.zoom === 1.37 && Math.abs(saved.panX - 0.2) < 0.001 && Math.abs(saved.panY + 0.1) < 0.001, 'наклон, масштаб и сдвиг кадра сохранены при ilya→male_anatomy', { pitch: saved.pitch, zoom: saved.zoom, panX: saved.panX, panY: saved.panY });
    check(saved.thirdLight === null && saved.backdrop === null && saved.surface === null, 'при миграции v4 с ilya добавлены thirdLight=null, backdrop=null и surface=null', { thirdLight: saved.thirdLight, backdrop: saved.backdrop, surface: saved.surface });
    check(saved.hasRotated === true && Math.abs(saved.yaw - before.yaw) > 1, 'поворот после жеста сохранён поверх прежней позы (ilya)', { yawBefore: before.yaw, yawAfter: saved.yaw });
    await reloadScene(page);
    const reloaded = await domInfo(page);
    check(reloaded.attrs.canvasLabel.includes('анатомическая голова мужчины') && !/Афродит|Фаустин|пучк|Иль[яи]/.test(reloaded.attrs.canvasLabel), 'после reload снимок остаётся с «Анатомией мужчины»', { label: reloaded.attrs.canvasLabel });
    check((await readState(page)).subject === 'male_anatomy', 'после reload в localStorage subject=male_anatomy (а не ilya)');
    record(section, 'legacyIlya', { savedSubject: saved.subject, azimuth: saved.azimuth, elevation: saved.elevation, yawBefore: before.yaw, yawAfter: saved.yaw, alpha: legacyIlyaImage.alpha.count, artifact: 'stage6-15-anatomy-legacy-ilya-scene.png' });
  });
  // Тот же снимок с явным subject: 'male_anatomy' даёт попиксельно тот же кадр.
  await withSession({ viewport: PORTRAIT, seed: { ...legacyAphroditeSeed, subject: 'male_anatomy' } }, async ({ page }) => {
    const explicitScene = await sceneShot(page, 'stage6-15-anatomy-explicit-ilya-scene.png');
    const legacyVsExplicit = await diffShots(legacyIlyaScene, explicitScene);
    check(legacyVsExplicit.diffPixels === 0 && legacyVsExplicit.maxDiff === 0, 'снимок с прежним subject=ilya даёт попиксельно тот же кадр, что и явный subject=male_anatomy с теми же светом и позой', legacyVsExplicit);
    record(section, 'legacyIlyaPixels', { diffPixels: legacyVsExplicit.diffPixels, maxDiff: legacyVsExplicit.maxDiff });
  });

  /* --- H. Обрубовка по Гудону заменена 22.12.2026: старый снимок с subject 'houdon'
   * открывается с новой плоскостной обрубовкой head_structure, сохраняя свет, позу и кадр;
   * до первого действия сырые байты localStorage не переписаны, после — subject=head_structure. --- */
  const legacyHoudonSeed = { ...DEFAULT_STATE, subject: 'houdon', yaw: 48, pitch: 5, hasRotated: true };
  let legacyHoudonScene = null;
  await withSession({ viewport: PORTRAIT, seed: legacyHoudonSeed }, async ({ page }) => {
    const info = await domInfo(page);
    checkShell(info, PORTRAIT, 'bottom');
    checkClosedFresh(info, { rotated: true });
    check(/плоскостн[а-я]* обрубовк[а-я]*/i.test(info.attrs.canvasLabel) && !/по Гудону/i.test(info.attrs.canvasLabel), 'старый снимок с subject=houdon открывается с новой плоскостной обрубовкой', { label: info.attrs.canvasLabel });
    check(info.attrs.modelPressed.startsWith('head_structure:true') && !info.attrs.modelPressed.includes('houdon'), 'в панели выбрана карточка head_structure, карточки houdon нет', { pressed: info.attrs.modelPressed });
    await openModelPanel(page);
    modelPanelChecks(await domInfo(page), 'head_structure', 'снимок houdon: ');
    await page.locator('#model-done').tap();
    await page.waitForSelector('#app[data-panel="closed"]');
    await page.waitForTimeout(240);
    const before = await readState(page);
    check(before.subject === 'houdon' && before.yaw === 48 && before.pitch === 5 && before.azimuth === 322 && before.elevation === 36, 'до первого действия прежний снимок houdon не переписан (свет и поза на месте)', { subject: before.subject, yaw: before.yaw, pitch: before.pitch, azimuth: before.azimuth, elevation: before.elevation });
    legacyHoudonScene = await sceneShot(page, 'stage6-15-legacy-houdon-scene.png');
    const legacyHoudonImage = await analyzeSingle(legacyHoudonScene, PORTRAIT.width, PORTRAIT.height);
    check(legacyHoudonImage.alpha.count > 100000 && legacyHoudonImage.interior.p95 - legacyHoudonImage.interior.p05 >= 40, 'новая обрубовка из старого снимка houdon отрисована: заметный силуэт и светотень', { alpha: legacyHoudonImage.alpha.count, interior: [legacyHoudonImage.interior.p05, legacyHoudonImage.interior.p95] });
    await touchDrag(page, { x: 410, y: 440 }, { x: 450, y: 440 }, { steps: 5, hold: 14 });
    const saved = await readStateAfterSave(page, 380);
    check(saved.version === 8 && saved.subject === 'head_structure', 'после первого действия houdon сохраняется как head_structure в версии 8', { version: saved.version, subject: saved.subject });
    check(saved.azimuth === 322 && saved.elevation === 36 && stableJson(saved.primaryLight) === stableJson(DEFAULT_STATE.primaryLight), 'свет первой лампы сохранён при houdon→head_structure', { azimuth: saved.azimuth, elevation: saved.elevation, primaryLight: saved.primaryLight });
    check(saved.pitch === 5 && Math.abs(saved.yaw - 48) > 1 && saved.hasRotated === true, 'поза сохранена, жест поворота применён поверх неё (houdon→head_structure)', { yaw: saved.yaw, pitch: saved.pitch });
    await reloadScene(page);
    const reloaded = await domInfo(page);
    check(/плоскостн[а-я]* обрубовк[а-я]*/i.test(reloaded.attrs.canvasLabel), 'после reload мигрированный снимок остаётся с новой обрубовкой', { label: reloaded.attrs.canvasLabel });
    check((await readState(page)).subject === 'head_structure', 'после reload в localStorage subject=head_structure (а не houdon)');
    record(section, 'legacyHoudon', { savedSubject: saved.subject, azimuth: saved.azimuth, elevation: saved.elevation, yaw: saved.yaw, alpha: legacyHoudonImage.alpha.count, artifact: 'stage6-15-legacy-houdon-scene.png' });
  });
  // Явный subject 'head_structure' с теми же светом и позой даёт попиксельно тот же кадр.
  await withSession({ viewport: PORTRAIT, seed: { ...legacyHoudonSeed, subject: 'head_structure' } }, async ({ page }) => {
    const explicitScene = await sceneShot(page);
    const legacyVsExplicit = await diffShots(legacyHoudonScene, explicitScene);
    check(legacyVsExplicit.diffPixels === 0 && legacyVsExplicit.maxDiff === 0, 'снимок с прежним subject=houdon даёт попиксельно тот же кадр, что и явный subject=head_structure с теми же светом и позой', legacyVsExplicit);
    record(section, 'legacyHoudonPixels', { diffPixels: legacyVsExplicit.diffPixels, maxDiff: legacyVsExplicit.maxDiff });
  });
}

/* ------------------------------------------------------------------ */
/* 17. Третий источник, RGB, типы света и насадки (версия 6)            */
/* ------------------------------------------------------------------ */

async function sectionLightStudioV5() {
  const section = '17. Третий источник, RGB, типы и насадки';
  /** Нативный color input в headless не открыть; эмулируем выбор художника одним change. */
  const setCustomColor = (page, value) =>
    page.evaluate((hex) => {
      const input = document.getElementById('light-color-custom');
      input.value = hex;
      input.dispatchEvent(new Event('change', { bubbles: true }));
    }, value);
  const lampPoint = (azimuth) => [
    120 + Math.sin((azimuth * Math.PI) / 180) * 78,
    120 + Math.cos((azimuth * Math.PI) / 180) * 78,
  ];

  await withSession({ viewport: PORTRAIT, seed: { ...DEFAULT_STATE, hasRotated: true } }, async ({ page }) => {
    const baseScene = await sceneShot(page);
    await page.locator('#light-trigger').tap();
    await page.waitForSelector('#app[data-panel="open"]');
    await waitPanelOpaque(page);
    let ui = await domInfo(page);
    const panelMetrics = await page.evaluate(() => {
      const panel = document.getElementById('light-panel');
      const style = getComputedStyle(panel);
      return {
        height: panel.getBoundingClientRect().height,
        overflowY: style.overflowY,
        overscrollY: style.overscrollBehaviorY,
        scrollable: panel.scrollHeight > panel.clientHeight + 1,
      };
    });
    check(
      panelMetrics.height === 292 && panelMetrics.overflowY === 'auto' && panelMetrics.overscrollY === 'contain' && panelMetrics.scrollable,
      '17: панель сохранила высоту 292 px и прокручивает новые строки внутри себя (overflow-y:auto, overscroll-behavior:contain)',
      panelMetrics,
    );
    check(ui.hidden.lampTile3 === true && ui.visible.lampTile3 === false, '17: третьей плитки по умолчанию нет');
    check(ui.attrs.orbitOther2Hidden === true && ui.attrs.orbitOtherHidden === true, '17: дополнительные точки схемы скрыты при одной лампе');
    check(
      ui.attrs.typeValue === 'sun' && ui.attrs.modifierValue === 'softbox',
      '17: по умолчанию выбраны «Солнце» и «Софтбокс» — мягкий естественный свет',
      { type: ui.attrs.typeValue, modifier: ui.attrs.modifierValue },
    );
    check(
      ui.attrs.typeOptions.join('|') === 'sun:Солнце|bulb:Лампочка|spot:Прожектор',
      '17: в списке типов три русских варианта без «Естественного света», солнце первое',
      ui.attrs.typeOptions,
    );
    check(
      ui.attrs.modifierOptions.join('|') === 'none:Без насадки|octabox:Октобокс|softbox:Софтбокс|beauty:Портретная тарелка',
      '17: в списке насадок ровно четыре русских варианта в нужном порядке',
      ui.attrs.modifierOptions,
    );
    check(ui.attrs.typeLabel === 'Тип света' && ui.attrs.modifierLabel === 'Насадка', '17: у списков есть видимые подписи «Тип света» и «Насадка»', { type: ui.attrs.typeLabel, modifier: ui.attrs.modifierLabel });
    check(
      ui.attrs.customColorValue === '#ffffff' && ui.attrs.colorValueText === '#FFFFFF' && ui.attrs.colorValueFor === 'light-color-custom',
      '17: свой цвет показывает текущий белый как #FFFFFF и связан с полем выбора цвета',
      { input: ui.attrs.customColorValue, text: ui.attrs.colorValueText },
    );
    check(
      typeof ui.attrs.customColorLabel === 'string' && ui.attrs.customColorLabel.includes('Свой') && ui.attrs.customColorLabel.includes('#FFFFFF'),
      '17: свой цвет входит в подписанный лейбл с HEX-выходом',
      ui.attrs.customColorLabel,
    );
    check((await page.locator('#light-color-custom').getAttribute('type')) === 'color', '17: свой цвет — нативный input type=color');
    for (const selector of ['#light-color-custom', '#light-type', '#light-modifier']) {
      const box = await page.locator(selector).evaluate((element) => {
        element.scrollIntoView({ block: 'center', inline: 'nearest' });
        const r = element.getBoundingClientRect();
        const panel = document.getElementById('light-panel').getBoundingClientRect();
        return {
          width: r.width,
          height: r.height,
          insideX: r.left >= panel.left - 0.5 && r.right <= panel.right + 0.5,
          insideY: r.top >= panel.top - 0.5 && r.bottom <= panel.bottom + 0.5,
        };
      });
      check(box.width >= 44 && box.height >= 44 && box.insideX && box.insideY, `17: «${selector}» — зона ≥44×44 и целиком в панели после прокрутки`, box);
    }
    await page.evaluate(() => {
      document.getElementById('light-panel').scrollTop = 0;
    });
    await page.waitForTimeout(120);

    /* --- Тип света: «Лампочка» — один шаг истории и озвучка. --- */
    await page.locator('#light-type').selectOption('bulb');
    await page.waitForTimeout(140);
    let state = await readStateAfterSave(page, 340);
    check(state.primaryLight.type === 'bulb' && state.primaryLight.modifier === 'softbox', '17: выбор «Лампочка» записывает тип первой лампы, насадка сохраняется', state.primaryLight);
    check((await page.locator('#light-type').inputValue()) === 'bulb', '17: список типа показывает bulb');
    ui = await domInfo(page);
    check(ui.attrs.liveStatus.includes('Тип света: Лампочка.'), '17: смена типа озвучена через live-регион', { live: ui.attrs.liveStatus });
    const sunScene = await sceneShot(page, 'stage6-17-sun.png');
    const sunCmp = await compareScenes(baseScene, sunScene, PORTRAIT.width, PORTRAIT.height);
    check(sunCmp.alpha.xor === 0 && sunCmp.interior.changedFraction > 0.01, '17: смена типа на «Лампочку» меняет светотень, не меняя силуэт', { xor: sunCmp.alpha.xor, changed: sunCmp.interior.changedFraction });
    await page.locator('#undo').tap();
    await page.waitForTimeout(300);
    state = await readStateAfterSave(page, 340);
    check(state.primaryLight.type === 'sun' && state.primaryLight.modifier === 'softbox', '17: одна отмена возвращает солнце и софтбокс');
    ui = await domInfo(page);
    check(ui.attrs.typeValue === 'sun', '17: после отмены список типа снова показывает sun', { value: ui.attrs.typeValue });

    /* --- Насадка: «Портретная тарелка» — один шаг истории и озвучка. --- */
    await page.locator('#light-modifier').selectOption('beauty');
    await page.waitForTimeout(140);
    state = await readStateAfterSave(page, 340);
    check(state.primaryLight.modifier === 'beauty' && state.primaryLight.type === 'sun', '17: выбор «Портретной тарелки» записывает жёсткую насадку первой лампы', state.primaryLight);
    ui = await domInfo(page);
    check(ui.attrs.liveStatus.includes('Насадка: Портретная тарелка.'), '17: смена насадки озвучена через live-регион', { live: ui.attrs.liveStatus });
    const hardScene = await sceneShot(page, 'stage6-17-beauty.png');
    const hardCmp = await diffShots(baseScene, hardScene);
    check(hardCmp.diffPixels > 1000, '17: жёсткая тарелка заметно меняет светотень относительно мягкого софтбокса', { changedPixels: hardCmp.diffPixels });
    await page.locator('#undo').tap();
    await page.waitForTimeout(300);
    state = await readStateAfterSave(page, 340);
    check(state.primaryLight.modifier === 'softbox', '17: одна отмена возвращает «Софтбокс»');
    check((await page.locator('#light-modifier').inputValue()) === 'softbox', '17: после отмены список насадок снова показывает softbox');

    /* --- Произвольный RGB-цвет: change — один шаг, HEX-подпись, пресеты не выбраны. --- */
    await setCustomColor(page, '#ff8800');
    await page.waitForTimeout(140);
    state = await readStateAfterSave(page, 340);
    check(state.primaryLight.color === '#ff8800', '17: свой цвет записан в состояние в нижнем регистре', { color: state.primaryLight.color });
    ui = await domInfo(page);
    check(ui.attrs.customColorValue === '#ff8800' && ui.attrs.colorValueText === '#FF8800', '17: поле цвета и HEX-подпись показывают выбранный #FF8800', { input: ui.attrs.customColorValue, text: ui.attrs.colorValueText });
    check(ui.attrs.colors.every((color) => color.pressed === 'false' && color.checkVisible === false), '17: при своём цвете ни один пресет не отмечен', ui.attrs.colors);
    check(ui.attrs.liveStatus.includes('Свой цвет: #ff8800.'), '17: свой цвет озвучен через live-регион', { live: ui.attrs.liveStatus });
    const hexScene = await sceneShot(page, 'stage6-17-custom-color.png');
    const hexCmp = await compareScenes(baseScene, hexScene, PORTRAIT.width, PORTRAIT.height);
    check(hexCmp.alpha.xor === 0 && hexCmp.interior.changedFraction > 0.01, '17: произвольный RGB-цвет меняет светотень, не меняя силуэт', { xor: hexCmp.alpha.xor, changed: hexCmp.interior.changedFraction });
    await page.locator('#undo').tap();
    await page.waitForTimeout(300);
    state = await readStateAfterSave(page, 340);
    check(state.primaryLight.color === 'white', '17: одна отмена возвращает прежний белый цвет');
    ui = await domInfo(page);
    check(
      ui.attrs.customColorValue === '#ffffff' && ui.attrs.colorValueText === '#FFFFFF' && ui.attrs.colors.find((color) => color.id === 'white').pressed === 'true',
      '17: после отмены свой цвет и пресет «Белый» снова согласованы',
      { input: ui.attrs.customColorValue, colors: ui.attrs.colors },
    );
    // Пресет отражается и в поле своего цвета (без потери выбора пресета).
    await page.locator('#color-warm').tap();
    await page.waitForTimeout(260);
    ui = await domInfo(page);
    check(ui.attrs.customColorValue === '#ffc78a' && ui.attrs.colorValueText === '#FFC78A' && ui.attrs.colors.find((color) => color.id === 'warm').pressed === 'true', '17: пресет «Тёплый» показывает свой hex в поле цвета и остаётся выбранным', { input: ui.attrs.customColorValue, text: ui.attrs.colorValueText });
    await page.locator('#undo').tap();
    await page.waitForTimeout(280);
    state = await readStateAfterSave(page, 340);
    check(state.primaryLight.color === 'white' && state.primaryLight.type === 'sun' && state.primaryLight.modifier === 'softbox', '17: перед добавлением новых ламп первая снова в исходном виде');

    /* --- «Добавить свет»: сначала 02, затем 03. --- */
    await page.locator('#light-add').tap();
    await page.waitForTimeout(180);
    state = await readStateAfterSave(page, 340);
    check(state.secondLight !== null && state.thirdLight === null, '17: первое нажатие «Добавить свет» добавляет вторую лампу, третьей ещё нет');
    ui = await domInfo(page);
    check(ui.activeElement === 'lamp-select-2' && ui.visible.lightAdd === true && ui.hidden.lampTile3 === true, '17: вторая выбрана, фокус на ней; «Добавить свет» остаётся для третьей');
    await page.locator('#light-add').tap();
    await page.waitForTimeout(180);
    state = await readStateAfterSave(page, 360);
    assertState(state, { version: 8, thirdLight: THIRD_LIGHT_DEFAULT }, 0.001, '17: второе нажатие добавляет третью лампу с настройками по умолчанию');
    check(state.secondLight !== null && state.secondLight.color === 'cool' && state.thirdLight.color === 'warm', '17: вторая лампа осталась нетронутой рядом с третьей');
    ui = await domInfo(page);
    check(ui.visible.lampTile3 === true && ui.hidden.lampTile3 === false && ui.hidden.lightAdd === true && ui.visible.lampTile2 === true, '17: видны все три плитки; «Добавить свет» скрыта — источников уже три');
    check(ui.attrs.lightNumber === '03' && ui.attrs.lampActive === 'third' && ui.attrs.lamp3TileActive === 'true' && ui.attrs.lamp3Selected === 'true' && ui.attrs.lamp3State === 'вкл', '17: новая третья лампа выбрана, крупный номер — 03', { number: ui.attrs.lightNumber, active: ui.attrs.lampActive });
    check(ui.attrs.lamp3ToggleLabel === 'Лампа 03' && ui.attrs.lightRemove3Label === 'Удалить лампу 03', '17: у выключателя и удаления третьей лампы понятные доступные имена', { toggle: ui.attrs.lamp3ToggleLabel, remove: ui.attrs.lightRemove3Label });
    check(ui.activeElement === 'lamp-select-3', '17: после добавления третьей фокус переведён на её кнопку выбора', { active: ui.activeElement });
    check(ui.attrs.orbitLabel === 'Лампа 03 вокруг головы, вид сверху' && ui.attrs.orbitNow === '240' && ui.attrs.orbitText === describeLightText(240, 8), '17: схема управляет третьей лампой (240°, 8°)', { label: ui.attrs.orbitLabel, text: ui.attrs.orbitText });
    check(ui.attrs.orbitOtherHidden === false && ui.attrs.orbitOther2Hidden === false, '17: на схеме видны обе другие лампы', { other1: ui.attrs.orbitOtherHidden, other2: ui.attrs.orbitOther2Hidden });
    let xy = translateXY(ui.attrs.orbitOtherTransform);
    const firstPoint = lampPoint(322);
    assertNear(xy[0], firstPoint[0], 0.08, '17: первая «другая» точка схемы — лампа 01 на 322° (x)');
    assertNear(xy[1], firstPoint[1], 0.08, '17: первая «другая» точка схемы — лампа 01 на 322° (y)');
    xy = translateXY(ui.attrs.orbitOther2Transform);
    const secondPoint = lampPoint(120);
    assertNear(xy[0], secondPoint[0], 0.08, '17: вторая «другая» точка схемы — лампа 02 на 120° (x)');
    assertNear(xy[1], secondPoint[1], 0.08, '17: вторая «другая» точка схемы — лампа 02 на 120° (y)');
    // CSSOM сериализует выставленный из JS style.fill обратно в rgb(...).
    check(ui.attrs.orbitOtherDotFill === 'rgb(255, 255, 255)' && ui.attrs.orbitOther2DotFill === 'rgb(159, 200, 255)', '17: точки других ламп окрашены в цвета своих ламп', { first: ui.attrs.orbitOtherDotFill, second: ui.attrs.orbitOther2DotFill });
    const focusablesAll = [
      'undo',
      'drawing-start',
      'photo-save',
      'light-animation',
      'light-done',
      'orbit',
      'lamp-select-1',
      'lamp-toggle-1',
      'lamp-select-2',
      'lamp-toggle-2',
      'light-remove',
      'lamp-select-3',
      'lamp-toggle-3',
      'light-remove-3',
      'light-height',
      'light-brightness',
      'color-white',
      'color-warm',
      'color-cool',
      'light-color-custom',
      'light-type',
      'light-modifier',
    ];
    check(JSON.stringify(ui.focusables) === JSON.stringify(focusablesAll), '17: порядок фокуса с тремя лампами: плитки 01, 02 с удалением, 03 с удалением, затем ползунки, цвета, тип и насадка', { focusables: ui.focusables });
    for (const [name, r] of [
      ['выбор лампы 03', ui.rects.lampSelect3],
      ['выключатель лампы 03', ui.rects.lampToggle3],
      ['удаление лампы 03', ui.rects.lightRemove3],
    ]) {
      check(r.width >= 44 && r.height >= 44, `17: «${name}» — зона не меньше 44×44`, r);
    }

    /* --- Настройки третьей лампы независимы от первой и второй. --- */
    await page.locator('#light-type').selectOption('bulb');
    await page.waitForTimeout(130);
    await page.locator('#light-modifier').selectOption('beauty');
    await page.waitForTimeout(130);
    await setCustomColor(page, '#00aaff');
    await page.waitForTimeout(150);
    state = await readStateAfterSave(page, 360);
    check(state.thirdLight.type === 'bulb' && state.thirdLight.modifier === 'beauty' && state.thirdLight.color === '#00aaff', '17: тип, насадка и RGB применяются к активной третьей лампе', state.thirdLight);
    check(
      state.primaryLight.type === 'sun' && state.primaryLight.modifier === 'softbox' && state.primaryLight.color === 'white' && state.secondLight.type === 'sun' && state.secondLight.modifier === 'none' && state.secondLight.color === 'cool',
      '17: настройки первой и второй ламп не изменились',
      { primary: state.primaryLight, second: state.secondLight },
    );
    await page.locator('#light-brightness').focus();
    await page.locator('#light-brightness').press('ArrowRight');
    await page.locator('#light-brightness').press('ArrowRight');
    await page.waitForTimeout(280);
    state = await readStateAfterSave(page, 340);
    check(state.thirdLight.intensity === 50 && state.primaryLight.intensity === 100 && state.secondLight.intensity === 65, '17: яркость третьей лампы меняется отдельно (40% → 50%)', { third: state.thirdLight.intensity, primary: state.primaryLight.intensity, second: state.secondLight.intensity });

    const thirdOnScene = await sceneShot(page, 'stage6-17-third-on.png');
    await page.locator('#lamp-toggle-3').tap();
    await page.waitForTimeout(220);
    state = await readStateAfterSave(page, 340);
    check(state.thirdLight.enabled === false && state.primaryLight.enabled === true && state.secondLight.enabled === true, '17: третья лампа выключается отдельно, первые две остаются включёнными');
    ui = await domInfo(page);
    check(ui.attrs.lamp3State === 'выкл' && ui.attrs.lamp3ToggleChecked === 'false' && ui.attrs.lampActiveEnabled === 'false' && ui.attrs.lightNumber === '03', '17: интерфейс показывает третью лампу выключенной и остаётся на ней', { state: ui.attrs.lamp3State, checked: ui.attrs.lamp3ToggleChecked });
    const thirdOffCmp = await diffShots(thirdOnScene, await sceneShot(page));
    check(thirdOffCmp.diffPixels > 1000, '17: выключение третьей лампы реально меняет кадр (больше 1000 пикселей)', { changedPixels: thirdOffCmp.diffPixels, maxDiff: thirdOffCmp.maxDiff });
    await page.locator('#lamp-toggle-3').tap();
    await page.waitForTimeout(220);
    state = await readStateAfterSave(page, 340);
    check(state.thirdLight.enabled === true && state.thirdLight.type === 'bulb' && state.thirdLight.color === '#00aaff', '17: включение возвращает третьей лампе её настройки');
    const fullPanel = await fullShot(page, 'stage6-17-three-lamps-panel.png');
    void fullPanel;

    /* --- Сохранение и перезагрузка: три лампы, RGB, тип и насадка на месте. --- */
    const finalState = await readStateAfterSave(page, 340);
    await reloadScene(page);
    const persisted = await readState(page);
    assertState(persisted, finalState, 0.001, '17: после reload сохраняются все три лампы с RGB, типом, насадкой и яркостью');
    await page.locator('#light-trigger').tap();
    await page.waitForSelector('#app[data-panel="open"]');
    await waitPanelOpaque(page);
    ui = await domInfo(page);
    check(ui.visible.lampTile3 === true && ui.hidden.lightAdd === true && ui.attrs.lightNumber === '01' && ui.attrs.lampActive === 'primary', '17: после reload панель открывается с тремя лампами; активна первая (выбор в память не пишется)');
    check(ui.attrs.lamp3TileEnabled === 'true' && ui.attrs.lamp3State === 'вкл' && ui.attrs.lamp2State === 'вкл', '17: после reload все три лампы включены');
    await page.locator('#lamp-select-3').tap();
    await page.waitForTimeout(200);
    ui = await domInfo(page);
    check(
      ui.attrs.lightNumber === '03' && ui.attrs.lampActive === 'third' && ui.attrs.typeValue === 'bulb' && ui.attrs.modifierValue === 'beauty' && ui.attrs.customColorValue === '#00aaff' && ui.attrs.colorValueText === '#00AAFF' && ui.attrs.brightnessValue === '50%',
      '17: после reload у третьей лампы на месте «Лампочка», «Портретная тарелка», #00AAFF и 50%',
      { type: ui.attrs.typeValue, modifier: ui.attrs.modifierValue, color: ui.attrs.customColorValue, brightness: ui.attrs.brightnessValue },
    );
    check(ui.attrs.colors.every((color) => color.pressed === 'false'), '17: у третьей с произвольным цветом пресеты не отмечены и после reload', ui.attrs.colors);

    /* --- Удаление неактивной третьей сохраняет выбор второй. --- */
    await page.locator('#lamp-select-2').tap();
    await page.waitForTimeout(180);
    ui = await domInfo(page);
    check(ui.attrs.lampActive === 'second' && ui.attrs.lightNumber === '02' && ui.activeElement === 'lamp-select-2', '17: выбрана вторая лампа');
    await page.locator('#light-remove-3').tap();
    await page.waitForTimeout(220);
    state = await readStateAfterSave(page, 360);
    check(state.thirdLight === null && state.secondLight !== null && state.secondLight.azimuth === 120 && state.secondLight.color === 'cool', '17: удаление неактивной третьей убирает только её, вторая не меняется');
    ui = await domInfo(page);
    check(ui.attrs.lampActive === 'second' && ui.attrs.lightNumber === '02' && ui.activeElement === 'lamp-select-2', '17: после удаления неактивной третьей выбор и фокус остаются на второй лампе', { activeLamp: ui.attrs.lampActive, activeElement: ui.activeElement });
    check(ui.hidden.lampTile3 === true && ui.visible.lightAdd === true && ui.attrs.orbitOther2Hidden === true && ui.attrs.orbitOtherHidden === false, '17: третья плитка и вторая «другая» точка скрыты, «Добавить свет» вернулась');
    await page.locator('#undo').tap();
    await page.waitForTimeout(240);
    state = await readStateAfterSave(page, 360);
    check(state.thirdLight !== null && state.thirdLight.type === 'bulb' && state.thirdLight.modifier === 'beauty' && state.thirdLight.color === '#00aaff' && state.thirdLight.enabled === true, '17: одна отмена удаления возвращает третью лампу со всеми её настройками', state.thirdLight);
    ui = await domInfo(page);
    check(ui.visible.lampTile3 === true && ui.attrs.lampActive === 'second' && ui.hidden.lightAdd === true, '17: после отмены удаления снова три лампы, активна по-прежнему вторая');

    /* --- Удаление активной второй: активной становится первая, третья остаётся. --- */
    await page.locator('#light-remove').tap();
    await page.waitForTimeout(220);
    state = await readStateAfterSave(page, 360);
    check(state.secondLight === null && state.thirdLight !== null && state.thirdLight.color === '#00aaff', '17: удаление активной второй лампы не трогает третью');
    ui = await domInfo(page);
    check(ui.attrs.lampActive === 'primary' && ui.attrs.lightNumber === '01' && ui.activeElement === 'lamp-select-1', '17: после удаления активной второй активной становится первая, фокус на её кнопке', { activeLamp: ui.attrs.lampActive, activeElement: ui.activeElement });
    check(ui.visible.lampTile3 === true && ui.hidden.lampTile2 === true && ui.visible.lightAdd === true, '17: видны первая и третья, «Добавить свет» доступна');

    /* --- «Добавить свет» при отсутствующей второй: снова появляется 02, третья не меняется. --- */
    await page.locator('#light-add').tap();
    await page.waitForTimeout(220);
    state = await readStateAfterSave(page, 360);
    assertState(state, { version: 8, secondLight: SECOND_LIGHT_DEFAULT }, 0.001, '17: «Добавить свет» без второй добавляет вторую лампу по умолчанию');
    check(state.thirdLight !== null && state.thirdLight.type === 'bulb' && state.thirdLight.color === '#00aaff' && state.thirdLight.intensity === 50, '17: существующая третья лампа при добавлении второй не меняется');
    ui = await domInfo(page);
    check(ui.attrs.lampActive === 'second' && ui.activeElement === 'lamp-select-2' && ui.hidden.lightAdd === true && ui.visible.lampTile3 === true, '17: добавленная вторая выбрана, фокус на ней, источников снова три');

    serialize(section, {
      finalState,
      persisted: { version: persisted.version, thirdLight: persisted.thirdLight, secondLight: persisted.secondLight },
      thirdOnOffDiff: thirdOffCmp.diffPixels,
      artifacts: ['stage6-17-sun.png', 'stage6-17-custom-color.png', 'stage6-17-third-on.png', 'stage6-17-three-lamps-panel.png'],
    });
  });

  /* --- Узкое окно 540×900: высота 376 px не изменилась, до «Насадки» можно докрутить. --- */
  await withSession({ viewport: NARROW, seed: { ...DEFAULT_STATE, hasRotated: true } }, async ({ page }) => {
    await page.locator('#light-trigger').tap();
    await page.waitForSelector('#app[data-panel="open"]');
    await page.waitForTimeout(320);
    const ui = await domInfo(page);
    check(ui.rects.panel.height === 376, '17: в узком окне 540×900 высота панели осталась 376 px', ui.rects.panel);
    check(ui.panelScroll.w <= ui.panelScroll.cw + 1, '17: в узком окне у панели нет горизонтального переполнения', ui.panelScroll);
    const reached = await page.evaluate(() => {
      const panel = document.getElementById('light-panel');
      const element = document.getElementById('light-modifier');
      element.scrollIntoView({ block: 'center', inline: 'nearest' });
      const r = element.getBoundingClientRect();
      const pr = panel.getBoundingClientRect();
      return {
        inside: r.top >= pr.top - 0.5 && r.bottom <= pr.bottom + 0.5 && r.left >= pr.left - 0.5 && r.right <= pr.right + 0.5,
        width: r.width,
        height: r.height,
        overflowY: getComputedStyle(panel).overflowY,
        pageOverflowX: document.documentElement.scrollWidth > innerWidth,
      };
    });
    check(reached.inside && reached.width >= 44 && reached.height >= 44 && reached.overflowY === 'auto' && !reached.pageOverflowX, '17: в узком окне «Насадка» доступна прокруткой панели, ≥44×44, без горизонтального переполнения страницы', reached);
  });
}

/* ------------------------------------------------------------------ */
/* main                                                                */
/* ------------------------------------------------------------------ */

/* ------------------------------------------------------------------ */
/* 17. Фон и поверхность под моделью (этап 7)                          */
/* ------------------------------------------------------------------ */

const BACKDROP_CARD_IDS = [
  'backdrop-card-none',
  'backdrop-card-paper',
  'backdrop-card-plaster',
  'backdrop-card-concrete',
  'backdrop-card-brick',
  'backdrop-card-stone',
  'backdrop-card-linen',
  'backdrop-card-velvet',
  'backdrop-card-satin',
  'backdrop-card-curtain',
];
const SURFACE_CARD_IDS = [
  'surface-card-none',
  'surface-card-wood_light',
  'surface-card-wood_dark',
  'surface-card-marble',
  'surface-card-plaster',
  'surface-card-stone',
  'surface-card-linen',
  'surface-card-velvet',
  'surface-card-satin',
  'surface-card-pedestal_plaster',
  'surface-card-pedestal_marble',
  'surface-card-pedestal_wood',
];

/** Вкладки и панели открытой «Сцены»: ARIA, размеры, перенос подписей, фокус. */
async function sceneTabUi(page) {
  return page.evaluate(() => {
    const panel = document.getElementById('model-panel');
    const tabs = [...panel.querySelectorAll('[role="tab"]')].map((tab) => {
      const r = tab.getBoundingClientRect();
      return {
        id: tab.id,
        text: (tab.textContent || '').trim(),
        role: tab.getAttribute('role'),
        selected: tab.getAttribute('aria-selected'),
        tabIndex: tab.tabIndex,
        controls: tab.getAttribute('aria-controls'),
        left: +r.left.toFixed(1),
        right: +r.right.toFixed(1),
        w: +r.width.toFixed(1),
        h: +r.height.toFixed(1),
        scrollW: tab.scrollWidth,
        clientW: tab.clientWidth,
      };
    });
    const panes = ['model', 'backdrop', 'surface'].map((name) => {
      const el = document.getElementById(`scene-pane-${name}`);
      return {
        name,
        hidden: el.hidden,
        role: el.getAttribute('role'),
        labelledby: el.getAttribute('aria-labelledby'),
      };
    });
    return { tabs, panes, active: document.activeElement ? document.activeElement.id : null };
  });
}

/** Состояние вкладок «Фон»/«Поверхность»: выбранные карточки, палитры, пикеры, размеры. */
async function envUiInfo(page) {
  return page.evaluate(() => {
    const panel = document.getElementById('model-panel');
    const pressed = (key) =>
      [...document.querySelectorAll(`button[data-${key}][aria-pressed="true"]`)]
        .filter((el) => el.getAttribute('aria-pressed') === 'true')
        .map((el) => el.dataset[key]);
    const section = (prefix, key) => {
      const root = document.getElementById(`${prefix}-color`);
      const rootRect = root.getBoundingClientRect();
      const chips = [...root.querySelectorAll(`[data-${key}]`)].map((b) => {
        const r = b.getBoundingClientRect();
        return {
          hex: b.getAttribute(`data-${key}`),
          pressed: b.getAttribute('aria-pressed'),
          label: b.getAttribute('aria-label'),
          w: +r.width.toFixed(1),
          h: +r.height.toFixed(1),
        };
      });
      const picker = document.getElementById(`${prefix}-color-picker`);
      const pr = picker.getBoundingClientRect();
      return {
        hidden: root.hidden,
        sectionHidden: root.hidden,
        visible: !root.hidden && rootRect.width > 0 && rootRect.height > 0,
        chips,
        picker: picker.value,
        pickerW: +pr.width.toFixed(1),
        pickerH: +pr.height.toFixed(1),
        current: (document.getElementById(`${prefix}-current`).textContent || '').trim(),
      };
    };
    const r = panel.getBoundingClientRect();
    return {
      pressedBackdrops: pressed('backdrop'),
      pressedSurfaces: pressed('surface'),
      backdropCards: [...document.querySelectorAll('button[data-backdrop]')].map((e) => e.id),
      surfaceCards: [...document.querySelectorAll('button[data-surface]')].map((e) => e.id),
      backdropColor: section('backdrop', 'backdrop-color'),
      surfaceColor: section('surface', 'surface-color'),
      label: document.getElementById('model-trigger').getAttribute('aria-label'),
      panel: { top: r.top, left: r.left, right: r.right, bottom: r.bottom, w: r.width, h: r.height },
      scroll: { h: panel.scrollHeight, ch: panel.clientHeight, w: panel.scrollWidth, cw: panel.clientWidth },
    };
  });
}

async function openSceneTab(page, kind) {
  await page.locator(`#scene-tab-${kind}`).tap();
  await page.waitForFunction(
    (name) => {
      const el = document.getElementById(`scene-pane-${name}`);
      return Boolean(el) && !el.hidden;
    },
    kind,
    { timeout: 3000 },
  );
  await page.waitForTimeout(120);
}

async function tapBackdropCard(page, id) {
  await page.locator(`#backdrop-card-${id}`).tap();
  await page.waitForTimeout(300);
}

async function tapSurfaceCard(page, id) {
  await page.locator(`#surface-card-${id}`).tap();
  await page.waitForTimeout(300);
}

async function setColorPicker(page, prefix, hex) {
  await page.locator(`#${prefix}-color-picker`).evaluate((el, value) => {
    el.value = value;
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
  }, hex);
  await page.waitForTimeout(340);
}

async function sectionBackdropSurface() {
  const section = '17. Фон и поверхность (этап 7)';
  const P = PORTRAIT;

  /* --- A. Панель «Сцена»: вкладки, клавиатура, выбор фона/поверхности, отмена --- */
  await withSession({ viewport: P, seed: { ...DEFAULT_STATE, hasRotated: true } }, async ({ page }) => {
    const base = await sceneShot(page, 'stage7-00-default-scene.png');
    const baseInfo = await domInfo(page);
    check(baseInfo.attrs.modelText === 'Сцена' && /Сцена/.test(baseInfo.attrs.modelAriaLabel), 'верхняя кнопка называется «Сцена» и понятна VoiceOver', { text: baseInfo.attrs.modelText, label: baseInfo.attrs.modelAriaLabel });
    await openModelPanel(page);
    const info = await domInfo(page);
    check(info.attrs.modelTitleText === 'Сцена', 'заголовок панели — «Сцена»', { title: info.attrs.modelTitleText });

    const t0 = await sceneTabUi(page);
    check(t0.tabs.length === 3 && t0.tabs.map((t) => t.text).join('|') === 'Модель|Фон|Поверхность', 'в панели три вкладки: «Модель», «Фон», «Поверхность»', t0.tabs.map((t) => t.text));
    check(
      t0.tabs.every((t, i) => t.role === 'tab' && t.selected === (i === 0 ? 'true' : 'false') && t.controls === `scene-pane-${t.id.slice('scene-tab-'.length)}`),
      'ARIA вкладок: role=tab, aria-selected только у «Модели», aria-controls указывает на свою панель',
      t0.tabs,
    );
    check(
      t0.tabs.map((t) => t.tabIndex).join(',') === '0,-1,-1' &&
        t0.panes.every((p) => p.role === 'tabpanel' && p.labelledby === `scene-tab-${p.name}` && p.hidden === (p.name !== 'model')),
      'roving tabindex и панели role=tabpanel: открыта только «Модель»',
      t0.panes,
    );
    check(t0.tabs.every((t) => t.w >= 44 && t.h >= 44), 'вкладки — цели не меньше 44×44', t0.tabs.map((t) => [t.w, t.h]));
    check(t0.tabs.every((t) => t.scrollW <= t.clientW + 1), 'подписи вкладок не обрезаны и не разорваны (включая «Поверхность»)', t0.tabs.map((t) => [t.scrollW, t.clientW]));
    check(t0.tabs.every((t) => t.left >= t0.tabs[0].left - 0.5 && t.right <= info.rects.modelPanel.right + 0.5), 'вкладки целиком внутри панели');
    const frameOpen = await diffShots(base, await sceneShot(page));
    check(frameOpen.diffPixels === 0 && frameOpen.maxDiff === 0, 'открытие панели «Сцена» не меняет 3D-кадр', frameOpen);

    // Клавиатура: стрелки по кругу, Home/End, фокус остаётся на вкладках.
    await page.locator('#scene-tab-model').focus();
    await page.keyboard.press('ArrowRight');
    await page.waitForTimeout(90);
    const kb1 = await sceneTabUi(page);
    check(kb1.tabs[1].selected === 'true' && kb1.panes[1].hidden === false && kb1.panes[0].hidden === true, 'ArrowRight открывает вкладку «Фон» и скрывает «Модель»');
    check(kb1.active === 'scene-tab-backdrop' && kb1.tabs[1].tabIndex === 0 && kb1.tabs[0].tabIndex === -1 && kb1.panes.filter((p) => !p.hidden).length === 1, 'фокус и roving tabindex перешли на «Фон», видна ровно одна панель');
    await page.keyboard.press('End');
    await page.waitForTimeout(90);
    const kb2 = await sceneTabUi(page);
    check(kb2.tabs[2].selected === 'true' && kb2.active === 'scene-tab-surface' && kb2.panes[2].hidden === false, 'End открывает «Поверхность» и оставляет фокус на вкладке');
    await page.keyboard.press('Home');
    await page.waitForTimeout(90);
    const kb3 = await sceneTabUi(page);
    check(kb3.tabs[0].selected === 'true' && kb3.active === 'scene-tab-model', 'Home возвращает на «Модель»');
    await page.keyboard.press('ArrowLeft');
    await page.waitForTimeout(90);
    const kb4 = await sceneTabUi(page);
    check(kb4.tabs[2].selected === 'true' && kb4.active === 'scene-tab-surface', 'ArrowLeft с первой вкладки переходит по кругу на последнюю');
    check((await diffShots(base, await sceneShot(page))).diffPixels === 0, 'переключение вкладок не сдвигает кадр');
    await page.locator('#scene-tab-surface').focus();
    await page.keyboard.press('ArrowRight');
    await page.waitForTimeout(90);
    check((await sceneTabUi(page)).tabs[0].selected === 'true', 'ArrowRight с последней вкладки переходит по кругу на «Модель»');

    const env0 = await envUiInfo(page);
    check(JSON.stringify(env0.backdropCards) === JSON.stringify(BACKDROP_CARD_IDS), '10 карточек фона: «Без фона» и 9 фонов каталога', env0.backdropCards);
    check(JSON.stringify(env0.surfaceCards) === JSON.stringify(SURFACE_CARD_IDS), '12 карточек поверхности: «Без поверхности», 8 плоскостей и 3 постамента', env0.surfaceCards);
    check(env0.pressedBackdrops.join(',') === 'none' && env0.pressedSurfaces.join(',') === 'none', 'по умолчанию выбраны «Без фона» и «Без поверхности»');
    check(env0.backdropColor.hidden === true && env0.surfaceColor.hidden === true, 'секции цвета скрыты, пока фон и поверхность не выбраны');

    /* --- B. Фон: штукатурка, палитра, свой цвет, отмена, velvet, «Без фона» --- */
    await openSceneTab(page, 'backdrop');
    await tapBackdropCard(page, 'plaster');
    const s1 = await readStateAfterSave(page, 320);
    assertState(s1, { ...DEFAULT_STATE, hasRotated: true, backdrop: { id: 'plaster', color: '#e6dfd2' }, surface: null }, 0.001, 'после выбора штукатурки');
    const e1 = await envUiInfo(page);
    check(e1.pressedBackdrops.join(',') === 'plaster' && e1.backdropColor.visible === true, 'карточка «Штукатурка» отмечена, секция цвета открылась');
    check(e1.backdropColor.chips.length === 7 && e1.backdropColor.picker === '#e6dfd2' && e1.backdropColor.pickerW >= 44 && e1.backdropColor.pickerH >= 44, 'палитра штукатурки — 7 свотчей, пикер показывает цвет по умолчанию и не меньше 44 px', { chips: e1.backdropColor.chips.length, picker: e1.backdropColor.picker, w: e1.backdropColor.pickerW, h: e1.backdropColor.pickerH });
    check(
      e1.backdropColor.chips.every((c) => c.w >= 44 && c.h >= 44 && c.pressed === String(c.hex === '#e6dfd2') && c.label && c.label.includes(c.hex)),
      'свотчи — цели ≥44×44 с подписью hex, отмечен ровно цвет по умолчанию',
      e1.backdropColor.chips,
    );
    check((e1.label || '').includes('фон — Штукатурка'), 'имя кнопки «Сцена» сообщает выбранный фон', { label: e1.label });
    const scenePlaster = await sceneShot(page, 'stage7-01-plaster-scene.png');
    const plasterDiff = await diffShots(base, scenePlaster);
    check(plasterDiff.diffPixels > 250000, 'выбранный фон заметно меняет кадр', { diffPixels: plasterDiff.diffPixels });
    const topLeft = await pixelAt(scenePlaster, 30, 150, P.width, P.height);
    const lowLeft = await pixelAt(scenePlaster, 30, 1000, P.width, P.height);
    const topRight = await pixelAt(scenePlaster, 790, 150, P.width, P.height);
    check(topLeft.rgba[3] === 255 && lowLeft.rgba[3] === 255 && topRight.rgba[3] === 255, 'циклорама непрозрачна в верхних и нижнем углу кадра', { topLeft: topLeft.rgba, lowLeft: lowLeft.rgba, topRight: topRight.rgba });
    check(topLeft.rgba[0] > topLeft.rgba[2] + 3, 'тёплый цвет штукатурки виден в углу фона (R > B)', topLeft.rgba);
    await fullShot(page, 'stage7-01-plaster-panel.png');

    await page.locator('#backdrop-palette [data-backdrop-color="#c07a5e"]').tap();
    await page.waitForTimeout(320);
    const s2 = await readStateAfterSave(page, 320);
    assertState(s2, { backdrop: { id: 'plaster', color: '#c07a5e' }, surface: null }, 0.001, 'после выбора цвета палитры');
    const sceneTerracotta = await sceneShot(page);
    const colorDiff = await diffShots(scenePlaster, sceneTerracotta);
    check(colorDiff.diffPixels > 200000, 'смена цвета фона перекрашивает фон', { diffPixels: colorDiff.diffPixels });
    const e2 = await envUiInfo(page);
    check(e2.backdropColor.picker === '#c07a5e' && e2.backdropColor.chips.filter((c) => c.pressed === 'true').length === 1 && e2.backdropColor.current.includes('#c07a5e'), 'пикер, свотчи и подпись показывают цвет палитры', { picker: e2.backdropColor.picker, current: e2.backdropColor.current });

    await setColorPicker(page, 'backdrop', '#336699');
    const s3 = await readStateAfterSave(page, 320);
    check(s3.backdrop?.id === 'plaster' && s3.backdrop?.color === '#336699', 'свой цвет пикера сохраняется в состоянии (#336699)', s3.backdrop);
    const sceneCustom = await sceneShot(page);
    const customDiff = await diffShots(sceneTerracotta, sceneCustom);
    check(customDiff.diffPixels > 200000, 'свой цвет пикера сразу меняет фон', { diffPixels: customDiff.diffPixels });
    check((await envUiInfo(page)).backdropColor.picker === '#336699', 'пикер показывает свой цвет');

    await page.locator('#undo').tap();
    await page.waitForTimeout(340);
    const undoPicker = await readStateAfterSave(page, 320);
    check(undoPicker.backdrop?.color === '#c07a5e' && undoPicker.backdrop?.id === 'plaster', 'одна отмена после пикера возвращает цвет палитры (один шаг истории, не серия input)', undoPicker.backdrop);
    check((await diffShots(sceneTerracotta, await sceneShot(page))).diffPixels === 0, 'отмена пикера возвращает попиксельно прежний кадр');
    await page.locator('#undo').tap();
    await page.waitForTimeout(340);
    check((await readStateAfterSave(page, 320)).backdrop?.color === '#e6dfd2', 'ещё одна отмена возвращает цвет фона по умолчанию');

    await tapBackdropCard(page, 'velvet');
    const s4 = await readStateAfterSave(page, 320);
    assertState(s4, { backdrop: { id: 'velvet', color: '#6d2733' }, surface: null }, 0.001, 'после выбора бархата');
    const sceneVelvet = await sceneShot(page);
    check((await diffShots(scenePlaster, sceneVelvet)).diffPixels > 200000, 'бархат выглядит иначе, чем штукатурка');
    await tapBackdropCard(page, 'none');
    const s5 = await readStateAfterSave(page, 320);
    check(s5.backdrop === null && s5.surface === null, '«Без фона» убирает фон из состояния', s5.backdrop);
    const backNone = await diffShots(base, await sceneShot(page));
    check(backNone.diffPixels === 0 && backNone.maxDiff === 0, '«Без фона» возвращает попиксельно прежний серый кадр', backNone);
    check((await envUiInfo(page)).backdropColor.hidden === true, 'секция цвета снова скрыта');

    await page.locator('#undo').tap();
    await page.waitForTimeout(340);
    check((await readStateAfterSave(page, 320)).backdrop?.id === 'velvet', 'отмена возвращает бархат');
    check((await diffShots(sceneVelvet, await sceneShot(page))).diffPixels === 0, 'отмена возвращает попиксельно кадр с бархатом');
    await page.locator('#undo').tap();
    await page.waitForTimeout(340);
    check((await readStateAfterSave(page, 320)).backdrop?.id === 'plaster', 'следующая отмена возвращает штукатурку');
    await page.locator('#undo').tap();
    await page.waitForTimeout(340);
    const undoneAll = await readStateAfterSave(page, 320);
    check(undoneAll.backdrop === null && undoneAll.surface === null, 'отмена доводит состояние до исходного null');
    check((await diffShots(base, await sceneShot(page))).diffPixels === 0, 'после отмены всех шагов кадр совпадает с исходным');

    /* --- C. Поверхность, постамент, отражённый свет, сохранение, рисование, фото --- */
    await openSceneTab(page, 'backdrop');
    await tapBackdropCard(page, 'paper');
    await openSceneTab(page, 'surface');
    await tapSurfaceCard(page, 'marble');
    const st = await readStateAfterSave(page, 320);
    assertState(st, { backdrop: { id: 'paper', color: '#ece5d8' }, surface: { id: 'marble', color: '#e4e0d8' } }, 0.001, 'после выбора мраморной плоскости');
    const sceneTable = await sceneShot(page, 'stage7-02-paper-marble.png');
    const eM = await envUiInfo(page);
    check(eM.pressedSurfaces.join(',') === 'marble' && eM.surfaceColor.visible === true && eM.surfaceColor.chips.length === 7 && eM.surfaceColor.picker === '#e4e0d8', 'карточка «Мрамор» отмечена, открыта её палитра из 7 цветов', { pressed: eM.pressedSurfaces, chips: eM.surfaceColor.chips.length });
    check(eM.backdropColor.sectionHidden === false && eM.pressedBackdrops.join(',') === 'paper', 'фон и поверхность выбираются независимо: фон остаётся выбранным при настройке поверхности');
    const lowerPixel = await pixelAt(sceneTable, 410, 1010, P.width, P.height);
    check(lowerPixel.rgba[3] === 255, 'низ кадра с поверхностью непрозрачен', lowerPixel.rgba);
    const tableDiff = await diffShots(scenePlaster, sceneTable);
    check(tableDiff.diffPixels > 50000, 'поверхность и бумажный фон меняют кадр', { diffPixels: tableDiff.diffPixels });
    await fullShot(page, 'stage7-02-panel-surface.png');

    await page.locator('#surface-palette [data-surface-color="#34373c"]').tap();
    await page.waitForTimeout(320);
    const st2 = await readStateAfterSave(page, 320);
    assertState(st2, { surface: { id: 'marble', color: '#34373c' } }, 0.001, 'после выбора тёмного цвета мрамора');
    await page.waitForTimeout(200);
    const sceneDarkTable = await sceneShot(page);
    check((await diffShots(sceneTable, sceneDarkTable)).diffPixels > 40000, 'смена цвета поверхности перекрашивает столешницу', { diff: (await diffShots(sceneTable, sceneDarkTable)).diffPixels });

    // Сохранение: перезагрузка возвращает фон, поверхность и их цвета.
    await reloadScene(page);
    const reloadedState = await readStateAfterSave(page, 200);
    assertState(reloadedState, { ...DEFAULT_STATE, hasRotated: true, backdrop: { id: 'paper', color: '#ece5d8' }, surface: { id: 'marble', color: '#34373c' } }, 0.001, 'после перезагрузки');
    const sceneReloaded = await sceneShot(page);
    check((await diffShots(sceneDarkTable, sceneReloaded)).diffPixels === 0, 'после перезагрузки кадр с фоном и поверхностью совпадает');
    await openModelPanel(page);
    await openSceneTab(page, 'surface');
    const eR = await envUiInfo(page);
    check(eR.pressedSurfaces.join(',') === 'marble' && eR.surfaceColor.picker === '#34373c', 'после перезагрузки панель отмечает выбранный мрамор и его цвет');
    await openSceneTab(page, 'backdrop');
    check((await envUiInfo(page)).pressedBackdrops.join(',') === 'paper', 'после перезагрузки панель отмечает выбранный фон');

    // Постамент: своя геометрия, цвет и та же посадочная логика.
    await openSceneTab(page, 'surface');
    await tapSurfaceCard(page, 'pedestal_marble');
    const sp = await readStateAfterSave(page, 320);
    assertState(sp, { surface: { id: 'pedestal_marble', color: '#e4e0d8' } }, 0.001, 'после выбора мраморного постамента');
    const scenePedestal = await sceneShot(page, 'stage7-03-paper-pedestal.png');
    check((await diffShots(sceneDarkTable, scenePedestal)).diffPixels > 50000, 'постамент меняет кадр иначе, чем столешница');
    check((await envUiInfo(page)).surfaceColor.chips.length === 6, 'у мраморного постамента своя палитра из 6 цветов');

    // Отражённый свет: бархат другого цвета меняет не только стол, но и голову.
    await tapSurfaceCard(page, 'velvet');
    const sceneGreenVelvet = await sceneShot(page);
    await page.locator('#surface-palette [data-surface-color="#6d2733"]').tap();
    await page.waitForTimeout(360);
    const sceneRedVelvet = await sceneShot(page);
    const lightBoxes = {
      face: [330, 330, 520, 520],
      neck: [380, 520, 500, 640],
      table: [200, 880, 620, 1100],
      wall: [24, 130, 200, 300],
    };
    const bounce = await compareScenes(sceneGreenVelvet, sceneRedVelvet, P.width, P.height, lightBoxes);
    const bouncePoints = [
      [410, 660],
      [500, 450],
      [360, 450],
    ];
    const bounceDeltas = [];
    for (const [x, y] of bouncePoints) {
      const a = await pixelAt(sceneGreenVelvet, x, y, P.width, P.height);
      const b = await pixelAt(sceneRedVelvet, x, y, P.width, P.height);
      bounceDeltas.push({
        x,
        y,
        a: a.rgba.slice(0, 3),
        b: b.rgba.slice(0, 3),
        d: Math.max(Math.abs(a.rgba[0] - b.rgba[0]), Math.abs(a.rgba[1] - b.rgba[1]), Math.abs(a.rgba[2] - b.rgba[2])),
      });
    }
    check(
      bounceDeltas.every((p) => p.d >= 2) && bounce.regions.neck.delta < -2 && bounce.regions.face.delta < -1,
      'цвет поверхности (зелёный → бордовый бархат) меняет пиксели головы — отражённый свет влияет на модель (средние по лицу и шее заметно сдвигаются, контрольные точки ≥ 2)',
      { points: bounceDeltas, neck: bounce.regions.neck, face: bounce.regions.face },
    );
    check(bounce.regions.table.delta < -3, 'столешница перекрашивается вместе с выбранным оттенком', bounce.regions.table);
    check((await readStateAfterSave(page, 320)).surface?.color === '#6d2733', 'новый цвет бархата сохранился');

    // «Без поверхности» через UI: карточка на месте, убирает поверхность и оставляет фон; отмена возвращает бархат.
    await tapSurfaceCard(page, 'none');
    const noSurfaceState = await readStateAfterSave(page, 320);
    check(noSurfaceState.surface === null && noSurfaceState.backdrop?.id === 'paper', 'карточка «Без поверхности» убирает поверхность, оставляя фон', noSurfaceState.surface);
    const eNone = await envUiInfo(page);
    check(eNone.pressedSurfaces.join(',') === 'none' && eNone.surfaceColor.hidden === true, 'после «Без поверхности» отмечена карточка none, секция цвета скрыта');
    const sceneNoSurface = await sceneShot(page);
    check((await diffShots(sceneRedVelvet, sceneNoSurface)).diffPixels > 50000, 'снятие поверхности заметно меняет кадр');
    await page.locator('#undo').tap();
    await page.waitForTimeout(340);
    const restoredSurface = await readStateAfterSave(page, 320);
    check(restoredSurface.surface?.id === 'velvet' && restoredSurface.surface?.color === '#6d2733', 'отмена возвращает бордовый бархат на место');

    // «Для рисования»: фон и поверхность остаются, маркеры и панели скрыты.
    await page.locator('#model-done').tap();
    await page.waitForSelector('#app[data-panel="closed"]');
    await page.waitForTimeout(260);
    const sceneBeforeDrawing = await sceneShot(page);
    const cornerBefore = await pixelAt(sceneBeforeDrawing, 30, 150, P.width, P.height);
    await page.locator('#drawing-start').tap();
    await page.waitForSelector('#app[data-mode="drawing"]');
    await page.waitForTimeout(300);
    const drawingInfo = await domInfo(page);
    check(drawingInfo.visibleControls.length === 1 && drawingInfo.visibleControls[0] === 'drawing-return', 'в «Для рисования» остаётся только «Вернуться»');
    const drawingShot = await sceneShot(page);
    const cornerDrawing = await pixelAt(drawingShot, 30, 150, P.width, P.height);
    check(cornerDrawing.rgba.every((v, i) => v === cornerBefore.rgba[i]), 'в «Для рисования» фон остаётся на месте', { before: cornerBefore.rgba, drawing: cornerDrawing.rgba });
    const sceneCenterDrawing = await pixelAt(drawingShot, 410, 430, P.width, P.height);
    const sceneCenterBefore = await pixelAt(sceneBeforeDrawing, 410, 430, P.width, P.height);
    check(sceneCenterDrawing.rgba.every((v, i) => v === sceneCenterBefore.rgba[i]), 'модель и поверхность в «Для рисования» не меняются (скрыты только маркеры)');
    await page.locator('#drawing-return').tap();
    await page.waitForTimeout(320);
    const afterDrawingState = await readStateAfterSave(page, 260);
    check(afterDrawingState.surface?.id === 'velvet' && afterDrawingState.backdrop?.id === 'paper', 'выход из «Для рисования» сохраняет фон и поверхность');

    // «В Фото»: PNG с фоном и поверхностью непрозрачен и отличается от серого градиента.
    await installShareStub(page, 'resolve');
    await openPhotoFormat(page);
    const sharedPhoto = await shareViaFormat(page, '1:1', 1);
    const photoOpaque = await opaqueStats(sharedPhoto.buffer);
    check(photoOpaque.nonOpaque === 0, 'PNG «В Фото» с фоном непрозрачен по всему кадру', { nonOpaque: photoOpaque.nonOpaque });
    const photoCorner = await pixelAt(sharedPhoto.buffer, 40, 40, 2360, 2360);
    check(photoCorner.rgba[0] > photoCorner.rgba[2] + 2, 'в углу снимка — бумажный фон, а не серый градиент', photoCorner.rgba);
    const afterPhotoState = await readStateAfterSave(page, 320);
    check(afterPhotoState.backdrop?.id === 'paper' && afterPhotoState.surface?.id === 'velvet', 'снимок «В Фото» не меняет выбранные фон и поверхность');

    record(section, 'portraitFlow', {
      plasterDiff: plasterDiff.diffPixels,
      colorDiff: colorDiff.diffPixels,
      bounceNeck: bounce.regions.neck.delta,
      bounceTable: bounce.regions.table.delta,
      photoOpaque: photoOpaque.nonOpaque,
    });
  });

  /* --- D. Обе лампы и окружение: вторая лампа светит на фон и стол, без ламп рефлекса нет --- */
  await withSession(
    {
      viewport: P,
      seed: {
        ...DEFAULT_STATE,
        hasRotated: true,
        backdrop: { id: 'paper', color: '#ece5d8' },
        surface: { id: 'marble', color: '#e4e0d8' },
        secondLight: { ...SECOND_LIGHT_DEFAULT },
      },
    },
    async ({ page }) => {
      const boxes = { head: [300, 330, 530, 600], table: [200, 880, 620, 1100], wall: [24, 130, 200, 300] };
      const bothShot = await sceneShot(page, 'stage7-10-both-lamps.png');
      const bothStats = await opaqueStats(bothShot);
      await page.locator('#light-trigger').tap();
      await page.waitForFunction(() => document.getElementById('app').dataset.panelKind === 'light', null, { timeout: 4000 });
      await waitPanelOpaque(page);
      await page.locator('#lamp-toggle-2').tap();
      await page.waitForTimeout(380);
      const secondOffState = await readStateAfterSave(page, 320);
      check(secondOffState.secondLight?.enabled === false, 'вторая лампа выключена выключателем панели «Свет»');
      await page.locator('#light-done').tap();
      await page.waitForSelector('#app[data-panel="closed"]');
      await page.waitForTimeout(300);
      const oneLampShot = await sceneShot(page);
      const secondDiff = await compareScenes(bothShot, oneLampShot, P.width, P.height, boxes);
      check(secondDiff.interior.changedFraction > 0.05, 'выключение второй лампы заметно меняет кадр', secondDiff.interior);
      check(secondDiff.regions.table.delta < -2.5, 'вторая лампа освещает поверхность: при её выключении стол темнеет', secondDiff.regions.table);
      check(secondDiff.regions.wall.delta < -1, 'вторая лампа освещает фон: при её выключении стена темнеет', secondDiff.regions.wall);
      check(secondDiff.regions.head.changedFraction > 0.05, 'вторая лампа меняет свет на голове', secondDiff.regions.head);

      // Возвращаем вторую лампу, меняем её цвет на тёплый и смотрим на фон/стол.
      await page.locator('#light-trigger').tap();
      await page.waitForFunction(() => document.getElementById('app').dataset.panelKind === 'light', null, { timeout: 4000 });
      await waitPanelOpaque(page);
      await page.locator('#lamp-select-2').tap();
      await page.locator('#lamp-toggle-2').tap();
      await page.waitForTimeout(300);
      await page.locator('#color-warm').tap();
      await page.waitForTimeout(380);
      const warmState = await readStateAfterSave(page, 320);
      check(warmState.secondLight?.enabled === true && warmState.secondLight?.color === 'warm', 'вторая лампа включена и перекрашена в тёплый');
      await page.locator('#light-done').tap();
      await page.waitForSelector('#app[data-panel="closed"]');
      await page.waitForTimeout(300);
      const warmShot = await sceneShot(page);
      const warmDiff = await compareScenes(bothShot, warmShot, P.width, P.height, boxes);
      const tableCool = await pixelAt(bothShot, 300, 1000, P.width, P.height);
      const tableWarm = await pixelAt(warmShot, 300, 1000, P.width, P.height);
      const wallCool = await pixelAt(bothShot, 60, 200, P.width, P.height);
      const wallWarm = await pixelAt(warmShot, 60, 200, P.width, P.height);
      check(
        tableWarm.rgba[0] - tableWarm.rgba[2] > tableCool.rgba[0] - tableCool.rgba[2] + 3,
        'тёплая вторая лампа окрашивает поверхность: стол теплеет (R−B больше)',
        { cool: tableCool.rgba, warm: tableWarm.rgba, region: warmDiff.regions.table },
      );
      check(
        wallWarm.rgba[0] - wallWarm.rgba[2] > wallCool.rgba[0] - wallCool.rgba[2] + 0.5 ||
          warmDiff.regions.wall.changedFraction > 0.02,
        'смена цвета второй лампы меняет и фон',
        { cool: wallCool.rgba, warm: wallWarm.rgba, region: warmDiff.regions.wall },
      );

      // Гасим обе лампы: без света отражённый env-свет должен быть нулевым (кадр темнеет, не светится).
      await page.locator('#light-trigger').tap();
      await page.waitForFunction(() => document.getElementById('app').dataset.panelKind === 'light', null, { timeout: 4000 });
      await waitPanelOpaque(page);
      await page.locator('#lamp-toggle-2').tap();
      await page.locator('#lamp-select-1').tap();
      await page.locator('#lamp-toggle-1').tap();
      await page.waitForTimeout(400);
      const darkState = await readStateAfterSave(page, 320);
      check(darkState.primaryLight.enabled === false && darkState.secondLight?.enabled === false, 'обе лампы выключены');
      await page.locator('#light-done').tap();
      await page.waitForSelector('#app[data-panel="closed"]');
      await page.waitForTimeout(300);
      const darkShot = await sceneShot(page);
      const darkStats = await opaqueStats(darkShot);
      check(darkStats.meanLuma < bothStats.meanLuma - 12, 'с выключенными лампами окружение не светится: кадр заметно темнее', { both: bothStats.meanLuma, dark: darkStats.meanLuma });
      check(darkStats.meanLuma > 3, 'при выключенных лампах остаётся только мягкий общий свет (кадр не чёрный)', { dark: darkStats.meanLuma });
      record(section, 'lights', { both: bothStats.meanLuma, dark: darkStats.meanLuma, secondDiff: secondDiff.regions, warmDiff: warmDiff.regions });
    },
  );

  /* --- E. Раскладки и 200%: вкладки цельны, панель не накрывает модель, всё достижимо прокруткой --- */
  const layouts = [
    ['портрет 820×1180', { width: 820, height: 1180 }, false, 'bottom'],
    ['альбом 1180×820', { width: 1180, height: 820 }, false, 'side'],
    ['узкий 540×900', { width: 540, height: 900 }, false, 'bottom'],
    ['портрет 200% 820×1180', { width: 820, height: 1180 }, true, 'bottom'],
    ['альбом 200% 1180×820', { width: 1180, height: 820 }, true, 'side'],
    ['узкий 200% 540×900', { width: 540, height: 900 }, true, 'bottom'],
  ];
  const layoutSummary = {};
  for (const [name, viewport, large, expectedLayout] of layouts) {
    await withSession({ viewport, seed: { ...DEFAULT_STATE, hasRotated: true } }, async ({ page }) => {
      if (large) {
        await page.addStyleTag({ content: 'html{font-size:32px !important}' });
        await page.waitForFunction(() => document.getElementById('app').dataset.textScale === 'large', null, { timeout: 4000 });
        await page.waitForTimeout(220);
      }
      const before = await domInfo(page);
      check(before.app.layout === expectedLayout, `${name}: раскладка ${expectedLayout}`, { layout: before.app.layout });
      if (large) check(before.app.textScale === 'large', `${name}: приложение распознало крупный текст`);
      const sceneBeforeOpen = await sceneShot(page);
      const silhouette = await analyzeSingle(sceneBeforeOpen, viewport.width, viewport.height);
      const modelBottom = silhouette.alpha.bboxCss[3];
      await openModelPanel(page);
      const mInfo = await envUiInfo(page);
      check(mInfo.scroll.h > mInfo.scroll.ch + 1 && mInfo.scroll.w <= mInfo.scroll.cw + 1, `${name}: вкладка «Модель» с 14 карточками прокручивается по вертикали, горизонтальной прокрутки нет`, mInfo.scroll);
      const tabsM = await sceneTabUi(page);
      check(tabsM.tabs.every((t) => t.scrollW <= t.clientW + 1), `${name}: подписи вкладок («Модель», «Фон», «Поверхность») не обрезаны и не разорваны`, tabsM.tabs.map((t) => [t.id, t.scrollW, t.clientW]));
      check(tabsM.tabs.every((t) => t.w >= 44 && t.h >= 44), `${name}: вкладки — цели ≥44×44`, tabsM.tabs.map((t) => [t.w, t.h]));
      if (expectedLayout === 'bottom') {
        check(mInfo.panel.top > modelBottom + 1, `${name}: верх панели «Сцена» ниже силуэта модели`, { panelTop: +mInfo.panel.top.toFixed(1), modelBottom });
      }
      await openSceneTab(page, 'backdrop');
      const bEnv = await envUiInfo(page);
      check(bEnv.scroll.w <= bEnv.scroll.cw + 1, `${name}: у вкладки «Фон» нет горизонтальной прокрутки`, bEnv.scroll);
      check(bEnv.panel.left >= -0.5 && bEnv.panel.right <= viewport.width + 0.5 && bEnv.panel.bottom <= viewport.height + 0.5, `${name}: панель «Сцена» в пределах экрана`, bEnv.panel);
      if (expectedLayout === 'bottom') {
        check(bEnv.panel.top > modelBottom + 1, `${name}: длинная вкладка «Фон» не поднимается выше силуэта модели`, { panelTop: +bEnv.panel.top.toFixed(1), modelBottom });
      }
      if (large) {
        check(bEnv.scroll.h > bEnv.scroll.ch + 1, `${name}: при 200% содержимое вкладки прокручивается внутри панели`, bEnv.scroll);
      }
      // Последняя карточка и её цвет достигаются прокруткой внутри панели.
      await page.locator('#backdrop-card-curtain').scrollIntoViewIfNeeded();
      await page.waitForTimeout(120);
      await tapBackdropCard(page, 'curtain');
      const chosen = await readStateAfterSave(page, 320);
      check(chosen.backdrop?.id === 'curtain' && chosen.backdrop?.color === '#e2d8c4', `${name}: карточка «Штора со складками» доступна прокруткой и выбирается`);
      check((await envUiInfo(page)).backdropColor.chips.length === 7, `${name}: палитра выбранной шторы содержит 7 цветов`);
      if (large) {
        const picker = page.locator('#backdrop-color-picker');
        await picker.scrollIntoViewIfNeeded();
        const pr = await picker.boundingBox();
        check(pr !== null && pr.height >= 44 && pr.width >= 44, `${name}: пикер своего цвета достигается прокруткой и не меньше 44 px`, pr);
      }
      const tabsAfter = await sceneTabUi(page);
      check(tabsAfter.tabs.every((t) => t.scrollW <= t.clientW + 1), `${name}: после прокрутки подписи вкладок по-прежнему целы`);
      if (large) await fullShot(page, `stage7-20-${name.replace(/[^a-z0-9]+/gi, '-')}.png`);
      layoutSummary[name] = { panelTop: +bEnv.panel.top.toFixed(1), modelBottom, panelH: +bEnv.panel.h.toFixed(1), scroll: bEnv.scroll };
    });
  }
  record(section, 'layouts', layoutSummary);
}

/* ------------------------------------------------------------------ */
/* 19. Телефоны: 390×844, 844×390, 360×800, 320×568 и 568×320 (200%)    */
/* ------------------------------------------------------------------ */

/** Шесть верхних кнопок с именами для сообщений. */
function phoneTopButtons(info) {
  return [
    ['Отменить', info.rects.undo],
    ['Для рисования', info.rects.drawingStart],
    ['Анализ', info.rects.analysisTrigger],
    ['Сцена', info.rects.modelTrigger],
    ['В Фото', info.rects.photoSave],
    ['Свет', info.rects.trigger],
  ];
}

/** Касания ≥44×44, кнопки внутри окна с отступом ≥8 px, без наложений, перенос не более maxRows строк. */
function checkPhoneTopButtons(info, viewport, label, maxRows) {
  const buttons = phoneTopButtons(info);
  for (const [name, r] of buttons) {
    check(r && r.width >= 44 && r.height >= 44, `${label}: кнопка «${name}» — зона нажатия ≥44×44`, r);
    check(
      r.left >= 8 && r.top >= 8 && r.right <= viewport.width - 8 && r.bottom <= viewport.height - 8,
      `${label}: кнопка «${name}» целиком в окне с отступом ≥8 px`,
      r,
    );
  }
  const overlaps = [];
  for (let i = 0; i < buttons.length; i += 1) {
    for (let j = i + 1; j < buttons.length; j += 1) {
      if (rectsOverlap(buttons[i][1], buttons[j][1])) overlaps.push(`${buttons[i][0]} × ${buttons[j][0]}`);
    }
  }
  check(overlaps.length === 0, `${label}: верхние кнопки не перекрывают друг друга`, { overlaps });
  const rows = new Set(buttons.map(([, r]) => Math.round(r.top))).size;
  check(rows <= maxRows, `${label}: верхние кнопки уложены не более чем в ${maxRows} ряда (перенос аккуратный)`, { rows, buttons });
  return { buttons, rows };
}

/** Прокручивает элемент внутри панели и возвращает его прямоугольник. */
async function revealInPanel(page, selector) {
  const locator = page.locator(selector).first();
  await locator.evaluate((element) => element.scrollIntoView({ block: 'center', inline: 'nearest' }));
  await page.waitForTimeout(40);
  return locator.evaluate((element) => {
    const r = element.getBoundingClientRect();
    return { left: r.left, top: r.top, right: r.right, bottom: r.bottom, width: r.width, height: r.height };
  });
}

/** Касания панели света на телефоне: все ≥44×44 и достижимы прокруткой внутри панели. */
const PHONE_LIGHT_TARGETS = [
  ['Анимация', '#light-animation'],
  ['Готово', '#light-done'],
  ['схема света', '#orbit'],
  ['строка лампы 01', '#lamp-select-1'],
  ['выключатель лампы 01', '#lamp-toggle-1'],
  ['Добавить свет', '#light-add'],
  ['Высота света', '#light-height'],
  ['Яркость', '#light-brightness'],
  ['белый цвет', '#color-white'],
  ['тёплый цвет', '#color-warm'],
  ['холодный цвет', '#color-cool'],
  ['свой RGB-цвет', '#light-color-custom'],
  ['тип света', '#light-type'],
  ['насадка', '#light-modifier'],
];

async function checkPhoneLightTargets(page, panelRect, label, targets = PHONE_LIGHT_TARGETS) {
  for (const [name, selector] of targets) {
    const r = await revealInPanel(page, selector);
    check(r.width >= 44 && r.height >= 44, `${label}: «${name}» — зона нажатия ≥44×44`, r);
    check(
      r.left >= panelRect.left - 1 && r.right <= panelRect.right + 1 && r.top >= panelRect.top - 1 && r.bottom <= panelRect.bottom + 1,
      `${label}: «${name}» целиком внутри панели света и достижим прокруткой`,
      { r, panelRect },
    );
  }
}

/** Телефонная сессия целиком: кнопки, кадр, диалоги, рисование, обе панели и скриншоты. */
async function phoneLayoutSession(viewport, layout, prefix, label, section) {
  await withSession({ viewport }, async ({ page }) => {
    const info = await domInfo(page);
    checkShell(info, viewport, layout);
    check(info.app.phone === 'true', `${label}: включён телефонный уровень (data-phone="true")`, info.app);
    check(
      info.app.narrow === String(layout === 'bottom'),
      `${label}: data-narrow="${layout === 'bottom'}" (компактные правила узких окон действуют на портрете)`,
      info.app,
    );
    checkClosedFresh(info);
    const { rows } = checkPhoneTopButtons(info, viewport, label, 2);

    const closedShot = await fullShot(page, `stage19-${prefix}-closed.png`);
    const closedStats = await opaqueStats(closedShot);
    check(
      closedStats.meanLuma > 8 && closedStats.sdLuma > 3 && closedStats.maxLuma > 60,
      `${label}: закрытый экран отрисован, скриншот не чёрный`,
      closedStats,
    );

    const scene = await sceneShot(page);
    const single = await analyzeSingle(scene, viewport.width, viewport.height);
    const bbox = single.alpha.bboxCss;
    check(bbox[2] - bbox[0] > 20 && bbox[3] - bbox[1] > 20, `${label}: силуэт модели виден в кадре`, { bbox });
    const topButtons = phoneTopButtons(info);
    const blockedBy = topButtons.filter(([, r]) => overlapsSilhouette(r, bbox)).map(([name]) => name);
    check(blockedBy.length === 0, `${label}: верхние кнопки не перекрывают голову`, { blockedBy, bbox });
    const topBottom = Math.max(...topButtons.map(([, r]) => r.bottom));
    const topGap = bbox[1] - topBottom;
    check(topGap >= 8, `${label}: между верхними кнопками и макушкой остаётся зазор ≥8 px`, { topGap: round(topGap), topBottom, bbox });
    check(
      info.rects.hint.left >= 8 && info.rects.hint.right <= viewport.width - 8 && info.rects.hint.bottom <= viewport.height - 8,
      `${label}: подсказка первого запуска целиком на экране`,
      info.rects.hint,
    );
    check(
      !rectsOverlap(info.rects.hint, info.rects.topControls),
      `${label}: подсказка не перекрывает верхние кнопки`,
      { hint: info.rects.hint, top: info.rects.topControls },
    );
    if (layout === 'bottom') {
      // D-02: на телефоне подсказка либо ниже головы, либо (если внизу не
      // помещается) компактной строкой над головой под кнопками — в обоих
      // случаях пересечения с силуэтом нет.
      check(
        info.rects.hint.top >= bbox[3] || info.rects.hint.bottom <= bbox[1],
        `${label}: подсказка не перекрывает голову (ниже силуэта или над ним под кнопками — D-02)`,
        { hint: info.rects.hint, bbox },
      );
    }

    // Окно выбора формата «В Фото» и запасное окно «Файлы».
    await installShareStub(page, 'resolve');
    await openPhotoFormat(page);
    const fmt = await formatInfo(page);
    checkDialogFits(fmt, viewport, `${label}: «В Фото»`);
    checkFormatButtonsHealthy(fmt, `${label}: «В Фото»`);
    const formatShot = await fullShot(page, `stage19-${prefix}-format.png`);
    const formatStats = await opaqueStats(formatShot);
    check(
      formatStats.meanLuma > 8 && formatStats.sdLuma > 3,
      `${label}: окно выбора формата отрисовано, скриншот не чёрный`,
      formatStats,
    );
    await page.locator('#photo-format-cancel').tap();
    await page.waitForFunction(() => !document.querySelector('#photo-format').open, null, { timeout: 3000 });

    // Отказ доступа в системном меню → запасное окно «Файлы» (неподдерживаемое
    // меню теперь сразу скачивает файл — это проверяется в разделе 11).
    await installShareStub(page, 'denied');
    await openPhotoFormat(page);
    await choosePhotoFormat(page, '4:5');
    await submitPhotoFormat(page);
    await page.waitForFunction(() => document.querySelector('#save-fallback').open, null, { timeout: 12000 });
    await page.waitForTimeout(120);
    const fb = await domInfo(page);
    const fbDialog = fb.rects.saveFallback;
    check(
      Boolean(fbDialog) &&
        fbDialog.left >= -0.5 &&
        fbDialog.right <= viewport.width + 0.5 &&
        fbDialog.top >= -0.5 &&
        fbDialog.bottom <= viewport.height + 0.5,
      `${label}: запасное окно «Файлы» целиком на экране`,
      fbDialog,
    );
    for (const [name, r] of [
      ['Сохранить в «Файлы»', fb.rects.saveToFiles],
      ['Закрыть', fb.rects.saveFallbackClose],
    ]) {
      check(r && r.width >= 44 && r.height >= 44, `${label}: кнопка «${name}» в запасном окне — зона ≥44×44`, r);
      check(
        r.left >= fbDialog.left - 0.5 && r.right <= fbDialog.right + 0.5 && r.top >= fbDialog.top - 0.5 && r.bottom <= fbDialog.bottom + 0.5,
        `${label}: кнопка «${name}» целиком внутри запасного окна`,
        { r, fbDialog },
      );
    }
    check(fb.overflowing.length === 0, `${label}: подписи запасного окна не обрезаны`, { overflowing: fb.overflowing });
    const fallbackShot = await fullShot(page, `stage19-${prefix}-fallback.png`);
    const fallbackStats = await opaqueStats(fallbackShot);
    check(
      fallbackStats.meanLuma > 8 && fallbackStats.sdLuma > 3,
      `${label}: запасное окно отрисовано, скриншот не чёрный`,
      fallbackStats,
    );
    await page.locator('#save-fallback-close').tap();
    await page.waitForFunction(() => !document.querySelector('#save-fallback').open, null, { timeout: 4000 });
    await page.waitForTimeout(160);

    // «Для рисования»: видна только кнопка «Вернуться», по нажатию кадр возвращается.
    await page.locator('#drawing-start').tap();
    await page.waitForSelector('#app[data-mode="drawing"]');
    await page.waitForTimeout(160);
    checkDrawingUi(await domInfo(page), viewport, `${label}: `);
    const drawingShot = await fullShot(page, `stage19-${prefix}-drawing.png`);
    const drawingStats = await opaqueStats(drawingShot);
    check(
      drawingStats.meanLuma > 8 && drawingStats.sdLuma > 3,
      `${label}: режим рисования отрисован, скриншот не чёрный`,
      drawingStats,
    );
    await page.locator('#drawing-return').tap();
    await page.waitForFunction(() => document.getElementById('app').dataset.mode === 'normal', null, { timeout: 3000 });
    await page.waitForTimeout(260);

    // Панель света: целиком на экране, не перекрывает голову, без горизонтальной прокрутки.
    await page.locator('#light-trigger').tap();
    await page.waitForFunction(() => document.getElementById('app').dataset.panel === 'open', null, { timeout: 4000 });
    await waitPanelOpaque(page);
    await page.waitForTimeout(180);
    const open = await domInfo(page);
    check(open.app.panel === 'open' && open.visible.panel === true && open.visible.trigger === false, `${label}: панель света открыта, «Свет» скрыта`);
    check(
      open.visible.undo && open.visible.drawingStart && open.hidden.trigger === true,
      `${label}: «Отменить» и «Для рисования» остаются видны при открытой панели`,
    );
    const panelRect = open.rects.panel;
    check(
      panelRect.left >= -0.5 && panelRect.right <= viewport.width + 0.5 && panelRect.bottom <= viewport.height + 0.5 && panelRect.top >= 0,
      `${label}: панель света целиком в пределах экрана`,
      panelRect,
    );
    check(
      !rectsOverlap(open.rects.undo, panelRect) &&
        !rectsOverlap(open.rects.drawingStart, panelRect) &&
        !rectsOverlap(open.rects.photoSave, panelRect) &&
        !rectsOverlap(open.rects.modelTrigger, panelRect),
      `${label}: верхние кнопки не перекрывают открытую панель света`,
    );
    const panelGap = layout === 'bottom' ? panelRect.top - bbox[3] : panelRect.left - bbox[2];
    check(panelGap >= 16, `${label}: открытая панель света не перекрывает голову (зазор ≥16 px)`, {
      gap: round(panelGap),
      panelRect,
      bbox,
    });
    check(open.panelScroll.w <= open.panelScroll.cw + 1, `${label}: горизонтальной прокрутки панели света нет`, open.panelScroll);
    check(open.overflowing.length === 0, `${label}: подписи в открытой панели света не обрезаны`, { overflowing: open.overflowing });
    check(open.attrs.hintOpacity < 0.05 && open.attrs.hintAriaHidden === 'true', `${label}: подсказка скрыта при открытой панели света`);
    if (layout === 'bottom') {
      const columns = await page.evaluate(
        () => getComputedStyle(document.querySelector('#light-panel .light-body')).gridTemplateColumns.split(' ').filter(Boolean).length,
      );
      check(columns === 1, `${label}: световая панель перестроена в одну колонку (фактический grid-template-columns)`, { columns });
      const modelColumns = await page.evaluate(
        () => getComputedStyle(document.querySelector('#scene-pane-model .model-grid')).gridTemplateColumns.split(' ').filter(Boolean).length,
      );
      check(modelColumns === 3, `${label}: сетка моделей — три колонки (фактический grid-template-columns)`, { columns: modelColumns });
      const bottomHeight = await page.evaluate(() =>
        parseFloat(getComputedStyle(document.getElementById('app')).getPropertyValue('--panel-bottom-height')),
      );
      check(
        Math.abs(panelRect.height - bottomHeight) <= 1.5,
        `${label}: высота панели света совпадает с --panel-bottom-height из layoutInfo`,
        { panelHeight: panelRect.height, bottomHeight },
      );
    } else {
      check(Math.abs(panelRect.width - 300) <= 1.5, `${label}: боковая панель света телефона шириной 300 px`, panelRect);
    }
    await checkPhoneLightTargets(page, panelRect, label);
    const lightShot = await fullShot(page, `stage19-${prefix}-light.png`);
    const lightStats = await opaqueStats(lightShot);
    check(lightStats.meanLuma > 8 && lightStats.sdLuma > 3, `${label}: открытая панель света отрисована, скриншот не чёрный`, lightStats);
    await page.locator('#light-done').tap();
    await page.waitForFunction(() => document.getElementById('app').dataset.panel === 'closed', null, { timeout: 4000 });
    await page.waitForTimeout(220);

    // Панель «Сцена»: целиком на экране, карточки ≥44×44, без горизонтальной прокрутки.
    await openModelPanel(page);
    await page.waitForTimeout(160);
    const mp = await domInfo(page);
    modelPanelChecks(mp, 'head_structure', `${label}: `);
    check(
      mp.rects.modelCards.length === SUBJECT_IDS.length && mp.rects.modelCards.every((r) => r.width >= 44 && r.height >= 44),
      `${label}: все ${SUBJECT_IDS.length} карточек моделей — зоны ≥44×44`,
      { count: mp.rects.modelCards.length },
    );
    if (layout === 'side') {
      check(Math.abs(mp.rects.modelPanel.width - 300) <= 1.5, `${label}: боковая панель «Сцена» телефона шириной 300 px`, mp.rects.modelPanel);
    }
    const modelShot = await fullShot(page, `stage19-${prefix}-model.png`);
    const modelStats = await opaqueStats(modelShot);
    check(modelStats.meanLuma > 8 && modelStats.sdLuma > 3, `${label}: панель «Сцена» отрисована, скриншот не чёрный`, modelStats);
    await page.locator('#model-done').tap();
    await page.waitForFunction(() => document.getElementById('app').dataset.panel === 'closed', null, { timeout: 4000 });
    await page.waitForTimeout(200);

    record(section, `layout_${prefix}`, {
      viewport,
      layout,
      phone: info.app.phone,
      narrow: info.app.narrow,
      topRows: rows,
      topGap: round(topGap),
      silhouetteBBox: bbox,
      panel: panelRect,
      panelGap: round(panelGap),
      panelScroll: open.panelScroll,
      artifacts: [
        `stage19-${prefix}-closed.png`,
        `stage19-${prefix}-format.png`,
        `stage19-${prefix}-fallback.png`,
        `stage19-${prefix}-drawing.png`,
        `stage19-${prefix}-light.png`,
        `stage19-${prefix}-model.png`,
      ],
    });
  });
}

/**
 * Ишью #4: при тексте 200% на 320×568 и 568×320 содержимое диалогов «Формат
 * снимка» и «Не удалось сохранить…» выше их max-height. Проверяется, что оба
 * открываются с начала (scrollTop=0, заголовок и начало текста видны),
 * заголовок закреплён и остаётся в экране при прокрутке, а все действия
 * достижимы прокруткой и имеют зону нажатия ≥44×44.
 */
async function phoneTinyLargeTextDialogs(viewport, prefix, label, section) {
  await withSession({ viewport }, async ({ page }) => {
    await applyLargeText(page);
    await page.waitForTimeout(360);
    const info = await domInfo(page);
    check(info.app.phone === 'true', `${label}, текст 200%: включён телефонный уровень (data-phone="true")`, info.app);
    check(
      info.app.textScale === 'large',
      `${label}, текст 200%: приложение распознало крупный текст (data-text-scale="large")`,
      info.app,
    );

    const photoSave = page.locator('#photo-save');

    // --- «Формат снимка» ---
    await installShareStub(page, 'resolve');
    await photoSave.scrollIntoViewIfNeeded();
    await openPhotoFormat(page);
    await page.waitForTimeout(120);
    const fmt = await formatInfo(page);
    check(fmt.open === true, `${label}, текст 200%: окно «Формат снимка» открыто`, fmt.open);
    check(
      fmt.scroll.top <= 1,
      `${label}, текст 200%: «Формат снимка» открывается с начала (scrollTop ≤ 1)`,
      fmt.scroll,
    );
    check(
      fmt.titleRect.top >= 0 &&
        fmt.titleRect.bottom <= viewport.height &&
        fmt.titleRect.left >= 0 &&
        fmt.titleRect.right <= viewport.width,
      `${label}, текст 200%: заголовок «Формат снимка» целиком в экране сразу после открытия`,
      fmt.titleRect,
    );
    check(
      fmt.scroll.h > fmt.scroll.ch,
      `${label}, текст 200%: содержимое «Формата снимка» выше окна и прокручивается`,
      fmt.scroll,
    );
    check(
      fmt.scroll.w <= fmt.scroll.cw + 1,
      `${label}, текст 200%: горизонтальной прокрутки в «Формате снимка» нет`,
      fmt.scroll,
    );
    const formatShot = await fullShot(page, `stage19-${prefix}-200-format.png`);
    const formatStats = await opaqueStats(formatShot);
    check(
      formatStats.meanLuma > 8 && formatStats.sdLuma > 3,
      `${label}, текст 200%: «Формат снимка» отрисован, скриншот не чёрный`,
      formatStats,
    );
    // Шапка закреплена: после прокрутки на 200 px заголовок всё ещё в экране.
    await page.evaluate(() => {
      document.querySelector('#photo-format').scrollTop = 200;
    });
    await page.waitForTimeout(60);
    const fmtScrolled = await formatInfo(page);
    check(fmtScrolled.scroll.top >= 199, `${label}, текст 200%: «Формат снимка» прокручен вниз на 200 px`, fmtScrolled.scroll);
    check(
      fmtScrolled.titleRect.top >= 0 && fmtScrolled.titleRect.bottom <= viewport.height,
      `${label}, текст 200%: заголовок «Формата снимка» закреплён и остаётся в экране при прокрутке`,
      { titleRect: fmtScrolled.titleRect, scroll: fmtScrolled.scroll },
    );
    // Все действия достижимы прокруткой, не прячутся под шапкой и ≥44×44.
    const formatActions = [
      ['Свободно', '#photo-ratio-free'],
      ['1:1', '#photo-ratio-1-1'],
      ['4:5', '#photo-ratio-4-5'],
      ['2:3', '#photo-ratio-2-3'],
      ['3:4', '#photo-ratio-3-4'],
      ['16:9', '#photo-ratio-16-9'],
      ['Чистый', '#photo-variant-clean'],
      ['С тоном', '#photo-variant-tonal'],
      ['Учебный', '#photo-variant-study'],
      ['Сохранить PNG', '#photo-format-save'],
      ['Отмена', '#photo-format-cancel'],
    ];
    const reachable = {};
    for (const [name, selector] of formatActions) {
      const locator = page.locator(selector);
      // Прокручиваем диалог так, как это сделал бы человек: кнопка встаёт
      // на 4 px ниже закреплённой шапки (центрирование scrollIntoView на
      // 568×320 завело бы высокую кнопку под шапку).
      const r = await locator.evaluate((element) => {
        const dialog = element.closest('dialog');
        const dr = dialog.getBoundingClientRect();
        const before = element.getBoundingClientRect();
        const headerBottom = dialog.querySelector('.photo-format-title').getBoundingClientRect().bottom - dr.top;
        dialog.scrollTop = before.top - dr.top + dialog.scrollTop - headerBottom - 4;
        const b = element.getBoundingClientRect();
        const t = element.closest('dialog').querySelector('.photo-format-title').getBoundingClientRect();
        return {
          left: +b.left.toFixed(2),
          top: +b.top.toFixed(2),
          right: +b.right.toFixed(2),
          bottom: +b.bottom.toFixed(2),
          width: +b.width.toFixed(2),
          height: +b.height.toFixed(2),
          titleBottom: +t.bottom.toFixed(2),
        };
      });
      await page.waitForTimeout(40);
      reachable[name] = r;
      check(
        r.width >= 44 && r.height >= 44,
        `${label}, текст 200%: «${name}» в «Формате снимка» — зона нажатия ≥44×44`,
        r,
      );
      check(
        r.left >= -0.5 && r.right <= viewport.width + 0.5 && r.top >= r.titleBottom - 0.5 && r.bottom <= viewport.height + 0.5,
        `${label}, текст 200%: «${name}» в «Формате снимка» достижима прокруткой и видна под шапкой`,
        r,
      );
    }
    await page.locator('#photo-format-cancel').tap();
    await page.waitForFunction(() => !document.querySelector('#photo-format').open, null, { timeout: 3000 });

    // --- Запасной диалог «Не удалось сохранить в „Фото“» ---
    await installShareStub(page, 'denied');
    await photoSave.scrollIntoViewIfNeeded();
    await openPhotoFormat(page);
    const ratio = page.locator('#photo-ratio-4-5');
    await ratio.evaluate((element) => element.scrollIntoView({ block: 'center', inline: 'nearest' }));
    await page.waitForTimeout(40);
    await choosePhotoFormat(page, '4:5');
    await page.locator('#photo-format-save').evaluate((element) => element.scrollIntoView({ block: 'center', inline: 'nearest' }));
    await page.waitForTimeout(40);
    await page.locator('#photo-format-save').tap();
    await page.waitForFunction(() => document.querySelector('#save-fallback').open, null, { timeout: 12000 });
    await page.waitForTimeout(120);
    const fb = await fallbackInfo(page);
    check(fb.open === true, `${label}, текст 200%: запасной диалог «Не удалось сохранить…» открыт`, fb.open);
    check(
      fb.scroll.top <= 1,
      `${label}, текст 200%: «Не удалось сохранить…» открывается с начала (scrollTop ≤ 1)`,
      fb.scroll,
    );
    check(
      fb.titleRect.top >= 0 &&
        fb.titleRect.bottom <= viewport.height &&
        fb.titleRect.left >= 0 &&
        fb.titleRect.right <= viewport.width,
      `${label}, текст 200%: заголовок запасного диалога целиком в экране сразу после открытия`,
      fb.titleRect,
    );
    check(
      fb.scroll.h > fb.scroll.ch,
      `${label}, текст 200%: содержимое запасного диалога выше окна и прокручивается`,
      fb.scroll,
    );
    check(
      fb.scroll.w <= fb.scroll.cw + 1,
      `${label}, текст 200%: горизонтальной прокрутки в запасном диалоге нет`,
      fb.scroll,
    );
    const fallbackShot = await fullShot(page, `stage19-${prefix}-200-fallback.png`);
    const fallbackStats = await opaqueStats(fallbackShot);
    check(
      fallbackStats.meanLuma > 8 && fallbackStats.sdLuma > 3,
      `${label}, текст 200%: запасной диалог отрисован, скриншот не чёрный`,
      fallbackStats,
    );
    // Прокрутка на 200 px (на 568×320 максимум меньше — браузер ограничит сам).
    await page.evaluate(() => {
      document.querySelector('#save-fallback').scrollTop = 200;
    });
    await page.waitForTimeout(60);
    const fbScrolled = await fallbackInfo(page);
    check(fbScrolled.scroll.top > 1, `${label}, текст 200%: запасной диалог прокручен вниз`, fbScrolled.scroll);
    check(
      fbScrolled.titleRect.top >= 0 && fbScrolled.titleRect.bottom <= viewport.height,
      `${label}, текст 200%: заголовок запасного диалога закреплён и остаётся в экране при прокрутке`,
      { titleRect: fbScrolled.titleRect, scroll: fbScrolled.scroll },
    );
    // До конца: обе кнопки видны под шапкой, ≥44×44 и внутри диалога.
    await page.evaluate(() => {
      const dialog = document.querySelector('#save-fallback');
      dialog.scrollTop = dialog.scrollHeight;
    });
    await page.waitForTimeout(40);
    const fbEnd = await fallbackInfo(page);
    check(
      Math.abs(fbEnd.scroll.top - (fbEnd.scroll.h - fbEnd.scroll.ch)) <= 1,
      `${label}, текст 200%: запасной диалог прокручивается до конца`,
      fbEnd.scroll,
    );
    for (const [name, r] of [
      ['Сохранить в «Файлы»', fbEnd.files],
      ['Закрыть', fbEnd.close],
    ]) {
      check(r.width >= 44 && r.height >= 44, `${label}, текст 200%: кнопка «${name}» запасного диалога — зона ≥44×44`, r);
      check(
        r.left >= fbEnd.dialogRect.left - 0.5 &&
          r.right <= fbEnd.dialogRect.right + 0.5 &&
          r.top >= fbEnd.titleRect.bottom - 0.5 &&
          r.bottom <= fbEnd.dialogRect.bottom + 0.5 &&
          r.bottom <= viewport.height + 0.5,
        `${label}, текст 200%: кнопка «${name}» запасного диалога достижима прокруткой до конца и видна под шапкой`,
        { r, dialog: fbEnd.dialogRect, title: fbEnd.titleRect },
      );
    }
    await page.locator('#save-fallback-close').tap();
    await page.waitForFunction(() => !document.querySelector('#save-fallback').open, null, { timeout: 4000 });
    await page.waitForTimeout(160);

    record(section, `text_200_${prefix}`, {
      viewport,
      phone: info.app.phone,
      textScale: info.app.textScale,
      format: {
        scrollTop: fmt.scroll.top,
        scroll: fmt.scroll,
        titleRect: fmt.titleRect,
        titleAfterScroll: fmtScrolled.titleRect,
        actions: reachable,
      },
      fallback: {
        scrollTop: fb.scroll.top,
        scroll: fb.scroll,
        titleRect: fb.titleRect,
        titleAfterScroll: fbScrolled.titleRect,
        end: { scroll: fbEnd.scroll, files: fbEnd.files, close: fbEnd.close },
      },
      artifacts: [`stage19-${prefix}-200-format.png`, `stage19-${prefix}-200-fallback.png`],
    });
  });
}

async function sectionPhones() {
  const section = '19. Телефоны: портрет 390×844, альбом 844×390, малый 360×800, 320×568 и 568×320 при тексте 200%';
  await phoneLayoutSession(PHONE_PORTRAIT, 'bottom', '390x844', 'телефон 390×844', section);
  await phoneLayoutSession(PHONE_LANDSCAPE, 'side', '844x390', 'телефон 844×390', section);
  await phoneLayoutSession(PHONE_SMALL, 'bottom', '360x800', 'телефон 360×800', section);

  // Текст 200% на малом телефоне 360×800: шапка переносится, кадр и панель
  // пересчитываются, горизонтальной прокрутки и обрезанных подписей нет.
  await withSession({ viewport: PHONE_SMALL }, async ({ page }) => {
    await applyLargeText(page);
    await page.waitForTimeout(360);
    const info = await domInfo(page);
    check(
      info.app.textScale === 'large' && info.app.phone === 'true' && info.app.layout === 'bottom' && info.app.narrow === 'true',
      'телефон 360×800, текст 200%: телефонный уровень и нижняя раскладка сохраняются',
      info.app,
    );
    check(
      info.viewport.scrollX === 0 && info.viewport.docW <= info.viewport.w && info.viewport.docH <= info.viewport.h,
      'телефон 360×800, текст 200%: страница не прокручивается и не переполняется по горизонтали',
      info.viewport,
    );
    check(info.overflowing.length === 0, 'телефон 360×800, текст 200%: подписи кнопок не обрезаны', { overflowing: info.overflowing });
    check(
      info.controlsOutOfViewport.length === 0,
      'телефон 360×800, текст 200%: все видимые элементы управления целиком внутри окна',
      info.controlsOutOfViewport,
    );
    const { buttons, rows } = checkPhoneTopButtons(info, PHONE_SMALL, 'телефон 360×800, текст 200%', 5);
    const closedShot = await fullShot(page, 'stage19-360x800-200-closed.png');
    const closedStats = await opaqueStats(closedShot);
    check(
      closedStats.meanLuma > 8 && closedStats.sdLuma > 3,
      'телефон 360×800, текст 200%: закрытый экран отрисован, скриншот не чёрный',
      closedStats,
    );
    const scene = await sceneShot(page);
    const single = await analyzeSingle(scene, PHONE_SMALL.width, PHONE_SMALL.height);
    const bbox = single.alpha.bboxCss;
    check(bbox[1] > 0 && bbox[2] - bbox[0] > 20 && bbox[3] - bbox[1] > 20, 'телефон 360×800, текст 200%: силуэт модели виден', { bbox });
    const blockedBy = buttons.filter(([, r]) => overlapsSilhouette(r, bbox)).map(([name]) => name);
    check(blockedBy.length === 0, 'телефон 360×800, текст 200%: кнопки не перекрывают голову', { blockedBy, bbox });
    const topBottom = Math.max(...buttons.map(([, r]) => r.bottom));
    const topGap = bbox[1] - topBottom;
    check(topGap >= 8, 'телефон 360×800, текст 200%: между кнопками и макушкой остаётся зазор ≥8 px', {
      topGap: round(topGap),
      topBottom,
      bbox,
    });

    await page.locator('#light-trigger').tap();
    await page.waitForFunction(() => document.getElementById('app').dataset.panel === 'open', null, { timeout: 4000 });
    await waitPanelOpaque(page);
    await page.waitForTimeout(180);
    const open = await domInfo(page);
    const panelRect = open.rects.panel;
    check(
      panelRect.left >= -0.5 &&
        panelRect.right <= PHONE_SMALL.width + 0.5 &&
        panelRect.bottom <= PHONE_SMALL.height + 0.5 &&
        panelRect.top >= 0,
      'телефон 360×800, текст 200%: панель света целиком на экране',
      panelRect,
    );
    check(open.panelScroll.w <= open.panelScroll.cw + 1, 'телефон 360×800, текст 200%: горизонтальной прокрутки панели света нет', open.panelScroll);
    check(open.overflowing.length === 0, 'телефон 360×800, текст 200%: подписи панели света не обрезаны', { overflowing: open.overflowing });
    check(
      !rectsOverlap(panelRect, open.rects.topControls),
      'телефон 360×800, текст 200%: панель света не перекрывает верхние кнопки',
      { panelRect, top: open.rects.topControls },
    );
    const panelGap = panelRect.top - bbox[3];
    check(panelGap >= 16, 'телефон 360×800, текст 200%: панель света не перекрывает голову (зазор ≥16 px)', {
      gap: round(panelGap),
      panelRect,
      bbox,
    });
    await checkPhoneLightTargets(page, panelRect, 'телефон 360×800, текст 200%', [
      ['Готово', '#light-done'],
      ['Высота света', '#light-height'],
      ['Яркость', '#light-brightness'],
      ['свой RGB-цвет', '#light-color-custom'],
      ['насадка', '#light-modifier'],
    ]);
    const lightShot = await fullShot(page, 'stage19-360x800-200-light.png');
    const lightStats = await opaqueStats(lightShot);
    check(
      lightStats.meanLuma > 8 && lightStats.sdLuma > 3,
      'телефон 360×800, текст 200%: кадр с открытой панелью не чёрный',
      lightStats,
    );
    record(section, 'text_200', {
      viewport: PHONE_SMALL,
      topRows: rows,
      topGap: round(topGap),
      silhouetteBBox: bbox,
      panel: panelRect,
      panelGap: round(panelGap),
      panelScroll: open.panelScroll,
      artifacts: ['stage19-360x800-200-closed.png', 'stage19-360x800-200-light.png'],
    });
  });

  // Ишак #5: подсказка первого запуска на узких телефонах в альбомной
  // ориентации (100%). Она должна переноситься внутри свободной области слева
  // от боковой панели (резерв 336 px), а не выходить за левый край экрана.
  // Перекрытие с силуэтом на этих размерах не проверяется: важны границы
  // окна, центр в свободной области и верхние кнопки.
  for (const [w, h] of [[568, 320], [640, 360], [480, 300]]) {
    const viewport = { width: w, height: h };
    const label = `ишак #5: телефон ${w}×${h}, текст 100%`;
    await withSession({ viewport }, async ({ page }) => {
      const info = await domInfo(page);
      checkShell(info, viewport, 'side');
      check(info.app.phone === 'true', `${label}: включён телефонный уровень (data-phone="true")`, info.app);
      checkClosedFresh(info);
      const hint = info.rects.hint;
      check(
        hint.left >= 8 && hint.right <= w - 8 && hint.bottom <= h - 8,
        `${label}: подсказка первого запуска целиком на экране с полями ≥8 px`,
        hint,
      );
      assertNear(
        hint.left + hint.width / 2,
        (w - 336) / 2,
        2,
        `${label}: центр подсказки — в свободной области слева от панели (резерв 336 px)`,
      );
      check(!rectsOverlap(hint, info.rects.topControls), `${label}: подсказка не перекрывает верхние кнопки`, {
        hint,
        top: info.rects.topControls,
      });
      const shot = await fullShot(page, `stage19-issue5-${w}x${h}.png`);
      const stats = await opaqueStats(shot);
      check(stats.meanLuma > 8 && stats.sdLuma > 3, `${label}: экран с подсказкой отрисован, скриншот не чёрный`, stats);
      record(section, `issue5_${w}x${h}`, {
        viewport,
        hint,
        topControls: info.rects.topControls,
        hintCenter: round(hint.left + hint.width / 2),
        freeCenter: (w - 336) / 2,
        artifacts: [`stage19-issue5-${w}x${h}.png`],
      });
    });
  }

  // Ишак #5: текст 200% на телефонах в альбоме. Подсказка крупнее и
  // переносится на несколько строк, но остаётся внутри свободной области;
  // крупный текст включается тем же хелпером applyLargeText, что и выше.
  for (const [w, h] of [[844, 390], [740, 360], [568, 320]]) {
    const viewport = { width: w, height: h };
    const label = `ишак #5: телефон ${w}×${h}, текст 200%`;
    await withSession({ viewport }, async ({ page }) => {
      await applyLargeText(page);
      await page.waitForTimeout(360);
      const info = await domInfo(page);
      check(info.app.textScale === 'large', `${label}: приложение распознало крупный текст (data-text-scale="large")`, info.app);
      checkShell(info, viewport, 'side');
      check(info.app.phone === 'true', `${label}: включён телефонный уровень (data-phone="true")`, info.app);
      checkClosedFresh(info);
      const hint = info.rects.hint;
      check(
        hint.left >= 8 && hint.right <= w - 8 && hint.bottom <= h - 8,
        `${label}: подсказка первого запуска целиком на экране с полями ≥8 px`,
        hint,
      );
      assertNear(
        hint.left + hint.width / 2,
        (w - 336) / 2,
        2,
        `${label}: центр подсказки — в свободной области слева от панели (резерв 336 px)`,
      );
      check(!rectsOverlap(hint, info.rects.topControls), `${label}: подсказка не перекрывает верхние кнопки`, {
        hint,
        top: info.rects.topControls,
      });
      const shot = await fullShot(page, `stage19-issue5-${w}x${h}-200.png`);
      const stats = await opaqueStats(shot);
      check(stats.meanLuma > 8 && stats.sdLuma > 3, `${label}: экран с подсказкой отрисован, скриншот не чёрный`, stats);
      record(section, `issue5_${w}x${h}_200`, {
        viewport,
        hint,
        topControls: info.rects.topControls,
        hintCenter: round(hint.left + hint.width / 2),
        freeCenter: (w - 336) / 2,
        artifacts: [`stage19-issue5-${w}x${h}-200.png`],
      });
    });
  }

  // Текст 200% на коротких телефонах (issue #2): вкладки «Сцены» — одна
  // горизонтальная строка с собственной прокруткой, шапка компактная
  // («Сцена» и «Готово» в одной строке), а под ней остаётся видимая область
  // содержимого. Три альбомных размера — боковая панель 300 px
  // (data-layout="side"), 320×568 — нижняя панель с data-narrow="true".
  const shortPhones = [
    { viewport: { width: 844, height: 390 }, layout: 'side' },
    { viewport: { width: 740, height: 360 }, layout: 'side' },
    { viewport: { width: 568, height: 320 }, layout: 'side' },
    { viewport: { width: 320, height: 568 }, layout: 'bottom' },
  ];
  const shortPhoneRecords = [];
  for (const { viewport, layout } of shortPhones) {
    const label = `телефон ${viewport.width}×${viewport.height}, текст 200%`;
    await withSession({ viewport }, async ({ page }) => {
      await applyLargeText(page);
      await page.waitForTimeout(360);
      const before = await domInfo(page);
      check(
        before.app.textScale === 'large' && before.app.phone === 'true' && before.app.layout === layout,
        `${label}: крупный текст, телефонный уровень и раскладка «${layout}»`,
        before.app,
      );
      check(
        before.viewport.scrollX === 0 && before.viewport.docW <= before.viewport.w && before.viewport.docH <= before.viewport.h,
        `${label}: страница не переполняется по горизонтали и не прокручивается`,
        before.viewport,
      );

      await page.locator('#model-trigger').tap();
      await page.waitForFunction(() => document.getElementById('app').dataset.panel === 'open', null, { timeout: 4000 });
      await waitPanelOpaque(page);
      await page.waitForTimeout(180);
      const info = await domInfo(page);
      const panel = info.rects.modelPanel;
      check(
        info.app.panelKind === 'model' &&
          info.visible.modelPanel === true &&
          panel.left >= -0.5 &&
          panel.right <= viewport.width + 0.5 &&
          panel.top >= -0.5 &&
          panel.bottom <= viewport.height + 0.5,
        `${label}: панель «Сцена» открыта и целиком на экране`,
        { panel, app: info.app },
      );
      check(info.modelScroll.w <= info.modelScroll.cw + 1, `${label}: у панели «Сцена» нет горизонтальной прокрутки`, info.modelScroll);
      check(
        info.viewport.scrollX === 0 && info.viewport.docW <= info.viewport.w,
        `${label}: открытая панель не создаёт горизонтальной прокрутки страницы`,
        info.viewport,
      );

      // Геометрия шапки, полосы вкладок и содержимого сразу после открытия (scrollTop = 0).
      const opened = await page.evaluate(() => {
        const round2 = (value) => +value.toFixed(2);
        const box = (el) => {
          const r = el.getBoundingClientRect();
          return {
            left: round2(r.left),
            right: round2(r.right),
            top: round2(r.top),
            bottom: round2(r.bottom),
            width: round2(r.width),
            height: round2(r.height),
          };
        };
        const panelEl = document.getElementById('model-panel');
        const topEl = panelEl.querySelector('.scene-top');
        const tabsEl = panelEl.querySelector('.scene-tabs');
        const paneEl = panelEl.querySelector('.scene-pane:not([hidden])');
        panelEl.scrollTop = 0;
        tabsEl.scrollLeft = 0;
        const tabsStyle = getComputedStyle(tabsEl);
        const topStyle = getComputedStyle(topEl);
        return {
          panel: box(panelEl),
          header: {
            ...box(topEl),
            scrollHeight: topEl.scrollHeight,
            clientHeight: topEl.clientHeight,
            maxHeight: topStyle.maxHeight,
            overflowY: topStyle.overflowY,
          },
          tabs: {
            ...box(tabsEl),
            clientWidth: tabsEl.clientWidth,
            scrollWidth: tabsEl.scrollWidth,
            clientHeight: tabsEl.clientHeight,
            scrollHeight: tabsEl.scrollHeight,
            flexDirection: tabsStyle.flexDirection,
            flexWrap: tabsStyle.flexWrap,
            overflowX: tabsStyle.overflowX,
          },
          pane: { ...box(paneEl), id: paneEl.id },
        };
      });
      check(
        opened.tabs.flexDirection === 'row' && opened.tabs.flexWrap === 'nowrap' && opened.tabs.overflowX === 'auto',
        `${label}: вкладки «Сцены» — одна горизонтальная строка с прокруткой`,
        opened.tabs,
      );
      check(
        opened.tabs.scrollHeight <= opened.tabs.clientHeight + 1,
        `${label}: полоса вкладок не переносится и не обрезает подписи по высоте`,
        opened.tabs,
      );
      check(
        opened.tabs.scrollWidth > opened.tabs.clientWidth + 1,
        `${label}: при 200% три вкладки шире панели, полоса вкладок прокручивается по горизонтали`,
        opened.tabs,
      );
      const headerShare = round(opened.header.height / opened.panel.height, 3);
      check(
        opened.header.height <= opened.panel.height * 0.6 + 0.01,
        `${label}: шапка «Сцены» занимает не больше 60% высоты панели`,
        { header: opened.header, panel: opened.panel, share: headerShare },
      );
      check(
        opened.header.overflowY === 'auto' && opened.header.scrollHeight <= opened.header.clientHeight + 1,
        `${label}: шапка «Сцены» целиком помещается без собственной прокрутки (страховочный предел 40vh не срабатывает)`,
        opened.header,
      );
      check(
        opened.pane.top >= opened.header.bottom - 0.5 && opened.pane.bottom > opened.panel.bottom,
        `${label}: содержимое вкладки начинается сразу под шапкой и продолжается ниже панели (прокручивается)`,
        { pane: opened.pane, header: opened.header, panel: opened.panel },
      );
      const visiblePane = round(opened.panel.bottom - opened.header.bottom, 2);
      check(
        visiblePane >= 40,
        `${label}: под шапкой остаётся не меньше 40 px видимой области содержимого`,
        { visiblePane, panel: opened.panel, header: opened.header },
      );

      const initialTabs = await page.evaluate(() =>
        // Только вкладки панели «Сцена»: кнопки режимов «Анализа» используют
        // тот же класс .scene-tab для оформления, но не являются вкладками.
        [...document.querySelectorAll('.scene-tabs .scene-tab')].map((tab) => ({
          id: tab.id,
          selected: tab.getAttribute('aria-selected'),
          paneHidden: document.getElementById(tab.getAttribute('aria-controls')).hidden,
        })),
      );
      check(
        initialTabs.length === 3 && initialTabs.every((tab, index) => tab.selected === String(index === 0) && tab.paneHidden === (index !== 0)),
        `${label}: до касаний выбрана только вкладка «Модель»`,
        initialTabs,
      );

      // Порядок касаний backdrop → surface → model: каждая вкладка до нажатия
      // не выбрана, поэтому касание обязано переключить aria-selected.
      const tabResults = [];
      for (const kind of ['backdrop', 'surface', 'model']) {
        const tabId = `scene-tab-${kind}`;
        const paneId = `scene-pane-${kind}`;
        const hit = await page.evaluate((id) => {
          const round2 = (value) => +value.toFixed(2);
          const tab = document.getElementById(id);
          const strip = tab.closest('.scene-tabs');
          // Полоса вкладок прокручивается к нужной вкладке (страница и панель не двигаются).
          tab.scrollIntoView({ block: 'nearest', inline: 'center' });
          const r = tab.getBoundingClientRect();
          const sr = strip.getBoundingClientRect();
          const cx = r.left + r.width / 2;
          const cy = r.top + r.height / 2;
          const stack = document.elementsFromPoint(cx, cy);
          return {
            wasSelected: tab.getAttribute('aria-selected'),
            cx: round2(cx),
            cy: round2(cy),
            left: round2(r.left),
            right: round2(r.right),
            width: round2(r.width),
            height: round2(r.height),
            stripLeft: round2(sr.left),
            stripRight: round2(sr.right),
            stripScrollLeft: strip.scrollLeft,
            stripScrollWidth: strip.scrollWidth,
            stripClientWidth: strip.clientWidth,
            topElement: stack[0] ? stack[0].id || stack[0].className || stack[0].tagName : null,
            // Верхний элемент в точке центра — сама вкладка; canvas лежит
            // ниже панели в стеке и не должен быть первым получателем касания.
            hitTab: stack[0] === tab,
            overCanvas: stack[0] ? stack[0].id === 'scene' : false,
          };
        }, tabId);
        check(hit.hitTab && !hit.overCanvas, `${label}: центр вкладки «${kind}» попадает во вкладку, а не в canvas`, hit);
        check(hit.width >= 44 && hit.height >= 44, `${label}: вкладка «${kind}» — зона касания ≥44×44`, hit);
        check(
          hit.wasSelected === 'false' && hit.left >= hit.stripLeft - 0.5 && hit.right <= hit.stripRight + 0.5,
          `${label}: прокрутка полосы показывает вкладку «${kind}» целиком, и она ещё не выбрана`,
          hit,
        );

        await page.locator(`#${tabId}`).tap();
        await page.waitForTimeout(140);
        const switched = await page.evaluate(
          ({ id, pid }) => {
            const tabs = [...document.querySelectorAll('.scene-tabs .scene-tab')];
            return {
              selected: document.getElementById(id).getAttribute('aria-selected'),
              active: tabs.filter((tab) => tab.getAttribute('aria-selected') === 'true').map((tab) => tab.id),
              visiblePanes: [...document.querySelectorAll('.scene-pane')].filter((pane) => !pane.hidden).map((pane) => pane.id),
              tabIndexes: tabs.map((tab) => tab.tabIndex),
              expectedPane: pid,
            };
          },
          { id: tabId, pid: paneId },
        );
        check(
          switched.selected === 'true' &&
            switched.active.length === 1 &&
            switched.active[0] === tabId &&
            switched.visiblePanes.length === 1 &&
            switched.visiblePanes[0] === paneId,
          `${label}: касание вкладки «${kind}» переключает aria-selected и открывает её панель`,
          switched,
        );

        // Первая карточка вкладки после scrollIntoView должна оказаться в
        // видимой области под липкой шапкой. Карточка при 200% выше панели
        // 568×320 (257 px против 200 px), поэтому проверяем видимую часть и
        // горизонтальные границы панели, а не полное вхождение по высоте.
        const content = await page.evaluate(({ id, pid }) => {
          const round2 = (value) => +value.toFixed(2);
          const panel = document.getElementById('model-panel');
          const top = panel.querySelector('.scene-top');
          const pane = document.getElementById(pid);
          panel.scrollTop = 0;
          const card = pane.querySelector('.model-card, .scene-choice-card');
          if (!card) return { card: null, paneId: pane.id };
          card.scrollIntoView({ block: 'center', inline: 'nearest' });
          const pr = panel.getBoundingClientRect();
          const hr = top.getBoundingClientRect();
          const r = card.getBoundingClientRect();
          return {
            paneId: pane.id,
            cardId: card.id,
            cardClass: card.className,
            left: round2(r.left),
            right: round2(r.right),
            top: round2(r.top),
            bottom: round2(r.bottom),
            width: round2(r.width),
            height: round2(r.height),
            panelLeft: round2(pr.left),
            panelRight: round2(pr.right),
            panelTop: round2(pr.top),
            panelBottom: round2(pr.bottom),
            headerBottom: round2(hr.bottom),
            scrollTop: panel.scrollTop,
            panelScrollHeight: panel.scrollHeight,
            panelClientHeight: panel.clientHeight,
            visibleBelowHeader: round2(Math.max(0, Math.min(r.bottom, pr.bottom) - Math.max(r.top, hr.bottom))),
            horizontallyInside: r.left >= pr.left - 0.5 && r.right <= pr.right + 0.5,
            belowStickyHeader: r.bottom > hr.bottom + 0.5,
          };
        }, { id: tabId, pid: paneId });
        const minVisibleCard = Math.min(40, visiblePane - 4);
        check(
          content.paneId === paneId &&
            content.cardId &&
            content.horizontallyInside &&
            content.belowStickyHeader &&
            content.visibleBelowHeader >= minVisibleCard,
          `${label}: первая карточка вкладки «${kind}» после scrollIntoView видна под липкой шапкой в пределах панели по ширине`,
          content,
        );
        check(
          content.scrollTop > 0 && content.panelScrollHeight > content.panelClientHeight + 1,
          `${label}: содержимое вкладки «${kind}» докручивается внутри панели`,
          content,
        );
        tabResults.push({
          kind,
          hitTab: hit.hitTab,
          overCanvas: hit.overCanvas,
          tabWidth: hit.width,
          tabHeight: hit.height,
          stripScrollLeft: hit.stripScrollLeft,
          selectedAfterTap: switched.selected,
          firstCard: { id: content.cardId, height: content.height, visibleBelowHeader: content.visibleBelowHeader, scrollTop: content.scrollTop },
        });
      }

      await page.evaluate(() => {
        const panelEl = document.getElementById('model-panel');
        if (panelEl) panelEl.scrollTop = 0;
      });
      await page.waitForTimeout(100);
      const artifact = `stage19-${viewport.width}x${viewport.height}-200-scene.png`;
      await fullShot(page, artifact);
      shortPhoneRecords.push({
        viewport,
        layout,
        panel,
        header: opened.header,
        headerShare,
        visiblePane,
        tabs: opened.tabs,
        tabResults,
        artifact,
      });
    });
  }
  record(section, 'text_200_short', { viewports: shortPhoneRecords });

  // Ишью #4: 320×568 и 568×320 при тексте 200% — диалоги открываются с начала,
  // заголовок закреплён, действия достижимы прокруткой.
  await phoneTinyLargeTextDialogs(PHONE_TINY, '320x568', 'телефон 320×568', section);
  await phoneTinyLargeTextDialogs(PHONE_TINY_SIDE, '568x320', 'телефон 568×320', section);
}

/* ------------------------------------------------------------------ */
/* 20. Загрузка модели: «Для рисования» и «В Фото» ждут (ишак 3)       */
/* ------------------------------------------------------------------ */

/**
 * Гейт сетевого запроса GLB: обработчик route держит ответ, пока тест не
 * вызовет release(). hit срабатывает, когда запрос действительно перехвачен:
 * без перехвата сценарий «во время загрузки» не имел бы смысла, поэтому это
 * отдельная проверка, а не предположение.
 */
function issue3Gate() {
  let release;
  let hit;
  const held = new Promise((resolve) => {
    release = resolve;
  });
  const intercepted = new Promise((resolve) => {
    hit = resolve;
  });
  let requests = 0;
  return {
    hit: intercepted,
    requests: () => requests,
    async handler(route) {
      requests += 1;
      hit();
      await held;
      try {
        await route.continue();
      } catch {
        /* страница могла закрыться, пока запрос стоял на гейте */
      }
    },
    release: () => release(),
  };
}

async function issue3WaitHit(gate, timeoutMs, label) {
  const hit = await Promise.race([gate.hit.then(() => true), wait(timeoutMs).then(() => false)]);
  check(hit, label, { requests: gate.requests() });
}

/**
 * Состояние верхних кнопок и надписи загрузки. Для каждой кнопки — disabled,
 * aria-disabled, видимость, центр и элемент, который реально находится под
 * пальцем в этом центре (чтобы касание в тесте попадало именно в кнопку).
 */
async function issue3UiState(page) {
  return page.evaluate(() => {
    const q = (id) => document.getElementById(id);
    const button = (id) => {
      const el = q(id);
      const r = el.getBoundingClientRect();
      const style = getComputedStyle(el);
      const cx = r.x + r.width / 2;
      const cy = r.y + r.height / 2;
      const top = r.width > 0 && r.height > 0 ? document.elementFromPoint(cx, cy) : null;
      const buttonTop = top && typeof top.closest === 'function' ? top.closest('button') : null;
      return {
        hidden: el.hidden,
        visible: !el.hidden && r.width > 0 && r.height > 0 && style.display !== 'none' && style.visibility !== 'hidden',
        disabled: el.disabled === true,
        ariaDisabled: el.getAttribute('aria-disabled'),
        rect: { x: +r.x.toFixed(2), y: +r.y.toFixed(2), width: +r.width.toFixed(2), height: +r.height.toFixed(2) },
        cx: Math.round(cx),
        cy: Math.round(cy),
        topId: buttonTop ? buttonTop.id : top ? top.id || top.tagName : null,
      };
    };
    const app = q('app');
    const loading = q('loading');
    const lr = loading.getBoundingClientRect();
    const ls = getComputedStyle(loading);
    const format = q('photo-format');
    const fallback = q('save-fallback');
    return {
      mode: app.dataset.mode,
      ready: app.dataset.ready,
      panel: app.dataset.panel,
      panelKind: app.dataset.panelKind,
      canUndo: app.dataset.canUndo,
      loading: {
        hidden: loading.hidden,
        visible:
          !loading.hidden &&
          lr.width > 0 &&
          lr.height > 0 &&
          ls.display !== 'none' &&
          ls.visibility !== 'hidden' &&
          Number(ls.opacity) > 0.05,
        text: loading.textContent.trim(),
      },
      drawingStart: button('drawing-start'),
      photoSave: button('photo-save'),
      undoDisabled: q('undo').disabled,
      drawingLayerHidden: q('drawing-layer').hidden,
      photoFormatOpen: format.open === true,
      saveFallbackOpen: fallback.open === true,
      shareCalls: Array.isArray(window.__shareCalls) ? window.__shareCalls.length : 0,
      notice: q('save-notice').textContent.trim(),
      activeElement: document.activeElement ? document.activeElement.id || document.activeElement.tagName : null,
    };
  });
}

function issue3ButtonsLocked(state) {
  return (
    state.drawingStart.visible &&
    state.drawingStart.disabled &&
    state.drawingStart.ariaDisabled === 'true' &&
    state.photoSave.visible &&
    state.photoSave.disabled &&
    state.photoSave.ariaDisabled === 'true'
  );
}

function issue3ButtonsReady(state) {
  return (
    state.drawingStart.visible &&
    state.drawingStart.disabled === false &&
    state.drawingStart.ariaDisabled === 'false' &&
    state.photoSave.visible &&
    state.photoSave.disabled === false &&
    state.photoSave.ariaDisabled === 'false'
  );
}

async function sectionModelLoadingGate() {
  const section = '21. Загрузка модели: «Для рисования» и «В Фото» ждут (ишак 3)';
  const photoNamePattern = /^Студия света — \d{2}\.\d{2}\.\d{4} \d{2}-\d{2}-\d{2}\.png$/u;

  /* --- A. Давид под гейтом: замок на время загрузки, затем рисование и снимок --- */
  await withSession({ viewport: PORTRAIT, seed: { ...DEFAULT_STATE, hasRotated: true } }, async ({ page }) => {
    const infoBase = await domInfo(page);
    check(
      infoBase.app.ready === 'true' && infoBase.app.mode === 'normal' && infoBase.visible.loading === false && infoBase.attrs.canvasLabel.includes('плоскостн'),
      '21A: старт — готовая сцена с плоскостной обрубовкой, без надписи загрузки',
      { app: infoBase.app, loading: infoBase.visible.loading },
    );
    const sceneBase = await sceneShot(page, 'issue3-21-head-structure.png');
    await installShareStub(page, 'resolve');

    // Эталон «В Фото» 1:1 ДО выбора Давида: в нём старая модель (обрубовка).
    await openPhotoFormat(page);
    const beforeExport = await shareViaFormat(page, '1:1', 1);
    const beforePng = pngInfo(beforeExport.buffer);
    check(
      beforePng.isPng && beforePng.width === 2360 && beforePng.height === 2360,
      '21A: до выбора Давида «В Фото» 1:1 отдаёт PNG 2360×2360 (эталон со старой моделью)',
      beforePng,
    );
    fs.writeFileSync(path.join(OUT, 'issue3-21-photo-1x1-head-structure.png'), beforeExport.buffer);
    metrics.artifacts['issue3-21-photo-1x1-head-structure.png'] = beforeExport.buffer.length;
    const exportKeepsScene = await diffShots(sceneBase, await sceneShot(page));
    check(exportKeepsScene.diffPixels === 0 && exportKeepsScene.maxDiff === 0, '21A: эталонный снимок до выбора Давида не меняет кадр', exportKeepsScene);
    // Сбрасываем журнал вызовов меню: дальше считаются только вызовы после выбора Давида.
    await installShareStub(page, 'resolve');
    await page.waitForTimeout(180);

    const gate = issue3Gate();
    await page.route('**/models/david_head.glb', (route) => gate.handler(route));
    try {
      await openModelPanel(page);
      await page.locator('#model-card-david').tap();
      await issue3WaitHit(gate, 8000, '21A: запрос models/david_head.glb действительно задержан гейтом');
      // «Готово» закрывает панель «Модель»: только тогда верхние кнопки снова видны.
      await page.locator('#model-done').tap();
      await page.waitForFunction(() => document.getElementById('app').dataset.panel === 'closed', null, { timeout: 4000 });
      await page.waitForTimeout(320);

      const during = await issue3UiState(page);
      check(
        during.loading.visible === true && during.loading.hidden === false && during.loading.text === 'Загружаем модель…',
        '21A: пока GLB Давида держится гейтом, видна надпись «Загружаем модель…»',
        during.loading,
      );
      check(
        during.mode === 'normal' && during.panel === 'closed' && during.drawingLayerHidden === true && during.photoFormatOpen === false,
        '21A: во время загрузки обычный режим, слой рисования скрыт, окно формата не открыто',
        { mode: during.mode, panel: during.panel, drawingLayerHidden: during.drawingLayerHidden, photoFormatOpen: during.photoFormatOpen },
      );
      check(
        issue3ButtonsLocked(during),
        '21A: во время загрузки «Для рисования» и «В Фото» видны, но disabled и aria-disabled="true"',
        { drawingStart: during.drawingStart, photoSave: during.photoSave },
      );
      check(
        during.drawingStart.topId === 'drawing-start' && during.photoSave.topId === 'photo-save',
        '21A: в центрах обеих кнопок находится именно кнопка (касание в тесте попадёт в неё)',
        { drawingStart: during.drawingStart.topId, photoSave: during.photoSave.topId },
      );
      check(
        during.undoDisabled === false && during.canUndo === 'true',
        '21A: «Отменить» во время загрузки остаётся доступной — выбор можно отменить',
        { undoDisabled: during.undoDisabled, canUndo: during.canUndo },
      );
      const sceneDuring = await sceneShot(page, 'issue3-21-david-loading.png');
      const stillOld = await diffShots(sceneBase, sceneDuring);
      check(
        stillOld.diffPixels === 0 && stillOld.maxDiff === 0,
        '21A: до готовности Давида на экране по-прежнему старая обрубовка, кадр не меняется',
        stillOld,
      );

      // Касания по заблокированным кнопкам (как палец художника) — ничего не делают.
      await page.touchscreen.tap(during.drawingStart.cx, during.drawingStart.cy);
      await page.waitForTimeout(200);
      const afterDrawingTap = await issue3UiState(page);
      check(
        afterDrawingTap.mode === 'normal' &&
          afterDrawingTap.drawingLayerHidden === true &&
          afterDrawingTap.loading.visible === true &&
          issue3ButtonsLocked(afterDrawingTap),
        '21A: касание «Для рисования» во время загрузки — no-op: режим обычный, слой рисования скрыт, загрузка идёт, кнопки заблокированы',
        {
          mode: afterDrawingTap.mode,
          drawingLayerHidden: afterDrawingTap.drawingLayerHidden,
          loading: afterDrawingTap.loading.visible,
          drawingStart: afterDrawingTap.drawingStart.disabled,
          photoSave: afterDrawingTap.photoSave.disabled,
        },
      );
      await page.touchscreen.tap(afterDrawingTap.photoSave.cx, afterDrawingTap.photoSave.cy);
      await page.waitForTimeout(240);
      const afterPhotoTap = await issue3UiState(page);
      check(
        afterPhotoTap.photoFormatOpen === false &&
          afterPhotoTap.saveFallbackOpen === false &&
          afterPhotoTap.shareCalls === 0 &&
          afterPhotoTap.mode === 'normal' &&
          afterPhotoTap.loading.visible === true &&
          issue3ButtonsLocked(afterPhotoTap),
        '21A: касание «В Фото» во время загрузки — no-op: выбор формата и запасное окно не открываются, меню «Поделиться» не вызывается',
        {
          photoFormatOpen: afterPhotoTap.photoFormatOpen,
          saveFallbackOpen: afterPhotoTap.saveFallbackOpen,
          shareCalls: afterPhotoTap.shareCalls,
          mode: afterPhotoTap.mode,
          loading: afterPhotoTap.loading.visible,
        },
      );
      const sceneAfterTaps = await sceneShot(page);
      const tapDiff = await diffShots(sceneDuring, sceneAfterTaps);
      check(tapDiff.diffPixels === 0 && tapDiff.maxDiff === 0, '21A: касания по заблокированным кнопкам не меняют кадр ни на пиксель', tapDiff);
      const sceneStillOld = await diffShots(sceneBase, sceneAfterTaps);
      check(sceneStillOld.diffPixels === 0 && sceneStillOld.maxDiff === 0, '21A: в кадре всё ещё старая обрубовка — Давид не показан раньше времени', sceneStillOld);

      // Отпускаем гейт: Давид догружается.
      gate.release();
      await waitSubjectSettled(page);
      const afterLoad = await issue3UiState(page);
      check(
        afterLoad.loading.hidden === true && afterLoad.loading.visible === false,
        '21A: после загрузки Давида надпись «Загружаем модель…» скрыта',
        afterLoad.loading,
      );
      check(
        issue3ButtonsReady(afterLoad),
        '21A: после готовности Давида кнопки снова активны: disabled снят, aria-disabled="false"',
        { drawingStart: afterLoad.drawingStart, photoSave: afterLoad.photoSave },
      );
      const sceneDavid = await sceneShot(page, 'issue3-21-david-loaded.png');
      const davidVsBase = await diffShots(sceneBase, sceneDavid);
      check(
        davidVsBase.diffPixels > 30000,
        '21A: после загрузки в кадре Давид — кадр заметно отличается от прежней обрубовки (> 30000 пикселей)',
        { diffPixels: davidVsBase.diffPixels, maxDiff: davidVsBase.maxDiff },
      );
      const stateAfterLoad = await readStateAfterSave(page, 340);
      check(stateAfterLoad.subject === 'david', '21A: в сохранённом состоянии subject=david', { subject: stateAfterLoad.subject });

      // «Для рисования» после загрузки: входит в режим, загрузки нет, в кадре Давид.
      await page.locator('#drawing-start').tap();
      await page.waitForFunction(() => document.getElementById('app').dataset.mode === 'drawing', null, { timeout: 4000 });
      await page.waitForTimeout(280);
      const drawingInfo = await domInfo(page);
      checkDrawingUi(drawingInfo, PORTRAIT, '21A: после загрузки Давида «Для рисования»: ');
      const drawingState = await issue3UiState(page);
      check(
        drawingState.loading.hidden === true && drawingState.loading.visible === false,
        '21A: в режиме рисования надпись «Загружаем модель…» не висит поверх слоя рисования (скрыта)',
        drawingState.loading,
      );
      const sceneInDrawing = await sceneShot(page, 'issue3-21-david-drawing.png');
      const inDrawingVsBase = await diffShots(sceneBase, sceneInDrawing);
      check(
        inDrawingVsBase.diffPixels > 30000,
        '21A: под слоем рисования зафиксирован Давид, а не старая обрубовка (> 30000 пикселей от исходного кадра)',
        { diffPixels: inDrawingVsBase.diffPixels, maxDiff: inDrawingVsBase.maxDiff },
      );
      const inDrawingVsDavid = await diffShots(sceneDavid, sceneInDrawing);
      record(section, 'drawingAfterLoad', {
        mode: drawingInfo.app.mode,
        loadingVisible: drawingState.loading.visible,
        vsBase: inDrawingVsBase.diffPixels,
        vsLoadedDavid: inDrawingVsDavid.diffPixels,
        artifacts: ['issue3-21-david-loaded.png', 'issue3-21-david-drawing.png'],
      });
      check(
        inDrawingVsDavid.diffPixels <= 30000,
        '21A: кадр в режиме рисования остаётся кадром Давида (не подменяется на другую модель)',
        { diffPixels: inDrawingVsDavid.diffPixels, maxDiff: inDrawingVsDavid.maxDiff },
      );

      // Выходим из «Для рисования» и снимаем «В Фото» 1:1 после загрузки.
      await page.locator('#drawing-return').tap();
      await page.waitForFunction(() => document.getElementById('app').dataset.mode === 'normal', null, { timeout: 4000 });
      await page.waitForTimeout(320);
      await installShareStub(page, 'resolve');
      await openPhotoFormat(page);
      const afterExport = await shareViaFormat(page, '1:1', 1);
      const afterPng = pngInfo(afterExport.buffer);
      check(
        afterPng.isPng && afterPng.width === 2360 && afterPng.height === 2360,
        '21A: после загрузки Давида «В Фото» 1:1 отдаёт PNG 2360×2360',
        afterPng,
      );
      fs.writeFileSync(path.join(OUT, 'issue3-21-photo-1x1-david.png'), afterExport.buffer);
      metrics.artifacts['issue3-21-photo-1x1-david.png'] = afterExport.buffer.length;
      const exportVsBase = await diffShots(beforeExport.buffer, afterExport.buffer);
      check(
        exportVsBase.diffPixels > 30000,
        '21A: PNG 1:1 после загрузки — Давид, а не старая обрубовка: попиксельное отличие от эталона до выбора > 30000',
        { diffPixels: exportVsBase.diffPixels, maxDiff: exportVsBase.maxDiff },
      );
      await page.waitForTimeout(180);

      // Запасной путь из ишака: «В Фото» → 1:1 → «Сохранить в «Файлы»» → PNG.
      await installShareStub(page, 'denied');
      await openPhotoFormat(page);
      await choosePhotoFormat(page, '1:1');
      await submitPhotoFormat(page);
      await page.waitForFunction(() => document.querySelector('#save-fallback').open, null, { timeout: 8000 });
      const downloadPromise = page.waitForEvent('download', { timeout: 10000 });
      await page.locator('#save-to-files').tap();
      const download = await downloadPromise;
      const savePath = path.join(OUT, 'issue3-21-photo-1x1-files.png');
      await download.saveAs(savePath);
      const downloaded = fs.readFileSync(savePath);
      metrics.artifacts['issue3-21-photo-1x1-files.png'] = downloaded.length;
      const downloadedPng = pngInfo(downloaded);
      check(
        downloadedPng.isPng &&
          downloadedPng.width === 2360 &&
          downloadedPng.height === 2360 &&
          photoNamePattern.test(download.suggestedFilename()),
        '21A: запасной путь «Файлы» после загрузки получает PNG 1:1 2360×2360 с понятным именем',
        { png: downloadedPng, name: download.suggestedFilename() },
      );
      const downloadedVsOld = await diffShots(beforeExport.buffer, downloaded);
      check(
        downloadedVsOld.diffPixels > 30000,
        '21A: PNG из «Файлов» — Давид, а не старая обрубовка (> 30000 пикселей от эталона до выбора)',
        { diffPixels: downloadedVsOld.diffPixels, maxDiff: downloadedVsOld.maxDiff },
      );
      const downloadedVsShare = await diffShots(afterExport.buffer, downloaded);
      check(
        downloadedVsShare.diffPixels === 0 && downloadedVsShare.maxDiff === 0,
        '21A: PNG из «Файлов» попиксельно совпадает с PNG 1:1 из «В Фото» после загрузки Давида',
        downloadedVsShare,
      );
      await page.waitForTimeout(320);
      const afterFiles = await issue3UiState(page);
      check(
        afterFiles.saveFallbackOpen === false && issue3ButtonsReady(afterFiles),
        '21A: после записи в «Файлы» запасное окно закрыто, «Для рисования» и «В Фото» активны',
        {
          saveFallbackOpen: afterFiles.saveFallbackOpen,
          drawingStart: afterFiles.drawingStart.disabled,
          photoSave: afterFiles.photoSave.disabled,
        },
      );
      const stateAfterExport = await readState(page);
      check(
        stateAfterExport.subject === 'david' && stateAfterExport.zoom === DEFAULT_STATE.zoom && stateAfterExport.yaw === DEFAULT_STATE.yaw,
        '21A: съёмка и запасное сохранение не изменили сцену (subject=david, ракурс и масштаб прежние)',
        { subject: stateAfterExport.subject, zoom: stateAfterExport.zoom, yaw: stateAfterExport.yaw },
      );
      const exportKeepsDavid = await diffShots(sceneDavid, await sceneShot(page));
      check(
        exportKeepsDavid.diffPixels === 0 && exportKeepsDavid.maxDiff === 0,
        '21A: после снимков и записи в «Файлы» 3D-кадр попиксельно тот же Давид',
        exportKeepsDavid,
      );

      record(section, 'davidGate', {
        loading: during.loading,
        locked: {
          drawingStart: { disabled: during.drawingStart.disabled, ariaDisabled: during.drawingStart.ariaDisabled },
          photoSave: { disabled: during.photoSave.disabled, ariaDisabled: during.photoSave.ariaDisabled },
          undoDisabled: during.undoDisabled,
        },
        tapDiff: tapDiff.diffPixels,
        stillOldWhileLoading: stillOld.diffPixels,
        unlocked: {
          drawingStart: { disabled: afterLoad.drawingStart.disabled, ariaDisabled: afterLoad.drawingStart.ariaDisabled },
          photoSave: { disabled: afterLoad.photoSave.disabled, ariaDisabled: afterLoad.photoSave.ariaDisabled },
        },
        davidVsBase: davidVsBase.diffPixels,
        export: {
          before: beforePng,
          after: afterPng,
          diffPixels: exportVsBase.diffPixels,
          maxDiff: exportVsBase.maxDiff,
        },
        files: {
          name: download.suggestedFilename(),
          bytes: downloaded.length,
          png: downloadedPng,
          vsOld: downloadedVsOld.diffPixels,
          vsShare: downloadedVsShare.diffPixels,
        },
        artifacts: [
          'issue3-21-head-structure.png',
          'issue3-21-david-loading.png',
          'issue3-21-david-loaded.png',
          'issue3-21-david-drawing.png',
          'issue3-21-photo-1x1-head-structure.png',
          'issue3-21-photo-1x1-david.png',
          'issue3-21-photo-1x1-files.png',
        ],
      });
    } finally {
      gate.release();
    }
  });

  /* --- Б. Регресс отмены: Undo во время загрузки черепа возвращает Давида и снимает замок --- */
  await withSession({ viewport: PORTRAIT, seed: { ...DEFAULT_STATE, subject: 'david', hasRotated: true } }, async ({ page }) => {
    const start = await domInfo(page);
    check(
      start.app.ready === 'true' && start.app.mode === 'normal' && start.attrs.canvasLabel.includes('Давид'),
      '21Б: старт — готовая сцена с Давидом',
      { app: start.app, label: start.attrs.canvasLabel },
    );
    const sceneDavid = await sceneShot(page, 'issue3-21-undo-david.png');
    const gate = issue3Gate();
    await page.route('**/models/skull.glb', (route) => gate.handler(route));
    try {
      await openModelPanel(page);
      await page.locator('#model-card-skull').tap();
      await issue3WaitHit(gate, 8000, '21Б: запрос models/skull.glb действительно задержан гейтом');
      await page.locator('#model-done').tap();
      await page.waitForFunction(() => document.getElementById('app').dataset.panel === 'closed', null, { timeout: 4000 });
      await page.waitForTimeout(320);

      const during = await issue3UiState(page);
      const stateDuring = await readStateAfterSave(page, 360);
      check(
        during.loading.visible === true && during.loading.text === 'Загружаем модель…',
        '21Б: пока череп грузится, видна надпись «Загружаем модель…»',
        during.loading,
      );
      check(
        issue3ButtonsLocked(during),
        '21Б: при загрузке черепа «Для рисования» и «В Фото» disabled и aria-disabled="true"',
        { drawingStart: during.drawingStart, photoSave: during.photoSave },
      );
      check(
        stateDuring.subject === 'skull' && during.undoDisabled === false && during.canUndo === 'true',
        '21Б: состояние уже skull, «Отменить» доступна для отмены выбора',
        { subject: stateDuring.subject, undoDisabled: during.undoDisabled, canUndo: during.canUndo },
      );
      const loadingSkull = await diffShots(sceneDavid, await sceneShot(page));
      check(
        loadingSkull.diffPixels === 0 && loadingSkull.maxDiff === 0,
        '21Б: пока череп грузится, на экране остаётся Давид (старая модель не подменена)',
        loadingSkull,
      );

      // Undo во время загрузки: выбор отменён, загрузка больше не нужна.
      await page.locator('#undo').tap();
      await page.waitForFunction(() => document.getElementById('loading').hidden === true, null, { timeout: 4000 });
      await page.waitForTimeout(280);
      const afterUndo = await issue3UiState(page);
      const stateAfterUndo = await readStateAfterSave(page, 360);
      check(
        afterUndo.loading.hidden === true && afterUndo.loading.visible === false,
        '21Б: после Undo во время загрузки надпись «Загружаем модель…» скрыта',
        afterUndo.loading,
      );
      check(
        issue3ButtonsReady(afterUndo),
        '21Б: после отмены выбора кнопки снова активны: disabled снят, aria-disabled="false"',
        { drawingStart: afterUndo.drawingStart, photoSave: afterUndo.photoSave },
      );
      check(
        afterUndo.undoDisabled === true && afterUndo.canUndo === 'false' && stateAfterUndo.subject === 'david' && afterUndo.mode === 'normal',
        '21Б: отмена вернула subject=david, история пуста, режим обычный',
        { subject: stateAfterUndo.subject, undoDisabled: afterUndo.undoDisabled, canUndo: afterUndo.canUndo, mode: afterUndo.mode },
      );
      const undoDiff = await diffShots(sceneDavid, await sceneShot(page));
      check(
        undoDiff.diffPixels === 0 && undoDiff.maxDiff === 0,
        '21Б: после отмены кадр попиксельно равен прежнему Давиду',
        undoDiff,
      );

      // Отпускаем гейт: поздно пришедший череп должен быть отброшен.
      gate.release();
      await page.waitForTimeout(1800);
      const afterLate = await issue3UiState(page);
      const stateAfterLate = await readState(page);
      check(
        afterLate.loading.hidden === true &&
          afterLate.loading.visible === false &&
          issue3ButtonsReady(afterLate) &&
          stateAfterLate.subject === 'david' &&
          afterLate.undoDisabled === true,
        '21Б: поздно пришедший череп отброшен — загрузка скрыта, кнопки активны, состояние david, новый шаг истории не появился',
        {
          loading: afterLate.loading,
          drawingStart: afterLate.drawingStart.disabled,
          photoSave: afterLate.photoSave.disabled,
          subject: stateAfterLate.subject,
          undoDisabled: afterLate.undoDisabled,
        },
      );
      const lateDiff = await diffShots(sceneDavid, await sceneShot(page));
      check(
        lateDiff.diffPixels === 0 && lateDiff.maxDiff === 0,
        '21Б: после позднего ответа черепа кадр по-прежнему попиксельно Давид',
        lateDiff,
      );
      // После отмены загрузки «В Фото» снова работает и снимает Давида (не череп).
      await installShareStub(page, 'resolve');
      await openPhotoFormat(page);
      const undoExport = await shareViaFormat(page, '1:1', 1);
      const undoPng = pngInfo(undoExport.buffer);
      check(undoPng.isPng && undoPng.width === 2360 && undoPng.height === 2360, '21Б: после отмены загрузки «В Фото» 1:1 снова доступно и отдаёт PNG 2360×2360', undoPng);

      record(section, 'undoDuringLoading', {
        loadingText: during.loading.text,
        locked: {
          drawingStart: during.drawingStart.disabled,
          photoSave: during.photoSave.disabled,
          undoDisabled: during.undoDisabled,
        },
        afterUndo: {
          loadingHidden: afterUndo.loading.hidden,
          drawingStartDisabled: afterUndo.drawingStart.disabled,
          photoSaveDisabled: afterUndo.photoSave.disabled,
          drawingStartAriaDisabled: afterUndo.drawingStart.ariaDisabled,
          photoSaveAriaDisabled: afterUndo.photoSave.ariaDisabled,
          undoDisabled: afterUndo.undoDisabled,
          subject: stateAfterUndo.subject,
          frameDiffVsDavid: undoDiff.diffPixels,
        },
        afterLateSkull: {
          loadingHidden: afterLate.loading.hidden,
          drawingStartDisabled: afterLate.drawingStart.disabled,
          photoSaveDisabled: afterLate.photoSave.disabled,
          subject: stateAfterLate.subject,
          frameDiffVsDavid: lateDiff.diffPixels,
        },
        shareAfterUndo: undoPng,
        artifacts: ['issue3-21-undo-david.png'],
      });
    } finally {
      gate.release();
    }
  });
}


/**
 * Ишак #6: синхронизация сцены между вкладками через событие `storage`.
 * Один контекст Playwright — как вкладки одного профиля: общий localStorage,
 * но независимые документы и своя копия состояния в памяти у каждой вкладки.
 * Сценарий повторяет ишак: A выбирает «Яблоко» и фон «Бумага»; простаивавшая B
 * узнаёт об этом без перезагрузки (по настоящему событию `storage`), поворачивает
 * модель и сохраняет — при этом яблоко и бумага не затираются; новая вкладка C
 * открывается с яблоком, бумагой и новым ракурсом, а A продолжает показывать
 * яблоко с бумагой (её flush при скрытии не откатывает чужую правку).
 * Дополнительно проверяется, что принятая чужая сцена не добавляет шаг в
 * историю отмены вкладки.
 */
async function sectionTabSync() {
  const section = '20. Синхронизация вкладок (ишак 6)';
  const context = await browser.newContext({
    viewport: PORTRAIT,
    deviceScaleFactor: DPR,
    hasTouch: true,
    isMobile: true,
    acceptDownloads: true,
  });
  const errors = [];
  const watch = (page, name) => {
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(`${name} console.error: ${msg.text()}`);
    });
    page.on('pageerror', (error) => errors.push(`${name} pageerror: ${error.message}`));
    page.on('requestfailed', (request) =>
      errors.push(`${name} requestfailed: ${request.url()} ${request.failure()?.errorText ?? ''}`),
    );
    page.on('response', (response) => {
      if (response.status() >= 400) errors.push(`${name} http ${response.status()}: ${response.url()}`);
    });
  };
  const canvasLabelOf = (page) =>
    page.evaluate(() => document.getElementById('scene').getAttribute('aria-label') || '');
  const modelPressedOf = (page) =>
    page.evaluate(() =>
      [...document.querySelectorAll('#model-panel [data-subject]')]
        .map((card) => card.dataset.subject + ':' + card.getAttribute('aria-pressed'))
        .join('|'),
    );
  try {
    // Две вкладки A и B одного профиля (общий localStorage).
    const pageA = await context.newPage();
    watch(pageA, 'A');
    await pageA.goto(BASE_URL, { waitUntil: 'domcontentloaded' });
    await waitReady(pageA);
    const pageB = await context.newPage();
    watch(pageB, 'B');
    await pageB.goto(BASE_URL, { waitUntil: 'domcontentloaded' });
    await waitReady(pageB);

    const bootA = await canvasLabelOf(pageA);
    const bootB = await canvasLabelOf(pageB);
    check(
      /плоскостн[а-я]* обрубовк[а-я]*/i.test(bootA) && (await modelPressedOf(pageA)).startsWith('head_structure:true'),
      'A стартует с обрубовки (исходная сцена)',
      { label: bootA },
    );
    check(
      /плоскостн[а-я]* обрубовк[а-я]*/i.test(bootB) && (await modelPressedOf(pageB)).startsWith('head_structure:true'),
      'B стартует с обрубовки (та же исходная сцена)',
      { label: bootB },
    );

    // Счётчик настоящих событий `storage` в B до действий A: доказывает, что
    // вкладка узнаёт о чужой записи от браузера, а не через перезагрузку.
    await pageB.evaluate(() => {
      window.__tabSyncEvents = [];
      window.addEventListener('storage', (event) => {
        window.__tabSyncEvents.push({ key: event.key, newValue: typeof event.newValue === 'string' });
      });
    });

    /* --- A: «Яблоко», затем фон «Бумага» (вкладка «Фон» панели «Сцена») --- */
    await pageA.bringToFront();
    await openModelPanel(pageA);
    await pageA.locator('#model-card-apple').tap();
    await waitSubjectSettled(pageA);
    const appleStateA = await readStateAfterSave(pageA, 320);
    assertState(appleStateA, { ...DEFAULT_STATE, subject: 'apple' }, 0.001, 'A: после выбора «Яблока»');
    await openSceneTab(pageA, 'backdrop');
    await tapBackdropCard(pageA, 'paper');
    const paperStateA = await readStateAfterSave(pageA, 320);
    assertState(
      paperStateA,
      { ...DEFAULT_STATE, subject: 'apple', backdrop: { id: 'paper', color: '#ece5d8' }, surface: null },
      0.001,
      'A: после выбора фона «Бумага»',
    );
    const domA = await domInfo(pageA);
    check(
      /яблок[а-я]*/i.test(domA.attrs.canvasLabel) &&
        domA.attrs.modelPressed.includes('apple:true') &&
        domA.attrs.modelAriaLabel.includes('Яблоко') &&
        domA.attrs.modelAriaLabel.includes('Бумага'),
      'A показывает «Яблоко» и фон «Бумага»: подпись холста, выбранная карточка и имя кнопки «Сцена»',
      { label: domA.attrs.canvasLabel, aria: domA.attrs.modelAriaLabel, pressed: domA.attrs.modelPressed },
    );

    /* --- B не перезагружалась и не трогалась: её DOM сам приходит к яблоку --- */
    await pageB.bringToFront();
    let adoptedByStorageEvent = true;
    try {
      await pageB.waitForFunction(
        () => {
          const canvas = document.getElementById('scene');
          const apple = document.getElementById('model-card-apple');
          const loading = document.getElementById('loading');
          return (
            Boolean(canvas && apple && loading) &&
            /яблок/i.test(canvas.getAttribute('aria-label') || '') &&
            apple.getAttribute('aria-pressed') === 'true' &&
            loading.hidden === true
          );
        },
        null,
        { polling: 100, timeout: 15000 },
      );
    } catch {
      adoptedByStorageEvent = false;
    }
    const domB = await domInfo(pageB);
    const eventsB = await pageB.evaluate(() => window.__tabSyncEvents || []);
    check(
      adoptedByStorageEvent,
      'простаивавшая B без перезагрузки показывает «Яблоко» (aria-label холста и aria-pressed карточки) и завершила загрузку модели',
      { label: domB.attrs.canvasLabel, pressed: domB.attrs.modelPressed, events: eventsB },
    );
    check(
      eventsB.some((event) => event.key === KEY && event.newValue === true),
      'B получила настоящие события storage по ключу сцены от браузера',
      eventsB,
    );
    check(
      domB.attrs.modelAriaLabel.includes('Яблоко') && domB.attrs.modelAriaLabel.includes('Бумага'),
      'B после синхронизации сообщает «Яблоко» и фон «Бумага» в имени кнопки «Сцена»',
      { aria: domB.attrs.modelAriaLabel },
    );
    check(
      domB.attrs.undoDisabled === true && domB.app.canUndo === 'false',
      'принятая из другой вкладки сцена не стала шагом истории отмены B',
      { undoDisabled: domB.attrs.undoDisabled, canUndo: domB.app.canUndo },
    );

    /* --- B: лёгкий поворот модели; сохранение не затирает яблоко и бумагу --- */
    await waitSubjectSettled(pageB);
    await touchDrag(pageB, { x: 410, y: 440 }, { x: 550, y: 470 }, { steps: 12, hold: 14 });
    const savedByB = await readStateAfterSave(pageB, 420);
    const expectedYaw = 26 + 140 * 0.32;
    const expectedPitch = -3 + 30 * 0.3;
    check(
      savedByB !== null && savedByB.yaw > 26 + 20 && savedByB.yaw < 26 + 80,
      'B: поворот пальцем действительно изменил yaw',
      { yaw: savedByB?.yaw, expectedYaw },
    );
    assertState(
      savedByB,
      {
        ...DEFAULT_STATE,
        yaw: expectedYaw,
        pitch: expectedPitch,
        subject: 'apple',
        backdrop: { id: 'paper', color: '#ece5d8' },
        surface: null,
        hasRotated: true,
      },
      0.6,
      'B: после поворота в localStorage',
    );
    check(
      savedByB.subject === 'apple' && savedByB.backdrop?.id === 'paper' && savedByB.backdrop?.color === '#ece5d8',
      'устаревшая вкладка B не вернула обрубовку без фона: в localStorage остались apple и бумага',
      { subject: savedByB.subject, backdrop: savedByB.backdrop },
    );
    const domBAfterRotate = await domInfo(pageB);
    check(
      /яблок[а-я]*/i.test(domBAfterRotate.attrs.canvasLabel) &&
        domBAfterRotate.attrs.modelPressed.includes('apple:true') &&
        domBAfterRotate.attrs.modelAriaLabel.includes('Бумага') &&
        domBAfterRotate.attrs.hintAriaHidden === 'true' &&
        domBAfterRotate.app.canUndo === 'true',
      'B после поворота остаётся с «Яблоком» и «Бумагой»; поворот — шаг её истории, подсказка скрыта',
      {
        label: domBAfterRotate.attrs.canvasLabel,
        aria: domBAfterRotate.attrs.modelAriaLabel,
        hint: domBAfterRotate.attrs.hintAriaHidden,
        canUndo: domBAfterRotate.app.canUndo,
      },
    );

    /* --- A (скрытая, не тронутая): приняла поворот B и не откатывает его --- */
    await pageA.waitForTimeout(220);
    const domAAfterB = await domInfo(pageA);
    check(
      /яблок[а-я]*/i.test(domAAfterB.attrs.canvasLabel) &&
        domAAfterB.attrs.modelPressed.includes('apple:true') &&
        domAAfterB.attrs.modelAriaLabel.includes('Бумага'),
      'A после сохранения из B по-прежнему показывает «Яблоко» и «Бумагу»',
      { label: domAAfterB.attrs.canvasLabel, aria: domAAfterB.attrs.modelAriaLabel },
    );

    /* --- Новая вкладка C того же профиля открывается с актуальной сценой --- */
    const pageC = await context.newPage();
    watch(pageC, 'C');
    await pageC.goto(BASE_URL, { waitUntil: 'domcontentloaded' });
    await waitReady(pageC);
    const bootC = await domInfo(pageC);
    const savedC = await readState(pageC);
    assertState(savedC, savedByB, 0.001, 'C: снимок в localStorage после открытия');
    check(
      /яблок[а-я]*/i.test(bootC.attrs.canvasLabel) &&
        bootC.attrs.modelPressed.includes('apple:true') &&
        bootC.attrs.modelAriaLabel.includes('Яблоко') &&
        bootC.attrs.modelAriaLabel.includes('Бумага'),
      'новая вкладка C открылась с «Яблоком» и фоном «Бумага», а не с обрубовкой без фона',
      { label: bootC.attrs.canvasLabel, aria: bootC.attrs.modelAriaLabel, pressed: bootC.attrs.modelPressed },
    );
    check(
      near(savedC.yaw, expectedYaw, 0.6) && near(savedC.pitch, expectedPitch, 0.6) && savedC.hasRotated === true,
      'вкладка C получила новый ракурс поворота из сохранения B',
      { yaw: savedC.yaw, pitch: savedC.pitch, expectedYaw, expectedPitch },
    );

    /* --- Итог: скрытие A/B при открытии C не затёрло сохранённое --- */
    await pageA.waitForTimeout(360);
    const finalState = await readState(pageA);
    const finalDomA = await domInfo(pageA);
    check(
      finalState !== null &&
        finalState.subject === 'apple' &&
        finalState.backdrop?.id === 'paper' &&
        finalState.backdrop?.color === '#ece5d8' &&
        near(finalState.yaw, expectedYaw, 0.6),
      'после действий B и открытия C в localStorage по-прежнему яблоко, бумага и новый ракурс',
      { subject: finalState?.subject, backdrop: finalState?.backdrop, yaw: finalState?.yaw },
    );
    check(
      /яблок[а-я]*/i.test(finalDomA.attrs.canvasLabel) &&
        finalDomA.attrs.modelPressed.includes('apple:true') &&
        finalDomA.attrs.modelAriaLabel.includes('Яблоко') &&
        finalDomA.attrs.modelAriaLabel.includes('Бумага'),
      'A после действий B и открытия C по-прежнему показывает «Яблоко» и «Бумагу»',
      { label: finalDomA.attrs.canvasLabel, aria: finalDomA.attrs.modelAriaLabel },
    );
    check(errors.length === 0, 'в консоли и сети нет ошибок ни у одной из вкладок A/B/C', { errors });
    record(section, 'result', {
      savedByA: { subject: paperStateA.subject, backdrop: paperStateA.backdrop },
      storageEventsInB: eventsB,
      savedByB: {
        yaw: savedByB.yaw,
        pitch: savedByB.pitch,
        subject: savedByB.subject,
        backdrop: savedByB.backdrop,
        surface: savedByB.surface,
      },
      cBoot: { yaw: savedC.yaw, pitch: savedC.pitch, subject: savedC.subject, backdrop: savedC.backdrop },
      finalState: { yaw: finalState.yaw, subject: finalState.subject, backdrop: finalState.backdrop },
    });
    log(
      section,
      `A: apple+paper → B (${eventsB.length} событий storage) повернула до yaw=${round(savedByB.yaw)}; C открылась с yaw=${round(savedC.yaw)}; A показывает «Яблоко»`,
    );
  } finally {
    await context.close();
  }
}

/* ------------------------------------------------------------------ */
/* 22. Режим «Анализ» (этап 22)                                         */
/* ------------------------------------------------------------------ */

const ANALYSIS_SECTION = '22. Режим «Анализ»: 7 отображений, граница, прищур, зеркало';
const ANALYSIS_MODE_IDS = ['original', 'bw', 'tones2', 'tones3', 'tones5', 'tones7', 'tones9'];
const ANALYSIS_MODE_TEXT = {
  original: 'Оригинал',
  bw: 'Ч/Б',
  tones2: '2 тона',
  tones3: '3 тона',
  tones5: '5 тонов',
  tones7: '7 тонов',
  tones9: '9 тонов',
};
const ANALYSIS_TONE_COUNTS = { tones2: 2, tones3: 3, tones5: 5, tones7: 7, tones9: 9 };

/** Снимок для сеанса «Анализа»: та же сцена, что DEFAULT_STATE, плюс настройки. */
function analysisSeed(analysis = {}, extra = {}) {
  return {
    ...DEFAULT_STATE,
    hasRotated: true,
    ...extra,
    analysis: { ...DEFAULT_ANALYSIS, ...analysis },
  };
}

/** N равносторонних ступеней от чёрного к белому — как k·255/(N−1). */
function tonePalette(count) {
  return Array.from({ length: count }, (_, index) => (index * 255) / (count - 1));
}

/**
 * Сводит гистограмму яркости (0…255) к палитре из N ступеней: near — сколько
 * пикселей лежит в пределах ±1 от ступени (127/128 — округление 127.5),
 * stray — вне палитры, tonesPresent — сколько ступеней реально присутствуют
 * (не меньше 100 пикселей).
 */
function tonePaletteStats(hist, count) {
  const palette = tonePalette(count);
  let total = 0;
  let near = 0;
  let stray = 0;
  const toneCounts = new Array(count).fill(0);
  for (let luma = 0; luma < hist.length; luma += 1) {
    const pixels = hist[luma];
    if (!pixels) continue;
    total += pixels;
    let best = -1;
    let bestDistance = Infinity;
    for (let index = 0; index < palette.length; index += 1) {
      const distance = Math.abs(luma - palette[index]);
      if (distance < bestDistance) {
        bestDistance = distance;
        best = index;
      }
    }
    if (bestDistance <= 1) {
      near += pixels;
      toneCounts[best] += pixels;
    } else {
      stray += pixels;
    }
  }
  return {
    palette: palette.map((value) => +value.toFixed(2)),
    total,
    near,
    stray,
    nearFraction: total ? +(near / total).toFixed(4) : 0,
    tonesPresent: toneCounts.filter((value) => value >= 100).length,
    toneCounts,
  };
}

function histogramDistinct(hist, minPixels = 1) {
  return hist.filter((value) => value >= minPixels).length;
}

/** Состояние панели «Анализ» и её элементов (для проверок UI и раскладок). */
async function analysisInfo(page) {
  return page.evaluate(() => {
    const q = (selector) => document.querySelector(selector);
    const app = q('#app');
    const panel = q('#analysis-panel');
    const visible = (element) => {
      if (!element) return false;
      const r = element.getBoundingClientRect();
      const st = getComputedStyle(element);
      return (
        r.width > 0 &&
        r.height > 0 &&
        st.display !== 'none' &&
        st.visibility !== 'hidden' &&
        Number(st.opacity) > 0.05 &&
        !element.closest('[hidden]')
      );
    };
    const rect = (element) => {
      if (!element) return null;
      const r = element.getBoundingClientRect();
      return {
        x: +r.x.toFixed(2),
        y: +r.y.toFixed(2),
        width: +r.width.toFixed(2),
        height: +r.height.toFixed(2),
        left: +r.left.toFixed(2),
        right: +r.right.toFixed(2),
        top: +r.top.toFixed(2),
        bottom: +r.bottom.toFixed(2),
      };
    };
    const fits = (element) => {
      const range = document.createRange();
      range.selectNodeContents(element);
      const tr = range.getBoundingClientRect();
      const br = element.getBoundingClientRect();
      return (
        tr.width > 0 &&
        tr.height > 0 &&
        tr.left >= br.left - 0.6 &&
        tr.right <= br.right + 0.6 &&
        tr.top >= br.top - 0.6 &&
        tr.bottom <= br.bottom + 0.6
      );
    };
    const trigger = q('#analysis-trigger');
    const threshold = q('#analysis-threshold');
    const squint = q('#analysis-squint');
    const thresholdWrap = panel.querySelector('[data-analysis-control="threshold"]');
    const modeButtons = [...panel.querySelectorAll('[data-analysis-mode]')].map((button) => ({
      id: button.dataset.analysisMode,
      text: button.innerText.trim(),
      pressed: button.getAttribute('aria-pressed'),
      active: button.classList.contains('is-active'),
      visible: visible(button),
      rect: rect(button),
      labelFits: fits(button),
      overflow: button.scrollWidth > button.clientWidth + 1 || button.scrollHeight > button.clientHeight + 1,
    }));
    const buttonInfo = (selector) => {
      const button = q(selector);
      return {
        text: button.innerText.trim().replace(/\s+/g, ' '),
        visible: visible(button),
        rect: rect(button),
        labelFits: fits(button),
        overflow: button.scrollWidth > button.clientWidth + 1 || button.scrollHeight > button.clientHeight + 1,
      };
    };
    const mirrorButton = buttonInfo('#analysis-mirror');
    mirrorButton.pressed = q('#analysis-mirror').getAttribute('aria-pressed');
    return {
      app: {
        ready: app.dataset.ready,
        panel: app.dataset.panel,
        panelKind: app.dataset.panelKind,
        canUndo: app.dataset.canUndo,
        layout: app.dataset.layout,
        phone: app.dataset.phone,
        textScale: app.dataset.textScale,
        mode: app.dataset.mode,
      },
      trigger: {
        hidden: trigger.hidden,
        expanded: trigger.getAttribute('aria-expanded'),
        controls: trigger.getAttribute('aria-controls'),
        label: trigger.getAttribute('aria-label'),
        text: trigger.innerText.trim(),
        visible: visible(trigger),
        rect: rect(trigger),
      },
      panel: {
        hidden: panel.hidden,
        role: panel.getAttribute('role'),
        modal: panel.getAttribute('aria-modal'),
        labelledby: panel.getAttribute('aria-labelledby'),
        label: q(`#${panel.getAttribute('aria-labelledby')}`)?.textContent.trim() ?? null,
        title: q('#analysis-title')?.textContent.trim() ?? null,
        visible: visible(panel),
        rect: rect(panel),
        scrollH: panel.scrollHeight,
        clientH: panel.clientHeight,
        scrollW: panel.scrollWidth,
        clientW: panel.clientWidth,
        overflowY: panel.scrollHeight > panel.clientHeight + 1,
        overflowX: panel.scrollWidth > panel.clientWidth + 1,
        inViewport:
          rect(panel).left >= -0.5 &&
          rect(panel).top >= -0.5 &&
          rect(panel).right <= innerWidth + 0.5 &&
          rect(panel).bottom <= innerHeight + 0.5,
        analysisMode: panel.dataset.analysisMode,
        resetState: panel.dataset.analysisReset,
      },
      modes: modeButtons,
      modesStrip: (() => {
        const strip = q('#analysis-modes');
        return {
          role: strip.getAttribute('role'),
          label: strip.getAttribute('aria-label'),
          scrollW: strip.scrollWidth,
          clientW: strip.clientWidth,
          scrollable: strip.scrollWidth > strip.clientWidth + 1,
          overflowX: getComputedStyle(strip).overflowX,
        };
      })(),
      threshold: {
        wrapHidden: thresholdWrap.hidden,
        wrapVisible: visible(thresholdWrap),
        visible: visible(threshold),
        value: threshold.value,
        valueText: threshold.getAttribute('aria-valuetext'),
        valueOutput: q('#analysis-threshold-value').textContent.trim(),
        label: q('label[for="analysis-threshold"]').innerText.replace(/\s+/g, ' ').trim(),
        ariaLabel: threshold.getAttribute('aria-label'),
        min: threshold.min,
        max: threshold.max,
        step: threshold.step,
        rect: rect(threshold),
      },
      squint: {
        visible: visible(squint),
        value: squint.value,
        valueText: squint.getAttribute('aria-valuetext'),
        valueOutput: q('#analysis-squint-value').textContent.trim(),
        label: q('label[for="analysis-squint"]').innerText.replace(/\s+/g, ' ').trim(),
        min: squint.min,
        max: squint.max,
        step: squint.step,
        rect: rect(squint),
      },
      mirror: mirrorButton,
      reset: buttonInfo('#analysis-reset'),
      done: buttonInfo('#analysis-done'),
      focus: document.activeElement
        ? document.activeElement.id ||
          (document.activeElement.dataset && document.activeElement.dataset.analysisMode
            ? `mode:${document.activeElement.dataset.analysisMode}`
            : document.activeElement.tagName)
        : null,
      live: q('#sr-status').textContent.trim(),
    };
  });
}

async function analysisOpen(page, { tap = false } = {}) {
  if (tap) await page.locator('#analysis-trigger').tap();
  else await page.locator('#analysis-trigger').click();
  await page.waitForFunction(
    () => {
      const app = document.getElementById('app');
      return app.dataset.panelKind === 'analysis' && app.dataset.panel === 'open';
    },
    null,
    { timeout: 5000 },
  );
  // Анимация panel-in (0.18 с) стартует с opacity:0 и сдвига до 8 px; при
  // загруженном headless-браузере кадры анимации могут прийти позже таймера.
  // Ждём фактическую непрозрачность, а не время.
  await page.waitForFunction(
    () => {
      const target = document.getElementById('analysis-panel');
      return target !== null && Number(getComputedStyle(target).opacity) > 0.95;
    },
    null,
    { timeout: 5000 },
  );
  await page.waitForTimeout(320);
}

async function analysisChoose(page, mode, { tap = false } = {}) {
  const locator = page.locator(`[data-analysis-mode="${mode}"]`);
  if (tap) await locator.tap();
  else await locator.click();
  await page.waitForTimeout(380);
}

/** Программно ставит значение ползунка (input + change) — без жеста истории. */
async function analysisRange(page, id, value) {
  await page.evaluate(
    ({ id: target, value: next }) => {
      const input = document.getElementById(target);
      input.value = String(next);
      input.dispatchEvent(new Event('input', { bubbles: true }));
      input.dispatchEvent(new Event('change', { bubbles: true }));
    },
    { id, value },
  );
  await page.waitForTimeout(320);
}

/** Перетаскивание ползунка мышью (desktop) или пальцем (touch, через CDP). */
async function analysisDragSlider(page, selector, fromFraction, toFraction, { touch = false, steps = 14 } = {}) {
  const box = await page.locator(selector).boundingBox();
  if (!box) throw new Error(`Не найден ползунок ${selector}`);
  const y = box.y + box.height / 2;
  const x0 = box.x + box.width * fromFraction;
  const x1 = box.x + box.width * toFraction;
  if (touch) {
    await touchDrag(page, { x: x0, y }, { x: x1, y }, { steps });
  } else {
    await page.mouse.move(x0, y);
    await page.mouse.down();
    for (let i = 1; i <= steps; i += 1) {
      await page.mouse.move(x0 + ((x1 - x0) * i) / steps, y);
      await page.waitForTimeout(12);
    }
    await page.mouse.up();
  }
  await page.waitForTimeout(360);
}

/** Куда ведёт Tab из панели: id элемента или mode:<режим> у кнопок без id. */
async function analysisTabOrder(page, count) {
  const order = [];
  for (let i = 0; i < count; i += 1) {
    await page.keyboard.press('Tab');
    await page.waitForTimeout(25);
    order.push(
      await page.evaluate(() => {
        const active = document.activeElement;
        if (!active) return '';
        return (
          active.id ||
          (active.dataset && active.dataset.analysisMode
            ? `mode:${active.dataset.analysisMode}`
            : active.tagName)
        );
      }),
    );
  }
  return order;
}

/** Цвета подписей панели для проверки контраста на тёмном фоне (25, 28, 33). */
async function analysisColors(page) {
  return page.evaluate(() => {
    const selectors = [
      ['#analysis-title', 'заголовок «Анализ»'],
      ['.analysis-mode[aria-pressed="false"]', 'невыбранный режим'],
      ['.analysis-mode[aria-pressed="true"]', 'выбранный режим'],
      ['.analysis-slider .height-label', 'подпись ползунка'],
      ['.analysis-slider .height-ends', 'подписи концов ползунка'],
      ['.analysis-actions .analysis-action span', 'подпись кнопки действия'],
    ];
    const out = [];
    for (const [selector, name] of selectors) {
      const element = [...document.querySelectorAll(selector)].find(
        (candidate) =>
          candidate.getClientRects().length > 0 &&
          Number(getComputedStyle(candidate).opacity) > 0.5 &&
          candidate.offsetParent !== null,
      );
      if (!element) continue;
      out.push({ name, color: getComputedStyle(element).color, bg: 'rgb(25, 28, 33)' });
    }
    return out;
  });
}

/**
 * Экспорт «В Фото» 1:1 в профиле компьютера: прямое скачивание + чтение файла.
 * Вид «С тоном» применяет текущие настройки анализа (в «Оригинале» — как чистый).
 */
async function analysisExportPhoto(page, tag) {
  await page.locator('#photo-save').click();
  await page.waitForFunction(() => document.querySelector('#photo-format').open, null, { timeout: 5000 });
  await page.waitForTimeout(90);
  const exported = await downloadViaFormat(page, '1:1', 'tonal');
  await waitNoticeShown(page);
  await page.waitForTimeout(80);
  const name = `stage22-analysis-photo-${tag}.png`;
  fs.writeFileSync(path.join(OUT, name), exported.buffer);
  metrics.artifacts[name] = exported.buffer.length;
  return exported;
}

async function sectionAnalysis() {
  const section = ANALYSIS_SECTION;

  /* --- A. Компьютер (плотность 2×, MSAA): пиксельная семантика всех режимов --- */
  await withSession({ viewport: PORTRAIT, seed: analysisSeed(), desktop: true }, async ({ page }) => {
    const base = await sceneShot(page, 'stage22-analysis-scene-base.png');
    const baseStats = await analysisStats(base);
    check(
      baseStats.interior > 200000 && baseStats.colored === baseStats.interior && baseStats.chromaMax >= 8,
      '22A: исходный кадр — цветная сцена с большим непрозрачным ядром',
      { interior: baseStats.interior, colored: baseStats.colored, chromaMax: baseStats.chromaMax },
    );
    const closed = await analysisInfo(page);
    check(
      closed.panel.hidden &&
        !closed.panel.visible &&
        closed.trigger.expanded === 'false' &&
        closed.trigger.controls === 'analysis-panel' &&
        closed.trigger.visible &&
        closed.trigger.label.includes('Анализ'),
      '22A: до нажатия панель «Анализ» скрыта; кнопка видна, подписана, aria-controls="analysis-panel", aria-expanded="false"',
      { trigger: closed.trigger, panel: closed.panel.hidden },
    );
    check(
      closed.panel.role === 'dialog' &&
        closed.panel.modal === 'false' &&
        closed.panel.labelledby === 'analysis-title' &&
        closed.panel.label === 'Анализ',
      '22A: панель — dialog с aria-labelledby="analysis-title" («Анализ») и aria-modal="false"',
      { role: closed.panel.role, modal: closed.panel.modal, label: closed.panel.label },
    );

    await analysisOpen(page);
    const opened = await analysisInfo(page);
    check(
      opened.app.panel === 'open' &&
        opened.app.panelKind === 'analysis' &&
        opened.panel.visible &&
        !opened.panel.hidden &&
        opened.trigger.expanded === 'true',
      '22A: нажатие «Анализ» открывает панель: data-panel="open", data-panel-kind="analysis", aria-expanded="true"',
      { app: opened.app, expanded: opened.trigger.expanded },
    );
    check(opened.focus === 'analysis-panel', '22A: фокус перенесён на панель «Анализ»', { focus: opened.focus });
    check(
      opened.modes.length === 7 &&
        opened.modes.map((mode) => mode.id).join(',') === ANALYSIS_MODE_IDS.join(',') &&
        opened.modes.every((mode, index) => mode.text === ANALYSIS_MODE_TEXT[ANALYSIS_MODE_IDS[index]] && mode.visible && mode.labelFits && !mode.overflow),
      '22A: в панели ровно 7 режимов в порядке Оригинал, Ч/Б, 2/3/5/7/9 тонов; подписи целы',
      { modes: opened.modes.map((mode) => ({ id: mode.id, text: mode.text, fits: mode.labelFits })) },
    );
    check(
      opened.modes.filter((mode) => mode.pressed === 'true').map((mode) => mode.id).join(',') === 'original' &&
        opened.modes[0].active &&
        opened.modesStrip.role === 'group' &&
        opened.modesStrip.label === 'Режим отображения',
      '22A: при открытии выбран «Оригинал» (aria-pressed="true" только у него); группа режимов подписана',
      { pressed: opened.modes.filter((mode) => mode.pressed === 'true').map((mode) => mode.id), strip: opened.modesStrip },
    );
    check(
      opened.threshold.wrapHidden &&
        !opened.threshold.visible &&
        opened.squint.visible &&
        opened.squint.value === '0' &&
        opened.squint.valueOutput === '0%' &&
        opened.squint.label === 'Прищур' &&
        opened.mirror.pressed === 'false' &&
        opened.reset.text === 'Сбросить' &&
        opened.panel.resetState === 'already' &&
        opened.done.text === 'Готово',
      '22A: исходное состояние панели: «Граница…» скрыта (она только для «2 тонов»), «Прищур» 0%, «Зеркало» выключено, «Сбросить» доступна в исходном состоянии',
      { thresholdHidden: opened.threshold.wrapHidden, squint: opened.squint.value, mirror: opened.mirror.pressed, resetState: opened.panel.resetState },
    );
    check(
      opened.modes.every((mode) => mode.rect.width >= 44 && mode.rect.height >= 44) &&
        [opened.done, opened.mirror, opened.reset].every((button) => button.rect.width >= 44 && button.rect.height >= 44) &&
        opened.squint.rect.height >= 44,
      '22A: все цели панели (7 режимов, «Готово», «Зеркало», «Сбросить», ползунок) — не меньше 44×44 CSS px',
      {
        modes: opened.modes.map((mode) => [mode.id, mode.rect.width, mode.rect.height]),
        done: opened.done.rect,
        mirror: opened.mirror.rect,
        reset: opened.reset.rect,
        squint: opened.squint.rect,
      },
    );
    check(
      !opened.panel.overflowX && !opened.panel.overflowY && opened.panel.inViewport,
      '22A: панель целиком на экране 820×1180, без внутренней прокрутки и обрезаний',
      opened.panel,
    );
    await fullShot(page, 'stage22-analysis-open-820x1180.png');

    /* --- Ч/Б --- */
    await analysisChoose(page, 'bw');
    const bwInfo = await analysisInfo(page);
    const bwShot = await sceneShot(page, 'stage22-analysis-mode-bw.png');
    const bw = await analysisStats(bwShot);
    check(
      bwInfo.modes.find((mode) => mode.id === 'bw').pressed === 'true' &&
        bwInfo.modes.filter((mode) => mode.pressed === 'true').length === 1 &&
        bwInfo.panel.analysisMode === 'bw',
      '22A: «Ч/Б» — выбран ровно один режим, aria-pressed только у «Ч/Б»',
      { pressed: bwInfo.modes.filter((mode) => mode.pressed === 'true').map((mode) => mode.id) },
    );
    check(
      bw.colored === 0 &&
        bw.chromaMax === 0 &&
        bw.interior === baseStats.interior &&
        Math.abs(bw.mean - baseStats.mean) < 1.5,
      '22A: «Ч/Б» — каждый непрозрачный пиксель строго серый (R=G=B), яркость кадра сохранена',
      { colored: bw.colored, chromaMax: bw.chromaMax, mean: bw.mean, baseMean: baseStats.mean, interior: bw.interior },
    );
    const savedBw = await readStateAfterSave(page, 320);
    check(
      savedBw.version === 8 &&
        savedBw.analysis.mode === 'bw' &&
        savedBw.analysis.threshold === 50 &&
        savedBw.analysis.squint === 0 &&
        savedBw.analysis.mirrored === false,
      '22A: выбранный режим сохранён в localStorage (version 8, analysis.mode="bw")',
      { analysis: savedBw.analysis, version: savedBw.version },
    );

    /* --- 2 тона: ползунок границы, ровно 2 уровня, включительная граница --- */
    await analysisChoose(page, 'tones2');
    const t2Info = await analysisInfo(page);
    check(
      !t2Info.threshold.wrapHidden &&
        t2Info.threshold.visible &&
        t2Info.threshold.label === 'Граница света и тени' &&
        t2Info.threshold.ariaLabel === 'Граница света и тени' &&
        t2Info.threshold.value === '50' &&
        t2Info.threshold.valueOutput === '50%' &&
        t2Info.threshold.valueText === '50%' &&
        t2Info.threshold.min === '0' &&
        t2Info.threshold.max === '100' &&
        t2Info.threshold.step === '1' &&
        t2Info.threshold.rect.height >= 44,
      '22A: в «2 тона» появляется ползунок «Граница света и тени» (0–100, шаг 1, старт 50%, подпись и aria-label целы)',
      { threshold: t2Info.threshold },
    );
    const t2Shot = await sceneShot(page, 'stage22-analysis-mode-tones2.png');
    const t2 = await analysisStats(t2Shot);
    const t2Bins = t2.hist.map((count, luma) => [luma, count]).filter(([, count]) => count > 0);
    check(
      t2Bins.length === 2 &&
        t2Bins[0][0] === 0 &&
        t2Bins[1][0] === 255 &&
        t2Bins[0][1] > 20000 &&
        t2Bins[1][1] > 20000 &&
        t2.interior === baseStats.interior,
      '22A: «2 тона» — среди непрозрачных пикселей ровно два уровня яркости: 0 и 255',
      { tones: t2Bins, interior: t2.interior },
    );
    const boundary = await analysisBoundary(bwShot, t2Shot);
    check(
      boundary.mismatch === 0 &&
        boundary.bw127 > 0 &&
        boundary.bw128 > 0 &&
        boundary.white > 0 &&
        boundary.black > 0,
      '22A: граница 50% включительно белая: белый ровно там, где светлота «Ч/Б» ≥ 128/255 (0.50196 ≥ 0.5); пиксели яркости 127 и 128 существуют',
      boundary,
    );
    await analysisRange(page, 'analysis-threshold', 40);
    const t40 = await analysisStats(await sceneShot(page));
    await analysisRange(page, 'analysis-threshold', 60);
    const t60 = await analysisStats(await sceneShot(page));
    check(
      t40.hist[255] > t2.hist[255] &&
        t2.hist[255] > t60.hist[255] &&
        histogramDistinct(t40.hist) === 2 &&
        histogramDistinct(t60.hist) === 2,
      '22A: ползунок границы меняет кадр монотонно: белых пикселей при 40% больше, чем при 50%, при 60% — меньше',
      { white40: t40.hist[255], white50: t2.hist[255], white60: t60.hist[255] },
    );
    const state60 = await readStateAfterSave(page, 320);
    const info60 = await analysisInfo(page);
    check(
      state60.analysis.threshold === 60 &&
        state60.analysis.mode === 'tones2' &&
        info60.threshold.value === '60' &&
        info60.threshold.valueOutput === '60%' &&
        info60.threshold.valueText === '60%',
      '22A: значение границы 60% сохранено и показано в подписи ползунка',
      { analysis: state60.analysis, value: info60.threshold.value, output: info60.threshold.valueOutput },
    );
    await analysisRange(page, 'analysis-threshold', 0);
    const t0 = await analysisStats(await sceneShot(page));
    check(
      t0.hist[255] === t0.interior && t0.interior === baseStats.interior,
      '22A: при границе 0% весь непрозрачный кадр белый (уровень ≥ 0 включительно)',
      { white: t0.hist[255], interior: t0.interior },
    );
    await analysisRange(page, 'analysis-threshold', 50);

    /* --- Оригинал --- */
    await analysisChoose(page, 'original');
    const originalAgain = await sceneShot(page);
    const origDiff = await diffShots(base, originalAgain);
    check(
      origDiff.diffPixels === 0 && origDiff.maxDiff === 0,
      '22A: возврат в «Оригинал» (без прищура и зеркала) даёт попиксельно исходный кадр',
      origDiff,
    );

    /* --- Зеркало --- */
    await page.locator('#analysis-mirror').click();
    await page.waitForTimeout(420);
    const mirInfo = await analysisInfo(page);
    const mirShot = await sceneShot(page, 'stage22-analysis-mode-mirror.png');
    const mirrored = await analysisMirrorDiff(base, mirShot);
    check(mirInfo.mirror.pressed === 'true', '22A: «Зеркало» получило aria-pressed="true"', { pressed: mirInfo.mirror.pressed });
    check(
      mirrored.interior === baseStats.interior &&
        mirrored.meanChannel < 1 &&
        mirrored.over8 / mirrored.interior < 0.01 &&
        mirrored.changedFraction > 0.5,
      '22A: «Зеркало» — кадр совпадает с горизонтально отражённым исходным (среднее отличие ≤1/255, сильнее 8/255 — менее 1% пикселей: дизеринг и MSAA-края)',
      mirrored,
    );
    const unmirrored = await diffShots(base, mirShot);
    check(
      unmirrored.diffPixels > 100000,
      '22A: зеркальный кадр действительно отличается от незеркального (> 100 000 пикселей)',
      { diffPixels: unmirrored.diffPixels },
    );
    await page.locator('#analysis-mirror').click();
    await page.waitForTimeout(360);
    const mirrorOff = await analysisInfo(page);
    const offDiff = await diffShots(base, await sceneShot(page));
    check(
      mirrorOff.mirror.pressed === 'false' && offDiff.diffPixels === 0 && offDiff.maxDiff === 0,
      '22A: выключение «Зеркала» возвращает попиксельно исходный кадр',
      { pressed: mirrorOff.mirror.pressed, diff: offDiff },
    );

    /* --- Прищур: разброс яркости падает, силуэт и альфа сохраняются --- */
    await analysisRange(page, 'analysis-squint', 60);
    const squintInfo = await analysisInfo(page);
    const squintShot = await sceneShot(page, 'stage22-analysis-mode-squint60.png');
    const squinted = await analysisStats(squintShot);
    check(
      squintInfo.squint.value === '60' &&
        squintInfo.squint.valueOutput === '60%' &&
        squintInfo.squint.valueText === '60%',
      '22A: ползунок «Прищур» показывает 60% в значении, выводе и aria-valuetext',
      { value: squintInfo.squint.value, output: squintInfo.squint.valueOutput },
    );
    check(
      squinted.interior === baseStats.interior &&
        squinted.semi === bw.semi &&
        squinted.sd < baseStats.sd * 0.8 &&
        squinted.sd > baseStats.sd * 0.4 &&
        Math.abs(squinted.mean - baseStats.mean) < 12,
      '22A: «Прищур» 60% размывает кадр внутри силуэта: разброс яркости падает (55.8 → ≈38), средняя яркость меняется незначительно (<12/255), число непрозрачных пикселей сохраняется, а альфа совпадает с неразмытым analysis-кадром (силуэт остаётся резким)',
      { sdBefore: baseStats.sd, sdAfter: squinted.sd, meanBefore: baseStats.mean, meanAfter: squinted.mean, interior: squinted.interior, semiBw: bw.semi, semiSquint: squinted.semi },
    );
    await analysisChoose(page, 'bw');
    const bwSquint = await analysisStats(await sceneShot(page, 'stage22-analysis-mode-bw-squint60.png'));
    check(
      bwSquint.chromaMax === 0 &&
        bwSquint.interior === baseStats.interior &&
        bwSquint.sd < bw.sd * 0.8,
      '22A: «Ч/Б» + прищур 60% остаётся строго серым, разброс яркости падает (прищур работает поверх режима)',
      { chromaMax: bwSquint.chromaMax, sd: bwSquint.sd, sdBefore: bw.sd, interior: bwSquint.interior },
    );
    await analysisRange(page, 'analysis-squint', 0);
    await analysisChoose(page, 'original');
    const squintBack = await diffShots(base, await sceneShot(page));
    check(
      squintBack.diffPixels === 0 && squintBack.maxDiff === 0,
      '22A: прищур 0% в «Оригинале» даёт попиксельно исходный кадр',
      squintBack,
    );

    /* --- Сброс --- */
    await analysisChoose(page, 'tones3');
    await analysisRange(page, 'analysis-squint', 33);
    await page.locator('#analysis-mirror').click();
    await page.waitForTimeout(420);
    await page.locator('#analysis-reset').click();
    await page.waitForTimeout(520);
    const resetInfo = await analysisInfo(page);
    const resetShot = await sceneShot(page, 'stage22-analysis-mode-reset.png');
    const resetDiff = await diffShots(base, resetShot);
    check(
      resetInfo.modes.find((mode) => mode.id === 'original').pressed === 'true' &&
        resetInfo.threshold.wrapHidden &&
        resetInfo.squint.value === '0' &&
        resetInfo.mirror.pressed === 'false' &&
        resetInfo.panel.resetState === 'already' &&
        resetInfo.live.includes('Анализ сброшен'),
      '22A: «Сбросить» возвращает «Оригинал», прищур 0, зеркало выключено, ползунок границы скрыт; действие озвучено в #sr-status',
      { squint: resetInfo.squint.value, mirror: resetInfo.mirror.pressed, thresholdHidden: resetInfo.threshold.wrapHidden, live: resetInfo.live },
    );
    check(
      resetDiff.diffPixels === 0 && resetDiff.maxDiff === 0,
      '22A: после «Сбросить» кадр попиксельно равен исходному',
      resetDiff,
    );

    /* --- «Готово», Escape и возврат фокуса --- */
    await page.locator('#analysis-done').click();
    await page.waitForFunction(() => document.getElementById('app').dataset.panel === 'closed', null, { timeout: 4000 });
    await page.waitForTimeout(220);
    const doneInfo = await analysisInfo(page);
    check(
      doneInfo.panel.hidden && doneInfo.trigger.expanded === 'false' && doneInfo.focus === 'analysis-trigger',
      '22A: «Готово» закрывает панель и возвращает фокус на кнопку «Анализ»',
      { focus: doneInfo.focus, hidden: doneInfo.panel.hidden, expanded: doneInfo.trigger.expanded },
    );
    await analysisOpen(page);
    await page.keyboard.press('Escape');
    await page.waitForFunction(() => document.getElementById('app').dataset.panel === 'closed', null, { timeout: 4000 });
    await page.waitForTimeout(200);
    const escInfo = await analysisInfo(page);
    check(
      escInfo.panel.hidden && escInfo.trigger.expanded === 'false' && escInfo.focus === 'analysis-trigger',
      '22A: Escape закрывает панель «Анализ» и возвращает фокус на её кнопку',
      { focus: escInfo.focus, hidden: escInfo.panel.hidden },
    );

    /* --- Порядок фокуса: шесть верхних кнопок и элементы панели --- */
    await page.locator('#undo').focus();
    const topOrder = [];
    for (let i = 0; i < 6; i += 1) {
      topOrder.push(await page.evaluate(() => document.activeElement?.id ?? ''));
      if (i < 5) await page.keyboard.press('Tab');
    }
    check(
      topOrder.join(',') === 'undo,drawing-start,analysis-trigger,model-trigger,photo-save,light-trigger',
      '22A: Tab по шести верхним кнопкам: Отменить → Для рисования → Анализ → Сцена → В Фото → Свет',
      { topOrder },
    );
    await analysisOpen(page);
    await page.locator('#analysis-panel').focus();
    // Этап 23 добавил в шапку панели вкладки «Тон»/«Композиция» (role=tablist,
    // roving tabindex): в порядок Tab входит только активная вкладка «Тон»
    // (analysis-tab-tone), а «Композиция» с tabindex=-1 достигается стрелками.
    // Поэтому после «Готово» появляется analysis-tab-tone, а всего элементов
    // становится на один больше: 12 в «Оригинале» и 13 в «2 тонах».
    const tabOriginal = await analysisTabOrder(page, 12);
    check(
      tabOriginal.join(',') ===
        ['analysis-done', 'analysis-tab-tone', ...ANALYSIS_MODE_IDS.map((mode) => `mode:${mode}`), 'analysis-squint', 'analysis-mirror', 'analysis-reset'].join(','),
      '22A: Tab внутри панели в «Оригинале»: «Готово» → активная вкладка «Тон» → 7 режимов → «Прищур» → «Зеркало» → «Сбросить»',
      { tabOriginal },
    );
    await analysisChoose(page, 'tones2');
    await page.locator('#analysis-panel').focus();
    const tabTones2 = await analysisTabOrder(page, 13);
    check(
      tabTones2.join(',') ===
        ['analysis-done', 'analysis-tab-tone', ...ANALYSIS_MODE_IDS.map((mode) => `mode:${mode}`), 'analysis-threshold', 'analysis-squint', 'analysis-mirror', 'analysis-reset'].join(','),
      '22A: в «2 тонах» после вкладки «Тон» и режимов в порядке Tab появляется «Граница света и тени», затем «Прищур», «Зеркало», «Сбросить»',
      { tabTones2 },
    );
    await page.locator('#analysis-done').click();
    await page.waitForTimeout(220);

    record(section, 'semantics', {
      base: { interior: baseStats.interior, sd: baseStats.sd, mean: baseStats.mean },
      bw: { chromaMax: bw.chromaMax, mean: bw.mean, sd: bw.sd },
      tones2: { bins: t2Bins, boundary, white40: t40.hist[255], white60: t60.hist[255], white0: t0.hist[255] },
      mirror: mirrored,
      squint: { sdBefore: baseStats.sd, sdAfter: squinted.sd, bwSdAfter: bwSquint.sd },
      artifacts: [
        'stage22-analysis-open-820x1180.png',
        'stage22-analysis-scene-base.png',
        'stage22-analysis-mode-bw.png',
        'stage22-analysis-mode-tones2.png',
        'stage22-analysis-mode-mirror.png',
        'stage22-analysis-mode-squint60.png',
        'stage22-analysis-mode-bw-squint60.png',
        'stage22-analysis-mode-reset.png',
      ],
    });
    log(
      section,
      `семантика: Ч/Б chroma=${bw.chromaMax}, 2 тона — ${t2Bins.map(([luma]) => luma).join('/')}, прищур sd ${baseStats.sd}→${squinted.sd}, зеркало mean=${mirrored.meanChannel}`,
    );
  });

  /* --- B. N тонов: палитра на самой модели, все N ступеней видны -----------------
     D-03 исключает backdrop/surface из тональной мишени, поэтому ступень 0
     больше не может дать чёрный бархат: полный диапазон 0…255 обязана дать
     сама модель. Для этого — цветной лимон с оригинальным PBR-материалом
     (тёмная сторона кожуры уходит в ступень 0) под одним боковым источником
     (блик на освещённой стороне доходит до 255). Крупный кадр 1024×1366 и
     приближение 1.9 дают достаточно пикселей для порога «ступень присутствует»
     (≥100 px) на крайних ступенях, не ослабляя проверку палитры. */
  await withSession(
    {
      viewport: { width: 1024, height: 1366 },
      seed: analysisSeed(
        {},
        {
          subject: 'lemon',
          zoom: 1.9,
          primaryLight: { ...DEFAULT_STATE.primaryLight, azimuth: 285, elevation: 22 },
        },
      ),
      desktop: true,
    },
    async ({ page }) => {
      await analysisOpen(page);
      await analysisChoose(page, 'bw');
      const bwShot = await sceneShot(page);
      const palettes = {};
      for (const mode of ['tones2', 'tones3', 'tones5', 'tones7', 'tones9']) {
        const count = ANALYSIS_TONE_COUNTS[mode];
        await analysisChoose(page, mode);
        const shot = await sceneShot(page, `stage22-analysis-tone-${mode}.png`);
        const stats = await analysisStats(shot);
        const palette = tonePaletteStats(stats.hist, count);
        palettes[mode] = { count, present: palette.tonesPresent, stray: palette.stray, toneCounts: palette.toneCounts };
        check(
          stats.chromaMax === 0 &&
            palette.stray === 0 &&
            palette.tonesPresent === count &&
            palette.total === stats.interior,
          `22Б: «${ANALYSIS_MODE_TEXT[mode]}» — ровно ${count} ступеней от 0 до 255 с равным шагом ${(255 / (count - 1)).toFixed(2)}; каждый пиксель в пределах ±1 от ступени и все ${count} присутствуют`,
          { palette: palette.palette, tonesPresent: palette.tonesPresent, stray: palette.stray, toneCounts: palette.toneCounts, interior: stats.interior },
        );
        if (mode === 'tones2') {
          const boundary = await analysisBoundary(bwShot, shot);
          check(
            boundary.mismatch === 0 && boundary.bw127 > 0 && boundary.bw128 > 0 && boundary.white > 0 && boundary.black > 0,
            '22Б: на модели граница 50% включительно белая: белый ровно при светлоте «Ч/Б» ≥ 128/255; пиксели 127 и 128 есть',
            boundary,
          );
        }
      }
      record(section, 'palettes', palettes);
      log(section, `палитра N тонов: ${Object.entries(palettes).map(([mode, p]) => `${mode}=${p.present}/${p.count}`).join(', ')}`);
    },
  );

  /* --- C. История: один шаг на всё перетаскивание; Undo; «Сбросить» --- */
  await withSession({ viewport: PORTRAIT, seed: analysisSeed(), desktop: true }, async ({ page }) => {
    const base = await sceneShot(page);
    const initial = await analysisInfo(page);
    check(initial.app.canUndo === 'false', '22В: в начале истории пусто — «Отменить» недоступна', { canUndo: initial.app.canUndo });
    await analysisOpen(page);
    await analysisChoose(page, 'bw');
    check((await analysisInfo(page)).app.canUndo === 'true', '22В: выбор «Ч/Б» — шаг истории');
    await analysisChoose(page, 'tones2');
    const beforeDragInfo = await analysisInfo(page);
    check(
      beforeDragInfo.threshold.value === '50' && beforeDragInfo.threshold.wrapVisible,
      '22В: перед перетаскиванием граница 50%, ползунок виден',
      { value: beforeDragInfo.threshold.value },
    );
    await analysisDragSlider(page, '#analysis-threshold', 0.5, 0.72);
    const afterDrag = (await readStateAfterSave(page, 340)).analysis;
    check(
      afterDrag.mode === 'tones2' && afterDrag.threshold >= 66 && afterDrag.threshold <= 80 && afterDrag.squint === 0,
      '22В: перетаскивание границы мышью с 50% к 72% меняет threshold (≈70), режим остаётся «2 тона»',
      { analysis: afterDrag },
    );
    const draggedInfo = await analysisInfo(page);
    check(
      draggedInfo.threshold.value === String(Math.round(afterDrag.threshold)) &&
        draggedInfo.threshold.valueOutput === `${Math.round(afterDrag.threshold)}%`,
      '22В: подпись и значение ползунка во время жеста следуют за state',
      { value: draggedInfo.threshold.value, output: draggedInfo.threshold.valueOutput, state: afterDrag.threshold },
    );
    await page.locator('#undo').click();
    await page.waitForTimeout(420);
    const undoThreshold = (await readStateAfterSave(page, 320)).analysis;
    const undoThresholdInfo = await analysisInfo(page);
    check(
      undoThreshold.mode === 'tones2' &&
        undoThreshold.threshold === 50 &&
        undoThreshold.squint === 0 &&
        undoThreshold.mirrored === false &&
        undoThresholdInfo.threshold.value === '50',
      '22В: одно «Отменить» после перетаскивания возвращает всю границу к 50% (один шаг истории на весь жест), режим остаётся «2 тона»',
      { analysis: undoThreshold, value: undoThresholdInfo.threshold.value },
    );
    await page.locator('#undo').click();
    await page.waitForTimeout(420);
    const undoMode = (await readStateAfterSave(page, 320)).analysis;
    check(undoMode.mode === 'bw', '22В: второе «Отменить» возвращает «Ч/Б»', { analysis: undoMode });
    await page.locator('#undo').click();
    await page.waitForTimeout(420);
    const undoAll = await analysisInfo(page);
    const undoAllDiff = await diffShots(base, await sceneShot(page));
    check(
      undoAll.app.canUndo === 'false' &&
        undoAll.modes.find((mode) => mode.id === 'original').pressed === 'true' &&
        undoAllDiff.diffPixels === 0 &&
        undoAllDiff.maxDiff === 0,
      '22В: третье «Отменить» возвращает «Оригинал» и попиксельно исходный кадр; история пуста',
      { canUndo: undoAll.app.canUndo, diff: undoAllDiff },
    );

    await analysisDragSlider(page, '#analysis-squint', 0.02, 0.58);
    const squintDrag = (await readStateAfterSave(page, 340)).analysis;
    check(
      squintDrag.mode === 'original' && squintDrag.squint >= 45 && squintDrag.squint <= 66,
      '22В: перетаскивание «Прищура» с 0% к 58% меняет только squint',
      { analysis: squintDrag },
    );
    await page.locator('#undo').click();
    await page.waitForTimeout(420);
    const undoDrag = await analysisInfo(page);
    const undoDragDiff = await diffShots(base, await sceneShot(page));
    check(
      undoDrag.app.canUndo === 'false' &&
        undoDrag.squint.value === '0' &&
        undoDrag.squint.valueOutput === '0%' &&
        undoDragDiff.diffPixels === 0 &&
        undoDragDiff.maxDiff === 0,
      '22В: одно «Отменить» после перетаскивания «Прищура» возвращает 0% и исходный кадр (один шаг истории на жест)',
      { squint: undoDrag.squint.value, diff: undoDragDiff, canUndo: undoDrag.app.canUndo },
    );

    await page.locator('#analysis-mirror').click();
    await page.waitForTimeout(380);
    await page.locator('#undo').click();
    await page.waitForTimeout(420);
    const undoMirror = await analysisInfo(page);
    check(
      undoMirror.mirror.pressed === 'false' && undoMirror.app.canUndo === 'false',
      '22В: «Зеркало» и его отмена — один шаг истории',
      { mirror: undoMirror.mirror.pressed, canUndo: undoMirror.app.canUndo },
    );

    await analysisChoose(page, 'tones3');
    await analysisDragSlider(page, '#analysis-squint', 0.02, 0.44);
    await page.locator('#analysis-mirror').click();
    await page.waitForTimeout(400);
    const beforeReset = (await readStateAfterSave(page, 340)).analysis;
    await page.locator('#analysis-reset').click();
    await page.waitForTimeout(450);
    const afterReset = (await readStateAfterSave(page, 340)).analysis;
    check(
      beforeReset.mode === 'tones3' && beforeReset.squint > 20 && beforeReset.mirrored === true && afterReset.mode === 'original' && afterReset.threshold === 50 && afterReset.squint === 0 && afterReset.mirrored === false,
      '22В: «Сбросить» возвращает исходные настройки (Оригинал, 50, 0, без зеркала)',
      { beforeReset, afterReset },
    );
    await page.locator('#analysis-reset').click();
    await page.waitForTimeout(260);
    const resetAgain = await analysisInfo(page);
    check(
      resetAgain.panel.resetState === 'already' && resetAgain.live.includes('уже в исходном состоянии'),
      '22В: повторное «Сбросить» в исходном состоянии ничего не меняет и сообщает об этом',
      { resetState: resetAgain.panel.resetState, live: resetAgain.live },
    );
    await page.locator('#undo').click();
    await page.waitForTimeout(440);
    const undoReset = (await readStateAfterSave(page, 340)).analysis;
    check(
      undoReset.mode === 'tones3' && undoReset.squint === beforeReset.squint && undoReset.mirrored === true,
      '22В: одно «Отменить» после «Сбросить» возвращает состояние до сброса; повторный сброс не добавил шаг',
      { undoReset, beforeReset },
    );
    record(section, 'history', {
      dragThreshold: afterDrag,
      undoThreshold,
      squintDrag,
      beforeReset,
      undoReset,
    });
    log(section, `история: threshold после жеста ${afterDrag.threshold}, одно Undo → ${undoThreshold.threshold}; squint после жеста ${squintDrag.squint}, Undo → 0; сброс отменяем одним шагом`);
  });

  /* --- D. Сохранение и reload --- */
  await withSession({ viewport: PORTRAIT, seed: analysisSeed(), desktop: true }, async ({ page }) => {
    await analysisOpen(page);
    await analysisChoose(page, 'tones3');
    await analysisRange(page, 'analysis-threshold', 64);
    await analysisRange(page, 'analysis-squint', 35);
    await page.locator('#analysis-mirror').click();
    await page.waitForTimeout(460);
    const saved = await readStateAfterSave(page, 380);
    const beforeShot = await sceneShot(page, 'stage22-analysis-persist-before.png');
    check(
      saved.version === 8 && saved.analysis.mode === 'tones3' && saved.analysis.threshold === 64 && saved.analysis.squint === 35 && saved.analysis.mirrored === true,
      '22Г: настройки анализа сохранены в localStorage: tones3, 64, 35, зеркало',
      { analysis: saved.analysis, version: saved.version },
    );
    await reloadScene(page);
    const afterReload = await analysisInfo(page);
    check(
      afterReload.panel.hidden && afterReload.trigger.expanded === 'false' && afterReload.app.canUndo === 'false',
      '22Г: после reload панель закрыта, история пуста, ошибок нет',
      { hidden: afterReload.panel.hidden, canUndo: afterReload.app.canUndo },
    );
    await analysisOpen(page);
    const reopened = await analysisInfo(page);
    check(
      reopened.modes.find((mode) => mode.id === 'tones3').pressed === 'true' &&
        reopened.threshold.value === '64' &&
        reopened.threshold.valueOutput === '64%' &&
        reopened.squint.value === '35' &&
        reopened.squint.valueOutput === '35%' &&
        reopened.mirror.pressed === 'true',
      '22Г: после reload панель показывает сохранённые настройки: «3 тона», граница 64%, прищур 35%, зеркало включено',
      { pressed: reopened.modes.filter((mode) => mode.pressed === 'true').map((mode) => mode.id), threshold: reopened.threshold.value, squint: reopened.squint.value, mirror: reopened.mirror.pressed },
    );
    const afterShot = await sceneShot(page, 'stage22-analysis-persist-after.png');
    const persistDiff = await diffShots(beforeShot, afterShot);
    check(
      persistDiff.diffPixels === 0 && persistDiff.maxDiff === 0,
      '22Г: после reload кадр попиксельно совпадает с сохранённым (3 тона + прищур + зеркало)',
      persistDiff,
    );
    record(section, 'persistence', { analysis: saved.analysis, reloadDiff: persistDiff.diffPixels, artifacts: ['stage22-analysis-persist-before.png', 'stage22-analysis-persist-after.png'] });
    log(section, `сохранение: ${JSON.stringify(saved.analysis)}; reload → кадр совпал (${persistDiff.diffPixels} отличий)`);
  });

  /* --- E. Миграция снимка v6 → v7 --- */
  const v6Snapshot = (() => {
    const { analysis, ...rest } = DEFAULT_STATE;
    void analysis;
    return {
      ...rest,
      version: 6,
      yaw: 44,
      pitch: 7,
      subject: 'apple',
      primaryLight: { ...DEFAULT_STATE.primaryLight, intensity: 77, color: 'warm' },
    };
  })();
  await withSession({ viewport: PORTRAIT, seed: v6Snapshot, desktop: true }, async ({ page }) => {
    const migrated = await analysisInfo(page);
    check(migrated.app.ready === 'true' && migrated.panel.hidden === true, '22Д: снимок v6 без analysis открывается без ошибок');
    await analysisOpen(page);
    const initial = await analysisInfo(page);
    check(
      initial.modes.find((mode) => mode.id === 'original').pressed === 'true' &&
        initial.threshold.wrapHidden &&
        initial.squint.value === '0' &&
        initial.mirror.pressed === 'false',
      '22Д: после миграции v6→v7 анализ в исходном состоянии: Оригинал, граница 50 (скрыта), прищур 0, без зеркала',
      { pressed: initial.modes.filter((mode) => mode.pressed === 'true').map((mode) => mode.id), squint: initial.squint.value, mirror: initial.mirror.pressed },
    );
    const dom = await domInfo(page);
    check(/яблок[а-я]*/i.test(dom.attrs.canvasLabel), '22Д: migration сохранила прежнюю модель — «Яблоко» на холсте', { canvasLabel: dom.attrs.canvasLabel });
    await page.locator('#analysis-mirror').click();
    await page.waitForTimeout(460);
    const saved = await readStateAfterSave(page, 380);
    check(
      saved.version === 8 &&
        saved.analysis.mode === 'original' &&
        saved.analysis.threshold === 50 &&
        saved.analysis.squint === 0 &&
        saved.analysis.mirrored === true &&
        saved.subject === 'apple' &&
        saved.yaw === 44 &&
        saved.pitch === 7 &&
        saved.primaryLight.intensity === 77 &&
        saved.primaryLight.color === 'warm',
      '22Д: после первой правки сохранён снимок v8: analysis и composition добавлены, все поля v6 (яблоко, yaw 44, pitch 7, лампа 77/warm) сохранены',
      { version: saved.version, analysis: saved.analysis, subject: saved.subject, yaw: saved.yaw, pitch: saved.pitch, light: saved.primaryLight },
    );
    const mir = await sceneShot(page);
    check(mir.length > 1000, '22Д: мигрированный снимок с включённым зеркалом отрисован', { bytes: mir.length });
    record(section, 'migrationV6', { analysis: saved.analysis, subject: saved.subject, yaw: saved.yaw, pitch: saved.pitch, light: saved.primaryLight });
    log(section, 'миграция v6→v8: analysis и composition добавлены, apple/yaw 44/pitch 7/лампа 77 warm сохранены');
  });

  /* --- F. «В Фото» при активном анализе --- */
  await withSession({ viewport: PORTRAIT, seed: analysisSeed(), desktop: true }, async ({ page }) => {
    await installShareStub(page, 'resolve');
    const baseExport = await analysisExportPhoto(page, 'original', 1);
    const basePng = pngInfo(baseExport.buffer);
    const basePhoto = await photoToneStats(baseExport.buffer);
    check(
      basePng.isPng && basePng.width === 2360 && basePng.height === 2360 && baseExport.meta.type === 'image/png' && /^Студия света — \d{2}\.\d{2}\.\d{4} \d{2}-\d{2}-\d{2}\.png$/u.test(baseExport.meta.name),
      '22Е: эталонный снимок «В Фото» 1:1 — PNG 2360×2360 с именем «Студия света — …»',
      { png: basePng, name: baseExport.meta.name },
    );
    check(
      basePhoto.nonOpaque === 0 &&
        basePhoto.pureBlack === 0 &&
        basePhoto.pureWhite === 0 &&
        basePhoto.colored > 5000000 &&
        basePhoto.pureBlack + basePhoto.pureWhite + basePhoto.mid + basePhoto.colored === basePhoto.pixels,
      '22Е: в исходном снимке нет чистых чёрных/белых пикселей; почти весь кадр — холодный градиент и тёплая модель (colored > 5 млн), чисто серых пикселей почти нет',
      basePhoto,
    );
    await analysisOpen(page);
    await analysisChoose(page, 'tones2');
    const t2Export = await analysisExportPhoto(page, 'tones2', 2);
    const t2Photo = await photoToneStats(t2Export.buffer);
    check(
      t2Photo.nonOpaque === 0 &&
        t2Photo.pureBlack > 200000 &&
        t2Photo.pureWhite > 500000 &&
        t2Photo.mid === 0 &&
        t2Photo.colored < basePhoto.colored &&
        t2Photo.pureBlack + t2Photo.pureWhite + t2Photo.colored === t2Photo.pixels,
      '22Е: «В Фото» при «2 тонах» экспортирует обработанный кадр: все серые пиксели модели — только чистые 0 и 255 (mid=0), площадь фона не изменилась',
      { base: basePhoto, tones2: t2Photo },
    );
    await analysisChoose(page, 'bw');
    const bwExport = await analysisExportPhoto(page, 'bw', 3);
    const bwPhoto = await photoToneStats(bwExport.buffer);
    check(
      bwPhoto.nonOpaque === 0 &&
        bwPhoto.pureBlack === 0 &&
        bwPhoto.pureWhite === 0 &&
        bwPhoto.colored === t2Photo.colored &&
        bwPhoto.mid > 200000 &&
        bwPhoto.mid + bwPhoto.colored === bwPhoto.pixels,
      '22Е: «В Фото» при «Ч/Б» не квантует кадр (чистых 0/255 нет), но модель становится серой: серых полутонов > 200 000, фон (colored) прежний',
      bwPhoto,
    );
    await analysisChoose(page, 'original');
    await page.locator('#analysis-mirror').click();
    await page.waitForTimeout(460);
    const mirrorExport = await analysisExportPhoto(page, 'mirror', 4);
    const mirrorPhoto = await analysisMirrorDiff(baseExport.buffer, mirrorExport.buffer);
    check(
      mirrorPhoto.interior === basePhoto.pixels &&
        mirrorPhoto.meanChannel < 1 &&
        mirrorPhoto.over8 < 3000 &&
        mirrorPhoto.changedFraction > 0.1,
      '22Е: «В Фото» при включённом «Зеркале» — снимок совпадает с горизонтально отражённым исходным (среднее отличие <1/255)',
      mirrorPhoto,
    );
    const plainMirror = await diffShots(baseExport.buffer, mirrorExport.buffer);
    check(plainMirror.diffPixels > 100000, '22Е: зеркальный снимок «В Фото» отличается от незеркального (> 100 000 пикселей)', { diffPixels: plainMirror.diffPixels });
    await page.locator('#analysis-reset').click();
    await page.waitForTimeout(480);
    const resetExport = await analysisExportPhoto(page, 'reset', 5);
    const resetVsBase = await diffShots(baseExport.buffer, resetExport.buffer);
    check(
      resetVsBase.diffPixels === 0 && resetVsBase.maxDiff === 0,
      '22Е: после «Сбросить» «В Фото» снова отдаёт попиксельно исходный снимок',
      resetVsBase,
    );
    const afterExports = await readStateAfterSave(page, 320);
    check(
      afterExports.analysis.mode === 'original' && afterExports.analysis.mirrored === false && afterExports.analysis.squint === 0 && afterExports.analysis.threshold === 50,
      '22Е: экспорт не меняет состояние анализа (после сброса — исходные настройки)',
      { analysis: afterExports.analysis },
    );
    record(section, 'photoExport', {
      base: basePhoto,
      tones2: t2Photo,
      bw: bwPhoto,
      mirror: mirrorPhoto,
      resetDiff: resetVsBase.diffPixels,
      artifacts: [
        'stage22-analysis-photo-original.png',
        'stage22-analysis-photo-tones2.png',
        'stage22-analysis-photo-bw.png',
        'stage22-analysis-photo-mirror.png',
        'stage22-analysis-photo-reset.png',
      ],
    });
    log(section, `«В Фото»: 2 тона → pureBlack=${t2Photo.pureBlack}, pureWhite=${t2Photo.pureWhite}, mid=${t2Photo.mid}; зеркало mean=${mirrorPhoto.meanChannel}; сброс → 0 отличий`);
  });

  /* --- G. Синхронизация вкладок: анализ приходит через storage --- */
  {
    const context = await browser.newContext({
      viewport: PORTRAIT,
      deviceScaleFactor: DPR,
      hasTouch: true,
      isMobile: true,
      acceptDownloads: true,
    });
    const errors = [];
    const watch = (page, name) => {
      page.on('console', (msg) => {
        if (msg.type() === 'error') errors.push(`${name} console.error: ${msg.text()}`);
      });
      page.on('pageerror', (error) => errors.push(`${name} pageerror: ${error.message}`));
      page.on('requestfailed', (request) => errors.push(`${name} requestfailed: ${request.url()}`));
    };
    await context.addInitScript(
      ({ key, raw }) => {
        try {
          localStorage.setItem(key, raw);
        } catch {
          /* ignore */
        }
      },
      { key: KEY, raw: JSON.stringify(analysisSeed()) },
    );
    try {
      const pageA = await context.newPage();
      watch(pageA, 'A');
      await pageA.goto(BASE_URL, { waitUntil: 'domcontentloaded' });
      await waitReady(pageA);
      const pageB = await context.newPage();
      watch(pageB, 'B');
      await pageB.goto(BASE_URL, { waitUntil: 'domcontentloaded' });
      await waitReady(pageB);

      await analysisOpen(pageB, { tap: true });
      await analysisChoose(pageB, 'tones5', { tap: true });
      await pageB.locator('#analysis-mirror').tap();
      await pageB.waitForTimeout(520);
      const stateB = await readStateAfterSave(pageB, 320);
      check(
        stateB.analysis.mode === 'tones5' && stateB.analysis.mirrored === true,
        '22Ж: вкладка B выбрала «5 тонов» и «Зеркало» — сохранено в общем localStorage',
        { analysis: stateB.analysis },
      );
      await analysisOpen(pageA, { tap: true });
      const infoA = await analysisInfo(pageA);
      check(
        infoA.app.canUndo === 'false' &&
          infoA.modes.find((mode) => mode.id === 'tones5').pressed === 'true' &&
          infoA.mirror.pressed === 'true' &&
          infoA.squint.value === '0' &&
          infoA.threshold.wrapHidden,
        '22Ж: простаивавшая вкладка A без reload узнала о «5 тонах» и зеркале; её история отмены не пополнилась (canUndo="false")',
        { canUndo: infoA.app.canUndo, pressed: infoA.modes.filter((mode) => mode.pressed === 'true').map((mode) => mode.id), mirror: infoA.mirror.pressed },
      );
      const shotA = await sceneShot(pageA, 'stage22-analysis-tabsync-A-tones5.png');
      const statsA = await analysisStats(shotA);
      const paletteA = tonePaletteStats(statsA.hist, 5);
      check(
        statsA.chromaMax === 0 && paletteA.tonesPresent === 5 && paletteA.nearFraction >= 0.9,
        '22Ж: кадр вкладки A после синхронизации — серый и пятитоновый (5 ступеней, ≥90% пикселей в палитре ±1; остальное — сглаживание границ при масштабе 1.5→2)',
        { chromaMax: statsA.chromaMax, tonesPresent: paletteA.tonesPresent, nearFraction: paletteA.nearFraction },
      );

      await analysisChoose(pageA, 'bw', { tap: true });
      await pageA.waitForTimeout(520);
      const infoB = await analysisInfo(pageB);
      check(
        infoB.modes.find((mode) => mode.id === 'bw').pressed === 'true' &&
          infoB.mirror.pressed === 'true' &&
          infoB.app.canUndo === 'true',
        '22Ж: вкладка B приняла «Ч/Б» от A (зеркало осталось), у B своя история отмены не пуста',
        { pressed: infoB.modes.filter((mode) => mode.pressed === 'true').map((mode) => mode.id), mirror: infoB.mirror.pressed, canUndo: infoB.app.canUndo },
      );
      await pageB.locator('#undo').tap();
      await pageB.waitForTimeout(520);
      const undoB = await readStateAfterSave(pageB, 320);
      const infoAfterUndoA = await analysisInfo(pageA);
      check(
        undoB.analysis.mode === 'tones5' && undoB.analysis.mirrored === false,
        '22Ж: «Отменить» во вкладке B снимает её собственный шаг зеркала и возвращает «5 тонов» без зеркала',
        { analysis: undoB.analysis },
      );
      check(
        infoAfterUndoA.modes.find((mode) => mode.id === 'tones5').pressed === 'true' &&
          infoAfterUndoA.mirror.pressed === 'false',
        '22Ж: вкладка A приняла отмену B без reload: «5 тонов», зеркало выключено',
        { pressed: infoAfterUndoA.modes.filter((mode) => mode.pressed === 'true').map((mode) => mode.id), mirror: infoAfterUndoA.mirror.pressed },
      );
      await pageB.locator('#undo').tap();
      await pageB.waitForTimeout(520);
      const infoSecondUndoA = await analysisInfo(pageA);
      check(
        infoSecondUndoA.modes.find((mode) => mode.id === 'original').pressed === 'true' && infoSecondUndoA.mirror.pressed === 'false',
        '22Ж: второе «Отменить» в B возвращает «Оригинал»; A снова синхронизирована',
        { pressed: infoSecondUndoA.modes.filter((mode) => mode.pressed === 'true').map((mode) => mode.id), mirror: infoSecondUndoA.mirror.pressed },
      );
      check(errors.length === 0, '22Ж: в консоли и сети нет ошибок у обеих вкладок A/B', { errors });
      record(section, 'tabSync', {
        shared: { mode: 'tones5', mirrored: true },
        aPalette: { tonesPresent: paletteA.tonesPresent, nearFraction: paletteA.nearFraction, chromaMax: statsA.chromaMax },
        afterUndo: undoB.analysis,
        artifacts: ['stage22-analysis-tabsync-A-tones5.png'],
      });
      log(section, 'синхронизация вкладок: B → A (5 тонов + зеркало) без reload, история A не тронута; отмены B доходят до A');
    } finally {
      await context.close();
    }
  }

  /* --- H. Сенсорный профиль iPad (плотность 1.5): tap, касание-перетаскивание, undo --- */
  await withSession({ viewport: PORTRAIT, seed: analysisSeed() }, async ({ page }) => {
    const base = await sceneShot(page);
    const baseStats = await analysisStats(base);
    await analysisOpen(page, { tap: true });
    const info = await analysisInfo(page);
    check(
      info.panel.visible && info.panel.inViewport && !info.panel.overflowX && !info.panel.overflowY && info.app.phone !== 'true',
      '22З: iPad 820×1180 (сенсорный профиль 1.5×): панель открыта касанием, целиком на экране, без прокрутки',
      { panel: info.panel.rect, scrollH: info.panel.scrollH, clientH: info.panel.clientH },
    );
    check(
      info.modes.every((mode) => mode.rect.width >= 44 && mode.rect.height >= 44) &&
        [info.done, info.mirror, info.reset].every((button) => button.rect.width >= 44 && button.rect.height >= 44),
      '22З: на iPad все 7 режимов и кнопки панели — зоны ≥44×44',
      { modes: info.modes.map((mode) => [mode.id, mode.rect.width, mode.rect.height]) },
    );
    await analysisChoose(page, 'bw', { tap: true });
    const bw = await analysisStats(await sceneShot(page));
    check(
      bw.chromaMax === 0 && bw.colored === 0 && bw.interior === baseStats.interior,
      '22З: «Ч/Б» касанием на iPad — каждый непрозрачный пиксель строго серый, ядро силуэта сохранено',
      { chromaMax: bw.chromaMax, colored: bw.colored, interior: bw.interior, baseInterior: baseStats.interior },
    );
    await analysisChoose(page, 'tones2', { tap: true });
    const t2 = await analysisStats(await sceneShot(page));
    const palette = tonePaletteStats(t2.hist, 2);
    check(
      palette.tonesPresent === 2 && palette.nearFraction >= 0.95 && t2.chromaMax === 0,
      '22З: «2 тона» на iPad (канва 1.5× растягивается до 2×) — два тона 0/255, ≥95% пикселей в палитре ±1 (остальное — сглаживание краёв)',
      { tonesPresent: palette.tonesPresent, nearFraction: palette.nearFraction, stray: palette.stray, total: palette.total },
    );
    await analysisDragSlider(page, '#analysis-squint', 0.02, 0.62, { touch: true });
    const afterDrag = (await readStateAfterSave(page, 340)).analysis;
    const sqInfo = await analysisInfo(page);
    check(
      afterDrag.mode === 'tones2' && afterDrag.squint >= 45 && afterDrag.squint <= 70 && sqInfo.squint.value === String(Math.round(afterDrag.squint)),
      '22З: касание-перетаскивание ползунка «Прищур» на iPad меняет squint; ползунок показывает то же значение',
      { analysis: afterDrag, shown: sqInfo.squint.value },
    );
    const t2Squint = await analysisStats(await sceneShot(page, 'stage22-analysis-ipad-tones2-squint.png'));
    const paletteSquint = tonePaletteStats(t2Squint.hist, 2);
    check(
      paletteSquint.tonesPresent === 2 && paletteSquint.nearFraction >= 0.9 && t2Squint.chromaMax === 0,
      '22З: «2 тона» + прищур на iPad — после размытия кадр снова квантован ровно в два тона (≥90% в палитре ±1)',
      { tonesPresent: paletteSquint.tonesPresent, nearFraction: paletteSquint.nearFraction, stray: paletteSquint.stray },
    );
    await page.locator('#undo').tap();
    await page.waitForTimeout(440);
    const undone = (await readStateAfterSave(page, 320)).analysis;
    const undoInfo = await analysisInfo(page);
    check(
      undone.mode === 'tones2' && undone.squint === 0 && undoInfo.squint.value === '0' && undoInfo.app.canUndo === 'true',
      '22З: одно «Отменить» после касания-перетаскивания возвращает прищур к 0% (один шаг истории на жест)',
      { analysis: undone, shown: undoInfo.squint.value, canUndo: undoInfo.app.canUndo },
    );
    await page.locator('#analysis-reset').tap();
    await page.waitForTimeout(420);
    const reset = (await readStateAfterSave(page, 320)).analysis;
    check(
      reset.mode === 'original' && reset.squint === 0 && reset.mirrored === false && reset.threshold === 50,
      '22З: «Сбросить» касанием на iPad возвращает исходные настройки',
      { analysis: reset },
    );
    await page.locator('#analysis-mirror').tap();
    await page.waitForTimeout(460);
    const mirShot = await sceneShot(page);
    const mirrored = await analysisMirrorDiff(base, mirShot);
    check(
      mirrored.interior === baseStats.interior && mirrored.maxChannel <= 3 && mirrored.meanChannel < 0.8 && mirrored.changedFraction > 0.5,
      '22З: «Зеркало» на iPad — кадр равен горизонтально отражённому исходному (отличие ≤3/255 — масштабирование 1.5→2 и дизеринг)',
      mirrored,
    );
    await page.locator('#analysis-done').tap();
    await page.waitForFunction(() => document.getElementById('app').dataset.panel === 'closed', null, { timeout: 4000 });
    await page.waitForTimeout(240);
    const done = await analysisInfo(page);
    check(
      done.panel.hidden && done.trigger.expanded === 'false' && done.focus === 'analysis-trigger',
      '22З: «Готово» касанием закрывает панель и возвращает фокус на кнопку «Анализ»',
      { focus: done.focus, hidden: done.panel.hidden },
    );
    record(section, 'touchIpad', {
      bw: { chromaMax: bw.chromaMax, interior: bw.interior },
      tones2: { tonesPresent: palette.tonesPresent, nearFraction: palette.nearFraction },
      tones2Squint: { tonesPresent: paletteSquint.tonesPresent, nearFraction: paletteSquint.nearFraction },
      squintAfterDrag: afterDrag.squint,
      mirror: mirrored,
      artifacts: ['stage22-analysis-ipad-tones2-squint.png'],
    });
    log(section, `iPad: тап-жесты работают; 2 тона near=${palette.nearFraction}; прищур после drag=${afterDrag.squint}; зеркало max=${mirrored.maxChannel}`);
  });

  /* --- I. Визуальная матрица: компьютер, планшеты, телефоны, текст 200% --- */
  const views = [
    { name: 'desktop-1920x1080', viewport: { width: 1920, height: 1080 }, desktop: true },
    { name: 'tablet-820x1180', viewport: { width: 820, height: 1180 }, desktop: false },
    { name: 'tablet-1180x820', viewport: { width: 1180, height: 820 }, desktop: false },
    { name: 'phone-390x844', viewport: { width: 390, height: 844 }, desktop: false },
    { name: 'phone-844x390', viewport: { width: 844, height: 390 }, desktop: false },
    { name: 'phone-360x800', viewport: { width: 360, height: 800 }, desktop: false },
    { name: 'phone-320x568', viewport: { width: 320, height: 568 }, desktop: false },
    { name: 'desktop-1920x1080-text200', viewport: { width: 1920, height: 1080 }, desktop: true, text: true },
    { name: 'tablet-820x1180-text200', viewport: { width: 820, height: 1180 }, desktop: false, text: true },
    { name: 'phone-390x844-text200', viewport: { width: 390, height: 844 }, desktop: false, text: true },
    { name: 'phone-320x568-text200', viewport: { width: 320, height: 568 }, desktop: false, text: true },
  ];
  let matrixShots = 0;
  for (const view of views) {
    const label = `${view.name}${view.text ? ' (текст 200%)' : ''}`;
    await withSession({ viewport: view.viewport, seed: analysisSeed(), desktop: view.desktop === true }, async ({ page }) => {
      if (view.text) await applyLargeText(page);
      await analysisOpen(page, { tap: !view.desktop });
      // Дать верхней строке и --top-bar-bottom устояться после загрузки шрифтов
      // и первой раскладки: иначе панель на первом кадре может стоять на
      // несколько пикселей ниже, чем в установившемся состоянии.
      await page.waitForTimeout(420);
      const shots = [];
      for (const mode of ['original', 'bw', 'tones2', 'mirror']) {
        if (mode === 'mirror') {
          await analysisChoose(page, 'original', { tap: !view.desktop });
          if (view.desktop) await page.locator('#analysis-mirror').click();
          else await page.locator('#analysis-mirror').tap();
          await page.waitForTimeout(400);
        } else if (mode !== 'original') {
          await analysisChoose(page, mode, { tap: !view.desktop });
        }
        const info = await analysisInfo(page);
        const fileName = `stage22-analysis-${view.name}-${mode}.png`;
        await fullShot(page, fileName);
        matrixShots += 1;
        const top = await page.evaluate(() => {
          const r = document.getElementById('top-controls').getBoundingClientRect();
          return { bottom: +r.bottom.toFixed(2), height: +r.height.toFixed(2) };
        });
        const expected = mode === 'bw' ? 'bw' : mode === 'tones2' ? 'tones2' : 'original';
        const pressed = info.modes.filter((item) => item.pressed === 'true').map((item) => item.id);
        check(
          pressed.join(',') === expected && (mode !== 'mirror' || info.mirror.pressed === 'true'),
          `${label} · ${mode}: выбран нужный режим${mode === 'mirror' ? ' и нажато «Зеркало»' : ''}`,
          { pressed, mirror: info.mirror.pressed },
        );
        check(
          info.panel.visible &&
            info.panel.inViewport &&
            !info.panel.overflowX &&
            info.panel.rect.top >= top.bottom - 0.5,
          `${label} · ${mode}: панель «Анализ» целиком на экране, без горизонтальных обрезаний и наложения на верхние кнопки; внутренняя вертикальная прокрутка допустима (D-01)`,
          { panel: info.panel.rect, scrollH: info.panel.scrollH, clientH: info.panel.clientH, scrollW: info.panel.scrollW, clientW: info.panel.clientW, top },
        );
        check(
          info.modes.length === 7 &&
            info.modes.every((item) => item.rect.width >= 44 && item.rect.height >= 44 && item.labelFits && !item.overflow && item.visible),
          `${label} · ${mode}: все 7 кнопок режимов видны, с зонами ≥44×44 и целыми подписями`,
          { modes: info.modes.map((item) => ({ id: item.id, w: item.rect.width, h: item.rect.height, fits: item.labelFits, overflow: item.overflow })) },
        );
        check(
          [info.done, info.mirror, info.reset].every((button) => button.visible && button.rect.width >= 44 && button.rect.height >= 44 && button.labelFits && !button.overflow),
          `${label} · ${mode}: «Готово», «Зеркало», «Сбросить» видны, ≥44×44, подписи не обрезаны и не выходят за кнопку`,
          { done: info.done.rect, mirror: info.mirror.rect, reset: info.reset.rect, fits: [info.done.labelFits, info.mirror.labelFits, info.reset.labelFits] },
        );
        const visibleSliders = [info.threshold, info.squint].filter((slider) => slider.visible);
        check(
          visibleSliders.length === (mode === 'tones2' ? 2 : 1) &&
            visibleSliders.every((slider) => slider.rect.height >= 44 && slider.rect.width >= 100) &&
            info.threshold.wrapHidden === (mode !== 'tones2') &&
            info.threshold.wrapVisible === (mode === 'tones2'),
          `${label} · ${mode}: ползунок «Прищур» виден всегда, «Граница света и тени» — только в «2 тонах»; зоны ползунков ≥44 px по высоте и ≥100 px по ширине`,
          { visibleSliders: visibleSliders.map((slider) => slider.rect), wrapHidden: info.threshold.wrapHidden },
        );
        check(
          info.modesStrip.role === 'group' && info.modesStrip.label === 'Режим отображения',
          `${label} · ${mode}: группа режимов подписана «Режим отображения»`,
          info.modesStrip,
        );
        const colors = (await analysisColors(page)).map((entry) => ({
          ...entry,
          contrast: +contrastRatio(parseRgb(entry.color), parseRgb(entry.bg)).toFixed(2),
        }));
        check(
          colors.length >= 4 && colors.every((entry) => entry.contrast >= 4.5),
          `${label} · ${mode}: контраст подписей панели на тёмном фоне ≥ 4.5:1`,
          colors,
        );
        shots.push({
          mode,
          file: fileName,
          panel: info.panel.rect,
          scroll: [info.panel.scrollW, info.panel.clientW, info.panel.scrollH, info.panel.clientH],
          modesStrip: view.name === 'phone-320x568-text200' ? { scrollW: info.modesStrip.scrollW, clientW: info.modesStrip.clientW, scrollable: info.modesStrip.scrollable, overflowX: info.modesStrip.overflowX } : undefined,
        });
      }
      record(section, `layout_${view.name}`, {
        viewport: view.viewport,
        text: Boolean(view.text),
        desktop: Boolean(view.desktop),
        shots,
      });
    });
  }
  record(section, 'matrixShots', matrixShots);
  log(section, `визуальная матрица: ${views.length} размеров × 4 режима = ${matrixShots} снимков stage22-analysis-<размер>-<режим>.png`);

  /* --- Итог раздела --- */
  const artifacts = fs
    .readdirSync(OUT)
    .filter((file) => file.startsWith('stage22-analysis-') && file.endsWith('.png'))
    .sort();
  record(section, 'artifacts', artifacts);
  check(
    artifacts.includes('stage22-analysis-desktop-1920x1080-original.png') &&
      artifacts.includes('stage22-analysis-phone-320x568-mirror.png') &&
      artifacts.includes('stage22-analysis-phone-390x844-tones2.png') &&
      artifacts.includes('stage22-analysis-tablet-820x1180-original.png'),
    '22: артефакты stage22-analysis-*.png созданы (матрица размеров и режимов)',
    { count: artifacts.length },
  );
}

/* ------------------------------------------------------------------ */
/* 23. Композиция и визирование (этап 23)                              */
/* ------------------------------------------------------------------ */

const COMPOSITION_SECTION = '23. Композиция и визирование (этап 23)';

function compositionRect(bbox) {
  return { left: bbox[0], top: bbox[1], right: bbox[2], bottom: bbox[3], width: bbox[2] - bbox[0], height: bbox[3] - bbox[1] };
}

function compositionOverlap(a, b) {
  if (!a || !b) return 0;
  const width = Math.min(a.right, b.right) - Math.max(a.left, b.left);
  const height = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
  return width > 0 && height > 0 ? +(width * height).toFixed(2) : 0;
}

function compositionInside(point, rect, margin = 0) {
  return (
    point.x > rect.left + margin &&
    point.x < rect.right - margin &&
    point.y > rect.top + margin &&
    point.y < rect.bottom - margin
  );
}

/** Оценка светлоты sRGB по Rec. 709 (та же формула, что grayLevel в analysis.ts). */
function compositionGray(r, g, b) {
  const toLinear = (value) => {
    const c = Math.max(0, Math.min(1, value / 255));
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  const luminance = 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 72.2e-3 * toLinear(b);
  if (luminance <= 0.0031308) return luminance * 12.92;
  const encoded = 1.055 * luminance ** (1 / 2.4) - 0.055;
  return encoded >= 1 - 1e-9 ? 1 : encoded;
}

/** Независимая формула CSS-фона страницы (radial-gradient 112% 106% at scene-x/y). */
function compositionStageColor(x, y, width, height, cxPercent, cyPercent) {
  const stops = [
    [0, [164, 166, 168]],
    [0.38, [144, 146, 148]],
    [0.74, [120, 122, 125]],
    [1, [106, 108, 111]],
  ];
  const nx = (x - (width * cxPercent) / 100) / (width * 1.12);
  const ny = (y - (height * cyPercent) / 100) / (height * 1.06);
  const distance = Math.min(1, Math.max(0, Math.hypot(nx, ny)));
  for (let index = 1; index < stops.length; index += 1) {
    const [rightOffset, rightColor] = stops[index];
    const [leftOffset, leftColor] = stops[index - 1];
    if (distance <= rightOffset) {
      const local = (distance - leftOffset) / (rightOffset - leftOffset);
      return leftColor.map((channel, channelIndex) => Math.round(channel + (rightColor[channelIndex] - channel) * local));
    }
  }
  return [106, 108, 111];
}

async function compositionDom(page) {
  return page.evaluate(() => {
    const q = (selector) => document.querySelector(selector);
    const qa = (selector) => Array.from(document.querySelectorAll(selector));
    const app = q('#app');
    const panel = q('#analysis-panel');
    const overlay = q('#composition-overlay');
    const readout = q('#composition-readout');
    const rect = (element) => {
      if (!element) return null;
      const r = element.getBoundingClientRect();
      return {
        left: +r.left.toFixed(2),
        top: +r.top.toFixed(2),
        right: +r.right.toFixed(2),
        bottom: +r.bottom.toFixed(2),
        width: +r.width.toFixed(2),
        height: +r.height.toFixed(2),
        x: +r.x.toFixed(2),
        y: +r.y.toFixed(2),
      };
    };
    const buttonInfo = (button) => {
      if (!button) return null;
      const style = getComputedStyle(button);
      const r = rect(button);
      const visible = button.offsetParent !== null && style.display !== 'none' && style.visibility !== 'hidden' && r.width > 0 && r.height > 0;
      return {
        id: button.id || button.dataset.compositionGuide || button.dataset.compositionFrame || button.dataset.analysisMode || button.dataset.analysisTab,
        text: button.textContent.trim().replace(/\s+/g, ' '),
        ariaLabel: button.getAttribute('aria-label'),
        ariaPressed: button.getAttribute('aria-pressed'),
        ariaSelected: button.getAttribute('aria-selected'),
        tabIndex: button.tabIndex,
        rect: r,
        visible,
        overflowX: button.scrollWidth > button.clientWidth + 1,
        overflowY: button.scrollHeight > button.clientHeight + 1,
        scrollW: button.scrollWidth,
        clientW: button.clientWidth,
        scrollH: button.scrollHeight,
        clientH: button.clientHeight,
        fontSize: style.fontSize,
        classes: button.className,
      };
    };
    const styles = (element) => (element ? getComputedStyle(element) : null);
    const panelStyle = styles(panel);
    const overlayStyle = styles(overlay);
    const appStyle = styles(app);
    const readoutStyle = styles(readout);
    const appRect = rect(app);
    const reserveRight = parseFloat(appStyle.getPropertyValue('--reserve-right')) || 0;
    const reserveBottom = parseFloat(appStyle.getPropertyValue('--reserve-bottom')) || 0;
    const reserveTop = parseFloat(appStyle.getPropertyValue('--reserve-top')) || 0;
    const overlayViewBox = overlay && overlay.viewBox && overlay.viewBox.baseVal ? overlay.viewBox.baseVal : { width: 0, height: 0 };
    const guides = overlay
      ? qa('#composition-overlay .composition-guide').map((line) => ({
          x1: +Number(line.getAttribute('x1')).toFixed(3),
          y1: +Number(line.getAttribute('y1')).toFixed(3),
          x2: +Number(line.getAttribute('x2')).toFixed(3),
          y2: +Number(line.getAttribute('y2')).toFixed(3),
          emphasis: line.classList.contains('is-emphasis'),
        }))
      : [];
    const frameEl = overlay ? overlay.querySelector('.composition-frame') : null;
    const frame = frameEl
      ? {
          x: +Number(frameEl.getAttribute('x')).toFixed(3),
          y: +Number(frameEl.getAttribute('y')).toFixed(3),
          width: +Number(frameEl.getAttribute('width')).toFixed(3),
          height: +Number(frameEl.getAttribute('height')).toFixed(3),
        }
      : null;
    const sightingEl = overlay ? overlay.querySelector('.composition-sighting') : null;
    const sighting = sightingEl
      ? {
          draft: sightingEl.classList.contains('is-draft'),
          line: (() => {
            const line = sightingEl.querySelector('.composition-sighting-line');
            if (!line) return null;
            return {
              x1: +Number(line.getAttribute('x1')).toFixed(2),
              y1: +Number(line.getAttribute('y1')).toFixed(2),
              x2: +Number(line.getAttribute('x2')).toFixed(2),
              y2: +Number(line.getAttribute('y2')).toFixed(2),
            };
          })(),
          anchors: sightingEl.querySelectorAll('.composition-sighting-anchor').length,
          points: sightingEl.querySelectorAll('.composition-sighting-point').length,
          arc: Boolean(sightingEl.querySelector('.composition-sighting-arc')),
        }
      : null;
    const sampleEl = overlay ? overlay.querySelector('.composition-sample') : null;
    const sample = sampleEl
      ? {
          x: +Number(sampleEl.querySelector('.composition-sample-dot')?.getAttribute('cx')).toFixed(2),
          y: +Number(sampleEl.querySelector('.composition-sample-dot')?.getAttribute('cy')).toFixed(2),
          fill: sampleEl.querySelector('.composition-sample-dot')?.getAttribute('fill') ?? null,
        }
      : null;
    const mask = overlay ? overlay.querySelector('.composition-frame-mask') : null;
    const topButtons = qa('#top-controls button')
      .map((button) => ({ button, r: button.getBoundingClientRect() }))
      .filter(({ button, r }) => r.width > 0 && r.height > 0 && button.offsetParent !== null && getComputedStyle(button).display !== 'none')
      .map(({ button, r }) => ({ id: button.id, left: r.left, top: r.top, right: r.right, bottom: r.bottom, width: r.width, height: r.height }));
    return {
      viewport: { width: window.innerWidth, height: window.innerHeight },
      app: { ...app.dataset },
      panelData: panel ? { ...panel.dataset } : {},
      panel: {
        rect: rect(panel),
        hidden: panel.hidden,
        overflowX: panel.scrollWidth > panel.clientWidth + 1,
        overflowY: panel.scrollHeight > panel.clientHeight + 1,
        scrollW: panel.scrollWidth,
        clientW: panel.clientWidth,
        scrollH: panel.scrollHeight,
        clientH: panel.clientHeight,
        scrollTop: panel.scrollTop,
        zIndex: panelStyle.zIndex,
        maxHeight: panelStyle.maxHeight,
        borderRadius: panelStyle.borderRadius,
      },
      overlay: {
        exists: Boolean(overlay),
        hidden: overlay ? overlay.hasAttribute('hidden') : true,
        rect: rect(overlay),
        viewBox: { width: overlayViewBox.width, height: overlayViewBox.height },
        zIndex: overlayStyle?.zIndex ?? null,
        pointerEvents: overlayStyle?.pointerEvents ?? null,
        touchAction: overlayStyle?.touchAction ?? null,
        classes: overlay?.getAttribute('class') ?? '',
        childCount: overlay ? overlay.childElementCount : 0,
        guides,
        guideCount: guides.length,
        emphasisCount: guides.filter((line) => line.emphasis).length,
        frame,
        hasMask: Boolean(mask),
        sighting,
        sample,
      },
      tabs: {
        // Только кнопки-вкладки: сама панель тоже хранит data-analysis-tab
        // (зеркало активной вкладки), поэтому селектор сужен до button.
        buttons: qa('button[data-analysis-tab]').map(buttonInfo),
        tablistRole: q('#analysis-tablist')?.getAttribute('role') ?? null,
        tablistLabel: q('#analysis-tablist')?.getAttribute('aria-label') ?? null,
        toneHidden: q('#analysis-tabpanel-tone')?.hidden ?? null,
        compositionHidden: q('#analysis-tabpanel-composition')?.hidden ?? null,
        toneRole: q('#analysis-tabpanel-tone')?.getAttribute('role') ?? null,
        compositionRole: q('#analysis-tabpanel-composition')?.getAttribute('role') ?? null,
      },
      // Как и выше: панель зеркалит активные data-composition-guide/frame,
      // поэтому чипы ищем только среди кнопок.
      guideButtons: qa('button[data-composition-guide]').map(buttonInfo),
      frameButtons: qa('button[data-composition-frame]').map(buttonInfo),
      tools: {
        sighting: buttonInfo(q('#composition-sighting')),
        picker: buttonInfo(q('#composition-picker')),
        silhouette: buttonInfo(q('#composition-silhouette')),
      },
      reset: buttonInfo(q('#composition-reset')),
      readout: {
        text: readout?.textContent ?? '',
        data: readout ? { ...readout.dataset } : {},
        role: readout?.getAttribute('role') ?? null,
        ariaLive: readout?.getAttribute('aria-live') ?? null,
        ariaAtomic: readout?.getAttribute('aria-atomic') ?? null,
        rect: rect(readout),
        color: readoutStyle?.color ?? null,
        background: readoutStyle?.backgroundColor ?? null,
        sampleColor: readout ? readout.style.getPropertyValue('--sample-color') : '',
      },
      hint: {
        rect: rect(q('#hint')),
        hidden: q('#hint')?.getAttribute('aria-hidden') ?? null,
        placement: app.dataset.hintPlacement ?? null,
      },
      topButtons,
      topControlsRect: rect(q('#top-controls')),
      topControlsZ: styles(q('#top-controls'))?.zIndex ?? null,
      activeElement: document.activeElement?.id ?? null,
      expectedFree: {
        left: appRect?.left ?? 0,
        top: (appRect?.top ?? 0) + reserveTop,
        right: (appRect?.left ?? 0) + (appRect?.width ?? 0) - reserveRight,
        bottom: (appRect?.top ?? 0) + (appRect?.height ?? 0) - reserveBottom,
        width: (appRect?.width ?? 0) - reserveRight,
        height: (appRect?.height ?? 0) - reserveBottom - reserveTop,
        reserveTop,
        reserveRight,
        reserveBottom,
      },
      appBackground: appStyle?.backgroundColor ?? null,
      appBackgroundImage: appStyle?.backgroundImage ?? null,
      panelMaxVar: appStyle?.getPropertyValue('--analysis-panel-max') ?? '',
      bodyText: document.body.innerText,
      pageHeight: document.documentElement.scrollHeight,
      scrollWidth: document.documentElement.scrollWidth,
    };
  });
}

async function compositionOpen(page, { tap = false } = {}) {
  if (tap) await page.locator('#analysis-trigger').tap();
  else await page.locator('#analysis-trigger').click();
  await page.waitForFunction(
    () => {
      const app = document.getElementById('app');
      return app.dataset.panel === 'open' && app.dataset.panelKind === 'analysis';
    },
    null,
    { timeout: 5000 },
  );
  await page.waitForFunction(
    () => {
      const panel = document.getElementById('analysis-panel');
      return panel !== null && Number(getComputedStyle(panel).opacity) > 0.95;
    },
    null,
    { timeout: 5000 },
  );
  await page.waitForTimeout(280);
}

async function compositionTab(page, tab, { tap = false } = {}) {
  const locator = page.locator(`#analysis-tab-${tab}`);
  if (tap) await locator.tap();
  else await locator.click();
  await page.waitForFunction(
    (wanted) => {
      const panel = document.getElementById('analysis-panel');
      return panel !== null && panel.dataset.analysisTab === wanted;
    },
    tab,
    { timeout: 4000 },
  );
  await page.waitForTimeout(220);
}

async function compositionClick(page, selector, { tap = false, wait = 320 } = {}) {
  const locator = page.locator(selector);
  if (tap) await locator.tap();
  else await locator.click();
  await page.waitForTimeout(wait);
}

async function compositionChooseGuide(page, guide, options = {}) {
  await compositionClick(page, `button[data-composition-guide="${guide}"]`, options);
}

async function compositionChooseFrame(page, frame, options = {}) {
  await compositionClick(page, `button[data-composition-frame="${frame}"]`, options);
}

async function compositionToggle(page, tool, options = {}) {
  await compositionClick(page, `#composition-${tool}`, { wait: 180, ...options });
}

/** Экспорт «В Фото» в профиле компьютера: выбор формата → прямое скачивание PNG. */
async function compositionExport(page, ratioId) {
  await page.locator('#photo-save').click();
  await page.waitForFunction(() => document.querySelector('#photo-format').open === true, null, { timeout: 5000 });
  await page.waitForTimeout(90);
  const exported = await downloadViaFormat(page, ratioId);
  await waitNoticeShown(page);
  await page.waitForTimeout(60);
  return exported;
}

function compositionPlayArea(info) {
  const overlay = info.overlay.rect;
  const panel = info.panel.rect;
  const top = Math.max(overlay.top + 12, (info.topControlsRect?.bottom ?? 0) + 12);
  let bottom = overlay.bottom - 12;
  let left = overlay.left + 14;
  let right = overlay.right - 14;
  if (panel && panel.width > 0 && panel.height > 0) {
    // Боковая панель занимает правую часть кадра — свободный прямоугольник
    // заканчивается слева от неё. Нижняя панель — заканчивается над её верхом.
    if (panel.left > overlay.left + overlay.width * 0.35) right = Math.min(right, panel.left - 12);
    else if (panel.top > overlay.top + overlay.height * 0.25) bottom = Math.min(bottom, panel.top - 12);
  }
  return { left, top, right, bottom, width: right - left, height: bottom - top };
}

async function compositionSilhouetteBox(page) {
  const viewport = await page.evaluate(() => ({ width: window.innerWidth, height: window.innerHeight }));
  const buffer = await sceneShot(page);
  const single = await analyzeSingle(buffer, viewport.width, viewport.height);
  return { buffer, single, bbox: single.alpha.bboxCss };
}

async function sectionComposition() {
  const section = COMPOSITION_SECTION;
  log(section, '— композиция, визир, пипетка, силуэт, миграция v8');

  /* --- 23.1 Раскладка, D-01/D-02 и визуальная матрица всех размеров --- */
  const baseSizes = [
    [320, 568],
    [390, 844],
    [430, 932],
    [844, 390],
    [768, 1024],
    [820, 1180],
    [1024, 1366],
    [1440, 900],
    [1920, 1080],
  ];
  const matrix = [];
  // Результаты раскладки пишем в отдельный массив: matrix — это список
  // просмотров, по которому идёт for...of; push в него же удлинял цикл и
  // после 28 просмотров подставлял объект результата вместо view (width
  // undefined → browser.newContext падал).
  const layoutResults = [];
  const seen = new Set();
  const addView = (width, height, text = false) => {
    const key = `${width}x${height}${text ? '-text200' : ''}`;
    if (seen.has(key)) return;
    seen.add(key);
    matrix.push({ name: key, width, height, text });
  };
  for (const [width, height] of baseSizes) {
    addView(width, height, false);
    addView(height, width, false);
  }
  for (const [width, height] of [
    [320, 568],
    [568, 320],
    [390, 844],
    [844, 390],
    [430, 932],
    [932, 430],
    [768, 1024],
    [1024, 768],
    [820, 1180],
    [1180, 820],
  ]) {
    addView(width, height, true);
  }

  let hintChecks = 0;
  let toneChecks = 0;
  for (const view of matrix) {
    const label = `${view.name}${view.text ? ' (текст 200%)' : ''}`;
    const viewport = { width: view.width, height: view.height };
    // Компьютерный профиль для широких альбомных экранов (меньше нагрузка на
    // программный WebGL), сенсорный — для телефонов и портретных планшетов.
    const desktop = !view.text && view.width >= 900 && view.height >= 600;
    await withSession({ viewport, desktop }, async ({ page }) => {
      if (view.text) await applyLargeText(page);
      // D-02: подсказка первого запуска не пересекает силуэт и целиком на экране.
      const fresh = await compositionDom(page);
      const freshScene = await compositionSilhouetteBox(page);
      const hintRect = fresh.hint.rect;
      const bboxRect = compositionRect(freshScene.bbox);
      const hintOverlap = compositionOverlap(hintRect, bboxRect);
      check(
        hintRect && hintRect.width > 0 && hintRect.left >= 0 && hintRect.right <= view.width + 0.5 && hintRect.top >= 0 && hintRect.bottom <= view.height + 0.5,
        `${label}: подсказка первого запуска целиком на экране`,
        { hint: hintRect, viewport },
      );
      check(
        hintOverlap === 0,
        `${label}: D-02 — подсказка не пересекает силуэт модели (0 px²)`,
        { hint: hintRect, silhouette: bboxRect, overlap: hintOverlap, placement: fresh.hint.placement, reserveTop: fresh.expectedFree.reserveTop },
      );
      hintChecks += 1;
      check(
        fresh.topButtons.length === 6,
        `${label}: верхняя строка остаётся из 6 кнопок (новые инструменты не добавлены на главный экран)`,
        { topButtons: fresh.topButtons.map((button) => button.id) },
      );

      await compositionOpen(page, { tap: !desktop });
      // D-01: панель «Анализ» (вкладка «Тон») не пересекает силуэт ни в «Оригинале», ни в «2 тонах».
      const openOriginal = await compositionDom(page);
      const originalScene = await compositionSilhouetteBox(page);
      const originalOverlap = compositionOverlap(openOriginal.panel.rect, compositionRect(originalScene.bbox));
      check(
        openOriginal.panel.hidden === false &&
          openOriginal.panel.rect.top >= (openOriginal.topControlsRect?.bottom ?? 0) - 0.5 &&
          openOriginal.panel.rect.bottom <= view.height + 0.5 &&
          !openOriginal.panel.overflowX &&
          originalOverlap === 0,
        `${label}: D-01 — панель «Анализ» (Оригинал) не перекрывает силуэт и не обрезается по горизонтали`,
        { panel: openOriginal.panel.rect, silhouette: compositionRect(originalScene.bbox), overlap: originalOverlap, scroll: [openOriginal.panel.scrollH, openOriginal.panel.clientH], top: openOriginal.topControlsRect },
      );
      await page.evaluate(() => document.querySelector('[data-analysis-mode="tones2"]')?.click());
      await page.waitForTimeout(380);
      const openTones = await compositionDom(page);
      const tonesScene = await compositionSilhouetteBox(page);
      const tonesOverlap = compositionOverlap(openTones.panel.rect, compositionRect(tonesScene.bbox));
      check(
        tonesOverlap === 0 &&
          openTones.panel.rect.top >= (openTones.topControlsRect?.bottom ?? 0) - 0.5 &&
          openTones.panel.rect.bottom <= view.height + 0.5 &&
          !openTones.panel.overflowX,
        `${label}: D-01 — панель «2 тона» не перекрывает силуэт (внутренняя прокрутка вместо роста поверх модели)`,
        { panel: openTones.panel.rect, silhouette: compositionRect(tonesScene.bbox), overlap: tonesOverlap, scroll: [openTones.panel.scrollH, openTones.panel.clientH], maxHeight: openTones.panel.maxHeight },
      );
      toneChecks += 1;
      await page.evaluate(() => document.querySelector('[data-analysis-mode="original"]')?.click());
      await page.waitForTimeout(200);

      // Вкладка «Композиция» на этом же размере: цели ≥44×44, подписи не обрезаны,
      // оверлей лежит в свободной области и под панелью/кнопками.
      await compositionTab(page, 'composition', { tap: !desktop });
      const comp = await compositionDom(page);
      const targets = [
        ...comp.tabs.buttons,
        ...comp.guideButtons,
        ...comp.frameButtons,
        comp.tools.sighting,
        comp.tools.picker,
        comp.tools.silhouette,
        comp.reset,
      ].filter(Boolean);
      check(
        comp.tabs.buttons.length === 2 &&
          comp.tabs.toneHidden === true &&
          comp.tabs.compositionHidden === false &&
          comp.tabs.toneRole === 'tabpanel' &&
          comp.tabs.compositionRole === 'tabpanel' &&
          comp.tabs.tablistRole === 'tablist' &&
          comp.guideButtons.length === 5 &&
          comp.frameButtons.length === 6,
        `${label}: вкладка «Композиция» открыта; 2 вкладки, 5 направляющих и 6 форматов на месте`,
        { tabs: comp.tabs.buttons.length, guides: comp.guideButtons.length, frames: comp.frameButtons.length, toneHidden: comp.tabs.toneHidden },
      );
      check(
        targets.every((button) => button.visible && button.rect.width >= 44 && button.rect.height >= 44),
        `${label}: все цели вкладки «Композиция» (вкладки, чипы, инструменты, сброс) не меньше 44×44 CSS px`,
        { small: targets.filter((button) => !(button.visible && button.rect.width >= 44 && button.rect.height >= 44)).map((button) => ({ id: button.id, rect: button.rect })) },
      );
      const clipped = [...comp.guideButtons, ...comp.frameButtons, comp.tools.sighting, comp.tools.picker, comp.tools.silhouette, comp.reset, ...comp.tabs.buttons].filter(Boolean).filter((button) => button.overflowX || button.overflowY || !button.text);
      check(
        clipped.length === 0,
        `${label}: подписи всех кнопок композиции целые и не выходят за свои границы (включая 200% текст)`,
        { clipped: clipped.map((button) => ({ id: button.id, text: button.text, scroll: [button.scrollW, button.clientW, button.scrollH, button.clientH] })) },
      );
      check(
        comp.panel.rect.left >= -0.5 && comp.panel.rect.right <= view.width + 0.5 && comp.panel.rect.bottom <= view.height + 0.5 && !comp.panel.overflowX,
        `${label}: панель «Композиция» на экране и без горизонтальных обрезаний`,
        { panel: comp.panel.rect, scrollW: comp.panel.scrollW, clientW: comp.panel.clientW },
      );
      check(
        comp.readout.role === 'status' && comp.readout.ariaLive === 'polite' && comp.readout.text.trim().length > 0 && comp.readout.rect.height >= 44,
        `${label}: readout — live-регион role=status aria-live=polite, не меньше 44 px по высоте`,
        { readout: comp.readout },
      );
      check(
        comp.overlay.hidden === true && comp.overlay.childCount === 0,
        `${label}: без направляющих и инструментов SVG-оверлей скрыт и пуст`,
        { overlay: comp.overlay },
      );
      // Включаем «Сетку» и рамку 2:3 — оверлей появляется в свободной области.
      await compositionChooseGuide(page, 'grid', { tap: false, wait: 260 });
      await compositionChooseFrame(page, '2:3', { tap: false, wait: 260 });
      const withOverlay = await compositionDom(page);
      const overlayRect = withOverlay.overlay.rect;
      const expected = withOverlay.expectedFree;
      check(
        withOverlay.overlay.hidden === false &&
          withOverlay.overlay.guideCount === 8 &&
          withOverlay.overlay.emphasisCount === 2 &&
          withOverlay.overlay.frame !== null &&
          Math.abs(overlayRect.width - expected.width) <= 1 && Math.abs(overlayRect.height - expected.height) <= 1 &&
          overlayRect.left >= 0 && overlayRect.top >= 0 && overlayRect.right <= view.width + 0.5 && overlayRect.bottom <= view.height + 0.5,
        `${label}: оверлей композиции (сетка 6×4 + рамка 2:3) позиционирован в свободной области кадра`,
        { overlay: overlayRect, expectedFree: expected, guides: withOverlay.overlay.guideCount, frame: withOverlay.overlay.frame },
      );
      check(
        withOverlay.overlay.zIndex === '2' && Number(withOverlay.panel.zIndex) >= 6 && (withOverlay.overlay.pointerEvents === 'none' || withOverlay.tools.sighting.ariaPressed === 'false'),
        `${label}: оверлей под панелями (z-index 2 < 6) и вне инструмента не ловит указатель`,
        { overlayZ: withOverlay.overlay.zIndex, panelZ: withOverlay.panel.zIndex, pointerEvents: withOverlay.overlay.pointerEvents },
      );
      const topOverlap = withOverlay.topButtons.reduce((sum, button) => sum + compositionOverlap(overlayRect, button), 0);
      check(
        Number(withOverlay.topControlsZ) > Number(withOverlay.overlay.zIndex) && withOverlay.topButtons.every((button) => button.width >= 44 && button.height >= 44),
        `${label}: верхние кнопки остаются поверх оверлея (z-index кнопок > 2) и не сжимаются новыми инструментами`,
        { overlay: overlayRect, topOverlap, topControlsZ: withOverlay.topControlsZ, overlayZ: withOverlay.overlay.zIndex },
      );
      const compOverlap = compositionOverlap(withOverlay.panel.rect, compositionRect(originalScene.bbox));
      check(
        compOverlap === 0,
        `${label}: панель «Композиция» не перекрывает силуэт модели`,
        { panel: withOverlay.panel.rect, silhouette: compositionRect(originalScene.bbox), overlap: compOverlap },
      );
      await fullShot(page, `stage23-view-${view.name}.png`);
      await page.evaluate(() => document.activeElement instanceof HTMLElement && document.activeElement.blur());
      await page.waitForTimeout(120);
      layoutResults.push({ view: view.name, viewport, hintPlacement: fresh.hint.placement, panel: openOriginal.panel.rect, tonesPanel: openTones.panel.rect, overlay: overlayRect });
    });
  }
  record(section, 'layoutMatrix', layoutResults);
  log(section, `раскладка: ${hintChecks} проверок подсказки (D-02), ${toneChecks} проверок панели (D-01), снимков: ${layoutResults.length}`);

  /* --- 23.2 Направляющие: геометрия, aria, сброс, история --- */
  await withSession({ viewport: PORTRAIT, desktop: true, seed: { ...DEFAULT_STATE, hasRotated: true } }, async ({ page }) => {
    const initial = await compositionDom(page);
    const baseScene = await sceneShot(page);
    await compositionOpen(page);
    await compositionTab(page, 'composition');
    const opened = await compositionDom(page);
    check(
      opened.guideButtons.map((button) => button.text).join('|') === 'Нет|Трети|Золото|Диагонали|Сетка' &&
        opened.frameButtons.map((button) => button.text).join('|') === 'Свободно|1:1|4:5|2:3|3:4|16:9' &&
        opened.tools.sighting.ariaLabel === null &&
        opened.readout.text === 'Выберите инструмент',
      '23.2: подписи направляющих, форматов и пустой readout — по-русски и по плану',
      { guides: opened.guideButtons.map((b) => b.text), frames: opened.frameButtons.map((b) => b.text), readout: opened.readout.text },
    );
    check(
      opened.readout.color !== null && opened.overlay.exists && initial.overlay.hidden === true,
      '23.2: оверлей создан в DOM, но скрыт до выбора направляющих/рамки/инструмента',
      { initialOverlayHidden: initial.overlay.hidden, role: opened.readout.role },
    );
    check(
      !opened.panel.overflowX && opened.panel.rect.top >= 0 && opened.panel.rect.bottom <= PORTRAIT.height,
      '23.2: панель композиции на 820×1180 целиком в экране',
      { panel: opened.panel.rect, scroll: [opened.panel.scrollH, opened.panel.clientH] },
    );

    // «Трети»: 4 линии в ожидаемых координатах.
    await compositionChooseGuide(page, 'thirds');
    let info = await compositionDom(page);
    const height = info.overlay.viewBox.height;
    const width = info.overlay.viewBox.width;
    const thirds = info.overlay.guides;
    check(
      info.overlay.hidden === false && thirds.length === 4 && info.panelData.compositionGuide === 'thirds' &&
        info.guideButtons.filter((button) => button.ariaPressed === 'true').map((button) => button.id).join(',') === 'thirds',
      '23.2: «Трети» — 4 линии, aria-pressed только у выбранного чипа, data-composition-guide=thirds',
      { guides: thirds, pressed: info.guideButtons.filter((b) => b.ariaPressed === 'true').map((b) => b.id) },
    );
    check(
      Math.abs(thirds[0].x1 - width / 3) < 0.05 && Math.abs(thirds[1].x1 - (2 * width) / 3) < 0.05 &&
        Math.abs(thirds[2].y1 - height / 3) < 0.05 && Math.abs(thirds[3].y1 - (2 * height) / 3) < 0.05 &&
        thirds.every((line) => line.x1 >= -0.01 && line.x2 <= width + 0.01 && line.y1 >= -0.01 && line.y2 <= height + 0.01),
      '23.2: линии третей стоят в x=1/3, 2/3 и y=1/3, 2/3 свободной области и не выходят за неё',
      { width, height, thirds },
    );
    await fullShot(page, 'stage23-guide-thirds-820x1180.png');

    // «Золото»: 0.381966 / 0.618034.
    await compositionChooseGuide(page, 'golden');
    info = await compositionDom(page);
    const golden = (Math.sqrt(5) - 1) / 2;
    check(
      info.overlay.guides.length === 4 &&
        Math.abs(info.overlay.guides[0].x1 - width * (1 - golden)) < 0.05 &&
        Math.abs(info.overlay.guides[1].x1 - width * golden) < 0.05 &&
        Math.abs(info.overlay.guides[2].y1 - height * (1 - golden)) < 0.05 &&
        Math.abs(info.overlay.guides[3].y1 - height * golden) < 0.05,
      '23.2: «Золото» — вертикали и горизонтали на 0,381966 и 0,618034',
      { guides: info.overlay.guides },
    );
    await fullShot(page, 'stage23-guide-golden-820x1180.png');

    // «Диагонали»: 2 главные + 4 золотые = 6.
    await compositionChooseGuide(page, 'diagonals');
    info = await compositionDom(page);
    check(
      info.overlay.guides.length === 6 &&
        info.overlay.guides[0].x1 === 0 && info.overlay.guides[0].y1 === 0 &&
        Math.abs(info.overlay.guides[0].x2 - width) < 0.01 && Math.abs(info.overlay.guides[0].y2 - height) < 0.01 &&
        Math.abs(info.overlay.guides[1].x1 - width) < 0.01 && info.overlay.guides[1].y1 === 0 &&
        info.overlay.guides[1].x2 === 0 && Math.abs(info.overlay.guides[1].y2 - height) < 0.01,
      '23.2: «Диагонали» — обе главные диагонали и четыре золотые (6 линий)',
      { guides: info.overlay.guides },
    );
    await fullShot(page, 'stage23-guide-diagonals-820x1180.png');

    // «Сетка»: 6×4 — 8 линий, 2 центральные оси выделены.
    await compositionChooseGuide(page, 'grid');
    info = await compositionDom(page);
    check(
      info.overlay.guides.length === 8 && info.overlay.emphasisCount === 2 &&
        info.overlay.guides.filter((line) => line.emphasis).map((line) => line.x1).includes(width / 2) &&
        info.overlay.guides.filter((line) => line.emphasis).map((line) => line.y1).includes(height / 2),
      '23.2: «Сетка» — 5 вертикалей и 3 горизонтали (6×4), центральные оси выделены',
      { guides: info.overlay.guides },
    );
    await fullShot(page, 'stage23-guide-grid-820x1180.png');

    // Рамка 2:3: пропорции PHOTO_RATIOS, отступ 12, вложенность; направляющие обрезаны по рамке.
    await compositionChooseFrame(page, '2:3');
    info = await compositionDom(page);
    const frame = info.overlay.frame;
    check(
      frame !== null && info.overlay.hasMask && info.panelData.compositionFrame === '2:3' &&
        info.frameButtons.filter((button) => button.ariaPressed === 'true').map((button) => button.id).join(',') === '2:3',
      '23.2: рамка 2:3 выбрана, есть лёгкое затемнение вне рамки, aria-pressed только у 2:3',
      { frame, pressed: info.frameButtons.filter((b) => b.ariaPressed === 'true').map((b) => b.id) },
    );
    check(
      Math.abs(frame.width / frame.height - 1572 / 2358) < 0.01 &&
        Math.abs(frame.x + frame.width / 2 - width / 2) < 0.05 &&
        Math.abs(frame.y + frame.height / 2 - height / 2) < 0.05 &&
        frame.x >= 11.9 && frame.y >= 11.9 && frame.x + frame.width <= width - 11.9 && frame.y + frame.height <= height - 11.9,
      '23.2: рамка 2:3 центрирована, с отступом 12 px и точной пропорцией 1572:2358 (±0.01) внутри свободной области',
      { frame, box: { width, height } },
    );
    check(
      info.overlay.guides.length === 8 &&
        info.overlay.guides.every((line) => line.x1 >= frame.x - 0.01 && line.x2 <= frame.x + frame.width + 0.01 && line.y1 >= frame.y - 0.01 && line.y2 <= frame.y + frame.height + 0.01),
      '23.2: при выбранной рамке направляющие рисуются только внутри неё',
      { guides: info.overlay.guides, frame },
    );
    await fullShot(page, 'stage23-frame-2-3-grid-820x1180.png');

    // Сброс — один шаг истории; читаем состояние из localStorage (настройка сохраняется).
    const savedFramed = await readStateAfterSave(page, 320);
    check(
      savedFramed.composition.guide === 'grid' && savedFramed.composition.frame === '2:3' && savedFramed.composition.silhouette === false && savedFramed.version === 8,
      '23.2: guide=grid, frame=2:3, silhouette=false сохранены в снимке версии 8',
      { composition: savedFramed.composition },
    );
    await compositionClick(page, '#composition-reset');
    const afterReset = await compositionDom(page);
    const resetState = await readStateAfterSave(page, 320);
    check(
      afterReset.overlay.hidden === true && afterReset.overlay.childCount === 0 &&
        afterReset.guideButtons.every((button) => button.ariaPressed === (button.id === 'none' ? 'true' : 'false')) &&
        afterReset.frameButtons.every((button) => button.ariaPressed === (button.id === 'free' ? 'true' : 'false')) &&
        afterReset.readout.text === 'Выберите инструмент' &&
        resetState.composition.guide === 'none' && resetState.composition.frame === 'free',
      '23.2: «Сбросить композицию» снимает направляющие и рамку, очищает оверлей и readout',
      { overlay: afterReset.overlay, composition: resetState.composition, readout: afterReset.readout.text },
    );
    // Повторный сброс в исходном состоянии: без шага истории и с понятной озвучкой.
    await compositionClick(page, '#composition-reset');
    await page.waitForTimeout(120);
    const liveAfterEmptyReset = await page.locator('#sr-status').textContent();
    check(
      liveAfterEmptyReset === 'Композиция уже в исходном состоянии.',
      '23.2: повторный сброс в исходном состоянии объявляет «Композиция уже в исходном состоянии»',
      { live: liveAfterEmptyReset },
    );
    // Закрытие панели: направляющие/рамка (если выбраны) остаются видны, инструменты — нет.
    await page.keyboard.press('Escape');
    await page.waitForTimeout(260);
    const closed = await compositionDom(page);
    check(
      closed.panel.hidden === true && closed.activeElement === 'analysis-trigger' && closed.overlay.hidden === true,
      '23.2: Escape закрывает панель, возвращает фокус на «Анализ»; без сохранённых настроек оверлей скрыт',
      { active: closed.activeElement, overlayHidden: closed.overlay.hidden, panelHidden: closed.panel.hidden },
    );
    const finalScene = await sceneShot(page);
    const baseDiff = await diffShots(baseScene, finalScene);
    check(baseDiff.diffPixels === 0 && baseDiff.maxDiff === 0, '23.2: направляющие/рамка не прожигаются в WebGL-кадр (после снятия — 0 отличий)', baseDiff);
  });

  /* --- 23.3 Рамка формата, предфокус «В Фото», PNG 2:3 без направляющих --- */
  await withSession({ viewport: PORTRAIT, desktop: true, seed: { ...DEFAULT_STATE, hasRotated: true } }, async ({ page }) => {
    await installShareStub(page, 'resolve');
    await compositionOpen(page);
    await compositionTab(page, 'composition');
    const ratios = [
      ['free', null],
      ['1:1', 2360 / 2360],
      ['4:5', 1888 / 2360],
      ['2:3', 1572 / 2358],
      ['3:4', 1770 / 2360],
      ['16:9', 2368 / 1332],
    ];
    for (const [id, aspect] of ratios) {
      await compositionChooseFrame(page, id, { wait: 240 });
      const info = await compositionDom(page);
      if (!aspect) {
        check(info.overlay.frame === null, '23.3: «Свободно» убирает рамку');
        continue;
      }
      const frame = info.overlay.frame;
      const box = info.overlay.viewBox;
      check(
        frame !== null && Math.abs(frame.width / frame.height - aspect) < 0.01 && frame.x >= 11.9 && frame.y >= 11.9 && frame.x + frame.width <= box.width - 11.9 && frame.y + frame.height <= box.height - 11.9,
        `23.3: рамка ${id} — пропорция ${aspect.toFixed(4)} (±0.01), внутри свободной области с отступом 12 px`,
        { frame, box },
      );
    }
    await fullShot(page, 'stage23-frame-16-9-820x1180.png');
    // Выбираем 2:3 и открываем «В Фото»: фокус — на 2:3, автоэкспорта нет.
    await compositionChooseFrame(page, '2:3');
    await page.locator('#photo-save').click();
    await page.waitForFunction(() => document.querySelector('#photo-format').open === true, null, { timeout: 5000 });
    await page.waitForTimeout(140);
    const dialog = await page.evaluate(() => ({
      active: document.activeElement?.id ?? null,
      shareCalls: window.__shareCalls.length,
      open: document.querySelector('#photo-format').open,
    }));
    check(
      dialog.open === true && dialog.active === 'photo-ratio-2-3' && dialog.shareCalls === 0,
      '23.3: выбранная рамка 2:3 предфокусирует формат 2:3 в «В Фото»; автоэкспорт не запускается',
      dialog,
    );
    await page.keyboard.press('Escape');
    await page.waitForTimeout(240);
    check(
      (await page.evaluate(() => document.activeElement?.id)) === 'photo-save',
      '23.3: отмена диалога возвращает фокус на «В Фото»',
    );
    // Экспорт 2:3 с включённой сеткой и рамкой: PNG 1572×2358 и в нём нет направляющих.
    await compositionChooseGuide(page, 'grid');
    const first = await compositionExport(page, '2:3', 1);
    const comp = await photoComposition(first.buffer);
    check(
      comp.width === 1572 && comp.height === 2358,
      '23.3: PNG «В Фото» формата 2:3 по-прежнему 1572×2358 (геометрия экспорта не изменилась)',
      comp,
    );
    // Меняем направляющие на «Трети» и экспортируем ещё раз: PNG должен совпасть байт-в-байт (направляющие не прожигаются).
    await compositionChooseGuide(page, 'thirds');
    const second = await compositionExport(page, '2:3', 2);
    const same = await diffShots(first.buffer, second.buffer);
    check(same.diffPixels === 0 && same.maxDiff === 0, '23.3: смена направляющих не меняет чистый PNG «В Фото» (0 отличий)', same);
    fs.writeFileSync(path.join(OUT, 'stage23-photo-2-3.png'), first.buffer);
    metrics.artifacts['stage23-photo-2-3.png'] = first.buffer.length;
  });

  /* --- 23.4 Визир: угол/длина/пропорция, блокировка вращения, снятие инструмента --- */
  await withSession({ viewport: { width: 1024, height: 768 }, desktop: true, seed: { ...DEFAULT_STATE, hasRotated: true } }, async ({ page }) => {
    await compositionOpen(page);
    await compositionTab(page, 'composition');
    let info = await compositionDom(page);
    await compositionToggle(page, 'sighting');
    info = await compositionDom(page);
    // Прямоугольник оверлея читаем только после включения инструмента: до
    // этого слой скрыт атрибутом hidden (display:none !important), и его
    // getBoundingClientRect() — нули; play-area по нулевому rect давала бы
    // отрицательные ширину/высоту и клики мимо оверлея.
    const area = compositionPlayArea(info);
    check(
      info.tools.sighting.ariaPressed === 'true' && info.overlay.classes.includes('is-capturing') && info.overlay.pointerEvents === 'auto' &&
        info.readout.data.kind === 'sighting-prompt' && info.overlay.hidden === false,
      '23.4: «Визир» включается, оверлей начинает захватывать указатель в свободной области, readout даёт подсказку',
      { tool: info.tools.sighting.ariaPressed, overlay: { pointer: info.overlay.pointerEvents, classes: info.overlay.classes }, readout: info.readout },
    );
    const before = await readStateAfterSave(page, 260);
    const x1 = Math.round(area.left + area.width * 0.35);
    const y1 = Math.round(area.top + area.height * 0.32);
    const x2 = Math.round(x1 + Math.min(140, area.width * 0.3));
    const y2 = Math.round(y1 + Math.min(90, area.height * 0.3));
    await page.mouse.move(x1, y1);
    await page.mouse.down();
    await page.mouse.move((x1 + x2) / 2, (y1 + y2) / 2, { steps: 4 });
    const during = await compositionDom(page);
    await page.mouse.move(x2, y2, { steps: 6 });
    await page.mouse.up();
    await page.waitForTimeout(260);
    const after = await readStateAfterSave(page, 260);
    check(
      during.overlay.sighting?.draft === true && during.overlay.sighting.line !== null,
      '23.4: во время ведения линии рисуется черновик от точки A к текущей точке',
      { draft: during.overlay.sighting },
    );
    const localX1 = Math.round(x1 - info.overlay.rect.left);
    const localY1 = Math.round(y1 - info.overlay.rect.top);
    const localX2 = Math.round(x2 - info.overlay.rect.left);
    const localY2 = Math.round(y2 - info.overlay.rect.top);
    const dx = Math.abs(localX2 - localX1);
    const dy = Math.abs(localY2 - localY1);
    const expectedAngle = Math.round((Math.atan2(dx, dy) * 180) / Math.PI);
    const expectedPct = Math.round((Math.hypot(dx, dy) / info.overlay.rect.height) * 100);
    const expectedRatio = (dx / dy).toFixed(2).replace('.', ',');
    const expectedText = `${expectedAngle}° к вертикали · ${expectedPct}% высоты · ${expectedRatio}:1`;
    check(
      JSON.stringify(after) === JSON.stringify(before),
      '23.4: жест визира не меняет состояние сцены, позу и историю (yaw/pitch/zoom/pan прежние)',
      { beforeYaw: before.yaw, afterYaw: after.yaw },
    );
    const result = await compositionDom(page);
    check(
      result.overlay.sighting !== null && result.overlay.sighting.draft === false && result.overlay.sighting.anchors === 2 && result.overlay.sighting.points === 2 &&
        Math.abs(result.overlay.sighting.line.x1 - localX1) <= 0.01 && Math.abs(result.overlay.sighting.line.y2 - localY2) <= 0.01,
      '23.4: после pointerup линия A→B остаётся на месте, конечные маркеры нарисованы',
      { sighting: result.overlay.sighting, local: [localX1, localY1, localX2, localY2] },
    );
    check(
      result.readout.text === expectedText && result.readout.data.kind === 'sighting' && Number(result.readout.data.angle) === expectedAngle && Number(result.readout.data.lengthPct) === expectedPct,
      '23.4: readout совпадает с независимой формулой угла к вертикали, длины в % высоты и отношения сторон',
      { actual: result.readout.text, expected: expectedText, data: result.readout.data },
    );
    check(
      (await page.locator('#undo').isDisabled()) === true,
      '23.4: визир не создаёт шаг истории («Отменить» остаётся недоступна)',
    );
    await fullShot(page, 'stage23-sighting-measure.png');

    // Второй замер заменяет первый.
    const x3 = Math.round(area.left + area.width * 0.55);
    const y3 = Math.round(area.top + area.height * 0.25);
    await page.mouse.move(x3, y3);
    await page.mouse.down();
    await page.mouse.move(x3 - 60, y3 + 30, { steps: 5 });
    await page.mouse.up();
    await page.waitForTimeout(200);
    const second = await compositionDom(page);
    check(
      second.overlay.sighting !== null && Math.abs(second.overlay.sighting.line.x1 - Math.round(x3 - info.overlay.rect.left)) <= 0.01 &&
        second.readout.text !== expectedText && second.readout.data.kind === 'sighting',
      '23.4: второй замер заменяет первый (одна линия, новый результат в readout)',
      { line: second.overlay.sighting?.line, readout: second.readout.text },
    );
    // Взаимоисключение «Визир» ↔ «Пипетка».
    await compositionToggle(page, 'picker');
    const swapped = await compositionDom(page);
    check(
      swapped.tools.picker.ariaPressed === 'true' && swapped.tools.sighting.ariaPressed === 'false' && swapped.overlay.sighting === null &&
        swapped.readout.data.kind === 'picker-prompt',
      '23.4: включение «Пипетки» выключает «Визир»; прошлая линия и readout очищаются',
      { sighting: swapped.tools.sighting.ariaPressed, picker: swapped.tools.picker.ariaPressed, readout: swapped.readout },
    );
    await compositionToggle(page, 'sighting');
    const swappedBack = await compositionDom(page);
    check(
      swappedBack.tools.sighting.ariaPressed === 'true' && swappedBack.tools.picker.ariaPressed === 'false',
      '23.4: обратное включение «Визира» выключает «Пипетку»',
    );
    // Выключаем инструмент и проверяем, что вращение холста снова работает.
    await compositionToggle(page, 'sighting');
    const off = await compositionDom(page);
    check(
      off.tools.sighting.ariaPressed === 'false' && off.overlay.classes.includes('is-capturing') === false && off.overlay.pointerEvents === 'none',
      '23.4: повторное нажатие выключает «Визир»; оверлей снова пропускает жесты к холсту',
      { classes: off.overlay.classes, pointer: off.overlay.pointerEvents },
    );
    const yawBefore = (await readStateAfterSave(page, 260)).yaw;
    await page.mouse.move(x1, y1);
    await page.mouse.down();
    await page.mouse.move(x1 + 90, y1 + 10, { steps: 8 });
    await page.mouse.up();
    await page.waitForTimeout(420);
    const rotated = await readStateAfterSave(page, 360);
    check(Math.abs(rotated.yaw - yawBefore) > 1, '23.4: после выключения «Визира» вращение холста снова работает (yaw изменился)', { yawBefore, yawAfter: rotated.yaw });
    await page.keyboard.press('Control+z');
    await page.waitForTimeout(300);
  });

  /* --- 23.4б Визир касанием (палец) на планшете --- */
  await withSession({ viewport: PORTRAIT, seed: { ...DEFAULT_STATE, hasRotated: true } }, async ({ page }) => {
    await compositionOpen(page, { tap: true });
    await compositionTab(page, 'composition', { tap: true });
    await compositionToggle(page, 'sighting', { tap: true });
    const info = await compositionDom(page);
    const area = compositionPlayArea(info);
    const from = { x: Math.round(area.left + area.width * 0.35), y: Math.round(area.top + area.height * 0.35) };
    const to = { x: Math.round(from.x + 110), y: Math.round(from.y + 70) };
    const before = await readStateAfterSave(page, 260);
    await touchDrag(page, from, to, { steps: 8, hold: 14 });
    await page.waitForTimeout(420);
    const after = await readStateAfterSave(page, 380);
    const result = await compositionDom(page);
    check(
      result.overlay.sighting !== null && result.overlay.sighting.draft === false && result.overlay.sighting.anchors === 2 && result.readout.data.kind === 'sighting',
      '23.4б: визир работает пальцем (касание + перетаскивание), линия остаётся после отпускания',
      { sighting: result.overlay.sighting, readout: result.readout.text },
    );
    check(
      JSON.stringify(before) === JSON.stringify(after) && Math.abs(after.yaw - before.yaw) < 0.001 && (await page.locator('#undo').isDisabled()) === true,
      '23.4б: жест визира пальцем не поворачивает модель и не создаёт шаг истории',
      { beforeYaw: before.yaw, afterYaw: after.yaw },
    );
    await fullShot(page, 'stage23-sighting-touch-820x1180.png');
    await compositionToggle(page, 'sighting', { tap: true });
  });

  /* --- 23.5 Пипетка: точность цвета/светлоты, фон, силуэт, тональный режим --- */
  await withSession({ viewport: { width: 1024, height: 768 }, desktop: true, seed: { ...DEFAULT_STATE, hasRotated: true } }, async ({ page }) => {
    await compositionOpen(page);
    await compositionTab(page, 'composition');
    await compositionToggle(page, 'picker');
    const info = await compositionDom(page);
    const area = compositionPlayArea(info);
    const scene = await compositionSilhouetteBox(page);
    const bbox = compositionRect(scene.bbox);
    // Точка внутри модели: центр bbox, округлённый до целого CSS-пикселя.
    // Клик и независимая выборка пикселя экрана должны попадать в один и тот
    // же физический пиксель: дробный clientX браузер и Math.round в анализаторе
    // могут округлить в разные стороны (соседний пиксель на градиенте лица
    // отличается на 5–7/255, что не является ошибкой пипетки).
    const modelPoint = {
      x: Math.round((bbox.left + bbox.right) / 2),
      y: Math.round((bbox.top + bbox.bottom) / 2),
    };
    check(compositionInside(modelPoint, area, 2), '23.5: центр силуэта лежит в доступной области над панелью', { modelPoint, area, bbox });
    // Снимок экрана ДО пробы: в этой точке ещё нет маркера пипетки.
    const beforeShot = await fullShot(page, 'stage23-picker-before.png');
    const expectedPixel = await pixelAt(beforeShot, modelPoint.x, modelPoint.y, 1024, 768);
    const stateBefore = await readStateAfterSave(page, 240);
    await page.mouse.click(modelPoint.x, modelPoint.y);
    await page.waitForTimeout(360);
    const afterInfo = await compositionDom(page);
    const stateAfter = await readStateAfterSave(page, 280);
    const rgb = (afterInfo.readout.data.rgb ?? '').split(',').map(Number);
    const expectedRgb = expectedPixel.rgba.slice(0, 3);
    check(
      afterInfo.readout.data.kind === 'picker' && afterInfo.readout.data.source === 'scene' &&
        rgb.length === 3 && rgb.every((value, index) => Math.abs(value - expectedRgb[index]) <= 2),
      '23.5: пипетка в точке модели возвращает цвет пикселя экрана (отличие ≤2/255 на канал)',
      { readout: afterInfo.readout.text, rgb, expected: expectedRgb },
    );
    const expectedHex = `#${expectedRgb.map((value) => value.toString(16).padStart(2, '0')).join('')}`;
    const hexValue = /^#[0-9a-f]{6}$/.test(afterInfo.readout.data.hex ?? '') ? afterInfo.readout.data.hex : '';
    const hexRgb = hexValue
      ? [hexValue.slice(1, 3), hexValue.slice(3, 5), hexValue.slice(5, 7)].map((part) => Number.parseInt(part, 16))
      : [];
    check(
      hexValue !== '' && hexRgb.every((value, index) => Math.abs(value - expectedRgb[index]) <= 1) &&
        afterInfo.readout.text.startsWith(`${afterInfo.readout.data.hex} · светлота `),
      '23.5: HEX в нижнем регистре совпадает с независимым пикселем (±1/255 на канал), подпись содержит светлоту',
      { hex: afterInfo.readout.data.hex, expectedHex, hexRgb, text: afterInfo.readout.text },
    );
    const expectedLightness = Math.round(compositionGray(rgb[0], rgb[1], rgb[2]) * 100);
    check(
      Math.abs(Number(afterInfo.readout.data.lightness) - expectedLightness) <= 1 &&
        afterInfo.readout.text === `${afterInfo.readout.data.hex} · светлота ${afterInfo.readout.data.lightness}%`,
      '23.5: светлота Rec. 709 согласуется с независимым расчётом (±1%)',
      { lightness: afterInfo.readout.data.lightness, expectedLightness, text: afterInfo.readout.text },
    );
    check(
      afterInfo.overlay.sample !== null && afterInfo.overlay.sample.fill === afterInfo.readout.data.hex &&
        Math.abs(afterInfo.overlay.sample.x - (modelPoint.x - info.overlay.rect.left)) <= 1 &&
        Math.abs(afterInfo.overlay.sample.y - (modelPoint.y - info.overlay.rect.top)) <= 1,
      '23.5: кольцо-маркер пробы стоит в точке нажатия и окрашено в цвет пробы',
      { sample: afterInfo.overlay.sample, readout: afterInfo.readout.data },
    );
    check(
      JSON.stringify(stateBefore) === JSON.stringify(stateAfter),
      '23.5: пипетка не меняет состояние сцены и историю',
      { version: stateAfter.version, composition: stateAfter.composition },
    );
    await fullShot(page, 'stage23-picker-model.png');

    // Проба фона: точка в свободной области вне модели, панели и кнопок.
    const candidates = [
      { x: area.right - 18, y: area.bottom - 18 },
      { x: area.left + 18, y: area.bottom - 18 },
      { x: area.right - 18, y: area.top + 18 },
      { x: area.left + 18, y: area.top + 18 },
    ];
    const outside = (point) =>
      !compositionInside(point, bbox, 8) &&
      !compositionInside(point, info.panel.rect, 8) &&
      info.topButtons.every((button) => !compositionInside(point, button, 8));
    let bgPoint = candidates.find(outside);
    if (!bgPoint) {
      // Расширенный поиск по сетке свободной области, если углы заняты панелью/кнопками.
      for (const fy of [0.85, 0.7, 0.15, 0.5]) {
        for (const fx of [0.85, 0.15, 0.5, 0.3, 0.7]) {
          const point = { x: area.left + area.width * fx, y: area.top + area.height * fy };
          if (outside(point)) {
            bgPoint = point;
            break;
          }
        }
        if (bgPoint) break;
      }
    }
    check(Boolean(bgPoint), '23.5: найдена точка фона в свободной области для пробы', { bgPoint, area });
    const bgBefore = await fullShot(page);
    const bgExpected = await pixelAt(bgBefore, bgPoint.x, bgPoint.y, 1024, 768);
    await page.mouse.click(bgPoint.x, bgPoint.y);
    await page.waitForTimeout(360);
    const bgInfo = await compositionDom(page);
    const bgRgb = (bgInfo.readout.data.rgb ?? '').split(',').map(Number);
    check(
      bgInfo.readout.data.kind === 'picker' && bgInfo.readout.data.source === 'stage' &&
        bgRgb.length === 3 && bgRgb.every((value, index) => Math.abs(value - bgExpected.rgba[index]) <= 3),
      '23.5: проба прозрачного фона считается по CSS-стопам и совпадает с экраном (±3/255)',
      { readout: bgInfo.readout.text, rgb: bgRgb, expected: bgExpected.rgba, point: bgPoint },
    );
    const bgExpectedFormula = compositionStageColor(
      bgPoint.x - info.overlay.rect.left + (info.overlay.rect.left - info.overlay.rect.left),
      bgPoint.y,
      1024,
      768,
      50,
      50,
    );
    // Вычисленный по формуле цвет должен быть в том же нейтральном диапазоне (не чёрный/белый мусор).
    check(
      bgRgb.every((value) => value >= 90 && value <= 175) && Math.max(...bgRgb) - Math.min(...bgRgb) <= 8,
      '23.5: фоновая проба — нейтральный серый градиент студии, а не мусор/чёрный кадр',
      { bgRgb, formulaProbe: bgExpectedFormula },
    );
    await fullShot(page, 'stage23-picker-background.png');

    // Проба в «2 тонах» — уже квантованный цвет кадра (0 или 255).
    await page.evaluate(() => document.querySelector('[data-analysis-mode="tones2"]')?.click());
    await page.waitForTimeout(420);
    await page.mouse.click(modelPoint.x, modelPoint.y);
    await page.waitForTimeout(360);
    const toneInfo = await compositionDom(page);
    const toneRgb = (toneInfo.readout.data.rgb ?? '').split(',').map(Number);
    check(
      toneInfo.readout.data.kind === 'picker' && toneRgb.length === 3 && toneRgb.every((value) => value <= 1 || value >= 254),
      '23.5: в «2 тонах» пипетка честно показывает квантованный цвет (0 или 255 по каналам)',
      { rgb: toneRgb, readout: toneInfo.readout.text },
    );
    await page.evaluate(() => document.querySelector('[data-analysis-mode="original"]')?.click());
    await page.waitForTimeout(260);
    // Выключаем пипетку — вращение снова работает.
    await compositionToggle(page, 'picker');
    const yawBefore = (await readStateAfterSave(page, 260)).yaw;
    await page.mouse.move(area.left + area.width * 0.4, area.top + area.height * 0.4);
    await page.mouse.down();
    await page.mouse.move(area.left + area.width * 0.4 + 90, area.top + area.height * 0.4 + 8, { steps: 8 });
    await page.mouse.up();
    await page.waitForTimeout(420);
    const after = await readStateAfterSave(page, 360);
    check(Math.abs(after.yaw - yawBefore) > 1, '23.5: после выключения «Пипетки» вращение холста снова работает', { yawBefore, yawAfter: after.yaw });
  });

  /* --- 23.6 Силуэт: матовый тёмный кадр, светлый фон, «Для рисования», PNG --- */
  await withSession({ viewport: PORTRAIT, desktop: true, seed: { ...DEFAULT_STATE, hasRotated: true } }, async ({ page }) => {
    await installShareStub(page, 'resolve');
    const baseline = await sceneShot(page);
    const baselineStats = await analysisStats(baseline);
    const baseFull = await fullShot(page, 'stage23-silhouette-off.png');
    const baseBg = await pixelAt(baseFull, 4, 600, PORTRAIT.width, PORTRAIT.height);
    await compositionOpen(page);
    await compositionTab(page, 'composition');
    await compositionToggle(page, 'silhouette');
    await page.waitForTimeout(420);
    const on = await compositionDom(page);
    const silhouetteShot = await sceneShot(page, 'stage23-silhouette-scene.png');
    const silhouetteStats = await analysisStats(silhouetteShot);
    const onFull = await fullShot(page, 'stage23-silhouette-on.png');
    const onBg = await pixelAt(onFull, 4, 600, PORTRAIT.width, PORTRAIT.height);
    check(
      on.tools.silhouette.ariaPressed === 'true' && on.app.silhouette === 'true' && on.appBackground === 'rgb(218, 218, 214)',
      '23.6: силуэт включается — aria-pressed=true, data-silhouette=true, фон #dadad6',
      { pressed: on.tools.silhouette.ariaPressed, app: on.app.silhouette, bg: on.appBackground },
    );
    check(
      onBg.rgba[0] === 218 && onBg.rgba[1] === 218 && onBg.rgba[2] === 214 && onBg.rgba[3] === 255 && onBg.rgba.join(',') !== baseBg.rgba.join(','),
      '23.6: в режиме силуэта экран показывает светлое нейтральное поле #dadad6 (пиксель фона)',
      { onBg: onBg.rgba, baseBg: baseBg.rgba },
    );
    check(
      silhouetteStats.interior > 100000 && Math.abs(silhouetteStats.interior - baselineStats.interior) / baselineStats.interior < 0.05 &&
        silhouetteStats.sd < 4 && silhouetteStats.mean > 20 && silhouetteStats.mean < 70 && silhouetteStats.chromaMax <= 14,
      '23.6: модель рисуется однотонным матовым тёмным силуэтом без светотени и бликов (СКО яркости < 4, средняя ≈ 39)',
      { baseline: { interior: baselineStats.interior, mean: baselineStats.mean, sd: baselineStats.sd, chroma: baselineStats.chromaMax }, silhouette: { interior: silhouetteStats.interior, mean: silhouetteStats.mean, sd: silhouetteStats.sd, chroma: silhouetteStats.chromaMax } },
    );
    // Маркеры ламп (учебные aids) в силуэте не видны: цветных пикселей нет.
    check(
      silhouetteStats.colored === silhouetteStats.interior && silhouetteStats.chromaMax <= 14,
      '23.6: маркеры источников света скрыты в режиме силуэта',
      { colored: silhouetteStats.colored, interior: silhouetteStats.interior, chromaMax: silhouetteStats.chromaMax },
    );
    // Силуэт поверх включённого «Анализа»: проход силуэта приоритетнее тонального шейдера.
    await compositionTab(page, 'tone');
    await page.evaluate(() => document.querySelector('[data-analysis-mode="tones2"]')?.click());
    await page.waitForTimeout(420);
    const overAnalysis = await analysisStats(await sceneShot(page));
    check(
      overAnalysis.sd < 4 && overAnalysis.mean > 20 && overAnalysis.mean < 70,
      '23.6: при включённом «2 тона» экран всё равно показывает силуэт (без чёрно-белых клякс анализа)',
      { mean: overAnalysis.mean, sd: overAnalysis.sd },
    );
    await page.evaluate(() => document.querySelector('[data-analysis-mode="original"]')?.click());
    await page.waitForTimeout(240);
    await compositionTab(page, 'composition');

    // «Для рисования» временно снимает силуэт и оверлей, возвращая чистый PBR-кадр.
    await page.keyboard.press('Escape');
    await page.waitForTimeout(260);
    await page.locator('#drawing-start').click();
    await page.waitForFunction(() => document.getElementById('app').dataset.mode === 'drawing', null, { timeout: 5000 });
    await page.waitForTimeout(420);
    const drawingDom = await compositionDom(page);
    const drawingStats = await analysisStats(await sceneShot(page, 'stage23-silhouette-drawing.png'));
    check(
      drawingDom.app.silhouette === 'false' && drawingDom.overlay.hidden === true && drawingStats.sd > 20 && drawingStats.mean > 70,
      '23.6: «Для рисования» временно снимает силуэт и скрывает оверлей — кадр снова обычная светотеневая модель',
      { silhouette: drawingDom.app.silhouette, overlayHidden: drawingDom.overlay.hidden, mean: drawingStats.mean, sd: drawingStats.sd },
    );
    await page.locator('#drawing-return').click();
    await page.waitForFunction(() => document.getElementById('app').dataset.mode === 'normal', null, { timeout: 5000 });
    await page.waitForTimeout(460);
    const returnedStats = await analysisStats(await sceneShot(page));
    const returnedDom = await compositionDom(page);
    check(
      returnedDom.app.silhouette === 'true' && returnedStats.sd < 4 && returnedStats.mean > 20 && returnedStats.mean < 70,
      '23.6: после выхода из «Для рисования» силуэт возвращается',
      { silhouette: returnedDom.app.silhouette, mean: returnedStats.mean, sd: returnedStats.sd },
    );
    // PNG 1:1 в режиме силуэта: 2360×2360, светлый фон, тёмный силуэт без интерфейса/маркеров.
    await compositionOpen(page);
    await compositionTab(page, 'composition');
    await compositionChooseFrame(page, '1:1');
    const stateBeforeExport = await readStateAfterSave(page, 300);
    const onBeforePng = await sceneShot(page);
    const exported = await compositionExport(page, '1:1', 1);
    const pngComp = await photoComposition(exported.buffer);
    const pngCorner = await pixelAt(exported.buffer, 3, 3, 2360, 2360);
    const pngStats = await opaqueStats(exported.buffer);
    fs.writeFileSync(path.join(OUT, 'stage23-silhouette-photo-1-1.png'), exported.buffer);
    metrics.artifacts['stage23-silhouette-photo-1-1.png'] = exported.buffer.length;
    check(
      pngComp.width === 2360 && pngComp.height === 2360 && pngStats.nonOpaque === 0 &&
        Math.abs(pngCorner.rgba[0] - 218) <= 2 && Math.abs(pngCorner.rgba[1] - 218) <= 2 && Math.abs(pngCorner.rgba[2] - 214) <= 2,
      '23.6: PNG 1:1 в силуэте — 2360×2360, непрозрачный, фон светлый нейтральный #dadad6',
      { comp: pngComp, corner: pngCorner.rgba, nonOpaque: pngStats.nonOpaque },
    );
    // Тёмный силуэт занимает разумную долю кадра (не весь кадр и не пустой).
    const darkFraction = 1 - pngStats.meanLuma / 218;
    check(
      pngStats.sdLuma > 30 && darkFraction > 0.08 && darkFraction < 0.7,
      '23.6: в PNG силуэта есть тёмная модель на светлом поле (доля тёмного > 8%, без интерфейса на весь кадр)',
      { mean: pngStats.meanLuma, sd: pngStats.sdLuma, darkFraction: +darkFraction.toFixed(3) },
    );
    const afterExportDom = await compositionDom(page);
    const afterExportScene = await sceneShot(page);
    const sceneRestored = await diffShots(onBeforePng, afterExportScene);
    check(
      JSON.stringify(await readStateAfterSave(page, 260)) === JSON.stringify(stateBeforeExport) &&
        afterExportDom.app.silhouette === 'true' && sceneRestored.diffPixels === 0,
      '23.6: экспорт PNG в силуэте не меняет состояние и экранный кадр',
      { restoredDiff: sceneRestored.diffPixels },
    );
    // Снимаем рамку-ориентир (это только SVG-оверлей), чтобы сравнить чистый кадр без него.
    await compositionChooseFrame(page, 'free');
    await page.waitForTimeout(260);
    // Выключаем силуэт: кадр попиксельно прежний (0 отличий).
    await compositionToggle(page, 'silhouette');
    await page.waitForTimeout(420);
    const offDom = await compositionDom(page);
    const offShot = await sceneShot(page);
    const restored = await diffShots(baseline, offShot);
    check(
      offDom.tools.silhouette.ariaPressed === 'false' && offDom.app.silhouette === 'false' && restored.diffPixels === 0 && restored.maxDiff === 0,
      '23.6: выключение силуэта возвращает попиксельно прежний кадр (0 отличий)',
      restored,
    );
    // PNG без силуэта совпадает с эталоном (тот же кадр, что и до включения).
    const secondExport = await compositionExport(page, '1:1', 2);
    const plainDiff = await diffShots(exported.buffer, secondExport.buffer);
    check(plainDiff.diffPixels > 10000 || plainDiff.maxDiff > 10, '23.6: PNG без силуэта отличается от PNG в силуэте (светотень и серый фон вернулись)', { diffPixels: plainDiff.diffPixels, maxDiff: plainDiff.maxDiff });
  });

  /* --- 23.7 Состояние, история, миграция v7→v8, синхронизация вкладок --- */
  await withSession({ viewport: PORTRAIT, desktop: true, seed: { ...DEFAULT_STATE, hasRotated: true } }, async ({ page }) => {
    await compositionOpen(page);
    await compositionTab(page, 'composition');
    await compositionChooseGuide(page, 'thirds');
    let saved = await readStateAfterSave(page, 280);
    check(saved.composition.guide === 'thirds' && saved.composition.frame === 'free' && saved.composition.silhouette === false, '23.7: выбор «Трети» — один шаг истории и сохранение', { composition: saved.composition });
    await compositionChooseFrame(page, '2:3');
    saved = await readStateAfterSave(page, 280);
    check(saved.composition.frame === '2:3', '23.7: выбор рамки 2:3 сохраняется', { composition: saved.composition });
    await compositionToggle(page, 'silhouette');
    saved = await readStateAfterSave(page, 280);
    check(saved.composition.silhouette === true, '23.7: включение силуэта сохраняется', { composition: saved.composition });
    // Вкладки и инструменты — без шага истории.
    await compositionTab(page, 'tone');
    await compositionTab(page, 'composition');
    await compositionToggle(page, 'sighting');
    await compositionToggle(page, 'picker');
    await compositionToggle(page, 'picker');
    await page.keyboard.press('Control+z');
    await page.waitForTimeout(320);
    saved = await readStateAfterSave(page, 260);
    check(
      saved.composition.silhouette === false && saved.composition.guide === 'thirds' && saved.composition.frame === '2:3',
      '23.7: Undo после трёх изменений возвращает только silhouette (вкладки/инструменты шагов не создавали)',
      { composition: saved.composition },
    );
    const afterUndoDom = await compositionDom(page);
    check(
      afterUndoDom.tools.silhouette.ariaPressed === 'false' && afterUndoDom.overlay.guideCount === 4 && afterUndoDom.overlay.frame !== null,
      '23.7: Undo синхронно обновляет кнопки и SVG-оверлей',
      { silhouette: afterUndoDom.tools.silhouette.ariaPressed, guides: afterUndoDom.overlay.guideCount },
    );
    await page.keyboard.press('Control+z');
    await page.waitForTimeout(320);
    await page.keyboard.press('Control+z');
    await page.waitForTimeout(320);
    saved = await readStateAfterSave(page, 260);
    check(
      saved.composition.guide === 'none' && saved.composition.frame === 'free' && saved.composition.silhouette === false &&
        (await page.locator('#undo').isDisabled()) === true,
      '23.7: последующие Undo возвращают «Нет» и «Свободно»; история пуста',
      { composition: saved.composition, undoDisabled: await page.locator('#undo').isDisabled() },
    );
    await compositionChooseGuide(page, 'diagonals');
    await compositionChooseFrame(page, '4:5');
    await compositionToggle(page, 'silhouette');
    await readStateAfterSave(page, 300);
    await page.keyboard.press('Escape');
    await page.waitForTimeout(240);
    const beforeReload = await compositionDom(page);
    check(
      beforeReload.overlay.hidden === false && beforeReload.overlay.guideCount === 6 && beforeReload.overlay.frame !== null && beforeReload.panel.hidden === true,
      '23.7: после закрытия панели направляющие и рамка остаются видны на сцене',
      { overlayHidden: beforeReload.overlay.hidden, guides: beforeReload.overlay.guideCount, frame: beforeReload.overlay.frame },
    );
    await reloadScene(page);
    const reloaded = await compositionDom(page);
    check(
      reloaded.app.silhouette === 'true' && reloaded.overlay.hidden === false && reloaded.overlay.guideCount === 6 && reloaded.overlay.frame !== null && reloaded.panel.hidden === true,
      '23.7: направляющие, рамка и силуэт переживают перезагрузку (композиция в снимке v8)',
      { app: reloaded.app, overlay: { hidden: reloaded.overlay.hidden, guides: reloaded.overlay.guideCount, frame: reloaded.overlay.frame } },
    );
    await compositionOpen(page);
    await compositionTab(page, 'composition');
    const reopened = await compositionDom(page);
    check(
      reopened.tools.silhouette.ariaPressed === 'true' && reopened.guideButtons.find((b) => b.id === 'diagonals')?.ariaPressed === 'true' &&
        reopened.frameButtons.find((b) => b.id === '4:5')?.ariaPressed === 'true' && reopened.tools.sighting.ariaPressed === 'false' && reopened.readout.text === 'Выберите инструмент',
      '23.7: после перезагрузки панель показывает сохранённые настройки; инструменты сняты, readout пуст',
      { silhouette: reopened.tools.silhouette.ariaPressed, readout: reopened.readout.text },
    );
  });

  // Миграция реалистичного снимка v7 при первом действии в v8.
  const v7Seed = {
    version: 7,
    yaw: 48,
    pitch: 5,
    zoom: 1.37,
    panX: 0.2,
    panY: -0.1,
    azimuth: 100,
    elevation: 20,
    primaryLight: { enabled: true, intensity: 135, color: '#aabbcc', type: 'bulb', modifier: 'octabox' },
    secondLight: { enabled: true, intensity: 70, color: 'cool', azimuth: 210, elevation: -15, type: 'sun', modifier: 'none' },
    thirdLight: { enabled: false, intensity: 40, color: 'warm', azimuth: 240, elevation: 8, type: 'spot', modifier: 'beauty' },
    subject: 'david',
    backdrop: { id: 'paper', color: '#ece5d8' },
    surface: { id: 'marble', color: '#34373c' },
    hasRotated: true,
    analysis: { mode: 'tones3', threshold: 63, squint: 35, mirrored: false },
  };
  await withSession({ viewport: PORTRAIT, desktop: true, seed: v7Seed }, async ({ page }) => {
    const rawBefore = await page.evaluate((key) => localStorage.getItem(key), KEY);
    const domBefore = await compositionDom(page);
    check(domBefore.app.silhouette === 'false' && domBefore.overlay.hidden === true, '23.7: снимок v7 загружается без силуэта и направляющих', { silhouette: domBefore.app.silhouette });
    check(rawBefore !== null && JSON.parse(rawBefore).version === 7, '23.7: до первого действия сырой снимок v7 в localStorage не переписан');
    await compositionOpen(page);
    await compositionTab(page, 'composition');
    const beforeAction = await readStateAfterSave(page, 260);
    check(beforeAction.version === 7, '23.7: открытие панели и вкладки не перезаписывает снимок v7');
    await compositionChooseGuide(page, 'golden');
    const migrated = await readStateAfterSave(page, 320);
    check(
      migrated.version === 8 && migrated.composition.guide === 'golden' && migrated.composition.frame === 'free' && migrated.composition.silhouette === false,
      '23.7: первое действие сохраняет снимок как v8 с выбранными направляющими и дефолтной композицией',
      { version: migrated.version, composition: migrated.composition },
    );
    // Сравниваем поля ламп по значениям, а не JSON.stringify: validateState
    // пересобирает объект лампы в каноническом порядке ключей (type/modifier
    // раньше azimuth/elevation), и побайтовое сравнение JSON давало бы ложное
    // различие при тех же самых настройках.
    const sameLamp = (a, b) =>
      Boolean(a && b) &&
      a.enabled === b.enabled &&
      a.intensity === b.intensity &&
      a.color === b.color &&
      a.type === b.type &&
      a.modifier === b.modifier &&
      a.azimuth === b.azimuth &&
      a.elevation === b.elevation;
    check(
      migrated.yaw === v7Seed.yaw && migrated.pitch === v7Seed.pitch && Math.abs(migrated.zoom - v7Seed.zoom) < 0.0001 &&
        Math.abs(migrated.panX - v7Seed.panX) < 0.0001 && Math.abs(migrated.panY - v7Seed.panY) < 0.0001 &&
        migrated.azimuth === 100 && migrated.elevation === 20 && migrated.subject === 'david' &&
        migrated.backdrop?.id === 'paper' && migrated.surface?.id === 'marble' &&
        migrated.analysis.mode === 'tones3' && migrated.analysis.threshold === 63 && migrated.analysis.squint === 35 &&
        sameLamp(migrated.primaryLight, v7Seed.primaryLight) &&
        sameLamp(migrated.secondLight, v7Seed.secondLight) &&
        sameLamp(migrated.thirdLight, v7Seed.thirdLight) &&
        migrated.hasRotated === true,
      '23.7: миграция v7→v8 сохраняет все прежние поля (поза, три лампы, модель, фон, поверхность, анализ, hasRotated)',
      { migrated },
    );
  });

  // Синхронизация между вкладками: storage-событие обновляет композицию без шага истории.
  {
    const context = await browser.newContext({ viewport: PORTRAIT, deviceScaleFactor: DPR, hasTouch: false, acceptDownloads: true });
    const errors = [];
    const watch = (page, name) => {
      page.on('console', (msg) => msg.type() === 'error' && errors.push(`${name}: ${msg.text()}`));
      page.on('pageerror', (error) => errors.push(`${name}: ${error.message}`));
    };
    try {
      const pageA = await context.newPage();
      const pageB = await context.newPage();
      watch(pageA, 'A');
      watch(pageB, 'B');
      await pageA.goto(BASE_URL, { waitUntil: 'domcontentloaded' });
      await waitReady(pageA);
      await pageB.goto(BASE_URL, { waitUntil: 'domcontentloaded' });
      await waitReady(pageB);
      await compositionOpen(pageA);
      await compositionTab(pageA, 'composition');
      await compositionChooseGuide(pageA, 'golden');
      await pageB.waitForFunction(() => document.querySelector('#composition-overlay:not([hidden]) .composition-guide-golden, #composition-overlay .composition-guides-golden'), null, { timeout: 5000 }).catch(() => {});
      await pageB.waitForTimeout(420);
      const bAfter = await compositionDom(pageB);
      check(
        bAfter.overlay.hidden === false && bAfter.overlay.guideCount === 4 && bAfter.overlay.guides.some((line) => Math.abs(line.x1 - bAfter.overlay.viewBox.width * (1 - (Math.sqrt(5) - 1) / 2)) < 0.1),
        '23.7: storage-событие из вкладки A доходит до B: золотые направляющие появились без перезагрузки и без открытой панели B',
        { overlay: { hidden: bAfter.overlay.hidden, guides: bAfter.overlay.guideCount } },
      );
      check(
        (await pageB.locator('#undo').isDisabled()) === true,
        '23.7: принятая из другой вкладки композиция не создаёт шаг истории в B',
      );
      await compositionChooseFrame(pageA, '2:3');
      await pageA.waitForTimeout(360);
      const bFramed = await compositionDom(pageB);
      check(bFramed.overlay.frame !== null && Math.abs(bFramed.overlay.frame.width / bFramed.overlay.frame.height - 1572 / 2358) < 0.01, '23.7: рамка 2:3 из A приходит в B через storage', { frame: bFramed.overlay.frame });
      // Отмена в A возвращает рамку — B обновляется.
      await pageA.keyboard.press('Control+z');
      await pageA.waitForTimeout(420);
      const bUndone = await compositionDom(pageB);
      check(bUndone.overlay.frame === null && bUndone.overlay.guideCount === 4, '23.7: отмена в A доходит до B (рамка снята, направляющие остались)', { frame: bUndone.overlay.frame, guides: bUndone.overlay.guideCount });
      check(errors.length === 0, '23.7: синхронизация вкладок без ошибок консоли', { errors });
    } finally {
      await context.close();
    }
  }

  /* --- 23.8 Доступность: вкладки, клавиатура, фокус, Escape --- */
  await withSession({ viewport: PORTRAIT, desktop: true, seed: { ...DEFAULT_STATE, hasRotated: true } }, async ({ page }) => {
    await compositionOpen(page);
    const toneFocused = await compositionDom(page);
    check(
      toneFocused.tabs.buttons[0].ariaSelected === 'true' && toneFocused.tabs.buttons[1].ariaSelected === 'false' &&
        toneFocused.tabs.buttons[0].tabIndex === 0 && toneFocused.tabs.buttons[1].tabIndex === -1 && toneFocused.tabs.compositionHidden === true,
      '23.8: по умолчанию активна вкладка «Тон» (roving tabindex, aria-selected), «Композиция» скрыта',
      { tabs: toneFocused.tabs.buttons.map((b) => ({ id: b.id, sel: b.ariaSelected, tabIndex: b.tabIndex })), compositionHidden: toneFocused.tabs.compositionHidden },
    );
    await page.locator('#analysis-tab-tone').focus();
    await page.keyboard.press('ArrowRight');
    await page.waitForTimeout(260);
    let info = await compositionDom(page);
    check(
      info.activeElement === 'analysis-tab-composition' && info.tabs.buttons[1].ariaSelected === 'true' && info.tabs.buttons[0].ariaSelected === 'false' &&
        info.tabs.buttons[1].tabIndex === 0 && info.tabs.buttons[0].tabIndex === -1 && info.tabs.compositionHidden === false && info.tabs.toneHidden === true,
      '23.8: стрелка вправо переключает на вкладку «Композиция», фокус и aria-selected следуют за вкладкой',
      { active: info.activeElement, tabs: info.tabs },
    );
    await page.keyboard.press('ArrowLeft');
    await page.waitForTimeout(240);
    info = await compositionDom(page);
    check(info.activeElement === 'analysis-tab-tone' && info.tabs.compositionHidden === true, '23.8: стрелка влево возвращает на «Тон»');
    await page.keyboard.press('Space');
    await page.waitForTimeout(200);
    await page.keyboard.press('ArrowRight');
    await page.waitForTimeout(240);
    info = await compositionDom(page);
    check(info.tabs.compositionHidden === false, '23.8: Space на активной вкладке не ломает переключение; вкладка «Композиция» открывается с клавиатуры');

    // Фокус на чипе «Трети», Enter — выбор без шага истории; Escape закрывает панель и возвращает фокус.
    await page.locator('button[data-composition-guide="thirds"]').focus();
    await page.keyboard.press('Enter');
    await page.waitForTimeout(300);
    info = await compositionDom(page);
    check(info.panelData.compositionGuide === 'thirds' && info.overlay.guideCount === 4, '23.8: Enter на чипе «Трети» включает направляющие', { guide: info.panelData.compositionGuide });
    await page.keyboard.press('Control+z');
    await page.waitForTimeout(320);
    info = await compositionDom(page);
    check(info.panelData.compositionGuide === 'none' && info.overlay.hidden === true, '23.8: Ctrl+Z отменяет выбор направляющих с клавиатуры', { guide: info.panelData.compositionGuide });
    await compositionToggle(page, 'sighting');
    await page.locator('#composition-sighting').focus();
    await page.keyboard.press('Escape');
    await page.waitForTimeout(300);
    info = await compositionDom(page);
    check(
      info.panel.hidden === true && info.activeElement === 'analysis-trigger' && info.overlay.hidden === true && info.overlay.childCount === 0 && info.tools.sighting.ariaPressed === 'false' && info.readout.text === 'Выберите инструмент',
      '23.8: Escape при активном «Визире» закрывает панель, снимает инструмент/оверлей/readout и возвращает фокус на «Анализ»',
      { active: info.activeElement, overlayHidden: info.overlay.hidden, tool: info.tools.sighting.ariaPressed, readout: info.readout.text },
    );
    // Повторное открытие: вкладка остаётся «Композиция», инструменты сняты.
    await compositionOpen(page);
    info = await compositionDom(page);
    check(
      info.panelData.analysisTab === 'composition' && info.tabs.compositionHidden === false && info.tools.sighting.ariaPressed === 'false' && info.tools.picker.ariaPressed === 'false',
      '23.8: повторное открытие панели сохраняет вкладку «Композиция», но инструменты сняты',
      { tab: info.panelData.analysisTab, tools: { sighting: info.tools.sighting.ariaPressed, picker: info.tools.picker.ariaPressed } },
    );
    // Подсказка readout озвучивается: role=status и aria-live=polite (атрибуты проверены в матрице).
    await compositionToggle(page, 'silhouette');
    await page.waitForTimeout(320);
    const liveText = await page.locator('#sr-status').textContent();
    check(liveText === 'Силуэт включён.', '23.8: дискретное действие композиции озвучивается в общем live-регионе', { liveText });
    await compositionToggle(page, 'silhouette');
  });

  /* --- 23.9 D-03: тональный анализ не захватывает выбранный фон; D-08: fallback без half-float --- */
  const paperSeed = { ...DEFAULT_STATE, hasRotated: true, backdrop: { id: 'paper', color: '#ece5d8' } };
  await withSession({ viewport: PORTRAIT, desktop: true, seed: paperSeed }, async ({ page }) => {
    const base = await sceneShot(page);
    const baseStats = await analysisStats(base);
    const baseFull = await fullShot(page, 'stage23-d03-paper-original.png');
    await compositionOpen(page);
    await page.evaluate(() => document.querySelector('[data-analysis-mode="tones2"]')?.click());
    await page.waitForTimeout(460);
    const toneShot = await sceneShot(page, 'stage23-d03-paper-tones2.png');
    const toneStats = await analysisStats(toneShot);
    const toneFull = await fullShot(page, 'stage23-d03-paper-tones2-full.png');
    const toneBg = await pixelAt(toneFull, 30, 150, PORTRAIT.width, PORTRAIT.height);
    const baseBg = await pixelAt(baseFull, 30, 150, PORTRAIT.width, PORTRAIT.height);
    const nonBinary = toneStats.hist.reduce((sum, count, level) => sum + (level === 0 || level === 255 ? 0 : count), 0);
    // Базовый кадр с выбранной «Бумагой» непрозрачен почти целиком (циклорама
    // закрывает кадр), а тональная мишень обязана содержать только модель:
    // фон из неё исключён и остаётся прозрачным (CSS-градиент страницы).
    const shotPixels = baseStats.width * baseStats.height;
    check(
      baseStats.interior > shotPixels * 0.5 &&
        toneStats.interior > 100000 &&
        toneStats.interior < baseStats.interior * 0.75,
      '23.9: D-03 — «Бумага» + «2 тона»: analysis-мишень содержит только модель, фон не квантуется вместе с ней',
      { baseInterior: baseStats.interior, toneInterior: toneStats.interior, shotPixels },
    );
    check(
      nonBinary === 0 && toneStats.semi < toneStats.interior * 0.05,
      '23.9: D-03 — все непрозрачные пиксели модели в «2 тонах» ровно 0 или 255; фон прозрачен, без полупрозрачной пелены',
      { nonBinary, toneSemi: toneStats.semi, baseSemi: baseStats.semi },
    );
    // В «Оригинале» выбранная «Бумага» — это светлый тёплый 3D-задник, а в
    // «2 тонах» фон обязан быть прозрачным и показывать спокойный нейтральный
    // CSS-градиент страницы (те же stop-ы и центр, что у EXPORT_BACKGROUND).
    // Поэтому сверяем тон-фон с независимой формулой CSS-градиента (а не с
    // бумажным пикселем «Оригинала»), заодно убеждаясь, что бумага исчезла.
    const sceneCenter = await page.evaluate(() => {
      const style = getComputedStyle(document.getElementById('app'));
      return {
        x: parseFloat(style.getPropertyValue('--scene-x')) || 50,
        y: parseFloat(style.getPropertyValue('--scene-y')) || 38,
      };
    });
    const expectedBg = compositionStageColor(30, 150, PORTRAIT.width, PORTRAIT.height, sceneCenter.x, sceneCenter.y);
    const bgSpread = Math.max(toneBg.rgba[0], toneBg.rgba[1], toneBg.rgba[2]) - Math.min(toneBg.rgba[0], toneBg.rgba[1], toneBg.rgba[2]);
    check(
      toneBg.rgba[3] === 255 &&
        toneBg.rgba.slice(0, 3).every((value, index) => Math.abs(value - expectedBg[index]) <= 3) &&
        bgSpread <= 8 &&
        Math.max(
          Math.abs(toneBg.rgba[0] - baseBg.rgba[0]),
          Math.abs(toneBg.rgba[1] - baseBg.rgba[1]),
          Math.abs(toneBg.rgba[2] - baseBg.rgba[2]),
        ) > 10,
      '23.9: D-03 — в «2 тонах» выбранная «Бумага» не квантуется: на экране спокойный нейтральный CSS-градиент (по формуле), отличный от бумажного фона «Оригинала»',
      { toneBg: toneBg.rgba, expectedBg, baseBg: baseBg.rgba, sceneCenter, bgSpread },
    );
    await page.evaluate(() => document.querySelector('[data-analysis-mode="original"]')?.click());
    await page.waitForTimeout(420);
    const originalAgain = await sceneShot(page);
    const diff = await diffShots(base, originalAgain);
    check(diff.diffPixels === 0 && diff.maxDiff === 0, '23.9: D-03 — возврат к «Оригиналу» даёт попиксельно прежний фон и кадр (0 отличий)', diff);
  });

  // D-08: подмена getExtension → null для half-float/float не ломает сцену и «Оригинал».
  const d08Init = () => {
    const originalGetExtension = WebGL2RenderingContext.prototype.getExtension;
    WebGL2RenderingContext.prototype.getExtension = function patched(name) {
      if (name === 'EXT_color_buffer_half_float' || name === 'EXT_color_buffer_float') return null;
      return originalGetExtension.call(this, name);
    };
    const originalGetParameter = WebGL2RenderingContext.prototype.getParameter;
    WebGL2RenderingContext.prototype.getParameter = function patched(pname) {
      if (pname === 0x8d57) return 0;
      return originalGetParameter.call(this, pname);
    };
  };
  await withSession({ viewport: PORTRAIT, desktop: true, init: d08Init, seed: { ...DEFAULT_STATE, hasRotated: true } }, async ({ page }) => {
    const base = await sceneShot(page);
    const baseStats = await analysisStats(base);
    check(baseStats.interior > 100000 && baseStats.sd > 15, '23.9: D-08 — без half-float/float и MSAA обычная сцена рисуется корректно (не чёрный кадр)', { interior: baseStats.interior, sd: baseStats.sd });
    await compositionOpen(page);
    await page.evaluate(() => document.querySelector('[data-analysis-mode="tones2"]')?.click());
    await page.waitForTimeout(460);
    const tone = await analysisStats(await sceneShot(page));
    const nonBinary = tone.hist.reduce((sum, count, level) => sum + (level === 0 || level === 255 ? 0 : count), 0);
    check(
      tone.interior > 100000 && nonBinary === 0 && tone.hist[0] > 1000 && tone.hist[255] > 1000,
      '23.9: D-08 — на 8-битном fallback без MSAA «2 тона» работает: модель нарисована, пиксели только 0/255',
      { interior: tone.interior, binary: tone.hist[0] + tone.hist[255], nonBinary },
    );
    await page.evaluate(() => document.querySelector('[data-analysis-mode="original"]')?.click());
    await page.waitForTimeout(420);
    const diff = await diffShots(base, await sceneShot(page));
    check(diff.diffPixels === 0 && diff.maxDiff === 0, '23.9: D-08 — после fallback-анализа «Оригинал» возвращает исходный кадр (0 отличий)', diff);
  });

  /* --- Итог раздела --- */
  const artifacts = fs
    .readdirSync(OUT)
    .filter((file) => file.startsWith('stage23-') && file.endsWith('.png'))
    .sort();
  record(section, 'artifacts', artifacts);
  check(
    artifacts.includes('stage23-view-320x568.png') &&
      artifacts.includes('stage23-view-390x844.png') &&
      artifacts.includes('stage23-view-430x932.png') &&
      artifacts.includes('stage23-view-844x390.png') &&
      artifacts.includes('stage23-view-768x1024.png') &&
      artifacts.includes('stage23-view-820x1180.png') &&
      artifacts.includes('stage23-view-1024x1366.png') &&
      artifacts.includes('stage23-view-1440x900.png') &&
      artifacts.includes('stage23-view-1920x1080.png') &&
      artifacts.includes('stage23-silhouette-on.png') &&
      artifacts.includes('stage23-sighting-measure.png') &&
      artifacts.includes('stage23-picker-model.png'),
    '23: артефакты stage23-*.png созданы для всех размеров и ключевых инструментов',
    { count: artifacts.length, artifacts },
  );
  log(section, `готово: снимков stage23-*.png — ${artifacts.length}`);
}

async function main() {
  fs.mkdirSync(OUT, { recursive: true });
  log('START', `LAN URL: ${BASE_URL}; Edge: ${EDGE}`);
  check(fs.existsSync(EDGE), 'исполняемый файл Edge найден', { EDGE });

  await checkHttp();

  browser = await chromium.launch({
    executablePath: EDGE,
    headless: true,
    args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
  });
  metrics.browser = await browser.version();
  await createAnalyzer();

  const shared = {};
  const allSections = [
    ['1. Портрет 820×1180', sectionPortraitFresh],
    ['2. Альбом 1180×820', sectionLandscapeFresh],
    ['3. Жесты и сохранение', sectionGestures],
    ['4. Свет на анфас (820×1180)', sectionFrontLighting],
    ['5. Управление светом', sectionLightControls],
    ['6. Хранилище: сбои и восстановление', sectionStorageRobustness],
    ['7. Отмена последнего изменения', sectionUndo],
    ['8. Режим «Для рисования»', sectionDrawingMode],
    ['9. Узкое окно 540×900', sectionNarrow],
    ['10. Увеличенный текст 200%', sectionTextScale],
    ['11. Снимок «В Фото» и запасной путь в «Файлы»', sectionPhotoSave],
    ['12. Приближение и перемещение кадра', sectionZoomPanFix],
    ['13. Второй источник (этап 4)', sectionSecondLight],
    ['14. Поворот после работы со светом', sectionRotationAfterLight],
    ['15. Выбор модели (этап 6)', sectionModelChoice],
    ['16. Анимация света (fix5)', sectionLightAnimation],
    ['17. Фон и поверхность (этап 7)', sectionBackdropSurface],
    ['18. Третий источник, RGB, типы и насадки', sectionLightStudioV5],
    [
      '19. Телефоны: портрет 390×844, альбом 844×390, малый 360×800, 320×568 и 568×320 при тексте 200%',
      sectionPhones,
    ],
    ['20. Синхронизация вкладок (ишак 6)', sectionTabSync],
    ['21. Загрузка модели: «Для рисования» и «В Фото» ждут (ишак 3)', sectionModelLoadingGate],
    ['22. Режим «Анализ»: 7 отображений, граница, прищур, зеркало (этап 22)', sectionAnalysis],
    ['23. Композиция и визирование (этап 23)', sectionComposition],
  ];
  // Для отладки можно прогнать только часть разделов: E2E_ONLY="7,8" (метрики тогда неполные).
  const only = (process.env.E2E_ONLY || '')
    .split(',')
    .map((value) => value.trim())
    .filter(Boolean);
  if (only.length > 0) metrics.partial = only;
  for (const [name, fn] of allSections) {
    if (only.length > 0 && !only.includes(name.split('.')[0].trim())) continue;
    log(name, '— начинаю');
    const before = checks;
    await fn(shared);
    metrics.sections[name] ??= {};
    metrics.sections[name].checks = checks - before;
    log(name, `— готово, проверок в разделе: ${checks - before}`);
  }

  metrics.finishedAt = new Date().toISOString();
  metrics.checks = checks;
  metrics.ok = only.length === 0;
  metrics.totalChecks = checks;
  fs.writeFileSync(path.join(OUT, only.length === 0 ? 'stage6-metrics.json' : 'stage6-metrics-partial.json'), JSON.stringify(metrics, null, 2));
  console.log(
    `\n${only.length === 0 ? 'ВСЕ ПРОВЕРКИ ПРОЙДЕНЫ' : 'ЧАСТИЧНЫЙ ПРОГОН ЗАВЕРШЁН'}: ${checks} проверок. Метрики: tests-artifacts/${only.length === 0 ? 'stage6-metrics.json' : 'stage6-metrics-partial.json'}`,
  );
}

try {
  await main();
} catch (error) {
  metrics.ok = false;
  metrics.error = error instanceof Error ? error.message : String(error);
  metrics.checks = checks;
  metrics.finishedAt = new Date().toISOString();
  try {
    fs.writeFileSync(path.join(OUT, 'stage6-metrics.json'), JSON.stringify(metrics, null, 2));
  } catch {
    /* ignore */
  }
  console.error(error instanceof Error ? error.stack || error.message : error);
  process.exitCode = 1;
} finally {
  if (analyzer) await analyzer.close().catch(() => {});
  if (browser) await browser.close().catch(() => {});
}
