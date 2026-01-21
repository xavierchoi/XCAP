import type { EditorSettings } from './types';
import { getPresetById } from './gradients';

/**
 * Draw gradient or solid background on canvas
 */
export function drawGradientBackground(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  settings: EditorSettings
): void {
  const { background } = settings;

  let color1 = '#FF6B6B';
  let color2 = '#FFE66D';
  let angle = 135;

  if (background.type === 'solid' && background.solid) {
    ctx.fillStyle = background.solid;
    ctx.fillRect(0, 0, width, height);
    return;
  }

  if (background.presetId) {
    const preset = getPresetById(background.presetId);
    if (preset) {
      color1 = preset.colors[0];
      color2 = preset.colors[1];
      angle = preset.angle;
    }
  } else if (background.gradient) {
    color1 = background.gradient.start;
    color2 = background.gradient.end;
    angle = background.gradient.angle;
  }

  const radians = (angle * Math.PI) / 180;
  const centerX = width / 2;
  const centerY = height / 2;
  const length = Math.sqrt(width * width + height * height) / 2;

  const x1 = centerX - Math.cos(radians) * length;
  const y1 = centerY - Math.sin(radians) * length;
  const x2 = centerX + Math.cos(radians) * length;
  const y2 = centerY + Math.sin(radians) * length;

  const gradient = ctx.createLinearGradient(x1, y1, x2, y2);
  gradient.addColorStop(0, color1);
  gradient.addColorStop(1, color2);

  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, width, height);
}

/**
 * Draw rounded rectangle path on canvas
 */
export function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number
): void {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + width - radius, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
  ctx.lineTo(x + width, y + height - radius);
  ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
  ctx.lineTo(x + radius, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}
