import type { TweetData, EditorSettings } from '../../shared/types';
import { getGradientCSS, getPresetById } from '../../shared/gradients';

interface PreviewProps {
  tweetData: TweetData;
  settings: EditorSettings;
}

function getBackgroundStyle(settings: EditorSettings): string {
  const { background } = settings;

  if (background.type === 'solid' && background.solid) {
    return background.solid;
  }

  if (background.presetId) {
    const preset = getPresetById(background.presetId);
    if (preset) {
      return getGradientCSS(preset.colors[0], preset.colors[1], preset.angle);
    }
  }

  if (background.gradient) {
    return getGradientCSS(
      background.gradient.start,
      background.gradient.end,
      background.gradient.angle
    );
  }

  return getGradientCSS('#FF6B6B', '#FFE66D', 135);
}

export default function Preview({ tweetData, settings }: PreviewProps): JSX.Element {
  const backgroundStyle = getBackgroundStyle(settings);
  const imageData =
    settings.mode === 'clean' && tweetData.cleanImageData
      ? tweetData.cleanImageData
      : tweetData.imageData;

  return (
    <div className="relative group">
      {/* Soft shadow beneath */}
      <div
        className="absolute inset-0 opacity-40 blur-3xl -z-10 scale-95 translate-y-8"
        style={{
          background: backgroundStyle,
          borderRadius: `${settings.borderRadius + 20}px`,
        }}
      />

      {/* Main container */}
      <div
        id="xcap-preview-container"
        className="relative transition-all duration-300 ease-out"
        style={{
          background: backgroundStyle,
          padding: `${settings.padding}px`,
          borderRadius: `${settings.borderRadius}px`,
          boxShadow: `
            0 1px 2px rgba(0, 0, 0, 0.04),
            0 4px 8px rgba(0, 0, 0, 0.04),
            0 16px 32px rgba(0, 0, 0, 0.08),
            0 32px 64px rgba(0, 0, 0, 0.08)
          `,
        }}
      >
        {/* Tweet image */}
        <div
          className="relative overflow-hidden bg-white"
          style={{
            borderRadius: `${Math.max(0, settings.borderRadius - 4)}px`,
            boxShadow: `0 1px 3px rgba(0, 0, 0, 0.08)`,
          }}
        >
          <img
            src={imageData}
            alt="Tweet preview"
            className="block max-w-full h-auto"
            style={{
              maxWidth: '550px',
              minWidth: '350px',
              borderRadius: `${Math.max(0, settings.borderRadius - 4)}px`,
            }}
          />
        </div>
      </div>

      {/* Mode badge */}
      <div className="absolute -bottom-10 left-1/2 -translate-x-1/2 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
        <span className="px-3 py-1.5 bg-white rounded-full text-[11px] font-medium text-[#86868B] shadow-sm border border-black/[0.04]">
          {settings.mode === 'clean' ? 'Clean Mode' : 'Original'}
        </span>
      </div>
    </div>
  );
}
