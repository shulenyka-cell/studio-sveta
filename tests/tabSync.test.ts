import { describe, expect, it } from 'vitest';
import { remoteSceneFromStorageEvent, type StorageEventLike } from '../src/tabSync';
import {
  STORAGE_KEY,
  createDefaultState,
  parseSceneState,
  saveSceneState,
  type SceneState,
  type StateStorage,
} from '../src/state';

/** Хранилище в памяти с тем же минимальным контрактом, что и localStorage. */
class MemoryStorage implements StateStorage {
  readonly data = new Map<string, string>();
  getItem(key: string): string | null {
    return this.data.has(key) ? (this.data.get(key) as string) : null;
  }
  setItem(key: string, value: string): void {
    this.data.set(key, value);
  }
}

function validState(overrides: Partial<SceneState> = {}): SceneState {
  return { ...createDefaultState(), ...overrides };
}

function storageEvent(serialized: string | null, key: string | null = STORAGE_KEY): StorageEventLike {
  return { key, newValue: serialized };
}

describe('remoteSceneFromStorageEvent: какие события storage относятся к сцене', () => {
  it('принимает только свой ключ: событие чужой записи не меняет сцену', () => {
    const serialized = JSON.stringify(validState({ yaw: 111, subject: 'apple' }));
    expect(remoteSceneFromStorageEvent(storageEvent(serialized))?.yaw).toBe(111);
    expect(remoteSceneFromStorageEvent(storageEvent(serialized, 'studio-sveta.other'))).toBeNull();
    expect(remoteSceneFromStorageEvent(storageEvent(serialized, 'studio-sveta.scene.v2'))).toBeNull();
    expect(remoteSceneFromStorageEvent(storageEvent(serialized, ''))).toBeNull();
    expect(remoteSceneFromStorageEvent(storageEvent(serialized, 'other-tab-key'))).toBeNull();
  });

  it('clear() (key=null) и удаление ключа (newValue=null) не дают сцену', () => {
    const serialized = JSON.stringify(validState());
    expect(remoteSceneFromStorageEvent({ key: null, newValue: null })).toBeNull();
    expect(remoteSceneFromStorageEvent({ key: null, newValue: serialized })).toBeNull();
    expect(remoteSceneFromStorageEvent({ key: STORAGE_KEY, newValue: null })).toBeNull();
  });

  it('ключ можно переопределить вторым аргументом, как у loadSceneState/saveSceneState', () => {
    const serialized = JSON.stringify(validState({ yaw: 222 }));
    expect(remoteSceneFromStorageEvent(storageEvent(serialized, 'custom.scene'), 'custom.scene')?.yaw).toBe(222);
    expect(remoteSceneFromStorageEvent(storageEvent(serialized, STORAGE_KEY), 'custom.scene')).toBeNull();
  });
});

describe('remoteSceneFromStorageEvent: битые и неполные снимки отклоняются целиком', () => {
  it.each([
    ['пустая строка', ''],
    ['незакрытый JSON', '{"version":6,'],
    ['не JSON', 'не снимок сцены'],
    ['JSON null', 'null'],
    ['JSON-массив', '[]'],
    ['JSON-число', '42'],
    ['JSON-строка', '"studio-sveta"'],
    ['пустой объект', '{}'],
    ['неизвестная версия 9', JSON.stringify({ ...createDefaultState(), version: 9 })],
    ['неизвестная версия 0', JSON.stringify({ ...createDefaultState(), version: 0 })],
    ['версия строкой', JSON.stringify({ ...createDefaultState(), version: '6' })],
  ])('возвращает null для снимка «%s»', (_name, serialized) => {
    expect(remoteSceneFromStorageEvent(storageEvent(serialized))).toBeNull();
  });

  it('неполный снимок версии 6 (нет thirdLight / backdrop / surface) не принимается', () => {
    const full = createDefaultState();
    const { thirdLight: _third, ...withoutThird } = full;
    const { backdrop: _backdrop, ...withoutBackdrop } = full;
    const { surface: _surface, ...withoutSurface } = full;
    void _third;
    void _backdrop;
    void _surface;
    expect(remoteSceneFromStorageEvent(storageEvent(JSON.stringify(withoutThird)))).toBeNull();
    expect(remoteSceneFromStorageEvent(storageEvent(JSON.stringify(withoutBackdrop)))).toBeNull();
    expect(remoteSceneFromStorageEvent(storageEvent(JSON.stringify(withoutSurface)))).toBeNull();
    const { analysis: _analysis, ...withoutAnalysis } = full;
    void _analysis;
    expect(remoteSceneFromStorageEvent(storageEvent(JSON.stringify(withoutAnalysis)))).toBeNull();
    const { composition: _composition, ...withoutComposition } = full;
    void _composition;
    expect(remoteSceneFromStorageEvent(storageEvent(JSON.stringify(withoutComposition)))).toBeNull();
    expect(remoteSceneFromStorageEvent(storageEvent(JSON.stringify(full)))).toEqual(full);
  });

  it('снимок с неизвестной моделью, фоном, цветом или выходом за границы отклоняется', () => {
    const bad = [
      { ...createDefaultState(), subject: 'houdon_unknown' },
      { ...createDefaultState(), backdrop: { id: 'no_such_backdrop', color: '#ece5d8' } },
      { ...createDefaultState(), surface: { id: 'marble', color: '#zzzzzz' } },
      { ...createDefaultState(), yaw: Number.NaN },
      { ...createDefaultState(), zoom: 99 },
      { ...createDefaultState(), primaryLight: { ...createDefaultState().primaryLight, color: '#12345' } },
    ];
    for (const snapshot of bad) {
      expect(remoteSceneFromStorageEvent(storageEvent(JSON.stringify(snapshot)))).toBeNull();
    }
  });

  it('не бросает исключение на пустом или неструктурном событии', () => {
    expect(remoteSceneFromStorageEvent(null as unknown as StorageEventLike)).toBeNull();
    expect(remoteSceneFromStorageEvent(undefined as unknown as StorageEventLike)).toBeNull();
    expect(remoteSceneFromStorageEvent({} as unknown as StorageEventLike)).toBeNull();
    expect(remoteSceneFromStorageEvent({ key: STORAGE_KEY, newValue: 42 } as unknown as StorageEventLike)).toBeNull();
  });
});

describe('remoteSceneFromStorageEvent: актуальный снимок версии 6', () => {
  it('возвращает сцену другой вкладки целиком: яблоко, бумага, поворот и третья лампа', () => {
    const saved: SceneState = {
      ...createDefaultState(),
      yaw: 72.25,
      pitch: 6,
      zoom: 1.4,
      panX: 0.2,
      panY: -0.1,
      subject: 'apple',
      backdrop: { id: 'paper', color: '#ECE5D8' },
      surface: { id: 'marble', color: '#34373C' },
      thirdLight: {
        enabled: false,
        intensity: 35,
        color: '#AA00FF',
        azimuth: 240,
        elevation: 8,
        type: 'spot',
        modifier: 'beauty',
      },
      hasRotated: true,
    };
    const storage = new MemoryStorage();
    expect(saveSceneState(storage, saved)).toBe(true);
    const incoming = remoteSceneFromStorageEvent(storageEvent(storage.getItem(STORAGE_KEY)));
    expect(incoming).toEqual({
      ...saved,
      backdrop: { id: 'paper', color: '#ece5d8' },
      surface: { id: 'marble', color: '#34373c' },
      thirdLight: { ...saved.thirdLight, color: '#aa00ff' },
    });
    // Это независимый разобранный объект, а не ссылка на исходный state.
    expect(incoming).not.toBe(saved);
    expect(incoming?.primaryLight).not.toBe(saved.primaryLight);
    expect(incoming?.backdrop).not.toBe(saved.backdrop);
    expect(incoming?.thirdLight).not.toBe(saved.thirdLight);
    // Повторное событие с тем же снимком даёт то же значение (разбор без побочных эффектов).
    expect(remoteSceneFromStorageEvent(storageEvent(storage.getItem(STORAGE_KEY)))).toEqual(incoming);
  });

  it('сцена по умолчанию и сцена с фоном «Бумага» читаются из события так же, как parseSceneState', () => {
    const snapshots = [
      validState(),
      validState({ subject: 'apple', backdrop: { id: 'paper', color: '#ece5d8' }, hasRotated: true }),
      validState({ yaw: 370, pitch: 24, zoom: 0.55, panX: 4, panY: -4, secondLight: { ...createDefaultState().primaryLight, azimuth: 120, elevation: 24 } }),
    ];
    for (const snapshot of snapshots) {
      const serialized = JSON.stringify(snapshot);
      expect(remoteSceneFromStorageEvent(storageEvent(serialized))).toEqual(parseSceneState(serialized));
    }
  });
});

describe('remoteSceneFromStorageEvent: старые снимки мигрируют в версию 6', () => {
  it('снимок версии 1: ракурс и свет сохраняются, фон и поверхность пустые', () => {
    const legacy = {
      version: 1,
      yaw: 48,
      pitch: 5,
      zoom: 1.37,
      azimuth: 100,
      elevation: 20,
      hasRotated: true,
    };
    const incoming = remoteSceneFromStorageEvent(storageEvent(JSON.stringify(legacy)));
    expect(incoming).toEqual({
      version: 8,
      analysis: { mode: 'original', threshold: 50, squint: 0, mirrored: false },
      composition: { guide: 'none', frame: 'free', silhouette: false },
      yaw: 48,
      pitch: 5,
      zoom: 1.37,
      panX: 0,
      panY: 0,
      azimuth: 100,
      elevation: 20,
      primaryLight: { enabled: true, intensity: 100, color: 'white', type: 'sun', modifier: 'softbox' },
      secondLight: null,
      thirdLight: null,
      subject: 'head_structure',
      backdrop: null,
      surface: null,
      hasRotated: true,
    });
  });

  it('снимок версии 5 ветки света (thirdLight без backdrop/surface) получает пустые фон и поверхность', () => {
    const legacy = {
      version: 5,
      yaw: 48,
      pitch: 5,
      zoom: 1.37,
      panX: 0.2,
      panY: -0.1,
      azimuth: 100,
      elevation: 20,
      primaryLight: { enabled: true, intensity: 85, color: '#AA00FF', type: 'sun', modifier: 'octabox' },
      secondLight: { enabled: true, intensity: 70, color: 'warm', azimuth: 210, elevation: -15, type: 'bulb', modifier: 'softbox' },
      thirdLight: null,
      subject: 'apple',
      hasRotated: true,
    };
    const serialized = JSON.stringify(legacy);
    const incoming = remoteSceneFromStorageEvent(storageEvent(serialized));
    expect(incoming).toEqual(parseSceneState(serialized));
    expect(incoming).toMatchObject({
      version: 8,
      analysis: { mode: 'original', threshold: 50, squint: 0, mirrored: false },
      composition: { guide: 'none', frame: 'free', silhouette: false },
      yaw: 48,
      pitch: 5,
      subject: 'apple',
      thirdLight: null,
      backdrop: null,
      surface: null,
      hasRotated: true,
    });
    expect(incoming?.primaryLight).toEqual({ enabled: true, intensity: 85, color: '#aa00ff', type: 'sun', modifier: 'octabox' });
    expect(incoming?.secondLight).toEqual({
      enabled: true,
      intensity: 70,
      color: 'warm',
      azimuth: 210,
      elevation: -15,
      type: 'bulb',
      modifier: 'softbox',
    });
  });

  it('снимок версии 5 ветки фона (backdrop/surface без thirdLight) сохраняет бумагу и получает thirdLight=null', () => {
    const legacy = {
      version: 5,
      yaw: 350,
      pitch: -8,
      zoom: 1.2,
      panX: -0.2,
      panY: 0.1,
      azimuth: 322,
      elevation: 36,
      primaryLight: { enabled: true, intensity: 100, color: 'warm' },
      secondLight: { enabled: true, intensity: 65, color: 'cool', azimuth: 120, elevation: 24 },
      subject: 'apple',
      backdrop: { id: 'paper', color: '#ECE5D8' },
      surface: null,
      hasRotated: true,
    };
    const serialized = JSON.stringify(legacy);
    const incoming = remoteSceneFromStorageEvent(storageEvent(serialized));
    expect(incoming).toEqual(parseSceneState(serialized));
    expect(incoming).toMatchObject({
      version: 8,
      analysis: { mode: 'original', threshold: 50, squint: 0, mirrored: false },
      composition: { guide: 'none', frame: 'free', silhouette: false },
      yaw: 350,
      subject: 'apple',
      thirdLight: null,
      backdrop: { id: 'paper', color: '#ece5d8' },
      surface: null,
      hasRotated: true,
    });
    expect(incoming?.primaryLight).toEqual({ enabled: true, intensity: 100, color: 'warm', type: 'sun', modifier: 'none' });
    expect(incoming?.secondLight).toEqual({
      enabled: true,
      intensity: 65,
      color: 'cool',
      azimuth: 120,
      elevation: 24,
      type: 'sun',
      modifier: 'none',
    });
  });

  it('смешанный снимок версии 5 (есть и thirdLight, и backdrop/surface) отклоняется', () => {
    const mixed = {
      ...createDefaultState(),
      version: 5,
      thirdLight: null,
      backdrop: { id: 'paper', color: '#ece5d8' },
      surface: null,
    };
    expect(remoteSceneFromStorageEvent(storageEvent(JSON.stringify(mixed)))).toBeNull();
  });
});
