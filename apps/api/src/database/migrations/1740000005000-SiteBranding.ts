import { MigrationInterface, QueryRunner } from 'typeorm';

export class SiteBranding1740000005000 implements MigrationInterface {
  name = 'SiteBranding1740000005000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "website_settings"
      ADD COLUMN IF NOT EXISTS "logo_url" character varying(500)
    `);
    await queryRunner.query(`
      ALTER TABLE "website_settings"
      ADD COLUMN IF NOT EXISTS "favicon_url" character varying(500)
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "website_settings" DROP COLUMN IF EXISTS "favicon_url"`,
    );
    await queryRunner.query(
      `ALTER TABLE "website_settings" DROP COLUMN IF EXISTS "logo_url"`,
    );
  }
}
