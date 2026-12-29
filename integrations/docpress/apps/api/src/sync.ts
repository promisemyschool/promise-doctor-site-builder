import { Items, ROUTED, saidFrom, steady, summaryFrom, understand } from '@docpress/shared';
import { ConnectedSocket, MessageBody, OnGatewayConnection, OnGatewayDisconnect, SubscribeMessage, WebSocketGateway, WebSocketServer } from '@nestjs/websockets';
import type { Server, Socket } from 'socket.io';
import { db, verifyAssistant, verifyToken } from './core';
import { LiveStt, localSttInstalled } from './local-stt';
import { fillDraft, fillSummary, followFields } from './summary';
import { medicineLookup } from './spoken-medicines';
import { doctorVoice } from './voice-id';

const MAX_LIVE = Number(process.env.MAX_LIVE_STREAMS ?? 12);
/** Free rules cost nothing, so they run about every second. */
const FILL_EVERY_MS = 1000;
/** With Gemini, a finished sentence is sent at once, and long talk without a pause this often. */
const FOLLOW_EVERY_MS = 6000;
const FOLLOW_REST_MS = 10_000;
interface Live { stt: LiveStt; sessionId?: string; earlier: string; filledAt: number; filled: string; last: Items; named: string[]; engine: string; busy: boolean; restUntil: number; /** Words the last failed update did not use, and the ones before. */ left: string; before: string }

/**
 * Sync is "something changed, refetch": PostgreSQL stays the source of truth,
 * so a reconnecting device only has to reload.
 */
// Token authentication, not cookies, protects this; the mobile app sends no Origin.
@WebSocketGateway({ cors: { origin: (process.env.WEB_ORIGIN ?? '').split(',') }, maxHttpBufferSize: 40_000 })
export class SyncGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer() server!: Server;
  private live = new Map<string, Live>();

  async handleConnection(socket: Socket) {
    const token = String(socket.handshake.auth?.token);
    try {
      const doctorId = await verifyToken(token);
      socket.data.doctorId = doctorId;
      await socket.join(`doctor:${doctorId}`);
      return;
    } catch { /* maybe an assistant */ }
    try {
      // Without doctorId an assistant hears about bookings only, and cannot use speech.
      const a = await verifyAssistant(token);
      await socket.join([`assistant:${a.id}`, ...a.chambers.map((x) => `chamber:${x.id}`)]);
    } catch {
      socket.disconnect(true);
    }
  }

  changed(doctorId: string, sessionId: string) {
    this.server.to(`doctor:${doctorId}`).emit('session.changed', { sessionId });
  }

  /** Tells the doctor, and the assistants of the chambers named. */
  deskChanged(doctorId: string, ...chamberIds: string[]) {
    this.server.to([`doctor:${doctorId}`, ...chamberIds.map((id) => `chamber:${id}`)]).emit('desk.changed', {});
  }

  /** Moves a connected assistant to other chambers, so they stop hearing about the old ones at once. */
  moveAssistant(id: string, from: string[], to: string[]) {
    const who = this.server.in(`assistant:${id}`);
    who.socketsLeave(from.filter((x) => !to.includes(x)).map((x) => `chamber:${x}`));
    who.socketsJoin(to.map((x) => `chamber:${x}`));
    this.server.to(`assistant:${id}`).emit('desk.changed', {});
  }

  dropAssistant(id: string) {
    this.server.in(`assistant:${id}`).disconnectSockets(true);
  }

  handleDisconnect(socket: Socket) {
    for (const key of this.live.keys()) if (key.startsWith(`${socket.id}:`)) this.live.delete(key);
  }

  /** Opens a live transcript for a field (no session) or a consultation. The reply says whether it is available. */
  @SubscribeMessage('stt.start')
  async start(@ConnectedSocket() socket: Socket, @MessageBody() b: { id?: unknown; sessionId?: unknown }) {
    const doctorId = socket.data.doctorId as string | undefined;
    const mine = [...this.live.keys()].filter((k) => k.startsWith(`${socket.id}:`)).length;
    if (!doctorId || typeof b?.id !== 'string' || b.id.length > 64 || mine >= 3 || this.live.size >= MAX_LIVE) return { ok: false };
    if (process.env.AI_PROVIDER !== 'fake' && !localSttInstalled()) return { ok: false };
    const sessionId = typeof b.sessionId === 'string' ? b.sessionId : undefined;
    const doctor = await db.doctor.findUnique({ where: { id: doctorId }, select: { engine: true } });
    // With Gemini, live words only fill a visit's fields; the recording is still transcribed by Gemini.
    if (!doctor || (doctor.engine !== 'local' && !sessionId)) return { ok: false };
    if (sessionId && !(await db.session.findFirst({ where: { id: sessionId, doctorId, status: 'OPEN', consentAt: { not: null } } }))) return { ok: false };
    if (!socket.connected) return { ok: false };
    try {
      this.live.set(`${socket.id}:${b.id}`, { stt: new LiveStt(sessionId ? await doctorVoice(doctorId) : null), sessionId, earlier: '', filledAt: 0, filled: '', last: {}, named: [], engine: doctor.engine, busy: false, restUntil: 0, left: '', before: '' });
      return { ok: true };
    } catch (e) {
      console.error('live transcription failed', (e as Error).message);
      return { ok: false };
    }
  }

  @SubscribeMessage('stt.audio')
  audio(@ConnectedSocket() socket: Socket, @MessageBody() b: { id?: unknown; pcm?: unknown }) {
    const l = this.live.get(`${socket.id}:${b?.id}`);
    if (!l || !Buffer.isBuffer(b.pcm) || b.pcm.length < 2) return;
    if (l.stt.push(b.pcm)) socket.emit('stt.text', { id: b.id, text: l.stt.text() });
    if (l.sessionId) this.update(socket.data.doctorId, l);
  }

  /** Hands over what was heard since the last cut; end closes the stream. */
  @SubscribeMessage('stt.cut')
  cut(@ConnectedSocket() socket: Socket, @MessageBody() b: { id?: unknown; end?: unknown }) {
    const key = `${socket.id}:${b?.id}`;
    const l = this.live.get(key);
    if (!l) return { ok: false, text: '' };
    const text = l.stt.take(!!b.end);
    // Kept until the upload has surely been saved, so nothing briefly disappears from the fields.
    l.earlier = text;
    if (b.end) this.live.delete(key);
    return { ok: true, text };
  }

  /** Whether live words are filling this visit's fields through Gemini. */
  following(sessionId: string) {
    return [...this.live.values()].some((l) => l.sessionId === sessionId && l.engine !== 'local');
  }

  /** Words heard live that are not yet in the saved parts. */
  unsaved(sessionId: string, saved: string[]) {
    return [...this.live.values()].filter((l) => l.sessionId === sessionId).flatMap((l) => [saved.includes(l.earlier) ? '' : l.earlier, l.stt.text()]).filter(Boolean).join('\n');
  }

  private update(doctorId: string, l: Live) {
    if (l.busy) return;
    if (l.engine === 'local') this.fill(doctorId, l); else this.follow(doctorId, l);
  }

  private run(l: Live, what: string, job: () => Promise<void>) {
    l.busy = true;
    l.filledAt = Date.now();
    void job().catch((e) => console.error(`${what} failed`, (e as { status?: number }).status ?? (e as Error).message)).finally(() => { l.busy = false; });
  }

  /** The doctor may switch engines during a visit; nothing goes to Google after choosing Free. */
  private async engineNow(doctorId: string, l: Live) {
    const d = await db.doctor.findUnique({ where: { id: doctorId }, select: { engine: true } });
    const same = d?.engine === l.engine;
    if (d) l.engine = d.engine;
    return same;
  }

  private follow(doctorId: string, l: Live) {
    const now = Date.now();
    if (now < l.restUntil) return;
    const waited = now - l.filledAt > FOLLOW_EVERY_MS;
    const words = l.stt.fresh(waited, waited ? 1 : 3);
    if (!words) return;
    const all = [l.left, words].filter(Boolean).join(' ');
    this.run(l, 'live fields', async () => {
      l.left = all;
      if (!(await this.engineNow(doctorId, l))) return;
      try {
        if (await followFields(l.sessionId!, l.before, all)) this.changed(doctorId, l.sessionId!);
      } catch (e) {
        l.restUntil = Date.now() + FOLLOW_REST_MS;
        throw e;
      }
      l.left = '';
      l.before = `${l.before} ${all}`.slice(-600);
    });
  }

  private fill(doctorId: string, l: Live) {
    const id = l.sessionId!;
    const heard = `${l.earlier}\n${l.stt.text()}`;
    if (Date.now() - l.filledAt < FILL_EVERY_MS || heard === l.filled) return;
    l.filled = heard;
    const finished = `${l.earlier}\n${l.stt.settled()}`;
    this.run(l, 'live fields', async () => {
      if (!(await this.engineNow(doctorId, l))) return;
      const chunks = await db.chunk.findMany({ where: { sessionId: id, status: 'DONE' }, orderBy: { seq: 'asc' }, select: { text: true } });
      const lookup = await medicineLookup(doctorId);
      const saved = chunks.map((c) => c.text);
      const all = [...saved, heard].join('\n');
      const said = saidFrom(understand(all, lookup));
      // A finished sentence counts at once. In one still being spoken the words can change, so an entry must be heard twice.
      const done = finished === heard ? said : saidFrom(understand([...saved, finished].join('\n'), lookup));
      const again = steady(said.items, l.last);
      const sure = {
        ...said,
        items: Object.fromEntries(ROUTED.map((k) => [k, (said.items[k] ?? []).filter((x) => done.items[k]?.includes(x) || again[k]?.includes(x))])),
        medicines: said.medicines?.filter((m) => l.named.includes(m.spoken) || done.medicines?.some((d) => d.spoken === m.spoken)),
      };
      l.last = said.items;
      l.named = said.medicines?.map((m) => m.spoken) ?? [];
      const drafted = await fillDraft(id, sure);
      if (await fillSummary(id, Object.fromEntries(Object.entries(summaryFrom(all)).map(([k, value]) => [k, { value, uncertain: true }]))) || drafted) this.changed(doctorId, id);
    });
  }
}
