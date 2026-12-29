import { MigrationInterface, QueryRunner } from 'typeorm';

export class AppointmentDesk1740000012000 implements MigrationInterface {
  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE appointment_desk_chambers (
        member_id uuid NOT NULL REFERENCES tenant_members(id) ON DELETE CASCADE,
        chamber_id uuid NOT NULL REFERENCES chambers(id) ON DELETE CASCADE,
        PRIMARY KEY (member_id, chamber_id)
      );
      ALTER TABLE appointments ADD COLUMN visit_kind text
        CHECK (visit_kind IN ('NEW', 'FOLLOW_UP'));
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('ALTER TABLE appointments DROP COLUMN visit_kind; DROP TABLE appointment_desk_chambers;');
  }
}
