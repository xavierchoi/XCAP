import { useState, useEffect } from 'react';
import type { BackgroundSettings } from '../../shared/types';
import { GRADIENT_PRESETS, getGradientCSS } from '../../shared/gradients';

interface GradientPickerProps {
  background: BackgroundSettings;
  onChange: (background: BackgroundSettings) => void;
}

export default function GradientPicker({
  background,
  onChange,
}: GradientPickerProps): JSX.Element {
  const [customColor, setCustomColor] = useState(background.solid || '#3b82f6');
  const [customStart, setCustomStart] = useState(background.gradient?.start || '#667eea');
  const [customEnd, setCustomEnd] = useState(background.gradient?.end || '#764ba2');

  // Sync when props change externally
  useEffect(() => {
    setCustomColor(background.solid || '#3b82f6');
  }, [background.solid]);

  useEffect(() => {
    setCustomStart(background.gradient?.start || '#667eea');
    setCustomEnd(background.gradient?.end || '#764ba2');
  }, [background.gradient?.start, background.gradient?.end]);

  function handlePresetClick(presetId: string): void {
    onChange({
      type: 'gradient',
      presetId,
    });
  }

  function handleSolidColor(color: string): void {
    onChange({
      type: 'solid',
      solid: color,
      presetId: undefined,
    });
  }

  function handleCustomColorChange(color: string): void {
    setCustomColor(color);
    onChange({
      type: 'solid',
      solid: color,
      presetId: undefined,
    });
  }

  function handleCustomGradientChange(start: string, end: string): void {
    setCustomStart(start);
    setCustomEnd(end);
    onChange({
      type: 'gradient',
      gradient: { start, end, angle: 135 },
      presetId: undefined,
    });
  }

  const solidColors = [
    { color: '#ffffff', name: 'White' },
    { color: '#f4f4f5', name: 'Light' },
    { color: '#18181b', name: 'Dark' },
    { color: '#000000', name: 'Black' },
  ];

  return (
    <div className="space-y-4">
      {/* Gradient Presets - 6x2 compact grid */}
      <div>
        <label className="font-mono text-[10px] text-[var(--text-muted)] uppercase tracking-wider mb-2 block">
          Gradient
        </label>
        <div className="grid grid-cols-6 gap-1.5">
        {GRADIENT_PRESETS.map((preset) => {
          const isSelected = background.presetId === preset.id;
          return (
            <button
              key={preset.id}
              onClick={() => handlePresetClick(preset.id)}
              className={`aspect-square rounded-md transition-all duration-150 hover:scale-110 active:scale-95 ${
                isSelected ? 'ring-1 ring-[var(--accent)] ring-offset-1 ring-offset-[var(--bg-panel)]' : ''
              }`}
              style={{
                background: getGradientCSS(preset.colors[0], preset.colors[1], preset.angle),
              }}
              title={preset.name}
            />
          );
        })}
        </div>
      </div>

      {/* Custom Gradient - Inline */}
      <div className="pt-3 border-t border-[var(--border)]">
        <label className="font-mono text-[10px] text-[var(--text-muted)] uppercase tracking-wider mb-2 block">
          Custom Gradient
        </label>
        <div className="flex items-center gap-2">
          <input
            type="color"
            value={customStart}
            onChange={(e) => handleCustomGradientChange(e.target.value, customEnd)}
            className="w-7 h-7 rounded cursor-pointer"
            title="Gradient start"
          />
          <div
            className="flex-1 h-7 rounded transition-colors"
            style={{ background: getGradientCSS(customStart, customEnd, 135) }}
          />
          <input
            type="color"
            value={customEnd}
            onChange={(e) => handleCustomGradientChange(customStart, e.target.value)}
            className="w-7 h-7 rounded cursor-pointer"
            title="Gradient end"
          />
        </div>
      </div>

      {/* Solid Colors + Custom Picker */}
      <div className="pt-3 border-t border-[var(--border)]">
        <label className="font-mono text-[10px] text-[var(--text-muted)] uppercase tracking-wider mb-2 block">
          Solid
        </label>
        <div className="flex items-center gap-1.5">
          {solidColors.map(({ color, name }) => {
            const isSelected = background.type === 'solid' && background.solid === color;
            return (
              <button
                key={color}
                onClick={() => handleSolidColor(color)}
                className={`w-7 h-7 rounded transition-all duration-150 hover:scale-110 active:scale-95 border border-[var(--border)] ${
                  isSelected ? 'ring-1 ring-[var(--accent)] ring-offset-1 ring-offset-[var(--bg-panel)]' : ''
                }`}
                style={{ background: color }}
                title={name}
              />
            );
          })}

          {/* Custom color picker */}
          <div className="relative ml-auto">
            <input
              type="color"
              value={customColor}
              onChange={(e) => handleCustomColorChange(e.target.value)}
              className="w-7 h-7 rounded cursor-pointer"
              title="Custom color"
            />
            {background.type === 'solid' && background.solid === customColor && !solidColors.find(s => s.color === customColor) && (
              <div className="absolute -top-0.5 -right-0.5 w-2 h-2 bg-[var(--accent)] rounded-full" />
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
