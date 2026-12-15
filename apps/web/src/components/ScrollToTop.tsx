import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

/** Scroll to top on path change (but not on query-string changes like filters). */
export function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, [pathname]);
  return null;
}
