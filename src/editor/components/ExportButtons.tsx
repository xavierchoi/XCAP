import { useState } from 'react';
import type { EditorSettings, TweetData } from '../../shared/types';
import { getPresetById } from '../../shared/gradients';

interface ExportButtonsProps {
  settings: EditorSettings;
  tweetData: TweetData;
}

type ExportState = 'idle' | 'processing' | 'success' | 'error';

function drawGradientBackground(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  settings: EditorSettings
) {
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

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number
) {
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

export default function ExportButtons({ settings, tweetData }: ExportButtonsProps): JSX.Element {
  const [copyState, setCopyState] = useState<ExportState>('idle');
  const [downloadState, setDownloadState] = useState<ExportState>('idle');

  const captureImage = async (): Promise<HTMLCanvasElement | null> => {
    const imageData = tweetData.imageData;
    if (!imageData) return null;

    const response = await fetch(imageData);
    const blob = await response.blob();
    const img = await createImageBitmap(blob);

    const MAX_CANVAS_DIMENSION = 16384;
    const BASE_OUTPUT_SCALE = 4;

    const computeLayout = (scale: number) => {
      const padding = settings.padding * scale;
      const borderRadius = settings.borderRadius * scale;
      const innerRadius = Math.max(0, borderRadius - 4 * scale);
      const maxWidth = 500 * scale;
      const imageScale = Math.min(1, maxWidth / img.width);
      const imgWidth = img.width * imageScale;
      const imgHeight = img.height * imageScale;
      const canvasWidth = imgWidth + padding * 2;
      const canvasHeight = imgHeight + padding * 2;

      return { padding, borderRadius, innerRadius, imgWidth, imgHeight, canvasWidth, canvasHeight };
    };

    let outputScale = BASE_OUTPUT_SCALE;
    let layout = computeLayout(outputScale);

    const maxDimension = Math.max(layout.canvasWidth, layout.canvasHeight);
    if (maxDimension > MAX_CANVAS_DIMENSION) {
      outputScale = outputScale * (MAX_CANVAS_DIMENSION / maxDimension);
      layout = computeLayout(outputScale);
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
  };

  const handleCopyToClipboard = async () => {
    setCopyState('processing');
    try {
      const canvas = await captureImage();
      if (!canvas) {
        setCopyState('error');
        return;
      }

      canvas.toBlob(async (blob) => {
        if (!blob) {
          setCopyState('error');
          return;
        }

        try {
          await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
          setCopyState('success');
          setTimeout(() => setCopyState('idle'), 1500);
        } catch {
          setCopyState('error');
          setTimeout(() => setCopyState('idle'), 1500);
        }
      }, 'image/png');
    } catch {
      setCopyState('error');
      setTimeout(() => setCopyState('idle'), 1500);
    }
  };

  const handleDownload = async () => {
    setDownloadState('processing');
    try {
      const canvas = await captureImage();
      if (!canvas) {
        setDownloadState('error');
        return;
      }

      const blob = await new Promise<Blob>((resolve, reject) => {
        canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Failed'))), 'image/png');
      });

      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.download = `xcap-${Date.now()}.png`;
      link.href = url;
      link.click();

      setTimeout(() => URL.revokeObjectURL(url), 1000);
      setDownloadState('success');
      setTimeout(() => setDownloadState('idle'), 1500);
    } catch {
      setDownloadState('error');
      setTimeout(() => setDownloadState('idle'), 1500);
    }
  };

  return (
    <div className="flex flex-col gap-2">
      {/* Copy */}
      <button
        onClick={handleCopyToClipboard}
        disabled={copyState === 'processing'}
        className={`
          w-full py-2.5 px-4 rounded-lg text-[13px] font-medium
          flex items-center justify-center gap-2
          transition-all duration-150
          disabled:opacity-50 disabled:cursor-not-allowed
          ${copyState === 'success'
            ? 'bg-emerald-500/20 text-emerald-400'
            : copyState === 'error'
            ? 'bg-red-500/20 text-red-400'
            : 'bg-[var(--accent)] text-white hover:opacity-90 active:scale-[0.98]'
          }
        `}
      >
        {copyState === 'processing' ? (
          <>
            <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            <span>Copying...</span>
          </>
        ) : copyState === 'success' ? (
          <>
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            </svg>
            <span>Copied</span>
          </>
        ) : copyState === 'error' ? (
          <span>Failed</span>
        ) : (
          <>
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15.666 3.888A2.25 2.25 0 0013.5 2.25h-3c-1.03 0-1.9.693-2.166 1.638m7.332 0c.055.194.084.4.084.612v0a.75.75 0 01-.75.75H9.75a.75.75 0 01-.75-.75v0c0-.212.03-.418.084-.612m7.332 0c.646.049 1.288.11 1.927.184 1.1.128 1.907 1.077 1.907 2.185V19.5a2.25 2.25 0 01-2.25 2.25H6.75A2.25 2.25 0 014.5 19.5V6.257c0-1.108.806-2.057 1.907-2.185a48.208 48.208 0 011.927-.184" />
            </svg>
            <span>Copy</span>
          </>
        )}
      </button>

      {/* Download */}
      <button
        onClick={handleDownload}
        disabled={downloadState === 'processing'}
        className={`
          w-full py-2.5 px-4 rounded-lg text-[13px] font-medium
          flex items-center justify-center gap-2
          transition-all duration-150
          disabled:opacity-50 disabled:cursor-not-allowed
          ${downloadState === 'success'
            ? 'bg-emerald-500/20 text-emerald-400'
            : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-interactive)] active:scale-[0.98]'
          }
        `}
      >
        {downloadState === 'processing' ? (
          <>
            <div className="w-3.5 h-3.5 border-2 border-current/30 border-t-current rounded-full animate-spin" />
            <span>Saving...</span>
          </>
        ) : downloadState === 'success' ? (
          <>
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            </svg>
            <span>Saved</span>
          </>
        ) : (
          <>
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5M16.5 12L12 16.5m0 0L7.5 12m4.5 4.5V3" />
            </svg>
            <span>Download</span>
          </>
        )}
      </button>

      {/* Shortcut */}
      <p className="text-center font-mono text-[10px] text-[var(--text-muted)] mt-1">
        <kbd className="px-1 py-0.5 bg-[var(--bg-elevated)] rounded text-[9px]">⌘</kbd>
        <span className="mx-0.5">+</span>
        <kbd className="px-1 py-0.5 bg-[var(--bg-elevated)] rounded text-[9px]">C</kbd>
        <span className="ml-1">to copy</span>
      </p>
    </div>
  );
}
