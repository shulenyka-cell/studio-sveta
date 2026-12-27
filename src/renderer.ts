/**
 * Трёхмерная сцена «Студии света» (этап 7).
 *
 * На сцене — одна из четырнадцати учебных моделей: плоскостная обрубовка (по
 * умолчанию), голова Давида, анатомия женщины, анатомия мужчины, череп,
 * гипсовая девушка, губы, глаз, нос, ухо, яблоко, лимон, куб или шар.
 * Яблоко и лимон — натюрмортные муляжи (kind 'prop'), губы, глаз, нос и ухо —
 * учебные фрагменты (kind 'fragment'): все они грузятся из GLB по той же ветке,
 * что и головы; ветвление ensureSubject только по 'solid' (куб и шар). Волосы
 * и причёски убраны совсем; «Портрет модели» (женщина с пучком) и «Илья» убраны
 * из линейки по просьбе художника 21.12.2026. Модели голов — опубликованные сканы со свободными лицензиями
 * (авторы и ссылки — в CREDITS.md); куб и шар строятся из точных примитивов.
 * Все модели приводятся к общему кадру по `targetHeight` и `offsetY` из
 * subjects.ts. Смена модели сохраняет поворот, масштаб, кадр и свет.
 *
 * Свет и самозатенение считает WebGL-рендерер Three.js по реальной геометрии
 * выбранной модели. Положение каждой лампы задаётся в мировых координатах и
 * не зависит от поворота модели; поворот, в свою очередь, не двигает камеру
 * и лампы. До трёх независимых прожекторов (SpotLight) с картами теней:
 * первая лампа включена по умолчанию, вторая и третья появляются после
 * «Добавить свет». У каждой лампы свой цвет (пресет или RGB), тип источника
 * и насадка; их оптику считает resolveLampOptics из lightTypes.ts.
 */

import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { RectAreaLightUniformsLib } from 'three/examples/jsm/lights/RectAreaLightUniformsLib.js';
import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { getBackdrop, getSurface, type BackdropId, type SurfaceId } from './environment';
import {
  ENV_BOUNCE,
  bounceLightIntensity,
  computeEnvBounce,
  supportLift,
  surfaceApronZ,
  type Bounds3,
} from './environmentMath';
import { createCycloramaGeometry, createSurfaceGeometry } from './environmentStage';
import {
  DEFAULT_MAX_CACHED_FAMILIES,
  EnvironmentMaterialLibrary,
  TEXTURE_SIZE,
  TEXTURE_SIZE_LOW,
  type MaterialVariant,
} from './environmentTextures';
import { computeFrame, mirrorCropViewOffsetX, mirrorScreenViewOffsetX } from './framing';
import { LAMP_MARKER_SIZE, lampMarkers, type LampMarkerKind } from './lampVisuals';
import { LIGHT_RADIUS, degToRad, lightPosition } from './lightMath';
import { resolveLampOptics } from './lightTypes';
import {
  fitAnalysisTargetSize,
  prefersTouchQuality,
  probeAnalysisTargetProfile,
  qualityFor,
  type AnalysisTargetProfile,
  type SceneQuality,
} from './quality';
import {
  createDefaultState,
  getLamp,
  lightColorCss,
  resolveLightColorHex,
  withSubject,
  type LampState,
  type SceneState,
} from './state';
import { sceneValuesEqual, type SceneHistory } from './history';
import { getSubject, type SubjectId } from './subjects';
import {
  DEFAULT_ANALYSIS,
  analysisTones,
  isAnalysisActive,
  squintToSigma,
  type AnalysisSettings,
} from './analysis';
import {
  DEFAULT_COMPOSITION,
  normalizeRgb,
  type CompositionSettings,
  type Rect,
  type RgbColor,
} from './composition';
import {
  evaluateShadowUpdate,
  hasMissingShadowMap,
  snapshotSpotLightShadow,
  type ShadowSceneSnapshot,
} from './shadowDirty';
import { resolvePhotoRenderPass, type PhotoRenderPassKind, type PhotoTone } from './photoExport';

/** Базовая высота головы в условных единицах сцены; от неё считается общий кадр. */
export const MODEL_HEIGHT = 8;

/**
 * Настройки света и гипса (этап 20, 23.12.2026 — реалистичные рефлексы, мягкий
 * и жёсткий свет; история fix3/fix5 сохранена в README и ПРОГРЕСС.md).
 *
 * Свет сцены — академическая постановка с гипсовым шаром:
 *  - ключевой прожектор `spotIntensity` (780 кд, decay 2, 15,5 ед. от центра);
 *  - мягкий заполняющий полусферный свет: белое «небо» и нейтрально-тёплый «пол»;
 *  - «рефлекс» — отражённый от светлой карты/пола свет: PointLight `bounce` без
 *    теней с противоположной от ключа стороны (азимут ключа + 145°, высота −24°);
 *    его яркость — доля `bounceFactor 0.38` яркости ключевой лампы, цвет — её цвет;
 *  - гипс матовый: `plasterRoughness 0.82`, metalness 0; `dithering: true` убирает
 *    ступеньки на плавных полутонах;
 *  - `RoomEnvironment`/PMREM даёт PBR-материалам заполняющие отражения: общий
 *    `environmentIntensity 0.04`, у оригинальных материалов фруктов
 *    `originalEnvMapIntensity 3.0`; площадь и яркость мягких насадок приходят из
 *    `resolveLampOptics` (RectAreaLight `diffusionPanelIntensity 40` нит);
 *  - `markerOpacity` — прозрачность шариков-маркеров (только показ, см.
 *    lampVisuals.ts); на свет и снимки «В Фото» они не влияют.
 */
export const LOOK = {
  exposure: 0.9,
  spotIntensity: 780,
  spotAngleRad: 0.76,
  spotPenumbra: 0.55,
  spotDecay: 2,
  ambientIntensity: 0.36,
  ambientSky: 0xffffff,
  ambientGround: 0xa8a196,
  /** Доля яркости ключевой лампы, уходящая в отражённый свет (рефлекс). */
  bounceFactor: 0.38,
  /** Куда ставится отражённый свет относительно азимута ключа и на какой высоте. */
  bounceAzimuthOffsetDeg: 145,
  bounceElevationDeg: -24,
  shadowFocus: 0.8,
  shadowNear: 4,
  shadowFar: 34,
  shadowBias: -0.0002,
  shadowNormalBias: 0.025,
  shadowRadius: 5,
  plasterColor: 0xc9c4ba,
  plasterRoughness: 0.82,
  dithering: true,
  /**
   * Мягкая студийная среда для физически корректных бликов и рефлексов PBR:
   * RoomEnvironment, префильтрованная PMREM в кубическую карту. Она даёт
   * объектам заполняющие отражения и сохраняет насыщенность цветных фруктов,
   * пока направленные лампы рисуют форму и тени.
   */
  environmentIntensity: 0.04,
  environmentSigma: 0.04,
  /** Сила отражения окружения на оригинальных PBR-материалах яблока и лимона. */
  originalEnvMapIntensity: 3.0,
  /**
   * Яркость мягкой светящейся панели (ниты) при diffusionFactor = 1. Панель —
   * настоящий RectAreaLight: она даёт широкий диффузный свет и мягкий
   * вытянутый блик на цветных фруктах и гипсе, в отличие от точечного блика
   * жёсткой тарелки. Итоговая яркость умножается на diffusionFactor насадки.
   */
  diffusionPanelIntensity: 40,
  /** Непрозрачность шариков-маркеров источников света (только показ, не свет сцены). */
  markerOpacity: 0.46,
} as const;

/**
 * Параметры размытия «Прищур». Гауссово ядро разделяется на горизонтальный и
 * вертикальный проходы; каждый проход читает не больше 17 текселей (радиус 8).
 * При большом σ мишень сначала уменьшается в 2/4/8… раз каскадом усреднения
 * 2×2 (иначе редкие выборки на уменьшенной мишени дают «эхо» силуэта), и лишь
 * потом размывается гауссовым ядром. Поэтому экранный пиксель в худшем случае
 * делает 34 выборки на уменьшенной мишени, а не на полном Retina-кадре.
 */
const ANALYSIS_BLUR_MAX_SIGMA_PX = 2.5;
const ANALYSIS_BLUR_MAX_RADIUS = 8;
const ANALYSIS_BLUR_MAX_DIVISOR = 64;
const ANALYSIS_DOWNSAMPLE_LEVELS = 6;
/** Режим финального шейдера для отражённого силуэта: без tone mapping и дизеринга (#18). */
const ANALYSIS_FINAL_MODE_SILHOUETTE = 3;

const ANALYSIS_POST_VERTEX = /* glsl */ `
varying vec2 vUv;

void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`;

/**
 * Усреднение 2×2 при уменьшении мишени вдвое. Значения линейные и уже
 * премультиплицированные альфой (так их отдаёт resolve MSAA-мишени сцены),
 * поэтому простое среднее четырёх текселей не темнит и не светлит край.
 */
const ANALYSIS_DOWNSAMPLE_FRAGMENT = /* glsl */ `
uniform sampler2D uTexture;
uniform vec2 uTexel;
varying vec2 vUv;

void main() {
  vec4 sum = texture2D(uTexture, vUv + uTexel * vec2(-0.5, -0.5));
  sum += texture2D(uTexture, vUv + uTexel * vec2(0.5, -0.5));
  sum += texture2D(uTexture, vUv + uTexel * vec2(-0.5, 0.5));
  sum += texture2D(uTexture, vUv + uTexel * vec2(0.5, 0.5));
  gl_FragColor = sum * 0.25;
}
`;

/**
 * Один проход разделимого гауссова размытия на уменьшенной мишени. Цвет до
 * тонирования линеен, премультиплицирован альфой и не должен темнить прозрачный
 * край: взвешиваем сами премультиплицированные значения и альфу, а на выходе
 * оставляем результат тоже премультиплицированным — следующий проход и финал
 * распремультиплицируют его сами.
 */
const ANALYSIS_BLUR_FRAGMENT = /* glsl */ `
uniform sampler2D uTexture;
uniform vec2 uStep;
uniform float uSigma;
uniform int uRadius;
varying vec2 vUv;

void main() {
  float variance = max(uSigma * uSigma, 0.000001);
  vec4 sum = texture2D(uTexture, vUv);
  float total = 1.0;
  for (int i = 1; i <= ${ANALYSIS_BLUR_MAX_RADIUS}; i++) {
    if (i > uRadius) break;
    float offset = float(i);
    float weight = exp(-0.5 * offset * offset / variance);
    sum += texture2D(uTexture, vUv + uStep * offset) * weight;
    sum += texture2D(uTexture, vUv - uStep * offset) * weight;
    total += 2.0 * weight;
  }
  gl_FragColor = sum / total;
}
`;

/**
 * Финальный проход analysis-цепочки. Сцена до этого отрисована в линейную
 * half-float мишень БЕЗ toneMapping (three не тонирует рендер в мишень).
 * Здесь дословно повторены NeutralToneMapping и sRGB-кодирование из three
 * r187 (tonemapping_pars_fragment.glsl.js, colorspace_pars_fragment.glsl.js),
 * затем — светлота sRGB, квантование и (для «Оригинала») та же dithering(),
 * что three применяет к материалам. Dithering материалов на время рендера в
 * мишень отключён: иначе шум попал бы в линейные значения до тонирования и
 * усилился бы в тенях при sRGB-кодировании. Вход премультиплицирован альфой:
 * перед тонированием цвет распремультиплицируется, а на выходе снова
 * умножается на альфу — так требует холст с premultipliedAlpha.
 */
const ANALYSIS_FINAL_FRAGMENT = /* glsl */ `
uniform sampler2D uTexture;
uniform sampler2D uAlphaTexture;
uniform float uToneMappingExposure;
uniform float uThreshold;
uniform int uMode;
uniform int uLevels;
uniform int uMirrored;
uniform int uDithering;
varying vec2 vUv;

vec3 neutralToneMapping(vec3 color) {
  const float startCompression = 0.8 - 0.04;
  const float desaturation = 0.15;

  color *= uToneMappingExposure;
  float x = min(color.r, min(color.g, color.b));
  float offset = x < 0.08 ? x - 6.25 * x * x : 0.04;
  color -= offset;
  float peak = max(color.r, max(color.g, color.b));
  if (peak < startCompression) return color;
  float d = 1.0 - startCompression;
  float newPeak = 1.0 - d * d / (peak + d - startCompression);
  color *= newPeak / peak;
  float g = 1.0 - 1.0 / (desaturation * (peak - newPeak) + 1.0);
  return mix(color, vec3(newPeak), g);
}

vec3 linearToSrgb(vec3 value) {
  value = clamp(value, 0.0, 1.0);
  return mix(
    pow(value, vec3(0.41666)) * 1.055 - vec3(0.055),
    value * 12.92,
    vec3(lessThanEqual(value, vec3(0.0031308)))
  );
}

vec3 srgbToLinear(vec3 value) {
  return mix(
    pow((value + vec3(0.055)) / vec3(1.055), vec3(2.4)),
    value / vec3(12.92),
    vec3(lessThanEqual(value, vec3(0.04045)))
  );
}

float grayLevel(vec3 encoded) {
  vec3 linear = srgbToLinear(clamp(encoded, 0.0, 1.0));
  float luminance = dot(linear, vec3(0.2126, 0.7152, 0.0722));
  float value = clamp(luminance, 0.0, 1.0);
  if (value <= 0.0031308) return value * 12.92;
  float encodedGray = 1.055 * pow(value, 1.0 / 2.4) - 0.055;
  // Как и в analysis.ts: при value = 1 float даёт 0.99999994, а белый
  // должен быть ровно 1.0, чтобы граница 100% оставляла его белым.
  return encodedGray >= 0.999999 ? 1.0 : encodedGray;
}

highp float analysisRand(const in vec2 uv) {
  const highp float a = 12.9898;
  const highp float b = 78.233;
  const highp float c = 43758.5453;
  highp float dt = dot(uv.xy, vec2(a, b));
  highp float sn = mod(dt, 3.141592653589793);
  return fract(sin(sn) * c);
}

vec3 dithering(vec3 color) {
  float grid_position = analysisRand(gl_FragCoord.xy);
  vec3 dither_shift_RGB = vec3(0.25 / 255.0, -0.25 / 255.0, 0.25 / 255.0);
  dither_shift_RGB = mix(2.0 * dither_shift_RGB, -2.0 * dither_shift_RGB, grid_position);
  return color + dither_shift_RGB;
}

void main() {
  vec2 uv = vec2(uMirrored == 1 ? 1.0 - vUv.x : vUv.x, vUv.y);
  vec4 texel = texture2D(uTexture, uv);
  // Силуэт для «Прищура» остаётся резким: размывается только цвет внутри
  // контура, а альфа берётся из неразмытой сцены. Иначе край растворялся бы
  // в фоне (и квантованные тона выцветали бы), а кольца альфы давали бы ореол.
  float alpha = clamp(texture2D(uAlphaTexture, uv).a, 0.0, 1.0);
  float colorAlpha = clamp(texel.a, 0.0, 1.0);
  vec3 straight = colorAlpha > 0.000001 ? texel.rgb / colorAlpha : vec3(0.0);
  vec3 encoded;
  if (uMode == 3) {
    // Отражённый проход силуэта: материал силуэта не тонируется (toneMapped: false)
    // и не использует dithering — только перевод из линейного пространства в sRGB.
    encoded = linearToSrgb(max(straight, vec3(0.0)));
  } else {
    vec3 mapped = neutralToneMapping(max(straight, vec3(0.0)));
    encoded = linearToSrgb(mapped);
    // Шум дизеринга — только для «Оригинала» (там он повторяет прямой путь
    // three). В тональных режимах он сдвигал бы белую точку через границу.
    if (uDithering == 1 && uMode == 0) encoded = dithering(encoded);
  }

  vec3 result = encoded;
  if (uMode == 1) {
    result = vec3(grayLevel(encoded));
  } else if (uMode == 2) {
    float level = grayLevel(encoded);
    if (uLevels == 2) {
      level = level >= uThreshold ? 1.0 : 0.0;
    } else {
      float steps = float(uLevels - 1);
      level = floor(level * steps + 0.5) / steps;
    }
    result = vec3(level);
  }

  // У холста premultipliedAlpha: полупрозрачный край (MSAA или прищур) должен
  // хранить уже умноженный на альфу цвет, иначе браузер покажет светлый ореол.
  gl_FragColor = vec4(result * alpha, alpha);
}
`;

export type SceneErrorKind = 'webgl' | 'model';

/** Трекер уже освобождённых текстур и ImageBitmap в пределах одного сброса GLB/материала. */
export interface MaterialDisposeTracker {
  readonly textures: Set<THREE.Texture>;
  readonly images: Set<object>;
}

/**
 * Освобождает все текстуры импортированного материала (включая явный
 * `ImageBitmap.close()` для декодированных картинок GLB в Safari) и сам
 * материал. Общий `tracker` защищает от повторного `dispose()` / `close()`,
 * когда один ORM-атлас или один `ImageBitmap` используется в нескольких слотах
 * (например, `roughnessMap` + `metalnessMap`) или материалах модели.
 */
export function disposeMaterialWithTextures(
  material: THREE.Material,
  tracker: MaterialDisposeTracker = { textures: new Set(), images: new Set() },
): void {
  for (const value of Object.values(material)) {
    if (!value || (value as THREE.Texture).isTexture !== true) continue;
    const texture = value as THREE.Texture;
    if (tracker.textures.has(texture)) continue;
    tracker.textures.add(texture);
    const image = texture.image as { close?: unknown } | null | undefined;
    texture.dispose();
    if (
      image &&
      typeof image === 'object' &&
      typeof image.close === 'function' &&
      !tracker.images.has(image)
    ) {
      tracker.images.add(image);
      (image as ImageBitmap).close();
    }
  }
  material.dispose();
}

/** Проверяет, вызвано ли исключение штатной отменой `fetch` через `AbortController`. */
function isAbortError(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'name' in error &&
    (error as { name?: unknown }).name === 'AbortError'
  );
}

/**
 * Возвращает снимок сцены, безопасный для записи в localStorage (#9).
 *
 * Пока вновь выбранная GLB-модель ещё загружается (`state.subject !== confirmedSubject`),
 * в хранилище записывается последняя подтверждённая модель `confirmedSubject`, чтобы
 * сбой загрузки или перезагрузка вкладки не зациклили фатальный экран. Если ни одна
 * модель ещё не была подтверждена (стартовая загрузка), возвращает `null` — запись
 * пропускается.
 */
export function resolvePersistableState(
  state: SceneState,
  confirmedSubject: SubjectId | null,
): SceneState | null {
  if (confirmedSubject === null) return null;
  if (state.subject === confirmedSubject) return state;
  return withSubject(state, confirmedSubject);
}

/**
 * Откатывает неудавшийся выбор модели `failedId` → `fallbackId` в состоянии сцены
 * (не затрагивая остальные параметры) и, если верхний шаг истории отмены был именно
 * этим неудавшимся переключением, снимает его со стека, чтобы «Отменить» не
 * оставляло фантомный шаг и не откатывало более раннюю правку (#9).
 */
export function rollbackFailedSubjectState(
  state: SceneState,
  failedId: SubjectId,
  fallbackId: SubjectId,
  history: SceneHistory,
): SceneState {
  const next = state.subject === failedId ? withSubject(state, fallbackId) : state;
  const top = history.peek();
  if (top && sceneValuesEqual(top, next)) {
    history.undo(next);
  }
  return next;
}

export interface StudioSceneCallbacks {
  /** Первый кадр с загруженной моделью действительно отрисован. */
  onReady(): void;
  /** Что-то не дало показать сцену; текст для пользователя выбирает main.ts. */
  onError(kind: SceneErrorKind): void;
  /** Выбранная модель ещё грузится после первого кадра (показать «Загружаем модель…»). */
  onLoadingChange?(loading: boolean): void;
  /** Модель успешно загружена/построена и активирована на сцене (#9). */
  onSubjectReady?(id: SubjectId): void;
  /**
   * Сбой загрузки новой модели при уже работающей сцене (#9):
   * `requestedSubject` откачен к `fallbackId`, сцена продолжает работу.
   */
  onSubjectLoadError?(failedId: SubjectId, fallbackId: SubjectId): void;
  /** WebGL-контекст временно потерян; рендер приостановлен до восстановления (#12). */
  onContextLost?(): void;
  /** WebGL-контекст восстановлен и GPU-ресурсы пересозданы (#12). */
  onContextRestored?(): void;
}

interface CachedSubject {
  /** Готовая группа в системе координат pivot: приведена к кадру и центрирована. */
  readonly group: THREE.Group;
  /**
   * Габарит модели в системе pivot при yaw = 0, pitch = 0 (после масштаба и
   * собственного поворота примитива). По нему сажается модель на поверхность:
   * seatY = restBounds.min.y, наклон поднимает pivot (supportLift), а фартук
   * столешницы выносится за горизонтальный радиус габарита.
   */
  readonly restBounds: THREE.Box3;
  /** Освобождает геометрию этой модели (материал гипса общий, он не трогается). */
  dispose(): void;
}

/**
 * Создание WebGL-рендерера может бросить исключение (WebGL выключен или
 * недоступен) — вызывающий код обязан поймать это и показать сообщение.
 */
export class StudioScene {
  private readonly canvas: HTMLCanvasElement;
  private readonly callbacks: StudioSceneCallbacks;
  private readonly quality: SceneQuality;
  private readonly renderer: THREE.WebGLRenderer;
  private environmentTarget: THREE.WebGLRenderTarget;
  private readonly scene = new THREE.Scene();
  private readonly camera: THREE.PerspectiveCamera;
  /** Переиспользуемая камера для отражённого экранного прохода без аллокаций в rAF (#16). */
  private readonly mirroredScreenCamera = new THREE.PerspectiveCamera(28, 1, 0.5, 220);
  /** Горизонтальный центр свободной области кадра `centerX` в CSS px (#16). */
  private frameCenterX = 0.5;
  private readonly pivot = new THREE.Group();
  private readonly spot: THREE.SpotLight;
  private readonly secondSpot: THREE.SpotLight;
  private readonly thirdSpot: THREE.SpotLight;
  private readonly shadowSpots: readonly THREE.SpotLight[];
  /** Мягкое заполнение от октобокса/софтбокса: площадной свет без тени. */
  private readonly diffusionPrimary: THREE.RectAreaLight;
  private readonly diffusionSecond: THREE.RectAreaLight;
  private readonly diffusionThird: THREE.RectAreaLight;
  private readonly bounce: THREE.PointLight;
  private readonly ambient: THREE.HemisphereLight;
  /**
   * Отражённый свет от выбранных поверхности и фона (этап 7): два отдельных
   * мягких PointLight без теней. При backdrop = null и surface = null они
   * гарантированно выключены (intensity = 0, visible = false), поэтому
   * прежние BounceFill, AmbientFill и картинка не меняются.
   */
  private readonly envBounceSurface: THREE.PointLight;
  private readonly envBounceBackdrop: THREE.PointLight;
  /** Группа окружения (циклорама и поверхность) — в scene, не в pivot. */
  private readonly envGroup = new THREE.Group();
  private readonly envMaterials: EnvironmentMaterialLibrary;
  private backdropMesh: THREE.Mesh | null = null;
  private surfaceMesh: THREE.Mesh | null = null;
  /** Сигнатуры построенной геометрии, чтобы не пересобирать её на каждом кадре. */
  private backdropKey: string | null = null;
  private surfaceKey: string | null = null;
  /**
   * Шарики-маркеры источников света (ключ, вторая и третья лампы, рефлекс). Это только
   * визуализация: свет сцены считается по-прежнему в applyLamp/applyBounce,
   * а маркеры рисуются на уменьшенном радиусе, чтобы быть в кадре.
   */
  private readonly lampMarkersGroup = new THREE.Group();
  private readonly lampMarkerMeshes: Record<
    LampMarkerKind,
    THREE.Mesh<THREE.SphereGeometry, THREE.MeshBasicMaterial>
  >;
  /** Учебные aids видны в обычной сцене; в «Для рисования» и в снимке — нет. */
  private studyAidsVisible = true;
  /** Настройки режима «Анализ» (копия state.analysis) и признак активной пост-цепочки. */
  private analysis: AnalysisSettings = { ...DEFAULT_ANALYSIS };
  private analysisActive = false;
  /** Композиция (этап 23): силуэт — единственный новый проход рендера. */
  private composition: CompositionSettings = { ...DEFAULT_COMPOSITION };
  /**
   * Матовый тёмный материал силуэта. Рисуется через scene.overrideMaterial
   * поверх одной только модели: окружение, фон и маркеры на время скрыты.
   */
  private readonly silhouetteMaterial = new THREE.MeshBasicMaterial({
    color: 0x23272c,
    toneMapped: false,
    fog: false,
  });
  /** Пиксель для gl.readPixels 1×1 (не создаёт мишеней и буферов на каждый замер). */
  private readonly sampledPixel = new Uint8Array(4);
  /** Подтверждённый формат и число выборок MSAA для мишеней «Анализа». */
  private analysisTargetProfile: AnalysisTargetProfile;
  /** Мишень сцены в линейном HDR (полный буфер холста) и две мишени размытия. */
  private analysisSceneTarget: THREE.WebGLRenderTarget;
  private analysisBlurA: THREE.WebGLRenderTarget;
  private analysisBlurB: THREE.WebGLRenderTarget;
  /** Промежуточные мишени каскадного уменьшения 2×2 перед размытием. */
  private readonly analysisDownTargets: THREE.WebGLRenderTarget[] = [];
  /** Полноэкранный проход: blur-материал и финальный материал меняются местами. */
  private readonly analysisPostScene = new THREE.Scene();
  private readonly analysisPostCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private readonly analysisPostGeometry = new THREE.PlaneGeometry(2, 2);
  private readonly analysisPostMesh: THREE.Mesh;
  private readonly analysisDownsampleMaterial: THREE.ShaderMaterial;
  private readonly analysisBlurMaterial: THREE.ShaderMaterial;
  private readonly analysisFinalMaterial: THREE.ShaderMaterial;
  /**
   * Материалы, у которых dithering временно снят на время рендера в мишень.
   * Храним исходное значение, чтобы вернуть его при возврате к прямому пути.
   */
  private readonly suppressedDithering = new Map<THREE.Material, boolean>();
  private readonly analysisDrawingSize = new THREE.Vector2();
  private readonly loader = new GLTFLoader();
  private readonly resizeObserver: ResizeObserver;
  private readonly plaster: THREE.MeshStandardMaterial;
  /**
   * Кэш рассчитан ровно на одну активную модель: головы после возврата детализации
   * весят ~218k/100k/300k треугольников, и держать их все в памяти GPU (включая
   * невидимые) незачем. При смене модели прежняя запись сразу освобождается
   * (`dispose`), а при повторном выборе GLB читается и готовится заново.
   */
  private readonly pendingLoads = new Map<SubjectId, AbortController>();
  private activeSubject: SubjectId | null = null;
  private activeEntry: CachedSubject | null = null;
  private requestedSubject: SubjectId | null = null;
  /** Увеличивается при каждой активации модели; входит в сигнатуру карт теней. */
  private subjectRevision = 0;
  /** Теневая сигнатура последнего реально отрисованного lit-прохода. */
  private lastShadowSignature: string | null = null;
  private loading = false;

  private state: SceneState = createDefaultState();
  /** Дополнительный отступ сверху для тесных раскладок с крупным текстом (CSS px). */
  private topReserve = 0;
  private width = 1;
  private height = 1;
  private pixelRatio = 1;
  private announcedReady = false;
  private contextLost = false;
  private disposed = false;
  private rafId: number | null = null;

  constructor(canvas: HTMLCanvasElement, callbacks: StudioSceneCallbacks) {
    this.canvas = canvas;
    this.callbacks = callbacks;
    // На iPad Safari общая память GPU ограничена: сенсорный профиль снижает
    // плотность холста, убирает MSAA и уменьшает карты теней до 1024².
    this.quality = qualityFor(prefersTouchQuality());

    // Площадные источники (мягкие октобокс/софтбокс) используют LTC-текстуры
    // Three.js; инициализируем их до создания прожекторов и первого рендера.
    RectAreaLightUniformsLib.init();

    // Здесь намеренно нет try/catch: при недоступном WebGL исключение
    // обрабатывает main.ts и показывает понятное сообщение.
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: this.quality.antialias,
      alpha: true,
      powerPreference: 'high-performance',
    });
    this.configureRendererState();

    // D-08 / #13: half-float и MSAA мишеней включаются только после проверки
    // возможностей GPU именно для RGBA16F (getInternalformatParameter + проба
    // полноты FBO через checkFramebufferStatus), а не по общему MAX_SAMPLES.
    // Без поддержки — откат к samples: 0 или 8-битным мишеням без чёрного кадра.
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    this.analysisTargetProfile = probeAnalysisTargetProfile(gl, this.quality);
    const analysisTargets = this.createAnalysisTargets(this.analysisTargetProfile);
    this.analysisSceneTarget = analysisTargets.sceneTarget;
    this.analysisBlurA = analysisTargets.blurA;
    this.analysisBlurB = analysisTargets.blurB;
    this.analysisDownTargets.push(...analysisTargets.downTargets);
    this.analysisDownsampleMaterial = new THREE.ShaderMaterial({
      name: 'AnalysisDownsample',
      uniforms: {
        uTexture: { value: null },
        uTexel: { value: new THREE.Vector2(1, 1) },
      },
      vertexShader: ANALYSIS_POST_VERTEX,
      fragmentShader: ANALYSIS_DOWNSAMPLE_FRAGMENT,
      depthTest: false,
      depthWrite: false,
      blending: THREE.NoBlending,
      toneMapped: false,
    });
    this.analysisBlurMaterial = new THREE.ShaderMaterial({
      name: 'AnalysisBlur',
      uniforms: {
        uTexture: { value: null },
        uStep: { value: new THREE.Vector2() },
        uSigma: { value: 1 },
        uRadius: { value: 1 },
      },
      vertexShader: ANALYSIS_POST_VERTEX,
      fragmentShader: ANALYSIS_BLUR_FRAGMENT,
      depthTest: false,
      depthWrite: false,
      blending: THREE.NoBlending,
      toneMapped: false,
    });
    this.analysisFinalMaterial = new THREE.ShaderMaterial({
      name: 'AnalysisFinal',
      uniforms: {
        uTexture: { value: null },
        uAlphaTexture: { value: null },
        uToneMappingExposure: { value: LOOK.exposure },
        uThreshold: { value: 0.5 },
        uMode: { value: 0 },
        uLevels: { value: 2 },
        uMirrored: { value: 0 },
        uDithering: { value: LOOK.dithering ? 1 : 0 },
      },
      vertexShader: ANALYSIS_POST_VERTEX,
      fragmentShader: ANALYSIS_FINAL_FRAGMENT,
      depthTest: false,
      depthWrite: false,
      blending: THREE.NoBlending,
      toneMapped: false,
    });
    this.analysisPostMesh = new THREE.Mesh(this.analysisPostGeometry, this.analysisFinalMaterial);
    this.analysisPostMesh.name = 'AnalysisPostQuad';
    this.analysisPostMesh.frustumCulled = false;
    this.analysisPostScene.add(this.analysisPostMesh);
    this.analysisPostScene.name = 'AnalysisPostScene';

    // Физически корректные отражения: светлая студийная среда префильтруется
    // PMREM один раз при создании сцены (и пересоздаётся после webglcontextrestored).
    this.environmentTarget = this.createEnvironmentTarget();

    this.camera = new THREE.PerspectiveCamera(28, 1, 0.5, 220);

    this.pivot.name = 'SubjectPivot';
    this.pivot.rotation.order = 'YXZ';
    this.scene.add(this.pivot);

    // Один общий матовый гипсовый материал для всех моделей: цвет и шероховатость
    // не зависят от исходных материалов сканов (текстуры в поставку не входят).
    this.plaster = new THREE.MeshStandardMaterial({
      color: LOOK.plasterColor,
      roughness: LOOK.plasterRoughness,
      metalness: 0,
      dithering: LOOK.dithering,
    });
    this.plaster.name = 'MattePlaster';

    this.spot = this.createSpot('KeySpot');
    this.secondSpot = this.createSpot('SecondSpot');
    this.secondSpot.visible = false;
    this.secondSpot.castShadow = false;
    this.thirdSpot = this.createSpot('ThirdSpot');
    this.thirdSpot.visible = false;
    this.thirdSpot.castShadow = false;
    this.shadowSpots = [this.spot, this.secondSpot, this.thirdSpot];
    this.diffusionPrimary = this.createDiffusion('DiffusionPrimary');
    this.diffusionSecond = this.createDiffusion('DiffusionSecond');
    this.diffusionThird = this.createDiffusion('DiffusionThird');
    this.scene.add(
      this.spot,
      this.spot.target,
      this.secondSpot,
      this.secondSpot.target,
      this.thirdSpot,
      this.thirdSpot.target,
      this.diffusionPrimary,
      this.diffusionSecond,
      this.diffusionThird,
    );

    // Отражённый свет (рефлекс): без карты теней, включается только вместе с ключом.
    this.bounce = new THREE.PointLight(0xffffff, 0, 0, LOOK.spotDecay);
    this.bounce.name = 'BounceFill';
    this.bounce.castShadow = false;
    this.bounce.visible = false;
    this.scene.add(this.bounce);

    this.ambient = new THREE.HemisphereLight(LOOK.ambientSky, LOOK.ambientGround, LOOK.ambientIntensity);
    this.ambient.name = 'AmbientFill';
    this.scene.add(this.ambient);

    // Окружение (этап 7): материалы с процедурными картами; размер карт следует
    // профилю качества (512² на компьютере, 256² на сенсорном iPad). При
    // освобождении слота синхронно удаляем материал из suppressedDithering (#10).
    this.envMaterials = new EnvironmentMaterialLibrary(
      this.quality.shadowMapSize >= 2048 ? TEXTURE_SIZE : TEXTURE_SIZE_LOW,
      Math.min(8, this.renderer.capabilities.getMaxAnisotropy()),
      DEFAULT_MAX_CACHED_FAMILIES,
      (material) => {
        this.suppressedDithering.delete(material);
      },
    );
    this.envGroup.name = 'Environment';
    this.scene.add(this.envGroup);

    this.envBounceSurface = new THREE.PointLight(0xffffff, 0, 0, LOOK.spotDecay);
    this.envBounceSurface.name = 'EnvBounceSurface';
    this.envBounceSurface.castShadow = false;
    this.envBounceSurface.visible = false;
    this.envBounceBackdrop = new THREE.PointLight(0xffffff, 0, 0, LOOK.spotDecay);
    this.envBounceBackdrop.name = 'EnvBounceBackdrop';
    this.envBounceBackdrop.castShadow = false;
    this.envBounceBackdrop.visible = false;
    this.scene.add(this.envBounceSurface, this.envBounceBackdrop);

    // Маркеры источников света: маленькие полупрозрачные шарики поверх сцены
    // (depthTest выключен — маркер виден, даже если лампа за головой). Материал
    // не тонируется, цвет — цвет своей лампы; прозрачность < 0.5, чтобы
    // полупрозрачные пиксели не попадали в маску силуэта (> 128).
    this.lampMarkersGroup.name = 'LampMarkers';
    const markerGeometry = new THREE.SphereGeometry(1, 24, 16);
    const makeMarker = (
      kind: LampMarkerKind,
      name: string,
    ): THREE.Mesh<THREE.SphereGeometry, THREE.MeshBasicMaterial> => {
      const material = new THREE.MeshBasicMaterial({
        color: 0xffffff,
        toneMapped: false,
        transparent: true,
        opacity: LOOK.markerOpacity,
        depthTest: false,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(markerGeometry, material);
      mesh.name = name;
      mesh.scale.setScalar(LAMP_MARKER_SIZE[kind]);
      mesh.renderOrder = 10;
      mesh.frustumCulled = false;
      this.lampMarkersGroup.add(mesh);
      return mesh;
    };
    this.lampMarkerMeshes = {
      key: makeMarker('key', 'KeyLampMarker'),
      second: makeMarker('second', 'SecondLampMarker'),
      third: makeMarker('third', 'ThirdLampMarker'),
      bounce: makeMarker('bounce', 'BounceLampMarker'),
    };
    this.scene.add(this.lampMarkersGroup);

    this.resizeObserver = new ResizeObserver(this.handleResize);
    this.resizeObserver.observe(canvas);
    window.addEventListener('resize', this.handleResize);
    canvas.addEventListener('webglcontextlost', this.handleContextLost);
    canvas.addEventListener('webglcontextrestored', this.handleContextRestored);

    this.resize();
    this.applyLightAndPose();
    this.applyEnvironment();
    // Не стартуем синхронный fetch базовой модели до первого apply(): main.ts сразу
    // вызывает scene.apply(state), и при сохранённой другой модели ранний fetch
    // «Обрубовки» пришлось бы тут же обрывать. Если apply() не вызвали, грузим
    // модель по умолчанию в ближайшей микрозадаче.
    queueMicrotask(() => {
      if (!this.disposed && this.requestedSubject === null) {
        this.ensureSubject(this.state.subject);
      }
    });
  }

  /** Выставляет параметры рендерера и карт теней (при старте и после webglcontextrestored). */
  private configureRendererState(): void {
    this.renderer.setClearColor(0x000000, 0);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.NeutralToneMapping;
    this.renderer.toneMappingExposure = LOOK.exposure;
    this.renderer.shadowMap.enabled = true;
    // Перерисовываем карты теней только при изменении модели, позы, ламп или
    // отбрасывающего тень окружения (а не при зуме, панорамировании, анализе и пипетке).
    this.renderer.shadowMap.autoUpdate = false;
    this.renderer.shadowMap.needsUpdate = false;
    // Классическая карта сравнения глубин с мягким фильтром PCF: без обрывов
    // VSM и без предупреждений о PCFSoftShadowMap в three r187.
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
  }

  /** Префильтрует RoomEnvironment в PMREM-карту окружения (при старте и после восстановления контекста). */
  private createEnvironmentTarget(): THREE.WebGLRenderTarget {
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    const environmentScene = new RoomEnvironment();
    try {
      const target = pmrem.fromScene(environmentScene, LOOK.environmentSigma);
      this.scene.environment = target.texture;
      this.scene.environmentIntensity = LOOK.environmentIntensity;
      return target;
    } finally {
      environmentScene.dispose();
      pmrem.dispose();
    }
  }

  /** Создаёт все 9 рендер-мишеней цепочки «Анализа» (1×1 до реального включения анализа). */
  private createAnalysisTargets(profile: AnalysisTargetProfile): {
    sceneTarget: THREE.WebGLRenderTarget;
    blurA: THREE.WebGLRenderTarget;
    blurB: THREE.WebGLRenderTarget;
    downTargets: THREE.WebGLRenderTarget[];
  } {
    const analysisType = profile.halfFloat ? THREE.HalfFloatType : THREE.UnsignedByteType;
    // Режим «Анализ»: сцена идёт в линейную мишень (half-float или 8-битный
    // fallback), затем blur- и финальный проходы. Полноэкранный проход не
    // использует tone mapping three (его формулы перенесены в ANALYSIS_FINAL_FRAGMENT).
    const sceneTarget = new THREE.WebGLRenderTarget(1, 1, {
      type: analysisType,
      format: THREE.RGBAFormat,
      depthBuffer: true,
      stencilBuffer: false,
      // MSAA только при подтверждённой поддержке RGBA16F и полноте MSAA FBO.
      samples: profile.samples,
    });
    const blurA = new THREE.WebGLRenderTarget(1, 1, {
      type: analysisType,
      format: THREE.RGBAFormat,
      depthBuffer: false,
      stencilBuffer: false,
      samples: 0,
    });
    const blurB = new THREE.WebGLRenderTarget(1, 1, {
      type: analysisType,
      format: THREE.RGBAFormat,
      depthBuffer: false,
      stencilBuffer: false,
      samples: 0,
    });
    for (const target of [sceneTarget, blurA, blurB]) {
      target.texture.colorSpace = THREE.LinearSRGBColorSpace;
      target.texture.minFilter = THREE.LinearFilter;
      target.texture.magFilter = THREE.LinearFilter;
      target.texture.wrapS = THREE.ClampToEdgeWrapping;
      target.texture.wrapT = THREE.ClampToEdgeWrapping;
      target.texture.generateMipmaps = false;
    }
    sceneTarget.texture.name = 'AnalysisScene';
    blurA.texture.name = 'AnalysisBlurH';
    blurB.texture.name = 'AnalysisBlurV';
    const downTargets: THREE.WebGLRenderTarget[] = [];
    for (let level = 0; level < ANALYSIS_DOWNSAMPLE_LEVELS; level += 1) {
      const target = new THREE.WebGLRenderTarget(1, 1, {
        type: analysisType,
        format: THREE.RGBAFormat,
        depthBuffer: false,
        stencilBuffer: false,
        samples: 0,
      });
      target.texture.colorSpace = THREE.LinearSRGBColorSpace;
      target.texture.minFilter = THREE.LinearFilter;
      target.texture.magFilter = THREE.LinearFilter;
      target.texture.wrapS = THREE.ClampToEdgeWrapping;
      target.texture.wrapT = THREE.ClampToEdgeWrapping;
      target.texture.generateMipmaps = false;
      target.texture.name = `AnalysisDown${level + 1}`;
      downTargets.push(target);
    }
    return { sceneTarget, blurA, blurB, downTargets };
  }

  /** Освобождает все 9 рендер-мишеней цепочки «Анализа» и обнуляет их ссылки в uniform-ах. */
  private disposeAnalysisTargets(): void {
    this.analysisFinalMaterial.uniforms.uTexture.value = null;
    this.analysisFinalMaterial.uniforms.uAlphaTexture.value = null;
    this.analysisBlurMaterial.uniforms.uTexture.value = null;
    this.analysisDownsampleMaterial.uniforms.uTexture.value = null;
    this.analysisSceneTarget.dispose();
    this.analysisBlurA.dispose();
    this.analysisBlurB.dispose();
    for (const target of this.analysisDownTargets) target.dispose();
    this.analysisDownTargets.length = 0;
  }

  /** Прожектор с мягкой картой теней; включение и параметры задаёт applyLightAndPose. */
  private createSpot(name: string): THREE.SpotLight {
    const spot = new THREE.SpotLight(
      0xffffff,
      LOOK.spotIntensity,
      0,
      LOOK.spotAngleRad,
      LOOK.spotPenumbra,
      LOOK.spotDecay,
    );
    spot.name = name;
    spot.castShadow = true;
    spot.shadow.mapSize.set(this.quality.shadowMapSize, this.quality.shadowMapSize);
    spot.shadow.camera.near = LOOK.shadowNear;
    spot.shadow.camera.far = LOOK.shadowFar;
    spot.shadow.camera.updateProjectionMatrix();
    spot.shadow.focus = LOOK.shadowFocus;
    spot.shadow.bias = LOOK.shadowBias;
    spot.shadow.normalBias = LOOK.shadowNormalBias;
    spot.shadow.radius = LOOK.shadowRadius;
    spot.target.position.set(0, 0, 0);
    return spot;
  }

  /**
   * Настоящий площадной источник от большой мягкой насадки. Светит из той же
   * точки и тем же цветом, что основной прожектор, но без конуса и без тени:
   * вместе с сильно размытой тенью прожектора это даёт очень мягкий свет
   * октобокса/софтбокса и широкий блик на форме. У жёсткой тарелки, без
   * насадки и у точечных типов панель выключена.
   */
  private createDiffusion(name: string): THREE.RectAreaLight {
    const light = new THREE.RectAreaLight(0xffffff, 0, 1, 1);
    light.name = name;
    light.castShadow = false;
    light.visible = false;
    return light;
  }

  /** Применяет состояние сцены: выбранную модель, позу, положение света и масштаб камеры. */
  apply(state: SceneState): void {
    this.state = state;
    this.setAnalysis(state.analysis);
    this.setComposition(state.composition);
    this.ensureSubject(state.subject);
    this.applyLightAndPose();
    this.applyEnvironment();
    this.updateCamera();
    this.requestRender();
  }

  /**
   * Применяет настройки «Анализа»: режим, границу света и тени, прищур и
   * зеркало. При активном анализе маркеры ламп скрываются (как учебные aids),
   * а сцена рисуется через линейную мишень и финальный шейдер. При возврате
   * к «Оригиналу» без прищура и зеркала путь рендера и dithering материалов
   * возвращаются к прежним.
   */
  setAnalysis(settings: AnalysisSettings): void {
    const next: AnalysisSettings = { ...settings };
    const active = isAnalysisActive(next);
    const wasActive = this.analysisActive;
    this.analysis = next;
    this.analysisActive = active;
    if (!active) {
      if (wasActive) this.restoreSceneDithering();
      this.releaseAnalysisTargets();
    } else if (this.silhouetteActive()) {
      if (!next.mirrored) this.releaseAnalysisTargets();
      else this.releaseAnalysisBlurTargets();
    } else if (next.squint <= 0) {
      this.releaseAnalysisBlurTargets();
    }
    this.syncLampMarkersVisibility();
    this.requestRender();
  }

  /**
   * Применяет настройки композиции. Направляющие и рамка — статичный
   * SVG-слой (его ведёт main.ts), рендерер получает только режим силуэта.
   * При смене силуэта кадр перерисовывается: включение рисует матовый силуэт,
   * выключение возвращает прежний PBR/анализ-кадр.
   */
  setComposition(settings: CompositionSettings): void {
    const next: CompositionSettings = { ...settings };
    const wasSilhouette = this.composition.silhouette;
    this.composition = next;
    if (next.silhouette && this.studyAidsVisible) {
      if (!this.analysis.mirrored) this.releaseAnalysisTargets();
      else this.releaseAnalysisBlurTargets();
    }
    this.syncLampMarkersVisibility();
    if (wasSilhouette !== next.silhouette) this.requestRender();
  }

  /** Активен ли сейчас проход силуэта (с учётом «Для рисования»). */
  private silhouetteActive(): boolean {
    return this.composition.silhouette && this.studyAidsVisible;
  }

  /** Маркеры ламп — учебный aid: видны только вне анализа, силуэта и «Для рисования». */
  private syncLampMarkersVisibility(): void {
    this.lampMarkersGroup.visible =
      this.studyAidsVisible && !this.analysisActive && !this.composition.silhouette;
  }

  /**
   * Задаёт верхний отступ кадра (CSS px). В обычных раскладках он равен 0;
   * main.ts увеличивает его, только когда верхние кнопки при крупном тексте
   * переносятся на вторую строку и иначе перекрыли бы модель.
   */
  setTopReserve(px: number): void {
    const next = Number.isFinite(px) ? Math.max(0, px) : 0;
    if (Math.abs(next - this.topReserve) < 0.01) return;
    this.topReserve = next;
    this.updateCamera();
    this.requestRender();
  }

  /**
   * Отменяет все незавершённые загрузки GLB, кроме `keepId` (если указан).
   * Запись синхронно удаляется из `pendingLoads` до `controller.abort()`, чтобы
   * повторный выбор той же модели сразу запускал свежий `fetch`.
   */
  private abortPendingLoads(keepId: SubjectId | null = null): void {
    if (this.pendingLoads.size === 0) return;
    for (const [pendingId, controller] of [...this.pendingLoads.entries()]) {
      if (pendingId === keepId) continue;
      this.pendingLoads.delete(pendingId);
      controller.abort();
    }
  }

  /**
   * Выбирает модель для показа. Уже загруженная или построенная модель
   * включается сразу; скан при first use читается с диска через `fetch(..., { signal })`
   * и парсится через `loader.parse`, а до его готовности остаётся прежняя модель.
   * В памяти хранится только активная модель: при переключении прежняя геометрия
   * освобождается, поэтому повторный выбор уже показанной головы снова читает её
   * GLB (браузерный HTTP-кэш при этом может отдать байты без сети). При переключении
   * на другую модель (новый GLB, примитив или уже активную) прежняя незавершённая
   * загрузка немедленно отменяется через `AbortController` (#8). Повторный вызов с
   * той же моделью ничего не прерывает и не перезапускает.
   */
  private ensureSubject(id: SubjectId): void {
    if (this.disposed) return;
    this.requestedSubject = id;
    this.abortPendingLoads(id);
    if (this.activeSubject === id && this.activeEntry) {
      this.syncLoading();
      return;
    }
    const info = getSubject(id);
    if (info.kind === 'solid') {
      this.activateSubject(id, this.buildSolid(id));
      this.syncLoading();
      this.callbacks.onSubjectReady?.(id);
      this.requestRender();
      return;
    }
    if (this.pendingLoads.has(id) || !info.file) {
      this.syncLoading();
      return;
    }
    const controller = new AbortController();
    this.pendingLoads.set(id, controller);
    this.syncLoading();
    const url = `${import.meta.env.BASE_URL}${info.file}`;
    void this.loadSubjectGlb(id, url, controller);
  }

  /**
   * Скачивает GLB с поддержкой отмены через `AbortController` и передаёт буфер
   * в `GLTFLoader.parse` (с сохранённым базовым путём URL).
   * Отменённый или устаревший ответ никогда не попадает в `loader.parse` и не
   * вызывает `callbacks.onError('model')`.
   */
  private async loadSubjectGlb(
    id: SubjectId,
    url: string,
    controller: AbortController,
  ): Promise<void> {
    const clearPending = (): void => {
      if (this.pendingLoads.get(id) === controller) {
        this.pendingLoads.delete(id);
      }
    };
    const isStale = (): boolean =>
      this.disposed || controller.signal.aborted || this.requestedSubject !== id;

    let buffer: ArrayBuffer;
    try {
      const response = await fetch(url, { signal: controller.signal });
      if (isStale()) {
        clearPending();
        void response.body?.cancel?.().catch(() => {});
        if (!this.disposed) this.syncLoading();
        return;
      }
      if (!response.ok) {
        throw new Error(`HTTP ${response.status} при загрузке модели ${url}`);
      }
      buffer = await response.arrayBuffer();
    } catch (error) {
      clearPending();
      if (this.disposed || controller.signal.aborted || isAbortError(error)) {
        if (!this.disposed) this.syncLoading();
        return;
      }
      if (this.requestedSubject === id) {
        this.handleSubjectLoadFailure(id);
      }
      return;
    }

    if (isStale()) {
      clearPending();
      if (!this.disposed) this.syncLoading();
      return;
    }

    const resourcePath = THREE.LoaderUtils.extractUrlBase(url);
    let parseSettled = false;
    const onParseError = (): void => {
      if (parseSettled) return;
      parseSettled = true;
      clearPending();
      if (isStale()) {
        if (!this.disposed) this.syncLoading();
        return;
      }
      this.handleSubjectLoadFailure(id);
    };

    try {
      this.loader.parse(
        buffer,
        resourcePath,
        (gltf) => {
          if (parseSettled) {
            this.disposeImported(gltf);
            return;
          }
          parseSettled = true;
          clearPending();
          if (this.disposed) {
            this.disposeImported(gltf);
            return;
          }
          // Пока парсилась эта голова, художник мог выбрать другую (или отменить
          // загрузку): готовый, но уже ненужный GLB сразу освобождаем и в кэш не кладём.
          if (controller.signal.aborted || this.requestedSubject !== id) {
            this.disposeImported(gltf);
            this.syncLoading();
            return;
          }
          let entry: CachedSubject;
          try {
            entry = this.prepareScanned(id, gltf);
          } catch {
            this.disposeImported(gltf);
            this.handleSubjectLoadFailure(id);
            return;
          }
          this.activateSubject(id, entry);
          // Модель наконец готова: сажаем её на выбранную поверхность (seatY,
          // подъём при наклоне, геометрия постамента/фартука) и обновляем свет.
          this.applyLightAndPose();
          this.applyEnvironment();
          this.updateCamera();
          this.syncLoading();
          this.callbacks.onSubjectReady?.(id);
          this.requestRender();
        },
        onParseError,
      );
    } catch {
      onParseError();
    }
  }

  /**
   * Обрабатывает ошибку загрузки/парсинга модели `failedId` (#9).
   * - При уже работающей сцене (`activeSubject !== null`): откатывает
   *   `requestedSubject` к `activeSubject`, снимает `loading` и вызывает
   *   нефатальный `onSubjectLoadError(failedId, fallbackId)`.
   * - При стартовом сбое (`activeSubject === null`): снимает `loading` и
   *   вызывает фатальный `onError('model')`.
   */
  private handleSubjectLoadFailure(failedId: SubjectId): void {
    if (this.disposed || this.requestedSubject !== failedId) {
      if (!this.disposed) this.syncLoading();
      return;
    }
    if (this.activeSubject !== null && this.activeEntry !== null) {
      const fallbackId = this.activeSubject;
      this.requestedSubject = fallbackId;
      if (this.state.subject === failedId) {
        this.state = withSubject(this.state, fallbackId);
      }
      this.syncLoading();
      this.callbacks.onSubjectLoadError?.(failedId, fallbackId);
      return;
    }
    this.syncLoading();
    this.callbacks.onError('model');
  }

  /** Сообщает main.ts, ждёт ли выбранная модель загрузки; без лишних вызовов. */
  private syncLoading(): void {
    const busy =
      this.requestedSubject !== null &&
      this.activeSubject !== this.requestedSubject &&
      this.pendingLoads.has(this.requestedSubject);
    if (busy === this.loading) return;
    this.loading = busy;
    this.callbacks.onLoadingChange?.(busy);
  }

  private activateSubject(id: SubjectId, entry: CachedSubject): void {
    if (this.activeEntry === entry) return;
    if (this.activeEntry) {
      // Кэш на одну модель: прежняя голова (или куб/шар) покидает сцену и
      // немедленно освобождает свои буферы GPU. При следующем выборе
      // геометрия будет создана заново из GLB или примитива.
      this.pivot.remove(this.activeEntry.group);
      this.activeEntry.dispose();
    }
    this.pivot.add(entry.group);
    this.activeSubject = id;
    this.activeEntry = entry;
    this.subjectRevision += 1;
  }

  /**
   * Готовит загруженный GLB, центрирует по габариту и приводит к общему кадру.
   * Реальная геометрия и нормали исходников не меняются — только масштаб и
   * сдвиг всей группы. Для учебных гипсов исходные материалы заменяются общим
   * матовым гипсом; у яблока и лимона (`material: 'original'`) сохраняются
   * цветные PBR-материалы, UV, карты цвета/шероховатости/нормалей и текстуры.
   */
  private prepareScanned(id: SubjectId, gltf: GLTF): CachedSubject {
    const info = getSubject(id);
    const root = gltf.scene;
    root.updateMatrixWorld(true);
    const meshes: THREE.Mesh[] = [];
    root.traverse((object) => {
      if ((object as THREE.Mesh).isMesh === true) meshes.push(object as THREE.Mesh);
    });
    if (meshes.length === 0) throw new Error('В GLB нет меша модели');

    const box = new THREE.Box3();
    for (const mesh of meshes) {
      const geometry = mesh.geometry as THREE.BufferGeometry;
      if (!geometry.getAttribute('position')) throw new Error('У геометрии модели нет координат');
      if (!geometry.getAttribute('normal')) geometry.computeVertexNormals();
      geometry.computeBoundingBox();
      if (!geometry.boundingBox) throw new Error('У геометрии модели нет границ');
      box.union(geometry.boundingBox.clone().applyMatrix4(mesh.matrixWorld));
    }
    const center = new THREE.Vector3();
    const size = new THREE.Vector3();
    box.getCenter(center);
    box.getSize(size);
    if (!(size.y > 0) || !Number.isFinite(size.y)) throw new Error('Некорректный размер модели');

    const scale = info.targetHeight / size.y;
    const wrapper = new THREE.Group();
    wrapper.name = `Subject:${id}`;
    wrapper.scale.setScalar(scale);
    // После масштабирования центр габарита попадает в (0, offsetY, 0):
    // так глаза всех голов оказываются на одной высоте кадра.
    wrapper.position.set(-center.x * scale, -center.y * scale + info.offsetY, -center.z * scale);

    const keepOriginalMaterials = info.material === 'original';
    const originalMaterials = new Set<THREE.Material>();
    const replacedMaterials = new Set<THREE.Material>();
    const replaceTracker: MaterialDisposeTracker = { textures: new Set(), images: new Set() };
    for (const mesh of meshes) {
      const imported = mesh.material;
      if (keepOriginalMaterials) {
        const materials = Array.isArray(imported) ? imported : [imported];
        for (const material of materials) {
          if (!material || material === this.plaster) continue;
          originalMaterials.add(material);
          this.configureOriginalMaterial(material);
        }
      } else {
        mesh.material = this.plaster;
        const materials = Array.isArray(imported) ? imported : [imported];
        for (const material of materials) {
          if (!material || material === this.plaster || replacedMaterials.has(material)) continue;
          replacedMaterials.add(material);
          this.disposeMaterial(material, replaceTracker);
        }
      }
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.frustumCulled = true;
    }
    wrapper.add(root);
    wrapper.updateMatrix();
    const restBounds = box.clone().applyMatrix4(wrapper.matrix);
    return {
      group: wrapper,
      restBounds,
      dispose: () => {
        const tracker: MaterialDisposeTracker = { textures: new Set(), images: new Set() };
        for (const mesh of meshes) mesh.geometry.dispose();
        for (const material of originalMaterials) this.disposeMaterial(material, tracker);
      },
    };
  }

  /**
   * Настройка оригинального материала без подмены цвета: анизотропная
   * фильтрация сохраняет мелкую фактуру кожуры под углом, сила окружения
   * задаёт естественные блики, а карты нормалей и шероховатости остаются
   * исходными. Сами цвета и текстуры GLB не перекрашиваются.
   */
  private configureOriginalMaterial(material: THREE.Material): void {
    const standard = material as THREE.MeshStandardMaterial;
    if ('envMapIntensity' in standard) standard.envMapIntensity = LOOK.originalEnvMapIntensity;
    const anisotropy = Math.min(8, this.renderer.capabilities.getMaxAnisotropy());
    for (const value of Object.values(material)) {
      if (value && (value as THREE.Texture).isTexture === true) {
        (value as THREE.Texture).anisotropy = anisotropy;
      }
    }
    material.needsUpdate = true;
  }

  /** Освобождает геометрию и материалы загруженного GLB, который уже не понадобился. */
  private disposeImported(gltf: GLTF): void {
    const disposedMaterials = new Set<THREE.Material>();
    const tracker: MaterialDisposeTracker = { textures: new Set(), images: new Set() };
    gltf.scene.traverse((object) => {
      const mesh = object as THREE.Mesh;
      if (mesh.isMesh !== true) return;
      mesh.geometry?.dispose();
      const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      for (const material of materials) {
        if (!material || material === this.plaster || disposedMaterials.has(material)) continue;
        disposedMaterials.add(material);
        this.disposeMaterial(material, tracker);
      }
    });
  }

  /**
   * Освобождает импортированный материал GLB вместе с его картами и `ImageBitmap`
   * (у сканов и фруктов могут быть текстуры и декодированные битмапы): без
   * явного `dispose()`/`close()` память GPU и WebKit осталась бы висеть. Также
   * синхронно удаляет материал из `suppressedDithering` (#10). Общий `plaster`
   * сюда не попадает — его освобождает только dispose() всей сцены.
   */
  private disposeMaterial(material: THREE.Material, tracker?: MaterialDisposeTracker): void {
    this.suppressedDithering.delete(material);
    disposeMaterialWithTextures(material, tracker);
  }

  /** Куб и шар: точные примитивы Three.js, тот же матовый гипс и настоящие тени. */
  private buildSolid(id: SubjectId): CachedSubject {
    const info = getSubject(id);
    const geometry =
      id === 'cube'
        ? new THREE.BoxGeometry(info.targetHeight, info.targetHeight, info.targetHeight)
        : new THREE.SphereGeometry(info.targetHeight / 2, 96, 64);
    const mesh = new THREE.Mesh(geometry, this.plaster);
    mesh.name = id === 'cube' ? 'PlasterCube' : 'PlasterSphere';
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    const group = new THREE.Group();
    group.name = `Subject:${id}`;
    group.position.y = info.offsetY;
    if (id === 'cube') {
      // Куб развёрнут тремя гранями уже при исходном ракурсе: чуть повёрнут
      // вокруг вертикали и наклонён так, чтобы была видна верхняя грань.
      // Поворот модели вокруг своей оси сохраняет свет и общий ракурс сцены.
      group.rotation.set(degToRad(24), degToRad(18), 0);
    }
    group.add(mesh);
    group.updateMatrix();
    // Для куба это габарит повёрнутой группы (Box3.setFromObject обходит
    // геометрию и учитывает поворот), для шара — его сфера.
    const restBounds = new THREE.Box3().setFromObject(group);
    return { group, restBounds, dispose: () => geometry.dispose() };
  }

  private applyLightAndPose(): void {
    const state = this.state;
    const pitchRad = degToRad(state.pitch);
    this.pivot.rotation.set(pitchRad, degToRad(state.yaw), 0);
    // При активной поверхности наклон может опустить край габарита ниже seatY:
    // поднимаем pivot ровно настолько, чтобы нижняя точка осталась на поверхности.
    // Без поверхности (и пока модель не готова) pivot стоит на прежнем месте (y = 0).
    const lift =
      state.surface !== null && this.activeEntry
        ? supportLift(this.boundsOf(this.activeEntry.restBounds), pitchRad)
        : 0;
    this.pivot.position.y = lift;

    const primary = getLamp(state, 'primary');
    if (primary) this.applyLamp(this.spot, primary, this.diffusionPrimary);
    else this.disableLamp(this.spot, this.diffusionPrimary);
    this.applyBounce();
    const second = state.secondLight;
    if (second) {
      this.applyLamp(this.secondSpot, second, this.diffusionSecond);
    } else {
      this.disableLamp(this.secondSpot, this.diffusionSecond);
    }
    const third = state.thirdLight;
    if (third) {
      this.applyLamp(this.thirdSpot, third, this.diffusionThird);
    } else {
      this.disableLamp(this.thirdSpot, this.diffusionThird);
    }
    this.applyEnvBounce();
    this.updateLampMarkers();
  }

  /** Плоский габарит для чистой математики окружения. */
  private boundsOf(box: THREE.Box3): Bounds3 {
    return {
      minX: box.min.x,
      minY: box.min.y,
      minZ: box.min.z,
      maxX: box.max.x,
      maxY: box.max.y,
      maxZ: box.max.z,
    };
  }

  /** Рецепт дерева для поверхности: светлое/тёмное дерево — разные оттенки лака. */
  private surfaceVariant(id: SurfaceId): MaterialVariant {
    if (id === 'wood_light') return 'wood_light';
    if (id === 'wood_dark') return 'wood_dark';
    return 'default';
  }

  /**
   * Отражённый свет от окружения (этап 7): два мягких PointLight без теней,
   * освещённость и цвет считает чистая computeEnvBounce. При выключенных
   * лампах или без окружения оба источника погашены и скрыты.
   */
  private applyEnvBounce(): void {
    const state = this.state;
    const lamps = [
      {
        enabled: state.primaryLight.enabled,
        intensity: state.primaryLight.intensity,
        color: lightColorCss(state.primaryLight.color),
      },
    ];
    const second = state.secondLight;
    if (second) {
      lamps.push({
        enabled: second.enabled,
        intensity: second.intensity,
        color: lightColorCss(second.color),
      });
    }
    const third = state.thirdLight;
    if (third) {
      lamps.push({
        enabled: third.enabled,
        intensity: third.intensity,
        color: lightColorCss(third.color),
      });
    }
    const channels = computeEnvBounce(lamps, state.backdrop?.color ?? null, state.surface?.color ?? null);
    const entry = this.activeEntry;
    const surface = channels.surface;
    if (surface && entry) {
      const x = 0;
      const y = entry.restBounds.min.y + ENV_BOUNCE.surfaceLift;
      const z = ENV_BOUNCE.surfaceForward;
      this.envBounceSurface.position.set(x, y, z);
      this.envBounceSurface.color.setRGB(surface.r, surface.g, surface.b, THREE.LinearSRGBColorSpace);
      this.envBounceSurface.intensity = bounceLightIntensity(surface.intensity, x, y, z);
      this.envBounceSurface.visible = true;
    } else {
      this.envBounceSurface.intensity = 0;
      this.envBounceSurface.visible = false;
    }
    const backdrop = channels.backdrop;
    if (backdrop) {
      const x = ENV_BOUNCE.backdropX;
      const y = ENV_BOUNCE.backdropY;
      const z = ENV_BOUNCE.backdropZ;
      this.envBounceBackdrop.position.set(x, y, z);
      this.envBounceBackdrop.color.setRGB(backdrop.r, backdrop.g, backdrop.b, THREE.LinearSRGBColorSpace);
      this.envBounceBackdrop.intensity = bounceLightIntensity(backdrop.intensity, x, y, z);
      this.envBounceBackdrop.visible = true;
    } else {
      this.envBounceBackdrop.intensity = 0;
      this.envBounceBackdrop.visible = false;
    }
  }

  /** Освобождает геометрию окружения выбранного вида (материалы живут в библиотеке). */
  private disposeBackdropMesh(): void {
    if (!this.backdropMesh) return;
    this.envGroup.remove(this.backdropMesh);
    this.backdropMesh.geometry.dispose();
    this.backdropMesh = null;
    this.backdropKey = null;
  }

  private disposeSurfaceMesh(): void {
    if (!this.surfaceMesh) return;
    this.envGroup.remove(this.surfaceMesh);
    this.surfaceMesh.geometry.dispose();
    this.surfaceMesh = null;
    this.surfaceKey = null;
  }

  /**
   * Синхронизирует окружение с состоянием: строит/переиспользует циклораму и
   * поверхность только при смене варианта, модели или seatY. Смена цвета,
   * яркости/цвета ламп и анимация геометрию и карты не пересоздают.
   */
  private applyEnvironment(): void {
    const state = this.state;
    const entry = this.activeEntry;
    const hasSurface = state.surface !== null && entry !== null;

    // Фон: пол циклорамы строится только при выбранной поверхности (постамент
    // стоит на полу; без поверхности фон — бесконечная стена, модель не парит).
    if (state.backdrop) {
      const id: BackdropId = state.backdrop.id;
      const key = `${id}:${hasSurface ? 'floor' : 'wall'}`;
      if (!this.backdropMesh || this.backdropKey !== key) {
        this.disposeBackdropMesh();
        const info = getBackdrop(id);
        const material = this.envMaterials.acquire('backdrop', info.material, 'default', state.backdrop.color);
        const geometry = createCycloramaGeometry(id, hasSurface);
        const mesh = new THREE.Mesh(geometry, material);
        mesh.name = `Backdrop:${id}`;
        mesh.castShadow = false;
        mesh.receiveShadow = true;
        mesh.frustumCulled = false;
        mesh.renderOrder = -2;
        this.envGroup.add(mesh);
        this.backdropMesh = mesh;
        this.backdropKey = key;
      } else {
        // Тот же вариант: обновляем только цвет (и sheenColor), без needsUpdate.
        const info = getBackdrop(id);
        this.envMaterials.acquire('backdrop', info.material, 'default', state.backdrop.color);
      }
    } else {
      this.disposeBackdropMesh();
      this.envMaterials.releaseSlot('backdrop');
    }

    // Поверхность: зависит от seatY и габарита активной модели.
    if (hasSurface && state.surface && entry) {
      const id: SurfaceId = state.surface.id;
      const info = getSurface(id);
      const bounds = this.boundsOf(entry.restBounds);
      const seatY = bounds.minY;
      const apronZ = info.kind === 'plane' ? surfaceApronZ(bounds) : 0;
      const key = `${id}:${seatY.toFixed(4)}:${apronZ.toFixed(4)}`;
      const variant = this.surfaceVariant(id);
      if (!this.surfaceMesh || this.surfaceKey !== key) {
        this.disposeSurfaceMesh();
        const material = this.envMaterials.acquire('surface', info.material, variant, state.surface.color);
        const geometry = createSurfaceGeometry(id, seatY, bounds);
        const mesh = new THREE.Mesh(geometry, material);
        mesh.name = `Surface:${id}`;
        mesh.castShadow = false;
        mesh.receiveShadow = true;
        mesh.frustumCulled = false;
        mesh.renderOrder = -1;
        this.envGroup.add(mesh);
        this.surfaceMesh = mesh;
        this.surfaceKey = key;
      } else {
        this.envMaterials.acquire('surface', info.material, variant, state.surface.color);
      }
    } else {
      this.disposeSurfaceMesh();
      this.envMaterials.releaseSlot('surface');
    }
  }

  /**
   * Переносит шарики-маркеры туда, где сейчас источники: ключ, вторая и третья
   * лампы — на своём направлении от центра, рефлекс — по тому же правилу, что
   * applyBounce (азимут ключа + смещение, высота рефлекса). Погашенные лампы
   * своих маркеров не показывают; без второй/третьей лампы их шарики скрыты.
   */
  private updateLampMarkers(): void {
    const markers = lampMarkers(this.state, LOOK);
    const present = new Set<LampMarkerKind>();
    for (const marker of markers) {
      present.add(marker.kind);
      const mesh = this.lampMarkerMeshes[marker.kind];
      mesh.visible = marker.visible;
      mesh.position.set(marker.position.x, marker.position.y, marker.position.z);
      mesh.material.color.setHex(marker.colorHex);
    }
    for (const kind of ['key', 'second', 'third', 'bounce'] as const) {
      if (!present.has(kind)) this.lampMarkerMeshes[kind].visible = false;
    }
  }

  /**
   * Включает или выключает показ маркеров источников света, не меняя ни
   * состояние сцены, ни сам свет. Так «Для рисования» остаётся чистой
   * картинкой без учебных aids; при выходе маркеры возвращаются.
   */
  setStudyAidsVisible(visible: boolean): void {
    const next = visible === true;
    if (this.studyAidsVisible === next) return;
    this.studyAidsVisible = next;
    if (this.silhouetteActive()) {
      if (!this.analysis.mirrored) this.releaseAnalysisTargets();
      else this.releaseAnalysisBlurTargets();
    }
    this.syncLampMarkersVisibility();
    this.requestRender();
  }

  /**
   * Отражённый свет (рефлекс). Стоит с противоположной от ключевой лампы стороны,
   * ниже уровня глаз, не отбрасывает теней и включается только при включённом
   * ключе. Его яркость и цвет следуют за ключевой лампой: погасили ключ — погас и
   * рефлекс; двигаем лампу — рефлекс остаётся на противоположной теневой стороне.
   */
  private applyBounce(): void {
    const primary = getLamp(this.state, 'primary');
    const on = primary !== null && primary.enabled && primary.intensity > 0;
    this.bounce.visible = on;
    if (!on || !primary) {
      this.bounce.intensity = 0;
      return;
    }
    const optics = resolveLampOptics(primary.type, primary.modifier);
    const azimuth = ((this.state.azimuth + LOOK.bounceAzimuthOffsetDeg) % 360 + 360) % 360;
    const position = lightPosition(azimuth, LOOK.bounceElevationDeg, LIGHT_RADIUS);
    this.bounce.position.set(position.x, position.y, position.z);
    this.bounce.color.setHex(resolveLightColorHex(primary.color));
    // Рефлекс следует за фактической силой ключа, включая множитель оптики
    // (для пары window/none множитель равен 1 — прежний вид не меняется).
    this.bounce.intensity =
      LOOK.spotIntensity * LOOK.bounceFactor * (primary.intensity / 100) * optics.intensityFactor;
  }

  /**
   * Освобождает GPU-карты теней прожектора и сбрасывает ссылки в null (#11).
   * При повторном включении/добавлении лампы `hasMissingShadowMap` увидит
   * `shadow.map === null`, выставит `shadowMap.needsUpdate = true`, и Three.js
   * автоматически пересоздаст карту теней.
   */
  private disposeShadowMap(spot: THREE.SpotLight): void {
    if (spot.shadow.map) {
      spot.shadow.map.depthTexture?.dispose();
      spot.shadow.map.depthTexture = null;
      spot.shadow.map.dispose();
      spot.shadow.map = null;
    }
    if (spot.shadow.mapPass) {
      spot.shadow.mapPass.depthTexture?.dispose();
      spot.shadow.mapPass.depthTexture = null;
      spot.shadow.mapPass.dispose();
      spot.shadow.mapPass = null;
    }
  }

  /** Гасит прожектор, освобождает его карту теней и выключает мягкое заполнение. */
  private disableLamp(spot: THREE.SpotLight, diffusion: THREE.RectAreaLight): void {
    spot.visible = false;
    spot.castShadow = false;
    this.disposeShadowMap(spot);
    diffusion.visible = false;
    diffusion.intensity = 0;
  }

  /**
   * Применяет полные настройки лампы: характер типа и насадки, цвет, яркость и
   * положение. Мягкие насадки добавляют диффузное заполнение от того же
   * источника; жёсткая тарелка оставляет только сфокусированный прожектор.
   */
  private applyLamp(spot: THREE.SpotLight, lamp: LampState, diffusion: THREE.RectAreaLight): void {
    const on = lamp.enabled && lamp.intensity > 0;
    spot.visible = on;
    spot.castShadow = on;
    if (!on) this.disposeShadowMap(spot);
    const optics = resolveLampOptics(lamp.type, lamp.modifier);
    const colorHex = resolveLightColorHex(lamp.color);
    const basePower = LOOK.spotIntensity * (lamp.intensity / 100);
    spot.angle = optics.angleRad;
    spot.penumbra = optics.penumbra;
    spot.shadow.radius = optics.shadowRadius;
    spot.color.setHex(colorHex);
    spot.intensity = basePower * optics.intensityFactor;
    const position = lightPosition(lamp.azimuth, lamp.elevation, LIGHT_RADIUS);
    spot.position.set(position.x, position.y, position.z);
    spot.target.position.set(0, 0, 0);
    spot.target.updateMatrixWorld();
    const hasDiffusion = on && optics.diffusionFactor > 0 && optics.diffusionSize > 0;
    diffusion.visible = hasDiffusion;
    diffusion.intensity = hasDiffusion
      ? LOOK.diffusionPanelIntensity * (lamp.intensity / 100) * optics.diffusionFactor
      : 0;
    diffusion.width = hasDiffusion ? optics.diffusionSize : 1;
    diffusion.height = hasDiffusion ? optics.diffusionSize : 1;
    diffusion.color.setHex(colorHex);
    diffusion.position.copy(spot.position);
    diffusion.lookAt(0, 0, 0);
  }

  private updateCamera(): void {
    const frame = computeFrame(
      this.width,
      this.height,
      this.state.zoom,
      this.topReserve,
      this.state.panX,
      this.state.panY,
    );
    this.frameCenterX = frame.centerX;
    this.camera.fov = frame.fovDeg;
    this.camera.aspect = this.width / this.height;
    this.camera.clearViewOffset();
    this.camera.position.set(frame.cameraX, frame.cameraY, frame.cameraZ);
    this.camera.lookAt(frame.cameraX, frame.cameraY, 0);
    this.camera.updateMatrixWorld();
  }

  /**
   * Возвращает камеру для экранного прохода (#16): в незеркальном режиме или в
   * нижней раскладке (`centerX === width / 2`) — базовую `this.camera`, а в
   * боковой раскладке при «Зеркале» — ту же точку съёмки со сдвигом фрустума
   * `setViewOffset(width, height, 2 * centerX - width, 0, width, height)`, чтобы
   * после `uv.x = 1 - vUv.x` кадр точно отражался относительно `centerX` без
   * увода модели под правую панель и без зажима правого края холста.
   */
  private screenCameraForPass(mirrored: boolean): THREE.PerspectiveCamera {
    if (!mirrored) return this.camera;
    const offsetX = mirrorScreenViewOffsetX(this.width, this.frameCenterX);
    if (Math.abs(offsetX) <= 1e-6) return this.camera;
    this.mirroredScreenCamera.fov = this.camera.fov;
    this.mirroredScreenCamera.aspect = this.camera.aspect;
    this.mirroredScreenCamera.near = this.camera.near;
    this.mirroredScreenCamera.far = this.camera.far;
    this.mirroredScreenCamera.position.copy(this.camera.position);
    this.mirroredScreenCamera.quaternion.copy(this.camera.quaternion);
    this.mirroredScreenCamera.setViewOffset(
      this.width,
      this.height,
      offsetX,
      0,
      this.width,
      this.height,
    );
    this.mirroredScreenCamera.updateMatrixWorld();
    return this.mirroredScreenCamera;
  }

  /** Текущий экранный проход: силуэт (с учётом зеркала), анализ или прямой lit-кадр. */
  private resolveScreenPass(): { kind: PhotoRenderPassKind; mirrored: boolean } {
    if (this.silhouetteActive()) {
      return { kind: 'silhouette', mirrored: this.analysis.mirrored };
    }
    if (!this.analysisActive) {
      return { kind: 'lit', mirrored: false };
    }
    return { kind: 'analysis', mirrored: this.analysis.mirrored };
  }

  private readonly handleResize = (): void => {
    this.resize();
  };

  private resize(force = false): void {
    if (this.disposed || this.contextLost) return;
    const cssWidth = Math.max(1, Math.round(this.canvas.clientWidth || window.innerWidth || 1));
    const cssHeight = Math.max(1, Math.round(this.canvas.clientHeight || window.innerHeight || 1));
    const dpr = Math.min(Math.max(window.devicePixelRatio || 1, 1), this.quality.pixelRatioCap);
    if (!force && cssWidth === this.width && cssHeight === this.height && dpr === this.pixelRatio) return;

    this.width = cssWidth;
    this.height = cssHeight;
    this.pixelRatio = dpr;
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(cssWidth, cssHeight, false);
    this.updateCamera();
    if (!force) this.requestRender();
  }

  private requestRender(): void {
    if (this.disposed || this.contextLost || this.rafId !== null) return;
    this.rafId = requestAnimationFrame(() => {
      this.rafId = null;
      if (!this.renderNow()) return;
      if (!this.announcedReady) {
        this.announcedReady = true;
        this.callbacks.onReady();
      }
    });
  }

  /**
   * Временно снимает dithering со всех материалов сцены, у которых он включён
   * (гипс, материалы фона и поверхности, возможные оригинальные материалы).
   * Программы three кэшируют по признаку dithering, поэтому после первой
   * смены доступны обе; при возврате к прямому пути dithering возвращается.
   */
  private suppressSceneDithering(): void {
    this.scene.traverse((object) => {
      const mesh = object as THREE.Mesh;
      if (mesh.isMesh !== true) return;
      const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      for (const material of materials) {
        if (!material || !material.dithering || this.suppressedDithering.has(material)) continue;
        this.suppressedDithering.set(material, true);
        material.dithering = false;
        material.needsUpdate = true;
      }
    });
  }

  /** Возвращает материалам исходный dithering (после анализа или перед прямым кадром). */
  private restoreSceneDithering(): void {
    for (const [material, original] of this.suppressedDithering) {
      if (material.dithering !== original) {
        material.dithering = original;
        material.needsUpdate = true;
      }
    }
    this.suppressedDithering.clear();
  }

  /** Снимает текущее состояние сцены, определяющее содержимое карт теней. */
  private captureShadowSnapshot(): ShadowSceneSnapshot {
    return {
      subjectRevision: this.subjectRevision,
      pose: {
        positionX: this.pivot.position.x,
        positionY: this.pivot.position.y,
        positionZ: this.pivot.position.z,
        rotationX: this.pivot.rotation.x,
        rotationY: this.pivot.rotation.y,
        rotationZ: this.pivot.rotation.z,
      },
      lamps: [
        snapshotSpotLightShadow(this.spot),
        snapshotSpotLightShadow(this.secondSpot),
        snapshotSpotLightShadow(this.thirdSpot),
      ],
      environment: {
        visible: this.envGroup.visible,
        backdropCastsShadow: Boolean(this.backdropMesh?.visible && this.backdropMesh.castShadow),
        backdropKey: this.backdropKey,
        surfaceCastsShadow: Boolean(this.surfaceMesh?.visible && this.surfaceMesh.castShadow),
        surfaceKey: this.surfaceKey,
      },
    };
  }

  /**
   * Выполняет освещённый 3D-проход сцены, обновляя карты теней только при
   * изменении теневой сигнатуры или отсутствии shadow.map у активной лампы.
   * Сигнатура фиксируется только после успешного `renderer.render(...)`,
   * поэтому силуэт и ошибки рендера не «теряют» отложенное обновление теней.
   */
  private renderLitScene(camera: THREE.Camera, target: THREE.WebGLRenderTarget | null): void {
    const snapshot = this.captureShadowSnapshot();
    const decision = evaluateShadowUpdate(
      this.lastShadowSignature,
      snapshot,
      hasMissingShadowMap(this.shadowSpots),
    );
    this.renderer.shadowMap.needsUpdate = decision.needsUpdate;
    try {
      this.renderer.setRenderTarget(target);
      this.renderer.render(this.scene, camera);
      this.lastShadowSignature = decision.signature;
    } finally {
      this.renderer.shadowMap.needsUpdate = false;
    }
  }

  /** Сжимает рендер-мишень до 1×1, немедленно освобождая её GPU-буферы (`setSize` вызывает `dispose`). */
  private shrinkRenderTarget(target: THREE.WebGLRenderTarget): void {
    if (target.width !== 1 || target.height !== 1) {
      target.setSize(1, 1);
    }
  }

  /** Освобождает неиспользуемые ступени каскада 2×2 начиная с `fromLevel` (#11). */
  private releaseUnusedAnalysisDownTargets(fromLevel = 0): void {
    const start = Math.max(0, fromLevel);
    for (let i = start; i < this.analysisDownTargets.length; i += 1) {
      this.shrinkRenderTarget(this.analysisDownTargets[i]!);
    }
    if (start === 0) {
      this.analysisDownsampleMaterial.uniforms.uTexture.value = null;
    }
  }

  /** Освобождает мишени размытия «Прищура» и весь каскад уменьшения 2×2 (#11). */
  private releaseAnalysisBlurTargets(): void {
    this.shrinkRenderTarget(this.analysisBlurA);
    this.shrinkRenderTarget(this.analysisBlurB);
    this.analysisBlurMaterial.uniforms.uTexture.value = null;
    this.releaseUnusedAnalysisDownTargets(0);
  }

  /** Освобождает все 9 рендер-мишеней цепочки «Анализа» (сжимает до 1×1) (#11). */
  private releaseAnalysisTargets(): void {
    this.shrinkRenderTarget(this.analysisSceneTarget);
    this.releaseAnalysisBlurTargets();
    this.analysisFinalMaterial.uniforms.uTexture.value = null;
    this.analysisFinalMaterial.uniforms.uAlphaTexture.value = null;
  }

  /**
   * Рисует выбранный проход сцены в текущий буфер рендерера: прямой lit-кадр,
   * цепочку «Анализа» или матовый силуэт (прямой либо отражённый по зеркалу).
   */
  private renderPassToCanvas(
    camera: THREE.Camera,
    pass: { kind: PhotoRenderPassKind; mirrored: boolean },
  ): void {
    if (pass.kind === 'silhouette') {
      this.renderSilhouetteToCanvas(camera, pass.mirrored);
      return;
    }
    if (pass.kind === 'lit') {
      this.restoreSceneDithering();
      this.releaseAnalysisTargets();
      this.renderLitScene(camera, null);
      return;
    }
    this.renderAnalysisToCanvas(camera, pass.mirrored);
  }

  /**
   * Режим силуэта (F-05, #18): модель рисуется одним матовым тёмным материалом
   * через scene.overrideMaterial, без света и бликов. Окружение, фон,
   * поверхность и маркеры на проход скрываются и безусловно возвращаются в
   * finally — даже если рендер бросит исключение. Без зеркала кадр идёт
   * напрямую в холст со сжатыми 1×1 мишенями анализа; с зеркалом — через
   * `analysisSceneTarget` и сырой проход `uMode = 3` (только linear→sRGB без
   * tone mapping и дизеринга, чтобы цвет `#23272c` совпал с прямым путём).
   */
  private renderSilhouetteToCanvas(camera: THREE.Camera, mirrored = false): void {
    const environmentWasVisible = this.envGroup.visible;
    const markersWereVisible = this.lampMarkersGroup.visible;
    const previousOverride = this.scene.overrideMaterial;
    if (!mirrored) {
      this.releaseAnalysisTargets();
      try {
        this.envGroup.visible = false;
        this.lampMarkersGroup.visible = false;
        this.scene.overrideMaterial = this.silhouetteMaterial;
        // Силуэт не использует тени и не обновляет lastShadowSignature, чтобы
        // любые сдвиги модели/ламп в силуэте применились при возврате в lit-режим.
        this.renderer.shadowMap.needsUpdate = false;
        this.renderer.setRenderTarget(null);
        this.renderer.render(this.scene, camera);
      } finally {
        this.scene.overrideMaterial = previousOverride;
        this.envGroup.visible = environmentWasVisible;
        this.lampMarkersGroup.visible = markersWereVisible;
      }
      return;
    }

    const size = this.renderer.getDrawingBufferSize(this.analysisDrawingSize);
    const target = fitAnalysisTargetSize(size.x, size.y, {
      profile: this.analysisTargetProfile,
      quality: this.quality,
    });
    if (this.analysisSceneTarget.width !== target.width || this.analysisSceneTarget.height !== target.height) {
      this.analysisSceneTarget.setSize(target.width, target.height);
    }
    // В отражённом силуэте размытие «Прищура» не участвует: blur/down мишени 1×1 (#11, #18).
    this.releaseAnalysisBlurTargets();
    try {
      this.envGroup.visible = false;
      this.lampMarkersGroup.visible = false;
      this.scene.overrideMaterial = this.silhouetteMaterial;
      // Силуэт не использует тени и не обновляет lastShadowSignature.
      this.renderer.shadowMap.needsUpdate = false;
      this.renderer.setRenderTarget(this.analysisSceneTarget);
      this.renderer.render(this.scene, camera);
    } finally {
      this.scene.overrideMaterial = previousOverride;
      this.envGroup.visible = environmentWasVisible;
      this.lampMarkersGroup.visible = markersWereVisible;
      this.renderer.setRenderTarget(null);
    }

    const finalUniforms = this.analysisFinalMaterial.uniforms;
    finalUniforms.uTexture.value = this.analysisSceneTarget.texture;
    finalUniforms.uAlphaTexture.value = this.analysisSceneTarget.texture;
    finalUniforms.uToneMappingExposure.value = LOOK.exposure;
    finalUniforms.uThreshold.value = 0.5;
    finalUniforms.uMode.value = ANALYSIS_FINAL_MODE_SILHOUETTE;
    finalUniforms.uLevels.value = 2;
    finalUniforms.uMirrored.value = 1;
    finalUniforms.uDithering.value = 0;
    this.analysisPostMesh.material = this.analysisFinalMaterial;
    this.renderer.setRenderTarget(null);
    this.renderer.render(this.analysisPostScene, this.analysisPostCamera);
  }

  private renderAnalysisToCanvas(camera: THREE.Camera, mirrored = this.analysis.mirrored): void {
    const size = this.renderer.getDrawingBufferSize(this.analysisDrawingSize);
    // D-08 / #11: пиксельный бюджет мишени с учётом MSAA и сенсорного профиля.
    // На очень больших буферах (4K DPR 2 с 4×MSAA) и на iPad при крупном экспорте
    // сцена анализа рендерится в мишень в рамках VRAM-бюджета и растягивается
    // финальным проходом; обычные экранные размеры и десктопный PNG 2360² не меняются.
    const target = fitAnalysisTargetSize(size.x, size.y, {
      profile: this.analysisTargetProfile,
      quality: this.quality,
    });
    const width = target.width;
    const height = target.height;
    const settings = this.analysis;

    // Шум материалов должен попасть в кадр ПОСЛЕ тонирования и sRGB, как в
    // прямом пути, а не в линейную мишень. Снимаем его здесь и повторяем
    // dithering() в финальном шейдере (gl_FragCoord совпадает с пикселем сцены).
    this.suppressSceneDithering();
    if (this.analysisSceneTarget.width !== width || this.analysisSceneTarget.height !== height) {
      this.analysisSceneTarget.setSize(width, height);
    }
    // D-03: в тональных режимах (Ч/Б и 2/3/5/7/9 тонов) выбранные фон и
    // поверхность не должны квантоваться вместе с моделью — кадр анализа
    // содержит только модель, а спокойный фон даёт CSS-градиент страницы.
    // «Оригинал» (в том числе с прищуром/зеркалом) по-прежнему видит окружение,
    // поэтому возврат к «Оригиналу» не меняет фон ни на пиксель.
    const hideEnvironment = settings.mode !== 'original';
    const environmentWasVisible = this.envGroup.visible;
    try {
      if (hideEnvironment) this.envGroup.visible = false;
      this.renderLitScene(camera, this.analysisSceneTarget);
    } finally {
      this.envGroup.visible = environmentWasVisible;
    }

    let source: THREE.Texture = this.analysisSceneTarget.texture;
    if (settings.squint > 0) {
      const sigmaFull = squintToSigma(settings.squint) * height;
      let divisor = 1;
      while (
        divisor < ANALYSIS_BLUR_MAX_DIVISOR &&
        sigmaFull / divisor > ANALYSIS_BLUR_MAX_SIGMA_PX
      ) {
        divisor *= 2;
      }
      const blurWidth = Math.max(1, Math.round(width / divisor));
      const blurHeight = Math.max(1, Math.round(height / divisor));
      const sigmaTarget = Math.max(sigmaFull / divisor, 0.0001);
      const radius = Math.min(
        ANALYSIS_BLUR_MAX_RADIUS,
        Math.max(1, Math.ceil(3 * sigmaTarget)),
      );
      // Сколько раз уменьшаем мишень вдвое (divisor — степень двойки).
      let levels = 0;
      for (let rest = divisor; rest > 1; rest /= 2) levels += 1;
      // Сразу освобождаем ступени каскада, которые при текущем прищуре не нужны (#11).
      this.releaseUnusedAnalysisDownTargets(levels);
      // Каскад 2×2: каждая ступень усредняет предыдущую мишень, поэтому к
      // размытию остаётся только честная гауссиана σTarget на уменьшенной сетке.
      // Раньше выборки на уменьшенной мишени шли с шагом в divisor исходных
      // пикселей, оставляя редкие «эхо» силуэта вдоль краёв.
      if (levels > 0) {
        this.analysisPostMesh.material = this.analysisDownsampleMaterial;
        const down = this.analysisDownsampleMaterial.uniforms;
        let sourceWidth = width;
        let sourceHeight = height;
        for (let step = 1; step <= levels; step += 1) {
          const target = this.analysisDownTargets[step - 1];
          const downWidth =
            step === levels ? blurWidth : Math.max(1, Math.round(width / 2 ** step));
          const downHeight =
            step === levels ? blurHeight : Math.max(1, Math.round(height / 2 ** step));
          if (target.width !== downWidth || target.height !== downHeight) {
            target.setSize(downWidth, downHeight);
          }
          down.uTexture.value = source;
          (down.uTexel.value as THREE.Vector2).set(1 / sourceWidth, 1 / sourceHeight);
          this.renderer.setRenderTarget(target);
          this.renderer.render(this.analysisPostScene, this.analysisPostCamera);
          source = target.texture;
          sourceWidth = downWidth;
          sourceHeight = downHeight;
        }
      }
      if (this.analysisBlurA.width !== blurWidth || this.analysisBlurA.height !== blurHeight) {
        this.analysisBlurA.setSize(blurWidth, blurHeight);
      }
      if (this.analysisBlurB.width !== blurWidth || this.analysisBlurB.height !== blurHeight) {
        this.analysisBlurB.setSize(blurWidth, blurHeight);
      }
      const uniforms = this.analysisBlurMaterial.uniforms;
      uniforms.uSigma.value = sigmaTarget;
      uniforms.uRadius.value = radius;
      this.analysisPostMesh.material = this.analysisBlurMaterial;

      // Горизонтальный проход: уменьшенная мишень (или сцена при divisor = 1) → A.
      uniforms.uTexture.value = source;
      (uniforms.uStep.value as THREE.Vector2).set(1 / blurWidth, 0);
      this.renderer.setRenderTarget(this.analysisBlurA);
      this.renderer.render(this.analysisPostScene, this.analysisPostCamera);
      // Вертикальный проход: мишень A → мишень B.
      uniforms.uTexture.value = this.analysisBlurA.texture;
      (uniforms.uStep.value as THREE.Vector2).set(0, 1 / blurHeight);
      this.renderer.setRenderTarget(this.analysisBlurB);
      this.renderer.render(this.analysisPostScene, this.analysisPostCamera);

      source = this.analysisBlurB.texture;
    } else {
      // Без прищура blur- и downsample-мишени не нужны: сжимаем до 1×1 (#11).
      this.releaseAnalysisBlurTargets();
    }

    const finalUniforms = this.analysisFinalMaterial.uniforms;
    finalUniforms.uTexture.value = source;
    finalUniforms.uAlphaTexture.value = this.analysisSceneTarget.texture;
    finalUniforms.uToneMappingExposure.value = LOOK.exposure;
    finalUniforms.uThreshold.value = settings.threshold / 100;
    finalUniforms.uMode.value = settings.mode === 'original' ? 0 : settings.mode === 'bw' ? 1 : 2;
    finalUniforms.uLevels.value = analysisTones(settings.mode) ?? 2;
    finalUniforms.uMirrored.value = mirrored ? 1 : 0;
    finalUniforms.uDithering.value = LOOK.dithering ? 1 : 0;
    this.analysisPostMesh.material = this.analysisFinalMaterial;
    this.renderer.setRenderTarget(null);
    this.renderer.render(this.analysisPostScene, this.analysisPostCamera);
  }

  /**
   * Рисует текущее состояние сцены прямо сейчас, не дожидаясь кадра
   * браузера. Нужен для снимка: холст WebGL сразу содержит ровно то, что
   * увидит художник, и его можно скопировать в PNG в том же жесте.
   * Возвращает false, пока ни одна модель ещё не готова или сцена закрыта.
   */
  renderNow(): boolean {
    if (this.disposed || this.contextLost || !this.activeSubject) return false;
    const screenPass = this.resolveScreenPass();
    this.renderPassToCanvas(this.screenCameraForPass(screenPass.mirrored), screenPass);
    return true;
  }

  /**
   * Пипетка (F-04): читает цвет готового кадра в точке холста (CSS-пиксели
   * от левого верхнего угла холста). Холст создан с preserveDrawingBuffer:
   * false, поэтому renderNow() и gl.readPixels выполняются синхронно в одной
   * задаче: после отрисовки буфер ещё цел, а новых мишеней не появляется.
   * Координата переводится в drawing buffer (DPR) и переворачивается по Y.
   * Возвращает распремультиплицированный sRGB 0–255 или null, если пиксель
   * прозрачный (alpha < 0.5) — тогда main.ts берёт цвет CSS-фона через
   * sampleStageBackground. В тональном режиме возвращается уже квантованный
   * цвет (то, что художник видит на экране).
   */
  sampleScreenColor(cssX: number, cssY: number): RgbColor | null {
    if (this.disposed || this.contextLost || !this.activeSubject) return null;
    if (!Number.isFinite(cssX) || !Number.isFinite(cssY)) return null;
    const cssWidth = this.width;
    const cssHeight = this.height;
    if (!(cssWidth > 0) || !(cssHeight > 0)) return null;
    if (cssX < 0 || cssY < 0 || cssX >= cssWidth || cssY >= cssHeight) return null;
    if (!this.renderNow()) return null;
    const size = this.renderer.getDrawingBufferSize(this.analysisDrawingSize);
    const bufferWidth = Math.max(1, Math.round(size.x));
    const bufferHeight = Math.max(1, Math.round(size.y));
    const px = Math.min(bufferWidth - 1, Math.max(0, Math.floor((cssX * bufferWidth) / cssWidth)));
    const pyTop = Math.min(bufferHeight - 1, Math.max(0, Math.floor((cssY * bufferHeight) / cssHeight)));
    const gl = this.renderer.getContext();
    this.sampledPixel.fill(0);
    gl.readPixels(px, bufferHeight - 1 - pyTop, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, this.sampledPixel);
    const alpha = this.sampledPixel[3] / 255;
    if (!(alpha >= 0.5)) return null;
    return normalizeRgb(
      this.sampledPixel[0] / alpha,
      this.sampledPixel[1] / alpha,
      this.sampledPixel[2] / alpha,
    );
  }

  /**
   * Готовит снимок «В Фото» ровно из той камеры, что смотрит на экран.
   *
   * Камера экрана клонируется (fov, aspect, позиция с учётом pan и zoom — из
   * updateCamera), а setViewOffset(this.width, this.height, crop.x, crop.y,
   * crop.width, crop.height) вырезает из её кадра прямоугольник crop в
   * CSS-пикселях окна — тот же, что рамка композиции на экране. Отдельного
   * центрирования модели и другой перспективы нет: каждый пиксель PNG — луч
   * экранного кадра внутри crop. Рендер идёт в буфер width×height физических
   * пикселей; после него экранный холст и камера возвращаются как были и
   * перерисовываются в том же синхронном вызове, поэтому меню «Поделиться»
   * открывается в жесте нажатия, а художник не видит промежуточного кадра.
   *
   * tone управляет только проходом анализа (композиция и силуэт — как на экране):
   *  - 'auto' — как на экране: активен ли анализ сейчас;
   *  - 'on'   — применить текущие настройки state.analysis; если художник
   *             в «Оригинале» (анализ неактивен), пайплайн даёт тот же кадр,
   *             что и 'off', — отдельного «включённого тона» без настроек
   *             анализа не существует;
   *  - 'off'  — оригинал: прямой проход без анализа.
   *
   * Ничего в состоянии сцены, истории или localStorage метод не меняет.
   */
  renderPhoto(
    width: number,
    height: number,
    crop: Rect,
    tone: PhotoTone = 'auto',
  ): HTMLCanvasElement {
    if (this.contextLost) {
      throw new Error('Контекст WebGL временно недоступен');
    }
    // Пока грузится другая выбранная модель, activeSubject — ещё прежняя: снимок
    // по ней молча экспортировал бы не то, что выбрал художник. Ждём готовности.
    if (
      this.disposed ||
      !this.activeSubject ||
      (this.requestedSubject !== null && this.requestedSubject !== this.activeSubject)
    ) {
      throw new Error('Сцена ещё не готова');
    }
    if (!(width > 0) || !(height > 0) || !Number.isFinite(width) || !Number.isFinite(height)) {
      throw new Error('Неверный размер снимка');
    }
    const w = Math.round(width);
    const h = Math.round(height);
    if (!(w >= 1) || !(h >= 1)) throw new Error('Неверный размер снимка');
    // Рамка композиции на экране посчитана по текущим clientWidth/clientHeight.
    // Синхронизируем с ними камеру, чтобы снимок не отстал на кадр ресайза.
    this.resize();
    const epsilon = 1e-4;
    const validCrop =
      crop !== null &&
      typeof crop === 'object' &&
      Number.isFinite(crop.x) &&
      Number.isFinite(crop.y) &&
      Number.isFinite(crop.width) &&
      Number.isFinite(crop.height) &&
      crop.width > 0 &&
      crop.height > 0 &&
      crop.x >= -epsilon &&
      crop.y >= -epsilon &&
      crop.x + crop.width <= this.width + epsilon &&
      crop.y + crop.height <= this.height + epsilon;
    if (!validCrop) throw new Error('Неверная область снимка');

    const pass = resolvePhotoRenderPass({
      silhouetteActive: this.silhouetteActive(),
      analysisActive: isAnalysisActive(this.analysis),
      mirrored: this.analysis.mirrored,
      tone,
    });

    // Камера снимка — клон экранной: та же позиция, fov, aspect и pan. View
    // offset вырезает область crop из полного кадра (при «Зеркале» — симметрично
    // относительно оси свободной области centerX, чтобы после uv.x = 1 - vUv.x
    // каждый пиксель PNG совпадал с экраном луч-в-луч, #16).
    const photoCamera = this.camera.clone() as THREE.PerspectiveCamera;
    const viewOffsetX = pass.mirrored
      ? mirrorCropViewOffsetX(this.frameCenterX, crop.x, crop.width)
      : crop.x;
    photoCamera.setViewOffset(this.width, this.height, viewOffsetX, crop.y, crop.width, crop.height);
    photoCamera.updateProjectionMatrix();
    photoCamera.updateMatrixWorld();

    const snapshot = document.createElement('canvas');
    snapshot.width = w;
    snapshot.height = h;
    // Снимок «В Фото» — только модель и свет: учебные маркеры источников в
    // него не попадают. Прячем группу на время рендера и возвращаем как было
    // перед перерисовкой экранного кадра.
    const markersWereVisible = this.lampMarkersGroup.visible;
    this.lampMarkersGroup.visible = false;
    try {
      this.renderer.setPixelRatio(1);
      this.renderer.setSize(w, h, false);
      // Приоритет прохода задаётся resolvePhotoRenderPass (#18): в силуэте
      // «Чистый» и «Учебный» сохраняют силуэт (с зеркалом), а «С тоном»
      // временно снимает текущий анализ или светотень без силуэта.
      this.renderPassToCanvas(photoCamera, pass);
      const context = snapshot.getContext('2d');
      if (!context) throw new Error('Браузер не дал скопировать снимок');
      // Прозрачный кадр WebGL копируем как есть; фон добавит сборка PNG.
      context.drawImage(this.renderer.domElement, 0, 0);
    } finally {
      // Возвращаем экранный холст и камеру в исходное состояние при любом
      // исходе. Крупные фото-мишени либо сжимаются до 1×1, либо возвращаются к
      // экранному размеру при перерисовке кадра (#11, #18).
      this.lampMarkersGroup.visible = markersWereVisible;
      this.renderer.setPixelRatio(this.pixelRatio);
      this.renderer.setSize(this.width, this.height, false);
      this.updateCamera();
      const screenPass = this.resolveScreenPass();
      if (screenPass.kind === 'lit' || (screenPass.kind === 'silhouette' && !screenPass.mirrored)) {
        this.releaseAnalysisTargets();
      } else if (screenPass.kind === 'silhouette' || this.analysis.squint <= 0) {
        this.releaseAnalysisBlurTargets();
      }
      try {
        // Экранный кадр тоже перерисовывается через активную цепочку: иначе после
        // «В Фото» на холсте остался бы необработанный или чужой проход.
        this.renderPassToCanvas(this.screenCameraForPass(screenPass.mirrored), screenPass);
      } catch (error) {
        this.releaseAnalysisTargets();
        throw error;
      }
    }
    return snapshot;
  }

  /** Холст WebGL с текущим кадром — только для проверок, без элементов интерфейса. */
  get drawingCanvas(): HTMLCanvasElement {
    return this.renderer.domElement;
  }

  /** Помечает материал и все его текстуры для повторной загрузки на GPU после context restore. */
  private invalidateMaterialAndTextures(material: THREE.Material): void {
    material.needsUpdate = true;
    for (const value of Object.values(material)) {
      if (value && (value as THREE.Texture).isTexture === true) {
        (value as THREE.Texture).needsUpdate = true;
      }
    }
  }

  private readonly handleContextLost = (event: Event): void => {
    // Без preventDefault браузер не попытается восстановить контекст (#12).
    event.preventDefault();
    if (this.disposed) return;
    const wasLost = this.contextLost;
    this.contextLost = true;
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.lastShadowSignature = null;
    if (!wasLost) this.callbacks.onContextLost?.();
  };

  /**
   * Полностью восстанавливает GPU-ресурсы сцены после `webglcontextrestored` (#12):
   * переинициализирует LTC-текстуры RectAreaLight, PMREM/RoomEnvironment,
   * 9 мишеней «Анализа» (с повторной проверкой RGBA16F MSAA), карты теней,
   * процедурные карты окружения, материалы/текстуры активной модели и рисует
   * свежий кадр с сохранённым состоянием сцены.
   */
  private readonly handleContextRestored = (): void => {
    if (this.disposed) return;
    try {
      const gl = this.renderer.getContext() as WebGL2RenderingContext | null;
      if (!gl || (typeof gl.isContextLost === 'function' && gl.isContextLost())) {
        throw new Error('WebGL-контекст остался потерянным после восстановления');
      }
      this.contextLost = false;
      RectAreaLightUniformsLib.init();
      this.configureRendererState();

      this.scene.environment = null;
      this.environmentTarget.dispose();
      this.environmentTarget = this.createEnvironmentTarget();

      this.disposeAnalysisTargets();
      this.analysisTargetProfile = probeAnalysisTargetProfile(gl, this.quality);
      const analysisTargets = this.createAnalysisTargets(this.analysisTargetProfile);
      this.analysisSceneTarget = analysisTargets.sceneTarget;
      this.analysisBlurA = analysisTargets.blurA;
      this.analysisBlurB = analysisTargets.blurB;
      this.analysisDownTargets.push(...analysisTargets.downTargets);

      for (const spot of this.shadowSpots) {
        this.disposeShadowMap(spot);
      }
      this.lastShadowSignature = null;

      this.envMaterials.invalidateGpuTextures();
      if (this.activeEntry) {
        const seenMaterials = new Set<THREE.Material>();
        this.activeEntry.group.traverse((object) => {
          const mesh = object as THREE.Mesh;
          if (mesh.isMesh !== true) return;
          const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
          for (const material of materials) {
            if (!material || seenMaterials.has(material)) continue;
            seenMaterials.add(material);
            this.invalidateMaterialAndTextures(material);
          }
        });
      }
      this.plaster.needsUpdate = true;
      this.silhouetteMaterial.needsUpdate = true;
      this.analysisDownsampleMaterial.needsUpdate = true;
      this.analysisBlurMaterial.needsUpdate = true;
      this.analysisFinalMaterial.needsUpdate = true;
      for (const mesh of Object.values(this.lampMarkerMeshes)) {
        mesh.material.needsUpdate = true;
      }

      this.resize(true);
      this.applyLightAndPose();
      this.applyEnvironment();
      this.updateCamera();
      if (this.activeSubject) {
        this.renderNow();
        if (!this.announcedReady) {
          this.announcedReady = true;
          this.callbacks.onReady();
        }
      } else {
        this.requestRender();
      }
      this.callbacks.onContextRestored?.();
    } catch {
      this.contextLost = true;
      this.callbacks.onError('webgl');
    }
  };

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    this.contextLost = false;
    this.abortPendingLoads();
    this.requestedSubject = null;
    if (this.rafId !== null) cancelAnimationFrame(this.rafId);
    this.rafId = null;
    this.resizeObserver.disconnect();
    window.removeEventListener('resize', this.handleResize);
    this.canvas.removeEventListener('webglcontextlost', this.handleContextLost);
    this.canvas.removeEventListener('webglcontextrestored', this.handleContextRestored);
    this.disposeShadowMap(this.spot);
    this.disposeShadowMap(this.secondSpot);
    this.disposeShadowMap(this.thirdSpot);
    this.disposeBackdropMesh();
    this.disposeSurfaceMesh();
    this.scene.remove(this.envGroup, this.envBounceSurface, this.envBounceBackdrop);
    this.scene.remove(this.diffusionPrimary, this.diffusionSecond, this.diffusionThird);
    this.envBounceSurface.intensity = 0;
    this.envBounceBackdrop.intensity = 0;
    this.envBounceSurface.visible = false;
    this.envBounceBackdrop.visible = false;
    this.envMaterials.dispose();
    if (this.activeEntry) {
      this.pivot.remove(this.activeEntry.group);
      this.activeEntry.dispose();
    }
    this.activeSubject = null;
    this.activeEntry = null;
    this.lastShadowSignature = null;
    this.scene.remove(this.lampMarkersGroup);
    for (const mesh of Object.values(this.lampMarkerMeshes)) {
      mesh.geometry.dispose();
      mesh.material.dispose();
    }
    this.plaster.dispose();
    this.scene.environment = null;
    this.environmentTarget.dispose();
    this.disposeAnalysisTargets();
    this.analysisPostGeometry.dispose();
    this.analysisDownsampleMaterial.dispose();
    this.analysisBlurMaterial.dispose();
    this.analysisFinalMaterial.dispose();
    this.analysisPostScene.remove(this.analysisPostMesh);
    this.suppressedDithering.clear();
    this.silhouetteMaterial.dispose();
    this.renderer.dispose();
  }
}
