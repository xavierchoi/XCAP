import { getTweetCaptureData, hideCleanTargets, restoreCleanTargets } from './extractor';
import { SCROLL_SETTLE_DELAY_MS, RENDER_SETTLE_DELAY_MS } from './constants';

// Store the last right-clicked tweet element
let lastRightClickedTweet: WeakRef<HTMLElement> | null = null;

function isXPage(): boolean {
  const hostname = window.location.hostname;
  return hostname === 'x.com' || hostname === 'twitter.com';
}

const PRIMARY_TWEET_SELECTOR = 'article[data-testid="tweet"]';
const FALLBACK_TWEET_SELECTOR = 'article[role="article"]';

function hasMenuButton(element: HTMLElement): boolean {
  return element.querySelector('button[aria-haspopup="menu"]') !== null;
}

// Only run on X.com pages
if (isXPage()) {
  // Track right-clicked tweet for context menu capture
  document.addEventListener('contextmenu', (e) => {
    const target = e.target as HTMLElement;
    const tweet = target.closest(PRIMARY_TWEET_SELECTOR) as HTMLElement | null
      ?? target.closest(FALLBACK_TWEET_SELECTOR) as HTMLElement | null;

    if (tweet && hasMenuButton(tweet)) {
      lastRightClickedTweet = new WeakRef(tweet);
    } else {
      lastRightClickedTweet = null;
    }
  });

  // Message handler for background script requests
  chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
    if (message.type === 'GET_TWEET_AT_POSITION') {
      const tweet = lastRightClickedTweet?.deref();

      if (!tweet || !document.contains(tweet)) {
        sendResponse({ success: false, error: 'No tweet found' });
        return false;
      }

      // Scroll tweet into view and get capture data
      tweet.scrollIntoView({ behavior: 'instant', block: 'center' });

      // Wait for scroll and render
      setTimeout(async () => {
        try {
          const tweetData = await getTweetCaptureData(tweet);
          sendResponse({ success: true, tweetData });
        } catch (error) {
          console.error('[Xcap] Failed to get tweet data:', error);
          sendResponse({ success: false, error: String(error) });
        }
      }, SCROLL_SETTLE_DELAY_MS);

      return true; // Keep message channel open for async response
    }

    if (message.type === 'PREPARE_CLEAN_CAPTURE') {
      const tweet = lastRightClickedTweet?.deref();

      if (!tweet || !document.contains(tweet)) {
        sendResponse({ success: false, error: 'No tweet found' });
        return false;
      }

      // Hide clean targets and wait for render
      hideCleanTargets(tweet);

      setTimeout(() => {
        const rect = tweet.getBoundingClientRect();
        sendResponse({
          success: true,
          rect: { x: rect.x, y: rect.y, width: rect.width, height: rect.height },
        });
      }, RENDER_SETTLE_DELAY_MS);

      return true; // Keep message channel open for async response
    }

    if (message.type === 'RESTORE_CLEAN_CAPTURE') {
      restoreCleanTargets();
      sendResponse({ success: true });
      return false;
    }

    return false;
  });
}
