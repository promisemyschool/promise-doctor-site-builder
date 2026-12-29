'use client';
import { CHUNK_SECONDS, Session } from '@docpress/shared';
import { useEffect, useRef, useState } from 'react';
import { api, deviceId, useAction } from '../../../lib/api';
import { LiveTranscript } from '../../../lib/live';
import { SegmentRecorder } from '../../../lib/recorder';

interface Pending { clientId: string; seq: number; blob: Blob; text?: string }

export function useRecording(id: string, s: Session | undefined, onChange: (s: Session) => void) {
  const recorder = useRef<SegmentRecorder | null>(null);
  const queue = useRef<Pending[]>([]);
  /** Whether the live words cover the current part from its beginning. */
  const heard = useRef(false);
  const uploading = useRef<Promise<void> | null>(null);
  const words = useRef<LiveTranscript | null>(null);
  const ending = useRef(false);
  const cuts = useRef<Promise<void>>(Promise.resolve());
  const [caption, setCaption] = useState('');
  const [unsaved, setUnsaved] = useState<string[]>([]);
  const [live, setLive] = useState(false);
  const [busy, setBusy] = useState(false);
  const [waiting, setWaiting] = useState(0);
  const [consent, setConsent] = useState(false);
  const { error, run, setError } = useAction();

  const show = () => { setWaiting(queue.current.length); setUnsaved(queue.current.flatMap((p) => (p.text ? [p.text] : []))); };
  const listen = (r: SegmentRecorder) => LiveTranscript.open(r.stream, setCaption, id).then((w) => {
    // Recording may have ended while this was connecting.
    if (recorder.current === r) words.current = w; else w?.close();
  });

  // One upload at a time, kept in order. Failures stay queued and are retried.
  const flush = () => {
    uploading.current ??= (async () => {
      while (queue.current.length) {
        const p = queue.current[0];
        const form = new FormData();
        form.append('clientId', p.clientId);
        form.append('seq', String(p.seq));
        if (p.text !== undefined) form.append('text', p.text);
        form.append('audio', p.blob, 'audio');
        try {
          await api.uploadChunk(id, form);
        } catch (e: any) {
          if (!e.status || e.status >= 500) break;
          setError(`A recorded part was rejected: ${e.message}`);
        }
        queue.current.shift();
        show();
      }
    })().finally(() => { uploading.current = null; });
    return uploading.current;
  };

  const release = async () => {
    const r = recorder.current;
    recorder.current = null;
    setLive(false);
    ending.current = true;
    await r?.close();
    await cuts.current;
    ending.current = false;
    words.current?.close();
    words.current = null;
    setCaption('');
    await flush();
  };

  const wrap = async (job: () => Promise<void>) => {
    setBusy(true);
    await run(job);
    setBusy(false);
  };

  const start = (action: 'start' | 'takeover') => wrap(async () => {
    const r = await SegmentRecorder.create(CHUNK_SECONDS, (blob) => {
      // Time-based sequence keeps order when recording moves between devices.
      const part: Pending = { clientId: crypto.randomUUID(), seq: Math.floor(Date.now() / 1000) % 2_000_000_000, blob };
      const w = words.current;
      const whole = heard.current;
      const end = ending.current;
      heard.current = !!w && !w.lost;
      cuts.current = cuts.current.then(async () => {
        // The live words are the transcript. If any might be missing, the server listens to the audio instead.
        const text = await w?.cut(end);
        if (whole && text !== null && text !== undefined) part.text = text;
        queue.current.push(part);
        show();
        void flush();
        if (w?.lost && !end && recorder.current) { w.close(); words.current = null; void listen(recorder.current); }
      });
    });
    try {
      onChange(await api.recording(id, action, consent));
    } catch (e) {
      await r.close();
      throw e;
    }
    recorder.current = r;
    heard.current = true;
    // Live words start with the recording, so the first part is complete.
    void listen(r).then(() => { if (!words.current) heard.current = false; });
    r.start();
    setLive(true);
  });

  const pause = () => wrap(async () => { await release(); onChange(await api.recording(id, 'pause')); });
  const stop = () => wrap(async () => {
    const wasActive = !!recorder.current || s?.recordingState !== 'IDLE';
    await release();
    if (queue.current.length) throw new Error('Some audio has not uploaded yet. Check the connection and press Stop again.');
    if (wasActive) onChange(await api.recording(id, 'stop'));
  });

  // Another device took over or stopped: release the microphone.
  useEffect(() => {
    if (recorder.current && s && (s.recordingDeviceId !== deviceId() || s.recordingState === 'IDLE' || s.status !== 'OPEN')) void release();
  }, [s?.recordingDeviceId, s?.recordingState, s?.status]);

  useEffect(() => {
    const t = setInterval(() => {
      if (queue.current.length) void flush();
      if (s?.recordingState !== 'IDLE' && s?.recordingDeviceId === deviceId() && s?.status === 'OPEN') api.recording(id, 'heartbeat').catch(() => {});
    }, 15_000);
    return () => clearInterval(t);
  }, [id, s?.recordingState, s?.recordingDeviceId, s?.status]);

  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => { if (recorder.current || queue.current.length) e.preventDefault(); };
    addEventListener('beforeunload', warn);
    return () => { removeEventListener('beforeunload', warn); void release(); };
  }, []);

  return { live, caption, unsaved, busy, waiting, consent, setConsent, error, start, pause, stop };
}
