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
}

async function captureAndCrop(
  tabId: number,
  rect: CaptureRequest['rect'],
  devicePixelRatio: number,
  outputScale: number
): Promise<string> {
  // Capture visible tab at native resolution
  const dataUrl = await chrome.tabs.captureVisibleTab(undefined, {
    format: 'png',
  });

  // Create canvas to crop
  const img = await dataUrlToImageBitmap(dataUrl);

  // Source dimensions (from the captured image at native devicePixelRatio)
  const srcX = rect.x * devicePixelRatio;
  const srcY = rect.y * devicePixelRatio;
  const srcWidth = rect.width * devicePixelRatio;
  const srcHeight = rect.height * devicePixelRatio;

  // Output dimensions (upscaled by outputScale)
  const outWidth = rect.width * devicePixelRatio * outputScale;
  const outHeight = rect.height * devicePixelRatio * outputScale;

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

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === 'CAPTURE_TWEET') {
    const request = message as CaptureRequest;
    const tabId = sender.tab?.id;

    if (!tabId) {
      sendResponse({ success: false, error: 'No tab ID' });
      return true;
    }

    const outputScale = request.outputScale || 1;

    captureAndCrop(tabId, request.rect, request.devicePixelRatio, outputScale)
      .then(async (imageData) => {
        // Save to storage
        await chrome.storage.local.set({
          xcap_tweet_data: {
            imageData,
            theme: request.theme,
            hasMedia: request.hasMedia,
            timestamp: Date.now(),
            width: request.rect.width * request.devicePixelRatio * outputScale,
            height: request.rect.height * request.devicePixelRatio * outputScale,
          },
        });

        // Open editor
        await chrome.tabs.create({
          url: chrome.runtime.getURL('editor.html'),
        });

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
  }

  return true;
});

export {};
