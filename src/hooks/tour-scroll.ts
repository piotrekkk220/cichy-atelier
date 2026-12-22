import { useSyncExternalStore } from 'react';

export const compactSceneQuery = '(max-width: 759px), (pointer: coarse)';

export const tourScrollQuery =
  '(min-width: 760px) and (min-height: 480px) and (pointer: fine) and (prefers-reduced-motion: no-preference)';

export function tourScrollRange(section: HTMLElement) {
  const shell = section.firstElementChild as HTMLElement;
  const bounds = section.getBoundingClientRect();
  return { top: bounds.top, distance: Math.max(0, bounds.height - shell.offsetHeight) };
}

const compact = typeof window !== 'undefined' && window.matchMedia?.(compactSceneQuery);

function subscribe(notify: () => void) {
  if (!compact) return () => {};
  compact.addEventListener('change', notify);
  return () => compact.removeEventListener('change', notify);
}

export function useGalleryOnly() {
  return useSyncExternalStore(
    subscribe,
    () => !compact || compact.matches,
    () => true,
  );
}
