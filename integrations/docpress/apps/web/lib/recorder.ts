'use client';
/** Records as a series of complete files: each one is decodable on its own. */
export class SegmentRecorder {
  private rec?: MediaRecorder;
  private timer?: ReturnType<typeof setTimeout>;
  private stopped = Promise.resolve();
  private active = false;

  private constructor(readonly stream: MediaStream, private seconds: number, private onSegment: (b: Blob) => void) {}

  static async create(seconds: number, onSegment: (b: Blob) => void) {
    if (!navigator.mediaDevices?.getUserMedia) throw new Error('Recording needs localhost or an HTTPS address.');
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    return new SegmentRecorder(stream, seconds, onSegment);
  }

  start() {
    this.active = true;
    const parts: Blob[] = [];
    const rec = new MediaRecorder(this.stream, { audioBitsPerSecond: 32_000 });
    this.stopped = new Promise((done) => {
      rec.onstop = () => {
        if (parts.length) this.onSegment(new Blob(parts, { type: rec.mimeType.split(';')[0] }));
        done();
      };
    });
    rec.ondataavailable = (e) => { if (e.data.size) parts.push(e.data); };
    rec.start();
    this.rec = rec;
    if (this.seconds) this.timer = setTimeout(() => { if (this.active) { rec.stop(); this.start(); } }, this.seconds * 1000);
  }

  async pause() {
    this.active = false;
    clearTimeout(this.timer);
    if (this.rec && this.rec.state !== 'inactive') this.rec.stop();
    await this.stopped;
  }

  async close() {
    await this.pause();
    this.stream.getTracks().forEach((t) => t.stop());
  }
}
