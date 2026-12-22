import { MigrationInterface, QueryRunner } from 'typeorm';

export class AnalyticsCredentials1740000002000 implements MigrationInterface {
  name = 'AnalyticsCredentials1740000002000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "website_analytics_credentials" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "website_id" uuid NOT NULL,
        "tenant_id" uuid NOT NULL,
        "measurement_id_enc" text,
        "property_id_enc" text,
        "service_account_enc" text,
        "created_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
        CONSTRAINT "PK_website_analytics_credentials" PRIMARY KEY ("id"),
        CONSTRAINT "UQ_website_analytics_credentials_website" UNIQUE ("website_id"),
        CONSTRAINT "FK_website_analytics_credentials_website"
          FOREIGN KEY ("website_id") REFERENCES "websites"("id") ON DELETE CASCADE
      )
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `DROP TABLE IF EXISTS "website_analytics_credentials"`,
    );
  }
}
