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
  return (
    <div className="space-y-2">
      <div className="flex items-baseline justify-between">
        <label className="font-mono text-[10px] text-[var(--text-muted)] uppercase tracking-wider">
          {label}
        </label>
        <span className="font-mono text-[11px] text-[var(--text-secondary)] tabular-nums">
          {value}{unit}
        </span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full"
      />
    </div>
  );
}

export default function Controls({ settings, onChange }: ControlsProps): JSX.Element {
  function handleBackgroundChange(background: BackgroundSettings): void {
    onChange({ background });
  }

  return (
    <div className="space-y-5">
      {/* Background */}
      <section>
        <label className="font-mono text-[10px] text-[var(--text-muted)] uppercase tracking-wider mb-3 block">
          Background
        </label>
        <GradientPicker
          background={settings.background}
          onChange={handleBackgroundChange}
        />
      </section>

      {/* Divider */}
      <div className="h-px bg-[var(--border)]" />

      {/* Dimensions */}
      <section className="space-y-4">
        <label className="font-mono text-[10px] text-[var(--text-muted)] uppercase tracking-wider block">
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
          label="Radius"
          value={settings.borderRadius}
          min={0}
          max={32}
          onChange={(borderRadius) => onChange({ borderRadius })}
        />
      </section>
    </div>
  );
}
