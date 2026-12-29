/** Server-side account tools: `pnpm admin reset-password <email>` or `revoke <email>`. */
import bcrypt from 'bcryptjs';
import { randomBytes } from 'node:crypto';
import { db } from './core';

async function main() {
  const [command, email] = process.argv.slice(2);
  if (!['reset-password', 'revoke'].includes(command) || !email) throw new Error('Usage: admin reset-password|revoke <email>');
  const temporary = randomBytes(9).toString('base64url');
  await db.doctor.update({
    where: { email: email.toLowerCase() },
    data: { tokenVersion: { increment: 1 }, ...(command === 'reset-password' ? { passwordHash: await bcrypt.hash(temporary, 12) } : {}) },
  });
  console.log(command === 'reset-password' ? `Temporary password: ${temporary}` : 'All devices signed out.');
}
main().catch((e) => { console.error(e.message); process.exitCode = 1; }).finally(() => db.$disconnect());
