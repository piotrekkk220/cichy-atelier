export const compactSceneQuery = '(max-width: 759px), (pointer: coarse)'

export const tourScrollQuery = '(min-width: 760px) and (min-height: 480px) and (pointer: fine) and (prefers-reduced-motion: no-preference)'

export function tourScrollRange(section: HTMLElement) {
  const shell = section.firstElementChild as HTMLElement
  const bounds = section.getBoundingClientRect()
  return { top: bounds.top, distance: Math.max(0, bounds.height - shell.offsetHeight) }
}
