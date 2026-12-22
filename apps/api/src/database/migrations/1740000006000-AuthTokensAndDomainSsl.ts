import { MigrationInterface, QueryRunner } from 'typeorm';

export class AuthTokensAndDomainSsl1740000006000 implements MigrationInterface {
  name = 'AuthTokensAndDomainSsl1740000006000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "users"
      ADD COLUMN IF NOT EXISTS "email_verified_at" TIMESTAMPTZ
    `);
    // Existing accounts predate verification: treat them as verified.
    await queryRunner.query(`
      UPDATE "users" SET "email_verified_at" = now()
      WHERE "email_verified_at" IS NULL
    `);
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "auth_tokens" (
        "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        "user_id" uuid NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
        "type" varchar(32) NOT NULL,
        "token_hash" varchar(128) NOT NULL UNIQUE,
        "expires_at" TIMESTAMPTZ NOT NULL,
        "used_at" TIMESTAMPTZ,
        "created_at" TIMESTAMPTZ NOT NULL DEFAULT now()
      )
    `);
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "idx_auth_tokens_user_type"
      ON "auth_tokens" ("user_id", "type")
    `);
    await queryRunner.query(`
      ALTER TABLE "website_domains"
      ADD COLUMN IF NOT EXISTS "ssl_last_error" text,
      ADD COLUMN IF NOT EXISTS "ssl_checked_at" TIMESTAMPTZ
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "website_domains"
      DROP COLUMN IF EXISTS "ssl_checked_at",
      DROP COLUMN IF EXISTS "ssl_last_error"
    `);
    await queryRunner.query(`DROP TABLE IF EXISTS "auth_tokens"`);
    await queryRunner.query(
      `ALTER TABLE "users" DROP COLUMN IF EXISTS "email_verified_at"`,
    );
  }
}
