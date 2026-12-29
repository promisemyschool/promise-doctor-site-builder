import { Body, Controller, Get, Headers, Param, Patch, Post, UnauthorizedException, UseGuards } from '@nestjs/common';
import { timingSafeEqual } from 'node:crypto';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { publicDoctor } from './auth';
import { chamberList, ownChamber } from './chambers';
import { AuthGuard, Ctx, Me, audit, db, env, fail, parse, serial } from './core';

const cloudEnabled = () => process.env.CRM_ENABLE_GEMINI === '1' && !!process.env.GEMINI_API_KEY;

@Controller()
@UseGuards(AuthGuard)
export class CrmProfileController {
  @Get('me')
  async profile(@Me() context: Ctx) {
    return publicDoctor(await db.doctor.findUniqueOrThrow({ where: { id: context.doctorId } }));
  }

  @Patch('me')
  async engine(@Me() context: Ctx, @Body() body: unknown) {
    const { engine } = parse(z.strictObject({ engine: z.enum(['local', 'gemini']) }), body);
    if (engine === 'gemini' && !cloudEnabled()) throw fail(403, 'Gemini is disabled for this CRM.');
    return publicDoctor(await db.doctor.update({ where: { id: context.doctorId }, data: { engine } }));
  }

  @Get('chambers')
  list(@Me() context: Ctx) {
    return chamberList(context.doctorId);
  }

  @Post('chambers/:id/choose')
  async choose(@Me() context: Ctx, @Param('id') id: string) {
    await ownChamber(context.doctorId, id);
    await db.doctor.update({ where: { id: context.doctorId }, data: { chamberId: id } });
    await audit(context, 'chamber.choose', id);
    return chamberList(context.doctorId);
  }
}

const chamber = z.object({
  id: z.uuid(),
  name: z.string().max(255),
  address: z.string().max(8000),
  phone: z.string().max(50),
  archived: z.boolean().default(false),
});

const launch = z.object({
  doctorId: z.uuid(),
  name: z.string().min(1).max(255),
  qualifications: z.string().max(300),
  specialty: z.string().max(255),
  bmdc: z.string().max(64),
  phone: z.string().max(50),
  chambers: z.array(chamber).max(250),
  booking: z.object({
    id: z.uuid(),
    chamberId: z.uuid(),
    name: z.string().min(1).max(255),
    phone: z.string().max(50),
    email: z.string().max(255),
  }).optional(),
}).refine((data) => !data.booking || data.chambers.some((row) => row.id === data.booking?.chamberId), 'Booking chamber is missing');

@Controller('internal/crm')
export class CrmController {
  @Post('launch')
  async start(@Headers('authorization') authorization: string | undefined, @Body() body: unknown) {
    const secret = env('CRM_BRIDGE_SECRET');
    const expected = Buffer.from('Bearer ' + secret);
    const received = Buffer.from(authorization ?? '');
    if (received.length !== expected.length || !timingSafeEqual(received, expected)) {
      throw new UnauthorizedException();
    }

    const { doctorId, chambers, booking, ...profile } = parse(launch, body);
    return serial('crm:' + doctorId, async () => {
      const result = await db.$transaction(async (tx) => {
        const doctor = await tx.doctor.upsert({
          where: { id: doctorId },
          create: { id: doctorId, ...profile },
          update: { ...profile, ...(!cloudEnabled() ? { engine: 'local' } : {}) },
        });
        for (const row of chambers) {
          await tx.chamber.upsert({
            where: { id: row.id, doctorId },
            create: { ...row, doctorId },
            update: row,
          });
        }
        await tx.chamber.updateMany({
          where: { doctorId, id: { notIn: chambers.map((row) => row.id) } },
          data: { archived: true },
        });
        if (!booking) return { doctor, sessionId: null };

        const existing = await tx.session.findUnique({
          where: { doctorId_crmAppointmentId: { doctorId, crmAppointmentId: booking.id } },
          select: { id: true },
        });
        if (existing) return { doctor, sessionId: existing.id };

        const patient = await tx.patient.create({
          data: { doctorId, name: booking.name, phone: booking.phone, email: booking.email },
        });
        const session = await tx.session.create({
          data: { doctorId, patientId: patient.id, chamberId: booking.chamberId, crmAppointmentId: booking.id },
          select: { id: true },
        });
        return { doctor, sessionId: session.id };
      });

      return {
        sessionId: result.sessionId,
        token: jwt.sign({ sub: doctorId, tv: result.doctor.tokenVersion, crm: true }, env('JWT_SECRET'), {
          algorithm: 'HS256',
          expiresIn: '30m',
        }),
      };
    });
  }
}
