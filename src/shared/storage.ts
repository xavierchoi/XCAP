import type { TweetData, EditorSettings } from './types';

export const STORAGE_KEYS = {
  TWEET_DATA: 'xcap_tweet_data',
  SETTINGS: 'xcap_settings',
} as const;

// Settings memory cache with TTL
let settingsCache: EditorSettings | null = null;
let settingsCacheTime = 0;
const CACHE_TTL = 5000;

export async function saveTweetData(data: TweetData): Promise<void> {
  await chrome.storage.local.set({ [STORAGE_KEYS.TWEET_DATA]: data });
}

export async function getTweetData(): Promise<TweetData | null> {
  const result = await chrome.storage.local.get(STORAGE_KEYS.TWEET_DATA);
  return result[STORAGE_KEYS.TWEET_DATA] || null;
}

export async function saveSettings(settings: EditorSettings): Promise<void> {
  settingsCache = settings;
  settingsCacheTime = Date.now();
  await chrome.storage.local.set({ [STORAGE_KEYS.SETTINGS]: settings });
}

export async function getSettings(): Promise<EditorSettings | null> {
  if (settingsCache && (Date.now() - settingsCacheTime) < CACHE_TTL) {
    return settingsCache;
  }
  const result = await chrome.storage.local.get(STORAGE_KEYS.SETTINGS);
  settingsCache = result[STORAGE_KEYS.SETTINGS] || null;
  settingsCacheTime = Date.now();
  return settingsCache;
}
