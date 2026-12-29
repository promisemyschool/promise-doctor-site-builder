'use client';
import { useEffect, useState } from 'react';

export type Theme = 'light' | 'dark' | 'auto';

export function useTheme() {
  const [theme, set] = useState<Theme>('auto');
  const [shown, setShown] = useState<'light' | 'dark'>('light');
  useEffect(() => {
    const read = () => { const t = localStorage.getItem('theme'); set(t === 'dark' || t === 'light' ? t : 'auto'); setShown(document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light'); };
    read();
    const watch = new MutationObserver(read);
    watch.observe(document.documentElement, { attributeFilter: ['data-theme'] });
    addEventListener('theme', read);
    return () => { watch.disconnect(); removeEventListener('theme', read); };
  }, []);
  const choose = (t: Theme) => { if (t === 'auto') localStorage.removeItem('theme'); else localStorage.setItem('theme', t); dispatchEvent(new Event('theme')); };
  return { theme, shown, choose };
}
