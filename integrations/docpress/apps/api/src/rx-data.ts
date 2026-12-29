import { randomBytes } from 'node:crypto';

export const newPrescriptionData = (sessionId: string, version: number, content: unknown) => ({
  sessionId, version, content: content as object, verifyCode: randomBytes(6).toString('hex').toUpperCase(),
});
