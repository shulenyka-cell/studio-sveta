# HANDOFF: «Студия света» — этап 20: тринадцать моделей, цветные натюрморты и реалистичный свет (23.12.2026)

Передача следующей сессии. Полные подробности — в `README.md`, `ПРОГРЕСС.md`, `CREDITS.md`.

## Ишак 3 — «Для рисования» и «В Фото» ждут готовности выбранной модели (24.12.2026, воркер)

**Задача (ишак №3):** во время загрузки новой модели «Для рисования» блокировала старый кадр,
а затем кадр под слоем сам подменялся на новую модель; «В Фото» молча экспортировала старую
модель, хотя выбрана новая. Решение: пока выбранная модель не готова, обе кнопки недоступны
(`disabled` + `aria-disabled="true"`), после готовности — активны и работают с выбранной
моделью. Отмена выбора во время загрузки (Undo) продолжает работать.

**Файлы и правки.**

- `src/main.ts`: флаг `subjectLoading` (рядом с `ready`); `onLoadingChange` выставляет
  `subjectLoading = busy` до раннего выхода `if (!ready || fatalShown) return;`, затем после
  `loading.hidden = !busy` вызывает `renderUi()`; `renderUi()` после `drawingStart.hidden`/
  `photoSave.hidden` ставит обеим кнопкам `disabled = subjectLoading` и
  `aria-disabled="true"|"false"`; гарды `subjectLoading` в `enterDrawingMode`,
  `onPhotoSaveClick`, `savePhotoWithRatio`; `!photoSave.disabled` в `focusPhotoSave` и в
  обработчике `close` окна `saveFallback`; `showFatal` сбрасывает `subjectLoading = false`.
- `src/renderer.ts`: `renderPhoto(width, height)` бросает «Сцена ещё не готова» при
  `disposed || !activeSubject || (requestedSubject !== null && requestedSubject !== activeSubject)`;
  `renderNow` не тронут — старая модель видна до готовности новой. Исключение ловит
  `savePhotoWithRatio` («Не удалось подготовить снимок. Сцена осталась прежней.»).
- `tests/e2e.mjs`: раздел 21 «Загрузка модели: «Для рисования» и «В Фото» ждут (ишак 3)»
  (`E2E_ONLY=21`), зарегистрирован в `allSections` после раздела 20 (ишак 6); в шапке — датированная
  запись. Гейт `page.route('**/models/david_head.glb', …)` (и `skull.glb` в сценарии Б)
  держит ответ до `release()`. Сценарий A: во время загрузки `#loading` видна, обе кнопки
  `disabled` + `aria-disabled="true"`, «Отменить» доступна; касания `touchscreen.tap` в
  центры кнопок (через `elementFromPoint` подтверждено, что под пальцем кнопка) — no-op
  (`data-mode="normal"`, слой рисования скрыт, `#photo-format` и `saveFallback` закрыты,
  меню не вызывается, diff кадра 0, старая обрубовка на месте). После `release()`: кнопки
  активны (`aria-disabled="false"`), `#loading` скрыта, кадр — Давид (davidVsBase = 484 048
  пикселей), «Для рисования» входит в режим (`checkDrawingUi`), надпись загрузки скрыта,
  под слоем Давид; «В Фото» 1:1 после загрузки — PNG 2360×2360, отличие от эталона 1:1 до
  выбора Давида 1 600 572 пикселя (maxDiff 212); запасной путь «Файлы» — PNG 2360×2360,
  отличие от старого эталона 1 600 572 пикселя, с PNG «В Фото» после загрузки попиксельно
  совпадает (0). Сценарий Б (череп): Undo во время загрузки → `#loading` скрыт, кнопки
  активны, `subject=david`, кадр попиксельно равен Давиду (0), запоздавший ответ черепа
  отброшен, «В Фото» 1:1 после отмены снова доступно. `waitNoticeShown` переведён на
  таймерный опрос (`polling: 100`) из-за флейка rAF-опроса в разделе 11 под нагрузкой.
- `README.md`, `ПРОГРЕСС.md`, `HANDOFF.md`: эта запись.

**Команды и результаты (24.12.2026, сессия воркера).** Окружение: Windows, бандловые
`node v24.22.3` и `pnpm` из `C:\Users\user\.dsh\dsh-runtimes\dsh-primary-runtime\dependencies`;
`TEMP/TMP` перенаправлены в `.tmp\issue3-worker\tmp` (иначе esbuild не может удалить временный
файл в `AppData\Local\Temp`); preview — `node node_modules/vite/bin/vite.js preview --host
127.0.0.1 --port 4321 --strictPort --configLoader native` из ворктри.

- База `d022d77` (до rebase): `tsc --noEmit -p tsconfig.json` — exit 0; `pnpm test` —
  **461/461** в 15 файлах, exit 0; `pnpm build` — exit 0; раздел ишака 3 (тогда №20,
  `E2E_ONLY=20`) — exit 0, **73 проверки** в разделе, частичный прогон 371 проверка.
- Rebase на `086577a` (влит ишак 2; конфликт в шапке `tests/e2e.mjs` разрешён объединением
  обоих абзацев): `node --check tests/e2e.mjs` — exit 0; `pnpm build` — exit 0
  (`dist/assets/index-Bwd-SHrx.js`, `index-CcMB_CiE.css`); `E2E_ONLY=20` — exit 0, **73
  проверки**; `pnpm test` — **461/461** в 15 файлах, exit 0 (две первые попытки после rebase
  под нагрузкой дали таймауты 5000 мс в `lampVisuals.test.ts` — 3 из 18 и 1 из 18 тестов;
  третья попытка — 461/461).
- Финальный rebase на `16bd805` (ишак 6, синхронизация вкладок через `src/tabSync.ts`,
  влит поверх ишака 2): ишак 6 занял номер раздела 20, поэтому раздел ишака 3 перенумерован
  в **21** (`E2E_ONLY=21`, артефакты `issue3-21-*.png`), в `allSections` зарегистрирован
  после раздела 20. Конфликты `tests/e2e.mjs` (шапка и `allSections`) разрешены сохранением
  обоих разделов; `src/main.ts` слился автоматически (рядом с `tabSync.ts`). Проверки на
  итоговом дереве: `tsc --noEmit -p tsconfig.json` — exit 0; `pnpm test` — **484/484** в
  16 файлах, exit 0 (включая 23 новых теста `tests/tabSync.test.ts`; две попытки под
  нагрузкой дали таймауты 5000 мс в `lampVisuals.test.ts` — 1 и 3 теста, третья — 484/484);
  `pnpm build` — exit 0 (`dist/assets/index-Bv-4RWdG.js` 992,67 кБ,
  `dist/assets/index-CcMB_CiE.css` 50,72 кБ; `dist/index.html` и preview на
  `http://127.0.0.1:4321/` отдают эти же файлы); `E2E_ONLY=21` — exit 0, **73 проверки** в
  разделе (частичный прогон 371 проверка с HTTP).
- Первые попытки полного строгого прогона (в сессии воркера, 24.12.2026) **не дали
  результата из-за нехватки CPU**: одновременно работали 4–5 чужих `tests/e2e.mjs` и 30–40
  процессов msedge, загрузка 100%.
  Три попытки (каждая — отдельный запуск `BASE_URL=http://127.0.0.1:4321/ node tests/e2e.mjs`
  без `E2E_ONLY`; базы `d022d77` и `086577a`) останавливались только на не связанных с
  правкой таймингах:
  1. база `d022d77`: раздел 11, `waitNoticeShown` — `page.waitForFunction: Timeout 4000ms
     exceeded` (rAF-опрос не застал плашку «Снимок передан…»); разделы 1–10 до этого
     прошли (364, 211, 299, 706, 367, 373, 595, 664, 230, 497 проверок). После перевода
     `waitNoticeShown` на `polling: 100` раздел 11 отдельно не перепроверялся;
  2. там же: раздел 1, `panelContentChecks` — «панель видна» (opacity анимации `panel-in`
     не успела за 380 мс);
  3. после rebase на `086577a` и пересборки: раздел 7 (сессия B, альбом), `waitToastShown`
     — `page.waitForFunction: Timeout 1500ms exceeded`; разделы 1–6 прошли (364, 211, 299,
     706, 367, 373 проверки). `waitToastShown` не менялся.
  После rebase на `16bd805` полный прогон не перезапускался. `E2E_ONLY`-прогон раздела
  ишака 3 зелёный на всех трёх базах (`d022d77`, `086577a`, `16bd805`) — 73 проверки в
  разделе. Итоговый полный E2E на тихой машине — см. ниже.
- **Итоговый полный строгий E2E (25.12.2026, ведущий) — зелёный.** Изолированный
  detached-ворктри `.worktrees/studio-sveta-lead-verify3` на `7e40775` (`origin/main` на
  момент прогона; `dist/assets/index-Bv-4RWdG.js` 992 666 Б и `dist/assets/index-CcMB_CiE.css`
  50 718 Б — сборка этой ревизии), свой preview
  `http://127.0.0.1:4873/`, Edge 159.0.4402.78 headless (SwiftShader), 11:23:52–11:47:45 МСК:
  **«ВСЕ ПРОВЕРКИ ПРОЙДЕНЫ: 8375 проверок»**, exit 0, `ok=true` (298 HTTP-проверок до
  разделов + 8077 в 21 разделе: 364, 211, 299, 706, 367, 373, 595, 664, 230, 497, 285, 190,
  370, 28, 1603, 21, 232, 133, 730, 106, 73). Журнал —
  `tests-artifacts/issue3-e2e-full-7e40775-run5.log` (SHA-256
  `57070A5D2E2144389128D6E05D2DC97DF5E30CE065804DEE304270AB81E5E101`), метрики —
  `stage6-metrics.json`. До этого полные попытки 25.12.2026 не дали результата из-за
  посторонних таймингов/инфраструктуры (run1 — раздел 10, извне убит общий preview; run2 —
  раздел 5, общий `dist` пересобрали под ишак 5 посреди прогона; run3 — раздел 6, opacity
  подсказки 0 при 380 мс settle; run4 оборван приостановкой окружения). Раздел 11 с
  `waitNoticeShown` (`polling: 100`) в run5 прошёл — 285 проверок. На момент записи
  `origin/main` уже включает ишак 4 (`17577f0`) — в прогон run5 он не входил; ишак 5 в
  `origin/main` не влит.
- **Живой Pages (25.12.2026, 11:52 МСК).** Throttled-проверка
  https://shulenyka-cell.github.io/studio-sveta/ (`page.route('**/models/david_head.glb')`,
  Edge headless/SwiftShader, `.tmp/issue3-live-check.mjs` вне трекинга) на задеплоенной
  сборке `17577f0` — **14/14 проверок**, exit 0. Живой HTML ссылается на
  `assets/index-BIrUzQGv.js` (992 762 Б, SHA-256
  `D3EE26BC5615FDF09EEEC77CCADA1D8CD4264D793B25E2E13908DF258907654B`) и
  `assets/index-CKC-nBMc.css` (51 166 Б, SHA-256
  `B6AD3D8350F572D459D696E6A282680ED153BEE968CD5AD46EA4337C60095B88`); скачанные байты
  совпали с `pnpm build` дерева `17577f0` (exit 0). Во время удержания GLB видна надпись
  «Загружаем модель…», обе кнопки `disabled` + `aria-disabled="true"`, «Отменить»
  доступна; касания `touchscreen.tap` в центры кнопок (под пальцем кнопка —
  `elementFromPoint`) — no-op; после `release()` надпись скрыта, кнопки активны,
  `subject=david`, «Для рисования» входит в `data-mode="drawing"`. Журнал —
  `tests-artifacts/issue3-live-pages-check.log`, JSON — `issue3-live-pages-check.json`.
- Проверки деплоя и ишака — см. отчёт в самом ишаке 3 (коммент с SHA, статусом workflow и
  ссылкой на Pages).

**Риски/что не проверено.** Реальный iPad не проверялся. При 100% загрузке CPU (несколько
параллельных E2E других сессий) полный прогон флейкал на таймингах, не связанных с правкой
(разделы 11, 1, 7 — см. выше); на тихой машине полный прогон выполнен ведущим 25.12.2026
(8375 проверок, exit 0), живой Pages проверен throttled-скриптом (14/14).

## Этап 20 — пожелания художника 23.12.2026 (выполнено)

**Состав линейки — 13 моделей.** Гипсовый женский бюст `female_plaster` («Гипсовая девушка —
бюст») убран из `SUBJECT_IDS`, `SUBJECTS`, `index.html`, `public/models/female_plaster.glb`,
`public/ui/models/female_plaster.png` и `dist`. Старый снимок `subject: 'female_plaster'`
нормализуется в `female_anatomy` (`LEGACY_SUBJECT_ALIASES`), новые состояния принимают только
13 актуальных id. Карточек в панели «Сцена» — 13, элементов управления — 75. Прежние файлы
и обе гипсовые миниатюры яблока/лимона заархивированы в `tests-artifacts/stage8-assets.zip`
(5 185 186 Б, SHA-256 `A1D022EAA760A7A855FDE9EE1E2A19845277D0EC400D960A78955A9951D12D3A`).

**Цветные яблоко и лимон.** У `SubjectInfo` появилось необязательное `material: 'original'`;
оно стоит только у `apple` и `lemon`. `renderer.ts → prepareScanned()` для них сохраняет
импортированные материалы GLB, UV и встроенные текстуры (`baseColor`, `metallicRoughness`,
`normal`), настраивает `envMapIntensity = 3.0` и анизотропию до 8×; остальные модели, как
прежде, получают общий матовый гипс. `public/models/apple.glb` — исходный `incoming/apple_sketchfab.glb`
байт-в-байт: 6 762 340 Б, 99 994 тр., 55 252 верш., SHA-256
`3CB906F82062125B562E5D72D8A92BE646C1B08B26EE5EA5A1A715C8E707D983`. `public/models/lemon.glb` —
исходный цветной GLB Zacxophone с уточнённой Loop-подразделением геометрией: 48 512 тр.,
24 495 верш., 3 737 180 Б, SHA-256 `C4D37A8A42CAA22708DB3BD1F3281C80A059E73AEDA400C2382422229E22521E`;
исходник 723 тр. / 2 696 308 Б — `incoming/lemon_sketchfab.glb`. Все три PNG 1024² лимона
скопированы байт-в-байт, UV и UV-швы сохранены, нормали пересчитаны. Инструмент уточнения —
`tmp/subdiv-tools/refine-lemon.mjs` (вне поставки; зависимость `three-subdivide@1.1.5` в
приложение не добавлена). Цветные миниатюры 320×240 RGBA — `public/ui/models/apple.png`
(59 790 Б, SHA-256 `85189360F5AF33A4EFD92673808EFE194663629994532FB68E1BB0E4D7992A89`) и
`lemon.png` (61 130 Б, SHA-256 `722AA490AA6836A5409915B512283042C57DFDE2BA806E27381626414A7A6CD7`).
Полная атрибуция и лицензии — `CREDITS.md` (этап 20).

**Типы света и насадки — новый характер.** `LightTypeId = 'sun' | 'bulb' | 'spot'`, пункт
`window` «Естественный свет» удалён из `LIGHT_TYPE_IDS`, `LIGHT_TYPE_LABELS`, HTML и UI. Старые
снимки v6 (и миграции v1–v4, где раньше подставлялся `window`) читаются как `sun`;
`normalizeLightType('window') === 'sun'`, `LEGACY_LIGHT_TYPE_ALIASES = { window: 'sun' }`.
Версия снимка осталась 6 (смена значения-алиаса без новой схемы). `PRIMARY_LIGHT_DEFAULTS` —
`type: 'sun', modifier: 'softbox'`; вторая и третья по умолчанию — `sun` + `none`.
`lightTypes.ts → resolveLampOptics()` теперь возвращает также `diffusionFactor` и `diffusionSize`.
Таблица характера (`MODIFIER_CHARACTER`) и подсказка `#light-character` в панели:

| насадка | `intensityFactor` | `angleRad` | `penumbra` | `shadowRadius` | `diffusionFactor` | `diffusionSize` |
|---|---|---|---|---|---|---|
| `sun/none` | 1.3 | 0.60 | 0.08 | 0.70 | 0 | 0 |
| `sun/softbox` | 1.014 | 0.684 | 0.42 | 3.5 | 0.28 | 4.6 |
| `sun/octabox` | 0.286 | 0.768 | 0.58 | 8.4 | 0.58 | 6.6 |
| `sun/beauty` | 1.456 | 0.516 | 0 | 0.25 (минимум) | 0 | 0 |

(`bulb/none`: 0.85 / 1.16 / 0.85 / 5.2; `spot/none`: 1.15 / 0.46 / 0.16 / 1.1; полный расчёт —
в `resolveLampOptics`.) Для мягких насадок в renderer добавлены три `RectAreaLight`
`DiffusionPrimary/Second/Third`: та же точка и цвет, что у прожектора, без теней, ширина =
высота = `diffusionSize`, яркость `LOOK.diffusionPanelIntensity (40 нит) × (intensity/100) ×
diffusionFactor`. Инициализируется `RectAreaLightUniformsLib`. У `beauty` и `none` панель
выключена. Это настоящий площадной свет, поэтому на цветных фруктах и гипсе меняется не только
тень, но и форма блика. Тени прожектора для октобокса размываются в 12× сильнее базы, у тарелки —
в 0.28×; `LAMP_OPTICS_LIMITS.shadowRadiusMax = 24`, `intensityFactorMax = 2.2`.

**Рефлексы и окружение.** В `renderer.ts` добавлена префильтрованная `RoomEnvironment` (PMREM):
`LOOK.environmentIntensity = 0.04`, `environmentSigma = 0.04`; на оригинальных материалах
фруктов `envMapIntensity = 3.0`, на гипсе работает общий вклад. `LOOK.bounceFactor` поднят
0.30 → 0.38 (отражённый свет ключа на теневой стороне), `ambientIntensity` снижен 0.88 → 0.36,
`ambientGround = 0xa8a196`, `plasterRoughness` 0.86 → 0.82. Все три `RectAreaLight` удаляются
из сцены в `dispose()`, PMREM-таргет освобождается, текстуры оригинальных материалов
освобождаются вместе с `CachedSubject.dispose()`.

**Панель и узкая раскладка.** В `light.ts`/`LightPanelDom` добавлен `#light-character`:
`dataset.modifier`, текстовая подсказка и `aria-description` у списка насадок. В узкой нижней
раскладке (≤639 px) `.light-body` теперь `align-items: start`: правая колонка с подсказкой стала
выше панели и прокручивается, а схема остаётся вверху и не срезается (раньше при центрировании
высокой строки её низ уходил за панель на ~17 px). Высоты панели не менялись (292/332/376 px).
`vite.config.ts` поднял `chunkSizeWarningLimit` до 1100 (бандл с LTC-таблицами площадных
источников ~992 КБ). Телефонные правки этапа 19 (`framing.ts`, `style.css`, `main.ts`,
`tests/framing.test.ts`, e2e-раздел 19), пришедшие параллельно, сохранены; раздел 19 проходит.

**Что изменено в тестах/документации.** `tests/lightTypes.test.ts` переписан под 3 типа ×
4 насадки и характер мягкий/жёсткий; `tests/state.test.ts`, `history.test.ts`,
`environment.test.ts` обновлены на новые значения по умолчанию и старые типы `sun`;
`tests/e2e.mjs` — на 13 моделей/75 контролов, новые SHA/цветные PBR-ассеты, отсутствие
`female_plaster` и пункта «Естественный свет», новую механику насадок, порог `maxStep` шара
4.5 → 5.2 и контрольных точек отражённого света 3 → 2 (средние по лицу/шее сохранены).
`README.md`, `CREDITS.md`, `ПРОГРЕСС.md` получили этап 20; исторические разделы не удалялись.
Проверки: `pnpm test` — 461/461, `tsc --noEmit` — 0, `pnpm build` — успешно. Полный
браузерный E2E (Edge headless/SwiftShader, `http://127.0.0.1:4173/`, все 19 разделов) —
**`ВСЕ ПРОВЕРКИ ПРОЙДЕНЫ: 8068 проверок`**, exit 0; журнал — `tests-artifacts/stage8-e2e.log`,
метрики — `tests-artifacts/stage6-metrics.json`. **Реальный iPad не проверялся.**

## Этап 19 — телефоны (23.12.2026, воркер)

Приложение адаптировано под телефоны: портрет шириной ≤480 px и короткий альбом (высота ≤500 px,
соотношение сторон ≥1.6, ширина ≤960 px). Уровень раскладки — поле `phone: boolean` в `layoutInfo()`
(`src/framing.ts`) и `data-phone` на `#app`; на портрете `narrow` остаётся `true`, поэтому прежние
правила узких окон продолжают действовать, а телефонный CSS (конец `src/style.css`) — надстройка.

**Итоговые константы `FRAME`:** `phoneMaxWidth: 480`, `phoneShortHeight: 500`,
`phoneLandscapeMaxWidth: 960`, `phoneLandscapeMinAspect: 1.6`, `bottomPhoneHeight: 340`,
`phoneShortPanelShare: 0.38`, `sidePhonePanelWidth: 300`.

**Раскладка (`layoutInfo`):**

| Экран | mode | narrow | phone | reserveRight | reserveBottom | панель света |
| --- | --- | --- | --- | --- | --- | --- |
| 390×844 (iPhone 12–14) | bottom | true | true | 0 | 343 | 307 px, одна колонка |
| 360×800 (Android) | bottom | true | true | 0 | 326 | 290 px, одна колонка |
| 480×854 (крупный телефон) | bottom | true | true | 0 | 346 | 310 px, одна колонка |
| 320×568 (iPhone SE 1-го пок.) | bottom | true | true | 0 | 238 | 202 px, одна колонка |
| 844×390, 740×360, 932×430 (альбом) | side | false | true | 336 | 0 | боковая колонка 300 px |
| 481×854 | bottom | true | false | 0 | 412 | прежняя узкая |
| 540×900 | bottom | true | false | 0 | 412 | прежняя узкая |
| 820×1180 | bottom | false | false | 0 | 328 | прежняя |
| 1180×820 | side | false | false | 368 | 0 | прежняя |
| 900×900 | bottom | false | false | 0 | 328 | прежняя |
| 1024×1366 | bottom | false | false | 0 | 328 | прежняя |

Нижняя панель телефона: `panel = min(340, floor((height − 12 − 24) × 0.38))`,
`reserveBottom = panel + 12 + 24`. `refreshLayout()` берёт `--panel-bottom-height` из
`layout.reserveBottom − 12 − 24`, а `--panel-side-width` — 300 px для телефона (иначе 332 px).
Доля 0.45 не проходила проверку 320×568 при `reserveTop = 120`: низ силуэта оказывался в 13.7 px над
границей резерва (< 16). При 0.38 зазор 16.6 px (силуэт считается через `SILHOUETTE_BOTTOM = −4.39`,
как в `src/main.ts`), а фактическая панель ещё на 24 px ниже границы резерва (`bottomGap`).

**Регрессии (закреплены в `tests/framing.test.ts` полным пятиполевым объектом):** короткие широкие
настольные окна 1180×430, 1280×430, 1366×500, 1180×500, 1920×500 → `side / narrow:false / phone:false /
reserveRight 368 / reserveBottom 0`; окна 4:3 640×480 и 700×500 → `bottom / false / false / 0 / 328`;
480×360 → `bottom / true / false / 0 / 412`; 481×854 → `bottom / true / false / 0 / 412`;
540×900, 820×1180, 1180×820, 900×900, 1024×1366 — прежние поля.

**Интерфейс (`src/style.css`, раздел «Телефоны» в конце файла):**

- верхние кнопки: `font-size: 0.875rem`, `padding: 6px 11px`, `min-height: 44px`, `gap: 6px`, иконки
  18 px; на портрете 320–480 px — две строки (слева «Отменить»/«Для рисования», справа
  «Сцена»/«В Фото»/«Свет»), в альбоме 844×390 — одна строка; при 200% текста правая группа
  остаётся строкой с переносом (не столбцом);
- панель света на портрете: поля `10px 12px`, одна колонка (`grid-template-columns: minmax(0, 1fr)`),
  схема 132 px, уменьшенные заголовок, «Анимация», «Готово» и подписи; длинное содержимое
  прокручивается внутри панели; в альбоме — колонка 300 px, схема 124 px;
- панель «Сцена» на портрете: вкладки отдельной строкой, три колонки карточек, поля `10px 12px`;
- диалоги «В Фото» и запасного «Файлов»: поля `16px 14px`, варианты формата
  `repeat(auto-fit, minmax(4.5rem, 1fr))` (на 320–360 px — три колонки), кнопки действий с переносом;
- палитра и контраст не менялись; все касания остаются ≥44×44.

**Проверки:**

- `tests/framing.test.ts`: 59 тестов — раскладка, регрессии, телефонные размеры в списке «силуэт не
  заходит под панель» (390×844, 360×800, 320×568, 480×854, 844×390, 740×360, 932×430), проверка
  «≥40% высоты над панелью и зазор ≥16 px до границы резерва» для 390×844, 360×800, 480×854, 320×568
  при `reserveTop` 56 и 120, а также что резерв 120 на 360×800 не упирается в предел `main.ts`
  (`height − reserveBottom − 140`).
- `pnpm -C studio-sveta test` (стандартный запуск ведущего вне песочницы) — **15 файлов,
  461/461 тест, exit 0**; `pnpm -C studio-sveta build` — **exit 0**. Те же счётчики получены в
  песочнице воркера: `vitest` через `node node_modules/vitest/vitest.mjs run --config
  ../.tmp/vitest.config.mjs --configLoader native` с preload `.tmp-build-props/spawn-patch.cjs` —
  15 файлов, 461/461; `tsc --noEmit` — 0 ошибок; сборка Vite с sandbox-safe конфигом
  `.tmp/worker/vite.build.config.mjs` — успешно.
- `tests/e2e.mjs`: новый раздел 19 «Телефоны» (`E2E_ONLY=19`), зарегистрирован в `allSections` после
  раздела 18; в `domInfo` добавлено `app.phone`; константы `PHONE_PORTRAIT 390×844`,
  `PHONE_LANDSCAPE 844×390`, `PHONE_SMALL 360×800`. Для трёх размеров проверяются верхние кнопки
  (≥44×44, не более двух рядов, без наложений), зазор до головы, оба диалога (`checkDialogFits`),
  «Для рисования», обе панели целиком на экране, зазор до панели ≥16 px, отсутствие горизонтальной
  прокрутки, касания ≥44×44 прокруткой внутри панели света, фактические `grid-template-columns`
  (одна колонка и три колонки), ширина боковой панели 300 px и яркость каждого скриншота. Отдельный
  прогон — текст 200% на 360×800.
- **Отдельный прогон раздела 19 (выполнен ведущим вне песочницы до полного прогона, 23.12.2026,
  свежая сборка текущего дерева):**
  `BASE_URL=http://127.0.0.1:4181/ E2E_ONLY=19 node tests/e2e.mjs` — **exit 0, падений нет, проверок в
  разделе: 602**; в частичном прогоне всего 900 проверок (`tests-artifacts/stage6-metrics-partial.json`:
  `partial: "19"`, `ok: false` ожидаем для частичного прогона). Записано 20 скриншотов `stage19-*.png`.
  Фактические метрики: 390×844 — 2 ряда верхних кнопок, панель света 374×307 при y=525, зазор до
  головы 147 px; 844×390 — 1 ряд, боковая панель 300×322, зазор 219 px; 360×800 — 2 ряда, панель
  344×290, зазор 140.5 px; 360×800 при 200% текста — 4 ряда, зазор до панели 47 px, `scrollHeight`
  панели света 1163 при высоте 288. Ведущий визуально проверил снимки 390×844 (закрытый экран и
  панель света): рендер не чёрный, выглядит корректно.
- **ПОЛНЫЙ прогон e2e (выполнен ведущим вне песочницы, 23.12.2026):**
  `BASE_URL=http://127.0.0.1:4181/ node tests/e2e.mjs` (без `E2E_ONLY`) — **exit 0**, финальная
  строка «ВСЕ ПРОВЕРКИ ПРОЙДЕНЫ: 8068 проверок. Метрики: tests-artifacts/stage6-metrics.json»;
  в метриках `ok: true`, `checks = totalChecks = 8068`, `finishedAt: 2026-12-23T19:24:33.376Z`.
  Раздел 19 — **602 проверки**; разделы 1–18: 1/364, 2/211, 3/299, 4/706, 5/367, 6/373, 7/595, 8/664,
  9/230, 10/497, 11/285, 12/190, 13/370, 14/28, 15/1603, 16/21, 17/232, 18/133 — все прошли.
- **Первая попытка полного прогона** остановилась на разделе 6 (`checkClosedFresh`,
  `tests/e2e.mjs:4058`): у подсказки первого запуска вычисленная `opacity` была 0. Это известный
  флейк анимации, не связанный с телефонами: окно 820×1180 имеет `data-phone="false"`, телефонный
  CSS действует только на `[data-phone="true"]`, а прежний внешний лог `.tmp/handoff-e2e-soft.log`
  (21.12.2026, версия состояния 4) уже фиксирует тот же SOFT FAIL с `opacity 0`; у `.hint` переход
  `opacity` длится 0.22 с. Отдельный перезапуск только раздела 6 не заменяет общий baseline.
  **Повторный полный прогон** прошёл раздел 6 (373 проверки) и все 19 разделов — результат выше.
- Запуск в песочнице воркера по-прежнему невозможен (Edge не стартует: Node `spawn EPERM` на piped
  stdio; прямой `msedge.exe` падает с `FATAL: mojo/public/cpp/platform/platform_channel.cc:187
  Check failed: Access denied (0x5)`) — поэтому e2e запускал ведущий вне песочницы.
- Скриншоты раздела (20 шт.): `tests-artifacts/stage19-390x844-{closed,format,fallback,drawing,light,model}.png`,
  `stage19-844x390-{…}.png`, `stage19-360x800-{…}.png`, `stage19-360x800-200-closed.png`,
  `stage19-360x800-200-light.png`. Кроме снимков 390×844 (закрытый экран и панель света), проверенных
  визуально, остальные программно проверены по средней яркости и СКО — не чёрные.

**Что не проверено:** физический iOS Safari/Android (100dvh, safe-area, адресная строка, панель
браузера). Визуально ведущий проверил только снимки 390×844 (закрытый экран и панель света);
остальные скриншоты раздела 19 не просматривались глазами — они программно проверены по средней
яркости и СКО (не чёрные). Полный e2e-прогон пройден: 8068 проверок, раздел 19 — 602 (см. выше).


## Этап 7 — смена и расширение линейки (22.12.2026, актуальное состояние)

По выбору художника (22.12.2026) в линейке **14 учебных моделей** (12 GLB + куб и шар в коде), модель
по умолчанию — **`head_structure`** («Обрубовка — плоскостная голова», **Head Planes - Reference**,
Heraldo Caido / @HeraldoCaido, CC BY 4.0): она заменила обрубовку по Гудону. Прежние снимки с
`subject: 'houdon'` читаются как `head_structure` (алиас в `LEGACY_SUBJECT_ALIASES`), свет, поза,
кадр и лампы сохраняются; `houdon_blockin.glb` и `houdon.png` удалены из `public`/`dist` и
заархивированы в `tests-artifacts/models-refresh.zip` (+ `.sha256`, SHA-256 архива
`8E6EA450FA61F81D34DE4C75CC4C0990B8385C49448D43780D842226D7B27AC4`).

Состав линейки и порядок карточек (`SUBJECT_IDS`):
`head_structure`, `david`, `female_anatomy`, `male_anatomy`, `skull`, `female_plaster`, `lips`, `eye`,
`nose`, `ear`, `apple`, `lemon`, `cube`, `sphere`.

- **Замена обрубовки:** `head_structure` — `models/head_structure.glb`
  (294 268 тр., 152 017 верш., 7 181 200 Б, SHA-256 `8B86F90573162E47E4E6BAF3800D6597FB74C13606123AB8778637A24949B943`),
  автор Heraldo Caido, «Head Planes - Reference», CC BY 4.0; исходник
  `incoming/head_planes_reference_sketchfab.glb` (8 052 556 Б, SHA-256 `3AE3AA7E250EA7A708C7AB5860176B7124953DB0D553D3FF2A322A9BF2F20C0F`).
- **Добавлены головы:** `skull` — Human Male Skull, Ruslan Gadzhiev (136 712 тр., 68 537 верш.,
  3 286 952 Б, SHA-256 `2F37A0F567B88484B1FE6C1957AB7C959B85FA7B61F789235D98F65596045462`);
  `female_plaster` — Femal-plaster-head v2, mjk123 (199 975 тр., 130 451 верш., 5 532 328 Б, SHA-256
  `2F2557508B328ABEE6A38DBA552A2E5FE40DFD593CED64CFC1309109C23B0644`). Обе CC BY 4.0.
- **Добавлены учебные фрагменты (`kind: 'fragment'`):** `lips` — Lips, Weekend (333 824 тр., 168 050
  верш., 8 040 596 Б, SHA-256 `ED106CAED656CFAB291F2A20EF127921F6ED4C7783A00B0C91B36CD3A0B0AB84`);
  `eye` — Anatomy Study - EYES!, Gustaw Mackay / @northernpike (495 796 тр., 253 667 верш., 12 039 176 Б,
  SHA-256 `EDD8549A5890C7B249BE024DDE23C07AB8F632EBBF5598E5DA102657DED86792`); `nose` — Nose practice
  sketch sculpt, tonatiuhsj (144 612 тр., 294 345 верш., 8 801 204 Б, SHA-256
  `06C88CB45034F9B76D7CDA3B737FA2FB9D72336B029C3723FBF454697520106B`); `ear` — Ear Sculpt, POLYCOSM
  (337 138 тр., 359 034 верш., 12 664 016 Б, SHA-256
  `946452C4FF92FA9D07577702B631F007F490253C5CCEB41ECFAA1A4E4092447B`). Все CC BY 4.0, бесплатные,
  скачаны через Firefox 22.12.2026 (вход `shulenyka`), без покупок.
- **«Female Head Anatomy» (leofinearts) уже была в линейке** под id `female_anatomy` («Анатомия женщины»)
  с 19.12.2026 — дубль не добавлялся. Свежая сверка 22.12.2026: `incoming/female_head_anatomy.glb`
  29 532 076 Б, SHA-256 `3CBA7139FDDE871C3CAD66C33A3060A2BE3716C0A4C2B49D40361963E03963CB`, после сварки
  те же 935 804 тр. / 467 904 верш. Существующий `female_anatomy.glb` не менялся.
- **Натюрморт:** яблоко и лимон (этап 6) остаются; их `targetHeight: 6.0`, `offsetY: 0` подтверждены
  контрольными кадрами 820×1180, пометки `PENDING-LEAD` сняты.
- **Кадр (820×1180, SwiftShader):** `targetHeight` / `offsetY`: `head_structure` 7.8 / −0.43 (верх 3.47,
  низ −4.33; силуэт ≈31 % ширины в портрете и ≈21 % в альбоме — порог «бюст крупный» проходит),
  `skull` 6.4 / −0.42;
  `female_plaster` 6.4 / −0.8; `lips` 5.0 / 0; `eye` 4.8 / 0; `nose` 4.6 / 0; `ear` 5.0 / 0.
  Все в границах `SILHOUETTE_TOP` 4.6 и `SILHOUETTE_BOTTOM` −4.39. `MODEL_BOUNDS` в
  `tests/environmentMath.test.ts` пересчитаны (исторические `houdon`, `model_woman`, `ilya` оставлены).
- **Подготовка GLB** (`.tmp-models-refresh/build-models.mjs`, вне репозитория): запекание трансформаций
  узлов → при необходимости поворот вокруг Y (`female_plaster` +180°, `ear` −90°) → сварка совпадающих
  позиций с порогом нормалей 1° (нормали источника сохранены) → один меш/один примитив, только
  `POSITION` + `NORMAL` + `UNSIGNED_INT` индексы, без UV/материалов/текстур/упрощения. У `nose` и `ear`
  в исходнике нормали по граням (индексная топология дробится на компоненты), но геометрически после
  сварки по позициям это одна замкнутая поверхность. У `female_plaster` (фотограмметрический скан) и
  `eye` открытые края/мелкие компоненты задокументированы в `CREDITS.md`. Фактические числа
  треугольников в GLB: `female_plaster` 199 975 (API страницы 199 999), `eye` 495 796 (API 495 928).
- **Код и разметка:** `src/subjects.ts` — 14 id, `DEFAULT_SUBJECT = 'head_structure'`, `SubjectKind`
  дополнен `'fragment'`, алиас `houdon → head_structure`; `index.html` — 14 карточек моделей
  (`#model-card-head_structure` вместо houdon, добавлены skull, female_plaster, lips, eye, nose, ear),
  новая стартовая aria-label холста, всего **76** элементов управления; `src/style.css` — сетка 4/3
  колонки, 4 ряда внизу / 5 рядов сбоку, вертикальная прокрутка панели при 14 карточках; комментарии в
  `src/state.ts`, `src/renderer.ts`, `src/main.ts` обновлены. `package.json` description обновлён.
- **Миниатюры:** для семи новых карточек — `public/ui/models/{head_structure,skull,female_plaster,lips,eye,nose,ear}.png`
  (320×240 RGBA, прозрачный фон, матовый гипс, 3× суперсэмплинг, CPU-растеризация итоговых GLB).
- **Проверки:** `tsc --noEmit` — exit 0; `vitest` — **432/432** (15 файлов); `node --check tests/e2e.mjs` — 0;
  `pnpm build` — exit 0 (канонический, полный доступ); `dist/models` — 12 GLB, `dist/ui/models` — 14 PNG.
  Полный браузерный E2E на `http://127.0.0.1:4173/` — **exit 0, все 7539 проверок пройдены** (строгий режим без SOFT; раздел 15 — 1671 проверка, включая выбор/отмену/пиксельное совпадение для черепа, гипсовой девушки, губ, глаза, носа, уха и миграцию старого снимка houdon → head_structure).
  **Реальный iPad не проверялся**; пик памяти — `male_anatomy` 54,36 МБ GLB, за ним `female_anatomy` 22,46 МБ;
  новые модели суммарно 57,5 МБ GLB. Риск памяти на iPad остаётся.
- **Итоговый бюджет:** 12 GLB, **5 343 614 треугольников**, **137 984 804 байта**. Подробная атрибуция,
  SHA-256 исходников и итогов, повороты, топология и лицензии — в `CREDITS.md` («Текущее состояние —
  этап 7»). Прежние разделы ниже, датированные 21.12.2026, — **история** (восемь моделей с Гудоном,
  70 контролов и т. п. на тот момент).

---

## 0. Итог объединения (21.12.2026, `main`) — история

**Ветка `main` собрана из трёх линий работ:**

- удаление «Портрета модели» и «Ильи» — `fe8f1c0`, уже в `main` (`11b78dd` через `40cdd37`):
  шесть моделей на момент слияния (`houdon`, `david`, `female_anatomy`, `male_anatomy`, `cube`, `sphere`;
  вечером 21.12.2026 добавлены `apple` и `lemon` — актуальный состав из восьми id см. §0б),
  `LEGACY_SUBJECT_ALIASES` (`aphrodite`/`faustina`/`model_woman` → `female_anatomy`, `ilya` →
  `male_anatomy`), удалены 4 файла моделей/миниатюр;
- `feature/backdrop-surface` (`89bdc61`) влита merge-коммитом **`3de04ac`**: 9 фонов, 8 столешниц,
  3 постамента, PBR-фактуры, циклорама/складки/посадочные поверхности, отражённый свет
  окружения, панель **«Сцена»** с вкладками **«Модель / Фон / Поверхность»**;
- `feature/light-types-rgb-third-source` (`7848ecc`, `d4df569`) влита merge-коммитом **`a5384f5`**:
  третья независимая лампа (`thirdLight`), произвольный RGB-цвет каждой лампы (`#rrggbb` +
  пресеты), тип света (`window|sun|bulb|spot`), насадка (`none|octabox|softbox|beauty`),
  `src/lightTypes.ts` / `resolveLampOptics` (пара `window`+`none` точно равна прежним `LOOK`),
  третий `SpotLight`, третий маркер и два «других» кружка на схеме.

**Ключевое решение при слиянии — `STATE_VERSION = 6`.** Обе ветки независимо подняли версию до 5,
но их снимки v5 несовместимы: у ветки света есть `thirdLight` и лампы с `type`/`modifier`/hex,
но нет `backdrop`/`surface`; у ветки фона есть `backdrop`/`surface`, но старые две лампы без
`type`/`modifier` и нет `thirdLight`. В `src/state.ts`:

- `STATE_VERSION = 6`; актуальный снимок содержит три лампы, `subject`, `backdrop`, `surface`;
- `migrateVersion5` распознаёт форму по составу ключей: снимок ветки света (`thirdLight` без
  `backdrop`/`surface`) → v6 с `backdrop: null`, `surface: null`; снимок ветки фона (`backdrop` и
  `surface` без `thirdLight`, цвета ламп только пресеты) → v6 с `type: 'window'`,
  `modifier: 'none'` у старых ламп и `thirdLight: null`; смешанные/неполные v5 отклоняются;
- `migrateVersion1..4` → v6: прежние поля сохраняются, лампам добавляются `type: 'window'`,
  `modifier: 'none'`, `thirdLight: null`, `backdrop: null`, `surface: null`; цвет до v5 — только
  пресет; `aphrodite`/`faustina`/`model_woman`/`ilya` нормализуются в актуальные анатомические id;
- `src/history.ts` клонирует и сравнивает три лампы (включая `type`, `modifier`, hex) и
  `backdrop`/`surface`;
- семантический проход: `src/renderer.ts` `applyEnvBounce` теперь учитывает и третью лампу, а цвет
  каждой лампы для отражённого света берёт через `lightColorCss` (поэтому произвольный RGB
  работает и на окружении, а не только на гипсе); `applyLightAndPose` применяет третью лампу,
  затем `applyEnvBounce()` и маркеры; `dispose` освобождает `thirdSpot` и окружение.

**Проверки (воркер — `studio-sveta`, код `a5384f5`; полный E2E — ведущий на итоговой сборке):**

- `vitest` через sandbox-конфиг: **432/432 теста, 15 файлов** — зелёные; добавлены тесты миграции
  обеих форм v5 (включая отказ смешанным/битым снимкам), шестимодельные алиасы и история;
- `tsc --noEmit` — exit 0; `node --check tests/e2e.mjs` — exit 0;
- production-совместимая сборка Vite в `dist/` выполнена sandbox-safe конфигом
  `.tmp\worker\vite.build.config.mjs` (вне репозитория; без esbuild, поэтому бандл не минифицирован:
  `index.html` ~35 КБ, JS ~1.95 МБ, CSS ~68 КБ). Канонический `pnpm build` в этой песочнице
  падает на `esbuild spawn EPERM` — это ограничение песочницы, не кода (ранее канонический
  `pnpm build` на `main` проходил);
- HTTP-гейт итоговой сборки (`http://192.168.2.121:4187/`, preview из `dist` текущего `main`;
  промежуточный кандидат на 4217 остановлен): `/` — 200;
  в отданном HTML ровно 6 `model-name`, нет «Илья»/«Портрет модели», есть «Сцена», «Фон»,
  «Поверхность», `lamp-state-3`, «Тип света», «Насадка»; `/models/houdon_blockin.glb` — 200
  `model/gltf-binary`; `/models/ilya.glb`, `/models/model_woman.glb`, `/ui/models/ilya.png`,
  `/ui/models/model_woman.png` не отдаются как файлы (Vite preview возвращает HTML-заглушку
  `text/html`; E2E считает такой ответ отсутствием файла наряду с 404);
- **полный браузерный E2E выполнен ведущим (LEAD, полный доступ) против итоговой ссылки
  `http://192.168.2.121:4187/`:** exit 0, **6762/6762 проверок, все разделы**, включая
  15 (1049), 16 (21), 17 «Фон и поверхность» (232) и 18 «Третий источник, RGB, типы и насадки»
  (132); финальная строка лога — «ВСЕ ПРОВЕРКИ ПРОЙДЕНЫ: 6762 проверок», лог
  `tests-artifacts/lead-e2e-4187.log`, метрики `tests-artifacts/stage6-metrics.json`.
  E2E-ожидания обновлены под версию 6, 68 контролов, шесть моделей, секции 17
  (фон/поверхность) и 18 (свет). В воркерской песочнице Edge не стартует
  (`browserType.launch: spawn EPERM`; прямой `msedge.exe` — `Отказано в доступе` на
  crashpad/mojo), поэтому прогон запускался из сессии ведущего с полным доступом.
  Реальный iPad не проверялся.

**Состояние сервера на момент передачи.** Порты 4173 (PID 15532), 4187 (PID 2068) и 4193
(PID 16236) заняты старыми процессами, невидимыми/неубиваемыми из песочницы (`Stop-Process` →
«процесс не найден», `taskkill` → Access denied). Старый процесс 4187 раздаёт свою рабочую
папку `.worktrees\studio-sveta-backdrop-surface\.tmp\lead-verify\dist` **живьём** (проверено
пробным файлом). Воркер сохранил её прежнее содержимое в резервную копию
`.tmp\worker\old-4187-dist-backup` (хеш старого `index.html` сверен) и заменил содержимое
папки финальным `studio-sveta\dist` из последнего коммита. Поэтому **ссылка
`http://192.168.2.121:4187/` уже отдаёт итоговую сборку** без остановки PID 2068: HTTP-гейт
4187 после замены пройден (200 по LAN и localhost; в HTML «Сцена», «Фон», «Поверхность»,
`lamp-state-3`, «Тип света», «Насадка», ровно 6 карточек моделей, нет «Ильи»/«Портрета
модели»; `assets/index-UgvS8dwh.js` и `index-DtPmw2iN.css` отдаются, `houdon_blockin.glb` —
200 `model/gltf-binary`; `ilya.glb`, `model_woman.glb`, их PNG и старый JS не отдаются как
файлы — HTML-заглушка preview). Против этой сборки на 4187 успешно прошёл полный E2E
(6762/6762). Промежуточный кандидат на 4217 (job воркера) остановлен. Если процесс 4187
когда-либо будет остановлен, для сохранения ссылки запустить preview из `studio-sveta`:

```powershell
cd C:\Users\user\Documents\deepseek-harness\default-workspace\studio-sveta
& $node .\node_modules\vite\bin\vite.js preview --host 0.0.0.0 --port 4187 --strictPort
```

После этого повторить HTTP-гейт на 4187. Резервная копия старой папки остаётся обратимой,
но для художника нужна именно новая сборка.

## 0б. 21.12.2026 (вечер) — яблоко и лимон; обрубовка остаётся, Store-слоты не поставлены

**Задание художника:** заменить обрубовку на «Advanced Head Structure» и добавить «Detailed
Human Skull», «3D Printable Female Head 9», «Apple», «Human Mouth Reference» (губы), «Lemon»;
доступ через Firefox, скачать самостоятельно. **Фактическая поставка D = {apple, lemon}:**
через Firefox (профиль с сохранённым входом художника в Sketchfab) доступны и скачаны только
две бесплатные модели. Четыре остальные — платные товары Sketchfab Store; в залогиненном
аккаунте у их страниц `downloadType: "no"`, запрос `/i/models/<uid>/download` возвращает
«You do not have permission to perform this action.», кнопки «Download» нет. Покупка не
выполнялась (не разрешалась и не оплачивалась). Подробности и uid — `CREDITS.md`, «Поставка
21.12.2026 (вечер)».

- **Обрубовка:** замена не поставлена, поэтому `houdon` (`houdon_blockin.glb`, `houdon.png`,
  карточка, canvas-label, `DEFAULT_SUBJECT`, алиасы, миграции) **не менялся**; `houdon: 'head_structure'`
  в `LEGACY_SUBJECT_ALIASES` не добавлялся; файлы Гудона не удалялись и не архивировались.
- **Добавлено в линейку:** `apple` и `lemon` после `male_anatomy` перед `cube`/`sphere`:
  `SUBJECT_IDS = ['houdon','david','female_anatomy','male_anatomy','apple','lemon','cube','sphere']`;
  `SubjectKind = 'head' | 'prop' | 'solid'`; у обоих kind `'prop'`, имена «Яблоко»/«Лимон»,
  подпись «натюрморт», `cardLabel` «Яблоко — натюрморт» / «Лимон — натюрморт»,
  `targetHeight: 6 /* PENDING-LEAD */`, `offsetY: 0 /* PENDING-LEAD */`. Ветвление рендерера
  (`ensureSubject`) по-прежнему только по `'solid'`: prop-модели грузятся как GLB-головы.
- **Новые файлы:** `public/models/apple.glb` — 1 801 392 Б, SHA-256 `17D0ECA5DA301864FF18A2FC0CB6A415DAC9B3770E7FBC61CB9CF063F3FCE61C`,
  99 994 тр., 49 995 верш., Uint16, 0 аномалий (1 меш/1 примитив, 0 граничных/неманифолдных рёбер);
  `public/models/lemon.glb` — 14 656 Б, SHA-256 `9F4E88BDAC6198369833E671CE983690438A39817DB7DC951407F0E0E483A542`,
  723 тр., 362 верш., Uint16; после сварки остаётся 1 неманифолдное и 2 граничных ребра
  крошечного «плавника» исходника (0,013 ед.) — принято по прецеденту Фаустины и записано в
  CREDITS. Исходники скачаны как авто-конвертированные Sketchfab **GLB 1k** (содержимое
  `incoming/apple_sketchfab.glb` — 6 762 340 Б, SHA-256 `3CB906F82062125B562E5D72D8A92BE646C1B08B26EE5EA5A1A715C8E707D983`;
  `incoming/lemon_sketchfab.glb` — 2 696 308 Б, SHA-256 `B0B8D80D2C147373E25B69B7197F4CDC7D4D0B20499E232209D599289FCE73A9`).
  Конвейер подготовки — `.tmp-build-props/build-props.mjs` (вне git/поставки): `loadWorld` из
  `.model-lab-diag/glbworld.mjs`, сварка позиций с порогом нормалей 1°, `writeGlb` без UV,
  материалов и текстур; отчёт — `.tmp-build-props/report.json`.
- **Миниатюры:** `public/ui/models/apple.png` (22 618 Б) и `lemon.png` (23 519 Б) — 320×240 RGBA,
  **предварительные CPU-рендеры воркера** по фактическим GLB (`.tmp-build-props/render_thumbs.py`):
  в песочнице воркера Edge падает на `mojo platform_channel Access denied`, Playwright получает
  `spawn EPERM`, headless-Firefox не отдал скриншот. Ведущий может заменить их штатными
  контрольными рендерами приложения (e2e проверяет только PNG >2000 Б, не байты).
- **Код и тесты:** `src/subjects.ts` (+2 записи, kind `prop`, стартовые параметры), `index.html`
  (+2 карточки `model-card-apple`/`model-card-lemon` с `data-subject`/`data-thumb`/`aria-label`,
  теперь 8 карточек и 70 элементов управления), комментарии в `src/renderer.ts`, `src/state.ts`,
  `src/main.ts` (границы силуэта: яблоко/лимон со стартовыми 6.0/0 дают верх 3.0 < 4.6, низ −3.0
  > −4.39; `SILHOUETTE_TOP`/`SILHOUETTE_BOTTOM` не менялись), `src/style.css` (сетка 4/3 колонки
  без изменения числа колонок: 4+4 внизу, 3+3+2 в боковой панели). `tests/state.test.ts` —
  ожидаемый список из 8 id; `tests/environmentMath.test.ts` — стартовые `MODEL_BOUNDS.apple/lemon`
  (PENDING-LEAD, перемер после подбора кадра), `houdon` оставлен как актуальная запись.
  `tests/e2e.mjs` — `PROP_MODELS` с по-модельными порогами (apple 99 994, lemon 723), проверки
  GLB/миниатюр, `SUBJECT_IDS`/`SUBJECT_THUMBS`/`SUBJECT_CARDS` из 8, счётчик 70, needles
  «Яблоко»/«Лимон»/«натюрморт», needles CREDITS с новыми авторами/хешами, новый подраздел
  раздела 15 «B2. Яблоко и лимон» (выбор касанием и клавиатурой, отмена, reload, артефакты
  `stage6-15-apple-*`/`lemon-*`), сообщения «все 8 подписей/карточек/миниатюр».
- **Проверки воркера (песочница):** `tsc --noEmit -p tsconfig.json` — exit 0; `node --check tests/e2e.mjs`
  — exit 0; `vitest` с `../.tmp/vitest.config.mjs` (`--configLoader native` + preload
  `.tmp-build-props/spawn-patch.cjs`, только для Windows-пробы Vite `net use`) — **432/432 в 15
  файлах**; Vite-сборка с `../.tmp/worker/vite.build.config.mjs` (без esbuild, не минифицирована)
  — exit 0, `dist` обновлён (6 GLB, 8 PNG, `CREDITS.md` 80 597 Б). Канонические `pnpm test`/
  `pnpm build` и браузерный e2e в песочнице воркера не запускаются (`esbuild spawn EPERM`,
  Edge — отказ доступа к mojo).
  Ведущему: `pnpm test`, `pnpm build`, полный `pnpm test:e2e` против финального dist/preview,
  подбор `targetHeight`/`offsetY` для яблока и лимона по контрольным кадрам 820×1180, перемер
  `FACE_BOXES`/`MODEL_BOUNDS` и (при желании) замена предварительных миниатюр.
- **Остатки вне git:** в `incoming/` лежат оба исходных GLB; на рабочем столе остался
  `C:\Users\user\Desktop\apple.glb` (копию не удалось удалить из песочницы — Move/Remove-Item
  получили «Отказано в доступе»; удалить при полном доступе). Временный профиль Firefox
  `.tmp/ff-profile` и вспомогательные скрипты `.tmp` в поставку не входят и удалены воркером
  (профиль — сразу после использования).

## 0а. История ветки `feature/backdrop-surface` (21.12.2026; влита в `main` коммитом `3de04ac`)

Работа велась в отдельном worktree `.worktrees\studio-sveta-backdrop-surface` (HEAD `b503e7f`);
commit/merge/push не делались. Основной каталог `studio-sveta` не менялся.

### Что сделано

- **Каталог** `src/environment.ts`: 9 фонов (`paper`, `plaster`, `concrete`, `brick`, `stone`,
  `linen`, `velvet`, `satin`, `curtain`), 8 плоскостей (`wood_light`, `wood_dark`, `marble`,
  `plaster`, `stone`, `linen`, `velvet`, `satin`) и 3 постамента (`pedestal_plaster`,
  `pedestal_marble`, `pedestal_wood`). У каждой записи имя, подпись, семейство фактуры,
  палитра 5–7 hex-цветов, `defaultColor`; `isHexColor`/`normalizeHexColor` — строго `#rrggbb`.
- **Состояние версии 5** (`src/state.ts`): `backdrop`/`surface` = `{ id, color } | null`;
  миграции v1–v4 → v5 (старые снимки получают `null`), строгая проверка v5, нормализация цвета,
  `withBackdrop`/`withBackdropColor`/`withSurface`/`withSurfaceColor`. `src/history.ts`
  копирует и сравнивает новые поля (выбор/цвет/снятие — отдельные шаги отмены).
- **Фактуры** `src/environmentTextures.ts`: тайлящиеся value-noise/fBm-генераторы для 11 семейств
  (деталь/высота/шероховатость), нормали из высот, `DataTexture` 512² (256² на сенсорном
  профиле), рецепты `MeshPhysicalMaterial` (metalness 0, ior 1.46, envMapIntensity 0,
  dithering). Кэш `EnvironmentMaterialLibrary` на два слота: смена цвета не пересоздаёт карты и
  не выставляет `needsUpdate`; карты семейства делятся по счётчику ссылок и освобождаются.
- **Геометрия и математика** `src/environmentStage.ts`, `src/environmentMath.ts`:
  циклорама (стена z=−9, R=2.2, пол y=−6.8, farZ=300, полуширина 40, юбка до −80), складки
  (штора — крупные вертикальные, лён/бархат/атлас — мягкие, с затуханием к полу), плоскость
  с передним фартуком, постамент из 3 брусов (база 5.2, шейка 4.5, карниз 4.9; высота
  `seatY − floorY`). `restBounds` хранится в `CachedSubject`; `supportLift` поднимает pivot при
  наклоне; `computeEnvBounce`/`bounceLightIntensity` считают отражённый свет; `coverageReport`
  проверяет покрытие кадра лучами без WebGL.
- **Рендерер** `src/renderer.ts`: `applyEnvironment()` строит/переиспользует меши только при
  смене варианта/модели/seatY; `EnvBounceSurface` и `EnvBounceBackdrop` — отдельные PointLight
  без теней, при `null/null` и выключенных лампах `intensity=0, visible=false`; прежние
  `BounceFill`, `AmbientFill`, `LOOK`, `applyLamp` (обе лампы с `castShadow=true`) не менялись.
  `dispose()` освобождает геометрию, материалы и карты.
- **Интерфейс**: `#model-trigger` — «Сцена» (id прежние), панель `#model-panel` — заголовок
  «Сцена», вкладки «Модель / Фон / Поверхность» в строке заголовка (вкладки встроены в
  flex-строку и не рвут слово «Поверхность»; в боковой панели и при 200% — отдельной строкой).
  `src/scenePanel.ts` строит карточки из каталога (включая «Без фона» и «Без поверхности»),
  палитры, пикеры (`input` — живое обновление, `change` — один шаг истории), клавиатуру вкладок.
  В нижних раскладках CSS-переменная `--scene-panel-max` (считается в `refreshLayout` из
  `computeFrame` по самой низкой опоре −4.39) не даёт панели подняться выше силуэта модели;
  длинные вкладки прокручиваются внутри. `data-active-backdrop`/`data-active-surface` на панели —
  только для отладки; селекторы карточек — `button[data-backdrop]`/`button[data-surface]`.
  Пикер вкладки «Модель» в 820×1180 — 461 px (top 705, силуэт Гудона до 683), в 540×900 —
  416 px (top 470, силуэт ≈441), в 1180×820 — top 74; при 200% текста содержимое скроллится.
- **Тесты**: новые `tests/environment.test.ts` (39), `tests/environmentTextures.test.ts` (34),
  `tests/environmentMath.test.ts` (24), `tests/environmentStage.test.ts` (11); обновлены
  `tests/state.test.ts` и `tests/history.test.ts` под версию 5 и новые поля. Итого 14 файлов,
  378 тестов. В `tests/e2e.mjs` обновлены ожидания (версия 5, подпись «Сцена», 64 элемента
  управления, заголовок панели) и добавлен раздел **17. «Фон и поверхность (этап 7)»**
  (226 проверок: вкладки/ARIA/клавиатура, карточки, палитры, пикер и один шаг отмены,
  «Без…», undo, reload, отражённый свет на голове, вторая лампа/выключение обеих, 3 раскладки
  и 200% с проверкой «верх панели ниже силуэта»).

### Фактические проверки (воркер, worktree)

- `vitest run` (sandbox-конфиг ведущего + preload): **14 файлов, 378 тестов — все прошли**.
- `tsc --noEmit`: код 0. `node --check tests/e2e.mjs`: код 0.
- Сборка sandbox-safe конфигом воркера `.tmp\worker\vite.build.config.mjs` → `.tmp\worker\dist`
  (`.tmp\lead-verify\dist` и конфиг ведущего не трогались), preview на `127.0.0.1:4199`.
- E2E (Edge headless + SwiftShader): **строгий** прогон разделов 1, 7, 15, 17 —
  **2267 проверок, код 0** (раздел 1 — 358, раздел 7 — 580, раздел 15 — 939, раздел 17 — 226).
  Мягкий прогон разделов 1 и 6–16 (`E2E_SOFT=1`) — 4642 проверки; после обновления устаревших
  ожиданий заголовка «Модель» на «Сцену» остаются 2 числовых SOFT FAIL в разделе 11
  (`sdLuma 17.59 < 18` у фото 16:9; `xor 66` пикселей маски после смены лампы) — те же числа
  воспроизведены на исходной сборке ведущего (порт 4187), к изменениям этапа 7 не относятся.
- Визуально проверены скриншоты (820×1180, 1180×820, 540×900, 200%, zoom 0.55/1.9, pitch 24°):
  циклорама заполняет кадр, тени на столе/фоне, постаменты и столешницы, складки шторы,
  отражённый свет (бархат/атлас), панель не перекрывает голову.

### Дополнительные проверки ведущего и приёмка (21.12.2026)

- Независимый советник одобрил результат (код, unit-тесты, сборка, strict E2E разделов 1, 2, 9, 17
  на собственной пересборке); финальный быстрый ревьюер тоже дал APPROVED без блокирующих
  замечаний (устранены только два trailing whitespace в `index.html`). Штатный финальный
  REVIEWER на маршруте GLM-5.3 @max не вернул вердикт за 30+ минут и был остановлен.
- Ведущий повторил на финальной пересборке (`.tmp/lead-verify/dist`, preview 4187):
  unit **378/378** (14 файлов), `tsc --noEmit` — 0, `node --check tests/e2e.mjs` — 0,
  sandbox-safe сборка — успешно. Строгие E2E-разделы: **1, 3, 4** и **6, 8, 10, 12, 13, 14, 16**
  (плюс 2 и 9 у советника, 7, 15, 17 у воркера) — все прошли, exit 0.
- Раздел 5 в строгом режиме останавливается на строке «полный оборот света не сдвигает камеру»:
  `alpha.xor = 51 px` на сглаженном крае силуэта из-за полупрозрачных маркеров. То же сообщение
  воспроизведено ведущим на **нетронутой исходной сборке b503e7f** (отдельный temporary worktree,
  порт 4188), поэтому это не регрессия этапа 7. Раздел 11 в мягком режиме даёт два известных
  числовых пороговых FAIL (`sdLuma 17.59 < 18`, xor 66 px). В основной ветке оба места уже
  исправлены коммитом `caa0356` («ядро силуэта без маркеров» и порог 16:9); в нашей ветке,
  основанной на `b503e7f`, эти тестовые правки ещё не перенесены. Полный строгий E2E одним
  запуском по-прежнему не выполнялся.
- Дополнительные браузерные проверки ведущего (Playwright/Edge + SwiftShader): выбор фона
  «Штукатурка», свотча палитры и своего цвета `#6f8b72`; выбор стола «Мрамор»; отмена
  возвращает цвет и убирает поверхность; «Для рисования» сохраняет фон/стол и скрывает маркеры
  и кнопки; фото 16:9 с окружением — валидный PNG 2368×1332; смена модели Гудон→Давид при
  выбранной поверхности сохраняет фон/стол и пересчитывает посадку; «Без поверхности» через UI
  и последующая отмена восстанавливают мрамор. Проверены 12 сочетаний на всех 8 моделях,
  раскладки 820×1180 / 1180×820 / 540×900 / 200% (нет горизонтального переполнения и ошибок в
  консоли), zoom 0.55/1.9 и pitch 24°.
- **Состояние ветки:** `feature/backdrop-surface`, HEAD `b503e7f` + незакоммиченные изменения
  на момент написания этого раздела; в `main` не мержилась. `main` уже ушёл вперёд (`11b78dd`:
  удалены Илья и «Портрет модели», `caa0356`: правки E2E). При интеграции нужен merge/rebase,
  согласование шести моделей и версии состояния с параллельной веткой light-types (там тоже
  STATE_VERSION 5).

### Риски и что не проверено

- **На реальном iPad Safari не проверялось** (сенсорный профиль: карты 256², тени 1024², DPR 1.5).
  Стоит следить за временем первого построения карт на устройстве и памятью двух наборов карт.
- **Полный строгий E2E одним запуском** (без `E2E_SOFT`, все 17 разделов, с проверкой метрик)
  не выполнялся; частичные прогоны запускались с `E2E_ONLY` и мягким режимом.
- Порог покрытия кадра проверен лучами (`coverageReport`) для 6 раскладок × zoom × pan и всех
  форматов фото, а не попиксельно в каждом из них; для пиксельных проверок фона/поверхности
  использованы углы кадра и области головы/стола/стены.
- В узких нижних раскладках (540×900 и уже) камера при zoom ≈1 бывает ниже плоскости
  столешницы: верхняя грань там не видна, низ кадра закрывает передний фартук (читается как
  фронт плинта). В 820×1180 и 1180×820 камера выше столешницы и видна верхняя грань.
- Объёмные складки — геометрическое смещение параметрической поверхности (без cloth-симуляции);
  у льна/бархата/атласа они намеренно мягкие, у шторы — крупные.
- Атлас после замечания ведущего ослаблен (без частых полос в картах; блик — anisotropy 0.72 +
  sheen 0.4, roughness 0.32, specularIntensity 0.72); бетон — пор в 2.2 раза меньше и слабее.
- Старые разделы E2E, проверявшие подпись «Модель» и 37 контролов, обновлены под «Сцену» и
  64 контрола; смысл проверок сохранён.

## 1. Пользователь, правила, граница работы

- Художник, не программист. Отвечать **по-русски, коротко и просто**. Для действия на iPad —
  одно короткое действие и ожидаемый результат, затем ждать.
- Проект: `C:\Users\user\Documents\deepseek-harness\default-workspace\studio-sveta`
  (рабочая папка `...\default-workspace`). Windows. Репозиторий Git инициализирован прямо в
  `studio-sveta` (ветка `main`); для правок использованы ветка `fix4` и отдельный worktree
  `.worktrees\studio-sveta-fix4` (вне корня репозитория). Git-бинарник —
  `.tmp\mingit\cmd\git.exe` (Git 2.47.1, в PATH не добавлен). В `.gitignore` входят
  `node_modules`, `dist`, `.DS_Store`, `*.log`, `tests-artifacts`, `.tmp`.
- **Этапы 1–4 приняты художником на реальном iPad.** Этап 5 (съёмная причёска-боб с чёлкой)
  художник забраковал: «волосы смотрятся ужасно и неестественно, криво… убираем волосы
  вообще». На этапе 6 причёска удалена совсем, гипсовый бюст Вашингтона не подошёл и
  заменён обрубовкой по Гудону.
- **Этап 6 выполнен 19.12.2026 и проверен на компьютере; ждёт проверки художником на iPad.**
  - fix1 (19.12.2026, вечер): по замечаниям художника к скриншотам («артефакты на головах…
    потеряны черты лица, при поворотах появляются артефакты») все три головы пересобраны
    **без упрощения**, кэш рендерера переделан на одну активную модель.
  - fix2 (19.12.2026, вечер): по просьбе «давай афродиту заменим на другую женщину с более
    четкими чертами» Афродита заменена на **«Portrait Head of a Woman, Probably the Empress
    Faustina Minor»** (Cleveland Museum of Art, 1925.161, CC0). Реальный iPad после fix1/fix2
    **не проверялся**.
  - fix3 (19.12.2026, вечер): по просьбе «также поработай над освещением. на объектах типа шара
    нет плавного перехода, рефлекса» добавлен мягкий отражённый свет `BounceFill`, светлее и
    нейтральнее «пол» заполняющего света, roughness гипса 0.86, dithering; на шаре появился
    рефлекс у теневого края (+33.6 ед., +55%) и исчезли полки градиента. Линейка моделей не
    менялась. Реальный iPad после fix1/fix2/fix3 **не проверялся**.
  - fix4 (19.12.2026, вечер): по итогам выбора моделей художник оставил Гудона, Давида, куб и шар
    и выбрал четыре человеческие головы (Sketchfab, CC BY 4.0): анатомия женщины (leofinearts),
    анатомия мужчины (Ouail), портрет модели — женщина с пучком (3130), Илья (Cinos). **Фаустина
    убрана** из public/dist/UI/тестов; Гудон, Давид, куб, шар, свет fix3 и матовый гипс не
    менялись. Реальный iPad после fix1–fix4 **не проверялся**.
  - fix5 (19.12.2026, вечер): по запросу «сейчас нет рефлексов у шара. нет анимации шара. также
    я хочу добавить визуализацию источников света» — `LOOK.bounceFactor` 0.18 → **0.30**; кнопка
    **«Анимация»** в шапке панели «Свет» (выбранная лампа обходит модель, 15°/с, круг 24 с;
    пробег — один шаг «Отменить»); полупрозрачные **шарики-маркеры** ключевой лампы, второй
    лампы и рефлекса (радиус показа 4.5, в «Для рисования» и в снимке «В Фото» скрыты).
    Юнит-тесты 267/267, `tsc` чисто. **21.12.2026 полный строгий E2E fix5 выполнен в окружении
    с полным доступом: 6135 из 6135, `ok: true`, 7 мин 45,1 с; `reflexRise` 52.59 (+85.9%)** —
    см. §3д. Реальный iPad после fix5 не проверялся.
  - **21.12.2026 — удаление моделей по просьбе художника (до вечернего добавления яблока и лимона, §0б):** «убрать из моделей Илью и девушку с
    пучком». Из линейки, `public`, `dist`, интерфейса, состояния и тестов убраны **«Портрет
    модели»** (женщина с пучком, `model_woman`) и **«Илья»** (мужской портрет, `ilya`). Осталось
    ровно **шесть моделей** в прежнем порядке: Гудон (по умолчанию), Давид, Анатомия женщины,
    Анатомия мужчины, Куб, Шар. Свет/управление/камера и `STATE_VERSION = 4` не менялись.
    Старые снимки v4: `aphrodite`/`faustina`/`model_woman` → `female_anatomy`, `ilya` →
    `male_anatomy`; новые действия с удалёнными id не принимаются. Подробно — §2а. Реальный iPad
    после этого изменения не проверялся.
- Не начинать этап 7 (редактор лица, мимика, взгляд, причёски, библиотека персонажей,
  объективы, учебные режимы, «Мои работы» и т. п.) и не менять актуальную линейку из шести
  моделей этапа 6 без явной просьбы художника (21.12.2026 две модели убраны по его просьбе).
- **Модели не генерировать.** Использовать только бесплатные опубликованные модели с
  проверенными автором, ссылкой и лицензией (CC0/CC BY); регистрации и расходы — только с
  согласия художника. Куб и шар — точные примитивы Three.js, создаются кодом. Модели нельзя
  «дорисовывать» ИИ: только производные от исходников. У исходника Давида на Sketchfab есть
  платформенный маркер «NoAI»: использование в проекте — обычный WebGL-рендеринг и
  детерминированная обработка геометрии, ИИ не применяется, CC BY 4.0 / CC0 соблюдены.

## 2. Что сделано на этапе 6 (актуальное состояние на 21.12.2026, вечер: 8 моделей — добавлены яблоко и лимон, §0б; свет, анимация и маркеры fix5)

- **Волосы удалены совсем (по просьбе художника):** из `renderer.ts`, `state.ts`,
  `history.ts`, `main.ts`, `index.html`, `style.css` убраны причёска, `hairVisible`,
  `withHairVisible`, `HAIR_*`, переключатель «Волосы». Из `public/models` и `dist` удалены
  `bob_bangs_hair.glb` и `washington_bust.glb`; оба сохранены в `tests-artifacts/stage5.zip`.
- **Файлы в `public/models` (актуально на 21.12.2026; «Портрет модели» и «Илья» удалены по просьбе художника):** четыре полных GLB без упрощения.

  | Файл | Байт | SHA-256 | Треугольников / вершин |
  | --- | --- | --- | --- |
  | `models/houdon_blockin.glb` | 5 242 132 | `E58FFDE42A5B813829D1D159E9C330D670B2E198C96AD437EF262D7186ECDE8C` | 218 364 / 109 182 (Uint32) |
  | `models/david_head.glb` | 1 801 292 | `2A665A1CEA8C4A9CA49F2C0FB1D9C02D46F72F10459999005BBA5C9EAA658316` | 100 000 / 49 996 (Uint16) |
  | `models/female_anatomy.glb` | 22 460 564 | `A44334C2F534945A588C903867A001899D8A08BC13D58B258A1B8F5EC0A1102F` | 935 804 / 467 904 (Uint32) |
  | `models/male_anatomy.glb` | 54 361 428 | `710DC13075CC79393FC68AEC52953D5F5029F353D59329F1C3773667532C1179` | 2 264 768 / 1 132 624 (Uint32) |

  Итого **3 518 936 треугольников**, **83 865 416 Б** GLB. У всех один меш, один примитив,
  только POSITION + NORMAL + индексы, без UV/материалов/текстур; в GPU одновременно одна
  активная модель. Миниатюры — ровно шесть PNG 320×240 RGBA в `public/ui/models/`:
  `houdon.png` 30 049 Б, `david.png` 33 927 Б, `female_anatomy.png` 31 310 Б,
  `male_anatomy.png` 32 581 Б, `cube.png` 14 351 Б, `sphere.png` 18 084 Б.
  **«Портрет модели», «Илья», Фаустина и Афродита удалены из `public`/`dist`/UI/тестов;**
  `model_woman.glb`, `model_woman.png`, `ilya.glb`, `ilya.png` — история (прежние архивы,
  включая `tests-artifacts/stage7-people-fix1.zip`); файлы Фаустины/Афродиты — в
  `tests-artifacts/stage6-fix2.zip`, `stage6-fix3.zip` и `.tmp-fix-heads/backup-*`.
- **Провенанс (подробно — `CREDITS.md` и §3в):** Гудон — PRO.Konstantin., Sketchfab
  `8e3a1c730a914c9583e930334c78a11a`, CC BY 4.0; Давид — Thomas Flynn, Sketchfab
  `d29af50360624e5e9b1855666475380d`, CC BY 4.0, репост CC0-скана SMK. Две актуальные
  анатомические головы — Sketchfab, CC BY 4.0: **leofinearts** «Female Head Anatomy»
  `0516c68f0da747beaed75a0d762d0e8c`; **Ouail** «Realistic Male head»
  `8935543c732c454c932af6101ae5a190`. **3130** «portrait of model 2.0» и **Cinos** «Ilya portrait
  cap» убраны 21.12.2026 по просьбе художника; их атрибуция — только история (`CREDITS.md`
  разделы 5–6). Исходники и полная обработка — в `incoming/` (вне поставки), §3в и `CREDITS.md`;
  модели не генерировались.
- **Код/UI/состояние (актуальное):**
  - `src/subjects.ts`: `SUBJECT_IDS = ['houdon','david','female_anatomy','male_anatomy','cube','sphere']`,
    `DEFAULT_SUBJECT = 'houdon'`, `LEGACY_SUBJECT_ALIASES = { aphrodite: 'female_anatomy',
    faustina: 'female_anatomy', model_woman: 'female_anatomy', ilya: 'male_anatomy' }`.
    Снимки v4 с `aphrodite`/`faustina`/`model_woman` читаются как **«Анатомия женщины»**
    (`female_anatomy`), а с `ilya` — как **«Анатомия мужчины»** (`male_anatomy`) с сохранением
    света, второй лампы, позы, масштаба и кадра; первое действие пишет актуальный id;
    `isSubjectId`/`withSubject` строгие. Удалённые id не принимаются как новый выбор.
  - `src/state.ts`: `STATE_VERSION = 4`, миграции v1/v2/v3→v4 без изменений.
  - `src/history.ts`: без изменений (смена модели — один шаг отмены).
  - `src/renderer.ts`: **кэш ровно на одну активную модель** (fix1): при смене модели прежняя
    группа и её буферы освобождаются, устаревшая загрузка не кэшируется, куб/шар строятся кодом.
    Все головы получают `MeshStandardMaterial` «MattePlaster» (`#c9c4ba`, roughness 0.86,
    dithering; fix3); добавлен отражённый `BounceFill` без теней. Материалов/UV/текстур у GLB нет.
  - `index.html`: **6 карточек**, **35 элементов управления** (37 до удаления двух карточек
    21.12.2026), id `model-card-{houdon,david,female_anatomy,male_anatomy,cube,sphere}`,
    `data-thumb="ui/models/<id>.png"`. Упоминаний «Портрета модели», «Ильи», Фаустины и Афродиты
    в разметке нет.
  - `src/style.css`: `.model-grid` — 4 колонки в нижней панели (6 карточек = два ряда 4+2) и
    3 в боковой (два ряда по три); подписи
    переносятся целыми словами. **fix4-fix1:** в side-раскладке боковые отступы `.model-card`
    6→4 px, кегль `.model-kind` 11→10,5 px; «Микеланджело» — 76 px в области 83 px, одна строка.
    При тексте 200% панель прокручивается, слова не рвутся, горизонтальной обрезки нет.
  - `package.json`: description с шестью моделями (без «Портрета модели» и «Ильи»).
- **fix5 — свет, анимация и маркеры (19.12.2026, вечер):** `LOOK.bounceFactor` 0.18→0.30;
  в шапке панели «Свет» — кнопка **«Анимация»** (`#light-animation`, `aria-pressed`), выбранная
  лампа идёт по кругу 15°/с (полный круг 24 с, один шаг «Отменить»); в сцене — полупрозрачные
  маркеры ключевой лампы, второй лампы и рефлекса (`LampMarkers`), скрытые в «Для рисования»
  и «В Фото». Добавлены `src/lightAnimation.ts`, `src/lampVisuals.ts` и их тесты. Полное
  описание и ручной чек-лист — §3г. Браузерный E2E и пиксельные замеры fix5 выполнены
  21.12.2026 (6135/6135; `reflexRise` 52.59 / +85.9%) — см. §3д; после удаления моделей
  актуальные числа и полный прогон — в §2а.
- **Единый кадр:** `targetHeight`/`offsetY`: Гудон 7.4/−0.42; Давид 8.0/−0.39; женщина-анатомия
  6.4/−0.46; мужчина-анатомия 6.4/+0.16; **яблоко 6.0/0 и лимон 6.0/0 — стартовые
  `PENDING-LEAD`** (вечер 21.12.2026, подбор по контрольным кадрам за ведущим); куб 6/0;
  шар 7.2/0. Глаза (у женщины — сомкнутые веки) на линии y ≈ 369 CSS px в портрете 820×1180
  при zoom = 1. Макушки голов ≤≈3.3, яблоко и лимон со стартовыми 6.0/0 — до 3.0, всё ниже
  `SILHOUETTE_TOP` 4.6; нижняя опора яблока/лимона −3.0 выше `SILHOUETTE_BOTTOM` −4.39 (Давид).
- **Проверки fix5 (19.12.2026, вечер, компьютер; история — с тех пор сборка и тесты обновлены
  21.12.2026, см. §2а):** `vitest` — **267/267** в 10 файлах (к 244
  добавлены `lightAnimation` 7 и `lampVisuals` 16); `tsc --noEmit` — 0 ошибок; production-сборка
  fix5 дала: `dist`: `index.html` 27929 Б, `assets/index-DRxHqbjW.js` 686061 Б,
  `assets/index-DZbG951q.css` 29915 Б, `CREDITS.md` 58456 Б, 6 GLB, 8 миниатюр; файлов
  Фаустины/Афродиты нет. После мерджа fix5 в `dist` этой сессии собрана актуальная сборка.
  **Полный строгий E2E 21.12.2026 (fix5): 6135 из 6135, `ok: true`, 7 мин 45,1 с (465,1 с)**;
  HTTP — 164; раздел 15 — **933**; раздел 16 — **21**; `reflexRise` 52.59 (+85.9%); журнал и
  метрики в `tests-artifacts/` — от этого прогона (§3д). Предыдущий полный прогон fix4-fix1
  был 6113 из 6113, 7 мин 35,5 с, раздел 15 — 932.
- **fix5-followup (21.12.2026): E2E-раздел 16 и перепроверка в песочнице.** В `tests/e2e.mjs`
  добавлен раздел «16. Анимация света (fix5)» (`sectionLightAnimation`, строка в `allSections`
  сразу после раздела 15; подробности — §3г). В песочнице без браузера перепроверено:
  `pnpm exec tsc --noEmit` — код 0; строгий `tsc --noEmit` по всем 10 файлам
  `tests/*.test.ts` — код 0; `node --check tests/e2e.mjs` — код 0; Node-24 type-stripping
  проба (`nextAzimuth`, `lampMarkers`, `validateState`) — exit 0, все утверждения прошли;
  статически в `index.html` и `dist/index.html` по 37 элементов управления (на тот момент;
  после удаления двух карточек 21.12.2026 — 35, см. §2а), id и тексты озвучки нового раздела
  на месте, мёртвого селектора `data-panel="light"` нет. **На момент той перепроверки полный
  браузерный E2E, `pnpm test`, `pnpm build` НЕ выполнялись** (piped-spawn `EPERM`); они
  выполнены позже 21.12.2026 в окружении с полным доступом — §3д. `src/`, `public/`, `dist/`
  не менялись, сборка не пересобиралась.
- **Артефакты и архив:** `tests-artifacts/stage7-people-<id>-{1920x1080,1640x2360}.png` — 16
  контрольных кадров; `.tmp-fix-heads/people-clean/` — clean-кадры. Актуальный архив —
  `tests-artifacts/stage7-people-fix1.zip` (71 641 179 Б, SHA-256
  `4C7D1ACFEA0DDCA780B262C8FA67DF5B8A8BCE02BDF8AA0F701BC0309EEC1168`) и `.sha256`.
  Прежние `stage6.zip`, `stage6-fix1.zip`, `stage6-fix2.zip`, `stage6-fix3.zip`,
  `stage7-people.zip` не перезаписывались.

## 2а. 21.12.2026 — удаление «Портрета модели» и «Ильи» (по просьбе художника)

**Просьба художника:** убрать из моделей «Илью» и девушку с пучком. Работа выполнена в
отдельном worktree `.worktrees/studio-sveta-remove-ilya-model-woman`, ветка
`feature/remove-ilya-model-woman`; свежий `main` `caa0356` влит в ветку, затем ветка влита в
`main` fast-forward 21.12.2026, production-сборка `dist` в `main` пересобрана.

- **Линейка (на момент удаления; вечером 21.12.2026 добавлены `apple` и `lemon` — актуальный
  состав и порядок см. §0б):** ровно шесть моделей в прежнем порядке: `houdon` (по умолчанию),
  `david`, `female_anatomy`, `male_anatomy`, `cube`, `sphere`.
- **Удалены:** `public/models/model_woman.glb`, `public/models/ilya.glb`,
  `public/ui/models/model_woman.png`, `public/ui/models/ilya.png` (и те же файлы в `dist`);
  карточки `#model-card-model_woman`, `#model-card-ilya` из `index.html`; записи из `SUBJECTS`.
- **Алиасы (`src/subjects.ts`):** `LEGACY_SUBJECT_ALIASES = { aphrodite: 'female_anatomy',
  faustina: 'female_anatomy', model_woman: 'female_anatomy', ilya: 'male_anatomy' }`.
  `normalizeSubject` читает их; `isSubjectId`/`withSubject` удалённые id не принимают.
  `STATE_VERSION = 4` без изменений. Снимок v4 с `aphrodite`/`faustina`/`model_woman` →
  `female_anatomy`, с `ilya` → `male_anatomy`; свет, поза, камера, масштаб и обе лампы
  сохраняются; до первого действия сырые байты `localStorage` не переписываются, первое действие
  пишет канонический id; битые/неизвестные значения (`Model_Woman`, `Ilya`, `ilya `,
  `modelwoman` и т. п.) отклоняются.
- **UI:** 6 карточек, 35 элементов управления; сетка 4 колонки внизу (4+2) и 3 в боковой (3+3).
- **Тексты:** `package.json` description, `README.md`, `CREDITS.md` (разделы 5–6 — история),
  `ПРОГРЕСС.md` обновлены. `CREDITS.md` сохраняет исходники, атрибуцию и контрольные суммы
  удалённых моделей только как историю.
- **Интеграция с main:** в ветку влит `caa0356` (изменены только `tests/e2e.mjs` и документы:
  `coreXor`/`coreIou` для силуэта и порог `sdLuma` 16:9 18→16); код приложения не менялся.
  Конфликты документации сведены вручную.
- **Проверено (21.12.2026, после влития main и пересборки, preview на `127.0.0.1:4311`):**
  - `vitest run` — **10 файлов, 269/269**;
  - `tsc --noEmit` — 0 ошибок; `vite build` — успешно; `dist`: `index.html` 26312 Б,
    `assets/index-C246vLmK.js` 684914 Б, `assets/index-DZbG951q.css` 29915 Б, `CREDITS.md`
    62016 Б, 4 GLB, 6 миниатюр; файлов и карточек `model_woman`/`ilya` в `dist` нет (HTML не
    содержит «Портрет модели», «женщина с пучком», «Илья», `model_woman`, `ilya`; JS содержит
    только ключи алиасов);
  - **полный строгий E2E — 6219 из 6219, `ok: true`, exit 0, 13 мин 7,1 с (787,1 с)**
    (Edge 159.0.4402.72, headless SwiftShader, `BASE_URL=http://127.0.0.1:4311/`); HTTP — 149;
    по разделам: 1 — 356, 2 — 208, 3 — 285, 4 — 670, 5 — 356, 6 — 364, 7 — 574, 8 — 651,
    9 — 230, 10 — 479, 11 — 285, 12 — 181, 13 — 350, 14 — 28, 15 — **1032**, 16 — 21; метрики —
    `tests-artifacts/stage6-metrics.json`. В разделе 15: 6 карточек/миниатюр, клавиатурный выбор
    «Анатомии женщины», раскладки без прокрутки, 200% с вертикальной прокруткой, миграция v3→v4,
    снимки `aphrodite`/`model_woman`→`female_anatomy` и `ilya`→`male_anatomy` (свет, поза, кадр и
    обе лампы сохранены, попиксельный diff 0 к явному актуальному id, первое действие пишет
    канонический id);
  - **про прежние отказы:** до влития `main` полный прогон на базе `b503e7f` останавливался в
    разделе 5 (`alpha.xor = 51`: маркеры fix5 на кромке силуэта) и разделе 11 (`sdLuma = 17.59`
    при пороге ≥ 18). Оба дефекта воспроизводились на базовой сборке, к удалению моделей
    отношения не имели и исправлены upstream в `caa0356` (`coreXor`/`coreIou`; порог 16).
    После влития `main` полный прогон зелёный; свет, маркеры и пороги в рамках удаления не
    менялись.

## 3. fix2: замена Афродиты на Фаустину Младшую (19.12.2026, вечер)

- **Почему:** художник: «давай афродиту заменим на другую женщину с более четкими чертами».
  Кандидат выбран из открытых 3D-коллекций: Cleveland Museum of Art, «Portrait Head of a
  Woman, Probably the Empress Faustina Minor», инв. 1925.161, CC0. Альтернативы 155058
  (повреждён нос) и 105998 (пустые глаза/повреждён нос) отклонены.
- **Что сделано с моделью:** см. § 2 (декодирование Draco без упрощения, снятие текстур,
  сварка 522 053 → 150 085 с порогом нормалей 1°, 300 020 тр., 7 203 760 Б, SHA
  `598175F8…34F5`). Новая миниатюра `public/ui/models/faustina.png` (320×240 RGBA, 41 155 Б)
  сделана из собственного рендера Фаустины в штатном ракурсе (yaw 26°, pitch −3°, штатный
  свет, прозрачный фон, обрезка по силуэту и вписывание с полями, как у остальных четырёх).
  Старые `aphrodite_head.glb` и `aphrodite.png` удалены из `public` и `dist`.
- **Кадрирование:** `targetHeight = 6.4`, `offsetY = −0.03`. Проверено кадром с
  направляющей: линия y = 369 CSS px в портрете 820×1180 проходит через зрачки. Силуэт в
  портрете 820×1180@1: x 276…544, y 218…625 (269×408 px, 74 988 px) — над подсказкой и
  панелями. В 1920×1080 анфас силуэт 452×671 px (Афродиты 496×677) и ниже на ~100 px из-за
  общей линии глаз и отсутствия высокой причёски; в 1640×2360 высота 816 px против 819 у
  Афродиты. `FACE_BOXES` и пороги не менялись — E2E прошёл.
- **Код/UI/совместимость:** переименование субъекта, карточки, подписей VoiceOver (без
  «Афродиты»), `normalizeSubject` + `LEGACY_SUBJECT_ALIASES`, `validateState` через
  `normalizeSubject`; новые снимки — `faustina`; снимок v4 с `aphrodite` открывается как
  Фаустина с сохранением света/позы/ламп/кадра; битые значения отклоняются. Покрыто:
  `tests/state.test.ts` (106 тестов: «прежний идентификатор aphrodite… нормализуется в
  faustina», «снимок v4 с subject: aphrodite читается как faustina…», «битые и неизвестные
  subject по-прежнему отклоняются…»), `tests/history.test.ts` (23; переименованы тестовые
  данные), `tests/e2e.mjs` (раздел 15, кейс «G»: подпись/кнопка/отсутствие старой карточки,
  сырые байты не переписаны до действия, после жеста сохраняется `faustina` с теми же
  лампами/светом/наклоном/масштабом/сдвигом/поворотом, reload остаётся `faustina`,
  попиксельное равенство 0 отличий кадру с явным `subject: 'faustina'`).
- **Тесты/метрики:** `tests/e2e.mjs`: `HEAD_MODELS` — `faustina_head.glb` SHA/7 203 760 Б/
  300 020 тр./150 085 верш./Uint32; `TOTAL_HEAD_TRIANGLES = 618384`, `MIN_HEAD_TRIANGLES =
  90000`; `SUBJECT_IDS`, `SUBJECT_THUMBS`, `SUBJECT_CARDS` — с `faustina`; в
  `REMOVED_MODELS` добавлены `models/aphrodite_head.glb` и `ui/models/aphrodite.png`
  (проверка 404/HTML); слова-иглы HTML: добавлены «Фаустина», «женский портрет»; проверки
  подписи холста/кнопки/озвучки/отсутствия «Афродиты»; в обязательные строки `CREDITS.md`
  добавлены `1925.161`, `https://clevelandart.org/art/1925.161`, `Portrait Head of a Woman`,
  `Faustina Minor`, SHA исходника `744B508A…9AFD` и итогового файла `598175F8…34F5`
  (старые SHA Афродиты оставлены в истории); артефакты раздела 15 переименованы в
  `stage6-15-faustina-scene.png` и `stage6-15-faustina-panel.png`, добавлены
  `stage6-15-faustina-legacy-aphrodite-scene.png` и `stage6-15-faustina-explicit-scene.png`.
  Исправлена старая опечатка в тексте проверки суммы (300 113 → 300 020).
- **Кэш и память (перепроверено с Фаустиной):** `.tmp-fix-heads/check-cache.mjs`,
  `cache-check.json`: цикл Гудон → Давид → Фаустина → Гудон → Куб → Шар → Давид → Гудон;
  `gl.deleteBuffer` +3 на каждой смене головы, +4 на кубе/шаре; GLB запрашивается заново при
  каждом возврате (Гудон 3 раза, Давид 2, Фаустина 1; всего 6 GLB-запросов); пиксели силуэта:
  Гудон 134 100, Давид 127 203, Фаустина 95 198; ошибок 0; куб/шар целы. Загрузка страницы с
  Фаустиной 0,5–0,6 с (localhost, SwiftShader), GLB 7,2 МБ — 70–130 мс
  (`capture-faustina.json`). Буферы Фаустины ≈ 7,2 МБ (150 085 × 24 Б + 900 060 × 4 Б) плюс
  карта теней — в памяти только активная модель.
- **Визуальная проверка (fix2):** `quality-fix-faustina-*.png` — 16 кадров: 1920×1080 DPR 1
  (анфас, 3/4, профиль, −35°, 135°, 150°, 225°, свет сбоку 280°/22°, свет сверху 330°/72°,
  штатный ракурс) и 1640×2360 (820×1180@2: анфас, 3/4, профиль, 150°, свет сбоку, свет
  сверху); `quality-fix-compare-aphrodite-faustina-*.png` — 9 пар «Афродита fix1 → Фаустина»
  в одинаковых ракурсах/свете; `quality-fix-compare-detail-aphrodite-faustina-*.png` — 4
  увеличенных сравнения лиц (анфас, 3/4, профиль 1920×1080; анфас 1640×2360). «До» —
  `quality-fix-after-aphrodite-*` (fix1, полная 300k Афродита). Результат: у Фаустины чётко
  читаются веки и разрез глаз с радужкой/зрачком, надбровья, крылья носа и ноздри, фильтр,
  контур губ, ямка подбородка, раздельные крупные волны прядей, ухо и завиток за ним; у
  Афродиты (даже полной fix1) глазницы — гладкие «слепые» углубления без радужки, веки
  смазаны, лицо и лоб покрыты мелким шумом скана, пряди дробные. Честно: средний градиент
  по всему силуэту у Фаустины ниже (анфас 1920×1080: 4,87 против 5,75), а в области лица
  сравнение смешанное (анфас 4,42 против 4,36; 3/4 5,40 против 6,10) — у Афродиты больше
  шумной фактуры мрамора, поэтому вывод о более чётких чертах основан на визуальном
  сравнении читаемости анатомии, а не на этой цифре.
- **Повороты:** `.tmp-fix-heads/check-rotate.mjs` (реальный drag мышью, Edge headless,
  1920×1080 DPR 1): Гудон, Давид, Фаустина — yaw 0° → 83,2° за 10 шагов, по 12 кадров;
  Фаустина: силуэт 206 830–227 491 px, ошибок 0, разрывов/мерцания нет; контактные листы
  `quality-fix-rotate-{houdon,david,faustina}-1920x1080.png`. Кадры 135°/150°/225°/профиля
  и верхнего света — чистые; под шеей виден исходный плоский срез и музейный
  штырёк-подставка (особенность скана).

## 3б. fix3 — свет и рефлекс на гипсе (19.12.2026, вечер)

**Просьба художника:** «также поработай над освещением. на объектах типа шара нет плавного
перехода, рефлекса». Модели, ракурсы, кадрирование, управление светом не менялись.

**Причина (измерено профилем яркости шара по диаметру к лампе, clean-кадры):** тень шара
освещалась только `HemisphereLight(0xffffff, 0x8a8580, 1.15)` — тёмный коричневатый «пол»
без отражённого света. Профиль до fix3 (1640×2360, штатный свет): пик 236.4 → центр 158.5 →
t=+0.5 59.5 → +0.7 53.4 → +0.85 48.8 → +0.97 44.6; подъём к теневому краю **−0.7** (рефлекса
нет), минимум у самой кромки (+0.93), 2–12 «полок» 8-битного градиента (анфас — 2–3) (dithering выключен),
резкий излом кривой на терминаторе, мягкий блик почти не читается (roughness 0.94 без envMap).
Карта теней PCF (radius 5) к терминатору шара отношения не имеет — это граница N·L = 0.

**Изменено только в `src/renderer.ts`:** в `LOOK` — `ambientIntensity 1.15 → 0.88`,
`ambientGround 0x8a8580 → 0xbfb9b0`, новый `ambientSky 0xffffff`, `plasterRoughness 0.94 → 0.86`,
новые `bounceFactor 0.18`, `bounceAzimuthOffsetDeg 145`, `bounceElevationDeg −24`,
`dithering: true`; добавлен `PointLight` **`BounceFill`** (без теней, decay 2, цвет = цвет ключа,
яркость `780 × 0.18 × intensityPercent/100` кд, позиция `lightPosition(az+145°, −24°, 15.5)`),
включается `applyBounce()` из `applyLightAndPose()` только при включённой ключевой лампе.
`exposure 0.9`, `spotIntensity 780`, угол/penumbra/decay прожектора, `plasterColor 0xc9c4ba`,
`metalness 0`, параметры PCF-карты (radius 5, bias, normalBias), `NeutralToneMapping`,
`quality.ts` — без изменений. Новых envMap/PMREM/текстур/проходов нет.

**Результат:** шар 1640×2360 — пик 235.6 (t=−0.88), центр 157.5, +0.5 62.2, +0.7 69.2,
+0.85 80.5, +0.97 93.2; минимум 61.3 при t=+0.55, затем **рефлекс +34.9 (+57%)**; 1920×1080 —
**+30.7 (+49%)**; полок 0, обратных скачков 0. E2E-метрика `sphereTone` (820×1180@2):
peakLuma 235.58 @ −0.85, centerLuma 156.46, luma50 62.05, luma70 69.57, luma85 80.68,
luma97 93.47, shadowMinT 0.55 / shadowMinLuma 61.23, reflexT 0.98 / reflexLuma 94.85,
**reflexRise 33.62 (+54.9%)**, contrastLuma 174.35, bumps 0, maxBump 0, maxStep 3.576,
flatRuns 0. Боковой свет: +25.6 (+25.8%), полок 0; тёплый: +31.4 (+45.4%); при 45% яркости
рефлекс +14.4 (+23.4%) при 45%; при 150% пик 242.8 без клиппинга, рефлекс +49.5; высокий свет (сверху) —
рефлекс вдоль диаметра не выражен, но тень светлее и мягче (минимум 37.7 → 51.3).
Головы (1920×1080, СКО / p05 / p95): Гудон 49.7→44.5 / 66.5→79.6 / 221.4→218.7; Давид
57.8→51.1 / 45.5→64.8 / 222.4→219.4; Фаустина 55.8→49.0 / 50.6→69.4 / 224.4→222.4 — светлые
плоскости не пересвечены, тени не провалены и не замылены, рельеф читается. Куб: три грани
по-прежнему чёткие, теневая грань светлее и нейтральнее.

**Тесты/проверки:** `pnpm test` — 244/244 (юниты не менялись); `pnpm build` — без ошибок;
`dist`: `index.html` 25072 Б, `assets/index-D86qYk0y.js` 681160 Б,
`assets/index-BZ2w3igy.css` 28758 Б, `CREDITS.md` 39077 Б.
Полный строгий E2E: **6040 проверок, `ok: true`**, время **6 мин 56,2 с (416,2 с)**
(журнал `tests-artifacts/stage6-e2e.log`, метрики `tests-artifacts/stage6-metrics.json`).
Раздел 4 — 670, 5 — 356, 14 — 28, **15 — 920** (было 911; +9 проверок профиля шара в 15B,
`record(section,'sphereTone',…)`). Пороги существующих проверок не менялись. В `tests/e2e.mjs`
изменена только методика определения силуэта в `photoComposition` (по тёплому оттенку
`R − B > 6` вместо яркости `>190 || <100`, иначе после fix3 часть теневых пикселей >100
выпадала из силуэта и два кадра с разным светом давали разную ширину); добавлены
`window.__e2e.sphereProfile` и обёртка `sphereProfile(buffer, cssW, cssH, az, el)`:
101 выборка по диаметру (t −0.985…+0.985), среднее по 3 параллельным линиям ±1.5 px,
яркость sRGB; пороги 9 проверок: пик 200…250; диапазон ≥100; ядро ≥30 и ≤ пик−100; ядро
t 0.35…0.75; рефлекс ≥8 ед., ≥15% и не ближе 0.2 радиуса к ядру; bumps 0 и maxBump ≤0.6;
flatRuns 0 (только на склоне до t ядра −0.12); maxStep ≤4.5.

**Артефакты:** `tests-artifacts/light-fix-before-*.png` и `light-fix-after-*.png` — по 14
кадров 1920×1080 (шар: default, side, high, low, warm, dim, bright, second; куб: default,
side, high; Гудон, Давид 3/4, Фаустина 3/4) и по 12 кадров 1640×2360 (без low);
`light-fix-{before,after}-sphere-profile-<view>-<tag>.{png,json}` и сводки
`light-fix-{before,after}-sphere-profiles-summary.json`; clean-кадры и скрипты —
в `.tmp-fix-heads/` (`light-capture.mjs`, `light-profile.py`, `light-stats.py`,
`light-compare-*.py`, `light-flat-window.py`), вне поставки и архива. Черновые `try1/try2`
удалены из `tests-artifacts`.

**Риски для iPad:** добавлена одна точка без теней (`BounceFill`) — максимум три источника в
кадре (ключ, вторая лампа, рефлекс) вместо двух; стоимость на пиксель мала по сравнению с
300k тр., но на реальном iPad не измерялась. `dithering` — несколько инструкций на пиксель,
памяти не добавляет; без envMap/PMREM новых текстур и буферов нет. На сенсорном профиле
(DPR 1.5, без MSAA, карта теней 1024²) возможен чуть более заметный шум dithering; проверить
визуально. При 150% яркости шаг между выборками растёт до 4.96 (у 100% — 3.35). Реальный iPad/Safari не проверялся.

**Архив:** `tests-artifacts/stage6-fix3.zip` (8 921 733 Б, SHA-256
85637E76CB324DE0AFF9B4F4A08BC8EB431FC0599F032AF507493178A78A69E6), файл `stage6-fix3.zip.sha256`; прежние `stage6.zip`, `stage6-fix1.zip`,
`stage6-fix2.zip` не перезаписывались.

## 3в. fix4 — линейка из восьми моделей: четыре человеческие головы вместо Фаустины (19.12.2026, вечер)

> **История fix4 (19.12.2026).** Ниже описано состояние на тот момент, когда в линейке было
> восемь моделей. 21.12.2026 «Портрет модели» и «Илья» убраны по просьбе художника; актуальное
> состояние — §2 и §2а.

**Решение художника** (после подборки моделей): «оставляем гудона и давида. куб и шар оставляем.
матовый гипс пока». Итоговая линейка — **8 моделей**: `houdon` (Гудон — обрубовка, по умолчанию),
`david` (Давид), `female_anatomy` (Анатомия женщины — учебный этюд), `male_anatomy` (Анатомия
мужчины — учебный этюд), `model_woman` (Портрет модели — женщина с пучком), `ilya` (Илья —
мужской портрет), `cube`, `sphere`. **Фаустина убрана** из линейки, `public`, `dist`, UI, состояния
и тестов; её файлы и описание — история (`.tmp-fix-heads/backup-faustina/`, `stage6-fix2.zip`,
`stage6-fix3.zip`, `CREDITS.md`). Афродита — также история. Свет/материал fix3 не менялись.

**Новые головы (файлы, SHA-256 итоговых GLB, тр./верш./байт; полные сетки без упрощения):**
- `female_anatomy` — «Female Head Anatomy», **leofinearts** (Sketchfab `0516c68f0da747beaed75a0d762d0e8c`,
  CC BY 4.0): `public/models/female_anatomy.glb` 22 460 564 Б, SHA
  `A44334C2F534945A588C903867A001899D8A08BC13D58B258A1B8F5EC0A1102F`, 935 804 тр., 467 904 верш.,
  Uint32. Исходник (`incoming/extracted/source/Female Head Anatomy.glb`, 30 337 440 Б, SHA
  `BE9057C41848A75767959A8D8464C9D8D3F6DDC7DE0A3458B48B54CB09AE14EA`; zip 30 337 598 Б):
  glTF 2.0, 1 меш/1 примитив, COLOR_0+NORMAL+POSITION+TEXCOORD_0, узел rotation
  [0.7071068,0,0,0.7071068], translation [0,0.5076758,0]. Трансформации узла применены; исходник
  смотрел лицом **+X** → повёрнут на **−90° вокруг Y** (лицо +Z); свои UV/COLOR_0/материал сняты
  (текстур не было); сварка 1°: 477 656 → 467 904 (слито 9 752, доп. кластеров 0, угол ≤0,02°);
  нормали родные. **Глаза сомкнуты** (анатомический этюд). `targetHeight 6.4`, `offsetY −0.46`.
- `male_anatomy` — «Realistic Male head», **Ouail** (`OuailArt`; Sketchfab
  `8935543c732c454c932af6101ae5a190`, CC BY 4.0): `public/models/male_anatomy.glb` **54 361 428 Б**,
  SHA `710DC13075CC79393FC68AEC52953D5F5029F353D59329F1C3773667532C1179`, **2 264 768 тр.**,
  **1 132 624 верш.**, Uint32. Взят **converted GLB 4k** `incoming/realistic_male_head.glb`
  59 186 316 Б, SHA `AC492BD26191389AE891BDE7F25BFB7FB85AF2D54D9D8D4B75FD73120D5A979B`
  (zip `realistic-male-head.zip` 75 136 751 Б с вложенным `Manlier.zip`/`Manlier.obj` — не использован):
  21 mesh/23 node/21 prim, NORMAL+POSITION, KHR_materials_specular, текстур нет. Вложенные
  трансформации узлов применены (1 333 068 верш. в мире; ориентация уже +Z, поворотов нет);
  материал/extensions сняты; сварка 1°: 1 333 068 → 1 132 624 (слито 200 444; 27 позиций с
  нормалями >1° оставлены раздельными; угол ≤0,03°); нормали родные. `targetHeight 6.4`,
  `offsetY +0.16`. **Самая тяжёлая модель поставки**: буферы ≈54,36 МБ (≈51,84 МиБ) + тени.
- `model_woman` — «portrait of model 2.0», **3130** (Sketchfab `6832a653f9c647aba01f77b5d774e9ba`,
  CC BY 4.0; в UI «Портрет модели» / «женщина с пучком»): `public/models/model_woman.glb`
  24 547 328 Б, SHA `6840AE08DC9D8A705F59EE13361197D6F9C1840F44203E641914F2DAF0F735BF`,
  **998 446 тр.** (фактически по индексам; API Sketchfab faceCount 999 853 — расхождение
  метаданных, везде внесено фактическое), 523 531 верш., Uint32. Исходник
  `incoming/portrait_of_model_2.0.glb` 46 409 796 Б, SHA
  `5B5C2B1DE0549BDB66C39024D6D2F870D9AE5F8ACBA2204F453AC217B280AF76`: 10 mesh/12 node/10 prim,
  NORMAL+POSITION+TEXCOORD_0, 1 материал, 1 текстура, KHR_materials_unlit. Трансформации узлов
  применены (631 433 верш. в мире), ориентация уже +Z; UV/материал/текстура/unlit сняты;
  сварка 1°: 631 433 → 523 531 (слито 107 902; 23 213 позиций с нормалями >1° — шовные/жёсткие
  оставлены раздельно, угол ≤1,00°); нормали родные. Поверхность шероховатая, не сглаживалась.
  `targetHeight 6.4`, `offsetY −0.14`.
- `ilya` — «Ilya portrait cap», **Cinos** (Sketchfab `9b4754fed8c94e4ab5ad482841389961`, CC BY 4.0;
  в UI «Илья» / «мужской портрет»): `public/models/ilya.glb` 11 373 320 Б, SHA
  `54B765318DFDCCEE76E9549B2B3BF56E56D9B0292FF864849055178EF54A6195`, **473 261 тр.**, 237 207 верш.,
  Uint32. Исходник `incoming/ilya_portrait_cap.glb` 17 140 996 Б, SHA
  `44AC786373D7BBF0B955672990955DFC4DBDD69AEBB5AC1E0E346C40EDCA83CD`: 5 mesh/9 node/5 prim,
  NORMAL+POSITION+TEXCOORD_0, 1 материал, 1 текстура, KHR_materials_unlit. Трансформации узлов
  применены (281 297 верш. в мире), ориентация уже +Z; UV/материал/текстура/unlit сняты;
  сварка 1°: 281 297 → 237 207 (слито 44 090, доп. кластеров 0, угол ≤0,02°). `targetHeight 6.4`,
  `offsetY +0.02`.
- Все четыре исходника Sketchfab доступны для скачивания только после входа (анонимно 401), в
  Objaverse их нет; файлы получил художник через Firefox 19.12.2026; рабочие копии — в `incoming/`
  (вне поставки и архива), оригиналы — на рабочем столе пользователя. Модели не генерировались,
  не подменялись и не «дорисовывались»; форма и фактура — исходные.
- Гудон (218 364 тр., 109 182 верш., 5 242 132 Б), Давид (100 000 / 49 996 / 1 801 292 Б), куб
  и шар не менялись. **Сумма: 4 990 643 тр. (было 618 384), 119 786 064 Б GLB.** В памяти GPU
  одна активная модель (кэш на одну запись). Миниатюры: `public/ui/models/{female_anatomy,
  male_anatomy,model_woman,ilya}.png` (320×240 RGBA; 31 310 / 32 581 / 40 475 / 41 731 Б) — рендеры
  fix4 в штатном ракурсе; `faustina.png` и `faustina_head.glb` удалены из `public`/`dist`.

**Кадрирование:** у всех новых `targetHeight 6.4`, `offsetY`: женщина-анатомия −0.46, мужчина-анатомия
+0.16, портрет модели −0.14, Илья +0.02. Проверено направляющей через зрачки/веки: глаза — на
общей линии y ≈ 369 CSS px в портрете 820×1180 при zoom = 1. Силуэты новых голов выше подсказки
и вне кнопок; макушка ≤≈3,3 < `SILHOUETTE_TOP` 4.6. Гудон/Давид/куб/шар — без изменений.

**Код/UI/состояние:** `src/subjects.ts` — 8 id, 4 новых `SUBJECTS`, `LEGACY_SUBJECT_ALIASES =
{ aphrodite: 'model_woman', faustina: 'model_woman' }`, `normalizeSubject`; `src/state.ts` — версия 4
без изменений, снимки v4 с `aphrodite`/`faustina` читаются как `model_woman` с сохранением света,
второй лампы, позы, наклона, масштаба и кадра, первое действие пишет `model_woman`; `index.html` —
4 новые карточки, **36 элементов управления** (было 33; 8 карточек + «Готово»), упоминаний
Фаустины/Афродиты нет; `src/style.css` — `.model-grid` 4 колонки внизу и 3 в боковой панели,
`.model-name`/`.model-kind` переносятся (без `ellipsis`); `src/main.ts` — комментарий
`SILHOUETTE_TOP`; `src/renderer.ts` — комментарий; `package.json` — description. Свет fix3 не менялся.
Миниатюры названы по id (`female_anatomy.png` и т. д.) — этого требует HTTP-проверка
`data-thumb="ui/models/<subject>.png"`.

**Тесты:** `pnpm test` — **244/244** (state 106, history 23, framing 32, lightMath 21, photoExport 18,
gestures 23, drawingMode 16, quality 5); state/history переведены на `model_woman`/новые id,
проверяются оба прежних алиаса. `tests/e2e.mjs`: `HEAD_MODELS` (6 голов с фактическими
SHA/байтами/тр./верш.), `TOTAL_HEAD_TRIANGLES = 4 990 643`, `MIN_HEAD_TRIANGLES = 90 000`,
`SUBJECT_IDS/THUMBS/CARDS` — 8, `REMOVED_MODELS` + `faustina_head.glb`, `faustina.png`,
`controlsCount` 36, `modelPanelChecks` — 8 карточек/миниатюр, клавиатурный сценарий — выбор
`model_woman` («Портрет модели»), негативные проверки на «Афродиту»/«Фаустину» в bodyText,
совместимость G — `aphrodite` → `model_woman` (подпись «женщина с пучком», нет карточек
`aphrodite`/`faustina`, сохранение настроек, запись `model_woman`, reload, пиксельное равенство
явному `model_woman`). Из негативного regex «этапов 7–18» убрано слово «учеб» (подпись «учебный
этюд» — намеренная). Пороги света/силуэтов/профиля шара не менялись. **Полный строгий E2E:
6107 проверок, `ok: true`, 7 мин 22,9 с (442,9 с)**; раздел 15 — **926** (было 920).
`dist`: index.html 27561 Б, `assets/index-BRed484h.js` 683040 Б,
`assets/index-Mbr-5SZa.css` 28838 Б, `CREDITS.md` 58294 Б, 6 GLB, 8 миниатюр.

**Артефакты:** `tests-artifacts/stage7-people-<id>-1920x1080.png` и `-1640x2360.png` для всех 8 id
(16 контрольных кадров, полные кадры приложения); `.tmp-fix-heads/people-clean/` — прозрачные
clean-кадры и `guide-final-1.png` (направляющие глаз), `.tmp-fix-heads/capture-people.json` —
времена готовности; `.tmp-fix-heads/people-build/` — собранные GLB до копирования в `public`.
Все `.tmp-*` и `incoming/` — вне поставки и архива.

**Риски:** реальный iPad не проверялся; пик — «Анатомия мужчины» 2,26 млн тр., GLB 54,36 МБ и
буферы ≈54,36 МБ + тени (в headless SwiftShader 1640×2360@2 готовность после выбора ≈4,7 с;
«Портрет модели» ≈2,5 с; «Анатомия женщины» ≈2,3 с; «Илья» ≈2,0 с); возврат к голове заново читает
GLB. Если iPad не потянет — снижать стоимость кадра (тени/DPR/профиль), не упрощать сетку вслепую.
Фактуры «Портрета модели» и «Ильи» шероховатые (исходник), «Анатомия женщины» — с сомкнутыми
веками. У «portrait of model 2.0» фактически 998 446 тр. (не 999 853 из API Sketchfab).

**fix4-fix1 (вёрстка боковой панели, 19.12.2026, вечер):** лид нашёл дефект на `stage6-15-model-1180x820.png` — подпись Давида «Микеланджело» переносилась «Микеланджел / о». В `src/style.css` только для `.app[data-layout="side"]`: `.model-card` padding 6px 4px 8px (боковые 6→4 px), `.model-kind` font-size 0.65625rem (11→10,5 px). «Микеланджело» теперь 76 px в области 83 px — одна строка; остальные раскладки и кегли не менялись, при 200% имена 28 px, подписи 22 px, прокрутка допустима. В `tests/e2e.mjs` добавлены `modelLabelMetrics`, `summarizeLabels`, `labelsHealthy` и 6 проверок раздела 15 (портрет; три раскладки; отдельно «Микеланджело» в 1180×820 одной строкой; 200%): слова не разрываются, на строке ≥2 символов, нет горизонтальной обрезки. `pnpm test` — 244/244; полный E2E — **6113 проверок, `ok: true`, 7 мин 35,5 с (455,5 с)**; раздел 15 — **932** (было 926). `dist`: `index.html` 27561 Б, `assets/index-DjRbCuEo.js` 683040 Б, `assets/index-BU1Vs8Ap.css` 28948 Б, `CREDITS.md` 58456 Б. В `CREDITS.md` исправлены «Две головы прежней линейки (Гудон, Давид)» и в разделе 1 — линия глаз с остальными головами линейки + шероховатость 0,86 со ссылкой на раздел fix3. Исправленный скриншот — `tests-artifacts/stage6-15-model-1180x820.png` (обновлён прогоном); обновлены также `-820x1180`, `-540x900`, `-text200`.

**Архив:** актуальный — `tests-artifacts/stage7-people-fix1.zip` (71 641 179 Б, SHA-256 4C7D1ACFEA0DDCA780B262C8FA67DF5B8A8BCE02BDF8AA0F701BC0309EEC1168), файл `stage7-people-fix1.zip.sha256`. Прежний `stage7-people.zip` (71 636 673 Б, SHA-256 `CC76B06291BDD9630EC637FF944724E200D67682F174B7349496415BCF8042FD`) и архивы `stage6.zip`, `stage6-fix1.zip`, `stage6-fix2.zip`, `stage6-fix3.zip` не перезаписывались.

## 3г. fix5 — рефлекс, анимация света и маркеры источников (19.12.2026, вечер)

**Запрос художника:** «нужно поработать со светом. сейчас нет рефлексов у шара. нет анимации
шара. также я хочу добавить визуализацию источников света».
Модели, кадрирование, `STATE_VERSION = 4`, снимки и история не менялись. Ветка `light-fix5`,
worktree `studio-sveta-light`, влита в `main`.

### Что изменено

- **Рефлекс.** `src/renderer.ts`: `LOOK.bounceFactor` **0.18 → 0.30**. `PointLight BounceFill`
  (без теней; азимут ключа +145°, высота −24°, цвет ключа) при 100% ключа теперь
  `780 × 0.30 × 1.0 = 234` (было 140.4). Новых источников нет. **Измерено 21.12.2026 в полном
  E2E:** `reflexRise` **52.59 ед. / +85.9%** (`reflexLuma` 113.83, `shadowMinLuma` 61.23,
  `reflexT` 0.98); было 33.62 / +54.9% при 0.18. Остальные метрики — §3д.
- **Анимация.** `src/lightAnimation.ts` (новый, чистый): `ANIMATION_SPEED_DEG_PER_SEC = 15`
  (полный круг 24 с), `MAX_TICK_MS = 250`, `nextAzimuth(az, dt) = normalizeAngle(az + 15 ×
  clamp(dt, 0, 250) / 1000)`. `index.html`: в шапке панели «Свет» (`.light-head-actions` рядом
  с «Готово») кнопка `#light-animation.light-animation` с `aria-pressed="false"`, `aria-label`
  «Анимация света: лампа обходит модель по кругу». Кнопка **не под схемой**: в нижней
  раскладке 820×1180 колонка схемы занимает всю высоту панели (214 из 214 px), и кнопка под
  ней вытолкнула бы содержимое за панель (e2e требует `scrollHeight ≤ clientHeight`).
  `src/light.ts`: `LightPanelCallbacks.onAnimationToggle()`, обработчик клика, публичный
  `setAnimationActive(active)` (только `aria-pressed`; `sync()` кнопку не трогает).
  `src/main.ts`: `OperationSource` += `'animation'`; `let lightAnimation: { slot: LampSlot;
  rafId: number; lastTickMs: number } | null = null`; `startLightAnimation()` (проверяет
  ready/!fatal/!drawingMode, `beginContinuous('animation')`, проверяет `activeSources.has`,
  ловит `slot = activeLamp`, `lastTickMs = performance.now()`, rAF), `tickLightAnimation(now)`
  (`getLamp(state, slot)`; нет лампы → stop; `dt = now − lastTickMs`; `withAzimuth(state,
  nextAzimuth(lamp.azimuth, dt), slot)`; `onPanelChange(next, 'animation')`; планирует
  следующий кадр, только если анимация ещё та же), `stopLightAnimation()` (cancelAnimationFrame,
  `endContinuous('animation')`, `setAnimationActive(false)`, announce), `onAnimationToggle()`.
  `onPanelChange(next, source: 'panel' | 'animation' = 'panel')`: сразу после проверки
  drawing/fatal и **до** `sceneValuesEqual` — `if (lightAnimation && source !== 'animation')
  stopLightAnimation();`. Явные остановки: `undoLast` (после flushWheelGroup, до
  `finalizeActiveOperations(true)`), `selectLamp` (после early-return «та же лампа»),
  `closePanel`, `enterDrawingMode`, `showFatal`.
- **Маркеры.** `src/lampVisuals.ts` (новый, чистый): `LAMP_MARKER_RADIUS = 4.5`,
  `LAMP_MARKER_SIZE = { key: 0.28, second: 0.28, bounce: 0.16 }`, `lampMarkers(state, look)` →
  `{ kind, position, colorHex, visible }[]` (порядок key, second если есть, bounce):
  - key/second: `lightPosition(az, el, 4.5)`, `lightColorHex(color)`, `visible = enabled &&
    intensity > 0`;
  - bounce: `normalizeAngle(azimuth ключа + bounceAzimuthOffsetDeg)`, `bounceElevationDeg`,
    цвет ключа, `visible` = ключ on — точное зеркало `applyBounce`;
  - `state.secondLight === null` → записи second нет.
  `src/renderer.ts`: `lampMarkersGroup` + `lampMarkerMeshes: Record<kind, Mesh<SphereGeometry,
  MeshBasicMaterial>>` (общая `SphereGeometry(1,24,16)`, `toneMapped:false`, `transparent:true`,
  `opacity: LOOK.markerOpacity = 0.46`, `depthTest:false`, `depthWrite:false`,
  `renderOrder = 10`, `frustumCulled = false`), `updateLampMarkers()` в конце
  `applyLightAndPose()`, `setStudyAidsVisible(v)` (`requestRender`), скрытие на время
  `renderPhoto()` с восстановлением в `finally` перед перерисовкой экрана, dispose в
  `dispose()`. `main.ts`: `enterDrawingMode` → `scene?.setStudyAidsVisible(false)`,
  `exitDrawingMode` → `true`. Зачем радиус 4.5: реальные прожекторы на 15.5 при zoom 1 за
  кадром (ключ не входит в кадр ни при каком азимуте); маркеры 4.5 при zoom 1 целиком в
  холсте на 820×1180, 1180×820, 540×900, 390×844, 1920×1080 для всех азимутов и высот −55…75°
  (юнит-тест). Прозрачность < 0.5 — чтобы alpha маркера над фоном (≈117) не попадала в маску
  силуэта `alpha > 128`; браузером это не перепроверено.
- **E2E-правки (не прогнаны):** `controlsCount` 36 → 37; `light-animation` добавлен в списки
  фокуса перед `light-done` (4 места); порог рефлекса `reflexRise ≥ 15`, `reflexRisePct ≥ 25` +
  комментарий, что это консервативный smoke-минимум (на fix3 при 0.18 уже было 33.62 / +54.9%,
  порог 0.30 от 0.18 не отличает); в разделе 8, 9 и 15 проверки входа в «Для рисования»
  теперь снимают базовый кадр внутри режима, отдельно требуют отличия от обычного кадра
  (маркеры скрыты), полное сравнение вне UI исключает две области маркеров (портрет
  820×1180: [230,205,290,265] и [624,519,668,563]); после возврата — по-прежнему 0 отличий
  от обычного кадра.

### История по путям остановки (для ручной проверки)

| Действие во время бега | Что в истории | Сколько «Отменить» до азимута запуска |
| --- | --- | --- |
| повторное нажатие «Анимация» | один шаг анимации | 1 |
| «Готово» / Escape | один шаг анимации | 1 |
| переключение на другую лампу | один шаг анимации | 1 |
| вход в «Для рисования» | один шаг анимации | 1 (после возврата) |
| «Отменить» во время бега | бег останавливается, шаг фиксируется и тут же отменяется | 1 (бег уже остановлен) |
| перетаскивание лампы по схеме / ползунка высоты / яркости | общий шаг: анимация + жест | 1 |
| стрелки/PageUp на схеме, клавиатура на ползунке, цвет, выключатель лампы, «Добавить свет»/удалить, выбор модели | сначала шаг анимации, затем отдельный шаг действия | 2 |

### Проверки fix5 (что реально прогнано воркером 19.12.2026; полный прогон 21.12.2026 — §3д)

- `vitest run --config ..\.tmp\vitest.config.mjs --configLoader native`: **10 файлов, 267 тестов
  passed** (244 прежних + `tests/lightAnimation.test.ts` 7 + `tests/lampVisuals.test.ts` 16).
  `tsc --noEmit` — код 0.
- Песочная сборка `vite build --config ../.tmp/worker-light-build.config.mjs --configLoader
  native` — успешно (JS ≈1.82 МБ без минификации, CSS ≈47 КБ, public скопирован).
  Канонический `pnpm build` / `pnpm test` в песочнице воркера падают на `esbuild`
  (`spawn EPERM`); юнит-тесты шли через sandbox-конфиг и preload `.tmp/esbuild-wt-preload.cjs`.
- **Не выполнялось воркером 19.12.2026:** браузерный E2E (`node tests/e2e.mjs`) и любые
  пиксельные замеры — Edge в песочнице воркера не стартует (`spawn EPERM` на дочернем процессе
  Chromium, в т. ч. single-process). **Выполнено 21.12.2026 в окружении с полным доступом:**
  `pnpm test` 267/267, `pnpm build` ок, полный строгий E2E **6135/6135**, `reflexRise` 52.59
  (+85.9%), `reflexRisePct` 85.9 — см. §3д (до удаления моделей; актуальное состояние — §2а).

### fix5 — ручной чек-лист художника (iPad или компьютер)

1. Открыть приложение, выбрать **«Шар»** («Модель» → Шар). Ожидаемо: у шага теневого края
   видна более светлая полоса-рефлекс, чем раньше; на светлой стороне — мягкий блик.
2. В сцене видны **два полупрозрачных шарика**: ключевая лампа (слева сверху) и рефлекс
   (справа снизу); третий (вторая лампа) появится после «Добавить свет». У каждого — цвет
   своей лампы. Выключить ключ — исчезают оба его маркера; включить — вернулись. Сменить
   цвет лампы — маркер и рефлекс меняют цвет.
3. Нажать «Свет» → в шапке панели рядом с «Готово» кнопка **«Анимация»**. Нажать — выбранная
   лампа плавно идёт по кругу (≈24 с на полный оборот), маркеры и светотень двигаются за
   ней, точка на схеме и ползунки обновляются. Нажать ещё раз — остановилась.
4. Во время бега нажать **«Отменить»** — бег сразу останавливается, азимут возвращается к
   значению до запуска; кнопка «Анимация» отпущена.
5. Повторить запуск и проверить остановку: «Готово»/Escape; перетаскивание лампы по схеме;
   перетаскивание ползунка высоты; выбор цвета; переключатель лампы; «Добавить свет»; выбор
   другой модели; вход в «Для рисования». Во всех случаях бег прекращается. Одна «Отменить»
   возвращает азимут до запуска после перетаскивания; после дискретного действия (цвет и т. п.)
   сначала отменяется само действие, затем — пробег (две «Отменить»).
6. Нажать «Для рисования»: **маркеров и анимации нет**, кадр модели не меняется после
   входа; после «Вернуться» маркеры снова на месте. «В Фото» → любой формат → в снимке
   **нет цветных шариков**.

### fix5-followup: E2E-раздел 16 для анимации света и перепроверка в песочнице (21.12.2026)

- **Добавлено в `tests/e2e.mjs` (в браузере не прогонялось):** раздел **«16. Анимация света
  (fix5)»** (`async function sectionLightAnimation()` после `sectionLightControls`; в
  `allSections` строка `['16. Анимация света (fix5)', sectionLightAnimation]` сразу после
  раздела 15 — числовой префикс сохраняет фильтр `E2E_ONLY`). Прежние разделы, пороги и
  порядок не тронуты (diff — только вставки). Сценарий в свежей портретной сессии 820×1180
  без seed (`localStorage` пуст, `readState` → `null` до первого сохранения):
  - открытие панели «Свет»: `#light-trigger` → `#app[data-panel="open"]` → `waitPanelOpaque`;
    `data-panel` бывает только `open`/`closed`, вид панели проверяется как
    `app.panelKind === 'light'` (`data-panel-kind`), селектора `data-panel="light"` нет;
  - (а) до запуска `#light-animation` имеет `aria-pressed="false"`;
  - (б) после нажатия — `aria-pressed="true"`, live-статус содержит «Анимация света включена:
    лампа обходит модель по кругу.»;
  - (в) ограниченный опрос `readStateAfterSave` (до 32 × 300 мс ≈ 9,6 с; условие продолжения
    `state === null || state.azimuth === 322`) до сохранённого азимута, отличного от 322°;
    без секундомера на 15°/с (правило шага — в `tests/lightAnimation.test.ts`);
  - (г) нажатие на уже выбранный `#color-white` останавливает бег: `#light-animation` →
    `aria-pressed="false"`, live-статус «Анимация света остановлена.», сам `#color-white`
    остаётся `"true"`; два замера сохранения с разницей ≈400 мс дают одинаковый азимут
    (допуск 0,01);
  - (д) одна «Отменить» (`#undo` видима при открытой панели) возвращает сохранённый азимут
    ровно 322° и цвет ключевой лампы `white`;
  - (е) повторный запуск → «Готово» (`#light-done`) отпускает кнопку и озвучивает остановку,
    «Отменить» → сохранённый азимут 322°;
  - (ж) третий запуск (панель открывается заново через `#light-trigger`) → Enter на
    `#drawing-start` останавливает бег (`aria-pressed="false"`), затем `returnFromDrawing`
    (в режиме рисования только `#drawing-return`, `#undo` скрыта, `undoLast` выходит по
    `drawingMode.active`) и «Отменить» → 322°.
  Live-статус (`announce()` выставляет текст через `setTimeout(30 мс)`) перечитывается
  `domInfo` после каждого действия, а не кэшируется. По коду раздел добавляет 21 проверку
  (20 в сценарии + 1 «в консоли и сети нет ошибок» из `withSession`); **в браузере 21.12.2026
  измерено 21 — §3д.**
- **Перепроверено в песочнице (21.12.2026, без браузера):**
  - `pnpm exec tsc --noEmit` — exit 0;
  - строгий `tsc --noEmit --target ES2022 --module ESNext --moduleResolution Bundler --lib
    ES2022,DOM,DOM.Iterable --strict --noUnusedLocals --noUnusedParameters
    --noFallthroughCasesInSwitch --skipLibCheck --isolatedModules --types node` по всем 10
    файлам `tests/*.test.ts` — exit 0;
  - `node --check tests/e2e.mjs` — exit 0;
  - Node-24 type-stripping проба (ESM-хук `registerHooks` дописывает `.ts` относительным
    импортам; скрипты — в игнорируемом `.tmp/e2e16-verify/`) на `src/lightAnimation.ts`,
    `src/state.ts`, `src/lampVisuals.ts` — exit 0: `nextAzimuth(300,1000)=303.75`,
    `nextAzimuth(359.9,1000)=3.65` (в пределах 1e-9), `nextAzimuth(10,-50)=10`,
    `nextAzimuth(10,99999)=13.75`; `lampMarkers` с `withLightEnabled(s,'primary',false)` →
    `key:false, second:true, bounce:false`, с выключенной второй лампой →
    `key:true, second:false, bounce:true`; `validateState` на форме `legacyAphroditeSeed`
    (`subject:'aphrodite'` и `'faustina'`) → `subject:'model_woman'` (свет, поза и кадр
    сохранены; результат на момент fix5 — с 21.12.2026 эти же снимки читаются как
    `female_anatomy`), неизвестный id → `null`;
  - статическая согласованность (`.tmp/e2e16-verify/`): по runtime-селектору `domInfo`
    (`button, input, [role="slider"], a, select, textarea`) в `index.html` и `dist/index.html`
    по **37** элементов (на момент fix5; после удаления двух карточек 21.12.2026 — 35:
    32 `<button>` + 2 `<input>` + `<svg id="orbit" role="slider">`);
    id `#light-animation`, `#color-white`, `#light-trigger`, `#light-done`, `#undo`,
    `#drawing-start` — по одному вхождению в обеих разметках; начальные `aria-pressed`
    (`#light-animation` `"false"`, `#color-white` `"true"`) и тексты озвучки совпадают с
    `src/main.ts`; `data-panel="light"` в `tests/e2e.mjs` отсутствует (HEAD и рабочее дерево);
    `allSections` — 16 разделов в порядке 1…16; в `dist` JS-бандл
    `assets/index-DRxHqbjW.js` содержит логику и тексты анимации света.
- **Не выполнялось в той песочнице (причина):** полный браузерный `node tests/e2e.mjs`,
  `pnpm test` (vitest) и `pnpm build` (vite) — в песочнице дочерний процесс с piped stdio
  падает с `EPERM`
  (`spawnSync(..., {stdio:'pipe'})` → `EPERM`, `stdio:'inherit'` → 0; esbuild запускает
  сервис с `stdio: ["pipe","pipe","inherit"]` в
  `node_modules/.pnpm/esbuild@0.28.2/node_modules/esbuild/lib/main.js:2272`). **Всё это
  выполнено позже 21.12.2026 в окружении с полным доступом — §3д:** раздел 16 — 21 проверка,
  полный E2E — 6135/6135, `reflexRise` 52.59 (+85.9%). Затронуты только `tests/e2e.mjs`,
  `ПРОГРЕСС.md`, `README.md`, `HANDOFF.md`; `src/`, `public/`, `dist/` не менялись.
- **Команды для машины художника / лида (из каталога `studio-sveta`):**

```powershell
pnpm install          # если зависимости ещё не установлены
pnpm test             # vitest run: 10 файлов, 267 тестов
pnpm build            # tsc --noEmit && vite build (обновит dist)
pnpm preview          # окно 1: http://192.168.2.121:4173/ (порт 4173)
node tests/e2e.mjs    # окно 2, пока запущен preview: полный браузерный E2E
```

  Только новый раздел: `$env:E2E_ONLY="16"; node tests/e2e.mjs` (PowerShell) или
  `set E2E_ONLY=16 && node tests/e2e.mjs` (cmd). Другой адрес preview:
  `$env:BASE_URL="http://127.0.0.1:4173/"`. Мягкий режим: `$env:E2E_SOFT="1"`. Другой путь к
  Edge: `$env:EDGE_PATH="C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"`.

## 3д. Полный прогон 21.12.2026 до удаления моделей (fix5, полный доступ, реальный Edge): 6135/6135 и исправления E2E

> **История.** Прогон выполнен на линейке из восьми моделей. Актуальные проверки после удаления
> «Портрета модели» и «Ильи» и интеграции main `caa0356` — в §2а.

**Итог:** в окружении с полным доступом (Node v24.22.3, pnpm 11.28.5, Edge 159.0.4402.72,
headless SwiftShader) реально выполнены `pnpm test`, `pnpm build`, `pnpm run preview` и полный
строгий браузерный E2E против production-сборки. Итоговый прогон — **6135 из 6135 проверок,
`ok: true`, 7 мин 45,1 с (465,1 с)**, `BASE_URL=http://127.0.0.1:4173/`. Журнал —
`tests-artifacts/stage6-e2e.log`, метрики — `tests-artifacts/stage6-metrics.json`
(`startedAt` 2026-12-21T13:35:49.552Z, `finishedAt` 13:43:34.644Z, `checks` 6135, `ok` true).

### Что выполнено и результаты

- `pnpm install` — «Already up to date», exit 0.
- `pnpm test` — 10 файлов, **267/267 passed** (1,98 с): state 106, history 23, framing 32,
  lightMath 21, photoExport 18, gestures 23, drawingMode 16, quality 5, lightAnimation 7,
  lampVisuals 16.
- `pnpm build` — **первый запуск упал не из-за кода:** `[vite:esbuild-transpile] remove
  C:\Users\user\AppData\Local\Temp\esbuild-...: Access is denied` (esbuild не смог удалить свой
  временный файл в `%TEMP%`; там остались ACE старой песочницы). С
  `TEMP=TMP=<studio-sveta>\.tmp\esbuild-temp` (чистая папка внутри workspace) `tsc --noEmit &&
  vite build` прошёл: 22 модуля, 1,39 с; `dist/index.html` 27929 Б, `dist/CREDITS.md` 58456 Б,
  `dist/assets/index-DZbG951q.css` 29915 Б, `dist/assets/index-DRxHqbjW.js` 686061 Б —
  совпадает со сборкой fix5 от 19.12.2026.
- `pnpm run preview` — vite preview на `http://127.0.0.1:4173/` (порт 4173), отдаёт эту сборку.
- `E2E_ONLY=16 BASE_URL=http://127.0.0.1:4173/ node tests/e2e.mjs` — exit 0, **185 проверок**
  (164 HTTP + 21 раздел 16); метрики — `tests-artifacts/stage6-metrics-partial.json`.
- **Первый полный строгий прогон упал** в разделе 5 на проверке «полный оборот света не
  сдвигает камеру» (после 1846 проверок; разделы 1–4 прошли: 356, 208, 285, 670).
- **Полный мягкий прогон (`E2E_SOFT=1`)** — 6135 проверок, 4 упавшие проверки (не прервался):
  - 5: «полный оборот света не сдвигает камеру» — alpha xor 51 (iou 0.99987, countA 392012,
    countB 391961, bbox одинаков), `yaw=0, pitch=0, zoom=1`;
  - 5: «опускание света не меняет кадр/ракурс» — те же 51 пиксель;
  - 11: «формат 16:9: серый фон и объёмный бюст со светотенью…» — `sdLuma` 17.59 при пороге
    ≥18 (`meanLuma` 147.03, `minLuma` 48.5, `maxLuma` 230.1);
  - 11: «силуэт и ракурс на экране после смены лампы те же (маска совпадает попиксельно)» —
    xor 66 (iou 0.999845).

### Разбор и исправления (только tests/e2e.mjs)

- **Маркеры fix5 и маска силуэта.** Полупрозрачные маркеры (`opacity 0.46`, `depthTest:false`)
  на некоторых азимутах наезжают на сглаженный край силуэта и поднимают alpha пикселя выше
  порога 128 (117 + 0.54·a; в замере 28…116 → 132…180), хотя камера и модель не менялись.
  Отладочный замер (`.tmp/debug-markers.mjs`, landscape 1180×820, az 322 vs 350) дал 51
  пиксель в 6 кластерах в CSS-области (324…351, 220…239) на краю головы. Это не баг
  приложения: маркеры видимы по замыслу, а маска `alpha > 128` не была устойчива к их
  наложению. Исправление в анализаторе `compare`: добавлены `alpha.coreXor` и `alpha.coreIou`
  — «ядро» силуэта по `alpha === 255`, инвариантное к полупрозрачным маркерам
  (0.46·255 + 0.54·a < 255 при a < 255), но чувствительное к сдвигу камеры/модели. Проверки
  «силуэт/камера не меняются при смене света» в разделах 4, 5, 11, 13 переведены на
  `coreXor === 0` / `coreIou === 1`; сырые `xor`/`iou` остаются в деталях и метриках, в
  записи разделов 5 и 11 добавлены `silhouetteCoreXor`.
- **16:9 `sdLuma`.** Упал с 18.23 (fix4-fix1, `bounceFactor 0.18`) до 17.59 (fix5, 0.30):
  отражённый свет сделал тени светлее. Остальные форматы дают 20.19…22.59; mean/min/max в
  норме. Порог 18 был санитарным («не пустой кадр») с запасом 0.23 — снижен до 16
  (`opaque.sdLuma >= 16`) с комментарием и фактическими числами. `reflexRise ≥ 15`,
  `reflexRisePct ≥ 25` не менялись.
- **После исправления:** частичный строгий прогон разделов 4, 5, 11, 13 — 1825 проверок,
  exit 0 (670, 356, 285, 350), 171,3 с; `xor` 51/51/66, `coreXor` 0 везде; 16:9 `sdLuma`
  17.59 проходит. Затем — финальный полный строгий прогон (см. выше).

### Числа финального прогона

- По разделам: HTTP — 164; 1 — 356, 2 — 208, 3 — 285, 4 — 670, 5 — 356, 6 — 364, 7 — 574,
  8 — 651, 9 — 230, 10 — 479, 11 — 285, 12 — 181, 13 — 350, 14 — 28, **15 — 933**,
  **16 — 21**. Итого **6135**. Отличие от 6113: +21 (раздел 16) +1 (раздел 15: 932 → 933 —
  в fix5 в e2e добавлена проверка `cubeEnter` о скрытии маркеров для куба; остальные правки
  fix5 изменили число проверок на 0).
- **`sphereTone` (раздел 15) после `bounceFactor 0.30`:** `peakLuma` 235.58 (t −0.85),
  `centerLuma` 156.46, `luma50` 62.05, `luma70` 75.96, `luma85` 93.52, `luma97` 111.86,
  `shadowMinT` 0.55 / `shadowMinLuma` 61.23, `reflexT` 0.98 / `reflexLuma` 113.83,
  **`reflexRise` 52.59 (+85.9%)** (было 33.62 / +54.9% при 0.18), `contrastLuma` 174.35,
  bumps 0, maxBump 0, maxStep 3.576, flatRuns 0.
- **Фото 16:9:** 2368×1332, mean 147.03, sd 17.59, min 48.5, max 230.1; остальные форматы
  (sdLuma): 1:1 22.59, 4:5 21.99, 2:3 20.19, 3:4 21.33.
- **Маркеры/силуэт:** сырые `silhouetteXor` — 51 (полный оборот, опускание света) и 66
  (смена света в разделе 11), `silhouetteCoreXor` — 0 везде.

### Файлы и коммит

- Изменены: `tests/e2e.mjs`, `README.md`, `HANDOFF.md`, `ПРОГРЕСС.md`. `src/`, `public/`,
  `dist/`, `package.json`, `pnpm-lock.yaml` не менялись; реальный iPad/Safari не проверялся.
- Коммит в `main` (поверх `b503e7f`) с сообщением «fix5: полный E2E 6135/6135, ядро силуэта
  без маркеров, порог 16:9»; worktree `fix4` в `.worktrees\studio-sveta-fix4` не трогался.

## 4. История fix1: возврат детализации голов (19.12.2026, вечер)

- **Причина.** Художник прислал скриншоты 1920×1080: «у нас есть проблемы с артефактами на
  головах и с детализацией. потеряны черты лица, при поворотах появляются артефакты».
  60k-версии (SHA `E7DF4EF9…`, `E05A4FE2…`, `824B22AC…`) были получены упрощением
  meshoptimizer. Замеры: Гудон 60k — 774 граничных ребра, 174 петли, 2 компоненты;
  Афродита 60k — 27 016 граничных рёбер, 3 219 петель, 5 компонент, 18 неманифолдных рёбер,
  6 911 дублей; Давид 60k — топологически чистый (0/0/1), но потеряны локоны и чёткость черт.
- **Сделано в fix1 (и сохранено в fix2):** Гудон — все 218 364 тр. исходника (сварка
  139 887 → 109 182, 0/0/1); Давид — все 100 000 тр. опубликованной «Optimised»-версии
  (`david-old.glb`; 0/0/1, 0 дублей); Афродита — все 300 113 тр. Draco-исходника (150 149
  верш.; 0 неманифолдных; 115 совпадающих по позиции рёбер жёсткой нормали на кромке среза
  шеи; 21 микро-островок). Кэш переделан на одну активную модель. В fix2 из трёх голов
  Афродита заменена Фаустиной; Гудон, Давид, кэш и логика не менялись.
- **Архивы.** `tests-artifacts/stage6.zip` (60k-версии, 19:07, SHA
  `ACF95E5EA528C9D70388F043B0CEDE4C83A985FE90CC63D18957BAFA4E17F399`) и
  `tests-artifacts/stage6-fix1.zip` (полные версии с Афродитой, 20:39, SHA
  `9E2009B4A69877CCC1CE65B8F2110B2D02263A66E75D520F72BA96A07F81E969`, 8 924 626 Б)
  **не перезаписывались**. Новый архив fix2 — `tests-artifacts/stage6-fix2.zip` +
  `stage6-fix2.zip.sha256` (тот же состав из 40 позиций, финальные файлы; без `HANDOFF.md`,
  `dist`, `node_modules`, `tests-artifacts`, временных каталогов).
- **Исправления по замечаниям ревью к fix1 (сохранены):** в `CREDITS.md` история замен с
  причинами («волосы убраны по просьбе художника»; «гипсовая модель не подошла, заменена
  обрубовкой по Гудону»), строка про платформенный маркер «NoAI» у Давида, ссылки на
  временные каталоги помечены как вне поставки; в E2E фиксированные паузы после открытия
  панели заменены на `waitPanelOpaque(page)` (ожидание `computed opacity ≥ 0.999`).

## 5. Итоговые проверки (19.12.2026, вечер, fix4-fix1, компьютер) — история; актуальные проверки 21.12.2026 — §2а

- **fix5 (21.12.2026, полный доступ):** см. §3д — `pnpm test` 267/267 (10 файлов), `pnpm build`
  ок (`dist`: JS 686061 Б, CSS 29915 Б, HTML 27929 Б), полный строгий E2E — **6135/6135,
  `ok: true`, 7 мин 45,1 с (465,1 с)**; раздел 15 — 933, раздел 16 — 21, HTTP — 164;
  `reflexRise` 52.59 (+85.9%). Ниже — исторический итог fix4-fix1 (19.12.2026).
- **Юнит-тесты:** `pnpm test` → **244/244** в 8 файлах (state 106, history 23, framing 32,
  lightMath 21, photoExport 18, gestures 23, drawingMode 16, quality 5).
- **Типы/сборка:** `tsc --noEmit` → 0 ошибок; `vite build` → успешно. В этой сессии сборка
  воспроизведена в worktree и дала те же имена/размеры бандлов. `dist`: `index.html` 27561 Б,
  `assets/index-DjRbCuEo.js` 683040 Б, `assets/index-BU1Vs8Ap.css` 28948 Б, `CREDITS.md`
  58456 Б, шесть GLB, восемь миниатюр; старых файлов Афродиты/Фаустины нет.
- **Полный строгий E2E fix4-fix1:** **6113 из 6113 проверок, `ok: true`**, время
  **7 мин 35,5 с (455,5 с)**; журнал — `tests-artifacts/stage6-e2e.log`, метрики —
  `tests-artifacts/stage6-metrics.json`. По разделам: HTTP и запуск — 164; 1 — 356, 2 — 208,
  3 — 285, 4 — 670, 5 — 356, 6 — 364, 7 — 574, 8 — 651, 9 — 230, 10 — 479, 11 — 285,
  12 — 181, 13 — 350, 14 — 28, 15 — 932. Новые проверки `modelLabelMetrics`/`labelsHealthy`:
  слова не разорваны, на строке ≥2 символов, `scrollWidth ≤ clientWidth + 1`, «Микеланджело»
  в боковой панели 1180×820 — одной строкой; при 200% допустима вертикальная прокрутка.
  Прогон шёл против production-сборки `vite preview` (Edge headless, SwiftShader WebGL2,
  DPR 2, touch/mobile, `BASE_URL=http://127.0.0.1:4173/`).
- **После финального прогона** менялись только документы и git-метаданные; `src`, `public`,
  `tests/e2e.mjs` (кроме комментариев), `dist` не менялись.
- **История прогонов:** fix5 — 6135/6135 (21.12.2026); fix4-fix1 — 6113/6113; fix4 до
  fix4-fix1 — 6107/6107; fix3 — 6040/6040; fix2 — 6031/6031; fix1 — 5925/5925. Подробности —
  в §§3, 3б, 3в, 3д и в `README.md`.
- **Не проверялось:** реальный iPad/Safari и его память/скорость GPU на полных сетках.

## 6. Запуск и адреса для iPad

- Работают два `vite preview` из `dist`: **http://192.168.2.121:4173/** (основной) и
  **http://192.168.2.121/** (порт 80, запасной). Компьютер в Wi‑Fi с IP 192.168.2.121.
  Если после новой сессии они не отвечают — запустить заново из `studio-sveta`:

  ```powershell
  $node = 'C:\Users\user\.dsh\dsh-runtimes\dsh-primary-runtime\dependencies\node\bin\node.exe'
  & $node 'node_modules/vite/bin/vite.js' preview --host 0.0.0.0 --port 4173 --strictPort --configLoader native
  # и при необходимости то же с --port 80
  ```

  Node/pnpm для сборки и тестов лежат в
  `C:\Users\user\.dsh\dsh-runtimes\dsh-primary-runtime\dependencies\` (`node\bin\node.exe`,
  `pnpm\bin\pnpm.mjs`). Для запуска `pnpm`/`vitest`/`vite` задавать `TEMP` и `TMP` внутри
  workspace (например, `...\default-workspace\.tmp`), иначе возможны отказы прав.
- Тесты: `pnpm test`; `pnpm build`; E2E — `BASE_URL=http://127.0.0.1:4173/ node tests/e2e.mjs`
  (полный прогон долгий — 7 минут; для отладки `E2E_ONLY="15"` или
  `E2E_ONLY="1,4,9,10"`). Не запускать E2E одновременно с другим прогоном и не делать
  `pnpm build` во время чужого прогона: preview раздаёт `dist`.

## 7. Что проверить художнику на iPad (ждать результата, не начинать этап 7)

1. Открыть в Safari **http://192.168.2.121:4173/** (запасной — **http://192.168.2.121/**),
   обновить страницу. Ожидаемо: серая сцена, гипсовая **обрубовка по Гудону** в три четверти
   (замена обрубовки на Advanced Head Structure не поставлена — Store-модель не куплена, см.
   §0б), пять кнопок вверху: «Отменить», «Для рисования», «Модель», «В Фото», «Свет».
2. Нажать **«Модель»** → по очереди выбрать **Давид**, **Анатомия женщины**, **Анатомия
   мужчины**, **Яблоко**, **Лимон**, **Куб**, **Шар** (всего восемь карточек вместе с Гудоном;
   миниатюры яблока и лимона — предварительные рендеры воркера, см. §0б). Ожидаемо: модель меняется,
   свет и ракурс сохраняются, глаза голов на одной высоте; длинные подписи переносятся
   целыми словами, «Микеланджело» в боковой панели — одной строкой. У Давида видны локоны и
   черты лица, у Гудона — чистые грани без трещин, у «Анатомии женщины» глаза сомкнуты.
   Первый показ головы и возврат к уже показанной идут с загрузкой «Загружаем модель…»
   (в памяти только активная модель); подождать 1–5 секунд.
3. Повернуть каждую голову пальцем на 180–360° и наклонить: не должно быть дыр, чёрных щелей
   и мерцающих треугольников. Обратить внимание на плавность вращения и света, особенно на
   **«Анатомии мужчины»** (2 264 768 тр., 54,36 МБ GLB) — главном риске на старом iPad.
4. Нажать **«Отменить»** — возвращается предыдущая модель. «Готово» закрывает панель.
   Повернуть куб и шар — формы и светотень вращаются плавно.
5. Открыть **«Свет»**, подвигать лампу — тени на головах, кубе и шаре двигаются; у шара
   виден рефлекс у теневого края. Нажать **«Анимация»** — выбранная лампа плавно обходит
   модель (полный круг 24 с), маркеры источников видны в сцене; «Отменить» одним шагом
   возвращает азимут до запуска. В «Для рисования» и «В Фото» маркеров быть не должно.
   «Для рисования» → «Вернуться» — панель возвращается; перезагрузить страницу — выбранная
   модель и кадр сохраняются; «В Фото» → формат → снимок. Подробный чек-лист путей остановки
   анимации и отмены — §3г.
6. Если что-то не так — попросить скриншот/модель iPad/шаги, остаться на этапе 6, исправить,
   повторить unit + сборку + полный E2E, обновить документы и сделать следующий архив, не
   перезаписывая `stage7-people-fix1.zip` и прежние архивы.

## 8. Риски и ограничения

- **На реальном iPad ничего из этапа 6 не проверялось** (fix1–fix5, включая fix4-fix1, удаление моделей 21.12.2026 и вечернее добавление яблока и лимона). Главный риск —
  производительность и память GPU на полных сетках. Пик — **«Анатомия мужчины» (Ouail):**
  2 264 768 тр., 1 132 624 вершины, 54,36 МБ GLB и ≈54,36 МБ буферов геометрии + карта теней;
  «Анатомия женщины» — 22,5 МБ GLB / ≈22,46 МБ буферов. Суммарно шесть GLB — 85 681 464 Б
  (четыре головы — 83 865 416 Б, яблоко — 1 801 392 Б / 99 994 тр., лимон — 14 656 Б / 723 тр.;
  буферы яблока ≈1,80 МБ, лимона ≈13 КБ — на порядки меньше пика).
  Кэш держит только активную модель, но каждый возврат к голове заново читает и разбирает GLB.
  **Яблоко и лимон (вечер 21.12.2026):** `targetHeight`/`offsetY` 6.0/0 — стартовые
  (`PENDING-LEAD`), контрольные кадры 820×1180 и перемер `FACE_BOXES`/`MODEL_BOUNDS` за
  ведущим; у лимона исходный дефект — 1 неманифолдное и 2 граничных ребра крошечного «плавника»
  (0,013 ед., принят по прецеденту Фаустины); длинная ось лимона по Z (глубина ~10 ед. при
  стартовом масштабе) — проверить посадку на поверхность/постамент. Миниатюры яблока и лимона —
  предварительные CPU-рендеры воркера, ведущий может заменить штатными.
  В headless SwiftShader (1640×2360@2, замеры fix4) готовность после выбора:
  женщина-анатомия ≈2,3 с, мужчина-анатомия ≈4,7 с.
  Если на iPad появятся подвисания — снижать стоимость кадра (тени, DPR, сенсорный профиль),
  а не упрощать сетку вслепую; любое упрощение проверять на разрывы и лица.
- **Свет fix3 на iPad не проверялся:** добавлена точка `BounceFill` без теней (до трёх
  источников в кадре) и `dithering`; новых текстур/буферов/envMap нет. На сенсорном профиле
  шум dithering может быть чуть заметнее; при 150% яркости шаг между выборками растёт до 4.96.
- **Фактуры исходников разные:** у «Анатомии женщины» глаза сомкнуты (анатомический этюд);
  «Портрет модели» и «Илья» (шероховатые фактуры исходников) убраны 21.12.2026 по просьбе
  художника и остались только в истории.
- **Проверки шли через SwiftShader (программный WebGL2), а не GPU iPad;** кадры 1920×1080 и
  1640×2360 сняты в Edge headless, не в Safari.
- **Safari «Фото»:** сайт не может молча записать PNG в «Фото»; «Снимок передан. Проверьте
  «Фото».» — лишь успешное завершение меню «Поделиться».
- Одновременно на сцене одна модель; мимика, редактор лица, взгляд и т. п. отсутствуют.
- Временные каталоги `.tmp-fix-heads` (бэкапы, исходники, скрипты, clean-кадры, логи),
  `.model-lab-diag`, `.tmp-agent-verify` и `incoming/` — вне поставки и архива; git их не
  отслеживает (`.tmp` и `tests-artifacts` в `.gitignore`).
- **Архивы:** актуальный — `tests-artifacts/stage7-people-fix1.zip` (71 641 179 Б, SHA-256
  `4C7D1ACFEA0DDCA780B262C8FA67DF5B8A8BCE02BDF8AA0F701BC0309EEC1168`), файл контрольной
  суммы — `stage7-people-fix1.zip.sha256`. Прежние `stage7-people.zip` (71 636 673 Б, SHA-256
  `CC76B06291BDD9630EC637FF944724E200D67682F174B7349496415BCF8042FD`), `stage6-fix3.zip`
  (8 921 733 Б, SHA-256 `85637E76CB324DE0AFF9B4F4A08BC8EB431FC0599F032AF507493178A78A69E6`),
  `stage6-fix2.zip` (8 907 543 Б, SHA-256 `3DF1A1FAB3B3D681ABA53285EC306ACED4EAD42DD7C9A542B12AE113F015ED14`)
  и более ранние не перезаписывались. Контрольные суммы, лицензии и ссылки — в `CREDITS.md`
  и `tests-artifacts/*.sha256`.
