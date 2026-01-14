import type { EditorSettings, BackgroundSettings } from '../../shared/types';
import GradientPicker from './GradientPicker';

interface ControlsProps {
  settings: EditorSettings;
  onChange: (settings: Partial<EditorSettings>) => void;
}

interface SliderControlProps {
  label: string;
  value: number;
  min: number;
  max: number;
  unit?: string;
  onChange: (value: number) => void;
}

function SliderControl({ label, value, min, max, unit = 'px', onChange }: SliderControlProps): JSX.Element {
  const percentage = ((value - min) / (max - min)) * 100;

  return (
    <div className="space-y-3">
      <div className="flex items-baseline justify-between">
        <label className="text-[13px] font-medium text-[#1D1D1F]">
          {label}
        </label>
        <span className="text-[13px] font-medium text-[#86868B] tabular-nums">
          {value}{unit}
        </span>
      </div>
      <div className="relative h-[6px] bg-[#E5E5EA] rounded-full">
        {/* Track fill */}
        <div
          className="absolute left-0 top-0 h-full bg-[#1D9BF0] rounded-full transition-all duration-150"
          style={{ width: `${percentage}%` }}
        />
        {/* Thumb indicator */}
        <div
          className="absolute top-1/2 -translate-y-1/2 w-[18px] h-[18px] bg-white rounded-full shadow-md border border-black/[0.04] transition-all duration-150"
          style={{ left: `calc(${percentage}% - 9px)` }}
        />
        <input
          type="range"
          min={min}
          max={max}
          value={value}
          onChange={(e) => onChange(Number(e.target.value))}
          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
        />
      </div>
    </div>
  );
}

export default function Controls({ settings, onChange }: ControlsProps): JSX.Element {
  function handleModeChange(mode: 'original' | 'clean'): void {
    onChange({ mode });
  }

  function handleBackgroundChange(background: BackgroundSettings): void {
    onChange({ background });
  }

  return (
    <div className="space-y-7">
      {/* Mode Toggle */}
      <section>
        <label className="text-[13px] font-medium text-[#1D1D1F] mb-3 block">
          Capture Mode
        </label>
        <div className="flex p-1 bg-[#F5F5F7] rounded-[10px]">
          <button
            onClick={() => handleModeChange('original')}
            className={`flex-1 py-2 px-4 rounded-[8px] text-[13px] font-medium transition-all duration-200 ${
              settings.mode === 'original'
                ? 'bg-white text-[#1D1D1F] shadow-sm'
                : 'text-[#86868B] hover:text-[#1D1D1F]'
            }`}
          >
            Original
          </button>
          <button
            onClick={() => handleModeChange('clean')}
            className={`flex-1 py-2 px-4 rounded-[8px] text-[13px] font-medium transition-all duration-200 ${
              settings.mode === 'clean'
                ? 'bg-white text-[#1D1D1F] shadow-sm'
                : 'text-[#86868B] hover:text-[#1D1D1F]'
            }`}
          >
            Clean
          </button>
        </div>
        <p className="text-[11px] text-[#86868B] mt-2">
          {settings.mode === 'clean' ? 'Stats and metadata hidden' : 'Full post with all details'}
        </p>
      </section>

      {/* Divider */}
      <div className="h-px bg-black/[0.06]" />

      {/* Background */}
      <section>
        <label className="text-[13px] font-medium text-[#1D1D1F] mb-3 block">
          Background
        </label>
        <GradientPicker
          background={settings.background}
          onChange={handleBackgroundChange}
        />
      </section>

      {/* Divider */}
      <div className="h-px bg-black/[0.06]" />

      {/* Spacing Controls */}
      <section className="space-y-5">
        <label className="text-[13px] font-medium text-[#1D1D1F] block">
          Dimensions
        </label>

        <SliderControl
          label="Padding"
          value={settings.padding}
          min={16}
          max={64}
          onChange={(padding) => onChange({ padding })}
        />

        <SliderControl
          label="Corner Radius"
          value={settings.borderRadius}
          min={0}
          max={32}
          onChange={(borderRadius) => onChange({ borderRadius })}
        />
      </section>
    </div>
  );
}
