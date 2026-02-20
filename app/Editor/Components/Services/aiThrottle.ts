// aiThrottle.ts

/**
 * DEBOUNCE
 * Purpose: "Wait until the user STOPS typing for X ms."
 * Best For: AI Autocomplete, Search Bars, Window Resizing.
 * * How it works:
 * 1. You type "H". Timer starts (e.g. 500ms).
 * 2. You type "He" (100ms later). Old timer is cancelled. New timer starts (500ms).
 * 3. You stop typing.
 * 4. 500ms passes -> The function finally runs with "He".
 */
export function debounce<T extends (...args: any[]) => void>(
  func: T,
  wait: number
): (...args: Parameters<T>) => void {
  let timeout: ReturnType<typeof setTimeout> | null = null;

  return (...args: Parameters<T>) => {
    // 1. Reset the timer on every call
    if (timeout) {
      clearTimeout(timeout);
    }

    // 2. Start a new timer
    timeout = setTimeout(() => {
      func(...args);
    }, wait);
  };
}

/**
 * THROTTLE
 * Purpose: "Run this function at most once every X ms."
 * Best For: Scroll listeners, Mouse movement, Game loops.
 * * How it works:
 * 1. You scroll. Function runs immediately.
 * 2. You keep scrolling. Function is blocked for X ms.
 * 3. X ms passes. Function runs again if you are still scrolling.
 */
export function throttle<T extends (...args: any[]) => void>(
  func: T,
  limit: number
): (...args: Parameters<T>) => void {
  let inThrottle: boolean = false;
  
  return (...args: Parameters<T>) => {
    if (!inThrottle) {
      func(...args);
      inThrottle = true;
      setTimeout(() => (inThrottle = false), limit);
    }
  };
}