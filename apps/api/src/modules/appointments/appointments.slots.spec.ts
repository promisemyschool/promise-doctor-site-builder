import { BadRequestException } from '@nestjs/common';
import { AppointmentsService } from './appointments.service';

jest.mock('../queues/notifications.service', () => ({
  NotificationsService: class NotificationsService {},
}));

/** Chamber open Sat/Mon/Wed 17:00–21:00, 30-minute visits (like the Dhanmondi demo). */
function makeService(booked: string[] = []) {
  const schedules = [6, 1, 3].map((dayOfWeek) => ({
    chamberId: 'c1',
    dayOfWeek,
    openTime: '17:00:00',
    closeTime: '21:00:00',
    isClosed: false,
  }));
  const repo = (impl: Record<string, unknown>) => impl as never;
  return new AppointmentsService(
    {} as never,
    {} as never,
    {} as never,
    repo({ find: jest.fn(async () => booked.map((startTime) => ({ startTime }))) }),
    repo({
      findOne: jest.fn(async () => ({ id: 'c1', appointmentDurationMinutes: 30 })),
    }),
    repo({
      findOne: jest.fn(
        async ({ where }: { where: { dayOfWeek: number } }) =>
          schedules.find((s) => s.dayOfWeek === where.dayOfWeek) ?? null,
      ),
    }),
    repo({ findOne: jest.fn(async () => ({ id: 'w1', doctorId: 'd1' })) }),
  );
}

describe('AppointmentsService.getAvailableSlots', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    // Mon 21 Dec 2026, 18:10 in Dhaka (UTC+6).
    jest.setSystemTime(new Date('2026-12-21T12:10:00Z'));
  });
  afterEach(() => jest.useRealTimers());

  it('lists every slot on an open future day', async () => {
    const res = await makeService().getAvailableSlots('w1', 'c1', '2026-12-23');
    expect(res.reason).toBeNull();
    expect(res.slots).toEqual([
      '17:00', '17:30', '18:00', '18:30', '19:00', '19:30', '20:00', '20:30',
    ]);
  });

  it('hides times that already passed today', async () => {
    const res = await makeService().getAvailableSlots('w1', 'c1', '2026-12-21');
    expect(res.slots[0]).toBe('18:30');
  });

  it('hides booked times and reports a fully booked day', async () => {
    const some = await makeService(['17:00:00']).getAvailableSlots('w1', 'c1', '2026-12-23');
    expect(some.slots).not.toContain('17:00');

    const all = ['17', '18', '19', '20'].flatMap((h) => [`${h}:00:00`, `${h}:30:00`]);
    const full = await makeService(all).getAvailableSlots('w1', 'c1', '2026-12-23');
    expect(full).toMatchObject({ slots: [], reason: 'full' });
  });

  it('says the chamber is closed on a non-working day', async () => {
    // Thu 24 Dec 2026
    const res = await makeService().getAvailableSlots('w1', 'c1', '2026-12-24');
    expect(res).toMatchObject({ slots: [], reason: 'closed' });
  });

  it('refuses past dates and malformed dates', async () => {
    const past = await makeService().getAvailableSlots('w1', 'c1', '2026-12-19');
    expect(past).toMatchObject({ slots: [], reason: 'past' });
    await expect(
      makeService().getAvailableSlots('w1', 'c1', '24/12/2026'),
    ).rejects.toBeInstanceOf(BadRequestException);
  });
});
