import type { TweetData } from '../shared/types';
import { STORAGE_KEYS } from '../shared/storage';

type CaptureMode = 'original' | 'clean';

// Context menu ID
const CONTEXT_MENU_ID = 'xcap-capture-tweet';

interface CaptureRequest {
  type: 'CAPTURE_TWEET';
  rect: {
    x: number;
    y: number;
    width: number;
    height: number;
  };
  theme: 'dark' | 'light';
  hasMedia: boolean;
  devicePixelRatio: number;
  outputScale: number;
  mode?: CaptureMode;
  openEditor?: boolean;
}

const MAX_CANVAS_DIMENSION = 16384;

function getSafeOutputScale(
  rect: CaptureRequest['rect'],
  devicePixelRatio: number,
  outputScale: number
): number {
  const outWidth = rect.width * devicePixelRatio * outputScale;
  const outHeight = rect.height * devicePixelRatio * outputScale;
  const maxDimension = Math.max(outWidth, outHeight);

  if (maxDimension <= MAX_CANVAS_DIMENSION) {
    return outputScale;
  }

  return outputScale * (MAX_CANVAS_DIMENSION / maxDimension);
}

function getOutputDimensions(
  rect: CaptureRequest['rect'],
  devicePixelRatio: number,
  outputScale: number
): { width: number; height: number } {
  const safeScale = getSafeOutputScale(rect, devicePixelRatio, outputScale);
  const width = Math.max(1, Math.round(rect.width * devicePixelRatio * safeScale));
  const height = Math.max(1, Math.round(rect.height * devicePixelRatio * safeScale));

  return { width, height };
}

async function captureAndCrop(
  windowId: number | undefined,
  rect: CaptureRequest['rect'],
  devicePixelRatio: number,
  outputDimensions: { width: number; height: number }
): Promise<string> {
  // Capture visible tab at native resolution
  const dataUrl = await chrome.tabs.captureVisibleTab(
    windowId ?? chrome.windows.WINDOW_ID_CURRENT,
    {
      format: 'png',
    }
  );

  // Create canvas to crop
  const img = await dataUrlToImageBitmap(dataUrl);

  // Source dimensions (from the captured image at native devicePixelRatio)
  const srcX = rect.x * devicePixelRatio;
  const srcY = rect.y * devicePixelRatio;
  const srcWidth = rect.width * devicePixelRatio;
  const srcHeight = rect.height * devicePixelRatio;

  const outWidth = outputDimensions.width;
  const outHeight = outputDimensions.height;

  const canvas = new OffscreenCanvas(outWidth, outHeight);
  const ctx = canvas.getContext('2d');

  if (!ctx) {
    throw new Error('Failed to get canvas context');
  }

  // Enable high-quality image scaling
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  // Draw cropped area with upscaling
  ctx.drawImage(
    img,
    srcX,
    srcY,
    srcWidth,
    srcHeight,
    0,
    0,
    outWidth,
    outHeight
  );

  // Release ImageBitmap memory
  img.close();

  // Convert to data URL (JPEG 95% for reduced storage)
  const blob = await canvas.convertToBlob({ type: 'image/jpeg', quality: 0.95 });
  return blobToDataUrl(blob);
}

async function dataUrlToImageBitmap(dataUrl: string): Promise<ImageBitmap> {
  const base64 = dataUrl.split(',')[1];
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  const blob = new Blob([bytes], { type: 'image/png' });
  return createImageBitmap(blob);
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

console.log('[Xcap Background] Service Worker loaded');

// Create context menu on extension install/update
chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({
    id: CONTEXT_MENU_ID,
    title: 'Capture with Xcap',
    contexts: ['page'],
    documentUrlPatterns: ['https://x.com/*', 'https://twitter.com/*'],
  });
  console.log('[Xcap Background] Context menu created');
});

// Handle context menu click
chrome.contextMenus.onClicked.addListener(async (info, tab) => {
  if (info.menuItemId !== CONTEXT_MENU_ID || !tab?.id) return;

  console.log('[Xcap Background] Context menu clicked');

  try {
    // Request tweet info from content script
    const response = await chrome.tabs.sendMessage(tab.id, {
      type: 'GET_TWEET_AT_POSITION',
    });

    if (!response?.success || !response.tweetData) {
      console.error('[Xcap Background] No tweet found at position');
      chrome.notifications.create({
        type: 'basic',
        iconUrl: 'icons/icon48.png',
        title: 'Xcap',
        message: '트윗 위에서 우클릭해주세요',
      });
      return;
    }

    const { rect, theme, hasMedia, devicePixelRatio, outputScale } = response.tweetData;
    const windowId = tab.windowId ?? chrome.windows.WINDOW_ID_CURRENT;
    const outputDimensions = getOutputDimensions(rect, devicePixelRatio, outputScale);

    // Capture original
    const imageData = await captureAndCrop(windowId, rect, devicePixelRatio, outputDimensions);

    const existing = (await chrome.storage.local.get(STORAGE_KEYS.TWEET_DATA))[
      STORAGE_KEYS.TWEET_DATA
    ] as Partial<TweetData> | undefined;

    const nextData: Partial<TweetData> = {
      ...(existing ?? {}),
      theme,
      hasMedia,
      imageData,
      timestamp: Date.now(),
      width: outputDimensions.width,
      height: outputDimensions.height,
    };

    await chrome.storage.local.set({
      [STORAGE_KEYS.TWEET_DATA]: nextData,
    });

    // Request clean capture from content script
    const cleanResponse = await chrome.tabs.sendMessage(tab.id, {
      type: 'PREPARE_CLEAN_CAPTURE',
    });

    if (cleanResponse?.success && cleanResponse.rect) {
      const cleanOutputDimensions = getOutputDimensions(
        cleanResponse.rect,
        devicePixelRatio,
        outputScale
      );
      const cleanImageData = await captureAndCrop(
        windowId,
        cleanResponse.rect,
        devicePixelRatio,
        cleanOutputDimensions
      );

      const updatedData = (await chrome.storage.local.get(STORAGE_KEYS.TWEET_DATA))[
        STORAGE_KEYS.TWEET_DATA
      ] as Partial<TweetData>;
      updatedData.cleanImageData = cleanImageData;

      await chrome.storage.local.set({
        [STORAGE_KEYS.TWEET_DATA]: updatedData,
      });

      // Restore hidden elements
      await chrome.tabs.sendMessage(tab.id, { type: 'RESTORE_CLEAN_CAPTURE' });
    }

    // Open editor
    await chrome.tabs.create({
      url: chrome.runtime.getURL('editor.html'),
    });

    console.log('[Xcap Background] Capture complete via context menu');
  } catch (error) {
    console.error('[Xcap Background] Context menu capture failed:', error);
  }
});

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  console.log('[Xcap Background] Message received:', message.type);

  if (message.type === 'CAPTURE_TWEET') {
    const request = message as CaptureRequest;
    const windowId = sender.tab?.windowId ?? chrome.windows.WINDOW_ID_CURRENT;

    const outputScale = request.outputScale || 1;
    const mode: CaptureMode = request.mode ?? 'original';
    const openEditor = request.openEditor ?? true;
    const outputDimensions = getOutputDimensions(
      request.rect,
      request.devicePixelRatio,
      outputScale
    );

    captureAndCrop(
      windowId,
      request.rect,
      request.devicePixelRatio,
      outputDimensions
    )
      .then(async (imageData) => {
        const existing = (await chrome.storage.local.get(STORAGE_KEYS.TWEET_DATA))
          [STORAGE_KEYS.TWEET_DATA] as Partial<TweetData> | undefined;
        const nextData: Partial<TweetData> = {
          ...(existing ?? {}),
          theme: request.theme,
          hasMedia: request.hasMedia,
        };

        if (mode === 'original') {
          nextData.imageData = imageData;
          nextData.timestamp = Date.now();
          nextData.width = outputDimensions.width;
          nextData.height = outputDimensions.height;
        } else {
          nextData.cleanImageData = imageData;
        }

        // Save to storage
        await chrome.storage.local.set({
          [STORAGE_KEYS.TWEET_DATA]: nextData,
        });

        // Open editor
        if (openEditor) {
          await chrome.tabs.create({
            url: chrome.runtime.getURL('editor.html'),
          });
        }

        sendResponse({ success: true });
      })
      .catch((error) => {
        console.error('[Xcap] Capture failed:', error);
        sendResponse({ success: false, error: error.message });
      });

    return true; // Keep message channel open for async response
  }

  if (message.type === 'OPEN_EDITOR') {
    chrome.tabs.create({
      url: chrome.runtime.getURL('editor.html'),
    });
    sendResponse({ success: true });
    return false;
  }

  return false;
});

export {};
