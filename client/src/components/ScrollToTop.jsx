import { useLayoutEffect } from 'react';
import { useLocation } from 'react-router-dom';

/**
 * Jumps scroll cleanly to top without inheriting smooth-scroll delay.
 */
export function scrollToTopInstant() {
  window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  document.documentElement.scrollTop = 0;
  document.body.scrollTop = 0;
}

/**
 * Resets viewport scroll position on pathname navigation so SPA transitions
 * (such as proceeding to Checkout from a scrolled menu) always open at the top.
 */
export default function ScrollToTop() {
  const { pathname, hash } = useLocation();

  useLayoutEffect(() => {
    if (hash) return;
    scrollToTopInstant();
  }, [pathname, hash]);

  return null;
}
