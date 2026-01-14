import { useState } from 'react';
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
  const [customStart, setCustomStart] = useState(
    background.gradient?.start || '#667eea'
  );
  const [customEnd, setCustomEnd] = useState(
    background.gradient?.end || '#764ba2'
  );
  const [isCustomExpanded, setIsCustomExpanded] = useState(false);

  function handlePresetClick(presetId: string): void {
    onChange({
      type: 'gradient',
      presetId,
    });
  }

  function handleCustomGradient(): void {
    onChange({
      type: 'gradient',
      gradient: {
        start: customStart,
        end: customEnd,
        angle: 135,
      },
      presetId: undefined,
    });
  }

  function handleSolidColor(color: string): void {
    onChange({
      type: 'solid',
      solid: color,
      presetId: undefined,
    });
  }

  const solidColors = [
    { color: '#ffffff', name: 'White' },
    { color: '#F5F5F7', name: 'Light' },
    { color: '#E5E5EA', name: 'Gray' },
    { color: '#1D1D1F', name: 'Dark' },
    { color: '#000000', name: 'Black' },
  ];

  return (
    <div className="space-y-4">
      {/* Gradient Presets */}
      <div className="grid grid-cols-4 gap-2">
        {GRADIENT_PRESETS.map((preset) => {
          const isSelected = background.presetId === preset.id;
          return (
            <button
              key={preset.id}
              onClick={() => handlePresetClick(preset.id)}
              className={`group relative aspect-square rounded-xl overflow-hidden transition-all duration-200 hover:scale-105 active:scale-95 ${
                isSelected ? 'ring-2 ring-[#1D9BF0] ring-offset-2' : ''
              }`}
              style={{
                background: getGradientCSS(
                  preset.colors[0],
                  preset.colors[1],
                  preset.angle
                ),
              }}
              title={preset.name}
            >
              {/* Hover overlay with name */}
              <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors flex items-end justify-center pb-1">
                <span className="text-[9px] font-medium text-white/0 group-hover:text-white transition-colors">
                  {preset.name}
                </span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Custom Gradient Section */}
      <div className="pt-4 border-t border-black/[0.06]">
        <button
          onClick={() => setIsCustomExpanded(!isCustomExpanded)}
          className="w-full flex items-center justify-between text-[13px] font-medium text-[#86868B] hover:text-[#1D1D1F] transition-colors"
        >
          <span>Custom Gradient</span>
          <svg
            className={`w-4 h-4 transition-transform duration-200 ${isCustomExpanded ? 'rotate-180' : ''}`}
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
          </svg>
        </button>

        {isCustomExpanded && (
          <div className="mt-4 space-y-4">
            <div className="flex items-center gap-3">
              <div className="relative">
                <input
                  type="color"
                  value={customStart}
                  onChange={(e) => setCustomStart(e.target.value)}
                  className="w-11 h-11 rounded-xl cursor-pointer border border-black/[0.06]"
                />
                <span className="absolute -bottom-5 left-1/2 -translate-x-1/2 text-[10px] font-medium text-[#86868B]">
                  Start
                </span>
              </div>

              <div
                className="flex-1 h-11 rounded-xl transition-all duration-300 border border-black/[0.06]"
                style={{
                  background: getGradientCSS(customStart, customEnd, 135),
                }}
              />

              <div className="relative">
                <input
                  type="color"
                  value={customEnd}
                  onChange={(e) => setCustomEnd(e.target.value)}
                  className="w-11 h-11 rounded-xl cursor-pointer border border-black/[0.06]"
                />
                <span className="absolute -bottom-5 left-1/2 -translate-x-1/2 text-[10px] font-medium text-[#86868B]">
                  End
                </span>
              </div>
            </div>

            <button
              onClick={handleCustomGradient}
              className="w-full mt-6 py-2.5 px-4 bg-[#F5F5F7] hover:bg-[#E5E5EA] rounded-xl text-[13px] font-medium text-[#1D1D1F] transition-all duration-200"
            >
              Apply Gradient
            </button>
          </div>
        )}
      </div>

      {/* Solid Colors */}
      <div className="pt-4 border-t border-black/[0.06]">
        <label className="text-[13px] font-medium text-[#86868B] mb-3 block">
          Solid Colors
        </label>
        <div className="flex gap-2">
          {solidColors.map(({ color, name }) => {
            const isSelected = background.type === 'solid' && background.solid === color;
            return (
              <button
                key={color}
                onClick={() => handleSolidColor(color)}
                className={`relative w-10 h-10 rounded-xl transition-all duration-200 hover:scale-110 active:scale-95 border ${
                  isSelected
                    ? 'ring-2 ring-[#1D9BF0] ring-offset-2'
                    : 'border-black/[0.08]'
                }`}
                style={{ background: color }}
                title={name}
              />
            );
          })}
        </div>
      </div>
    </div>
  );
}
