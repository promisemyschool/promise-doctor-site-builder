import { Prisma, PrismaClient } from '@prisma/client';
import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';

/*
 * What says who a patient is, or what was said and prescribed, is encrypted before it reaches the database
 * when RECORD_KEY is set (always in the desktop app). So nothing readable gets into the database's files or its change log.
 * Ages, weights, dates and counts stay readable, because the database sorts and counts by them.
 */
const FIELDS: Record<string, string[]> = {
  Patient: ['name', 'phone', 'email', 'allergies', 'conditions', 'medications'],
  Appointment: ['name', 'phone', 'note'],
  Session: ['summary'],
  Chunk: ['text'],
  Prescription: ['content', 'heard', 'snapshot'],
  Template: ['content'],
  Delivery: ['recipient'],
};
const MARK = 'enc1:';
const recordKey = process.env.RECORD_KEY ? Buffer.from(process.env.RECORD_KEY, 'hex') : null;
if (recordKey && recordKey.length !== 32) throw new Error('RECORD_KEY must be 64 hex characters');
export const isLocked = !!recordKey;

/** The place is part of the lock, so a value moved to another kind of field does not open. */
export function lock(text: string, place: string, key = recordKey!): string {
  const iv = randomBytes(12);
  const c = createCipheriv('aes-256-gcm', key, iv).setAAD(Buffer.from(place));
  const body = Buffer.concat([c.update(text, 'utf8'), c.final()]);
  return MARK + Buffer.concat([iv, c.getAuthTag(), body]).toString('base64');
}
export function unlock(value: string, place: string, key = recordKey!): string {
  const raw = Buffer.from(value.slice(MARK.length), 'base64');
  const d = createDecipheriv('aes-256-gcm', key, raw.subarray(0, 12)).setAAD(Buffer.from(place));
  d.setAuthTag(raw.subarray(12, 28));
  return Buffer.concat([d.update(raw.subarray(28)), d.final()]).toString('utf8');
}

type Obj = Record<string, any>;
const models = new Map(Prisma.dmmf.datamodel.models.map((m) => [m.name, new Map(m.fields.map((f) => [f.name, f]))]));
const isJson = (model: string, field: string) => models.get(model)!.get(field)!.type === 'Json';
const plain = (v: unknown): v is Obj => !!v && typeof v === 'object' && [Object.prototype, null].includes(Object.getPrototypeOf(v));

function hide(model: string, data: Obj): Obj {
  const out = { ...data };
  for (const [k, v] of Object.entries(data)) {
    const f = models.get(model)?.get(k);
    if (f?.kind === 'object') {
      // Nothing in DocPress writes private fields through a relation. If that changes, stop instead of storing them readable.
      if (FIELDS[f.type] && plain(v) && Object.keys(v).some((x) => !['connect', 'disconnect', 'set'].includes(x))) throw new Error(`${model}.${k}: write ${f.type} directly, so that it is encrypted`);
    } else if (FIELDS[model]?.includes(k) && v !== undefined && v !== null && v !== '') {
      if (isJson(model, k)) { if (Array.isArray(v) || plain(v)) out[k] = lock(JSON.stringify(v), `${model}.${k}`); else if (typeof v !== 'object') throw new Error(`${model}.${k}: not expected`); }
      else if (typeof v === 'string') out[k] = lock(v, `${model}.${k}`);
      else throw new Error(`${model}.${k}: only plain text can be written`);
    }
  }
  return out;
}

export function show(model: string, row: unknown): unknown {
  if (Array.isArray(row)) { for (const r of row) show(model, r); return row; }
  if (!row || typeof row !== 'object') return row;
  const fields = models.get(model);
  for (const [k, v] of Object.entries(row)) {
    const f = fields?.get(k);
    if (f?.kind === 'object') show(f.type, v);
    else if (typeof v === 'string' && v.startsWith(MARK) && FIELDS[model]?.includes(k)) { const t = unlock(v, `${model}.${k}`); (row as Obj)[k] = isJson(model, k) ? JSON.parse(t) : t; }
  }
  return row;
}

/** The database cannot look inside an encrypted field. An error is better than quietly finding nobody. */
function refuse(model: string, where: unknown): void {
  if (Array.isArray(where)) return where.forEach((w) => refuse(model, w));
  if (!plain(where)) return;
  for (const [k, v] of Object.entries(where)) {
    if (v === undefined) continue;
    if (['AND', 'OR', 'NOT', 'is', 'isNot', 'some', 'every', 'none'].includes(k)) { refuse(model, v); continue; }
    if (FIELDS[model]?.includes(k)) throw new Error(`${model}.${k} is encrypted and cannot be searched or sorted in the database`);
    const f = models.get(model)?.get(k);
    if (f?.kind === 'object') refuse(f.type, v);
  }
}
/** The same for conditions inside included rows. */
function refuseAll(model: string, args: Obj): void {
  refuse(model, args.where); refuse(model, args.orderBy); refuse(model, args.cursor);
  for (const part of [args.include, args.select]) if (plain(part)) for (const [k, v] of Object.entries(part)) { const f = models.get(model)?.get(k); if (f?.kind === 'object' && plain(v)) refuseAll(f.type, v); }
}

/** Forgets lists kept in memory for searching. */
const watchers: ((model: string) => void)[] = [];
export const onWrite = (f: (model: string) => void) => watchers.push(f);

export function withLock(client: PrismaClient): PrismaClient {
  if (!isLocked) return client;
  return client.$extends({
    query: {
      $allModels: {
        async $allOperations({ model, operation, args, query }) {
          const a: Obj = { ...(args as Obj) };
          refuseAll(model, a);
          if (['groupBy', 'aggregate'].includes(operation) && JSON.stringify([a.by, a._min, a._max]).match(new RegExp(`"(${(FIELDS[model] ?? ['-']).join('|')})"`))) throw new Error(`${model}: encrypted fields cannot be grouped`);
          for (const k of ['data', 'create', 'update']) if (a[k]) a[k] = Array.isArray(a[k]) ? a[k].map((d: Obj) => hide(model, d)) : hide(model, a[k]);
          const out = await query(a as never);
          if (/^(create|update|upsert|delete)/.test(operation)) for (const w of watchers) w(model);
          return show(model, out) as never;
        },
      },
    },
    // The same methods and rows as before, so the rest of the server does not need to know.
  }) as unknown as PrismaClient;
}

/** Encrypts rows saved before encryption was added, and rewrites the tables so the readable copies are gone. */
export async function lockOldRows(db: PrismaClient): Promise<number> {
  if (!isLocked) return 0;
  let changed = 0;
  for (const [model, fields] of Object.entries(FIELDS)) {
    const open = fields.map((f) => (isJson(model, f) ? `(jsonb_typeof("${f}") = 'object' and "${f}" <> '{}'::jsonb)` : `("${f}" <> '' and "${f}" not like '${MARK}%')`)).join(' or ');
    const table = (db as unknown as Obj)[model[0].toLowerCase() + model.slice(1)];
    let here = 0;
    for (;;) {
      const ids = (await db.$queryRawUnsafe<{ id: string }[]>(`select id from "${model}" where ${open} limit 500`)).map((r) => r.id);
      if (!ids.length) break;
      for (const row of await table.findMany({ where: { id: { in: ids } }, select: { id: true, ...Object.fromEntries(fields.map((f) => [f, true])) } })) {
        const { id, ...data } = row;
        await table.updateMany({ where: { id }, data: Object.fromEntries(Object.entries(data).filter(([, v]) => v !== null)) });
      }
      here += ids.length;
    }
    if (here) await db.$executeRawUnsafe(`vacuum full "${model}"`);
    changed += here;
  }
  return changed;
}
