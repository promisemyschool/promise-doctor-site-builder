/**
 * Set a user's password and sign out their sessions.
 *   SET_PASSWORD_EMAIL=admin@x NEW_PASSWORD='...' pnpm --filter @doctorsite/api set-password
 * Use it on the server to replace the published demo passwords.
 */
import 'reflect-metadata';
import * as bcrypt from 'bcrypt';
import { AppDataSource } from '../data-source';

async function main() {
  const email = (process.env.SET_PASSWORD_EMAIL || '').toLowerCase().trim();
  const password = process.env.NEW_PASSWORD || '';
  if (!email || password.length < 12) {
    throw new Error('Set SET_PASSWORD_EMAIL and NEW_PASSWORD (12+ chars)');
  }
  await AppDataSource.initialize();
  try {
    const hash = await bcrypt.hash(password, 12);
    const rows: Array<{ id: string }> = await AppDataSource.query(
      `UPDATE users SET password_hash = $1, updated_at = now() WHERE lower(email) = $2 RETURNING id`,
      [hash, email],
    );
    if (!rows.length) throw new Error(`No user with email ${email}`);
    await AppDataSource.query(
      `UPDATE refresh_tokens SET revoked_at = now() WHERE user_id = $1 AND revoked_at IS NULL`,
      [rows[0].id],
    );
    console.log(`Password updated for ${email}; existing sessions signed out.`);
  } finally {
    await AppDataSource.destroy();
  }
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
