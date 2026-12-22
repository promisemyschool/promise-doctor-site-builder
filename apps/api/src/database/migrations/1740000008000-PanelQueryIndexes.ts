import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Indexes for the doctor panel's tenant-scoped lookups. Chambers, schedules,
 * services and doctors were filtered by tenant/chamber id with no index.
 */
export class PanelQueryIndexes1740000008000 implements MigrationInterface {
  name = 'PanelQueryIndexes1740000008000';

  private readonly indexes: Array<[string, string, string]> = [
    ['IDX_chambers_tenant_id', 'chambers', 'tenant_id'],
    ['IDX_chambers_doctor_id', 'chambers', 'doctor_id'],
    ['IDX_chamber_schedules_chamber_id', 'chamber_schedules', 'chamber_id'],
    ['IDX_doctor_services_tenant_id', 'doctor_services', 'tenant_id'],
    ['IDX_doctors_tenant_id', 'doctors', 'tenant_id'],
    ['IDX_tenant_members_tenant_id', 'tenant_members', 'tenant_id'],
  ];

  public async up(queryRunner: QueryRunner): Promise<void> {
    for (const [name, table, column] of this.indexes) {
      await queryRunner.query(
        `CREATE INDEX IF NOT EXISTS "${name}" ON "${table}" ("${column}")`,
      );
    }
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "IDX_appointments_tenant_date" ON "appointments" ("tenant_id", "scheduled_date")`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_appointments_tenant_date"`);
    for (const [name] of this.indexes) {
      await queryRunner.query(`DROP INDEX IF EXISTS "${name}"`);
    }
  }
}
