import { QueryRunner, Table, TableColumn } from 'typeorm';
import { AllowAdminNotificationsWithoutUser1760000005000 } from '../src/infrastructure/persistence/migrations/1760000005000-AllowAdminNotificationsWithoutUser';

describe('AllowAdminNotificationsWithoutUser1760000005000', () => {
  it('makes the legacy user column nullable without changing its other settings', async () => {
    const userId = new TableColumn({
      name: 'id_usuario',
      type: 'int',
      isNullable: false,
    });
    const queryRunner = {
      getTable: jest.fn().mockResolvedValue(new Table({ name: 'notificacoes', columns: [userId] })),
      changeColumn: jest.fn().mockResolvedValue(undefined),
    } as unknown as QueryRunner;

    await new AllowAdminNotificationsWithoutUser1760000005000().up(queryRunner);

    expect(queryRunner.changeColumn).toHaveBeenCalledWith(
      'notificacoes',
      userId,
      expect.objectContaining({
        name: 'id_usuario',
        type: 'int',
        isNullable: true,
      }),
    );
  });

  it('does not alter a nullable user column', async () => {
    const userId = new TableColumn({
      name: 'id_usuario',
      type: 'int',
      isNullable: true,
    });
    const queryRunner = {
      getTable: jest.fn().mockResolvedValue(new Table({ name: 'notificacoes', columns: [userId] })),
      changeColumn: jest.fn().mockResolvedValue(undefined),
    } as unknown as QueryRunner;

    await new AllowAdminNotificationsWithoutUser1760000005000().up(queryRunner);

    expect(queryRunner.changeColumn).not.toHaveBeenCalled();
  });
});
