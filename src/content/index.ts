import { setupMenuInjection, getCurrentTweet } from './button';
import { extractTweetData } from './extractor';

function isXPage(): boolean {
  const hostname = window.location.hostname;
  return hostname === 'x.com' || hostname === 'twitter.com';
}

function findTweetElements(): HTMLElement[] {
  try {
    return Array.from(
      document.querySelectorAll('article[data-testid="tweet"]')
    ) as HTMLElement[];
  } catch {
    return [];
  }
}

async function handleCapture(): Promise<void> {
  const tweetElement = getCurrentTweet();
  if (!tweetElement) {
    console.error('[Xcap] No tweet element found');
    return;
  }

  try {
    console.log('[Xcap] Starting capture...');
    await extractTweetData(tweetElement);
    console.log('[Xcap] Capture complete!');
  } catch (error) {
    console.error('[Xcap] Capture failed:', error);
  }
}

function processNewTweets(): void {
  try {
    const tweets = findTweetElements();
    for (const tweet of tweets) {
      setupMenuInjection(tweet, handleCapture);
    }
  } catch (error) {
    console.error('[Xcap] Process tweets failed:', error);
  }
}

let observer: MutationObserver | null = null;
let debounceTimer: ReturnType<typeof setTimeout> | null = null;

function cleanup(): void {
  if (observer) {
    observer.disconnect();
    observer = null;
  }
  if (debounceTimer) {
    clearTimeout(debounceTimer);
    debounceTimer = null;
  }
}

function initializeObserver(): void {
  if (observer) return;
  if (!document.body) return;

  try {
    observer = new MutationObserver((mutations) => {
      // childList mutation이 있으면 처리 (필터링 완화)
      const hasRelevantChange = mutations.some(mutation =>
        mutation.type === 'childList' && mutation.addedNodes.length > 0
      );

      if (!hasRelevantChange) return;

      // 500ms debounce (X.com React와의 충돌 방지)
      if (debounceTimer) clearTimeout(debounceTimer);
      debounceTimer = setTimeout(() => {
        processNewTweets();
      }, 500);
    });

    // 타임라인 컨테이너만 감시 (전체 body 대신)
    const timeline = document.querySelector('main[role="main"]');
    const target = timeline || document.body;

    observer.observe(target, {
      childList: true,
      subtree: true,
    });

    // cleanup 등록
    window.addEventListener('beforeunload', cleanup);
  } catch (error) {
    console.error('[Xcap] Observer init failed:', error);
  }
}

let initRetryCount = 0;
const MAX_INIT_RETRIES = 50;

function init(): void {
  try {
    if (!isXPage()) {
      return;
    }

    console.log('[Xcap] Content script loaded');

    // Wait for body to be available (최대 50회 재시도)
    if (!document.body) {
      if (initRetryCount < MAX_INIT_RETRIES) {
        initRetryCount++;
        setTimeout(init, 100);
      }
      return;
    }

    processNewTweets();
    initializeObserver();
  } catch (error) {
    console.error('[Xcap] Init failed:', error);
  }
}

// Safe initialization
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
