/**
 * Панель «Сцена» (этап 7): три вкладки — «Модель» (прежняя панель выбора
 * модели), «Фон» и «Поверхность». Здесь только интерфейс: карточки каталога из
 * environment.ts, вкладки с ARIA-ролями, палитры и выбор своего цвета.
 *
 * Состоянием по-прежнему владеет main.ts: панель сообщает о намерениях через
 * колбэки (onChange с готовым новым SceneState), а sync(state) отражает
 * актуальное состояние после любого действия, отмены и загрузки. Список
 * моделей (#model-grid) и его карточки остаются статической разметкой.
 */

import {
  BACKDROPS,
  PEDESTAL_IDS,
  SURFACE_PLANE_IDS,
  colorName,
  getBackdrop,
  getSurface,
  isBackdropId,
  isSurfaceId,
  type BackdropId,
  type EnvironmentEntryBase,
  type SurfaceId,
} from './environment';
import {
  withBackdrop,
  withBackdropColor,
  withSurface,
  withSurfaceColor,
  type SceneState,
} from './state';

export type SceneTab = 'model' | 'backdrop' | 'surface';

export interface ScenePanelCallbacks {
  /** Актуальное состояние прямо сейчас (панель не хранит свою копию для вычислений). */
  getState(): SceneState;
  /** Новое состояние и необязательный текст озвучки для VoiceOver. */
  onChange(next: SceneState, announcement?: string): void;
  /** Начало/конец непрерывной операции выбора цвета пикером (один шаг истории). */
  onOperationStart(kind: 'picker'): void;
  onOperationEnd(kind: 'picker'): void;
  /** Нажата кнопка «Готово». */
  onClose(): void;
  /** Активная вкладка изменилась (только интерфейс, не история и не сохранение). */
  onTabChange?(tab: SceneTab): void;
}

const TABS: readonly SceneTab[] = ['model', 'backdrop', 'surface'];
const CHECK_PATH = 'M5 12.5l4.2 4.2L19 6.8';

function need<T extends Element>(root: ParentNode, selector: string): T {
  const element = root.querySelector<T>(selector);
  if (!element) throw new Error(`В панели «Сцена» не найден элемент ${selector}`);
  return element;
}

function isTab(value: string | undefined): value is SceneTab {
  return value === 'model' || value === 'backdrop' || value === 'surface';
}

/** Создаёт кнопку-карточку выбора с миниатюрой-образцом фактуры. */
function makeChoiceCard(options: {
  id: string;
  attribute: 'data-backdrop' | 'data-surface';
  value: string;
  name: string;
  kind: string;
  label: string;
  swatchClass: string;
  palette: readonly string[];
}): HTMLButtonElement {
  const button = document.createElement('button');
  button.id = options.id;
  button.className = 'scene-choice-card';
  button.type = 'button';
  button.setAttribute(options.attribute, options.value);
  button.setAttribute('aria-pressed', 'false');
  button.setAttribute('aria-label', options.label);

  const swatch = document.createElement('span');
  swatch.className = `scene-choice-swatch scene-swatch ${options.swatchClass}`;
  swatch.setAttribute('aria-hidden', 'true');
  swatch.style.setProperty('--sw-a', options.palette[0] ?? '#8b8e92');
  swatch.style.setProperty('--sw-b', options.palette[1] ?? '#6c6f73');
  swatch.style.setProperty('--sw-c', options.palette[2] ?? '#a5a8ac');

  const name = document.createElement('span');
  name.className = 'scene-choice-name';
  name.textContent = options.name;

  const kind = document.createElement('span');
  kind.className = 'scene-choice-kind';
  kind.textContent = options.kind;

  const check = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  check.setAttribute('class', 'model-check');
  check.setAttribute('viewBox', '0 0 24 24');
  check.setAttribute('aria-hidden', 'true');
  check.setAttribute('focusable', 'false');
  const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  path.setAttribute('d', CHECK_PATH);
  check.append(path);

  button.append(swatch, name, kind, check);
  return button;
}

/** Карточки одной записи каталога (фон или поверхность). */
function entryCard(
  attribute: 'data-backdrop' | 'data-surface',
  prefix: string,
  entry: EnvironmentEntryBase<string>,
  extraClass = '',
): HTMLButtonElement {
  return makeChoiceCard({
    id: `${prefix}-card-${entry.id}`,
    attribute,
    value: entry.id,
    name: entry.name,
    kind: entry.caption,
    label: `${entry.name} — ${entry.hint}`,
    swatchClass: `scene-swatch--${entry.material}${extraClass}`,
    palette: entry.palette,
  });
}

interface ColorSectionDom {
  section: HTMLElement;
  palette: HTMLElement;
  picker: HTMLInputElement;
  current: HTMLElement;
}

export class ScenePanel {
  private readonly dom: {
    panel: HTMLElement;
    tabs: HTMLButtonElement[];
    panes: Record<SceneTab, HTMLElement>;
    backdropCards: HTMLButtonElement[];
    surfaceCards: HTMLButtonElement[];
    backdropColor: ColorSectionDom;
    surfaceColor: ColorSectionDom;
  };
  private readonly callbacks: ScenePanelCallbacks;
  private currentTab: SceneTab = 'model';
  /** Какой фон/поверхность сейчас отрисованы в палитрах (чтобы не пересоздавать кнопки). */
  private paletteBackdropId: BackdropId | null = null;
  private paletteSurfaceId: SurfaceId | null = null;
  private backdropPickerActive = false;
  private surfacePickerActive = false;

  constructor(panel: HTMLElement, initialState: SceneState, callbacks: ScenePanelCallbacks) {
    this.callbacks = callbacks;
    const tabs = Array.from(panel.querySelectorAll<HTMLButtonElement>('[data-scene-tab]'));
    if (tabs.length !== TABS.length) throw new Error('В панели «Сцена» должны быть три вкладки');
    const panes = {
      model: need<HTMLElement>(panel, '#scene-pane-model'),
      backdrop: need<HTMLElement>(panel, '#scene-pane-backdrop'),
      surface: need<HTMLElement>(panel, '#scene-pane-surface'),
    };

    // Карточки строятся из каталога: «Без …» + все фоны / плоскости / постаменты.
    const backdropGrid = need<HTMLElement>(panel, '#backdrop-grid');
    const backdropCards: HTMLButtonElement[] = [
      makeChoiceCard({
        id: 'backdrop-card-none',
        attribute: 'data-backdrop',
        value: 'none',
        name: 'Без фона',
        kind: 'прежний серый вид',
        label: 'Без фона — прежний серый вид',
        swatchClass: 'scene-swatch--none',
        palette: ['#a4a6a8', '#787a7d', '#6a6c6f'],
      }),
      ...BACKDROPS.map((entry) => entryCard('data-backdrop', 'backdrop', entry)),
    ];
    backdropGrid.replaceChildren(...backdropCards);

    const planeGrid = need<HTMLElement>(panel, '#surface-grid-planes');
    const planeCards = SURFACE_PLANE_IDS.map((id) => entryCard('data-surface', 'surface', getSurface(id)));
    planeGrid.replaceChildren(...planeCards);

    const pedestalGrid = need<HTMLElement>(panel, '#surface-grid-pedestals');
    const pedestalCards = PEDESTAL_IDS.map((id) => entryCard('data-surface', 'surface', getSurface(id)));
    pedestalGrid.replaceChildren(...pedestalCards);

    const surfaceNoneCard = makeChoiceCard({
        id: 'surface-card-none',
        attribute: 'data-surface',
        value: 'none',
        name: 'Без поверхности',
        kind: 'модель как раньше',
        label: 'Без поверхности — модель как раньше',
        swatchClass: 'scene-swatch--none',
        palette: ['#a4a6a8', '#787a7d', '#6a6c6f'],
      });
    need<HTMLElement>(panel, '#surface-none-row').replaceChildren(surfaceNoneCard);
    const surfaceCards: HTMLButtonElement[] = [
      surfaceNoneCard,
      ...planeCards,
      ...pedestalCards,
    ];

    const colorSection = (prefix: 'backdrop' | 'surface'): ColorSectionDom => ({
      section: need<HTMLElement>(panel, `#${prefix}-color`),
      palette: need<HTMLElement>(panel, `#${prefix}-palette`),
      picker: need<HTMLInputElement>(panel, `#${prefix}-color-picker`),
      current: need<HTMLElement>(panel, `#${prefix}-current`),
    });

    this.dom = {
      panel,
      tabs,
      panes,
      backdropCards,
      surfaceCards,
      backdropColor: colorSection('backdrop'),
      surfaceColor: colorSection('surface'),
    };

    /* --- Вкладки: клик и клавиатура (стрелки/Home/End, roving tabindex). --- */
    for (const tab of tabs) {
      tab.addEventListener('click', () => {
        const value = tab.dataset.sceneTab;
        if (isTab(value)) this.setTab(value);
      });
    }
    const tablist = need<HTMLElement>(panel, '.scene-tabs');
    tablist.addEventListener('keydown', this.onTabListKeyDown);

    /* --- Карточки выбора. --- */
    for (const card of backdropCards) {
      card.addEventListener('click', () => this.onBackdropCard(card));
    }
    for (const card of surfaceCards) {
      card.addEventListener('click', () => this.onSurfaceCard(card));
    }

    /* --- Палитры (события делегированы контейнерам — кнопки пересоздаются). --- */
    this.dom.backdropColor.palette.addEventListener('click', (event) => {
      const target = (event.target as Element | null)?.closest<HTMLButtonElement>('button[data-backdrop-color]');
      const hex = target?.dataset.backdropColor;
      if (!hex) return;
      const state = this.callbacks.getState();
      const next = withBackdropColor(state, hex);
      if (next !== state) this.callbacks.onChange(next, `Цвет фона: ${colorName(hex)}, ${hex}.`);
    });
    this.dom.surfaceColor.palette.addEventListener('click', (event) => {
      const target = (event.target as Element | null)?.closest<HTMLButtonElement>('button[data-surface-color]');
      const hex = target?.dataset.surfaceColor;
      if (!hex) return;
      const state = this.callbacks.getState();
      const next = withSurfaceColor(state, hex);
      if (next !== state) this.callbacks.onChange(next, `Цвет поверхности: ${colorName(hex)}, ${hex}.`);
    });

    /* --- Свой цвет: input — живое обновление сцены, change — один шаг истории. --- */
    this.bindPicker('backdrop', this.dom.backdropColor.picker);
    this.bindPicker('surface', this.dom.surfaceColor.picker);

    need<HTMLButtonElement>(panel, '#model-done').addEventListener('click', () => this.callbacks.onClose());

    this.setTab(this.currentTab, false, false);
    this.sync(initialState);
  }

  /** Активная сейчас вкладка панели. */
  get activeTab(): SceneTab {
    return this.currentTab;
  }

  /**
   * Переключает вкладку (без изменения истории/состояния сцены). При focus =
   * true переводит фокус на кнопку вкладки — для стрелок и Home/End.
   */
  setTab(tab: SceneTab, focus = false, notify = true): void {
    this.currentTab = tab;
    for (const button of this.dom.tabs) {
      const value = button.dataset.sceneTab;
      const selected = value === tab;
      button.setAttribute('aria-selected', String(selected));
      button.tabIndex = selected ? 0 : -1;
      button.classList.toggle('is-active', selected);
      if (selected && focus) button.focus({ preventScroll: true });
    }
    for (const name of TABS) this.dom.panes[name].hidden = name !== tab;
    if (notify) this.callbacks.onTabChange?.(tab);
  }

  private readonly onTabListKeyDown = (event: KeyboardEvent): void => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const current = this.currentTab;
    const index = TABS.indexOf(current);
    let next: SceneTab | null = null;
    switch (event.key) {
      case 'ArrowRight':
      case 'ArrowDown':
        next = TABS[(index + 1) % TABS.length] as SceneTab;
        break;
      case 'ArrowLeft':
      case 'ArrowUp':
        next = TABS[(index - 1 + TABS.length) % TABS.length] as SceneTab;
        break;
      case 'Home':
        next = TABS[0] as SceneTab;
        break;
      case 'End':
        next = TABS[TABS.length - 1] as SceneTab;
        break;
      default:
        break;
    }
    if (!next) return;
    // Стрелки/Home/End внутри вкладок не должны уходить в глобальные горячие клавиши.
    event.preventDefault();
    event.stopPropagation();
    this.setTab(next, true);
  };

  private onBackdropCard(card: HTMLButtonElement): void {
    const value = card.dataset.backdrop;
    const state = this.callbacks.getState();
    if (value === 'none') {
      const next = withBackdrop(state, null);
      if (next !== state) this.callbacks.onChange(next, 'Фон убран.');
      return;
    }
    if (!isBackdropId(value)) return;
    const next = withBackdrop(state, value);
    if (next === state) return;
    this.callbacks.onChange(next, `Фон: ${getBackdrop(value).name}.`);
  }

  private onSurfaceCard(card: HTMLButtonElement): void {
    const value = card.dataset.surface;
    const state = this.callbacks.getState();
    if (value === 'none') {
      const next = withSurface(state, null);
      if (next !== state) this.callbacks.onChange(next, 'Поверхность убрана.');
      return;
    }
    if (!isSurfaceId(value)) return;
    const next = withSurface(state, value);
    if (next === state) return;
    this.callbacks.onChange(next, `Поверхность: ${getSurface(value).name}.`);
  }

  private bindPicker(kind: 'backdrop' | 'surface', picker: HTMLInputElement): void {
    const apply = (announce: boolean): void => {
      const state = this.callbacks.getState();
      const next = kind === 'backdrop' ? withBackdropColor(state, picker.value) : withSurfaceColor(state, picker.value);
      if (next === state) return;
      const message = announce
        ? `${kind === 'backdrop' ? 'Цвет фона' : 'Цвет поверхности'}: ${colorName(picker.value)}, ${picker.value}.`
        : undefined;
      this.callbacks.onChange(next, message);
    };
    picker.addEventListener('input', () => {
      const active = kind === 'backdrop' ? this.backdropPickerActive : this.surfacePickerActive;
      if (!active) {
        if (kind === 'backdrop') this.backdropPickerActive = true;
        else this.surfacePickerActive = true;
        this.callbacks.onOperationStart('picker');
      }
      apply(false);
    });
    picker.addEventListener('change', () => {
      apply(true);
      this.endPicker(kind);
    });
  }

  /** Закрывает непрерывную операцию пикера (change, закрытие панели, отмена). */
  endPicker(kind: 'backdrop' | 'surface'): void {
    const active = kind === 'backdrop' ? this.backdropPickerActive : this.surfacePickerActive;
    if (!active) return;
    if (kind === 'backdrop') this.backdropPickerActive = false;
    else this.surfacePickerActive = false;
    this.callbacks.onOperationEnd('picker');
  }

  /** Закрыть обе операции пикеров (вызывается main.ts при закрытии панели/ошибке). */
  endAllPickers(): void {
    this.endPicker('backdrop');
    this.endPicker('surface');
  }

  /** Кнопки палитры для выбранной записи; пересоздаются только при смене записи. */
  private renderPalette(
    container: HTMLElement,
    entry: EnvironmentEntryBase<string>,
    attribute: 'data-backdrop-color' | 'data-surface-color',
  ): void {
    const buttons = entry.palette.map((hex) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'scene-palette-chip';
      button.setAttribute(attribute, hex);
      button.setAttribute('aria-pressed', 'false');
      button.setAttribute('aria-label', `${colorName(hex)}, ${hex}`);
      button.title = `${colorName(hex)} · ${hex}`;
      button.style.setProperty('--chip', hex);
      const dot = document.createElement('span');
      dot.className = 'scene-palette-dot';
      dot.setAttribute('aria-hidden', 'true');
      button.append(dot);
      return button;
    });
    container.replaceChildren(...buttons);
  }

  private syncColorSection(
    dom: ColorSectionDom,
    entry: EnvironmentEntryBase<string> | null,
    color: string | null,
    attribute: 'data-backdrop-color' | 'data-surface-color',
  ): void {
    const active = entry !== null && color !== null;
    dom.section.hidden = !active;
    if (!active || !entry || !color) return;
    for (const button of dom.palette.querySelectorAll<HTMLButtonElement>(`button[${attribute}]`)) {
      button.setAttribute('aria-pressed', String(button.getAttribute(attribute) === color));
    }
    if (dom.picker.value !== color) dom.picker.value = color;
    dom.current.textContent = `${entry.name} · ${colorName(color)} ${color}`;
  }

  /** Отражает состояние сцены: выбранные карточки, секции цвета, палитры, пикеры. */
  sync(state: SceneState): void {
    const backdropValue = state.backdrop?.id ?? 'none';
    for (const card of this.dom.backdropCards) {
      card.setAttribute('aria-pressed', String(card.dataset.backdrop === backdropValue));
    }
    const surfaceValue = state.surface?.id ?? 'none';
    for (const card of this.dom.surfaceCards) {
      card.setAttribute('aria-pressed', String(card.dataset.surface === surfaceValue));
    }

    const backdrop = state.backdrop;
    if (backdrop) {
      if (this.paletteBackdropId !== backdrop.id) {
        this.paletteBackdropId = backdrop.id;
        this.renderPalette(this.dom.backdropColor.palette, getBackdrop(backdrop.id), 'data-backdrop-color');
      }
    } else {
      this.paletteBackdropId = null;
      this.dom.backdropColor.palette.replaceChildren();
    }
    this.syncColorSection(
      this.dom.backdropColor,
      backdrop ? getBackdrop(backdrop.id) : null,
      backdrop?.color ?? null,
      'data-backdrop-color',
    );

    const surface = state.surface;
    if (surface) {
      if (this.paletteSurfaceId !== surface.id) {
        this.paletteSurfaceId = surface.id;
        this.renderPalette(this.dom.surfaceColor.palette, getSurface(surface.id), 'data-surface-color');
      }
    } else {
      this.paletteSurfaceId = null;
      this.dom.surfaceColor.palette.replaceChildren();
    }
    this.syncColorSection(
      this.dom.surfaceColor,
      surface ? getSurface(surface.id) : null,
      surface?.color ?? null,
      'data-surface-color',
    );
  }
}
