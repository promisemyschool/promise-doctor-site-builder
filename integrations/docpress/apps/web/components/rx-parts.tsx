'use client';
import { Medication, Medicine, TESTS, QuickMedicine, VITALS, addLines, getVital, hasLine, lines, setVital, tidySpoken, toggleLine } from '@docpress/shared';
import { useEffect, useMemo, useRef, useState } from 'react';
import { api } from '../lib/api';

/** Lets a field decide what to do with the words spoken into it. */
export function useVoiceFill<T extends HTMLElement>(take: (text: string) => void) {
  const ref = useRef<T>(null);
  const cb = useRef(take);
  cb.current = take;
  useEffect(() => {
    const el = ref.current;
    const on = (e: Event) => { e.preventDefault(); cb.current((e as CustomEvent<string>).detail); };
    el?.addEventListener('voicefill', on);
    return () => el?.removeEventListener('voicefill', on);
  }, []);
  return ref;
}

export function Chips({ items, isOn, pick, label }: { items: readonly (readonly [value: string, label: string])[]; isOn: (v: string) => boolean; pick: (v: string) => void; label: string }) {
  return (
    <div className="chips" role="group" aria-label={label}>
      {items.map(([v, l]) => <button type="button" key={v} className={`chip ${isOn(v) ? 'on' : ''}`} aria-pressed={isOn(v)} onClick={() => pick(v)}>{l}</button>)}
    </div>
  );
}

/** A list box: entries as removable tags, with search, quick picks and speech. Stored one per line. */
export function ListBox({ value, change, placeholder, options, kind, label, heard, keep }: { heard?: (line: string) => boolean; /** Adds it, and keeps it in the doctor's own list. */ keep?: (text: string) => void; value: string; change: (v: string) => void; placeholder: string; options: readonly (readonly [value: string, label: string])[]; kind: 'tests' | 'complaints' | 'advice'; label: string }) {
  const [q, setQ] = useState('');
  const [at, setAt] = useState(0);
  const [focus, setFocus] = useState(false);
  const add = (text: string) => { const items = lines(text); if (items.length) change(addLines(value, items)); setQ(''); setAt(0); };
  const input = useVoiceFill<HTMLInputElement>((text) => add(tidySpoken(text, kind)));
  const needle = q.trim().toLowerCase();
  const found = needle ? options.filter(([v, l]) => (v.toLowerCase().includes(needle) || l.toLowerCase().includes(needle)) && !hasLine(value, v)).slice(0, 7) : [];
  return (
    <div className="listbox">
      {lines(value).map((l) => <span className={`tag ${heard?.(l) ? 'heard' : ''}`} title={heard?.(l) ? 'Heard in the visit. Please check.' : undefined} key={l}>{l}<button type="button" aria-label={`Remove ${l}`} onClick={() => change(toggleLine(value, l))}>×</button></span>)}
      <input ref={input} data-voice={kind} aria-label={label} placeholder={placeholder} value={q} onFocus={() => setFocus(true)}
        onBlur={() => { setTimeout(() => setFocus(false), 150); }}
        onChange={(e) => { setQ(e.target.value); setAt(0); }}
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown') { e.preventDefault(); setAt((n) => Math.min(n + 1, found.length - 1)); }
          else if (e.key === 'ArrowUp') { e.preventDefault(); setAt((n) => Math.max(n - 1, 0)); }
          else if (e.key === 'Enter') { e.preventDefault(); add(found[at]?.[0] ?? q); }
          else if (e.key === 'Backspace' && !q && value) change(lines(value).slice(0, -1).join('\n'));
        }} />
      {focus && needle && (
        <div className="menu list pop">
          {found.map(([v, l], i) => <button type="button" key={v} className={i === at ? 'at' : ''} onMouseDown={(e) => e.preventDefault()} onClick={() => add(v)}>{l}</button>)}
          {!found.some(([v]) => v.toLowerCase() === needle) && <button type="button" className={!found.length ? 'at' : ''} onMouseDown={(e) => e.preventDefault()} onClick={() => add(q)}>Add “{q.trim()}”</button>}
          {keep && !options.some(([v]) => v.toLowerCase() === needle) && <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => { keep(q.trim()); add(q); }}>★ Add “{q.trim()}” and keep it in my list</button>}
        </div>
      )}
    </div>
  );
}

const GROUPS = Object.keys(TESTS);
const TEST_NAMES = Object.values(TESTS).flat().map(([n]) => n);

/** Search or speak a test, or tick them off by group. */
export function TestPicker({ value, change, heard, own, more, keep }: { own: string[]; more: string[]; keep: (text: string) => void; heard?: (line: string) => boolean; value: string; change: (v: string) => void }) {
  const [group, setGroup] = useState('');
  const options = useMemo(() => [...own, ...TEST_NAMES, ...more].map((n) => [n, n] as const), [own, more]);
  const groups: Record<string, string[]> = { ...(own.length ? { 'My tests': own } : {}), ...Object.fromEntries(GROUPS.map((g) => [g, TESTS[g].map(([n]) => n)])) };
  return (
    <>
      <ListBox heard={heard} kind="tests" label="Add a test" placeholder="Type or say a test: CBC, ECG…" value={value} change={change} options={options} keep={keep} />
      <div className="chips groups" role="group" aria-label="Test groups">
        {Object.keys(groups).map((g) => <button type="button" key={g} className={`chip ${group === g ? 'on' : ''}`} aria-expanded={group === g} onClick={() => setGroup(group === g ? '' : g)}>{g}</button>)}
      </div>
      {groups[group] && <div className="testgrid">{groups[group].map((n) => <label key={n}><input type="checkbox" checked={hasLine(value, n)} onChange={() => change(toggleLine(value, n))} />{n}</label>)}</div>}
    </>
  );
}

/** The three most used readings, any that are filled, and the rest on request. */
export function Vitals({ value, change, heard }: { value: string; change: (v: string) => void; heard?: (line: string) => boolean }) {
  const [all, setAll] = useState(false);
  const shown = VITALS.filter(([label, unit], i) => all || i < 3 || getVital(value, label, unit));
  return (
    <div className="vitals">
      {shown.map(([label, unit]) => {
        const line = lines(value).find((l) => l.startsWith(`${label}:`));
        return <label key={label} className={line && heard?.(line) ? 'heard' : ''} title={line && heard?.(line) ? 'Heard in the visit. Please check.' : undefined}><span>{label}</span><input data-voice={label === 'BP' ? 'vital' : 'number'} inputMode={label === 'BP' ? 'text' : 'decimal'} value={getVital(value, label, unit)} onChange={(e) => change(setVital(value, label, unit, e.target.value))} /><small>{unit}</small></label>;
      })}
      {shown.length < VITALS.length && <button type="button" className="chip link" onClick={() => setAll(true)}>＋ More</button>}
    </div>
  );
}

export function MedicineSearch({ value, onType, onPick, autoFocus, seek, keep }: { /** Keeps the name being written in the doctor's own list. */ keep: () => Promise<string>; value: string; onType: (v: string) => void; onPick: (m: Medicine) => void; autoFocus?: boolean; /** Look the name up at once, for a name that was heard. */ seek?: boolean }) {
  const [found, setFound] = useState<Medicine[]>([]);
  const [none, setNone] = useState(false);
  const [at, setAt] = useState(0);
  const [kept, setKept] = useState('');
  const keepIt = async () => { setFound([]); setKept(await keep()); setNone(false); };
  const latest = useRef('');
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const pick = (m: Medicine) => { latest.current = ''; onPick(m); setFound([]); };
  useEffect(() => { if (seek && value.trim().length > 1) { latest.current = value; void api.medicines(value).then((r) => { if (latest.current === value) { setFound(r); setNone(!r.length); } }, () => {}); } }, []);
  return (
    <div style={{ position: 'relative' }}>
      <input value={value} data-voice="medicine" aria-label="Medicine" placeholder="Medicine: type or say the name" autoFocus={autoFocus} className="medname"
        onBlur={() => setTimeout(() => setFound([]), 200)}
        onKeyDown={(e) => {
          if (!found.length) return;
          if (e.key === 'ArrowDown') { e.preventDefault(); setAt((n) => Math.min(n + 1, Math.min(found.length, 8) - 1)); }
          else if (e.key === 'ArrowUp') { e.preventDefault(); setAt((n) => Math.max(n - 1, 0)); }
          else if (e.key === 'Enter') { e.preventDefault(); pick(found[at]); }
          else if (e.key === 'Escape') setFound([]);
        }}
        onChange={(e) => {
          const q = e.target.value;
          latest.current = q;
          onType(q);
          setNone(false); setKept('');
          clearTimeout(timer.current);
          timer.current = setTimeout(async () => {
            const r = await api.medicines(q).catch(() => []);
            if (latest.current !== q) return;
            setFound(r); setAt(0); setNone(!r.length && q.trim().length > 1);
          }, 180);
        }} />
      {found.length > 0 && <div className="menu list pop">{found.slice(0, 8).map((m, i) => (<button type="button" key={m.id} className={i === at ? 'at' : ''} onMouseDown={(e) => e.preventDefault()} onClick={() => pick(m)}><span className="grow"><b>{m.brand}</b> {m.strength} <span className="muted">{m.form}{m.generic && ` · ${m.generic}`}{m.isSample && ' · sample'}</span></span></button>))}{!found.some((m) => m.brand.toLowerCase() === value.trim().toLowerCase()) && <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => void keepIt()}>★ Keep “{value.trim()}” in my list</button>}</div>}
      {none && !found.length && <div className="muted">Not found. Check the spelling, or fill in the strength and form and <button type="button" className="chip link" onClick={() => void keepIt()}>★ keep “{value.trim()}” in my list</button></div>}
      {kept && <div className="muted" role="status">{kept}</div>}
    </div>
  );
}

export const medLine = (m: Medication) => [m.dose, m.frequency, m.instructions, m.duration].filter(Boolean).join(' · ');

const sameMed = (a: Medication, b: Medication) => a.brand.toLowerCase() === b.brand.toLowerCase() && a.strength === b.strength && a.form === b.form;

/** What this doctor writes most, one tap away. Pinned ones stay in front. */
export function QuickRow<T extends { pinned: boolean; count: number }>({ label, items, name, hint, add, pin }: { label: string; items: T[]; name: (x: T) => string; hint?: (x: T) => string; add: (x: T) => void; pin: (x: T) => void }) {
  const [all, setAll] = useState(false);
  const [pinning, setPinning] = useState(false);
  if (!items.length) return null;
  return (
    <div className="chips" role="group" aria-label={label}>
      <span className="muted quick">{pinning ? 'Tap to pin or unpin' : 'Often used'}</span>
      {items.slice(0, all || pinning ? 30 : 7).map((x) => <button type="button" className={`chip ${pinning && x.pinned ? 'on' : ''}`} aria-pressed={pinning ? x.pinned : undefined} key={name(x)} title={hint?.(x)} onClick={() => (pinning ? pin(x) : add(x))}>{x.pinned ? '★' : pinning ? '☆' : '＋'} {name(x)}</button>)}
      {items.length > 7 && !pinning && <button type="button" className="chip link" onClick={() => setAll(!all)}>{all ? 'Less' : 'More'}</button>}
      <button type="button" className="chip link" onClick={() => setPinning(!pinning)}>{pinning ? 'Done' : 'Pin'}</button>
    </div>
  );
}

export function QuickMedicines({ items, add, pin, on }: { items: QuickMedicine[]; add: (m: Medication) => void; pin: (m: Medication, pinned: boolean) => void; on: Medication[] }) {
  const plain = ({ count, pinned, ...m }: QuickMedicine): Medication => m;
  return <QuickRow label="Medicines you often write" items={items.filter((m) => !on.some((x) => sameMed(x, m)))} name={(m) => [m.brand, m.strength].filter(Boolean).join(' ')} hint={(m) => (m.count ? `Your usual: ${medLine(m)}` : medLine(m))} add={(m) => add(plain(m))} pin={(m) => pin(plain(m), !m.pinned)} />;
}

export const FormList = () => <datalist id="forms">{['Tablet', 'Capsule', 'Syrup', 'Suspension', 'Drop', 'Injection', 'Inhaler', 'Cream', 'Ointment', 'Suppository', 'Sachet'].map((f) => <option key={f} value={f} />)}</datalist>;
