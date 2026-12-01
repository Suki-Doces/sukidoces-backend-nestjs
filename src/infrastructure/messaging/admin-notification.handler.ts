import { Injectable } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import { NotifyAdminUseCase } from '@application/use-cases/notifications';
import { NotificationType, OrderOrigin } from '@domain/enums';
import {
  ContactMessageReceivedEvent,
  DomainEventNames,
  OrderCancelledEvent,
  OrderCreatedEvent,
  OrderPaidEvent,
  OrderStatusUpdatedEvent,
  UserRegisteredEvent,
} from '@domain/events';

const ORIGIN_LABELS: Record<string, string> = {
  [OrderOrigin.WEB]: ' (site)',
  [OrderOrigin.MOBILE]: ' (app)',
};

/** Turns domain events into in-app notifications for the administrator (texts shown in the pt-BR admin panel). */
@Injectable()
export class AdminNotificationHandler {
  constructor(private readonly notifyAdmin: NotifyAdminUseCase) {}

  @OnEvent(DomainEventNames.USER_REGISTERED)
  onUserRegistered(event: UserRegisteredEvent) {
    return this.notifyAdmin.execute({
      title: 'Novo cliente',
      message: `${event.userName} criou uma conta.`,
      type: NotificationType.USER,
    });
  }

  @OnEvent(DomainEventNames.ORDER_CREATED)
  onOrderCreated(event: OrderCreatedEvent) {
    return this.notifyAdmin.execute({
      title: 'Novo pedido recebido',
      message: `Pedido #${event.orderId} de R$ ${event.totalAmount.toFixed(2).replace('.', ',')}${ORIGIN_LABELS[event.origin ?? ''] ?? ''}.`,
      type: NotificationType.SALE,
    });
  }

  @OnEvent(DomainEventNames.ORDER_PAID)
  onOrderPaid(event: OrderPaidEvent) {
    return this.notifyAdmin.execute({
      title: 'Pagamento confirmado',
      message: `Pedido #${event.orderId} foi pago.`,
      type: NotificationType.SALE,
    });
  }

  @OnEvent(DomainEventNames.ORDER_STATUS_UPDATED)
  onOrderStatusUpdated(event: OrderStatusUpdatedEvent) {
    return this.notifyAdmin.execute({
      title: 'Status do pedido atualizado',
      message: `Pedido #${event.orderId} foi atualizado para: ${event.newStatus.toUpperCase()}.`,
      type: NotificationType.ORDER,
    });
  }

  @OnEvent(DomainEventNames.ORDER_CANCELLED)
  onOrderCancelled(event: OrderCancelledEvent) {
    return this.notifyAdmin.execute({
      title: 'Pedido cancelado',
      message: `Pedido #${event.orderId} foi cancelado pelo cliente.`,
      type: NotificationType.CANCELLATION,
    });
  }

  @OnEvent(DomainEventNames.CONTACT_MESSAGE_RECEIVED)
  onContactMessageReceived(event: ContactMessageReceivedEvent) {
    return this.notifyAdmin.execute({
      title: 'Nova mensagem de contato',
      message: `${event.senderName} enviou uma mensagem: "${event.subject}".`,
      type: NotificationType.CONTACT,
    });
  }
}
