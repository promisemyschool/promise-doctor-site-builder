import { MigrationInterface, QueryRunner } from 'typeorm';

export class AppointmentQueue1740000011000 implements MigrationInterface {
  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE appointment_queue (
        appointment_id uuid NOT NULL REFERENCES appointments(id) ON DELETE CASCADE,
        chamber_id uuid NOT NULL REFERENCES chambers(id) ON DELETE CASCADE,
        day date NOT NULL,
        serial integer NOT NULL CHECK (serial > 0),
        state text NOT NULL CHECK (state IN ('WAITING','WITH_DOCTOR','SEEN','ABSENT')),
        PRIMARY KEY (appointment_id, chamber_id, day),
        UNIQUE (chamber_id, day, serial)
      );
      CREATE TABLE appointment_queue_events (
        id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
        appointment_id uuid NOT NULL,
        chamber_id uuid NOT NULL,
        day date NOT NULL,
        state text NOT NULL,
        actor_id uuid REFERENCES users(id) ON DELETE SET NULL,
        created_at timestamptz NOT NULL DEFAULT now(),
        FOREIGN KEY (appointment_id, chamber_id, day)
          REFERENCES appointment_queue(appointment_id, chamber_id, day) ON DELETE CASCADE
      );
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('DROP TABLE appointment_queue_events; DROP TABLE appointment_queue;');
  }
}
