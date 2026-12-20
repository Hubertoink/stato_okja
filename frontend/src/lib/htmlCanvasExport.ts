import type html2canvasType from 'html2canvas';

type ExportCaptureOptions = {
  scale: number;
  ignoreElements?: (element: Element) => boolean;
};

type Html2Canvas = typeof html2canvasType;

let html2canvasPromise: Promise<Html2Canvas> | null = null;
let exportCaptureSequence = 0;

type SuspendedStyle = {
  element: HTMLStyleElement;
  media: string | null;
};

const REMOTE_FONT_FACE_PATTERN = /@font-face[\s\S]*?url\(\s*["']?https?:\/\//i;

const LAYOUT_PROPERTIES = [
  'display', 'position', 'box-sizing', 'width', 'height', 'min-width', 'min-height', 'max-width', 'max-height',
  'margin-top', 'margin-right', 'margin-bottom', 'margin-left',
  'padding-top', 'padding-right', 'padding-bottom', 'padding-left',
  'top', 'right', 'bottom', 'left', 'z-index', 'overflow', 'overflow-x', 'overflow-y',
  'flex', 'flex-basis', 'flex-grow', 'flex-shrink', 'flex-direction', 'flex-wrap', 'justify-content', 'align-items', 'align-content', 'align-self', 'gap', 'row-gap', 'column-gap',
  'grid-template-columns', 'grid-template-rows', 'grid-column', 'grid-row', 'place-items',
  'font-family', 'font-size', 'font-weight', 'font-style', 'line-height', 'letter-spacing', 'text-align', 'text-transform', 'white-space', 'word-break', 'overflow-wrap',
  'border-collapse', 'table-layout', 'paint-order',
  'border-top-width', 'border-right-width', 'border-bottom-width', 'border-left-width',
  'border-top-style', 'border-right-style', 'border-bottom-style', 'border-left-style',
  'border-top-left-radius', 'border-top-right-radius', 'border-bottom-right-radius', 'border-bottom-left-radius',
  'opacity', 'visibility', 'transform', 'transform-origin', 'vertical-align', 'list-style-type',
] as const;

function loadHtml2Canvas() {
  if (!html2canvasPromise) {
    html2canvasPromise = import('html2canvas').then((module) => module.default);
  }
  return html2canvasPromise;
}

function suspendInjectedRemoteFontStyles(): SuspendedStyle[] {
  return Array.from(document.querySelectorAll<HTMLStyleElement>('style'))
    .filter((element) => REMOTE_FONT_FACE_PATTERN.test(element.textContent || ''))
    .map((element) => {
      const suspended = { element, media: element.getAttribute('media') };
      // html2canvas clones the complete document and waits for clone.fonts.ready
      // before onclone runs. Mark third-party font styles inactive up front so
      // extension-injected Office/Fabric fonts are neither fetched nor awaited.
      element.setAttribute('media', 'not all');
      return suspended;
    });
}

function restoreSuspendedStyles(styles: SuspendedStyle[]) {
  styles.forEach(({ element, media }) => {
    if (media === null) element.removeAttribute('media');
    else element.setAttribute('media', media);
  });
}

function createExportColorResolver() {
  let context: CanvasRenderingContext2D | null = null;
  return (color: string) => {
    if (!context) {
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = 1;
      context = canvas.getContext('2d', { willReadFrequently: true });
      if (!context) throw new Error('Could not create canvas context for export colors.');
    }
    // Let the browser resolve CSS Color 4, then read an sRGB pixel for html2canvas.
    context.clearRect(0, 0, 1, 1);
    context.fillStyle = color;
    context.fillRect(0, 0, 1, 1);
    const [red, green, blue, alpha] = context.getImageData(0, 0, 1, 1).data;
    return `rgba(${red}, ${green}, ${blue}, ${alpha / 255})`;
  };
}

function copyExportLayout(
  source: Element,
  target: HTMLElement | SVGElement,
  resolveColor: (color: string) => string,
) {
  const computed = window.getComputedStyle(source);
  target.removeAttribute('style');
  for (const property of LAYOUT_PROPERTIES) {
    const value = computed.getPropertyValue(property);
    if (value && !value.includes('color(') && !value.includes('var(')) {
      target.style.setProperty(property, value, 'important');
    }
  }

  target.style.setProperty('color', '#334155', 'important');
  target.style.setProperty('background-color', target === target.ownerDocument?.querySelector('[data-export-capture-root]') ? '#ffffff' : 'transparent', 'important');
  if (source instanceof HTMLElement && source.dataset.exportPreserveBackground === 'true') {
    target.style.setProperty('background-color', resolveColor(computed.backgroundColor), 'important');
  }
  target.style.setProperty('background-image', 'none', 'important');
  target.style.setProperty('border-color', '#cbd5e1', 'important');
  target.style.setProperty('box-shadow', 'none', 'important');
  target.style.setProperty('text-shadow', 'none', 'important');
  target.style.setProperty('outline-color', '#94a3b8', 'important');
}

function normalizeSvgPaint(root: HTMLElement) {
  root.querySelectorAll<SVGElement>('svg, svg *').forEach((element) => {
    const tag = element.tagName.toLowerCase();
    if (tag === 'svg') {
      element.setAttribute('color', '#334155');
      return;
    }
    const fill = element.getAttribute('fill');
    if (fill && fill !== 'none' && (fill.includes('var(') || fill.includes('color('))) {
      element.setAttribute('fill', '#0f766e');
    }
    const stroke = element.getAttribute('stroke');
    if (stroke && stroke !== 'none' && (stroke.includes('var(') || stroke.includes('color('))) {
      element.setAttribute('stroke', '#94a3b8');
    }
    if (tag === 'text' || tag === 'tspan') {
      element.setAttribute('fill', '#334155');
      element.setAttribute('stroke', 'none');
    }
    if (element.classList.contains('recharts-cartesian-axis-line') || element.classList.contains('recharts-cartesian-axis-tick-line')) {
      element.setAttribute('stroke', '#94a3b8');
    }
  });
}

function prepareSafeExportClone(sourceRoot: HTMLElement, cloneRoot: HTMLElement, options: ExportCaptureOptions) {
  cloneRoot.ownerDocument.querySelectorAll('style, link[rel="stylesheet"]').forEach((element) => element.remove());
  cloneRoot.setAttribute('data-export-capture-root', 'true');

  const sourceElements = [sourceRoot, ...sourceRoot.querySelectorAll('*')];
  const clonedElements = [cloneRoot, ...cloneRoot.querySelectorAll('*')];
  const resolveColor = createExportColorResolver();
  sourceElements.forEach((source, index) => {
    const target = clonedElements[index];
    if (!target) return;
    if (options.ignoreElements?.(source) || source instanceof HTMLImageElement || source instanceof HTMLCanvasElement || source instanceof HTMLVideoElement) {
      target.remove();
      return;
    }
    copyExportLayout(source, target as HTMLElement | SVGElement, resolveColor);
  });
  // The clone no longer has @font-face rules. Use the same font for heading
  // measurement and canvas painting so individual words don't run together.
  cloneRoot.querySelectorAll<HTMLElement>('h1, h2, h3').forEach((heading) => {
    heading.style.setProperty('font-family', 'Arial, sans-serif', 'important');
  });
  normalizeSvgPaint(cloneRoot);
  cloneRoot.querySelectorAll<HTMLElement>('[data-export-chart="replace"]').forEach((element) => {
    element.style.setProperty('display', 'none', 'important');
  });
  cloneRoot.querySelectorAll('[data-export-chart="pie"] .recharts-pie-labels, [data-export-chart="pie"] .recharts-legend-wrapper').forEach((element) => {
    element.remove();
  });
  // The export table widens narrow cards. Keep the fixed-size pie centered in the wider image.
  cloneRoot.querySelectorAll<HTMLElement>('[data-export-chart="pie"]').forEach((chart) => {
    chart.style.setProperty('margin-left', 'auto', 'important');
    chart.style.setProperty('margin-right', 'auto', 'important');
  });
  if (cloneRoot.querySelector('[data-export-only] table')) {
    cloneRoot.style.setProperty('width', `${Math.max(720, sourceRoot.clientWidth)}px`, 'important');
  }
  cloneRoot.querySelectorAll<HTMLElement>('[data-export-only="true"]').forEach((element) => {
    element.style.setProperty('display', 'block', 'important');
    // Export tables can be taller than the interactive chart they accompany.
    for (let parent = element.parentElement; parent && cloneRoot.contains(parent); parent = parent.parentElement) {
      parent.style.setProperty('height', 'auto', 'important');
      parent.style.setProperty('max-height', 'none', 'important');
      parent.style.setProperty('overflow', 'visible', 'important');
      if (parent !== cloneRoot) parent.style.setProperty('width', 'auto', 'important');
    }
  });
  sourceRoot.querySelectorAll<HTMLElement>('[data-export-expand]').forEach((source) => {
    const target = cloneRoot.querySelector<HTMLElement>('[data-export-expand]');
    if (!target) return;
    target.style.setProperty('width', `${source.scrollWidth}px`, 'important');
    target.style.setProperty('overflow', 'visible', 'important');
    const rootStyle = window.getComputedStyle(sourceRoot);
    const width = source.scrollWidth + parseFloat(rootStyle.paddingLeft) + parseFloat(rootStyle.paddingRight);
    cloneRoot.style.setProperty('width', `${Math.max(sourceRoot.clientWidth, width)}px`, 'important');
  });
  cloneRoot.querySelectorAll<HTMLElement>('[data-export-value]').forEach((element) => {
    element.textContent = element.dataset.exportValue || '';
    element.style.setProperty('font-size', '11px', 'important');
    element.style.setProperty('font-weight', '600', 'important');
    element.style.setProperty('text-align', 'center', 'important');
    element.style.setProperty('opacity', '1', 'important');
    element.style.setProperty('color', '#0f172a', 'important');
  });
}

/**
 * Captures a CSS-isolated clone. The clone keeps only static layout values and
 * a simple export palette, so html2canvas never has to parse CSS Color 4
 * functions such as color() or color-mix().
 */
export async function captureExportNode(node: HTMLElement, options: ExportCaptureOptions) {
  const html2canvas = await loadHtml2Canvas();
  const captureId = `export-${++exportCaptureSequence}`;
  const suspendedStyles = suspendInjectedRemoteFontStyles();
  node.setAttribute('data-export-capture-id', captureId);
  try {
    return await html2canvas(node, {
      allowTaint: false,
      backgroundColor: '#ffffff',
      logging: false,
      scale: options.scale,
      useCORS: true,
      onclone: (clonedDocument) => {
        const clone = clonedDocument.querySelector<HTMLElement>(`[data-export-capture-id="${captureId}"]`);
        if (clone) prepareSafeExportClone(node, clone, options);
      },
    });
  } finally {
    node.removeAttribute('data-export-capture-id');
    restoreSuspendedStyles(suspendedStyles);
  }
}
