import type { TweetData } from '../shared/types';

const OUTPUT_SCALE = 4;

/**
 * X.com의 오버레이 레이어(드롭다운, 모달) 숨기기
 * #layers의 첫 번째 자식을 제외한 나머지를 숨김
 */
function hideOverlayLayers(): HTMLElement[] {
  const layers = document.querySelector('#layers');
  if (!layers) return [];

  const children = Array.from(layers.children) as HTMLElement[];
  const hiddenLayers: HTMLElement[] = [];

  // 첫 번째 자식(기본 레이어)을 제외한 나머지 숨기기
  for (let i = 1; i < children.length; i++) {
    const layer = children[i];
    if (layer.style.visibility !== 'hidden') {
      layer.style.visibility = 'hidden';
      hiddenLayers.push(layer);
    }
  }

  return hiddenLayers;
}

/**
 * 숨긴 레이어 복원
 */
function restoreOverlayLayers(layers: HTMLElement[]): void {
  for (const layer of layers) {
    layer.style.visibility = '';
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

function sendCaptureRequest(
  rect: DOMRect,
  theme: 'dark' | 'light',
  hasMedia: boolean,
  devicePixelRatio: number
): Promise<void> {
  return new Promise((resolve, reject) => {
    chrome.runtime.sendMessage(
      {
        type: 'CAPTURE_TWEET',
        rect: { x: rect.x, y: rect.y, width: rect.width, height: rect.height },
        theme,
        hasMedia,
        devicePixelRatio,
        outputScale: OUTPUT_SCALE,
      },
      (response) => {
        if (chrome.runtime.lastError) {
          reject(new Error(chrome.runtime.lastError.message));
          return;
        }
        if (response?.success) {
          resolve();
        } else {
          reject(new Error(response?.error || 'Capture failed'));
        }
      }
    );
  });
}

export async function extractTweetData(tweetElement: HTMLElement): Promise<TweetData> {
  const theme = detectTheme();
  const rect = tweetElement.getBoundingClientRect();
  const hasMedia = hasMediaContent(tweetElement);
  const devicePixelRatio = window.devicePixelRatio || 1;

  // 캡쳐 전: 드롭다운/모달 레이어 숨기기
  const hiddenLayers = hideOverlayLayers();

  try {
    // 레이어 숨김이 렌더링될 때까지 대기
    await new Promise((resolve) => requestAnimationFrame(resolve));

    await sendCaptureRequest(rect, theme, hasMedia, devicePixelRatio);
  } finally {
    // 캡쳐 후: 레이어 복원
    restoreOverlayLayers(hiddenLayers);
  }

  return {
    imageData: '',
    theme,
    hasMedia,
    timestamp: Date.now(),
    width: rect.width * devicePixelRatio * OUTPUT_SCALE,
    height: rect.height * devicePixelRatio * OUTPUT_SCALE,
  };
}
