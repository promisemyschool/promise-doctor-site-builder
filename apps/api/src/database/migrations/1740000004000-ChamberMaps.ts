import { MigrationInterface, QueryRunner } from 'typeorm';

export class ChamberMaps1740000004000 implements MigrationInterface {
  name = 'ChamberMaps1740000004000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "website_settings"
      ADD COLUMN IF NOT EXISTS "maps_enabled" boolean NOT NULL DEFAULT true
    `);
    await queryRunner.query(`
      ALTER TABLE "website_settings"
      ADD COLUMN IF NOT EXISTS "maps_api_key_enc" text
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "website_settings" DROP COLUMN IF EXISTS "maps_api_key_enc"`,
    );
    await queryRunner.query(
      `ALTER TABLE "website_settings" DROP COLUMN IF EXISTS "maps_enabled"`,
    );
  }
}
