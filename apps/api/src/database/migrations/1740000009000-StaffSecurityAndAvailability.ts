import { MigrationInterface, QueryRunner } from 'typeorm';

/** Additive only: every column has a default, so older code keeps working. */
export class StaffSecurityAndAvailability1740000009000 implements MigrationInterface {
  name = 'StaffSecurityAndAvailability1740000009000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "two_factor_enabled" boolean NOT NULL DEFAULT false`);
    await queryRunner.query(`ALTER TABLE "chambers" ADD COLUMN IF NOT EXISTS "closed_dates" jsonb NOT NULL DEFAULT '[]'`);
    await queryRunner.query(`ALTER TABLE "chambers" ADD COLUMN IF NOT EXISTS "daily_limit" int`);
    await queryRunner.query(`ALTER TABLE "website_analytics_daily" ADD COLUMN IF NOT EXISTS "sources" jsonb NOT NULL DEFAULT '{}'`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "website_analytics_daily" DROP COLUMN IF EXISTS "sources"`);
    await queryRunner.query(`ALTER TABLE "chambers" DROP COLUMN IF EXISTS "daily_limit"`);
    await queryRunner.query(`ALTER TABLE "chambers" DROP COLUMN IF EXISTS "closed_dates"`);
    await queryRunner.query(`ALTER TABLE "users" DROP COLUMN IF EXISTS "two_factor_enabled"`);
  }
}
