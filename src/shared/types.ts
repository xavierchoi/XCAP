export interface TweetData {
  imageData: string; // base64 encoded image
  cleanImageData?: string; // clean mode image (stats removed)
  theme: 'dark' | 'light';
  hasMedia: boolean;
  timestamp: number;
  width: number;
  height: number;
}

export interface GradientPreset {
  id: string;
  name: string;
  colors: [string, string];
  angle: number;
}

export interface BackgroundSettings {
  type: 'gradient' | 'solid';
  gradient?: {
    start: string;
    end: string;
    angle: number;
  };
  solid?: string;
  presetId?: string;
}

export interface EditorSettings {
  background: BackgroundSettings;
  padding: number;
  borderRadius: number;
  mode: 'original' | 'clean';
}

export const DEFAULT_SETTINGS: EditorSettings = {
  background: {
    type: 'gradient',
    presetId: 'sunset',
  },
  padding: 32,
  borderRadius: 16,
  mode: 'original',
};
