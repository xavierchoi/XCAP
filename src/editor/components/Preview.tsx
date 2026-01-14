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

  return (
    <div className="relative">
      {/* Soft shadow beneath */}
      <div
        className="absolute inset-0 opacity-50 blur-2xl -z-10 scale-90 translate-y-4"
        style={{
          background: backgroundStyle,
          borderRadius: `${settings.borderRadius + 16}px`,
        }}
      />

      {/* Main container */}
      <div
        id="xcap-preview-container"
        className="relative"
        style={{
          background: backgroundStyle,
          padding: `${settings.padding}px`,
          borderRadius: `${settings.borderRadius}px`,
        }}
      >
        {/* Tweet image */}
        <div
          className="relative overflow-hidden bg-white"
          style={{
            borderRadius: `${Math.max(0, settings.borderRadius - 4)}px`,
            boxShadow: '0 2px 8px rgba(0, 0, 0, 0.12)',
          }}
        >
          <img
            src={tweetData.imageData}
            alt="Tweet preview"
            className="block max-w-full h-auto"
            style={{
              maxWidth: '500px',
              minWidth: '320px',
              borderRadius: `${Math.max(0, settings.borderRadius - 4)}px`,
            }}
          />
        </div>
      </div>
    </div>
  );
}
