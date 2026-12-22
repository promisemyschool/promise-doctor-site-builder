'use client';

import { useEffect } from 'react';

export function ScrollToSection({ id }: { id?: string | null }) {
  useEffect(() => {
    const target = id || window.location.hash.replace(/^#/, '');
    if (!target) return;
    const scroll = () => {
      document.getElementById(target)?.scrollIntoView({
        behavior: 'smooth',
        block: 'start',
      });
    };
    const frame = window.requestAnimationFrame(scroll);
    const timer = window.setTimeout(scroll, 250);
    return () => {
      window.cancelAnimationFrame(frame);
      window.clearTimeout(timer);
    };
  }, [id]);

  return null;
}
