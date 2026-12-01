import { Injectable } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import { NotifyAdminUseCase } from '@application/use-cases/notifications';
import { NotificationType, OrderOrigin } from '@domain/enums';
import {
  ContactMessageCreatedEvent,
  DomainEventNames,
  OrderCancelledEvent,
  OrderCreatedEvent,
  OrderPaidEvent,
  OrderStatusUpdatedEvent,
  UserRegisteredEvent,
} from '@domain/events';

const ORIGIN_LABELS: Record<string, string> = {
  [OrderOrigin.WEB]: ' (website)',
  [OrderOrigin.MOBILE]: ' (mobile app)',
};

/** Turns domain events into in-app notifications for the administrator. */
@Injectable()
export class AdminNotificationHandler {
  constructor(private readonly notifyAdmin: NotifyAdminUseCase) {}

  @OnEvent(DomainEventNames.USER_REGISTERED)
  onUserRegistered(event: UserRegisteredEvent) {
    return this.notifyAdmin.execute({
      title: 'New Registration!',
      message: `New registration! ${event.userName} created an account.`,
      type: NotificationType.USER,
    });
  }

  @OnEvent(DomainEventNames.ORDER_CREATED)
  onOrderCreated(event: OrderCreatedEvent) {
    return this.notifyAdmin.execute({
      title: 'New Suki Doces Order!',
      message: `Order #${event.orderId} of R$ ${event.totalAmount.toFixed(2)}${ORIGIN_LABELS[event.origin ?? ''] ?? ''}.`,
      type: NotificationType.SALE,
    });
  }

  @OnEvent(DomainEventNames.ORDER_PAID)
  onOrderPaid(event: OrderPaidEvent) {
    return this.notifyAdmin.execute({
      title: 'Payment Confirmed!',
      message: `Order #${event.orderId} paid.`,
      type: NotificationType.SALE,
    });
  }

  @OnEvent(DomainEventNames.ORDER_STATUS_UPDATED)
  onOrderStatusUpdated(event: OrderStatusUpdatedEvent) {
    return this.notifyAdmin.execute({
      title: 'Status Update!',
      message: `Order #${event.orderId} was updated to: ${event.newStatus.toUpperCase()}.`,
      type: NotificationType.ORDER,
    });
  }

  @OnEvent(DomainEventNames.ORDER_CANCELLED)
  onOrderCancelled(event: OrderCancelledEvent) {
    return this.notifyAdmin.execute({
      title: 'Order Cancelled',
      message: `Order #${event.orderId} was cancelled by the customer.`,
      type: NotificationType.CANCELLATION,
    });
  }

  @OnEvent(DomainEventNames.CONTACT_CREATED)
  onContactCreated(event: ContactMessageCreatedEvent) {
    return this.notifyAdmin.execute({
      title: 'Nova mensagem de contato',
      message: `${event.senderName} enviou uma mensagem: "${event.subject}".`,
      type: NotificationType.CONTACT,
    });
  }
}
