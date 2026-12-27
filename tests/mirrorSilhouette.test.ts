import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type * as ThreeNamespace from 'three';
import { DEFAULT_ANALYSIS, isAnalysisActive } from '../src/analysis';
import {
  DEFAULT_COMPOSITION,
  FRAME_INSET,
  fitFrameRect,
  formatColorSample,
  freeStageRect,
  sampleStageBackground,
} from '../src/composition';
import {
  computeFrame,
  layoutInfo,
  mirrorCropViewOffsetX,
  mirrorScreenViewOffsetX,
  mirrorScreenX,
  panViewByPixels,
  transformPinchView,
} from '../src/framing';
import {
  PHOTO_RATIOS,
  SILHOUETTE_BACKGROUND_COLOR,
  SILHOUETTE_BACKGROUND_RGB,
  photoFormatNoteText,
  photoTonalVariantAriaLabel,
  resolvePhotoRenderPass,
  resolvePickerBackgroundRgb,
  type PhotoTone,
} from '../src/photoExport';
import type { WebGL2AnalysisContext } from '../src/quality';
import { createDefaultState, type SceneState } from '../src/state';

interface RecordedRenderCall {
  sceneName: string;
  camera: ThreeNamespace.Camera;
  cameraView: { fullWidth: number; fullHeight: number; offsetX: number; offsetY: number; width: number; height: number } | null;
  cameraPosX: number;
  targetName: string | null;
  overrideMaterial: ThreeNamespace.Material | null;
  envVisible: boolean | null;
  finalMode: number | null;
  finalMirrored: number | null;
  finalDithering: number | null;
  shadowNeedsUpdate: boolean;
}

const mockHarness = vi.hoisted(() => ({
  renderCalls: [] as RecordedRenderCall[],
  shadowUpdateCalls: 0,
}));

vi.mock('three/examples/jsm/loaders/GLTFLoader.js', () => ({
  GLTFLoader: class MockGLTFLoader {
    parse(): void {}
  },
}));

vi.mock('three', async () => {
  const actual = await vi.importActual<typeof ThreeNamespace>('three');

  function createFakeGl(): WebGL2AnalysisContext & {
    MAX_SAMPLES: number;
    UNSIGNED_BYTE: number;
    readPixels: ReturnType<typeof vi.fn>;
  } {
    const RENDERBUFFER = 0x8d41;
    const RGBA16F = 0x881a;
    const SAMPLES = 0x80a9;
    const MAX_SAMPLES = 0x8d57;
    return {
      RENDERBUFFER,
      FRAMEBUFFER: 0x8d40,
      TEXTURE_2D: 0x0de1,
      RGBA: 0x1908,
      RGBA16F,
      HALF_FLOAT: 0x140b,
      DEPTH_COMPONENT24: 0x81a6,
      SAMPLES,
      MAX_SAMPLES,
      UNSIGNED_BYTE: 0x1401,
      COLOR_ATTACHMENT0: 0x8ce0,
      DEPTH_ATTACHMENT: 0x8d00,
      FRAMEBUFFER_COMPLETE: 0x8cd5,
      FRAMEBUFFER_BINDING: 0x8ca6,
      RENDERBUFFER_BINDING: 0x8ca7,
      TEXTURE_BINDING_2D: 0x8069,
      TEXTURE_MIN_FILTER: 0x2801,
      TEXTURE_MAG_FILTER: 0x2800,
      NEAREST: 0x2600,
      NO_ERROR: 0,
      getExtension: vi.fn((name: string) => (name === 'EXT_color_buffer_float' ? {} : null)),
      getParameter: vi.fn((pname: number) => (pname === MAX_SAMPLES ? 4 : null)),
      getInternalformatParameter: vi.fn((target: number, internalformat: number, pname: number) => {
        if (target === RENDERBUFFER && internalformat === RGBA16F && pname === SAMPLES) {
          return new Int32Array([4, 2]);
        }
        return null;
      }),
      getError: vi.fn(() => 0),
      createFramebuffer: vi.fn(() => ({})),
      bindFramebuffer: vi.fn(),
      deleteFramebuffer: vi.fn(),
      createRenderbuffer: vi.fn(() => ({})),
      bindRenderbuffer: vi.fn(),
      deleteRenderbuffer: vi.fn(),
      renderbufferStorage: vi.fn(),
      renderbufferStorageMultisample: vi.fn(),
      framebufferRenderbuffer: vi.fn(),
      createTexture: vi.fn(() => ({})),
      bindTexture: vi.fn(),
      deleteTexture: vi.fn(),
      texImage2D: vi.fn(),
      texParameteri: vi.fn(),
      framebufferTexture2D: vi.fn(),
      checkFramebufferStatus: vi.fn(() => 0x8cd5),
      readPixels: vi.fn(),
    };
  }

  class MockWebGLRenderer {
    readonly domElement: HTMLCanvasElement;
    readonly shadowMap = {
      enabled: false,
      autoUpdate: true,
      needsUpdate: false,
      type: 0,
    };
    readonly capabilities = {
      getMaxAnisotropy: () => 8,
    };
    outputColorSpace = '';
    toneMapping = 0;
    toneMappingExposure = 1;
    private width = 1;
    private height = 1;
    private pixelRatio = 1;
    private currentTarget: ThreeNamespace.WebGLRenderTarget | null = null;
    private readonly gl = createFakeGl();

    constructor(options: { canvas: HTMLCanvasElement }) {
      this.domElement = options.canvas;
    }

    getContext(): WebGL2RenderingContext {
      return this.gl as unknown as WebGL2RenderingContext;
    }

    setClearColor(): void {}

    setPixelRatio(dpr: number): void {
      this.pixelRatio = dpr;
    }

    setSize(w: number, h: number): void {
      this.width = w;
      this.height = h;
    }

    getDrawingBufferSize(target: ThreeNamespace.Vector2): ThreeNamespace.Vector2 {
      return target.set(Math.round(this.width * this.pixelRatio), Math.round(this.height * this.pixelRatio));
    }

    setRenderTarget(target: ThreeNamespace.WebGLRenderTarget | null): void {
      this.currentTarget = target;
    }

    getRenderTarget(): ThreeNamespace.WebGLRenderTarget | null {
      return this.currentTarget;
    }

    render(scene: ThreeNamespace.Scene, camera: ThreeNamespace.Camera): void {
      const persp = camera as ThreeNamespace.PerspectiveCamera;
      const view =
        persp.isPerspectiveCamera && persp.view && persp.view.enabled
          ? {
              fullWidth: persp.view.fullWidth,
              fullHeight: persp.view.fullHeight,
              offsetX: persp.view.offsetX,
              offsetY: persp.view.offsetY,
              width: persp.view.width,
              height: persp.view.height,
            }
          : null;
      const env = scene.getObjectByName('Environment');
      let finalMode: number | null = null;
      let finalMirrored: number | null = null;
      let finalDithering: number | null = null;
      if (scene.name === 'AnalysisPostScene') {
        const quad = scene.getObjectByName('AnalysisPostQuad') as ThreeNamespace.Mesh | undefined;
        const mat = quad?.material as ThreeNamespace.ShaderMaterial | undefined;
        if (mat?.name === 'AnalysisFinal') {
          finalMode = Number(mat.uniforms.uMode?.value);
          finalMirrored = Number(mat.uniforms.uMirrored?.value);
          finalDithering = Number(mat.uniforms.uDithering?.value);
        }
      }
      mockHarness.renderCalls.push({
        sceneName: scene.name || 'MainScene',
        camera,
        cameraView: view,
        cameraPosX: camera.position.x,
        targetName: this.currentTarget ? this.currentTarget.texture.name || 'target' : null,
        overrideMaterial: scene.overrideMaterial,
        envVisible: env ? env.visible : null,
        finalMode,
        finalMirrored,
        finalDithering,
        shadowNeedsUpdate: this.shadowMap.needsUpdate,
      });
      if (this.shadowMap.enabled && this.shadowMap.needsUpdate) {
        mockHarness.shadowUpdateCalls += 1;
        scene.traverse((obj) => {
          const spot = obj as ThreeNamespace.SpotLight;
          if (spot.isSpotLight && spot.visible && spot.castShadow && spot.shadow.map === null) {
            const map = new actual.WebGLRenderTarget(spot.shadow.mapSize.x, spot.shadow.mapSize.y);
            map.depthTexture = new actual.DepthTexture(spot.shadow.mapSize.x, spot.shadow.mapSize.y);
            spot.shadow.map = map;
          }
        });
      }
    }

    dispose(): void {}
  }

  class MockPMREMGenerator {
    fromScene(): ThreeNamespace.WebGLRenderTarget {
      return new actual.WebGLRenderTarget(1, 1);
    }
    dispose(): void {}
  }

  return {
    ...actual,
    WebGLRenderer: MockWebGLRenderer,
    PMREMGenerator: MockPMREMGenerator,
  };
});

import * as THREE from 'three';
import { StudioScene } from '../src/renderer';

interface StudioSceneInternals {
  camera: THREE.PerspectiveCamera;
  silhouetteMaterial: THREE.MeshBasicMaterial;
  analysisSceneTarget: THREE.WebGLRenderTarget;
  analysisBlurA: THREE.WebGLRenderTarget;
  analysisBlurB: THREE.WebGLRenderTarget;
  analysisDownTargets: THREE.WebGLRenderTarget[];
}

function internalsOf(scene: StudioScene): StudioSceneInternals {
  return scene as unknown as StudioSceneInternals;
}

function createFakeCanvas(width: number, height: number): HTMLCanvasElement {
  return {
    clientWidth: width,
    clientHeight: height,
    width,
    height,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    getContext: vi.fn(() => ({
      drawImage: vi.fn(),
    })),
  } as unknown as HTMLCanvasElement;
}

function setupScene(width: number, height: number) {
  const rafCallbacks: FrameRequestCallback[] = [];
  class FakeResizeObserver {
    observe = vi.fn();
    disconnect = vi.fn();
  }
  vi.stubGlobal('ResizeObserver', FakeResizeObserver);
  vi.stubGlobal('window', {
    innerWidth: width,
    innerHeight: height,
    devicePixelRatio: 1,
    matchMedia: () => ({ matches: false }),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  });
  vi.stubGlobal('navigator', {
    userAgent: 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/131.0.0.0',
    platform: 'Linux x86_64',
    maxTouchPoints: 0,
  });
  vi.stubGlobal('document', {
    createElement: vi.fn((tag: string) => (tag === 'canvas' ? createFakeCanvas(1, 1) : {})),
  });
  vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => {
    rafCallbacks.push(cb);
    return rafCallbacks.length;
  });
  vi.stubGlobal('cancelAnimationFrame', vi.fn());

  const canvas = createFakeCanvas(width, height);
  const scene = new StudioScene(canvas, { onReady: vi.fn(), onError: vi.fn() });
  const baseState: SceneState = { ...createDefaultState(), subject: 'cube' };
  scene.apply(baseState);
  while (rafCallbacks.length > 0) rafCallbacks.shift()!(0);
  mockHarness.renderCalls.length = 0;
  return { scene, internals: internalsOf(scene), baseState };
}

describe('#16: зеркало в боковой и нижней раскладках — проекция, кроп PNG и жесты', () => {
  const layouts: ReadonlyArray<{ label: string; width: number; height: number }> = [
    { label: 'iPad landscape (side)', width: 1180, height: 820 },
    { label: 'phone landscape (side)', width: 844, height: 390 },
    { label: 'desktop 1440×900 (side)', width: 1440, height: 900 },
    { label: 'iPad portrait (bottom)', width: 820, height: 1180 },
  ];

  it.each(layouts)('$label: предсдвинутый фрустум + uv.x = 1 − vUv.x точно отражает любой 3D-луч относительно centerX', ({ width, height }) => {
    const info = layoutInfo(width, height);
    for (const [zoom, panX, panY] of [
      [1, 0, 0],
      [1.45, 0.8, -0.5],
      [0.7, -1.2, 0.9],
    ] as const) {
      const frame = computeFrame(width, height, zoom, 0, panX, panY);
      expect(frame.centerX).toBeCloseTo((width - info.reserveRight) / 2, 10);

      const normalCam = new THREE.PerspectiveCamera(frame.fovDeg, width / height, 0.5, 220);
      normalCam.position.set(frame.cameraX, frame.cameraY, frame.cameraZ);
      normalCam.lookAt(frame.cameraX, frame.cameraY, 0);
      normalCam.updateMatrixWorld();
      normalCam.updateProjectionMatrix();

      const offsetX = mirrorScreenViewOffsetX(width, frame.centerX);
      expect(offsetX).toBeCloseTo(-info.reserveRight, 10);

      const mirroredCam = normalCam.clone();
      if (Math.abs(offsetX) > 1e-6) {
        mirroredCam.setViewOffset(width, height, offsetX, 0, width, height);
      }
      mirroredCam.updateMatrixWorld();
      mirroredCam.updateProjectionMatrix();

      const points = [
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(0, 0, 2.5),
        new THREE.Vector3(-1.8, 2.2, 1.3),
        new THREE.Vector3(2.4, -3.1, -1.7),
      ];
      for (const point of points) {
        const pNorm = point.clone().project(normalCam);
        const xNorm = (pNorm.x + 1) * 0.5 * width;
        const yNorm = (1 - pNorm.y) * 0.5 * height;

        const pMir = point.clone().project(mirroredCam);
        const xMirIn = (pMir.x + 1) * 0.5 * width;
        const xMirOut = width - xMirIn;
        const yMirOut = (1 - pMir.y) * 0.5 * height;

        expect(xMirOut).toBeCloseTo(mirrorScreenX(xNorm, frame.centerX), 9);
        expect(yMirOut).toBeCloseTo(yNorm, 9);
      }

      // При panX = 0 центр модели (0, 0, 0) остаётся строго на centerX (никогда не уезжает под правую панель).
      if (panX === 0) {
        const originMir = new THREE.Vector3(0, 0, 0).project(mirroredCam);
        const xOut = width - (originMir.x + 1) * 0.5 * width;
        expect(xOut).toBeCloseTo(frame.centerX, 9);
        expect(xOut).toBeLessThan(width - info.reserveRight);
      }
    }
  });

  it.each(layouts)('$label: зеркальный кроп renderPhoto совпадает с экраном луч-в-луч для всех форматов и асимметричных кропов', ({ width, height }) => {
    const frame = computeFrame(width, height, 1.25, 0, 0.55, -0.35);
    const stage = freeStageRect(width, height);
    const normalCam = new THREE.PerspectiveCamera(frame.fovDeg, width / height, 0.5, 220);
    normalCam.position.set(frame.cameraX, frame.cameraY, frame.cameraZ);
    normalCam.lookAt(frame.cameraX, frame.cameraY, 0);
    normalCam.updateMatrixWorld();
    normalCam.updateProjectionMatrix();

    const crops = [
      stage,
      ...PHOTO_RATIOS.map((ratio) => fitFrameRect(ratio.id, stage, FRAME_INSET)!),
      // Явно асимметричный кроп внутри экрана
      { x: Math.round(stage.width * 0.12), y: 24, width: Math.round(stage.width * 0.52), height: Math.round(stage.height * 0.72) },
    ];

    const samplePoints = [
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0, 0, 2.3),
      new THREE.Vector3(-1.4, 1.7, 0.9),
      new THREE.Vector3(1.6, -2.1, -1.2),
    ];

    for (const crop of crops) {
      const photoCam = normalCam.clone();
      const mirCropX = mirrorCropViewOffsetX(frame.centerX, crop.x, crop.width);
      photoCam.setViewOffset(width, height, mirCropX, crop.y, crop.width, crop.height);
      photoCam.updateMatrixWorld();
      photoCam.updateProjectionMatrix();

      for (const point of samplePoints) {
        const pNorm = point.clone().project(normalCam);
        const xScreenMir = mirrorScreenX((pNorm.x + 1) * 0.5 * width, frame.centerX);
        const yScreenMir = (1 - pNorm.y) * 0.5 * height;

        const pPhoto = point.clone().project(photoCam);
        const uOut = 1 - (pPhoto.x + 1) * 0.5;
        const vOut = (1 - pPhoto.y) * 0.5;
        const xPhotoOnScreen = crop.x + uOut * crop.width;
        const yPhotoOnScreen = crop.y + vOut * crop.height;

        expect(xPhotoOnScreen).toBeCloseTo(xScreenMir, 9);
        expect(yPhotoOnScreen).toBeCloseTo(yScreenMir, 9);
      }
    }
  });

  it.each(layouts)('$label: onPinch и onPanByMouse при зеркале ведут модель строго за пальцами/курсором вокруг centerX', ({ width, height }) => {
    const base = computeFrame(width, height, 1);
    // 1. Центр свободной области переходит сам в себя: щипок по центру модели не даёт бокового рывка!
    expect(mirrorScreenX(base.centerX, base.centerX)).toBe(base.centerX);
    const zoomAtCenter = transformPinchView({
      width,
      height,
      zoom: 1,
      panX: 0,
      panY: 0,
      factor: 1.5,
      fromX: mirrorScreenX(base.centerX, base.centerX),
      fromY: base.centerY,
      toX: mirrorScreenX(base.centerX, base.centerX),
      toY: base.centerY,
    });
    expect(zoomAtCenter.zoom).toBeCloseTo(1.5, 9);
    expect(zoomAtCenter.panX).toBeCloseTo(0, 9);
    expect(zoomAtCenter.panY).toBeCloseTo(0, 9);

    // 2. Щипок со смещённым якорем (rawAnchorX) удерживает эту точку под пальцами после отражения вокруг centerX.
    const rawAnchorX = base.centerX + 95;
    const rawAnchorY = base.centerY - 40;
    const unmirroredBefore = mirrorScreenX(rawAnchorX, base.centerX);
    const worldX = (unmirroredBefore - base.centerX) / base.pxPerUnit;
    const worldY = (rawAnchorY - base.centerY) / base.pxPerUnit;
    const zoomed = transformPinchView({
      width,
      height,
      zoom: 1,
      panX: 0,
      panY: 0,
      factor: 1.4,
      fromX: unmirroredBefore,
      fromY: rawAnchorY,
      toX: mirrorScreenX(rawAnchorX + 30, base.centerX),
      toY: rawAnchorY + 20,
    });
    const afterFrame = computeFrame(width, height, zoomed.zoom, 0, zoomed.panX, zoomed.panY);
    const normalAfterX = afterFrame.centerX + (afterFrame.panX + worldX) * afterFrame.pxPerUnit;
    const screenAfterX = mirrorScreenX(normalAfterX, afterFrame.centerX);
    const screenAfterY = afterFrame.centerY + (afterFrame.panY + worldY) * afterFrame.pxPerUnit;
    expect(screenAfterX).toBeCloseTo(rawAnchorX + 30, 6);
    expect(screenAfterY).toBeCloseTo(rawAnchorY + 20, 6);

    // 3. Панорамирование мышью вправо (+80 px) при зеркале сдвигает модель на экране ровно на +80 px вправо.
    const moved = panViewByPixels(width, height, 1, 0, 0, -80, 0);
    expect(moved.x).toBeLessThan(0);
    const pannedFrame = computeFrame(width, height, 1, 0, moved.x, moved.y);
    const normalOriginX = pannedFrame.centerX + pannedFrame.panX * pannedFrame.pxPerUnit;
    const mirroredOriginX = mirrorScreenX(normalOriginX, pannedFrame.centerX);
    expect(mirroredOriginX - base.centerX).toBeCloseTo(80, 6);
  });
});

describe('#18.1: пипетка возвращает светлое поле #dadad6 вне модели в режиме силуэта', () => {
  it('SILHOUETTE_BACKGROUND_RGB соответствует #dadad6 (светлота ~85%)', () => {
    const sample = formatColorSample(SILHOUETTE_BACKGROUND_RGB)!;
    expect(sample.hex).toBe(SILHOUETTE_BACKGROUND_COLOR);
    expect(sample.r).toBe(218);
    expect(sample.g).toBe(218);
    expect(sample.b).toBe(214);
    expect(sample.lightnessPct).toBeGreaterThanOrEqual(84);
    expect(sample.lightnessPct).toBeLessThanOrEqual(88);
  });

  it('resolvePickerBackgroundRgb возвращает #dadad6 при видимом силуэте и градиент сцены иначе', () => {
    const stageFallback = vi.fn(() => sampleStageBackground(10, 10, 1180, 820, 34.4, 50));
    const inSilhouette = resolvePickerBackgroundRgb(true, stageFallback);
    expect(inSilhouette).toEqual({ r: 218, g: 218, b: 214 });
    expect(stageFallback).not.toHaveBeenCalled();

    const outsideSilhouette = resolvePickerBackgroundRgb(false, stageFallback);
    expect(stageFallback).toHaveBeenCalledTimes(1);
    expect(outsideSilhouette).toEqual(sampleStageBackground(10, 10, 1180, 820, 34.4, 50));
    expect(outsideSilhouette).not.toEqual(inSilhouette);
  });
});

describe('#18.3: таблица приоритетов resolvePhotoRenderPass и подписи диалога «В Фото»', () => {
  it('полная таблица истинности (silhouette × analysisActive × mirrored × tone)', () => {
    const tones: PhotoTone[] = ['off', 'on', 'auto'];
    for (const silhouetteActive of [false, true]) {
      for (const analysisActive of [false, true]) {
        for (const mirrored of analysisActive ? [false, true] : [false]) {
          for (const tone of tones) {
            const pass = resolvePhotoRenderPass({
              silhouetteActive,
              analysisActive,
              mirrored,
              tone,
            });
            if (silhouetteActive && tone !== 'on') {
              expect(pass).toEqual({
                kind: 'silhouette',
                mirrored,
                background: 'silhouette',
              });
            } else if (tone !== 'off' && analysisActive) {
              expect(pass).toEqual({
                kind: 'analysis',
                mirrored,
                background: 'stage',
              });
            } else {
              expect(pass).toEqual({
                kind: 'lit',
                mirrored: false,
                background: 'stage',
              });
            }
          }
        }
      }
    }
  });

  it('пояснение и aria-label диалога «В Фото» явно отражают приоритет силуэта и «С тоном»', () => {
    const normalNote = photoFormatNoteText(false, false);
    expect(normalNote).toContain('рамку композиции');
    expect(normalNote).toContain('Оригинале');
    expect(normalNote).toContain('«Поделиться»');
    expect(normalNote).toContain('«Сохранить изображение»');

    const silWithAnalysisNote = photoFormatNoteText(true, true);
    expect(silWithAnalysisNote).toContain('Силуэт сохранится в «Чистом» и «Учебном»');
    expect(silWithAnalysisNote).toContain('«С тоном» снимет текущий анализ без силуэта');
    expect(silWithAnalysisNote).toContain('«Поделиться»');

    const silOriginalNote = photoFormatNoteText(true, false);
    expect(silOriginalNote).toContain('Силуэт сохранится в «Чистом» и «Учебном»');
    expect(silOriginalNote).toContain('«С тоном» снимет светотень без силуэта');

    expect(photoTonalVariantAriaLabel(false, true)).toContain('текущий анализ');
    expect(photoTonalVariantAriaLabel(true, true)).toContain('без силуэта');
    expect(photoTonalVariantAriaLabel(true, false)).toContain('светотень');
  });
});

describe('#16 + #18.2 + #18.3: интеграция StudioScene (камера, зеркальный силуэт, VRAM, тени, renderPhoto)', () => {
  beforeEach(() => {
    mockHarness.renderCalls.length = 0;
    mockHarness.shadowUpdateCalls = 0;
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('#16: в side-раскладке (1180×820 и 844×390) зеркало сдвигает фрустум на −reserveRight, сохраняя camera.position.x', () => {
    for (const [width, height, expectedReserveRight] of [
      [1180, 820, 368],
      [844, 390, 336],
    ] as const) {
      const { scene, internals, baseState } = setupScene(width, height);
      const baseCameraX = internals.camera.position.x;

      scene.apply({ ...baseState, analysis: { ...DEFAULT_ANALYSIS, mirrored: true } });
      scene.renderNow();

      const mainCall = mockHarness.renderCalls.find((c) => c.sceneName === 'MainScene');
      const postCall = mockHarness.renderCalls.find((c) => c.sceneName === 'AnalysisPostScene');
      expect(mainCall?.targetName).toBe('AnalysisScene');
      expect(mainCall?.cameraPosX).toBeCloseTo(baseCameraX, 10);
      expect(mainCall?.cameraView).toEqual({
        fullWidth: width,
        fullHeight: height,
        offsetX: -expectedReserveRight,
        offsetY: 0,
        width,
        height,
      });
      expect(postCall?.finalMode).toBe(0);
      expect(postCall?.finalMirrored).toBe(1);

      // Базовая камера this.camera не мутируется (без view offset).
      expect(internals.camera.view).toBeNull();
      scene.dispose();
    }
  });

  it('#16: в bottom-раскладке (820×1180) зеркало не задаёт лишний view offset', () => {
    const { scene, baseState } = setupScene(820, 1180);
    scene.apply({ ...baseState, analysis: { ...DEFAULT_ANALYSIS, mirrored: true } });
    scene.renderNow();

    const mainCall = mockHarness.renderCalls.find((c) => c.sceneName === 'MainScene');
    const postCall = mockHarness.renderCalls.find((c) => c.sceneName === 'AnalysisPostScene');
    expect(mainCall?.cameraView).toBeNull();
    expect(postCall?.finalMirrored).toBe(1);
    scene.dispose();
  });

  it('#18.2: Силуэт + Зеркало рисуется через сырой проход uMode=3 с предсдвинутой камерой, без blur-мишеней и без потери отложенных теней', () => {
    const { scene, internals, baseState } = setupScene(1180, 820);
    const shadowsBefore = mockHarness.shadowUpdateCalls;

    // Включаем Силуэт + Зеркало + сильный прищур + сдвиг лампы (тень должна отложиться, но не обновиться в силуэте!).
    scene.apply({
      ...baseState,
      azimuth: (baseState.azimuth + 60) % 360,
      composition: { ...DEFAULT_COMPOSITION, silhouette: true },
      analysis: { mode: 'tones2', threshold: 50, squint: 80, mirrored: true },
    });
    scene.renderNow();

    const silRender = mockHarness.renderCalls.find((c) => c.sceneName === 'MainScene');
    const postRender = mockHarness.renderCalls.find((c) => c.sceneName === 'AnalysisPostScene');
    expect(silRender?.overrideMaterial).toBe(internals.silhouetteMaterial);
    expect(silRender?.envVisible).toBe(false);
    expect(silRender?.targetName).toBe('AnalysisScene');
    expect(silRender?.cameraView?.offsetX).toBe(-368);
    expect(silRender?.shadowNeedsUpdate).toBe(false);
    expect(postRender?.targetName).toBeNull();
    expect(postRender?.finalMode).toBe(3);
    expect(postRender?.finalMirrored).toBe(1);
    expect(postRender?.finalDithering).toBe(0);

    // В отражённом силуэте blur/down мишени сжаты до 1×1, несмотря на squint: 80.
    expect(internals.analysisSceneTarget.width).toBe(1180);
    expect(internals.analysisBlurA.width).toBe(1);
    expect(internals.analysisBlurB.width).toBe(1);
    for (const down of internals.analysisDownTargets) {
      expect(down.width).toBe(1);
      expect(down.height).toBe(1);
    }
    expect(mockHarness.shadowUpdateCalls).toBe(shadowsBefore);

    // Выключаем зеркало, оставаясь в силуэте (при активном tones2 + squint): ВСЕ 9 мишеней сжимаются до 1×1!
    mockHarness.renderCalls.length = 0;
    scene.apply({
      ...baseState,
      azimuth: (baseState.azimuth + 60) % 360,
      composition: { ...DEFAULT_COMPOSITION, silhouette: true },
      analysis: { mode: 'tones2', threshold: 50, squint: 80, mirrored: false },
    });
    expect(internals.analysisSceneTarget.width).toBe(1);
    expect(internals.analysisSceneTarget.height).toBe(1);
    scene.renderNow();
    expect(mockHarness.renderCalls).toHaveLength(1);
    expect(mockHarness.renderCalls[0]?.targetName).toBeNull();
    expect(mockHarness.renderCalls[0]?.overrideMaterial).toBe(internals.silhouetteMaterial);
    expect(mockHarness.shadowUpdateCalls).toBe(shadowsBefore);

    // Выходим из силуэта: отложенное обновление карты теней после сдвига лампы применяется!
    scene.apply({
      ...baseState,
      azimuth: (baseState.azimuth + 60) % 360,
      composition: { ...DEFAULT_COMPOSITION, silhouette: false },
      analysis: { ...DEFAULT_ANALYSIS },
    });
    scene.renderNow();
    expect(mockHarness.shadowUpdateCalls).toBe(shadowsBefore + 1);
    scene.dispose();
  });

  it('#18.3: renderPhoto в Силуэте сохраняет силуэт для «Чистый»/«Учебный», но обходит его для «С тоном» и восстанавливает экран', () => {
    const { scene, internals, baseState } = setupScene(1180, 820);
    const crop = { x: 100, y: 40, width: 500, height: 600 }; // асимметричный кроп в side-раскладке (centerX = 406)
    const expectedMirCropX = mirrorCropViewOffsetX(406, crop.x, crop.width); // 812 - 600 = 212

    // 1. Силуэт + tones2 + Зеркало
    scene.apply({
      ...baseState,
      composition: { ...DEFAULT_COMPOSITION, silhouette: true },
      analysis: { mode: 'tones2', threshold: 50, squint: 0, mirrored: true },
    });
    scene.renderNow();

    // «Чистый» ('off'): отражённый силуэт с зеркальным кропом
    mockHarness.renderCalls.length = 0;
    scene.renderPhoto(1000, 1200, crop, 'off');
    expect(mockHarness.renderCalls[0]?.overrideMaterial).toBe(internals.silhouetteMaterial);
    expect(mockHarness.renderCalls[0]?.cameraView?.offsetX).toBe(expectedMirCropX);
    expect(mockHarness.renderCalls[1]?.finalMode).toBe(3);
    expect(mockHarness.renderCalls[1]?.finalMirrored).toBe(1);
    // Экран восстановлен в отражённый силуэт, размер мишени вернулся к 1180×820.
    expect(internals.analysisSceneTarget.width).toBe(1180);
    expect(internals.analysisSceneTarget.height).toBe(820);

    // «С тоном» ('on'): обходит силуэт и рендерит тональный анализ (uMode = 2, uMirrored = 1)
    mockHarness.renderCalls.length = 0;
    scene.renderPhoto(1000, 1200, crop, 'on');
    expect(mockHarness.renderCalls[0]?.overrideMaterial).toBeNull();
    expect(mockHarness.renderCalls[0]?.cameraView?.offsetX).toBe(expectedMirCropX);
    expect(mockHarness.renderCalls[1]?.finalMode).toBe(2);
    expect(mockHarness.renderCalls[1]?.finalMirrored).toBe(1);
    // Последние два вызова — восстановление экранного кадра (снова отражённый силуэт uMode = 3!).
    expect(mockHarness.renderCalls[2]?.overrideMaterial).toBe(internals.silhouetteMaterial);
    expect(mockHarness.renderCalls[3]?.finalMode).toBe(3);

    // 2. Силуэт + Оригинал (анализ неактивен): «С тоном» ('on') обходит силуэт прямым lit-путём без HalfFloat-мишеней
    scene.apply({
      ...baseState,
      composition: { ...DEFAULT_COMPOSITION, silhouette: true },
      analysis: { ...DEFAULT_ANALYSIS },
    });
    scene.renderNow();
    expect(isAnalysisActive(DEFAULT_ANALYSIS)).toBe(false);
    expect(internals.analysisSceneTarget.width).toBe(1);

    mockHarness.renderCalls.length = 0;
    const setSizeSpy = vi.spyOn(internals.analysisSceneTarget, 'setSize');
    scene.renderPhoto(1000, 1200, crop, 'on');
    expect(setSizeSpy).not.toHaveBeenCalled();
    expect(mockHarness.renderCalls[0]?.overrideMaterial).toBeNull();
    expect(mockHarness.renderCalls[0]?.targetName).toBeNull();
    expect(mockHarness.renderCalls[0]?.cameraView?.offsetX).toBe(crop.x);
    // Экран восстановлен в незеркальный силуэт, все мишени 1×1.
    expect(mockHarness.renderCalls[1]?.overrideMaterial).toBe(internals.silhouetteMaterial);
    expect(mockHarness.renderCalls[1]?.targetName).toBeNull();
    expect(internals.analysisSceneTarget.width).toBe(1);
    expect(internals.analysisSceneTarget.height).toBe(1);
    scene.dispose();
  });
});
