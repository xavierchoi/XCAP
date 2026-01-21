import type { EditorSettings, TweetData } from './types';
import { drawGradientBackground, roundRect } from './canvas';

const MAX_CANVAS_DIMENSION = 16384;
const BASE_OUTPUT_SCALE = 4;

interface CanvasLayout {
  padding: number;
  borderRadius: number;
  innerRadius: number;
  imgWidth: number;
  imgHeight: number;
  canvasWidth: number;
  canvasHeight: number;
}

function computeLayout(
  imgWidth: number,
  imgHeight: number,
  settings: EditorSettings,
  scale: number
): CanvasLayout {
  const padding = settings.padding * scale;
  const borderRadius = settings.borderRadius * scale;
  const innerRadius = Math.max(0, borderRadius - 4 * scale);
  const maxWidth = 500 * scale;
  const imageScale = Math.min(1, maxWidth / imgWidth);
  const scaledImgWidth = imgWidth * imageScale;
  const scaledImgHeight = imgHeight * imageScale;
  const canvasWidth = scaledImgWidth + padding * 2;
  const canvasHeight = scaledImgHeight + padding * 2;

  return {
    padding,
    borderRadius,
    innerRadius,
    imgWidth: scaledImgWidth,
    imgHeight: scaledImgHeight,
    canvasWidth,
    canvasHeight,
  };
}

/**
 * Capture tweet image with gradient background and export as canvas
 */
export async function captureImage(
  tweetData: TweetData,
  settings: EditorSettings
): Promise<HTMLCanvasElement | null> {
  const imageData = tweetData.imageData;
  if (!imageData) return null;

  const response = await fetch(imageData);
  const blob = await response.blob();
  const img = await createImageBitmap(blob);

  let outputScale = BASE_OUTPUT_SCALE;
  let layout = computeLayout(img.width, img.height, settings, outputScale);

  const maxDimension = Math.max(layout.canvasWidth, layout.canvasHeight);
  if (maxDimension > MAX_CANVAS_DIMENSION) {
    outputScale = outputScale * (MAX_CANVAS_DIMENSION / maxDimension);
    layout = computeLayout(img.width, img.height, settings, outputScale);
  }

  const canvas = document.createElement('canvas');
  canvas.width = Math.round(layout.canvasWidth);
  canvas.height = Math.round(layout.canvasHeight);

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    img.close();
    return null;
  }

  roundRect(ctx, 0, 0, canvas.width, canvas.height, layout.borderRadius);
  ctx.clip();

  drawGradientBackground(ctx, canvas.width, canvas.height, settings);

  ctx.save();
  roundRect(ctx, layout.padding, layout.padding, layout.imgWidth, layout.imgHeight, layout.innerRadius);
  ctx.clip();

  ctx.shadowColor = 'rgba(0, 0, 0, 0.15)';
  ctx.shadowBlur = 20 * outputScale;
  ctx.shadowOffsetY = 8 * outputScale;

  ctx.drawImage(img, layout.padding, layout.padding, layout.imgWidth, layout.imgHeight);
  ctx.restore();

  img.close();
  return canvas;
}
