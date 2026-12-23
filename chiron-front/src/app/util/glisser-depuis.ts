const COURSE_PX = 28;
const ANIMATIONS_REDUITES = '(prefers-reduced-motion: reduce)';

export function glisserDepuis(element: HTMLElement, sens: 1 | -1): void {
  if (!element.animate || matchMedia(ANIMATIONS_REDUITES).matches) return;
  const style = getComputedStyle(element);
  element.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 160, easing: 'ease-out' });
  element.animate([{ transform: `translateX(${sens * COURSE_PX}px)` }, { transform: 'none' }], {
    duration: parseFloat(style.getPropertyValue('--duree-nette')) || 260,
    easing: style.getPropertyValue('--ease-ressort') || 'ease-out',
  });
}
