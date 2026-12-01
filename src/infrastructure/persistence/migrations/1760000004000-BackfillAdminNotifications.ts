import { MigrationInterface, QueryRunner } from 'typeorm';

export class BackfillAdminNotifications1760000004000 implements MigrationInterface {
  name = 'BackfillAdminNotifications1760000004000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    const hasNotifications = await queryRunner.hasTable('notificacoes');
    const hasAdmins = await queryRunner.hasTable('administradores');
    if (!hasNotifications || !hasAdmins) return;

    const admins = (await queryRunner.query(
      'SELECT `id_admin` FROM `administradores` ORDER BY `id_admin` ASC LIMIT 1',
    )) as Array<{ id_admin: number }>;

    if (admins.length === 0) return;

    await queryRunner.query(
      'UPDATE `notificacoes` SET `id_admin` = ? WHERE `id_admin` IS NULL',
      [admins[0].id_admin],
    );
  }

  public async down(): Promise<void> {
    // Compatibility migration: preserves ownership of existing notifications.
  }
}
