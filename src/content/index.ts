import { setupMenuInjection, getCurrentTweet } from './button';
import { extractTweetData } from './extractor';
import {
  TWEET_PROCESS_DEBOUNCE_MS,
  MAX_INIT_RETRIES,
  INIT_RETRY_INTERVAL_MS,
} from './constants';

function isXPage(): boolean {
  const hostname = window.location.hostname;
  return hostname === 'x.com' || hostname === 'twitter.com';
}

const PRIMARY_TWEET_SELECTOR = 'article[data-testid="tweet"]';
const FALLBACK_TWEET_SELECTOR = 'article[role="article"]';

function hasMenuButton(element: HTMLElement): boolean {
  return element.querySelector('button[aria-haspopup="menu"]') !== null;
}

function findTweetElements(): HTMLElement[] {
  try {
    const primaryTweets = Array.from(
      document.querySelectorAll(PRIMARY_TWEET_SELECTOR)
    ) as HTMLElement[];

    const candidates = primaryTweets.length
      ? primaryTweets
      : (Array.from(document.querySelectorAll(FALLBACK_TWEET_SELECTOR)) as HTMLElement[]);

    return candidates.filter(hasMenuButton);
  } catch (error) {
    console.error('[Xcap] Failed to find tweet elements:', error);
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

function isTweetCandidate(node: HTMLElement): boolean {
  if (node.matches(PRIMARY_TWEET_SELECTOR)) return true;
  if (node.matches(FALLBACK_TWEET_SELECTOR)) {
    return hasMenuButton(node);
  }
  return false;
}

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
      const hasRelevantChange = mutations.some((mutation) => {
        if (mutation.type !== 'childList' || mutation.addedNodes.length === 0) {
          return false;
        }

        return Array.from(mutation.addedNodes).some((node) => {
          if (!(node instanceof HTMLElement)) {
            return false;
          }

          if (isTweetCandidate(node)) {
            return true;
          }

          if (node.querySelector?.(PRIMARY_TWEET_SELECTOR)) {
            return true;
          }

          const fallbackCandidates = Array.from(
            node.querySelectorAll?.(FALLBACK_TWEET_SELECTOR) ?? []
          );
          return fallbackCandidates.some((candidate) =>
            candidate instanceof HTMLElement ? hasMenuButton(candidate) : false
          );
        });
      });

      if (!hasRelevantChange) return;

      // debounce (X.com React와의 충돌 방지)
      if (debounceTimer) clearTimeout(debounceTimer);
      debounceTimer = setTimeout(() => {
        processNewTweets();
      }, TWEET_PROCESS_DEBOUNCE_MS);
    });

    observer.observe(document.body, {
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

function init(): void {
  try {
    if (!isXPage()) {
      return;
    }

    console.log('[Xcap] Content script loaded');

    // Wait for body to be available
    if (!document.body) {
      if (initRetryCount < MAX_INIT_RETRIES) {
        initRetryCount++;
        setTimeout(init, INIT_RETRY_INTERVAL_MS);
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
