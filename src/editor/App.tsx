import { useState, useEffect } from 'react';
import type { TweetData, EditorSettings } from '../shared/types';
import { DEFAULT_SETTINGS } from '../shared/types';
import { getTweetData, getSettings, saveSettings } from '../shared/storage';
import Preview from './components/Preview';
import Controls from './components/Controls';
import ExportButtons from './components/ExportButtons';

export default function App(): JSX.Element {
  const [tweetData, setTweetData] = useState<TweetData | null>(null);
  const [settings, setSettings] = useState<EditorSettings>(DEFAULT_SETTINGS);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadData() {
      const [tweet, savedSettings] = await Promise.all([
        getTweetData(),
        getSettings(),
      ]);

      if (tweet) {
        setTweetData(tweet);
      }

      if (savedSettings) {
        setSettings(savedSettings);
      }

      setLoading(false);
    }

    loadData();
  }, []);

  useEffect(() => {
    if (!loading) {
      saveSettings(settings);
    }
  }, [settings, loading]);

  function handleSettingsChange(newSettings: Partial<EditorSettings>): void {
    setSettings((prev) => ({ ...prev, ...newSettings }));
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-[var(--bg-canvas)]">
        <div className="flex flex-col items-center gap-3">
          <div className="w-6 h-6 border-2 border-[var(--border)] border-t-[var(--text-secondary)] rounded-full animate-spin" />
          <span className="font-mono text-[11px] text-[var(--text-muted)] uppercase tracking-wider">Loading</span>
        </div>
      </div>
    );
  }

  if (!tweetData) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-[var(--bg-canvas)]">
        <div className="flex flex-col items-center gap-6 animate-slide-up">
          <div className="w-12 h-12 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border)] flex items-center justify-center">
            <img src="/icons/icon48.png" alt="Xcap" className="w-8 h-8" />
          </div>
          <div className="text-center">
            <h1 className="text-lg font-semibold text-[var(--text-primary)] tracking-tight">No capture found</h1>
            <p className="text-[var(--text-secondary)] text-sm mt-2 max-w-[240px]">
              Click the capture button on any X post to get started
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] flex">
      {/* Preview Area */}
      <div className="flex-1 flex items-center justify-center p-12 relative">
        {/* Subtle dot grid */}
        <div
          className="absolute inset-0 opacity-30"
          style={{
            backgroundImage: `radial-gradient(circle, var(--text-muted) 0.5px, transparent 0.5px)`,
            backgroundSize: '32px 32px',
          }}
        />

        <div className="relative animate-scale-in">
          <Preview tweetData={tweetData} settings={settings} />
        </div>
      </div>

      {/* Controls Panel - Flat, minimal, vertically centered */}
      <aside className="w-[280px] bg-[var(--bg-panel)] border-l border-[var(--border)] flex flex-col justify-center">
        <div className="px-5 py-6">
          {/* Header - Compact */}
          <header className="mb-5">
            <div className="flex items-center gap-3">
              <img src="/icons/icon48.png" alt="Xcap" className="w-8 h-8 rounded-md" />
              <div>
                <h1 className="text-sm font-semibold text-[var(--text-primary)] tracking-tight">Xcap</h1>
                <p className="font-mono text-[10px] text-[var(--text-muted)] uppercase tracking-wider">Editor</p>
              </div>
            </div>
          </header>

          {/* Controls */}
          <div className="mb-5">
            <Controls settings={settings} onChange={handleSettingsChange} />
          </div>

          {/* Export Actions */}
          <div className="pt-4 border-t border-[var(--border)]">
            <ExportButtons settings={settings} tweetData={tweetData} />
          </div>
        </div>
      </aside>
    </div>
  );
}
