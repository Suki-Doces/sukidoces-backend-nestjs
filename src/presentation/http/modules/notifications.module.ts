import { Module } from '@nestjs/common';
import {
  DeleteNotificationUseCase,
  ListNotificationsUseCase,
  MarkAllNotificationsReadUseCase,
  MarkNotificationReadUseCase,
  ResolveAdminNotificationOwnerUseCase,
} from '@application/use-cases/notifications';

import { NotificationsController } from '@presentation/http/controllers';

@Module({
  controllers: [NotificationsController],
  providers: [
    ListNotificationsUseCase,
    MarkNotificationReadUseCase,
    MarkAllNotificationsReadUseCase,
    DeleteNotificationUseCase,
    ResolveAdminNotificationOwnerUseCase,
  ],
})
export class NotificationsModule {}
