'use client';
import { Socket, io } from 'socket.io-client';
import { API, deviceId, token } from './api';

/** Microphone samples as 16 kHz, 16-bit frames of a tenth of a second. */
const WORKLET = `registerProcessor('pcm', class extends AudioWorkletProcessor {
  constructor() { super(); this.step = sampleRate / 16000; this.next = this.step; this.at = 0; this.sum = 0; this.n = 0; this.out = new Int16Array(1600); this.len = 0; }
  process(inputs) {
    const ch = inputs[0][0];
    if (ch) for (const v of ch) {
      this.sum += v; this.n++; this.at++;
      if (this.at < this.next) continue;
      this.next += this.step;
      this.out[this.len++] = Math.max(-1, Math.min(1, this.sum / this.n)) * 32767;
      this.sum = 0; this.n = 0;
      if (this.len === 1600) { this.port.postMessage(this.out.buffer.slice(0)); this.len = 0; }
    }
    return true;
  }
});`;

let socket: Socket | null = null;
let users = 0;
function connect() {
  users++;
  socket ??= io(API, { auth: (next) => next({ token: token(), device: deviceId() }), transports: ['websocket'] });
  return socket;
}
function release() {
  if (--users === 0) { socket?.close(); socket = null; }
}

/** Speech shown as text while it is spoken, by the free engine on the server. */
export class LiveTranscript {
  private broken = false;
  private closed = false;
  private constructor(private id: string, private s: Socket, private ctx: AudioContext, private off: () => void) {}

  /** Resolves to null when live text is not available, such as in Gemini mode. */
  static async open(stream: MediaStream, onText: (text: string) => void, sessionId?: string): Promise<LiveTranscript | null> {
    const s = connect();
    const id = crypto.randomUUID();
    let ctx: AudioContext | undefined;
    let ready = false;
    const early: ArrayBuffer[] = [];
    const hear = (e: { id: string; text: string }) => { if (e.id === id) onText(e.text); };
    try {
      // The browser converts to 16 kHz best; Firefox cannot, so there the worklet averages samples.
      let source: MediaStreamAudioSourceNode;
      try {
        ctx = new AudioContext({ sampleRate: 16000 });
        source = ctx.createMediaStreamSource(stream);
      } catch {
        void ctx?.close();
        ctx = new AudioContext();
        source = ctx.createMediaStreamSource(stream);
      }
      const url = URL.createObjectURL(new Blob([WORKLET], { type: 'text/javascript' }));
      await ctx.audioWorklet.addModule(url).finally(() => URL.revokeObjectURL(url));
      const node = new AudioWorkletNode(ctx, 'pcm', { numberOfOutputs: 0 });
      node.port.onmessage = (e: MessageEvent<ArrayBuffer>) => {
        // Words spoken while connecting are kept and sent first.
        if (!ready) early.push(e.data);
        else if (s.connected) s.emit('stt.audio', { id, pcm: e.data });
      };
      source.connect(node);
      await ctx.resume();
      s.on('stt.text', hear);
      // The server ignores requests until it has checked who is asking, so ask again once.
      const ask = () => s.timeout(4000).emitWithAck('stt.start', { id, sessionId }).catch(() => ({ ok: false }));
      let r = await ask();
      if (!r.ok) { await new Promise((d) => setTimeout(d, 400)); r = await ask(); }
      if (!r.ok) throw new Error('not available');
      for (const pcm of early.splice(0)) s.emit('stt.audio', { id, pcm });
      ready = true;
      const live = new LiveTranscript(id, s, ctx, () => { s.off('stt.text', hear); s.off('disconnect', lost); });
      const lost = () => { live.broken = true; };
      s.on('disconnect', lost);
      return live;
    } catch {
      s.off('stt.text', hear);
      void ctx?.close();
      release();
      return null;
    }
  }

  get lost() { return this.broken; }

  /** The words since the last cut, or null if some may be missing. */
  async cut(end: boolean): Promise<string | null> {
    if (this.closed) return null;
    let text: string | null = null;
    if (!this.broken) {
      // Let the last tenth of a second leave the microphone first.
      if (end) await new Promise((d) => setTimeout(d, 150));
      const r = await this.s.timeout(5000).emitWithAck('stt.cut', { id: this.id, end }).catch(() => null);
      text = r?.ok && !this.broken ? r.text : null;
    }
    if (end) this.close();
    return text;
  }

  close() {
    if (this.closed) return;
    this.closed = true;
    this.off();
    void this.ctx.close();
    release();
  }
}
