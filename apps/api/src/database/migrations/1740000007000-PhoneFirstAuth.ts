import { MigrationInterface, QueryRunner } from 'typeorm';

export class PhoneFirstAuth1740000007000 implements MigrationInterface {
  name = 'PhoneFirstAuth1740000007000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // Canonicalise valid Bangladesh mobiles to +8801XXXXXXXXX.
    await queryRunner.query(`
      UPDATE "users"
      SET "phone" = '+880' || right(regexp_replace("phone", '\\D', '', 'g'), 10)
      WHERE "phone" IS NOT NULL
        AND regexp_replace("phone", '\\D', '', 'g') ~ '^(00)?(880)?0?1[3-9][0-9]{8}$'
    `);
    await queryRunner.query(
      `ALTER TABLE "users" ALTER COLUMN "email" DROP NOT NULL`,
    );
    await queryRunner.query(`
      ALTER TABLE "users"
      ADD COLUMN IF NOT EXISTS "phone_verified_at" TIMESTAMPTZ
    `);
    await queryRunner.query(`
      CREATE UNIQUE INDEX IF NOT EXISTS "uq_users_phone_active"
      ON "users" ("phone")
      WHERE "phone" IS NOT NULL AND "deleted_at" IS NULL
    `);
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "otp_codes" (
        "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        "channel" varchar(8) NOT NULL,
        "destination" varchar(255) NOT NULL,
        "purpose" varchar(16) NOT NULL,
        "code_hash" varchar(128) NOT NULL,
        "attempts" int NOT NULL DEFAULT 0,
        "expires_at" TIMESTAMPTZ NOT NULL,
        "consumed_at" TIMESTAMPTZ,
        "created_at" TIMESTAMPTZ NOT NULL DEFAULT now()
      )
    `);
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "idx_otp_codes_lookup"
      ON "otp_codes" ("destination", "purpose", "created_at" DESC)
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS "otp_codes"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "uq_users_phone_active"`);
    await queryRunner.query(
      `ALTER TABLE "users" DROP COLUMN IF EXISTS "phone_verified_at"`,
    );
    // Only safe if every user still has an email.
    await queryRunner.query(
      `ALTER TABLE "users" ALTER COLUMN "email" SET NOT NULL`,
    );
  }
}
