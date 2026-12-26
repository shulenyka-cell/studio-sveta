/**
 * Вкладка «Композиция» панели «Анализ» (этап 23) и отрисовка SVG-оверлея.
 *
 * Как и AnalysisPanel, панель ничего не хранит из сцены и истории: она
 * отражает состояние (sync) и сообщает о намерениях через колбэки. Здесь же
 * живёт чистая DOM-отрисовка статичного SVG-слоя: направляющие, рамка
 * формата с лёгким затемнением вне неё, линия визира с дугой угла и маркер
 * пипетки. WebGL-рендерер этот слой не видит и не перерисовывается на кадр
 * сцены.
 */

import {
  FRAME_FORMAT_LABELS,
  FRAME_INSET,
  fitFrameRect,
  guideSegments,
  isFrameFormat,
  isGuideId,
  type FrameFormat,
  type GuideId,
  type GuideSegment,
  type Point,
  type Rect,
  type SegmentMeasure,
} from './composition';
import {
  withCompositionFrame,
  withCompositionGuide,
  withCompositionReset,
  withCompositionSilhouette,
  withViewCentered,
  withZoomReset,
  type SceneState,
} from './state';
import type { SightingAxisLabel } from './sighting';

export type CompositionTool = 'sighting' | 'picker' | null;
export type CompositionTab = 'tone' | 'composition';

/** Пустой readout: короткая подсказка, когда инструмент ещё не выбран. */
export const COMPOSITION_READOUT_IDLE = 'Выберите инструмент';
export const COMPOSITION_READOUT_SIGHTING = 'Проведите по кадру: две точки · Shift или удержание — углы 45°';
export const COMPOSITION_READOUT_PICKER = 'Нажмите на точку кадра';

/** Состояние компактных кнопок кадрирования: чистая функция для тестов и syncViewControls. */
export interface ViewControlsDisabled {
  /** «По центру» недоступна, когда кадр уже в центре (panX = panY = 0). */
  centerDisabled: boolean;
  /** «Сброс масштаба» недоступна, когда масштаб уже исходный (zoom = 1). */
  zoomResetDisabled: boolean;
}

/**
 * По какому состоянию гаснут кнопки «По центру» и «Сброс масштаба». Обе
 * зависят только от кадрирования: ракурс, свет и настройки композиции на них
 * не влияют, поэтому вызов дешёвый и пригоден для жестового пути.
 */
export function viewControlsDisabled(
  state: Pick<SceneState, 'panX' | 'panY' | 'zoom'>,
): ViewControlsDisabled {
  return {
    centerDisabled: state.panX === 0 && state.panY === 0,
    zoomResetDisabled: state.zoom === 1,
  };
}

export interface CompositionPanelCallbacks {
  getState(): SceneState;
  /** Новое состояние сцены: main.ts применяет его общим onPanelChange (история/сохранение). */
  onChange(next: SceneState): void;
  /** Короткая озвучка дискретных действий (общий sr-status). */
  onAnnounce(text: string): void;
  /** Активный инструмент: визир, пипетка или none (взаимоисключающие). */
  onToolChange(tool: CompositionTool): void;
  /** «Сбросить композицию»: main.ts снимает инструменты, линию/пробу и чистит readout. */
  onResetTools(): void;
  /** Переключена вкладка «Тон»/«Композиция». */
  onTabChange?(tab: CompositionTab): void;
  /** Переключён магнит привязки визира к углам 45° (временное UI, не история). */
  onSnapChange?(enabled: boolean): void;
}

interface CompositionPanelDom {
  panel: HTMLElement;
  tabs: HTMLButtonElement[];
  panels: Record<CompositionTab, HTMLElement | null>;
  guideButtons: HTMLButtonElement[];
  frameButtons: HTMLButtonElement[];
  sighting: HTMLButtonElement;
  snap: HTMLButtonElement;
  picker: HTMLButtonElement;
  silhouette: HTMLButtonElement;
  reset: HTMLButtonElement;
  center: HTMLButtonElement;
  zoomReset: HTMLButtonElement;
  readout: HTMLElement;
}

function need<T extends Element>(root: ParentNode, selector: string): T {
  const element = root.querySelector<T>(selector);
  if (!element) throw new Error(`В панели композиции не найден элемент ${selector}`);
  return element;
}

function tabOf(button: HTMLButtonElement): CompositionTab | null {
  const value = button.dataset.analysisTab;
  return value === 'tone' || value === 'composition' ? value : null;
}

export class CompositionPanel {
  private readonly dom: CompositionPanelDom;
  private readonly callbacks: CompositionPanelCallbacks;
  private tab: CompositionTab = 'tone';
  private tool: CompositionTool = null;
  private snapMagnet = false;

  constructor(panel: HTMLElement, initialState: SceneState, callbacks: CompositionPanelCallbacks) {
    this.callbacks = callbacks;
    this.dom = {
      panel,
      tabs: Array.from(panel.querySelectorAll<HTMLButtonElement>('[data-analysis-tab]')),
      panels: {
        tone: panel.querySelector<HTMLElement>('#analysis-tabpanel-tone'),
        composition: panel.querySelector<HTMLElement>('#analysis-tabpanel-composition'),
      },
      guideButtons: Array.from(panel.querySelectorAll<HTMLButtonElement>('[data-composition-guide]')),
      frameButtons: Array.from(panel.querySelectorAll<HTMLButtonElement>('[data-composition-frame]')),
      sighting: need<HTMLButtonElement>(panel, '#composition-sighting'),
      snap: need<HTMLButtonElement>(panel, '#composition-snap'),
      picker: need<HTMLButtonElement>(panel, '#composition-picker'),
      silhouette: need<HTMLButtonElement>(panel, '#composition-silhouette'),
      reset: need<HTMLButtonElement>(panel, '#composition-reset'),
      center: need<HTMLButtonElement>(panel, '#composition-center'),
      zoomReset: need<HTMLButtonElement>(panel, '#composition-zoom-reset'),
      readout: need<HTMLElement>(panel, '#composition-readout'),
    };

    for (const tabButton of this.dom.tabs) {
      tabButton.addEventListener('click', () => {
        const next = tabOf(tabButton);
        if (next) this.setTab(next);
      });
      tabButton.addEventListener('keydown', (event) => this.onTabKeydown(event, tabButton));
    }
    for (const button of this.dom.guideButtons) {
      button.addEventListener('click', () => this.onGuideClick(button));
    }
    for (const button of this.dom.frameButtons) {
      button.addEventListener('click', () => this.onFrameClick(button));
    }
    this.dom.sighting.addEventListener('click', () => this.onToolClick('sighting'));
    this.dom.snap.addEventListener('click', this.onSnapClick);
    this.dom.picker.addEventListener('click', () => this.onToolClick('picker'));
    this.dom.silhouette.addEventListener('click', this.onSilhouetteClick);
    this.dom.reset.addEventListener('click', this.onResetClick);
    this.dom.center.addEventListener('click', this.onCenterClick);
    this.dom.zoomReset.addEventListener('click', this.onZoomResetClick);

    this.reflectTab();
    this.reflectTool();
    this.reflectSnap();
    this.sync(initialState);
  }

  get activeTool(): CompositionTool {
    return this.tool;
  }

  get activeTab(): CompositionTab {
    return this.tab;
  }

  /** Постоянная привязка визира к углам 45° (кнопка-магнит). В сцену и историю не пишется. */
  get snapEnabled(): boolean {
    return this.snapMagnet;
  }

  /** Меняет вкладку; уход с «Композиции» снимает активный инструмент (без шага истории). */
  setTab(tab: CompositionTab, focusTab = false): void {
    if (tab !== this.tab) {
      this.tab = tab;
      if (tab !== 'composition' && this.tool !== null) {
        this.tool = null;
        this.reflectTool();
        this.callbacks.onToolChange(null);
      }
      this.callbacks.onTabChange?.(tab);
    }
    this.reflectTab();
    if (focusTab) this.tabButton(tab)?.focus({ preventScroll: true });
  }

  /** Приводит чипы, переключатели и подписи в соответствие со снимком сцены. */
  sync(state: SceneState): void {
    const composition = state.composition;
    for (const button of this.dom.guideButtons) {
      const active = button.dataset.compositionGuide === composition.guide;
      button.setAttribute('aria-pressed', active ? 'true' : 'false');
      button.classList.toggle('is-active', active);
    }
    for (const button of this.dom.frameButtons) {
      const active = button.dataset.compositionFrame === composition.frame;
      button.setAttribute('aria-pressed', active ? 'true' : 'false');
      button.classList.toggle('is-active', active);
    }
    this.dom.silhouette.setAttribute('aria-pressed', composition.silhouette ? 'true' : 'false');
    this.dom.silhouette.classList.toggle('is-active', composition.silhouette);
    this.dom.panel.dataset.compositionGuide = composition.guide;
    this.dom.panel.dataset.compositionFrame = composition.frame;
    this.dom.panel.dataset.compositionSilhouette = composition.silhouette ? 'true' : 'false';
    this.syncViewControls(state);
  }

  /**
   * Лёгкая синхронизация только двух кнопок кадрирования. Вызывается из
   * sync() и из жестового пути main.ts (applyView) после каждого изменения
   * zoom/pan; не перерисовывает SVG и не трогает остальные элементы панели.
   */
  syncViewControls(state: Pick<SceneState, 'panX' | 'panY' | 'zoom'>): void {
    const { centerDisabled, zoomResetDisabled } = viewControlsDisabled(state);
    this.dom.center.disabled = centerDisabled;
    this.dom.center.setAttribute('aria-disabled', centerDisabled ? 'true' : 'false');
    this.dom.zoomReset.disabled = zoomResetDisabled;
    this.dom.zoomReset.setAttribute('aria-disabled', zoomResetDisabled ? 'true' : 'false');
  }

  /**
   * Обновляет readout (role=status, aria-live=polite). data-* дублируют
   * результат для проверок и не являются состоянием сцены.
   */
  setReadout(text: string, data: Record<string, string | number> = {}): void {
    const readout = this.dom.readout;
    readout.textContent = text;
    for (const key of Object.keys(readout.dataset)) delete readout.dataset[key];
    for (const [key, value] of Object.entries(data)) {
      if (key === 'color') readout.style.setProperty('--sample-color', String(value));
      else readout.dataset[key] = String(value);
    }
    if (!('color' in data)) readout.style.removeProperty('--sample-color');
  }

  /** Программно снимает активный инструмент (закрытие панели, Escape, «Для рисования»). */
  deactivateTools(): void {
    if (this.tool === null) return;
    this.tool = null;
    this.reflectTool();
    this.callbacks.onToolChange(null);
  }

  private tabButton(tab: CompositionTab): HTMLButtonElement | undefined {
    return this.dom.tabs.find((button) => tabOf(button) === tab);
  }

  private reflectTab(): void {
    for (const button of this.dom.tabs) {
      const tab = tabOf(button);
      if (!tab) continue;
      const active = tab === this.tab;
      button.setAttribute('aria-selected', active ? 'true' : 'false');
      button.tabIndex = active ? 0 : -1;
      button.classList.toggle('is-active', active);
    }
    for (const key of ['tone', 'composition'] as const) {
      const section = this.dom.panels[key];
      if (section) section.hidden = key !== this.tab;
    }
    this.dom.panel.dataset.analysisTab = this.tab;
  }

  private reflectTool(): void {
    const sighting = this.tool === 'sighting';
    const picker = this.tool === 'picker';
    this.dom.sighting.setAttribute('aria-pressed', sighting ? 'true' : 'false');
    this.dom.picker.setAttribute('aria-pressed', picker ? 'true' : 'false');
    this.dom.sighting.classList.toggle('is-active', sighting);
    this.dom.picker.classList.toggle('is-active', picker);
    this.dom.panel.dataset.compositionTool = this.tool ?? 'none';
  }

  private reflectSnap(): void {
    this.dom.snap.setAttribute('aria-pressed', this.snapMagnet ? 'true' : 'false');
    this.dom.snap.classList.toggle('is-active', this.snapMagnet);
  }

  private onTabKeydown(event: KeyboardEvent, button: HTMLButtonElement): void {
    const current = tabOf(button);
    if (!current) return;
    let next: CompositionTab | null = null;
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
      next = current === 'tone' ? 'composition' : 'tone';
    } else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
      next = current === 'tone' ? 'composition' : 'tone';
    } else if (event.key === 'Home') {
      next = 'tone';
    } else if (event.key === 'End') {
      next = 'composition';
    }
    if (!next) return;
    event.preventDefault();
    this.setTab(next, true);
  }

  private onGuideClick(button: HTMLButtonElement): void {
    const guide = button.dataset.compositionGuide;
    if (!isGuideId(guide)) return;
    const before = this.callbacks.getState();
    const next = withCompositionGuide(before, guide);
    if (next === before) return;
    this.callbacks.onChange(next);
    const labels: Record<GuideId, string> = {
      thirds: 'трети',
      golden: 'золотое сечение',
      diagonals: 'диагонали',
      grid: 'модульная сетка 6 на 4',
      none: 'без направляющих',
    };
    this.callbacks.onAnnounce(`Направляющие: ${labels[guide]}.`);
  }

  private onFrameClick(button: HTMLButtonElement): void {
    const frame = button.dataset.compositionFrame;
    if (!isFrameFormat(frame)) return;
    const before = this.callbacks.getState();
    const next = withCompositionFrame(before, frame);
    if (next === before) return;
    this.callbacks.onChange(next);
    this.callbacks.onAnnounce(
      frame === 'free'
        ? 'Рамка-ориентир снята: свободный кадр.'
        : `Рамка-ориентир: ${FRAME_FORMAT_LABELS[frame]}.`,
    );
  }

  private onToolClick(tool: Exclude<CompositionTool, null>): void {
    const next: CompositionTool = this.tool === tool ? null : tool;
    this.tool = next;
    this.reflectTool();
    this.callbacks.onToolChange(next);
  }

  private readonly onSnapClick = (): void => {
    this.snapMagnet = !this.snapMagnet;
    this.reflectSnap();
    this.callbacks.onAnnounce(
      this.snapMagnet
        ? 'Привязка визира к углам 45° включена.'
        : 'Привязка визира к углам 45° выключена.',
    );
    this.callbacks.onSnapChange?.(this.snapMagnet);
  };

  private readonly onSilhouetteClick = (): void => {
    const before = this.callbacks.getState();
    const silhouette = !before.composition.silhouette;
    const next = withCompositionSilhouette(before, silhouette);
    if (next === before) return;
    this.callbacks.onChange(next);
    this.callbacks.onAnnounce(silhouette ? 'Силуэт включён.' : 'Силуэт выключен.');
  };

  private readonly onResetClick = (): void => {
    const before = this.callbacks.getState();
    const next = withCompositionReset(before);
    // Инструменты, линия замера и проба — временный UI: сброс всегда их снимает.
    this.callbacks.onResetTools();
    this.tool = null;
    this.reflectTool();
    this.callbacks.onToolChange(null);
    if (next === before) {
      this.callbacks.onAnnounce('Композиция уже в исходном состоянии.');
      return;
    }
    this.callbacks.onChange(next);
    this.callbacks.onAnnounce('Композиция сброшена: направляющих нет, формат свободный, силуэт выключен.');
  };

  private readonly onCenterClick = (): void => {
    const before = this.callbacks.getState();
    const next = withViewCentered(before);
    if (next === before) return;
    // Один шаг истории через общий onPanelChange; ракурс, масштаб и свет не меняются.
    this.callbacks.onChange(next);
    this.callbacks.onAnnounce('Кадр выровнен по центру. Ракурс и освещение сохранены.');
  };

  private readonly onZoomResetClick = (): void => {
    const before = this.callbacks.getState();
    const next = withZoomReset(before);
    if (next === before) return;
    // Сброс только масштаба: сдвиг кадра сохраняется (его снимает «По центру»).
    this.callbacks.onChange(next);
    this.callbacks.onAnnounce('Масштаб сброшен: 100%. Положение кадра сохранено.');
  };
}

/* ------------------------------------------------------------------ */
/* SVG-оверлей композиции                                              */
/* ------------------------------------------------------------------ */

const SVG_NS = 'http://www.w3.org/2000/svg';

export interface OverlaySighting {
  a: Point;
  b: Point;
  measure: SegmentMeasure | null;
  /** Линия ещё ведётся пальцем/мышью. */
  draft: boolean;
  /** Угол зафиксирован (магнит, Shift или длительное удержание). */
  snapped?: boolean;
  /** «Горизонталь»/«Вертикаль» для осевой фиксации; у диагоналей и свободной линии — null. */
  axisLabel?: SightingAxisLabel | null;
}

export interface OverlaySample {
  x: number;
  y: number;
  hex: string;
}

export interface CompositionOverlayInput {
  /** Размер свободной области в CSS px (равен viewBox и размерам SVG). */
  width: number;
  height: number;
  guide: GuideId;
  frame: FrameFormat;
  sighting: OverlaySighting | null;
  sample: OverlaySample | null;
  /** Активен инструмент: прозрачная подложка ловит нажатия по всей свободной области. */
  interactive?: boolean;
}

function svgElement<K extends keyof SVGElementTagNameMap>(
  tag: K,
  attributes: Record<string, string | number> = {},
): SVGElementTagNameMap[K] {
  const element = document.createElementNS(SVG_NS, tag);
  for (const [name, value] of Object.entries(attributes)) element.setAttribute(name, String(value));
  return element;
}

function addGuideLine(parent: SVGGElement, segment: GuideSegment, className: string): void {
  const coordinates = {
    x1: segment.a.x,
    y1: segment.a.y,
    x2: segment.b.x,
    y2: segment.b.y,
  };
  parent.appendChild(
    svgElement('line', {
      ...coordinates,
      class: `composition-guide-underlay${segment.emphasis ? ' is-emphasis' : ''}`,
    }),
  );
  parent.appendChild(
    svgElement('line', {
      ...coordinates,
      class: `${className}${segment.emphasis ? ' is-emphasis' : ''}`,
    }),
  );
}

function arcPath(a: Point, b: Point): string | null {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const length = Math.hypot(dx, dy);
  if (!(length > 24)) return null;
  const radius = Math.min(30, length * 0.36);
  const signY = dy >= 0 ? 1 : -1;
  const refX = a.x;
  const refY = a.y + signY * radius;
  const angleFromVertical = Math.atan2(Math.abs(dx), Math.abs(dy));
  if (angleFromVertical < (3 * Math.PI) / 180) return null;
  const endX = a.x + (dx / length) * radius;
  const endY = a.y + (dy / length) * radius;
  // Знак векторного произведения опорного луча (0, signY) и луча AB в
  // экранных координатах (ось Y вниз) задаёт направление обхода дуги SVG.
  const cross = -signY * dx;
  const sweep = cross > 0 ? 1 : 0;
  return `M ${refX.toFixed(2)} ${refY.toFixed(2)} A ${radius.toFixed(2)} ${radius.toFixed(2)} 0 0 ${sweep} ${endX.toFixed(2)} ${endY.toFixed(2)}`;
}

/**
 * Полностью перерисовывает содержимое оверлея. Вызывается main.ts только
 * при смене настроек/инструмента/движении указателя и при ресайзе — не на
 * каждом кадре сцены.
 */
export function drawCompositionOverlay(svg: SVGSVGElement, input: CompositionOverlayInput): void {
  const width = Math.max(1, input.width);
  const height = Math.max(1, input.height);
  const fullRect: Rect = { x: 0, y: 0, width, height };
  svg.setAttribute('viewBox', `0 0 ${width} ${height}`);
  const children: SVGElement[] = [];

  // Прозрачный прямоугольник на весь viewBox: гарантирует, что pointerdown
  // в любой точке свободной области (включая пустую) придёт на SVG-оверлей,
  // пока активен «Визир» или «Пипетка». Вне инструмента слой с pointer-events:none.
  if (input.interactive) {
    children.push(
      svgElement('rect', {
        class: 'composition-overlay-hit',
        x: 0,
        y: 0,
        width,
        height,
        fill: 'transparent',
      }),
    );
  }

  const frameRect = fitFrameRect(input.frame, fullRect, FRAME_INSET);
  const guidesRect = frameRect ?? fullRect;

  if (frameRect) {
    // Лёгкое затемнение вне рамки: path с evenodd — внешний прямоугольник и
    // внутренний прямоугольник рамки. Тонкая рамка получает тёмную подложку
    // и светлый штрих, чтобы читаться и на светлом гипсе, и на тёмном фоне.
    const mask = svgElement('path', {
      class: 'composition-frame-mask',
      'fill-rule': 'evenodd',
      d:
        `M 0 0 H ${width} V ${height} H 0 Z ` +
        `M ${frameRect.x.toFixed(2)} ${frameRect.y.toFixed(2)} ` +
        `H ${(frameRect.x + frameRect.width).toFixed(2)} ` +
        `V ${(frameRect.y + frameRect.height).toFixed(2)} ` +
        `H ${frameRect.x.toFixed(2)} Z`,
    });
    children.push(mask);
    children.push(
      svgElement('rect', {
        class: 'composition-frame-underlay',
        x: frameRect.x,
        y: frameRect.y,
        width: frameRect.width,
        height: frameRect.height,
      }),
    );
    children.push(
      svgElement('rect', {
        class: 'composition-frame',
        x: frameRect.x,
        y: frameRect.y,
        width: frameRect.width,
        height: frameRect.height,
      }),
    );
  }

  if (input.guide !== 'none') {
    const group = svgElement('g', { class: `composition-guides composition-guides-${input.guide}` });
    for (const segment of guideSegments(input.guide, guidesRect)) {
      addGuideLine(group, segment, 'composition-guide');
    }
    children.push(group);
  }

  if (input.sighting) {
    const { a, b, draft } = input.sighting;
    const snapped = input.sighting.snapped === true;
    const axisLabel = snapped ? (input.sighting.axisLabel ?? null) : null;
    const group = svgElement('g', {
      class: `composition-sighting${draft ? ' is-draft' : ''}${snapped ? ' is-snapped' : ''}`,
      'data-tool': 'sighting',
      'data-snapped': snapped ? 'true' : 'false',
    });
    const arc = arcPath(a, b);
    if (arc) {
      group.appendChild(svgElement('path', { class: 'composition-sighting-arc-underlay', d: arc }));
      group.appendChild(svgElement('path', { class: 'composition-sighting-arc', d: arc }));
    }
    const line = { x1: a.x, y1: a.y, x2: b.x, y2: b.y };
    group.appendChild(svgElement('line', { ...line, class: 'composition-sighting-underlay' }));
    group.appendChild(svgElement('line', { ...line, class: 'composition-sighting-line' }));
    group.appendChild(svgElement('circle', { class: 'composition-sighting-anchor', cx: a.x, cy: a.y, r: 7 }));
    group.appendChild(svgElement('circle', { class: 'composition-sighting-anchor', cx: b.x, cy: b.y, r: 7 }));
    group.appendChild(svgElement('circle', { class: 'composition-sighting-point', cx: a.x, cy: a.y, r: 3.4 }));
    group.appendChild(svgElement('circle', { class: 'composition-sighting-point', cx: b.x, cy: b.y, r: 3.4 }));
    if (axisLabel) {
      const midX = (a.x + b.x) / 2;
      const midY = (a.y + b.y) / 2;
      const horizontal = axisLabel === 'Горизонталь';
      const label = svgElement('text', {
        class: 'composition-sighting-label',
        x: horizontal ? midX : midX + 16,
        y: horizontal ? midY - 16 : midY,
        'text-anchor': horizontal ? 'middle' : 'start',
        'dominant-baseline': horizontal ? 'auto' : 'middle',
      });
      label.textContent = axisLabel;
      group.appendChild(label);
    }
    children.push(group);
  }

  if (input.sample) {
    const group = svgElement('g', { class: 'composition-sample', 'data-tool': 'picker' });
    group.appendChild(
      svgElement('circle', { class: 'composition-sample-ring-back', cx: input.sample.x, cy: input.sample.y, r: 11 }),
    );
    group.appendChild(
      svgElement('circle', { class: 'composition-sample-ring', cx: input.sample.x, cy: input.sample.y, r: 10 }),
    );
    group.appendChild(
      svgElement('circle', {
        class: 'composition-sample-dot',
        cx: input.sample.x,
        cy: input.sample.y,
        r: 4.5,
        fill: input.sample.hex,
      }),
    );
    children.push(group);
  }

  svg.replaceChildren(...children);
}
