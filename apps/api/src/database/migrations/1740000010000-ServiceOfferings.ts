import { MigrationInterface, QueryRunner } from 'typeorm';

type Row = [
  code: string,
  name: string,
  billingType: string,
  price: number | null,
  offerPrice: number | null,
  unitLabel: string,
  priceNote: string,
  group: string,
];

const ROWS: Row[] = [
  [
    'WEBSITE_MAINTENANCE',
    'Website maintenance',
    'MONTHLY',
    999,
    null,
    '',
    '',
    '',
  ],
  [
    'SOCIAL_SETUP',
    'Social account setup or optimization',
    'ONE_TIME',
    5000,
    3000,
    '',
    '',
    '',
  ],
  [
    'GOOGLE_BUSINESS',
    'Google Business Profile assistance',
    'ONE_TIME',
    10000,
    7000,
    '',
    '',
    '',
  ],
  [
    'SEO_INITIAL_5',
    'Initial website SEO (5 pages)',
    'ONE_TIME',
    25000,
    20000,
    '',
    '',
    'initial-seo',
  ],
  [
    'SEO_INITIAL_10',
    'Initial website SEO (10 pages)',
    'ONE_TIME',
    30000,
    null,
    '',
    '',
    'initial-seo',
  ],
  [
    'WEBSITE_DEVELOPMENT',
    'Website development',
    'ONE_TIME',
    null,
    null,
    '',
    '',
    '',
  ],
  [
    'SOCIAL_MANAGEMENT',
    'Social media management',
    'MONTHLY',
    10000,
    7000,
    '',
    '',
    '',
  ],
  [
    'SEO_ONGOING',
    'Ongoing SEO',
    'MONTHLY',
    null,
    null,
    '',
    'Based on discussion',
    '',
  ],
  ['VIDEO_EDITING', 'Video editing', 'PER_UNIT', 1500, null, 'minute', '', ''],
  [
    'VIDEO_PRODUCTION',
    'Video production',
    'PER_UNIT',
    5000,
    null,
    '4-hour session',
    '+ travel expense',
    '',
  ],
];

/** Additive only: a new table, seeded with the launch price list. */
export class ServiceOfferings1740000010000 implements MigrationInterface {
  name = 'ServiceOfferings1740000010000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "service_offerings" (
        "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        "code" varchar(64) NOT NULL UNIQUE,
        "name" varchar(128) NOT NULL,
        "description" varchar(500) NOT NULL DEFAULT '',
        "billing_type" varchar(16) NOT NULL,
        "price" decimal(12,2),
        "offer_price" decimal(12,2),
        "is_free" boolean NOT NULL DEFAULT false,
        "unit_label" varchar(64) NOT NULL DEFAULT '',
        "price_note" varchar(128) NOT NULL DEFAULT '',
        "exclusive_group" varchar(64) NOT NULL DEFAULT '',
        "features" jsonb NOT NULL DEFAULT '[]',
        "is_active" boolean NOT NULL DEFAULT true,
        "sort_order" int NOT NULL DEFAULT 0,
        "created_at" timestamptz NOT NULL DEFAULT now()
      )`);
    for (const [index, row] of ROWS.entries()) {
      await queryRunner.query(
        `INSERT INTO "service_offerings"
           ("code","name","billing_type","price","offer_price","unit_label","price_note","exclusive_group","sort_order")
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)
         ON CONFLICT ("code") DO NOTHING`,
        [...row, (index + 1) * 10],
      );
    }
    // Maintenance takes over the old plan's feature list.
    await queryRunner.query(`
      UPDATE "service_offerings" SET "features" = COALESCE(
        (SELECT "features" FROM "subscription_plans" WHERE "code" = 'PROFESSIONAL'),
        '["All templates","Custom domain","Unlimited chambers","Bilingual content"]')
      WHERE "code" = 'WEBSITE_MAINTENANCE' AND "features" = '[]'`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS "service_offerings"`);
  }
}
