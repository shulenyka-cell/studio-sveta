import { describe, expect, it } from 'vitest';
import { computeFrame } from '../src/framing';
import {
  LAMP_MARKER_RADIUS,
  LAMP_MARKER_SIZE,
  lampMarkers,
  type LampMarker,
  type LampMarkerKind,
} from '../src/lampVisuals';
import { lightPosition, type Vec3 } from '../src/lightMath';
import {
  createDefaultState,
  DEFAULTS,
  normalizeAngle,
  SECOND_LIGHT_DEFAULTS,
  THIRD_LIGHT_DEFAULTS,
  withAddedSecondLight,
  withAddedThirdLight,
  withAzimuth,
  withLightColor,
  withLightEnabled,
  withLightIntensity,
  type SceneState,
} from '../src/state';

/** Те же параметры рефлекса, что в LOOK рендерера. */
const LOOK = { bounceAzimuthOffsetDeg: 145, bounceElevationDeg: -24 };

const byKind = (markers: LampMarker[], kind: LampMarkerKind): LampMarker | undefined =>
  markers.find((marker) => marker.kind === kind);
const radiusOf = (p: Vec3): number => Math.hypot(p.x, p.y, p.z);
const expectVec = (actual: Vec3, expected: Vec3): void => {
  expect(actual.x).toBeCloseTo(expected.x, 9);
  expect(actual.y).toBeCloseTo(expected.y, 9);
  expect(actual.z).toBeCloseTo(expected.z, 9);
};

/** Экранная проекция точки мира для кадра computeFrame (камера смотрит вдоль −Z). */
function project(cssWidth: number, cssHeight: number, p: Vec3): { x: number; y: number; pxPerUnit: number } {
  const frame = computeFrame(cssWidth, cssHeight, 1);
  const depth = frame.cameraZ - p.z;
  const focal = frame.pxPerUnit * frame.distance;
  return {
    x: frame.width / 2 + ((p.x - frame.cameraX) / depth) * focal,
    y: frame.height / 2 - ((p.y - frame.cameraY) / depth) * focal,
    pxPerUnit: focal / depth,
  };
}

describe('визуализация источников света: маркеры', () => {
  it('по умолчанию — ключевая лампа и рефлекс; второй и третьей ламп нет и их маркеров тоже', () => {
    const markers = lampMarkers(createDefaultState(), LOOK);
    expect(markers.map((marker) => marker.kind)).toEqual(['key', 'bounce']);
    expect(byKind(markers, 'second')).toBeUndefined();
    expect(byKind(markers, 'third')).toBeUndefined();
  });

  it('ключевая лампа: то же направление, что у настоящего света, но на уменьшенном радиусе 4,5', () => {
    const markers = lampMarkers(createDefaultState(), LOOK);
    const key = byKind(markers, 'key') as LampMarker;
    expect(key.visible).toBe(true);
    expect(key.colorHex).toBe(0xffffff);
    expectVec(key.position, lightPosition(DEFAULTS.azimuth, DEFAULTS.elevation, LAMP_MARKER_RADIUS));
    expect(radiusOf(key.position)).toBeCloseTo(LAMP_MARKER_RADIUS, 9);
    expect(LAMP_MARKER_RADIUS).toBeGreaterThan(3.6); // внешний радиус шара-модели
    expect(LAMP_MARKER_RADIUS).toBeLessThan(15.5); // настоящая лампа — далеко за кадром
    // Направление от центра совпадает с направлением на настоящий прожектор.
    const real = lightPosition(DEFAULTS.azimuth, DEFAULTS.elevation);
    const k = LAMP_MARKER_RADIUS / Math.hypot(real.x, real.y, real.z);
    expectVec(key.position, { x: real.x * k, y: real.y * k, z: real.z * k });
  });

  it('рефлекс повторяет applyBounce: азимут ключа + 145°, высота −24°, цвет ключа', () => {
    const state = withLightColor(createDefaultState(), 'primary', 'warm');
    const bounce = byKind(lampMarkers(state, LOOK), 'bounce') as LampMarker;
    expect(bounce.visible).toBe(true);
    expect(bounce.colorHex).toBe(0xffc78a);
    expect(bounce.position.x).toBeCloseTo(lightPosition(107, -24, LAMP_MARKER_RADIUS).x, 9);
    expectVec(bounce.position, lightPosition(107, -24, LAMP_MARKER_RADIUS));
    expect(radiusOf(bounce.position)).toBeCloseTo(LAMP_MARKER_RADIUS, 9);
  });

  it('азимут рефлекса заворачивается через 360° при любом положении ключа', () => {
    for (const azimuth of [0, 10, 100, 214.9, 215, 300, 322, 359.9]) {
      const state = withAzimuth(createDefaultState(), azimuth);
      const bounce = byKind(lampMarkers(state, LOOK), 'bounce') as LampMarker;
      const expectedAzimuth = normalizeAngle(azimuth + 145);
      expectVec(bounce.position, lightPosition(expectedAzimuth, -24, LAMP_MARKER_RADIUS));
    }
    // 322 + 145 = 467 → 107°
    expect(normalizeAngle(DEFAULTS.azimuth + LOOK.bounceAzimuthOffsetDeg)).toBe(107);
  });

  it('включение второй лампы добавляет её маркер: своё положение, цвет и видимость', () => {
    const state = withAddedSecondLight(createDefaultState());
    const markers = lampMarkers(state, LOOK);
    expect(markers.map((marker) => marker.kind)).toEqual(['key', 'second', 'bounce']);
    const second = byKind(markers, 'second') as LampMarker;
    expect(second.visible).toBe(true);
    expect(second.colorHex).toBe(0x9fc8ff);
    expectVec(
      second.position,
      lightPosition(SECOND_LIGHT_DEFAULTS.azimuth, SECOND_LIGHT_DEFAULTS.elevation, LAMP_MARKER_RADIUS),
    );
    // Рефлекс по-прежнему следует только за ключевой лампой.
    expectVec(byKind(markers, 'bounce')?.position as Vec3, lightPosition(107, -24, LAMP_MARKER_RADIUS));
  });

  it('погашенный ключ прячет и его маркер, и маркер рефлекса; вторая лампа остаётся видна', () => {
    const withSecond = withAddedSecondLight(createDefaultState());
    const state = withLightEnabled(withSecond, 'primary', false);
    const markers = lampMarkers(state, LOOK);
    expect(byKind(markers, 'key')?.visible).toBe(false);
    expect(byKind(markers, 'bounce')?.visible).toBe(false);
    expect(byKind(markers, 'second')?.visible).toBe(true);
  });

  it('включённый ключ с нулевой яркостью тоже не показывает ни ключ, ни рефлекс', () => {
    const base = createDefaultState();
    const state: SceneState = { ...base, primaryLight: { ...base.primaryLight, intensity: 0 } };
    const markers = lampMarkers(state, LOOK);
    expect(byKind(markers, 'key')?.visible).toBe(false);
    expect(byKind(markers, 'bounce')?.visible).toBe(false);
  });

  it('выключенная или нулевая по яркости вторая лампа остаётся в списке, но невидима', () => {
    const withSecond = withAddedSecondLight(createDefaultState());
    expect(byKind(lampMarkers(withLightEnabled(withSecond, 'second', false), LOOK), 'second')?.visible).toBe(false);
    expect(byKind(lampMarkers(withLightIntensity(withSecond, 'second', 10), LOOK), 'second')?.visible).toBe(true);
    const second = withSecond.secondLight;
    expect(second).not.toBeNull();
    if (second) {
      const zero = { ...withSecond, secondLight: { ...second, intensity: 0 } };
      expect(byKind(lampMarkers(zero, LOOK), 'second')?.visible).toBe(false);
      // Ключ и рефлекс при этом не страдают.
      expect(byKind(lampMarkers(zero, LOOK), 'key')?.visible).toBe(true);
    }
  });

  it('цвет маркера следует за цветом своей лампы, а при переносе ключа двигаются и ключ, и рефлекс', () => {
    const state = withLightColor(withAddedSecondLight(createDefaultState()), 'second', 'warm');
    const coolKey = withLightColor(state, 'primary', 'cool');
    const markers = lampMarkers(coolKey, LOOK);
    expect(byKind(markers, 'key')?.colorHex).toBe(0x9fc8ff);
    expect(byKind(markers, 'bounce')?.colorHex).toBe(0x9fc8ff);
    expect(byKind(markers, 'second')?.colorHex).toBe(0xffc78a);

    const moved = lampMarkers(withAzimuth(coolKey, 10, 'primary'), LOOK);
    expectVec(byKind(moved, 'key')?.position as Vec3, lightPosition(10, DEFAULTS.elevation, LAMP_MARKER_RADIUS));
    expectVec(byKind(moved, 'bounce')?.position as Vec3, lightPosition(155, -24, LAMP_MARKER_RADIUS));
    // Вторая лампа не сдвинулась.
    expectVec(
      byKind(moved, 'second')?.position as Vec3,
      lightPosition(SECOND_LIGHT_DEFAULTS.azimuth, SECOND_LIGHT_DEFAULTS.elevation, LAMP_MARKER_RADIUS),
    );
  });

  it('третья лампа добавляет маркер third: порядок key, second, third, bounce, своё положение, цвет и видимость', () => {
    let state = withAddedThirdLight(withAddedSecondLight(createDefaultState()));
    state = withLightColor(state, 'third', '#12AB34');
    const markers = lampMarkers(state, LOOK);
    expect(markers.map((marker) => marker.kind)).toEqual(['key', 'second', 'third', 'bounce']);
    const third = byKind(markers, 'third') as LampMarker;
    expect(third.visible).toBe(true);
    expect(third.colorHex).toBe(0x12ab34);
    expectVec(
      third.position,
      lightPosition(THIRD_LIGHT_DEFAULTS.azimuth, THIRD_LIGHT_DEFAULTS.elevation, LAMP_MARKER_RADIUS),
    );
    expect(radiusOf(third.position)).toBeCloseTo(LAMP_MARKER_RADIUS, 9);
    // Вторая лампа и рефлекс остались на своих местах и со своими цветами.
    expect(byKind(markers, 'second')?.colorHex).toBe(0x9fc8ff);
    expectVec(byKind(markers, 'second')?.position as Vec3, lightPosition(120, 24, LAMP_MARKER_RADIUS));
    expectVec(byKind(markers, 'bounce')?.position as Vec3, lightPosition(107, -24, LAMP_MARKER_RADIUS));
    expect(byKind(markers, 'bounce')?.colorHex).toBe(0xffffff);
  });

  it('маркер third слушается только своей лампы: выключение, нулевая яркость, перемещение и цвет', () => {
    const base = withAddedThirdLight(withAddedSecondLight(createDefaultState()));
    expect(byKind(lampMarkers(withLightEnabled(base, 'third', false), LOOK), 'third')?.visible).toBe(false);
    // Выключение третьей не влияет на ключ, вторую и рефлекс.
    const off = lampMarkers(withLightEnabled(base, 'third', false), LOOK);
    expect(byKind(off, 'key')?.visible).toBe(true);
    expect(byKind(off, 'second')?.visible).toBe(true);
    expect(byKind(off, 'bounce')?.visible).toBe(true);
    const zero = { ...base, thirdLight: { ...base.thirdLight!, intensity: 0 } };
    expect(byKind(lampMarkers(zero, LOOK), 'third')?.visible).toBe(false);
    const moved = lampMarkers(
      withLightColor(withAzimuth(withAddedThirdLight(withAddedSecondLight(createDefaultState())), 15, 'third'), 'third', '#000000'),
      LOOK,
    );
    expectVec(byKind(moved, 'third')?.position as Vec3, lightPosition(15, THIRD_LIGHT_DEFAULTS.elevation, LAMP_MARKER_RADIUS));
    expect(byKind(moved, 'third')?.colorHex).toBe(0x000000);
    // Остальные лампы и рефлекс от движения третьей не сдвигаются.
    expectVec(byKind(moved, 'second')?.position as Vec3, lightPosition(120, 24, LAMP_MARKER_RADIUS));
    expectVec(byKind(moved, 'bounce')?.position as Vec3, lightPosition(107, -24, LAMP_MARKER_RADIUS));
    // Если есть только третья (без второй), порядок всё равно key, third, bounce.
    expect(lampMarkers(withAddedThirdLight(createDefaultState()), LOOK).map((m) => m.kind)).toEqual(['key', 'third', 'bounce']);
  });

  it('размеры шариков: ключ, вторая и третья лампы 0,28, рефлекс 0,16 условных единиц', () => {
    expect(LAMP_MARKER_SIZE.key).toBe(0.28);
    expect(LAMP_MARKER_SIZE.second).toBe(0.28);
    expect(LAMP_MARKER_SIZE.third).toBe(0.28);
    expect(LAMP_MARKER_SIZE.bounce).toBe(0.16);
  });
});

describe('маркеры видимы при zoom = 1 на всех штатных раскладках', () => {
  // Регрессия: настоящие лампы стоят на радиусе 15,5 и при исходном кадре вне
  // экрана. Маркеры на радиусе 4,5 обязаны целиком помещаться в холст при
  // любом азимуте и любой допустимой высоте — иначе визуализации не видно.
  const VIEWPORTS: ReadonlyArray<[number, number]> = [
    [820, 1180], // iPad-портрет
    [1180, 820], // iPad-альбом (боковая панель)
    [540, 900], // узкое окно
    [390, 844], // телефон
    [1920, 1080], // настольный широкий
  ];

  for (const [width, height] of VIEWPORTS) {
    it(`${width}×${height}: все маркеры целиком внутри холста при переборе азимутов и высот`, () => {
      let checked = 0;
      for (let azimuth = 0; azimuth < 360; azimuth += 5) {
        for (let elevation = -55; elevation <= 75; elevation += 5) {
          let state = withAzimuth(createDefaultState(), azimuth);
          const base = state;
          state = { ...base, elevation };
          state = withAddedSecondLight(state);
          if (state.secondLight) {
            state = {
              ...state,
              secondLight: { ...state.secondLight, azimuth: normalizeAngle(azimuth + 180), elevation },
            };
          }
          state = withAddedThirdLight(state);
          if (state.thirdLight) {
            state = {
              ...state,
              thirdLight: { ...state.thirdLight, azimuth: normalizeAngle(azimuth + 90), elevation },
            };
          }
          for (const marker of lampMarkers(state, LOOK)) {
            expect(marker.visible).toBe(true);
            const point = project(width, height, marker.position);
            const r = LAMP_MARKER_SIZE[marker.kind] * point.pxPerUnit;
            expect(point.x - r).toBeGreaterThanOrEqual(0);
            expect(point.x + r).toBeLessThanOrEqual(width);
            expect(point.y - r).toBeGreaterThanOrEqual(0);
            expect(point.y + r).toBeLessThanOrEqual(height);
            checked += 1;
          }
        }
      }
      expect(checked).toBeGreaterThan(1000);
    });
  }

  it('в исходной сцене 820×1180 маркеры ключа и рефлекса лежат в свободной области над панелью', () => {
    const frame = computeFrame(820, 1180, 1);
    const markers = lampMarkers(createDefaultState(), LOOK);
    for (const marker of markers) {
      const point = project(820, 1180, marker.position);
      const r = LAMP_MARKER_SIZE[marker.kind] * point.pxPerUnit;
      expect(point.x - r).toBeGreaterThan(0);
      expect(point.x + r).toBeLessThan(820);
      // Верхняя граница свободной области — выше кнопок, низ — выше панели (top = 1180 − 292 − 24).
      expect(point.y - r).toBeGreaterThan(70);
      expect(point.y + r).toBeLessThan(1180 - 292 - 24);
    }
    // Сами лампы (радиус 15,5) при этом остаются за кадром — маркеры не являются их проекцией.
    const realKey = lightPosition(DEFAULTS.azimuth, DEFAULTS.elevation);
    const realPoint = project(820, 1180, realKey);
    expect(realPoint.y).toBeLessThan(0);
    expect(frame.height).toBe(1180);
  });
});
