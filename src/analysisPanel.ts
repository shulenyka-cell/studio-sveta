/**
 * Компактная панель режима «Анализ»: выбор отображения (оригинал, Ч/Б,
 * 2/3/5/7/9 тонов), граница света и тени для двух тонов, «Прищур» с
 * ползунком силы, «Зеркало» и «Сбросить».
 *
 * Панель, как и LightPanel, только сообщает о намерениях через колбэки:
 * состоянием сцены, историей и сохранением владеет main.ts. Все подписи
 * русские; дискретные действия и итог движения ползунка озвучиваются через
 * onAnnounce в общий live-регион.
 */

import {
  ANALYSIS_MODE_LABELS,
  DEFAULT_ANALYSIS,
  analysisSettingsEqual,
  isAnalysisModeId,
} from './analysis';
import {
  withAnalysisMirror,
  withAnalysisMode,
  withAnalysisReset,
  withAnalysisSquint,
  withAnalysisThreshold,
  type SceneState,
} from './state';

export type AnalysisOperationKind = 'threshold' | 'squint';

export interface AnalysisPanelCallbacks {
  /** Актуальное состояние сцены в момент действия (не устаревшая копия). */
  getState(): SceneState;
  /** Новое состояние сцены с изменёнными настройками анализа. */
  onChange(next: SceneState): void;
  /** Короткое сообщение для sr-status (role="status"). */
  onAnnounce(text: string): void;
  /** Начало перетаскивания ползунка — один шаг истории на весь жест. */
  onOperationStart(kind: AnalysisOperationKind): void;
  /** Конец перетаскивания ползунка. */
  onOperationEnd(kind: AnalysisOperationKind): void;
  /** Нажата кнопка «Готово». */
  onClose(): void;
}

interface AnalysisPanelDom {
  panel: HTMLElement;
  modes: HTMLButtonElement[];
  thresholdWrap: HTMLElement;
  threshold: HTMLInputElement;
  thresholdValue: HTMLOutputElement;
  squint: HTMLInputElement;
  squintValue: HTMLOutputElement;
  mirror: HTMLButtonElement;
  reset: HTMLButtonElement;
  done: HTMLButtonElement;
}

function need<T extends Element>(root: ParentNode, selector: string): T {
  const element = root.querySelector<T>(selector);
  if (!element) throw new Error(`В панели анализа не найден элемент ${selector}`);
  return element;
}

function readDom(panel: HTMLElement): AnalysisPanelDom {
  return {
    panel,
    modes: Array.from(panel.querySelectorAll<HTMLButtonElement>('[data-analysis-mode]')),
    thresholdWrap: need<HTMLElement>(panel, '[data-analysis-control="threshold"]'),
    threshold: need<HTMLInputElement>(panel, '#analysis-threshold'),
    thresholdValue: need<HTMLOutputElement>(panel, '#analysis-threshold-value'),
    squint: need<HTMLInputElement>(panel, '#analysis-squint'),
    squintValue: need<HTMLOutputElement>(panel, '#analysis-squint-value'),
    mirror: need<HTMLButtonElement>(panel, '#analysis-mirror'),
    reset: need<HTMLButtonElement>(panel, '#analysis-reset'),
    done: need<HTMLButtonElement>(panel, '#analysis-done'),
  };
}

export class AnalysisPanel {
  private readonly dom: AnalysisPanelDom;
  private readonly callbacks: AnalysisPanelCallbacks;
  private thresholdPointerActive = false;
  private squintPointerActive = false;

  constructor(panel: HTMLElement, initialState: SceneState, callbacks: AnalysisPanelCallbacks) {
    this.dom = readDom(panel);
    this.callbacks = callbacks;

    for (const button of this.dom.modes) {
      button.addEventListener('click', () => this.onModeClick(button));
    }

    const { threshold, squint } = this.dom;
    threshold.addEventListener('input', this.onThresholdInput);
    threshold.addEventListener('change', this.onThresholdChange);
    threshold.addEventListener('pointerdown', this.onThresholdPointerDown);
    threshold.addEventListener('pointerup', this.onThresholdPointerEnd);
    threshold.addEventListener('pointercancel', this.onThresholdPointerEnd);
    threshold.addEventListener('lostpointercapture', this.onThresholdPointerEnd);

    squint.addEventListener('input', this.onSquintInput);
    squint.addEventListener('change', this.onSquintChange);
    squint.addEventListener('pointerdown', this.onSquintPointerDown);
    squint.addEventListener('pointerup', this.onSquintPointerEnd);
    squint.addEventListener('pointercancel', this.onSquintPointerEnd);
    squint.addEventListener('lostpointercapture', this.onSquintPointerEnd);

    this.dom.mirror.addEventListener('click', this.onMirrorClick);
    this.dom.reset.addEventListener('click', this.onResetClick);
    this.dom.done.addEventListener('click', () => this.callbacks.onClose());
    window.addEventListener('blur', this.onWindowBlur);
    this.sync(initialState);
  }

  /** Приводит кнопки, ползунки, подписи и видимость границы в соответствие снимку. */
  sync(state: SceneState): void {
    const settings = state.analysis;
    for (const button of this.dom.modes) {
      const active = button.dataset.analysisMode === settings.mode;
      button.setAttribute('aria-pressed', active ? 'true' : 'false');
      button.classList.toggle('is-active', active);
    }

    const roundedThreshold = Math.round(settings.threshold);
    this.dom.thresholdWrap.hidden = settings.mode !== 'tones2';
    if (this.dom.threshold.valueAsNumber !== roundedThreshold) {
      this.dom.threshold.value = String(roundedThreshold);
    }
    this.dom.threshold.style.setProperty('--fill', `${roundedThreshold}%`);
    this.dom.threshold.setAttribute('aria-valuetext', `${roundedThreshold}%`);
    this.dom.thresholdValue.textContent = `${roundedThreshold}%`;

    const roundedSquint = Math.round(settings.squint);
    if (this.dom.squint.valueAsNumber !== roundedSquint) {
      this.dom.squint.value = String(roundedSquint);
    }
    this.dom.squint.style.setProperty('--fill', `${roundedSquint}%`);
    this.dom.squint.setAttribute('aria-valuetext', `${roundedSquint}%`);
    this.dom.squintValue.textContent = `${roundedSquint}%`;

    this.dom.mirror.setAttribute('aria-pressed', settings.mirrored ? 'true' : 'false');
    // «Сбросить» остаётся доступной и в исходном состоянии: художник может
    // нажать её, чтобы убедиться, что все настройки анализа уже сняты.
    this.dom.panel.dataset.analysisReset = analysisSettingsEqual(settings, DEFAULT_ANALYSIS)
      ? 'already'
      : 'available';
    this.dom.panel.dataset.analysisMode = settings.mode;
  }

  private onModeClick(button: HTMLButtonElement): void {
    const mode = button.dataset.analysisMode;
    if (!isAnalysisModeId(mode)) return;
    const before = this.callbacks.getState();
    const next = withAnalysisMode(before, mode);
    if (next === before) return;
    this.callbacks.onChange(next);
    this.callbacks.onAnnounce(`Режим анализа: ${ANALYSIS_MODE_LABELS[mode]}.`);
  }

  private readonly onThresholdInput = (): void => {
    const value = this.dom.threshold.valueAsNumber;
    if (!Number.isFinite(value)) return;
    this.callbacks.onChange(withAnalysisThreshold(this.callbacks.getState(), Math.round(value)));
  };

  private readonly onThresholdChange = (): void => {
    const value = Math.round(this.callbacks.getState().analysis.threshold);
    if (this.callbacks.getState().analysis.mode === 'tones2') {
      this.callbacks.onAnnounce(`Граница света и тени: ${value}%.`);
    }
  };

  private readonly onThresholdPointerDown = (event: PointerEvent): void => {
    if (this.thresholdPointerActive) return;
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    this.thresholdPointerActive = true;
    this.callbacks.onOperationStart('threshold');
  };

  private readonly onThresholdPointerEnd = (): void => {
    if (!this.thresholdPointerActive) return;
    this.thresholdPointerActive = false;
    this.callbacks.onOperationEnd('threshold');
  };

  private readonly onSquintInput = (): void => {
    const value = this.dom.squint.valueAsNumber;
    if (!Number.isFinite(value)) return;
    this.callbacks.onChange(withAnalysisSquint(this.callbacks.getState(), Math.round(value)));
  };

  private readonly onSquintChange = (): void => {
    const value = Math.round(this.callbacks.getState().analysis.squint);
    this.callbacks.onAnnounce(`Прищур: ${value}%.`);
  };

  private readonly onSquintPointerDown = (event: PointerEvent): void => {
    if (this.squintPointerActive) return;
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    this.squintPointerActive = true;
    this.callbacks.onOperationStart('squint');
  };

  private readonly onSquintPointerEnd = (): void => {
    if (!this.squintPointerActive) return;
    this.squintPointerActive = false;
    this.callbacks.onOperationEnd('squint');
  };

  private readonly onMirrorClick = (): void => {
    const before = this.callbacks.getState();
    const mirrored = !before.analysis.mirrored;
    const next = withAnalysisMirror(before, mirrored);
    if (next === before) return;
    this.callbacks.onChange(next);
    this.callbacks.onAnnounce(mirrored ? 'Зеркало включено.' : 'Зеркало выключено.');
  };

  private readonly onResetClick = (): void => {
    const before = this.callbacks.getState();
    const next = withAnalysisReset(before);
    if (next === before) {
      this.callbacks.onAnnounce('Анализ уже в исходном состоянии.');
      return;
    }
    this.callbacks.onChange(next);
    this.callbacks.onAnnounce('Анализ сброшен. Исходное изображение.');
  };

  /** Сворачивание окна/потеря фокуса могут оборвать жест ползунка без pointerup. */
  private readonly onWindowBlur = (): void => {
    if (this.thresholdPointerActive) {
      this.thresholdPointerActive = false;
      this.callbacks.onOperationEnd('threshold');
    }
    if (this.squintPointerActive) {
      this.squintPointerActive = false;
      this.callbacks.onOperationEnd('squint');
    }
  };
}
