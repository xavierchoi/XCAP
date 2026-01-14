import type { GradientPreset } from './types';

export const GRADIENT_PRESETS: GradientPreset[] = [
  { id: 'sunset', name: 'Sunset', colors: ['#FF6B6B', '#FFE66D'], angle: 135 },
  { id: 'ocean', name: 'Ocean', colors: ['#667eea', '#764ba2'], angle: 135 },
  { id: 'forest', name: 'Forest', colors: ['#11998e', '#38ef7d'], angle: 135 },
  { id: 'cotton-candy', name: 'Cotton Candy', colors: ['#D299C2', '#FEF9D7'], angle: 135 },
  { id: 'peach', name: 'Peach', colors: ['#FFD89B', '#19547B'], angle: 135 },
  { id: 'midnight', name: 'Midnight', colors: ['#232526', '#414345'], angle: 135 },
  { id: 'royal', name: 'Royal', colors: ['#141E30', '#243B55'], angle: 135 },
  { id: 'lavender', name: 'Lavender', colors: ['#E8CBC0', '#636FA4'], angle: 135 },
  { id: 'aurora', name: 'Aurora', colors: ['#00C9FF', '#92FE9D'], angle: 135 },
  { id: 'flamingo', name: 'Flamingo', colors: ['#FC466B', '#3F5EFB'], angle: 135 },
  { id: 'emerald', name: 'Emerald', colors: ['#348F50', '#56B4D3'], angle: 135 },
  { id: 'cosmic', name: 'Cosmic', colors: ['#2E3192', '#1BFFFF'], angle: 135 },
];

export function getGradientCSS(
  start: string,
  end: string,
  angle: number = 135
): string {
  return `linear-gradient(${angle}deg, ${start}, ${end})`;
}

export function getPresetById(id: string): GradientPreset | undefined {
  return GRADIENT_PRESETS.find((preset) => preset.id === id);
}
