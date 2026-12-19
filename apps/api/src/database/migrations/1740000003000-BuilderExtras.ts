import { MigrationInterface, QueryRunner } from 'typeorm';

export class BuilderExtras1740000003000 implements MigrationInterface {
  name = 'BuilderExtras1740000003000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "website_settings"
      ADD COLUMN IF NOT EXISTS "whatsapp_enabled" boolean NOT NULL DEFAULT false
    `);
    await queryRunner.query(`
      ALTER TABLE "website_pages"
      ADD COLUMN IF NOT EXISTS "heading" varchar(255)
    `);
    await queryRunner.query(`
      ALTER TABLE "website_pages"
      ADD COLUMN IF NOT EXISTS "content" text
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "website_pages" DROP COLUMN IF EXISTS "content"`,
    );
    await queryRunner.query(
      `ALTER TABLE "website_pages" DROP COLUMN IF EXISTS "heading"`,
    );
    await queryRunner.query(
      `ALTER TABLE "website_settings" DROP COLUMN IF EXISTS "whatsapp_enabled"`,
    );
  }
}
