import { Test } from '@nestjs/testing';
import { NotificationType, OrderOrigin } from '@domain/enums';
import {
  OrderCancelledEvent,
  OrderCreatedEvent,
  OrderPaidEvent,
  OrderStatusUpdatedEvent,
  UserRegisteredEvent,
} from '@domain/events';
import { NotifyAdminUseCase } from '@application/use-cases/notifications';
import { AdminNotificationHandler } from '@infrastructure/messaging/admin-notification.handler';

describe('AdminNotificationHandler', () => {
  it('creates Portuguese notifications for registration and order events', async () => {
    const notifyAdmin = { execute: jest.fn().mockResolvedValue(undefined) };
    const module = await Test.createTestingModule({
      providers: [AdminNotificationHandler, { provide: NotifyAdminUseCase, useValue: notifyAdmin }],
    }).compile();
    const handler = module.get(AdminNotificationHandler);

    await handler.onUserRegistered(new UserRegisteredEvent('Maria'));
    await handler.onOrderCreated(new OrderCreatedEvent(36, 19.9, OrderOrigin.WEB));
    await handler.onOrderPaid(new OrderPaidEvent(36));
    await handler.onOrderStatusUpdated(new OrderStatusUpdatedEvent(36, 'enviado'));
    await handler.onOrderCancelled(new OrderCancelledEvent(36));

    expect(notifyAdmin.execute.mock.calls.map(([notification]) => notification)).toEqual([
      {
        title: 'Novo cadastro',
        message: 'Novo cadastro: Maria criou uma conta.',
        type: NotificationType.USER,
      },
      {
        title: 'Novo pedido Suki Doces',
        message: 'Pedido #36 no valor de R$ 19,90 (site).',
        type: NotificationType.SALE,
      },
      {
        title: 'Pagamento confirmado',
        message: 'Pedido #36 pago.',
        type: NotificationType.SALE,
      },
      {
        title: 'Atualização do pedido',
        message: 'Pedido #36 atualizado para: ENVIADO.',
        type: NotificationType.ORDER,
      },
      {
        title: 'Pedido cancelado',
        message: 'Pedido #36 cancelado pelo cliente.',
        type: NotificationType.CANCELLATION,
      },
    ]);
  });
});
