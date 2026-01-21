import { MENU_POLL_INTERVAL_MS, MENU_WAIT_TIMEOUT_MS } from './constants';

// Xcap 아이콘 (PNG base64)
const XCAP_ICON_BASE64 = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABgAAAAYCAYAAADgdz34AAAAAXNSR0IArs4c6QAAAERlWElmTU0AKgAAAAgAAYdpAAQAAAABAAAAGgAAAAAAA6ABAAMAAAABAAEAAKACAAQAAAABAAAAGKADAAQAAAABAAAAGAAAAADiNXWtAAAEqUlEQVRIDe1Uf1DTZRj/fMfYYGMbG4zBYMAEZfzsBmweMM9C4Q47FMvMfmE/TLTgOq+zIrskjTJOyS4vE/+xs7iDu0KUwKIDujpyKAKiqRgMHL9hsDm2wdh4++6P7QAp6u96/3me932f5/N5P8/7vC/wnxpEDD9yCDJSBPY/Fc5cLfCGAMLEMs1mrN2UN+0jWe+UxgX6z/T2EH7hk1SpTb9aPvVXAeWAb/qrooM+qh0v17CzIjqmffC7yQlqgaBydywUbZ+1T6n21gUyraK54a4GUdprDSthrUhg/gji6YDUr0cj92W/VAf0m61Qb98IOY+NJN8F5McHEdLXSg3OEChUmZi3GsbvtZyMUW4/aVxO8hBBfQ74osfi6m5EFm4ovWQFxeMgv+hp0mcDlRLMRUBfNx5Y7GSOI6Cu3NGTg8kcSi7izZvHh1Rr1ud2rUrwfq6kvD38mQNN97wgjAzDrqIXcOHLavQZF5CQkYihOzqsiY2C1WgDUyhAtthCjilGKGKxdaBHW8B6/uzVxSRLFGjzsa54MPl603g0F3585JYexq2bA/A2GaAJo2469D36iUmj+AHxM1hMVg4/TZORrZRTWT4G6EKSKFXPhW75/mdTqVuwu0mWdNEVjvypHmsgF5ZJIEaJEQuwPTMeeX7GDzRVOz7F4XYzXgQL/XCgBdR5ftbH343mvfl9qBLFj9th6tcxaXCHG9xlGe4JKQFDH7hFM2IXAEwmOCGhUEf4Y184Lmrk8qPUO+0mWu4CdQ6zVAsctD8fptI0F6exYLXbUdOmgzgmKcx0tyXFjbmEAOocb0bkRglh+gJsf6SqE7BFzoXv9FQFDeZcnOT2h2QavrfdhPeyZNi5+RH4xyTwFh6MHgIhntJ7FIDuYm6QzOHFZgE+XKyNDoaCA4w5yIrgLpLEm2dGJWwzRvylONE5gfoJFpw6rWJvRYGn9B4C6vOGuShJwIAoPBowGzB8fwTEi4JQwMt0n3i5lWqrA7+97YWSs00weXnDVyiGMCHVKi2o8BzKQ+BKTgr1a0xLjqNvhgVtbT2q9GZYBMI982MDGYvBSfXbgtH+rsxfs4++2ytNh+GnZkjnzFCKvGG2+7aV0HfljvdIcS0ksqYv5ihlRy6HRUimujrxSVkNWvO3Cd+IDW0YtlovgjhvT1rmQ76aYWyq65lS/PibFDzJLLAuCcSHgz7thX6/H04fcYO7rOcy3Iu64fsHTrToyk8dP0P3ySy8E9QI12yAWh2HNUE89NL/UcegEYN/6BEbzEHnuUqEpypxqTgHU7VlBRt2lVS4sVx2iQLXQuSlD089qirSXN+d/0TrN5WYb61H77Vm9AqDQImkYASI6S5mwj4+hmtWE/xj43Hs9a3053Wv0cQwnXdhLB4PKXBtTtS+xWsJ3Hq6We94rrapE0Pt14BZ+tU56AfKoM/EFQESGdQp6/DKtmRs4purx39u2J++p2RqMbjLX5HAHdTUWLnzl0lWoVY/p56YBdtpmYGNYiEqlI9UasC2U2a7KiKGL4LzyqvcOcvt3xK4ggngdfVyuUI3w0zizhlDjRPTJN7Zfz/ubk03uwJ3lgP+P//XFfgT+US9bYpFo84AAAAASUVORK5CYII=';

// 현재 캡쳐 대상 트윗 (WeakRef로 메모리 누수 방지)
let currentTweetRef: WeakRef<HTMLElement> | null = null;

// 캡쳐 콜백 저장
let captureCallback: (() => Promise<void>) | null = null;

/**
 * 트윗의 "..." 버튼에 클릭 이벤트 바인딩
 */
export function setupMenuInjection(
  tweetElement: HTMLElement,
  onCapture: () => Promise<void>
): void {
  // "..." 버튼 찾기 (aria-haspopup="menu" 속성으로 식별)
  const moreButton = tweetElement.querySelector(
    'button[aria-haspopup="menu"]'
  ) as HTMLButtonElement | null;

  if (!moreButton || moreButton.hasAttribute('data-xcap-bound')) {
    return;
  }

  // 이미 바인딩된 버튼 표시
  moreButton.setAttribute('data-xcap-bound', 'true');

  // 클릭 시 현재 트윗 저장 및 메뉴 주입 예약
  moreButton.addEventListener('click', async () => {
    currentTweetRef = new WeakRef(tweetElement);
    captureCallback = onCapture;

    try {
      // MutationObserver로 메뉴 감지 후 React 렌더링 완료 대기
      const menu = await waitForMenu(moreButton);
      if (!menu) {
        return;
      }
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          injectMenuOption(menu);
        });
      });
    } catch (error) {
      console.error('[Xcap] Menu injection failed:', error);
    }
  });
}

/**
 * 메뉴가 DOM에 나타날 때까지 대기
 * cleanup을 확실히 하여 observer 누적 방지
 */
function waitForMenu(anchor: HTMLElement): Promise<HTMLElement | null> {
  return new Promise((resolve) => {
    const findVisibleMenu = (): HTMLElement | null => {
      const menus = Array.from(document.querySelectorAll('[role="menu"]'))
        .filter((menu) => menu instanceof HTMLElement)
        .map((menu) => menu as HTMLElement)
        .filter((menu) => {
          const style = getComputedStyle(menu);
          const rect = menu.getBoundingClientRect();
          return (
            style.display !== 'none' &&
            style.visibility !== 'hidden' &&
            rect.width > 0 &&
            rect.height > 0
          );
        });

      if (menus.length === 0) {
        return null;
      }

      const anchorRect = anchor.getBoundingClientRect();
      const anchorCenterX = anchorRect.left + anchorRect.width / 2;
      const anchorCenterY = anchorRect.top + anchorRect.height / 2;

      let closestMenu = menus[0];
      let closestDistance = Number.POSITIVE_INFINITY;

      for (const menu of menus) {
        const rect = menu.getBoundingClientRect();
        const centerX = rect.left + rect.width / 2;
        const centerY = rect.top + rect.height / 2;
        const distance =
          (centerX - anchorCenterX) * (centerX - anchorCenterX) +
          (centerY - anchorCenterY) * (centerY - anchorCenterY);

        if (distance < closestDistance) {
          closestDistance = distance;
          closestMenu = menu;
        }
      }

      return closestMenu;
    };

    // 이미 메뉴가 있으면 바로 resolve
    const existingMenu = findVisibleMenu();
    if (existingMenu) {
      resolve(existingMenu);
      return;
    }

    let menuObserver: MutationObserver | null = null;
    let timeoutId: ReturnType<typeof setTimeout> | null = null;
    let pollId: ReturnType<typeof setInterval> | null = null;
    let resolved = false;

    const finalize = (menu: HTMLElement | null) => {
      if (resolved) return;
      resolved = true;
      if (menuObserver) {
        menuObserver.disconnect();
        menuObserver = null;
      }
      if (timeoutId) {
        clearTimeout(timeoutId);
        timeoutId = null;
      }
      if (pollId) {
        clearInterval(pollId);
        pollId = null;
      }
      resolve(menu);
    };

    menuObserver = new MutationObserver(() => {
      const menu = findVisibleMenu();
      if (menu) {
        finalize(menu);
      }
    });

    menuObserver.observe(document.body, { childList: true, subtree: true });

    pollId = setInterval(() => {
      const menu = findVisibleMenu();
      if (menu) {
        finalize(menu);
      }
    }, MENU_POLL_INTERVAL_MS);

    // 안전장치: timeout 후에도 메뉴가 없으면 null 반환
    timeoutId = setTimeout(() => {
      finalize(null);
    }, MENU_WAIT_TIMEOUT_MS);
  });
}

/**
 * 메뉴에 Xcap 캡쳐 옵션 추가
 */
function injectMenuOption(menu: HTMLElement): void {
  if (!menu.isConnected) return;

  // 기존 Xcap 아이템 제거 후 새로 추가 (레이스 컨디션 방지)
  menu.querySelectorAll('[data-xcap="capture"]').forEach(el => el.remove());

  const menuItem = createMenuItemElement();
  menu.appendChild(menuItem);
}

/**
 * 드롭다운 메뉴 닫기 및 완전히 닫힐 때까지 대기
 */
async function closeDropdownMenu(): Promise<void> {
  // Xcap 메뉴 아이템 제거
  document.querySelector('[data-xcap="capture"]')?.remove();

  // 메뉴가 이미 없으면 바로 반환
  if (!document.querySelector('[role="menu"]')) {
    return;
  }

  // 1차 시도: body 클릭으로 메뉴 닫기
  document.body.click();

  // 메뉴가 닫힐 때까지 대기 (최대 500ms)
  await waitForMenuClose();
}

/**
 * 메뉴가 닫힐 때까지 대기
 */
function waitForMenuClose(): Promise<void> {
  return new Promise((resolve) => {
    // 이미 메뉴가 없으면 바로 resolve
    if (!document.querySelector('[role="menu"]')) {
      resolve();
      return;
    }

    let checkCount = 0;
    const maxChecks = Math.ceil(MENU_WAIT_TIMEOUT_MS / MENU_POLL_INTERVAL_MS);

    const checkInterval = setInterval(() => {
      checkCount++;

      if (!document.querySelector('[role="menu"]') || checkCount >= maxChecks) {
        clearInterval(checkInterval);
        resolve();
      }
    }, MENU_POLL_INTERVAL_MS);
  });
}

/**
 * 트윗 캡쳐 실행
 */
async function executeTweetCapture(
  tweetElement: HTMLElement,
  callback: () => Promise<void>
): Promise<void> {
  // 요소가 여전히 DOM에 있는지 확인
  if (!document.contains(tweetElement)) {
    throw new Error('Tweet element is no longer in the DOM');
  }

  try {
    tweetElement.scrollIntoView({
      behavior: 'instant',
      block: 'center',
    });
  } catch (error) {
    console.error('[Xcap] scrollIntoView failed:', error);
  }

  // 스크롤 및 렌더링 완료 대기
  await new Promise((resolve) => setTimeout(resolve, 200));
  await callback();
}

/**
 * 메뉴 아이템 요소 생성
 */
function createMenuItemElement(): HTMLElement {
  const item = document.createElement('div');
  item.setAttribute('role', 'menuitem');
  item.setAttribute('data-xcap', 'capture');
  item.className = 'xcap-menu-item';
  item.tabIndex = 0;

  // 아이콘 컨테이너
  const iconContainer = document.createElement('div');
  iconContainer.className = 'xcap-menu-icon';

  const iconImg = document.createElement('img');
  iconImg.src = XCAP_ICON_BASE64;
  iconImg.style.width = '100%';
  iconImg.style.height = '100%';
  iconContainer.appendChild(iconImg);

  // 텍스트 컨테이너
  const textContainer = document.createElement('div');
  textContainer.className = 'xcap-menu-text';
  textContainer.textContent = 'Capture with Xcap';

  item.appendChild(iconContainer);
  item.appendChild(textContainer);

  item.addEventListener('click', async (e) => {
    e.preventDefault();
    e.stopPropagation();

    const tweetToCapture = currentTweetRef?.deref();
    const callback = captureCallback;

    // 메뉴가 완전히 닫힐 때까지 대기
    await closeDropdownMenu();

    // 추가 안전 대기 (렌더링 완료)
    await new Promise((resolve) => setTimeout(resolve, 100));

    if (tweetToCapture && callback) {
      try {
        await executeTweetCapture(tweetToCapture, callback);
      } catch (error) {
        console.error('[Xcap] Capture failed:', error);
      }
    }
  });

  return item;
}

/**
 * 현재 캡쳐 대상 트윗 반환
 */
export function getCurrentTweet(): HTMLElement | null {
  return currentTweetRef?.deref() ?? null;
}
