import { useSyncExternalStore } from 'react';

// Tailwind's md breakpoint.
export const MOBILE_QUERY = '(max-width: 767px)';

function subscribe(onChange) {
  const mediaQuery = window.matchMedia(MOBILE_QUERY);
  mediaQuery.addEventListener('change', onChange);
  return () => mediaQuery.removeEventListener('change', onChange);
}

function getIsMobile() {
  return window.matchMedia(MOBILE_QUERY).matches;
}

export function useIsMobile() {
  return useSyncExternalStore(subscribe, getIsMobile);
}
