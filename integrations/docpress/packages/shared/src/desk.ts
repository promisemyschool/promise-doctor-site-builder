/* Appointments and the assistant who books them. */
export const APPOINTMENT_KINDS = [['NEW', 'New patient'], ['FOLLOWUP', 'Follow-up'], ['REPORT', 'Show report']] as const;
export type AppointmentKind = (typeof APPOINTMENT_KINDS)[number][0];
export const APPOINTMENT_STATUSES = [['BOOKED', 'Booked'], ['ARRIVED', 'Waiting'], ['IN', 'With doctor'], ['DONE', 'Seen'], ['ABSENT', 'Absent'], ['CANCELLED', 'Cancelled']] as const;
export type AppointmentStatus = (typeof APPOINTMENT_STATUSES)[number][0];
export const statusName = (s: AppointmentStatus) => APPOINTMENT_STATUSES.find(([k]) => k === s)![1];
export const kindName = (s: AppointmentKind) => APPOINTMENT_KINDS.find(([k]) => k === s)![1];

export interface AppointmentInput { name: string; phone: string; age: number | null; gender: string; kind: AppointmentKind; note: string }
export interface Appointment extends AppointmentInput { id: string; chamberId: string; day: string; serial: number; status: AppointmentStatus; bookedBy: string; sessionId: string | null }
/** Chamber hours. weekdays: 0 is Sunday. limit 0 means no limit. */
export interface Schedule { start: string; minutes: number; limit: number; weekdays: number[]; closed: string[] }
export interface DayList { chamberId: string; day: string; items: Appointment[]; schedule: Schedule }
export interface ChamberInput { name: string; address: string; phone: string; schedule: Schedule }
export interface Chamber extends ChamberInput { id: string }
export interface Chambers { items: Chamber[]; /** The one the doctor is working in. */ selected: string }
/** A chamber made at sign-up has no name until the doctor gives it one, and prints none. */
export const chamberTitle = (c?: { name: string; address?: string }) => c?.name || c?.address || 'My chamber';
/** Bookings on other days, newest first when looking back. */
export interface BookingPage { items: Appointment[]; more: boolean }
/** Someone at a chamber who takes bookings. Signs in with a mobile number and a password. */
export interface Assistant { id: string; mobile: string; active: boolean; chamberIds: string[] }
export interface DeskMe extends Chambers { role: 'doctor' | 'assistant'; mobile: string; doctorName: string }
export const defaultSchedule = (): Schedule => ({ start: '17:00', minutes: 10, limit: 40, weekdays: [0, 1, 2, 3, 4, 6], closed: [] });

/** Today, or some days from now, on a Bangladesh calendar (UTC+6, no summer time). */
export const bdDay = (plus = 0, now = Date.now()) => new Date(now + 6 * 3_600_000 + plus * 86_400_000).toISOString().slice(0, 10);
export const isDay = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s)) && new Date(s).toISOString().slice(0, 10) === s;
export const dayName = (day: string) => new Date(`${day}T00:00:00Z`).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' });
export const isClosed = (s: Schedule, day: string) => s.closed.includes(day) || !s.weekdays.includes(new Date(`${day}T00:00:00Z`).getUTCDay());

/** When a serial can expect to be seen, such as "5:40 pm". */
export function expectedTime(s: Schedule, serial: number): string {
  const [h, m] = s.start.split(':').map(Number);
  const t = (h * 60 + m + (serial - 1) * s.minutes) % 1440;
  return `${Math.floor(t / 60) % 12 || 12}:${String(t % 60).padStart(2, '0')} ${t >= 720 ? 'pm' : 'am'}`;
}
/** Those waiting, in the order they will be called. */
export const waiting = (items: Appointment[]) => items.filter((a) => a.status === 'ARRIVED').sort((a, b) => a.serial - b.serial);
export const queue = (items: Appointment[]) => ({ now: items.find((a) => a.status === 'IN'), next: waiting(items)[0], waiting: waiting(items).length, booked: items.filter((a) => a.status === 'BOOKED').length, seen: items.filter((a) => a.status === 'DONE').length });
/** Read from the token only to choose which screens to show. The server checks it for real. */
export function tokenRole(token: string | null): 'doctor' | 'assistant' | null {
  if (!token) return null;
  try { return JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))).role === 'assistant' ? 'assistant' : 'doctor'; } catch { return 'doctor'; }
}
