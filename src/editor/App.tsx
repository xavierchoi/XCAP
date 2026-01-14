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
      <div className="flex items-center justify-center min-h-screen bg-[#F5F5F7]">
        <div className="flex flex-col items-center gap-5">
          <div className="w-10 h-10 border-[3px] border-[#E5E5EA] border-t-[#1D9BF0] rounded-full animate-spin" />
          <span className="text-[#86868B] text-[13px] font-medium tracking-wide">Loading...</span>
        </div>
      </div>
    );
  }

  if (!tweetData) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-[#F5F5F7]">
        <div className="flex flex-col items-center gap-4 animate-fade-in-up">
          <img
            src="/icons/icon128.png"
            alt="Xcap"
            className="w-20 h-20 rounded-[22px] shadow-lg"
          />
          <div className="text-center mt-2">
            <h1 className="text-[22px] font-semibold text-[#1D1D1F] tracking-tight">No capture found</h1>
            <p className="text-[#86868B] text-[15px] mt-2 max-w-[280px] leading-relaxed">
              Click the capture button on any post on X to get started
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F5F5F7] flex">
      {/* Preview Area */}
      <div className="flex-1 flex items-center justify-center p-16 relative">
        {/* Subtle grid pattern */}
        <div
          className="absolute inset-0 opacity-[0.4]"
          style={{
            backgroundImage: `radial-gradient(circle, #C7C7CC 1px, transparent 1px)`,
            backgroundSize: '24px 24px',
          }}
        />

        <div className="relative animate-scale-in">
          <Preview tweetData={tweetData} settings={settings} />
        </div>
      </div>

      {/* Controls Panel */}
      <aside className="w-[360px] bg-white/80 backdrop-blur-xl border-l border-black/[0.04] flex flex-col shadow-[-1px_0_0_0_rgba(0,0,0,0.04)]">
        {/* Header */}
        <header className="px-7 pt-7 pb-5 border-b border-black/[0.04]">
          <div className="flex items-center gap-3.5">
            <img
              src="/icons/icon48.png"
              alt="Xcap"
              className="w-11 h-11 rounded-[13px] shadow-md"
            />
            <div>
              <h1 className="text-[17px] font-semibold text-[#1D1D1F] tracking-tight">Xcap</h1>
              <p className="text-[12px] text-[#86868B]">Post Screenshot Editor</p>
            </div>
          </div>
        </header>

        {/* Scrollable Controls */}
        <div className="flex-1 overflow-y-auto px-7 py-6">
          <Controls settings={settings} onChange={handleSettingsChange} />
        </div>

        {/* Export Actions */}
        <footer className="px-7 py-6 border-t border-black/[0.04] bg-white/50">
          <ExportButtons settings={settings} tweetData={tweetData} />
        </footer>
      </aside>
    </div>
  );
}
