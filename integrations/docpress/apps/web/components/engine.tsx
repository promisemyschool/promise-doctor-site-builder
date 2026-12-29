'use client';
import { Engine } from '@docpress/shared';
import { useEffect, useState } from 'react';
import { api } from '../lib/api';

const CHOICES: [Engine, string, string][] = [
  ['local', 'Free', 'Bangla, on our own server. Fills complaints, tests, advice and common medicines as you speak. English words and medicine names may be missed or misheard.'],
  ['gemini', 'Gemini', 'Bangla and English, with a fuller summary and medicine names. Audio and photos go to Google. Paid.'],
];

/** Which speech engine handles new audio. Saved on the account, so every device follows. */
export function EngineToggle() {
  const [engine, setEngine] = useState<Engine>();
  useEffect(() => {
    const load = () => void api.me().then((d) => setEngine(d.engine), () => {});
    load();
    addEventListener('focus', load);
    return () => removeEventListener('focus', load);
  }, []);
  const pick = (next: Engine) => {
    const before = engine;
    setEngine(next);
    api.updateMe({ engine: next }).catch(() => setEngine(before));
  };
  if (!engine) return null;
  return (
    <div role="group" aria-label="Speech engine" style={{ display: 'flex', gap: 4 }}>
      {CHOICES.map(([value, label, hint]) => (
        <button key={value} type="button" title={hint} aria-pressed={engine === value} className={engine === value ? '' : 'ghost'} onClick={() => pick(value)}>{label}</button>
      ))}
    </div>
  );
}
