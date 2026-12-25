import { describe, expect, it } from 'vitest';
import {
  BACKDROPS,
  BACKDROP_IDS,
  COLOR_NAMES,
  PEDESTAL_IDS,
  SURFACES,
  SURFACE_IDS,
  SURFACE_PLANE_IDS,
  colorName,
  getBackdrop,
  getSurface,
  hexToRgb,
  isBackdropId,
  isHexColor,
  isSurfaceId,
  normalizeHexColor,
  rgbToHex,
  type MaterialFamily,
} from '../src/environment';
import {
  STATE_VERSION,
  createDefaultState,
  loadSceneState,
  parseSceneState,
  saveSceneState,
  validateState,
  withBackdrop,
  withBackdropColor,
  withSurface,
  withSurfaceColor,
  type SceneState,
  type StateStorage,
} from '../src/state';
import { SECOND_LIGHT_DEFAULTS } from '../src/state';

class MemoryStorage implements StateStorage {
  readonly data = new Map<string, string>();
  writes = 0;
  getItem(key: string): string | null {
    return this.data.has(key) ? (this.data.get(key) as string) : null;
  }
  setItem(key: string, value: string): void {
    this.writes += 1;
    this.data.set(key, value);
  }
}

const MATERIALS: readonly MaterialFamily[] = [
  'paper',
  'plaster',
  'concrete',
  'brick',
  'stone',
  'linen',
  'velvet',
  'satin',
  'curtain',
  'wood',
  'marble',
];

describe('каталог фонов и поверхностей', () => {
  it('содержит ровно согласованный набор идентификаторов в нужном порядке', () => {
    expect(BACKDROP_IDS).toEqual([
      'paper',
      'plaster',
      'concrete',
      'brick',
      'stone',
      'linen',
      'velvet',
      'satin',
      'curtain',
    ]);
    expect(SURFACE_PLANE_IDS).toEqual([
      'wood_light',
      'wood_dark',
      'marble',
      'plaster',
      'stone',
      'linen',
      'velvet',
      'satin',
    ]);
    expect(PEDESTAL_IDS).toEqual(['pedestal_plaster', 'pedestal_marble', 'pedestal_wood']);
    expect(SURFACE_IDS).toEqual([...SURFACE_PLANE_IDS, ...PEDESTAL_IDS]);
    expect(BACKDROPS.map((item) => item.id)).toEqual([...BACKDROP_IDS]);
    expect(SURFACES.map((item) => item.id)).toEqual([...SURFACE_IDS]);
    expect(new Set(SURFACE_IDS).size).toBe(SURFACE_IDS.length);
    expect(new Set(BACKDROP_IDS).size).toBe(BACKDROP_IDS.length);
  });

  it('у каждого фона и поверхности есть русское имя, подпись, подсказка и материал', () => {
    // Имена уникальны внутри каждой библиотеки; фон «Лён» и поверхность «Лён» — разные записи.
    for (const list of [BACKDROPS, SURFACES]) {
      const names = list.map((item) => item.name);
      expect(new Set(names).size).toBe(names.length);
    }
    expect(BACKDROPS.some((item) => item.name === 'Лён')).toBe(true);
    expect(SURFACES.some((item) => item.name === 'Лён')).toBe(true);
    const all = [...BACKDROPS, ...SURFACES];
    for (const item of all) {
      expect(item.name.trim().length).toBeGreaterThan(0);
      expect(item.caption.trim().length).toBeGreaterThan(0);
      expect(item.hint.trim().length).toBeGreaterThan(10);
      expect(MATERIALS).toContain(item.material);
      expect(item.kind === 'backdrop' || item.kind === 'plane' || item.kind === 'pedestal').toBe(true);
    }
    expect(getBackdrop('paper').name).toBe('Бумага');
    expect(getBackdrop('paper').caption).toBe('бесконечный фон');
    expect(getBackdrop('curtain').name).toBe('Штора со складками');
    expect(getSurface('wood_light').name).toBe('Дерево светлое');
    expect(getSurface('wood_dark').name).toBe('Дерево тёмное');
    expect(getSurface('marble').name).toBe('Мрамор');
    expect(getSurface('plaster').name).toBe('Гипс');
    expect(getSurface('pedestal_plaster').name).toBe('Постамент гипсовый');
    expect(getSurface('pedestal_marble').name).toBe('Постамент мраморный');
    expect(getSurface('pedestal_wood').name).toBe('Постамент деревянный');
  });

  it('вид поверхности согласован с id: плоскости — plane, постаменты — pedestal', () => {
    for (const id of SURFACE_PLANE_IDS) {
      expect(getSurface(id).kind).toBe('plane');
      expect(id.startsWith('pedestal_')).toBe(false);
    }
    for (const id of PEDESTAL_IDS) {
      expect(getSurface(id).kind).toBe('pedestal');
      expect(id.startsWith('pedestal_')).toBe(true);
    }
    for (const item of BACKDROPS) expect(item.kind).toBe('backdrop');
  });

  it('у каждой записи палитра из 5–7 корректных hex-цветов без повторов, defaultColor входит в палитру', () => {
    for (const item of [...BACKDROPS, ...SURFACES]) {
      expect(item.palette.length, item.id).toBeGreaterThanOrEqual(5);
      expect(item.palette.length, item.id).toBeLessThanOrEqual(7);
      for (const color of item.palette) {
        expect(isHexColor(color), `${item.id}: ${color}`).toBe(true);
        expect(color).toBe(color.toLowerCase());
      }
      expect(new Set(item.palette).size, item.id).toBe(item.palette.length);
      expect(item.palette, item.id).toContain(item.defaultColor);
      expect(isHexColor(item.defaultColor)).toBe(true);
      expect(COLOR_NAMES[item.defaultColor], item.id).toBeTruthy();
    }
  });

  it('у фонов и тканевых поверхностей выразительные окрашиваемые палитры, у камня/дерева — природные', () => {
    const velvet = getBackdrop('velvet');
    expect(velvet.material).toBe('velvet');
    expect(velvet.palette.length).toBe(7);
    expect(getBackdrop('brick').material).toBe('brick');
    expect(getSurface('wood_light').material).toBe('wood');
    expect(getSurface('wood_dark').material).toBe('wood');
    expect(getSurface('marble').material).toBe('marble');
    expect(getSurface('pedestal_marble').material).toBe('marble');
    expect(getSurface('pedestal_wood').material).toBe('wood');
    expect(getSurface('pedestal_plaster').material).toBe('plaster');
    // Разные поверхности могут делить семейство фактуры, но не id.
    expect(getSurface('wood_light').id).not.toBe(getSurface('wood_dark').id);
  });

  it('isBackdropId и isSurfaceId принимают только строки своего каталога (без регистра и пробелов)', () => {
    // Пространства id фона и поверхности независимы: «plaster», «linen» и др. есть в обоих.
    for (const id of BACKDROP_IDS) {
      expect(isBackdropId(id)).toBe(true);
      expect(isSurfaceId(id)).toBe((SURFACE_IDS as readonly string[]).includes(id));
    }
    for (const id of SURFACE_IDS) {
      expect(isSurfaceId(id)).toBe(true);
      expect(isBackdropId(id)).toBe((BACKDROP_IDS as readonly string[]).includes(id));
    }
    expect(isBackdropId('wood_light')).toBe(false);
    expect(isSurfaceId('paper')).toBe(false);
    expect(isSurfaceId('curtain')).toBe(false);
    for (const bad of ['', 'Paper', ' paper', 'paper ', 'none', 'null', 'brick ', 'curtain\n', null, undefined, 0, 1, {}, [], ['paper'], true]) {
      expect(isBackdropId(bad)).toBe(false);
      expect(isSurfaceId(bad)).toBe(false);
    }
  });

  it('getBackdrop/getSurface безопасно откатываются к исходной записи при неизвестном id', () => {
    expect(getBackdrop('nope' as never).id).toBe('paper');
    expect(getSurface('nope' as never).id).toBe('plaster');
  });
});

describe('цвета: строгий формат и нормализация', () => {
  it('isHexColor принимает ровно #rrggbb в любом регистре', () => {
    for (const good of ['#000000', '#ffffff', '#FFFFFF', '#aAbBcC', '#123456', '#abcdef']) {
      expect(isHexColor(good), good).toBe(true);
    }
    for (const bad of ['#fff', '#ffff', '#fffffff', 'ffffff', 'fff', '#gggggg', '#12345z', ' #ffffff', '#ffffff ', 'rgb(1,2,3)', 'red', '', null, undefined, 0, 123456, {}, ['#ffffff']]) {
      expect(isHexColor(bad), String(bad)).toBe(false);
    }
  });

  it('normalizeHexColor приводит к нижнему регистру и отклоняет битые значения', () => {
    expect(normalizeHexColor('#AABBCC')).toBe('#aabbcc');
    expect(normalizeHexColor('#00fF10')).toBe('#00ff10');
    for (const bad of ['#ABC', '#ZZZZZZ', 'aabbcc', ' #aabbcc', '#aabbcc ', '', null, undefined, 42, {}, ['#aabbcc']]) {
      expect(normalizeHexColor(bad), String(bad)).toBeNull();
    }
  });

  it('hexToRgb/rgbToHex взаимно обратны и ограничивают каналы', () => {
    expect(hexToRgb('#ff0000')).toEqual([1, 0, 0]);
    expect(hexToRgb('#000000')).toEqual([0, 0, 0]);
    expect(hexToRgb('#ffffff')).toEqual([1, 1, 1]);
    expect(rgbToHex(1, 0, 0)).toBe('#ff0000');
    expect(rgbToHex(0.5, 0.25, 0.75)).toBe('#8040bf');
    expect(rgbToHex(-1, 2, Number.NaN)).toBe('#00ff00');
    for (const hex of ['#123456', '#abcdef', '#000000', '#ffffff', '#c07a5e']) {
      const [r, g, b] = hexToRgb(hex);
      expect(rgbToHex(r, g, b)).toBe(hex);
    }
    expect(hexToRgb('битый')).toEqual([0, 0, 0]);
  });

  it('colorName даёт русское название для палитровых цветов и hex для своего', () => {
    expect(colorName('#ECE5D8')).toBe('слоновая кость');
    expect(colorName('#c07a5e')).toBe('терракота');
    expect(colorName('#123456')).toBe('#123456');
    expect(colorName('мусор')).toBe('мусор');
  });
});

describe('состояние версии 6: выбор фона и поверхности', () => {
  it('по умолчанию фон и поверхность не выбраны, версия 6', () => {
    const state = createDefaultState();
    expect(STATE_VERSION).toBe(8);
    expect(state.version).toBe(8);
    expect(state.backdrop).toBeNull();
    expect(state.surface).toBeNull();
  });

  it('withBackdrop ставит цвет по умолчанию, повтор id и null не создают лишних объектов', () => {
    const state = createDefaultState();
    expect(withBackdrop(state, null)).toBe(state);
    const bg = withBackdrop(state, 'velvet');
    expect(bg).not.toBe(state);
    expect(bg.backdrop).toEqual({ id: 'velvet', color: getBackdrop('velvet').defaultColor });
    expect(withBackdrop(bg, 'velvet')).toBe(bg);
    expect(withBackdrop(bg, 'nope' as never)).toBe(bg);
    expect(withBackdrop(bg, '' as never)).toBe(bg);
    expect(withBackdrop(bg, 0 as never)).toBe(bg);
    // Свой цвет сохраняется при повторном выборе того же фона.
    const custom = withBackdropColor(bg, '#123456');
    expect(withBackdrop(custom, 'velvet')).toBe(custom);
    // Другой id заменяет фон целиком, цвет — снова по умолчанию.
    const other = withBackdrop(custom, 'paper');
    expect(other.backdrop).toEqual({ id: 'paper', color: getBackdrop('paper').defaultColor });
    // Остальные поля сцены не тронуты.
    expect({ ...bg, backdrop: null }).toEqual(state);
    const removed = withBackdrop(bg, null);
    expect(removed.backdrop).toBeNull();
    expect(removed).not.toBe(bg);
    expect(withBackdrop(removed, null)).toBe(removed);
  });

  it('withBackdropColor меняет только цвет выбранного фона и отклоняет мусор/повтор', () => {
    const state = createDefaultState();
    expect(withBackdropColor(state, '#123456')).toBe(state);
    const bg = withBackdrop(state, 'plaster');
    const changed = withBackdropColor(bg, '#C07A5E');
    expect(changed.backdrop).toEqual({ id: 'plaster', color: '#c07a5e' });
    expect(changed).not.toBe(bg);
    expect(bg.backdrop?.color).toBe('#e6dfd2');
    expect(withBackdropColor(changed, '#c07a5e')).toBe(changed);
    expect(withBackdropColor(changed, '#C07A5E')).toBe(changed);
    for (const bad of ['', '#fff', 'c07a5e', '#zzzzzz', '#c07a5e ', null as never, undefined as never, 7 as never]) {
      expect(withBackdropColor(changed, bad)).toBe(changed);
    }
    // Свой цвет не обязан входить в палитру.
    expect(changed.backdrop?.color).not.toBe(getBackdrop('plaster').defaultColor);
  });

  it('withSurface/withSurfaceColor работают так же для плоскостей и постаментов', () => {
    const state = createDefaultState();
    expect(withSurface(state, null)).toBe(state);
    expect(withSurfaceColor(state, '#123456')).toBe(state);
    const table = withSurface(state, 'wood_dark');
    expect(table.surface).toEqual({ id: 'wood_dark', color: getSurface('wood_dark').defaultColor });
    expect(withSurface(table, 'wood_dark')).toBe(table);
    expect(withSurface(table, 'nope' as never)).toBe(table);
    expect(withSurface(table, 'paper' as never)).toBe(table);
    const pedestal = withSurface(table, 'pedestal_marble');
    expect(pedestal.surface).toEqual({
      id: 'pedestal_marble',
      color: getSurface('pedestal_marble').defaultColor,
    });
    const colored = withSurfaceColor(pedestal, '#ABCDEF');
    expect(colored.surface).toEqual({ id: 'pedestal_marble', color: '#abcdef' });
    expect(withSurfaceColor(colored, '#abcdef')).toBe(colored);
    expect(withSurfaceColor(colored, 'битый')).toBe(colored);
    expect(withSurface(colored, null).surface).toBeNull();
    // Фон и поверхность независимы: выбор одного не меняет другой.
    const both = withBackdrop(withSurface(state, 'satin'), 'velvet');
    expect(both.surface).toEqual({ id: 'satin', color: getSurface('satin').defaultColor });
    expect(both.backdrop).toEqual({ id: 'velvet', color: getBackdrop('velvet').defaultColor });
    expect(withBackdrop(both, null).surface).toEqual(both.surface);
    expect(withSurface(both, null).backdrop).toEqual(both.backdrop);
  });

  it('остальные действия не трогают фон и поверхность', () => {
    const state = withBackdropColor(withBackdrop(withSurface(createDefaultState(), 'marble'), 'brick'), '#334455');
    expect(state.backdrop).toEqual({ id: 'brick', color: '#334455' });
    expect(withBackdrop(state, 'brick').surface).toEqual(state.surface);
    expect(withSurface(state, 'linen').backdrop).toEqual({ id: 'brick', color: '#334455' });
    expect(state.backdrop?.color).toBe('#334455');
  });

  it('validateState принимает v6 с фоном/поверхностью, нормализует цвет и не требует палитры', () => {
    const state: SceneState = {
      ...withBackdropColor(withSurface(createDefaultState(), 'pedestal_wood'), '#A1B2C3'),
      backdrop: { id: 'curtain', color: '#D4C5A6' },
      surface: { id: 'pedestal_wood', color: '#FEDCBA' },
    };
    const restored = validateState(JSON.parse(JSON.stringify(state)));
    expect(restored).toEqual({
      ...state,
      backdrop: { id: 'curtain', color: '#d4c5a6' },
      surface: { id: 'pedestal_wood', color: '#fedcba' },
    });
    // Свой цвет вне палитры допустим для любой записи.
    for (const id of BACKDROP_IDS) {
      expect(validateState({ ...createDefaultState(), backdrop: { id, color: '#010203' } })?.backdrop).toEqual({
        id,
        color: '#010203',
      });
    }
    for (const id of SURFACE_IDS) {
      expect(validateState({ ...createDefaultState(), surface: { id, color: '#fefefe' } })?.surface).toEqual({
        id,
        color: '#fefefe',
      });
    }
  });

  it.each([
    ['backdrop отсутствует', { backdrop: undefined }],
    ['surface отсутствует', { surface: undefined }],
    ['backdrop строкой', { backdrop: 'paper' }],
    ['surface числом', { surface: 3 }],
    ['backdrop массивом', { backdrop: [] }],
    ['backdrop без id', { backdrop: { color: '#ffffff' } }],
    ['backdrop без цвета', { backdrop: { id: 'paper' } }],
    ['backdrop с чужим id поверхности', { backdrop: { id: 'marble', color: '#ffffff' } }],
    ['surface с id фона', { surface: { id: 'paper', color: '#ffffff' } }],
    ['backdrop с id регистром', { backdrop: { id: 'Paper', color: '#ffffff' } }],
    ['surface с неизвестным id', { surface: { id: 'glass', color: '#ffffff' } }],
    ['backdrop с коротким цветом', { backdrop: { id: 'paper', color: '#fff' } }],
    ['backdrop с цветом без решётки', { backdrop: { id: 'paper', color: 'ffffff' } }],
    ['surface с цветом-мусором', { surface: { id: 'marble', color: '#zzzzzz' } }],
    ['surface с цветом-числом', { surface: { id: 'marble', color: 0xffffff } }],
    ['backdrop с цветом в верхнем регистре и пробелом', { backdrop: { id: 'paper', color: '#FFFFFF ' } }],
  ])('validateState отклоняет битый выбор: %s', (_name, patch) => {
    const raw = { ...createDefaultState(), ...patch };
    expect(validateState(raw)).toBeNull();
    expect(parseSceneState(JSON.stringify(raw))).toBeNull();
  });

  it('сохранение и загрузка сохраняют фон, поверхность и их цвета', () => {
    const storage = new MemoryStorage();
    let state = createDefaultState();
    state = withBackdrop(state, 'curtain');
    state = withBackdropColor(state, '#B77355');
    state = withSurface(state, 'pedestal_plaster');
    state = withSurfaceColor(state, '#5A5C60');
    expect(saveSceneState(storage, state)).toBe(true);
    const loaded = loadSceneState(storage);
    expect(loaded).toEqual(state);
    expect(loaded.backdrop).toEqual({ id: 'curtain', color: '#b77355' });
    expect(loaded.surface).toEqual({ id: 'pedestal_plaster', color: '#5a5c60' });
    const raw = JSON.parse(storage.data.get('studio-sveta.scene.v1') as string);
    expect(raw.version).toBe(8);
    expect(raw.backdrop).toEqual({ id: 'curtain', color: '#b77355' });
    expect(raw.surface).toEqual({ id: 'pedestal_plaster', color: '#5a5c60' });
  });
});

describe('миграция старых снимков в версию 6', () => {
  const v4 = {
    version: 4,
    yaw: 48,
    pitch: 5,
    zoom: 1.37,
    panX: 0.2,
    panY: -0.1,
    azimuth: 100,
    elevation: 20,
    primaryLight: { enabled: false, intensity: 85, color: 'warm' },
    secondLight: { enabled: true, intensity: 80, color: 'cool', azimuth: 210, elevation: -15 },
    subject: 'david',
    hasRotated: true,
  };
  const migratedV4 = {
    ...v4,
    version: 8,
    analysis: { mode: 'original', threshold: 50, squint: 0, mirrored: false },
    composition: { guide: 'none', frame: 'free', silhouette: false },
    primaryLight: { ...v4.primaryLight, type: 'sun', modifier: 'none' },
    secondLight: { ...v4.secondLight, type: 'sun', modifier: 'none' },
    thirdLight: null,
    backdrop: null,
    surface: null,
  };

  it('снимок v4 целиком сохраняется, лампам добавляются type/modifier, третьей лампы нет, фон и поверхность пустые, версия — 6', () => {
    const migrated = parseSceneState(JSON.stringify(v4));
    expect(migrated).toEqual(migratedV4);
    // Строгая проверка текущей версии старый снимок не принимает.
    expect(validateState(v4)).toBeNull();
    expect(validateState({ ...v4, version: 6 })).toBeNull();
    // loadSceneState читает мигрированный снимок и сохраняет все прежние поля.
    const storage = new MemoryStorage();
    storage.data.set('studio-sveta.scene.v1', JSON.stringify(v4));
    const loaded = loadSceneState(storage);
    expect(loaded).toEqual(migratedV4);
    expect(loaded.primaryLight).toEqual({ enabled: false, intensity: 85, color: 'warm', type: 'sun', modifier: 'none' });
    expect(loaded.secondLight).toEqual({ ...v4.secondLight, type: 'sun', modifier: 'none' });
    expect(loaded.thirdLight).toBeNull();
    expect(loaded.backdrop).toBeNull();
    expect(loaded.surface).toBeNull();
    expect(loaded.subject).toBe('david');
    expect(loaded.panX).toBe(0.2);
    expect(storage.writes).toBe(0);
  });

  it('снимок v4 не может протащить фон/поверхность: даже с лишними полями они становятся null', () => {
    const migrated = parseSceneState(
      JSON.stringify({
        ...v4,
        backdrop: { id: 'velvet', color: '#ffffff' },
        surface: { id: 'marble', color: '#000000' },
      }),
    );
    expect(migrated?.backdrop).toBeNull();
    expect(migrated?.surface).toBeNull();
    expect(migrated?.version).toBe(8);
  });

  it('прежние идентификаторы моделей в v4 по-прежнему нормализуются при миграции', () => {
    for (const legacy of ['aphrodite', 'faustina', 'model_woman', 'female_plaster']) {
      const migrated = parseSceneState(JSON.stringify({ ...v4, subject: legacy }));
      expect(migrated).toEqual({ ...migratedV4, subject: 'female_anatomy' });
    }
    const migratedMale = parseSceneState(JSON.stringify({ ...v4, subject: 'ilya' }));
    expect(migratedMale).toEqual({ ...migratedV4, subject: 'male_anatomy' });
  });

  it('битый снимок v4 не мигрирует', () => {
    expect(parseSceneState(JSON.stringify({ ...v4, zoom: 99 }))).toBeNull();
    expect(parseSceneState(JSON.stringify({ ...v4, subject: 'washington' }))).toBeNull();
    expect(parseSceneState(JSON.stringify({ ...v4, primaryLight: { enabled: 'да', intensity: 100, color: 'white' } }))).toBeNull();
    expect(parseSceneState(JSON.stringify({ version: 4 }))).toBeNull();
  });

  it('v1–v3 тоже приводятся ровно к версии 6 с пустыми фоном и поверхностью, третьей лампы нет', () => {
    const base = {
      yaw: 12,
      pitch: 5,
      zoom: 1.37,
      azimuth: 100,
      elevation: 20,
      hasRotated: true,
    };
    const v1 = parseSceneState(JSON.stringify({ version: 1, ...base }));
    expect(v1).toMatchObject({ version: 8, thirdLight: null, backdrop: null, surface: null, subject: 'head_structure', panX: 0, panY: 0 });
    expect(v1?.primaryLight).toMatchObject({ type: 'sun', modifier: 'softbox' });
    const v2 = parseSceneState(
      JSON.stringify({
        version: 2,
        ...base,
        panX: 0.2,
        panY: -0.1,
        primaryLight: { enabled: true, intensity: 100, color: 'white' },
        secondLight: null,
      }),
    );
    expect(v2).toMatchObject({ version: 8, thirdLight: null, backdrop: null, surface: null, subject: 'head_structure', panX: 0.2 });
    expect(v2?.primaryLight).toMatchObject({ type: 'sun', modifier: 'none' });
    const v3 = parseSceneState(
      JSON.stringify({
        version: 3,
        ...base,
        panX: 0.2,
        panY: -0.1,
        primaryLight: { enabled: true, intensity: 100, color: 'white' },
        secondLight: null,
        hairVisible: true,
      }),
    );
    expect(v3).toMatchObject({ version: 8, thirdLight: null, backdrop: null, surface: null, subject: 'head_structure' });
    expect(v3?.primaryLight).toMatchObject({ type: 'sun', modifier: 'none' });
    expect(v3 && 'hairVisible' in v3).toBe(false);
  });
});
