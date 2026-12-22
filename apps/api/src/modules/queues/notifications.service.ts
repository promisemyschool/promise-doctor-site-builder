import { Injectable, Logger } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import { ConfigService } from '@nestjs/config';
import { JobsOptions, Queue } from 'bullmq';
import { DataSource } from 'typeorm';
import { QUEUE_EMAIL, QUEUE_SMS } from './queues.constants';
import type { EmailJobPayload } from './email.processor';
import type { SmsJobPayload } from './sms.processor';
import { Appointment } from '../appointments/entities/appointment.entity';

export type AppointmentEvent =
  'created' | 'accepted' | 'rejected' | 'cancelled' | 'rescheduled' | 'reminder';

const JOB_OPTS: JobsOptions = {
  attempts: 5,
  backoff: { type: 'exponential', delay: 30_000 },
  removeOnComplete: 1000,
  removeOnFail: 5000,
};

@Injectable()
export class NotificationsService {
  private readonly logger = new Logger(NotificationsService.name);

  constructor(
    private readonly dataSource: DataSource,
    private readonly config: ConfigService,
    @InjectQueue(QUEUE_EMAIL)
    private readonly emailQueue: Queue<EmailJobPayload>,
    @InjectQueue(QUEUE_SMS) private readonly smsQueue: Queue<SmsJobPayload>,
  ) {}

  sendEmail(payload: EmailJobPayload, name = 'email') {
    return this.emailQueue.add(name, payload, JOB_OPTS);
  }

  sendSms(payload: SmsJobPayload, name = 'sms') {
    return this.smsQueue.add(name, payload, JOB_OPTS);
  }

  private fmtTime(t: string) {
    const [h, m] = t.split(':').map(Number);
    const ap = h >= 12 ? 'PM' : 'AM';
    return `${((h + 11) % 12) + 1}:${String(m).padStart(2, '0')} ${ap}`;
  }

  /** Never throws: a notification failure must not break the booking flow. */
  async appointmentEvent(appointmentId: string, event: AppointmentEvent) {
    try {
      const a = await this.dataSource.getRepository(Appointment).findOne({
        where: { id: appointmentId },
        relations: { chamber: true, doctor: { user: true } },
      });
      if (!a) return;

      const doctorName = a.doctor?.user?.fullName ?? 'your doctor';
      const place = a.chamber
        ? `${a.chamber.name}, ${a.chamber.hospitalName}`
        : 'the chamber';
      const when = `${a.scheduledDate} at ${this.fmtTime(a.startTime)}`;
      const brand = this.config.get<string>('platform.name') ?? 'Doctor Pages';
      const webUrl = this.config.get<string>('api.webUrl');
      const meta = { appointmentId: a.id, event };

      const patientText: Record<AppointmentEvent, string> = {
        created: `Your appointment request with ${doctorName} on ${when} at ${place} has been received. You will be notified once it is confirmed.`,
        accepted: `Confirmed: your appointment with ${doctorName} on ${when} at ${place}.`,
        rejected: `Sorry, ${doctorName} could not accept your appointment request for ${when}. Please book another slot.`,
        cancelled: `Your appointment with ${doctorName} on ${when} has been cancelled.`,
        reminder: `Reminder: your appointment with ${doctorName} is on ${when} at ${place}.`,
        rescheduled: `Your appointment with ${doctorName} has been moved to ${when} at ${place}.`,
      };
      const msg = patientText[event];

      await this.sendSms(
        { to: a.patientPhone, message: `${msg} - ${brand}`, meta },
        `appointment-${event}`,
      );
      if (a.patientEmail) {
        await this.sendEmail(
          {
            to: a.patientEmail,
            subject: `Appointment ${event === 'created' ? 'request received' : event} - ${doctorName}`,
            body: `Dear ${a.patientName},\n\n${msg}\n\n${brand}`,
            meta,
          },
          `appointment-${event}`,
        );
      }

      if (event === 'created') {
        const doctorMsg = `New appointment request: ${a.patientName} (${a.patientPhone}) on ${when} at ${place}.`;
        const doctorEmail = a.doctor?.user?.email;
        if (doctorEmail) {
          await this.sendEmail(
            {
              to: doctorEmail,
              subject: `New appointment request from ${a.patientName}`,
              body: `${doctorMsg}\n\nReview it at ${webUrl}/dashboard/appointments`,
              meta,
            },
            'appointment-doctor-new',
          );
        }
        const doctorPhone = a.doctor?.user?.phone;
        if (doctorPhone) {
          await this.sendSms(
            { to: doctorPhone, message: `${doctorMsg} - ${brand}`, meta },
            'appointment-doctor-new',
          );
        }
      }
    } catch (err) {
      this.logger.error(
        `Failed to queue notifications for appointment ${appointmentId} (${event})`,
        err instanceof Error ? err.stack : String(err),
      );
    }
  }
}
