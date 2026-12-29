'use client';
import { VoiceStatus } from '@docpress/shared';
import { useEffect, useRef, useState } from 'react';
import { Alert, Confirm, Question, Skeleton, TopBar } from '../../../components/ui';
import { api, useAction } from '../../../lib/api';
import { SegmentRecorder } from '../../../lib/recorder';

const LONGEST = 60, ENOUGH = 20;
const PASSAGES = [
  'আমি একজন ডাক্তার। আজ আমি আমার কণ্ঠ শেখাচ্ছি। আপনার কী সমস্যা হচ্ছে বলুন। কত দিন ধরে জ্বর আছে? রাতে ঘুম হয় কি না? আগে কোনো ওষুধ খেয়েছেন কি? ওষুধ নিয়মিত খাবেন, বেশি করে পানি খাবেন এবং বিশ্রাম নেবেন। সাত দিন পর আবার আসবেন।',
  'আসুন, বসুন। এবার লম্বা করে শ্বাস নিন। ব্যথা কি এখানে, নাকি একটু নিচে? খাওয়ার পরে বাড়ে, না খালি পেটে? প্রেসার একটু মেপে দেখি। রক্তের একটা পরীক্ষা করাতে হবে। রিপোর্ট নিয়ে আসবেন, তারপর দেখে ওষুধ ঠিক করে দেব। চিন্তার কিছু নেই।',
];

export default function VoiceTraining() {
  const [status, setStatus] = useState<VoiceStatus>();
  const [state, setState] = useState<'idle' | 'live' | 'working'>('idle');
  const [seconds, setSeconds] = useState(0);
  const [msg, setMsg] = useState('');
  const [question, setQuestion] = useState<Question | null>(null);
  const { error, run } = useAction();
  const rec = useRef<SegmentRecorder>(undefined);
  const keep = useRef(true);
  useEffect(() => { void run(async () => setStatus(await api.voiceStatus())); return () => { keep.current = false; void rec.current?.close(); }; }, []);
  useEffect(() => {
    if (state !== 'live') return;
    const t = setInterval(() => setSeconds((n) => n + 1), 1000);
    return () => clearInterval(t);
  }, [state]);
  useEffect(() => { if (state === 'live' && seconds >= LONGEST) void finish(); }, [seconds]);

  const begin = () => run(async () => {
    setMsg(''); setSeconds(0); keep.current = true;
    rec.current = await SegmentRecorder.create(0, (blob) => {
      if (!keep.current) return;
      setState('working');
      void run(async () => {
        const form = new FormData();
        form.append('audio', blob, 'voice');
        const next = await api.addVoice(form);
        setStatus(next);
        setMsg(next.samples > 1 ? 'Added. DocPress now knows your voice better.' : 'Done. From now on the conversation shows who said what.');
      }).finally(() => setState('idle'));
    });
    rec.current.start();
    setState('live');
  });
  const finish = async (use = true) => { keep.current = use; await rec.current?.close(); rec.current = undefined; if (!use) setState('idle'); };
  const known = (status?.samples ?? 0) > 0;

  return (
    <>
      <TopBar><h2>My voice</h2></TopBar>
      <main className="narrow">
        <Alert>{error}</Alert>
        {!status && !error && <Skeleton />}
        {status && !status.installed && <div className="note">Voice recognition is not installed on this server. Run scripts/fetch-speaker-model.sh once.</div>}
        {status?.installed && (
          <div className="card">
            <div className="card-head"><h2>{known ? 'Your voice is known' : 'Teach DocPress your voice'}</h2>{known && <span className="badge ok">{status.samples} recording{status.samples > 1 ? 's' : ''}</span>}</div>
            <p className="muted">{known ? 'Add another recording any time, for example with a cold, a new microphone or in another room. It makes recognition steadier.' : 'Do this once. It lets DocPress mark what you said and what the patient said, so a test the patient mentions is not taken as your order.'}</p>
            <p>Read this aloud in your normal voice, alone, for at least {ENOUGH} seconds:</p>
            <p className="passage" lang="bn">{PASSAGES[(status.samples ?? 0) % PASSAGES.length]}</p>
            <div className="setrow" style={{ border: 0 }}>
              {state === 'idle' && <button type="button" onClick={begin}>● {known ? 'Add a recording' : 'Start reading'}</button>}
              {state === 'live' && <><span className="badge danger"><i className="dot pulse" />{seconds} s</span><div className="meter"><i style={{ width: `${Math.min(100, (seconds / ENOUGH) * 100)}%` }} /></div><button type="button" disabled={seconds < 10} onClick={() => finish()}>Finish</button><button type="button" className="ghost" onClick={() => finish(false)}>Cancel</button></>}
              {state === 'working' && <span className="muted">Learning your voice…</span>}
            </div>
            {msg && <div className="note" role="status">✓ {msg}</div>}
            <p className="muted">The recording itself is not kept. Only numbers that describe your voice are stored, encrypted, on this server. They are used for nothing but marking who is speaking, and it can be wrong: click a name in the conversation to correct it.</p>
            {known && state === 'idle' && <button type="button" className="ghost small" onClick={() => setQuestion({ title: 'Remove your voice?', text: 'New conversations will no longer show who is speaking.', action: 'Remove', danger: true, run: () => void run(async () => { setStatus(await api.deleteVoice()); setMsg(''); }) })}>Remove my voice</button>}
          </div>
        )}
        <Confirm question={question} close={() => setQuestion(null)} />
      </main>
    </>
  );
}
