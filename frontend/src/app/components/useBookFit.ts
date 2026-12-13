import { useLayoutEffect, type RefObject } from 'react';

// The layout reflows first. Fit any remaining excess (longer prompts, an
// expanded help panel, etc.) inside the binding without changing browser zoom.
export function useBookFit(frame: RefObject<HTMLElement | null>, active: boolean) {
  useLayoutEffect(() => {
    const paper = frame.current;
    if (!active || !paper) return;
    let lastSize = '';
    const size = (page: HTMLElement) =>
      [paper.clientWidth, paper.clientHeight, page.offsetWidth, page.offsetHeight, page.scrollWidth, page.scrollHeight].join(':');

    const fit = (reset = false) => {
      const page = paper.firstElementChild;
      if (!(page instanceof HTMLElement) || !paper.clientHeight || !paper.clientWidth) return;
      if (!reset && lastSize === size(page)) return;
      page.style.removeProperty('zoom');
      // A narrower line of text may unwrap at the new scale. Find the largest
      // readable fit, and never let a short previous activity shrink the next.
      const fits = () => paper.scrollHeight <= paper.clientHeight + 1 &&
        paper.scrollWidth <= paper.clientWidth + 1;
      if (!fits()) {
        let low = 0;
        let high = 100;
        while (high - low > 1) {
          const mid = Math.floor((low + high) / 2);
          page.style.zoom = String(mid / 100);
          if (fits()) low = mid;
          else high = mid;
        }
        page.style.zoom = String(Math.max(1, low) / 100);
      }
      lastSize = size(page);
    };
    const resize = new ResizeObserver(() => fit());
    resize.observe(paper);
    if (paper.firstElementChild) resize.observe(paper.firstElementChild);
    const changes = new MutationObserver(records => {
      if (records.some(r => r.target === paper)) {
        resize.disconnect();
        resize.observe(paper);
        if (paper.firstElementChild) resize.observe(paper.firstElementChild);
      }
      if (records.some(r => r.target === paper || r.type === 'attributes' ||
        (r.target instanceof HTMLElement && r.target.matches('.reading-round,.reading-play,.chronicle-page,.camp-lesson,.book-blending-lesson')))) fit(true);
    });
    changes.observe(paper, {childList:true, subtree:true, attributeFilter:['open']});
    fit();
    return () => {
      changes.disconnect();
      resize.disconnect();
    };
  }, [active, frame]);
}
