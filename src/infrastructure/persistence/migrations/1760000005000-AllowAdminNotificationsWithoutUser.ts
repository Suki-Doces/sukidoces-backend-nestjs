import { MigrationInterface, QueryRunner } from 'typeorm';

export class AllowAdminNotificationsWithoutUser1760000005000 implements MigrationInterface {
  name = 'AllowAdminNotificationsWithoutUser1760000005000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    const notifications = await queryRunner.getTable('notificacoes');
    const userId = notifications?.findColumnByName('id_usuario');

    if (!userId) {
      throw new Error('Cannot migrate notifications; column id_usuario was not found');
    }

    if (userId.isNullable) return;

    const nullableUserId = userId.clone();
    nullableUserId.isNullable = true;
    await queryRunner.changeColumn('notificacoes', userId, nullableUserId);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    const notifications = await queryRunner.getTable('notificacoes');
    const userId = notifications?.findColumnByName('id_usuario');
    if (!userId || !userId.isNullable) return;

    const [{ total }] = (await queryRunner.query(
      'SELECT COUNT(*) AS total FROM `notificacoes` WHERE `id_usuario` IS NULL',
    )) as Array<{ total: number | string }>;

    if (Number(total) > 0) {
      throw new Error(
        'Cannot make notificacoes.id_usuario required while admin notifications exist',
      );
    }

    const requiredUserId = userId.clone();
    requiredUserId.isNullable = false;
    await queryRunner.changeColumn('notificacoes', userId, requiredUserId);
  }
}
