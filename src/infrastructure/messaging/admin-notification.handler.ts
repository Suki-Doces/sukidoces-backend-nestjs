import { Injectable } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import { NotifyAdminUseCase } from '@application/use-cases/notifications';
import { NotificationType, OrderOrigin } from '@domain/enums';
import {
  DomainEventNames,
  OrderCancelledEvent,
  OrderCreatedEvent,
  OrderPaidEvent,
  OrderStatusUpdatedEvent,
  ProductOutOfStockEvent,
  UserRegisteredEvent,
} from '@domain/events';

const ORIGIN_LABELS: Record<string, string> = {
  [OrderOrigin.WEB]: ' (site)',
  [OrderOrigin.MOBILE]: ' (aplicativo móvel)',
};

/** Turns domain events into in-app notifications for the administrator. */
@Injectable()
export class AdminNotificationHandler {
  constructor(private readonly notifyAdmin: NotifyAdminUseCase) {}

  @OnEvent(DomainEventNames.USER_REGISTERED)
  onUserRegistered(event: UserRegisteredEvent) {
    return this.notifyAdmin.execute({
      title: 'Novo cadastro',
      message: `Novo cadastro: ${event.userName} criou uma conta.`,
      type: NotificationType.USER,
    });
  }

  @OnEvent(DomainEventNames.ORDER_CREATED)
  onOrderCreated(event: OrderCreatedEvent) {
    return this.notifyAdmin.execute({
      title: 'Novo pedido Suki Doces',
      message: `Pedido #${event.orderId} no valor de R$ ${event.totalAmount.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}${ORIGIN_LABELS[event.origin ?? ''] ?? ''}.`,
      type: NotificationType.SALE,
    });
  }

  @OnEvent(DomainEventNames.ORDER_PAID)
  onOrderPaid(event: OrderPaidEvent) {
    return this.notifyAdmin.execute({
      title: 'Pagamento confirmado',
      message: `Pedido #${event.orderId} pago.`,
      type: NotificationType.SALE,
    });
  }

  @OnEvent(DomainEventNames.ORDER_STATUS_UPDATED)
  onOrderStatusUpdated(event: OrderStatusUpdatedEvent) {
    return this.notifyAdmin.execute({
      title: 'Atualização do pedido',
      message: `Pedido #${event.orderId} atualizado para: ${event.newStatus.toUpperCase()}.`,
      type: NotificationType.ORDER,
    });
  }

  @OnEvent(DomainEventNames.ORDER_CANCELLED)
  onOrderCancelled(event: OrderCancelledEvent) {
    return this.notifyAdmin.execute({
      title: 'Pedido cancelado',
      message: `Pedido #${event.orderId} cancelado pelo cliente.`,
      type: NotificationType.CANCELLATION,
    });
  }

  @OnEvent(DomainEventNames.PRODUCT_OUT_OF_STOCK)
  onProductOutOfStock(event: ProductOutOfStockEvent) {
    return this.notifyAdmin.execute({
      title: 'Estoque esgotado',
      message: `O produto "${event.productName}" ficou sem estoque.`,
      type: NotificationType.STOCK,
    });
  }
}
