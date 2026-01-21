import { useState, useEffect, useCallback } from 'react';
import type { EditorSettings } from '../../shared/types';
import { DEFAULT_SETTINGS } from '../../shared/types';
import { getSettings, saveSettings } from '../../shared/storage';

export function useSettings(initialLoading: boolean) {
  const [settings, setSettings] = useState<EditorSettings>(DEFAULT_SETTINGS);

  useEffect(() => {
    getSettings()
      .then((saved) => {
        if (saved) setSettings(saved);
      })
      .catch((err) => {
        console.error('[Xcap] Failed to load settings:', err);
      });
  }, []);

  useEffect(() => {
    if (!initialLoading) {
      saveSettings(settings).catch((err) => {
        console.error('[Xcap] Failed to save settings:', err);
      });
    }
  }, [settings, initialLoading]);

  const updateSettings = useCallback((partial: Partial<EditorSettings>) => {
    setSettings((prev) => ({ ...prev, ...partial }));
  }, []);

  return { settings, updateSettings };
}
