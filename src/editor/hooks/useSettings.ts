import { useState, useEffect, useCallback } from 'react';
import type { EditorSettings } from '../../shared/types';
import { DEFAULT_SETTINGS } from '../../shared/types';
import { getSettings, saveSettings } from '../../shared/storage';

export function useSettings(initialLoading: boolean) {
  const [settings, setSettings] = useState<EditorSettings>(DEFAULT_SETTINGS);

  useEffect(() => {
    getSettings().then((saved) => {
      if (saved) setSettings(saved);
    });
  }, []);

  useEffect(() => {
    if (!initialLoading) {
      saveSettings(settings);
    }
  }, [settings, initialLoading]);

  const updateSettings = useCallback((partial: Partial<EditorSettings>) => {
    setSettings((prev) => ({ ...prev, ...partial }));
  }, []);

  return { settings, updateSettings };
}
