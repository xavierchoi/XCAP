/**
 * Content Script Constants
 *
 * 매직 넘버를 의미 있는 이름의 상수로 정의하여
 * 코드의 의도를 명확하게 전달합니다.
 */

// Timing constants (ms)
export const MENU_POLL_INTERVAL_MS = 50;
export const MENU_WAIT_TIMEOUT_MS = 500;
export const TWEET_PROCESS_DEBOUNCE_MS = 500;

// Retry configuration
export const MAX_INIT_RETRIES = 50;
export const INIT_RETRY_INTERVAL_MS = 100;

// Capture timing delays
export const SCROLL_SETTLE_DELAY_MS = 200;
export const RENDER_SETTLE_DELAY_MS = 100;
