import { MigrationInterface, QueryRunner } from 'typeorm';

export class Phase2to6Schema1740000001000 implements MigrationInterface {
  name = 'Phase2to6Schema1740000001000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // --- Extend doctors ---
    await queryRunner.query(`
      ALTER TABLE "doctors"
        ADD COLUMN IF NOT EXISTS "biography" text,
        ADD COLUMN IF NOT EXISTS "years_experience" integer,
        ADD COLUMN IF NOT EXISTS "photo_url" character varying(512),
        ADD COLUMN IF NOT EXISTS "subspecialty" character varying(255),
        ADD COLUMN IF NOT EXISTS "qualifications" jsonb NOT NULL DEFAULT '[]'::jsonb,
        ADD COLUMN IF NOT EXISTS "languages" jsonb NOT NULL DEFAULT '[]'::jsonb,
        ADD COLUMN IF NOT EXISTS "hospital_affiliations" jsonb NOT NULL DEFAULT '[]'::jsonb,
        ADD COLUMN IF NOT EXISTS "memberships" jsonb NOT NULL DEFAULT '[]'::jsonb,
        ADD COLUMN IF NOT EXISTS "awards" jsonb NOT NULL DEFAULT '[]'::jsonb,
        ADD COLUMN IF NOT EXISTS "social_links" jsonb NOT NULL DEFAULT '{}'::jsonb,
        ADD COLUMN IF NOT EXISTS "profile_completeness" integer NOT NULL DEFAULT 0
    `);

    // --- Enums ---
    await queryRunner.query(`
      DO $$ BEGIN
        CREATE TYPE "websites_status_enum" AS ENUM ('DRAFT', 'PUBLISHED', 'UNPUBLISHED');
      EXCEPTION WHEN duplicate_object THEN NULL; END $$
    `);
    await queryRunner.query(`
      DO $$ BEGIN
        CREATE TYPE "website_domains_type_enum" AS ENUM ('SUBDOMAIN', 'CUSTOM');
      EXCEPTION WHEN duplicate_object THEN NULL; END $$
    `);
    await queryRunner.query(`
      DO $$ BEGIN
        CREATE TYPE "website_domains_status_enum" AS ENUM ('PENDING', 'VERIFIED', 'FAILED', 'REMOVED');
      EXCEPTION WHEN duplicate_object THEN NULL; END $$
    `);
    await queryRunner.query(`
      DO $$ BEGIN
        CREATE TYPE "website_domains_ssl_status_enum" AS ENUM ('NONE', 'PENDING', 'ACTIVE');
      EXCEPTION WHEN duplicate_object THEN NULL; END $$
    `);
    await queryRunner.query(`
      DO $$ BEGIN
        CREATE TYPE "appointments_status_enum" AS ENUM ('REQUESTED', 'ACCEPTED', 'REJECTED', 'CANCELLED', 'COMPLETED', 'RESCHEDULED');
      EXCEPTION WHEN duplicate_object THEN NULL; END $$
    `);
    await queryRunner.query(`
      DO $$ BEGIN
        CREATE TYPE "blog_posts_status_enum" AS ENUM ('DRAFT', 'PUBLISHED', 'SCHEDULED');
      EXCEPTION WHEN duplicate_object THEN NULL; END $$
    `);
    await queryRunner.query(`
      DO $$ BEGIN
        CREATE TYPE "subscriptions_status_enum" AS ENUM ('TRIALING', 'ACTIVE', 'PAST_DUE', 'CANCELLED');
      EXCEPTION WHEN duplicate_object THEN NULL; END $$
    `);
    await queryRunner.query(`
      DO $$ BEGIN
        CREATE TYPE "payments_provider_enum" AS ENUM ('MANUAL', 'BKASH', 'NAGAD', 'CARD');
      EXCEPTION WHEN duplicate_object THEN NULL; END $$
    `);
    await queryRunner.query(`
      DO $$ BEGIN
        CREATE TYPE "payments_status_enum" AS ENUM ('PENDING', 'SUCCESS', 'FAILED', 'REFUNDED');
      EXCEPTION WHEN duplicate_object THEN NULL; END $$
    `);
    await queryRunner.query(`
      DO $$ BEGIN
        CREATE TYPE "invoices_status_enum" AS ENUM ('DRAFT', 'ISSUED', 'PAID', 'VOID');
      EXCEPTION WHEN duplicate_object THEN NULL; END $$
    `);

    // --- Templates ---
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "templates" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "slug" character varying(128) NOT NULL,
        "name" character varying(255) NOT NULL,
        "description" text,
        "specialty_id" uuid,
        "family" character varying(64) NOT NULL,
        "variant" character varying(8) NOT NULL,
        "preview_image_url" character varying(512),
        "theme" jsonb NOT NULL DEFAULT '{}'::jsonb,
        "default_sections" jsonb NOT NULL DEFAULT '[]'::jsonb,
        "default_pages" jsonb NOT NULL DEFAULT '[]'::jsonb,
        "is_published" boolean NOT NULL DEFAULT false,
        "is_featured" boolean NOT NULL DEFAULT false,
        "version" integer NOT NULL DEFAULT 1,
        "archived_at" TIMESTAMPTZ,
        "created_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
        CONSTRAINT "UQ_templates_slug" UNIQUE ("slug"),
        CONSTRAINT "PK_templates" PRIMARY KEY ("id"),
        CONSTRAINT "FK_templates_specialty" FOREIGN KEY ("specialty_id") REFERENCES "specialties"("id") ON DELETE SET NULL
      )
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "template_specialties" (
        "template_id" uuid NOT NULL,
        "specialty_id" uuid NOT NULL,
        CONSTRAINT "PK_template_specialties" PRIMARY KEY ("template_id", "specialty_id"),
        CONSTRAINT "FK_template_specialties_template" FOREIGN KEY ("template_id") REFERENCES "templates"("id") ON DELETE CASCADE,
        CONSTRAINT "FK_template_specialties_specialty" FOREIGN KEY ("specialty_id") REFERENCES "specialties"("id") ON DELETE CASCADE
      )
    `);

    // --- Websites ---
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "websites" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "tenant_id" uuid NOT NULL,
        "doctor_id" uuid NOT NULL,
        "template_id" uuid,
        "name" character varying(255) NOT NULL,
        "subdomain" character varying(128),
        "status" "websites_status_enum" NOT NULL DEFAULT 'DRAFT',
        "theme" jsonb NOT NULL DEFAULT '{}'::jsonb,
        "published_config" jsonb,
        "draft_config" jsonb NOT NULL DEFAULT '{}'::jsonb,
        "published_at" TIMESTAMPTZ,
        "created_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
        "deleted_at" TIMESTAMPTZ,
        CONSTRAINT "UQ_websites_subdomain" UNIQUE ("subdomain"),
        CONSTRAINT "PK_websites" PRIMARY KEY ("id"),
        CONSTRAINT "FK_websites_tenant" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE,
        CONSTRAINT "FK_websites_doctor" FOREIGN KEY ("doctor_id") REFERENCES "doctors"("id") ON DELETE CASCADE,
        CONSTRAINT "FK_websites_template" FOREIGN KEY ("template_id") REFERENCES "templates"("id") ON DELETE SET NULL
      )
    `);
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "IDX_websites_tenant_id" ON "websites" ("tenant_id")`,
    );
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "IDX_websites_doctor_id" ON "websites" ("doctor_id")`,
    );

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "website_domains" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "website_id" uuid NOT NULL,
        "tenant_id" uuid NOT NULL,
        "hostname" character varying(255) NOT NULL,
        "type" "website_domains_type_enum" NOT NULL,
        "status" "website_domains_status_enum" NOT NULL DEFAULT 'PENDING',
        "is_primary" boolean NOT NULL DEFAULT false,
        "verification_token" character varying(128),
        "verified_at" TIMESTAMPTZ,
        "ssl_status" "website_domains_ssl_status_enum" NOT NULL DEFAULT 'NONE',
        "created_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
        CONSTRAINT "UQ_website_domains_hostname" UNIQUE ("hostname"),
        CONSTRAINT "PK_website_domains" PRIMARY KEY ("id"),
        CONSTRAINT "FK_website_domains_website" FOREIGN KEY ("website_id") REFERENCES "websites"("id") ON DELETE CASCADE
      )
    `);
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "IDX_website_domains_tenant_id" ON "website_domains" ("tenant_id")`,
    );

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "website_pages" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "website_id" uuid NOT NULL,
        "title" character varying(255) NOT NULL,
        "slug" character varying(128) NOT NULL,
        "path" character varying(255) NOT NULL,
        "is_home" boolean NOT NULL DEFAULT false,
        "is_published" boolean NOT NULL DEFAULT true,
        "show_in_nav" boolean NOT NULL DEFAULT true,
        "nav_order" integer NOT NULL DEFAULT 0,
        "seo_title" character varying(255),
        "seo_description" text,
        "og_image" character varying(512),
        "featured_image_url" character varying(512),
        "created_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
        "deleted_at" TIMESTAMPTZ,
        CONSTRAINT "UQ_website_pages_website_slug" UNIQUE ("website_id", "slug"),
        CONSTRAINT "PK_website_pages" PRIMARY KEY ("id"),
        CONSTRAINT "FK_website_pages_website" FOREIGN KEY ("website_id") REFERENCES "websites"("id") ON DELETE CASCADE
      )
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "website_sections" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "website_id" uuid NOT NULL,
        "page_id" uuid,
        "type" character varying(64) NOT NULL,
        "section_key" character varying(128) NOT NULL,
        "enabled" boolean NOT NULL DEFAULT true,
        "sort_order" integer NOT NULL DEFAULT 0,
        "data" jsonb NOT NULL DEFAULT '{}'::jsonb,
        "created_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
        CONSTRAINT "PK_website_sections" PRIMARY KEY ("id"),
        CONSTRAINT "FK_website_sections_website" FOREIGN KEY ("website_id") REFERENCES "websites"("id") ON DELETE CASCADE,
        CONSTRAINT "FK_website_sections_page" FOREIGN KEY ("page_id") REFERENCES "website_pages"("id") ON DELETE CASCADE
      )
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "website_navigation" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "website_id" uuid NOT NULL,
        "label" character varying(128) NOT NULL,
        "href" character varying(512) NOT NULL,
        "page_id" uuid,
        "parent_id" uuid,
        "sort_order" integer NOT NULL DEFAULT 0,
        "is_external" boolean NOT NULL DEFAULT false,
        "is_visible" boolean NOT NULL DEFAULT true,
        CONSTRAINT "PK_website_navigation" PRIMARY KEY ("id"),
        CONSTRAINT "FK_website_navigation_website" FOREIGN KEY ("website_id") REFERENCES "websites"("id") ON DELETE CASCADE,
        CONSTRAINT "FK_website_navigation_page" FOREIGN KEY ("page_id") REFERENCES "website_pages"("id") ON DELETE SET NULL,
        CONSTRAINT "FK_website_navigation_parent" FOREIGN KEY ("parent_id") REFERENCES "website_navigation"("id") ON DELETE SET NULL
      )
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "website_revisions" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "website_id" uuid NOT NULL,
        "label" character varying(255) NOT NULL,
        "config" jsonb NOT NULL,
        "created_by_user_id" uuid,
        "created_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
        CONSTRAINT "PK_website_revisions" PRIMARY KEY ("id"),
        CONSTRAINT "FK_website_revisions_website" FOREIGN KEY ("website_id") REFERENCES "websites"("id") ON DELETE CASCADE,
        CONSTRAINT "FK_website_revisions_user" FOREIGN KEY ("created_by_user_id") REFERENCES "users"("id") ON DELETE SET NULL
      )
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "website_settings" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "website_id" uuid NOT NULL,
        "whatsapp_number" character varying(50),
        "phone" character varying(50),
        "email" character varying(255),
        "show_branding" boolean NOT NULL DEFAULT true,
        "locale" character varying(16) NOT NULL DEFAULT 'en',
        "bilingual_enabled" boolean NOT NULL DEFAULT false,
        "custom_css" text,
        "analytics" jsonb,
        CONSTRAINT "UQ_website_settings_website_id" UNIQUE ("website_id"),
        CONSTRAINT "PK_website_settings" PRIMARY KEY ("id"),
        CONSTRAINT "FK_website_settings_website" FOREIGN KEY ("website_id") REFERENCES "websites"("id") ON DELETE CASCADE
      )
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "media_assets" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "tenant_id" uuid NOT NULL,
        "website_id" uuid,
        "url" character varying(1024) NOT NULL,
        "key" character varying(512) NOT NULL,
        "mime_type" character varying(128) NOT NULL,
        "size" integer NOT NULL,
        "alt" character varying(255),
        "created_by_user_id" uuid NOT NULL,
        "created_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
        CONSTRAINT "PK_media_assets" PRIMARY KEY ("id"),
        CONSTRAINT "FK_media_assets_tenant" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE,
        CONSTRAINT "FK_media_assets_website" FOREIGN KEY ("website_id") REFERENCES "websites"("id") ON DELETE SET NULL,
        CONSTRAINT "FK_media_assets_user" FOREIGN KEY ("created_by_user_id") REFERENCES "users"("id") ON DELETE CASCADE
      )
    `);

    // --- Medical content ---
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "doctor_services" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "doctor_id" uuid NOT NULL,
        "tenant_id" uuid NOT NULL,
        "title" character varying(255) NOT NULL,
        "description" text,
        "price" numeric(12,2),
        "sort_order" integer NOT NULL DEFAULT 0,
        "is_active" boolean NOT NULL DEFAULT true,
        CONSTRAINT "PK_doctor_services" PRIMARY KEY ("id"),
        CONSTRAINT "FK_doctor_services_doctor" FOREIGN KEY ("doctor_id") REFERENCES "doctors"("id") ON DELETE CASCADE,
        CONSTRAINT "FK_doctor_services_tenant" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE
      )
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "chambers" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "doctor_id" uuid NOT NULL,
        "tenant_id" uuid NOT NULL,
        "name" character varying(255) NOT NULL,
        "hospital_name" character varying(255) NOT NULL,
        "address" text NOT NULL,
        "city" character varying(128) NOT NULL,
        "maps_url" character varying(512),
        "phone" character varying(50) NOT NULL,
        "consultation_fee" numeric(12,2),
        "appointment_duration_minutes" integer NOT NULL DEFAULT 30,
        "is_active" boolean NOT NULL DEFAULT true,
        "created_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
        CONSTRAINT "PK_chambers" PRIMARY KEY ("id"),
        CONSTRAINT "FK_chambers_doctor" FOREIGN KEY ("doctor_id") REFERENCES "doctors"("id") ON DELETE CASCADE,
        CONSTRAINT "FK_chambers_tenant" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE
      )
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "chamber_schedules" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "chamber_id" uuid NOT NULL,
        "day_of_week" smallint NOT NULL,
        "open_time" TIME NOT NULL,
        "close_time" TIME NOT NULL,
        "is_closed" boolean NOT NULL DEFAULT false,
        CONSTRAINT "PK_chamber_schedules" PRIMARY KEY ("id"),
        CONSTRAINT "FK_chamber_schedules_chamber" FOREIGN KEY ("chamber_id") REFERENCES "chambers"("id") ON DELETE CASCADE,
        CONSTRAINT "CHK_chamber_schedules_dow" CHECK ("day_of_week" >= 0 AND "day_of_week" <= 6)
      )
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "testimonials" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "doctor_id" uuid NOT NULL,
        "tenant_id" uuid NOT NULL,
        "patient_name" character varying(255) NOT NULL,
        "content" text NOT NULL,
        "rating" smallint,
        "is_published" boolean NOT NULL DEFAULT false,
        "consent_confirmed" boolean NOT NULL DEFAULT false,
        "sort_order" integer NOT NULL DEFAULT 0,
        CONSTRAINT "PK_testimonials" PRIMARY KEY ("id"),
        CONSTRAINT "FK_testimonials_doctor" FOREIGN KEY ("doctor_id") REFERENCES "doctors"("id") ON DELETE CASCADE,
        CONSTRAINT "FK_testimonials_tenant" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE
      )
    `);

    // --- Appointments ---
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "appointments" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "tenant_id" uuid NOT NULL,
        "website_id" uuid,
        "doctor_id" uuid NOT NULL,
        "chamber_id" uuid NOT NULL,
        "patient_name" character varying(255) NOT NULL,
        "patient_phone" character varying(50) NOT NULL,
        "patient_email" character varying(255),
        "scheduled_date" date NOT NULL,
        "start_time" TIME NOT NULL,
        "end_time" TIME NOT NULL,
        "status" "appointments_status_enum" NOT NULL DEFAULT 'REQUESTED',
        "notes" text,
        "created_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
        CONSTRAINT "PK_appointments" PRIMARY KEY ("id"),
        CONSTRAINT "FK_appointments_tenant" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE,
        CONSTRAINT "FK_appointments_website" FOREIGN KEY ("website_id") REFERENCES "websites"("id") ON DELETE SET NULL,
        CONSTRAINT "FK_appointments_doctor" FOREIGN KEY ("doctor_id") REFERENCES "doctors"("id") ON DELETE CASCADE,
        CONSTRAINT "FK_appointments_chamber" FOREIGN KEY ("chamber_id") REFERENCES "chambers"("id") ON DELETE CASCADE
      )
    `);
    await queryRunner.query(`
      CREATE UNIQUE INDEX IF NOT EXISTS "UQ_appointments_chamber_slot_active"
      ON "appointments" ("chamber_id", "scheduled_date", "start_time")
      WHERE "status" NOT IN ('CANCELLED', 'REJECTED')
    `);
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "IDX_appointments_tenant_id" ON "appointments" ("tenant_id")`,
    );
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "IDX_appointments_doctor_id" ON "appointments" ("doctor_id")`,
    );

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "appointment_status_history" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "appointment_id" uuid NOT NULL,
        "from_status" "appointments_status_enum",
        "to_status" "appointments_status_enum" NOT NULL,
        "changed_by_user_id" uuid,
        "note" text,
        "created_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
        CONSTRAINT "PK_appointment_status_history" PRIMARY KEY ("id"),
        CONSTRAINT "FK_appointment_status_history_appointment" FOREIGN KEY ("appointment_id") REFERENCES "appointments"("id") ON DELETE CASCADE,
        CONSTRAINT "FK_appointment_status_history_user" FOREIGN KEY ("changed_by_user_id") REFERENCES "users"("id") ON DELETE SET NULL
      )
    `);

    // --- Blog ---
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "blog_categories" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "tenant_id" uuid NOT NULL,
        "website_id" uuid NOT NULL,
        "name" character varying(255) NOT NULL,
        "slug" character varying(128) NOT NULL,
        CONSTRAINT "UQ_blog_categories_website_slug" UNIQUE ("website_id", "slug"),
        CONSTRAINT "PK_blog_categories" PRIMARY KEY ("id"),
        CONSTRAINT "FK_blog_categories_tenant" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE,
        CONSTRAINT "FK_blog_categories_website" FOREIGN KEY ("website_id") REFERENCES "websites"("id") ON DELETE CASCADE
      )
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "blog_posts" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "tenant_id" uuid NOT NULL,
        "website_id" uuid NOT NULL,
        "author_user_id" uuid NOT NULL,
        "category_id" uuid,
        "title" character varying(255) NOT NULL,
        "slug" character varying(128) NOT NULL,
        "excerpt" text,
        "content" text NOT NULL,
        "featured_image_url" character varying(512),
        "status" "blog_posts_status_enum" NOT NULL DEFAULT 'DRAFT',
        "published_at" TIMESTAMPTZ,
        "scheduled_for" TIMESTAMPTZ,
        "seo_title" character varying(255),
        "seo_description" text,
        "tags" jsonb NOT NULL DEFAULT '[]'::jsonb,
        "created_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
        "deleted_at" TIMESTAMPTZ,
        CONSTRAINT "UQ_blog_posts_website_slug" UNIQUE ("website_id", "slug"),
        CONSTRAINT "PK_blog_posts" PRIMARY KEY ("id"),
        CONSTRAINT "FK_blog_posts_tenant" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE,
        CONSTRAINT "FK_blog_posts_website" FOREIGN KEY ("website_id") REFERENCES "websites"("id") ON DELETE CASCADE,
        CONSTRAINT "FK_blog_posts_author" FOREIGN KEY ("author_user_id") REFERENCES "users"("id") ON DELETE CASCADE,
        CONSTRAINT "FK_blog_posts_category" FOREIGN KEY ("category_id") REFERENCES "blog_categories"("id") ON DELETE SET NULL
      )
    `);

    // --- Billing ---
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "subscription_plans" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "code" character varying(64) NOT NULL,
        "name" character varying(128) NOT NULL,
        "price_monthly" numeric(12,2) NOT NULL,
        "price_yearly" numeric(12,2) NOT NULL,
        "currency" character varying(8) NOT NULL DEFAULT 'BDT',
        "features" jsonb NOT NULL DEFAULT '[]'::jsonb,
        "limits" jsonb NOT NULL DEFAULT '{}'::jsonb,
        "is_active" boolean NOT NULL DEFAULT true,
        CONSTRAINT "UQ_subscription_plans_code" UNIQUE ("code"),
        CONSTRAINT "PK_subscription_plans" PRIMARY KEY ("id")
      )
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "subscriptions" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "tenant_id" uuid NOT NULL,
        "plan_id" uuid NOT NULL,
        "status" "subscriptions_status_enum" NOT NULL DEFAULT 'TRIALING',
        "current_period_start" TIMESTAMPTZ NOT NULL,
        "current_period_end" TIMESTAMPTZ NOT NULL,
        "cancel_at" TIMESTAMPTZ,
        CONSTRAINT "PK_subscriptions" PRIMARY KEY ("id"),
        CONSTRAINT "FK_subscriptions_tenant" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE,
        CONSTRAINT "FK_subscriptions_plan" FOREIGN KEY ("plan_id") REFERENCES "subscription_plans"("id") ON DELETE RESTRICT
      )
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "payments" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "tenant_id" uuid NOT NULL,
        "subscription_id" uuid,
        "amount" numeric(12,2) NOT NULL,
        "currency" character varying(8) NOT NULL DEFAULT 'BDT',
        "provider" "payments_provider_enum" NOT NULL,
        "status" "payments_status_enum" NOT NULL DEFAULT 'PENDING',
        "external_id" character varying(255),
        "metadata" jsonb,
        "created_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
        CONSTRAINT "PK_payments" PRIMARY KEY ("id"),
        CONSTRAINT "FK_payments_tenant" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE,
        CONSTRAINT "FK_payments_subscription" FOREIGN KEY ("subscription_id") REFERENCES "subscriptions"("id") ON DELETE SET NULL
      )
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "invoices" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "tenant_id" uuid NOT NULL,
        "payment_id" uuid,
        "number" character varying(64) NOT NULL,
        "amount" numeric(12,2) NOT NULL,
        "currency" character varying(8) NOT NULL DEFAULT 'BDT',
        "status" "invoices_status_enum" NOT NULL DEFAULT 'DRAFT',
        "pdf_url" character varying(512),
        "created_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
        CONSTRAINT "UQ_invoices_number" UNIQUE ("number"),
        CONSTRAINT "PK_invoices" PRIMARY KEY ("id"),
        CONSTRAINT "FK_invoices_tenant" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE,
        CONSTRAINT "FK_invoices_payment" FOREIGN KEY ("payment_id") REFERENCES "payments"("id") ON DELETE SET NULL
      )
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "coupons" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "code" character varying(64) NOT NULL,
        "percent_off" numeric(5,2),
        "amount_off" numeric(12,2),
        "valid_until" TIMESTAMPTZ,
        "is_active" boolean NOT NULL DEFAULT true,
        CONSTRAINT "UQ_coupons_code" UNIQUE ("code"),
        CONSTRAINT "PK_coupons" PRIMARY KEY ("id")
      )
    `);

    // --- Analytics ---
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "website_analytics_daily" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "website_id" uuid NOT NULL,
        "date" date NOT NULL,
        "visitors" integer NOT NULL DEFAULT 0,
        "page_views" integer NOT NULL DEFAULT 0,
        "appointment_requests" integer NOT NULL DEFAULT 0,
        CONSTRAINT "UQ_website_analytics_daily_website_date" UNIQUE ("website_id", "date"),
        CONSTRAINT "PK_website_analytics_daily" PRIMARY KEY ("id"),
        CONSTRAINT "FK_website_analytics_daily_website" FOREIGN KEY ("website_id") REFERENCES "websites"("id") ON DELETE CASCADE
      )
    `);

    // --- Inquiries (contact form) ---
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "inquiries" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "tenant_id" uuid NOT NULL,
        "website_id" uuid NOT NULL,
        "name" character varying(255) NOT NULL,
        "email" character varying(255),
        "phone" character varying(50),
        "message" text NOT NULL,
        "created_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
        CONSTRAINT "PK_inquiries" PRIMARY KEY ("id"),
        CONSTRAINT "FK_inquiries_tenant" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE,
        CONSTRAINT "FK_inquiries_website" FOREIGN KEY ("website_id") REFERENCES "websites"("id") ON DELETE CASCADE
      )
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS "inquiries"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "website_analytics_daily"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "coupons"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "invoices"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "payments"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "subscriptions"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "subscription_plans"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "blog_posts"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "blog_categories"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "appointment_status_history"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "UQ_appointments_chamber_slot_active"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "appointments"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "testimonials"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "chamber_schedules"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "chambers"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "doctor_services"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "media_assets"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "website_settings"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "website_revisions"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "website_navigation"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "website_sections"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "website_pages"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "website_domains"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "websites"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "template_specialties"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "templates"`);

    await queryRunner.query(`DROP TYPE IF EXISTS "invoices_status_enum"`);
    await queryRunner.query(`DROP TYPE IF EXISTS "payments_status_enum"`);
    await queryRunner.query(`DROP TYPE IF EXISTS "payments_provider_enum"`);
    await queryRunner.query(`DROP TYPE IF EXISTS "subscriptions_status_enum"`);
    await queryRunner.query(`DROP TYPE IF EXISTS "blog_posts_status_enum"`);
    await queryRunner.query(`DROP TYPE IF EXISTS "appointments_status_enum"`);
    await queryRunner.query(`DROP TYPE IF EXISTS "website_domains_ssl_status_enum"`);
    await queryRunner.query(`DROP TYPE IF EXISTS "website_domains_status_enum"`);
    await queryRunner.query(`DROP TYPE IF EXISTS "website_domains_type_enum"`);
    await queryRunner.query(`DROP TYPE IF EXISTS "websites_status_enum"`);

    await queryRunner.query(`
      ALTER TABLE "doctors"
        DROP COLUMN IF EXISTS "biography",
        DROP COLUMN IF EXISTS "years_experience",
        DROP COLUMN IF EXISTS "photo_url",
        DROP COLUMN IF EXISTS "subspecialty",
        DROP COLUMN IF EXISTS "qualifications",
        DROP COLUMN IF EXISTS "languages",
        DROP COLUMN IF EXISTS "hospital_affiliations",
        DROP COLUMN IF EXISTS "memberships",
        DROP COLUMN IF EXISTS "awards",
        DROP COLUMN IF EXISTS "social_links",
        DROP COLUMN IF EXISTS "profile_completeness"
    `);
  }
}
