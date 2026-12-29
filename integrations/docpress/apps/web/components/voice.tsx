'use client';
import { VoiceKind, spokenChoice, tidySpoken } from '@docpress/shared';
import { useEffect, useRef, useState } from 'react';
import { api } from '../lib/api';
import { LiveTranscript } from '../lib/live';
import { SegmentRecorder } from '../lib/recorder';

type FieldEl = HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement;
/** Fields that hold one value: speaking replaces it, and a short silence finishes. */
const SINGLE: VoiceKind[] = ['number', 'phone', 'frequency', 'duration', 'dose', 'followUp', 'instructions', 'medicine', 'vital', 'gender', 'date', 'pastDate', 'time', 'email', 'choice'];
/** Written only when the doctor has finished, because half a date or address is a different one. */
const WHOLE: VoiceKind[] = ['date', 'pastDate', 'time', 'email', 'choice'];
const TYPES: Record<string, VoiceKind> = { number: 'number', tel: 'phone', email: 'email', date: 'date', time: 'time', 'select-one': 'choice' };

function fieldOf(t: EventTarget | null): FieldEl | null {
  const ok = t instanceof HTMLTextAreaElement || t instanceof HTMLSelectElement || (t instanceof HTMLInputElement && ['text', 'search', 'tel', 'number', 'email', 'date', 'time'].includes(t.type));
  return ok && !t.disabled && !('readOnly' in t && t.readOnly) && t.dataset.voice !== 'off' && !t.closest('[data-voice=off]') ? t : null;
}
const kindOf = (el: FieldEl): VoiceKind => (el.dataset.voice as VoiceKind) || TYPES[el.type] || 'text';
/** Writes like a keystroke, so React and autosave notice. */
function write(el: FieldEl, value: string) {
  if (el instanceof HTMLSelectElement) {
    Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value')!.set!.call(el, value);
    return void el.dispatchEvent(new Event('change', { bubbles: true }));
  }
  const proto = el instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
  Object.getOwnPropertyDescriptor(proto, 'value')!.set!.call(el, value);
  el.dispatchEvent(new Event('input', { bubbles: true }));
}

interface Job { el: FieldEl; stop: () => Promise<void>; cancelled: boolean }

/**
 * Speak into any field. A microphone sits in the focused field; with "Speak to fill" on,
 * clicking a field is enough. Fields say what they expect with data-voice, or opt out with "off".
 */
export function VoiceFill() {
  const [field, setField] = useState<FieldEl | null>(null);
  const [state, setState] = useState<'idle' | 'starting' | 'live' | 'clip' | 'working'>('idle');
  const [message, setMessage] = useState('');
  const [auto, setAuto] = useState(false);
  const [, move] = useState(0);
  const job = useRef<Job | null>(null);
  const autoRef = useRef(false);
  const pressed = useRef(false);

  const start = async (el: FieldEl) => {
    const previous = job.current;
    const kind = kindOf(el);
    const single = SINGLE.includes(kind);
    const caret = single || el instanceof HTMLSelectElement ? null : el;
    const from = caret?.selectionStart ?? el.value.length;
    const before = single ? '' : el.value.slice(0, from);
    const after = single ? '' : el.value.slice(caret?.selectionEnd ?? from);
    const original = el.value;
    let last = original;
    const typedOver = () => el.value !== last;
    let heard = '';
    let recorder: SegmentRecorder | undefined;
    let live: LiveTranscript | null = null;
    let blob: Blob | undefined;
    let quiet: ReturnType<typeof setTimeout> | undefined;
    const put = (text: string, final: boolean) => {
      if (!text || !el.isConnected) return;
      if (final && !el.dispatchEvent(new CustomEvent('voicefill', { detail: text, cancelable: true }))) return;
      if (!final && WHOLE.includes(kind)) return;
      const useful = el instanceof HTMLSelectElement ? spokenChoice(text, [...el.options].map((o) => ({ value: o.value, label: o.text }))) : final || single ? tidySpoken(text, kind) : text;
      if (!useful) { if (final) { write(el, single && !typedOver() ? original : before + after); setMessage(`Heard “${text}”. Say it again, or use the buttons.`); } return; }
      const gap = before && !/\s$/.test(before) ? (useful.includes('\n') || ['tests', 'complaints', 'advice'].includes(kind) ? '\n' : ' ') : '';
      write(el, before + gap + useful + (after && !/^\s/.test(after) ? ' ' : '') + after);
      last = el.value;
    };
    const me: Job = {
      el, cancelled: false,
      stop: async () => {
        if (me.cancelled) return;
        me.cancelled = true;
        clearTimeout(quiet);
        const typed = el.value !== last;
        try {
          if (live) {
            const rest = await live.cut(true);
            // Typing over the words wins.
            if (!typed) put((rest ?? heard).trim(), true);
          }
          await recorder?.close();
          if (!live && blob) {
            if (job.current === me) setState('working');
            const form = new FormData();
            form.append('audio', blob, 'field');
            const { text } = await api.dictate(form);
            if (!text) setMessage('Nothing was heard. Try again.');
            else if (el.value === last) put(text, true);
          }
        } catch (e) {
          setMessage((e as Error).message);
        } finally {
          if (job.current === me) { job.current = null; setState('idle'); }
        }
      },
    };
    job.current = me;
    setState('starting');
    setMessage('');
    void previous?.stop();
    const wait = (ms: number) => { clearTimeout(quiet); quiet = setTimeout(() => void me.stop(), ms); };
    try {
      recorder = await SegmentRecorder.create(0, (b) => { blob = b; });
      if (me.cancelled) return void recorder.close();
      const opened = await LiveTranscript.open(recorder.stream, (text) => {
        if (me.cancelled) return;
        if (el.value !== last) return void me.stop();
        heard = text;
        put(text, false);
        wait(single ? 1600 : 6000);
      });
      if (me.cancelled) { opened?.close(); return void recorder.close(); }
      live = opened;
      // Without live words the clip is sent when the doctor finishes.
      if (!live) recorder.start();
      setState(live ? 'live' : 'clip');
      wait(live ? 10_000 : 60_000);
    } catch (e) {
      me.cancelled = true;
      void recorder?.close();
      if (job.current === me) { job.current = null; setState('idle'); }
      setMessage((e as Error).name === 'NotAllowedError' ? 'Allow the microphone for this site, then try again.' : (e as Error).message);
    }
  };
  const startRef = useRef(start);
  startRef.current = start;

  useEffect(() => {
    autoRef.current = localStorage.getItem('voice.auto') === '1';
    setAuto(autoRef.current);
    const down = (e: PointerEvent) => { 
      const el = fieldOf(e.target);
      pressed.current = !!el;
      // A field that already has focus sends no focus event.
      if (el && autoRef.current && el === document.activeElement && job.current?.el !== el) void startRef.current(el);
    };
    const focus = (e: FocusEvent) => {
      const el = fieldOf(e.target);
      if (!el) return;
      setField(el);
      setMessage('');
      // Only a click starts listening, not moving by keyboard or a field focused by the page.
      if (autoRef.current && pressed.current && job.current?.el !== el) void startRef.current(el);
      else if (job.current && job.current.el !== el) void job.current.stop();
      pressed.current = false;
    };
    const blur = () => setTimeout(() => {
      if (fieldOf(document.activeElement)) return;
      setField(null);
      void job.current?.stop();
    }, 80);
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && job.current) { e.preventDefault(); e.stopPropagation(); void job.current.stop(); }
      if (e.ctrlKey && e.code === 'Space') {
        const el = fieldOf(document.activeElement);
        if (el) { e.preventDefault(); if (job.current) void job.current.stop(); else void startRef.current(el); }
      }
    };
    const redraw = () => move((n) => n + 1);
    document.addEventListener('pointerdown', down, true);
    document.addEventListener('focusin', focus);
    document.addEventListener('focusout', blur);
    document.addEventListener('keydown', key, true);
    document.addEventListener('scroll', redraw, true);
    document.addEventListener('input', redraw);
    addEventListener('resize', redraw);
    return () => {
      document.removeEventListener('pointerdown', down, true);
      document.removeEventListener('focusin', focus);
      document.removeEventListener('focusout', blur);
      document.removeEventListener('keydown', key, true);
      document.removeEventListener('scroll', redraw, true);
      document.removeEventListener('input', redraw);
      removeEventListener('resize', redraw);
      void job.current?.stop();
    };
  }, []);

  const toggle = () => { autoRef.current = !auto; localStorage.setItem('voice.auto', auto ? '0' : '1'); setAuto(!auto); };
  const box = field?.isConnected ? field.getBoundingClientRect() : null;
  const busy = state !== 'idle';
  const label = { idle: 'Speak into this field (Ctrl+Space)', starting: 'Getting ready…', live: 'Listening. Click to finish', clip: 'Listening. Click when done', working: 'Writing…' }[state];
  return (
    <>
      <button type="button" className={`voice-toggle ${auto ? 'on' : 'ghost'}`} aria-pressed={auto} onClick={toggle} title="When on, click any field and just speak"><MicIcon /><span className="hide-sm">Speak to fill</span></button>
      {box && box.width > 0 && (
        <span className="voice-pin" popover="manual" ref={(el) => { if (el && !el.matches(':popover-open')) el.showPopover(); }} style={{ left: box.right - (field && (WHOLE.includes(TYPES[field.type]) && field.type !== 'email') ? 62 : 34), top: box.top + Math.min(4, box.height / 2 - 15) }}>
          <button type="button" tabIndex={-1} aria-label={label} title={label} className={`voice-mic ${busy ? state : ''}`} onMouseDown={(e) => e.preventDefault()} onClick={() => { if (job.current) void job.current.stop(); else if (field) void start(field); }}><MicIcon /></button>
          {(busy || message) && <span className="voice-hint" role="status">{message || { idle: '', starting: 'Getting ready…', live: 'Listening… speak now', clip: 'Listening… click the mic when done', working: 'Writing…' }[state]}</span>}
        </span>
      )}
    </>
  );
}

export const MicIcon = () => <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden><rect x="9" y="2.5" width="6" height="11.5" rx="3" /><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21" /></svg>;
