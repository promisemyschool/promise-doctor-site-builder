import { db, serial } from './core';
import { isLocked, onWrite } from './locked';

/*
 * Finding people by name or phone. Encrypted names cannot be searched by the database, so the desktop app
 * keeps the names and phones of its one doctor's patients in memory, newest first.
 */
interface Person { id: string; name: string; phone: string }
const kept = new Map<string, Promise<Person[]>>();
onWrite((model) => { if (model === 'Patient' || model === 'Doctor') kept.clear(); });

export const matches = (p: { name: string; phone: string }, name: string, phone = name) => p.name.toLowerCase().includes(name.toLowerCase()) || p.phone.includes(phone);

function people(doctorId: string): Promise<Person[]> {
  let list = kept.get(doctorId);
  if (!list) {
    list = db.patient.findMany({ where: { doctorId }, orderBy: { createdAt: 'desc' }, select: { id: true, name: true, phone: true } });
    kept.set(doctorId, list);
    list.catch(() => kept.delete(doctorId));
  }
  return list;
}

/** A condition for the patients whose name or phone contains the text. */
export async function patientsLike(doctorId: string, text: string, take: number) {
  if (!isLocked) return { OR: [{ name: { contains: text, mode: 'insensitive' as const } }, { phone: { contains: text } }] };
  return text ? { id: { in: (await people(doctorId)).filter((p) => matches(p, text)).slice(0, take).map((p) => p.id) } } : {};
}

/**
 * One page of finished prescriptions for the patients that match, newest first, as a condition on their ids.
 * A common name can match thousands, and asking the database for all of those at once can take many seconds.
 */
export async function prescriptionsLike(doctorId: string, text: string, after: string, take: number): Promise<string[]> {
  const who = new Set((await people(doctorId)).filter((p) => matches(p, text)).map((p) => p.id));
  const found: string[] = [];
  let cursor = after;
  while (who.size && found.length < take) {
    const rows = await db.prescription.findMany({
      where: { status: 'FINALIZED', session: { doctorId, ...(who.size <= 200 ? { patientId: { in: [...who] } } : {}) } },
      orderBy: [{ finalizedAt: 'desc' }, { id: 'desc' }], select: { id: true, session: { select: { patientId: true } } }, take: 2000, ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
    });
    for (const r of rows) if (found.length < take && r.session.patientId && who.has(r.session.patientId)) found.push(r.id);
    if (rows.length < 2000) break;
    cursor = rows[rows.length - 1].id;
  }
  return found;
}

/** Every booking's name and phone, kept in memory. Only what changed since the last look is read again. */
interface Booking extends Person { chamberId: string; day: string; serial: number; createdAt: Date }
const books = new Map<string, { rows: Map<string, Booking>; seen: number }>();
onWrite((model) => { if (model === 'Doctor') books.clear(); });
export async function bookings(doctorId: string): Promise<Booking[]> {
  return serial(`find:${doctorId}`, async () => {
    const kept = books.get(doctorId) ?? { rows: new Map<string, Booking>(), seen: 0 };
    const started = Date.now();
    // A minute earlier than the last look, for a booking that was still being saved then.
    const changed = await db.appointment.findMany({ where: { doctorId, updatedAt: { gte: new Date(Math.max(0, kept.seen - 60_000)) } }, select: { id: true, name: true, phone: true, chamberId: true, day: true, serial: true, createdAt: true } });
    for (const r of changed) kept.rows.set(r.id, r);
    kept.seen = started;
    books.set(doctorId, kept);
    return [...kept.rows.values()];
  });
}

/** The newest patient with this name and one of these phones. */
export async function knownPatient(doctorId: string, name: string, phones: string[]) {
  if (!isLocked) return db.patient.findFirst({ where: { doctorId, name: { equals: name, mode: 'insensitive' }, phone: { in: phones } }, orderBy: { createdAt: 'desc' } });
  const p = (await people(doctorId)).find((x) => x.name.toLowerCase() === name.toLowerCase() && phones.includes(x.phone));
  return p ? db.patient.findUnique({ where: { id: p.id } }) : null;
}
