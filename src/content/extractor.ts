interface HiddenLayerState {
  element: HTMLElement;
  visibility: string;
}

interface HiddenStyleState {
  element: HTMLElement;
  display: string;
  visibility: string;
}

// Store hidden elements for restoration
let currentHiddenElements: HiddenStyleState[] = [];
let currentHiddenLayers: HiddenLayerState[] = [];

const OUTPUT_SCALE = 4;
const CLEAN_TARGET_SELECTORS = [
  '[data-testid="reply"]',
  '[data-testid="retweet"]',
  '[data-testid="unretweet"]',
  '[data-testid="like"]',
  '[data-testid="unlike"]',
  '[data-testid="bookmark"]',
  '[data-testid="unbookmark"]',
  '[data-testid="share"]',
  '[data-testid="viewCount"]',
].join(',');

const waitForNextFrame = () =>
  new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));

/**
 * X.com의 오버레이 레이어(드롭다운, 모달) 숨기기
 * #layers의 첫 번째 자식을 제외한 나머지를 숨김
 */
function hideOverlayLayers(): HiddenLayerState[] {
  const layers = document.querySelector('#layers');
  if (!layers) return [];

  const children = Array.from(layers.children) as HTMLElement[];
  const hiddenLayers: HiddenLayerState[] = [];

  // 첫 번째 자식(기본 레이어)을 제외한 나머지 숨기기
  for (let i = 1; i < children.length; i++) {
    const layer = children[i];
    if (layer.style.visibility !== 'hidden') {
      const previousVisibility = layer.style.visibility;
      layer.style.visibility = 'hidden';
      hiddenLayers.push({ element: layer, visibility: previousVisibility });
    }
  }

  return hiddenLayers;
}

/**
 * 숨긴 레이어 복원
 */
function restoreOverlayLayers(layers: HiddenLayerState[]): void {
  for (const { element, visibility } of layers) {
    element.style.visibility = visibility;
  }
}

function detectTheme(): 'dark' | 'light' {
  const bgColor = getComputedStyle(document.body).backgroundColor;
  const rgb = bgColor.match(/\d+/g);
  if (!rgb || rgb.length < 3) return 'dark';

  const brightness = (parseInt(rgb[0], 10) + parseInt(rgb[1], 10) + parseInt(rgb[2], 10)) / 3;
  return brightness < 128 ? 'dark' : 'light';
}

const MEDIA_SELECTOR = '[data-testid="tweetPhoto"],[data-testid="videoPlayer"],img[src*="media"]';

function hasMediaContent(element: HTMLElement): boolean {
  return element.querySelector(MEDIA_SELECTOR) !== null;
}

function collectCleanTargets(tweetElement: HTMLElement): HTMLElement[] {
  const targets = new Set<HTMLElement>();

  tweetElement.querySelectorAll(CLEAN_TARGET_SELECTORS).forEach((element) => {
    const group = element.closest('[role="group"]');
    if (group instanceof HTMLElement) {
      targets.add(group);
    } else if (element instanceof HTMLElement) {
      targets.add(element);
    }
  });

  tweetElement.querySelectorAll('time').forEach((element) => {
    const timeElement = element as HTMLElement;
    const link = timeElement.closest('a');
    if (link instanceof HTMLElement && link.childElementCount === 1) {
      targets.add(link);
    } else {
      targets.add(timeElement);
    }
  });

  return Array.from(targets);
}

function hideElements(elements: HTMLElement[]): HiddenStyleState[] {
  const states: HiddenStyleState[] = [];

  for (const element of elements) {
    states.push({
      element,
      display: element.style.display,
      visibility: element.style.visibility,
    });

    element.style.display = 'none';
    element.style.visibility = 'hidden';
  }

  return states;
}

function restoreElements(states: HiddenStyleState[]): void {
  for (const { element, display, visibility } of states) {
    element.style.display = display;
    element.style.visibility = visibility;
  }
}

/**
 * Get tweet capture data for context menu capture
 * Returns the data needed by background script to capture the tweet
 */
export async function getTweetCaptureData(tweetElement: HTMLElement): Promise<{
  rect: { x: number; y: number; width: number; height: number };
  theme: 'dark' | 'light';
  hasMedia: boolean;
  devicePixelRatio: number;
  outputScale: number;
}> {
  const theme = detectTheme();
  const hasMedia = hasMediaContent(tweetElement);
  const devicePixelRatio = window.devicePixelRatio || 1;

  // Hide overlay layers before getting rect
  currentHiddenLayers = hideOverlayLayers();

  try {
    // Wait for render
    await waitForNextFrame();

    const rect = tweetElement.getBoundingClientRect();

    return {
      rect: { x: rect.x, y: rect.y, width: rect.width, height: rect.height },
      theme,
      hasMedia,
      devicePixelRatio,
      outputScale: OUTPUT_SCALE,
    };
  } catch (error) {
    // Restore layers on error to prevent broken UI
    restoreOverlayLayers(currentHiddenLayers);
    currentHiddenLayers = [];
    throw error;
  }
}

/**
 * Hide clean targets (engagement buttons, timestamps) for clean capture
 */
export function hideCleanTargets(tweetElement: HTMLElement): void {
  const cleanTargets = collectCleanTargets(tweetElement);
  currentHiddenElements = hideElements(cleanTargets);
}

/**
 * Restore all hidden elements (clean targets and overlay layers)
 */
export function restoreCleanTargets(): void {
  restoreElements(currentHiddenElements);
  currentHiddenElements = [];

  restoreOverlayLayers(currentHiddenLayers);
  currentHiddenLayers = [];
}
