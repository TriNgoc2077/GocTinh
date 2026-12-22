/**
 * Mobile peek bar: on narrow screens the result sits below the form, so show the
 * headline figure in a bar pinned to the bottom until the real headline scrolls
 * into view. Once the reader has scrolled past it (into the article), stay hidden.
 *
 * @param above How far above the viewport, in px, the headline may be and still count
 * as seen. Pass a larger value on a page that grows after it loads.
 */
export function setupPeek(above = document.documentElement.scrollHeight): void {
  if (!('IntersectionObserver' in window)) return;
  const $ = (id: string) => document.getElementById(id)!;
  const peek = $('peek');
  const setOff = (off: boolean) => {
    peek.classList.toggle('is-off', off);
    peek.inert = off;
  };
  setOff(true);
  peek.hidden = false;
  // Include the page above the viewport so jumping straight to the footer
  // also crosses the observer boundary, even if the headline was skipped.
  new IntersectionObserver(([entry]) => setOff(entry.isIntersecting), {
    rootMargin: `${above}px 0px 0px`,
  }).observe($('headline'));
  $('peek-more').addEventListener('click', () => {
    const smooth = !matchMedia('(prefers-reduced-motion: reduce)').matches;
    $('result-heading').closest('section')!.scrollIntoView({ behavior: smooth ? 'smooth' : 'auto', block: 'start' });
    $('headline-block').focus({ preventScroll: true });
  });
}
