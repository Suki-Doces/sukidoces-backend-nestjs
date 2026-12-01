import {
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Put,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import {
  DeleteNotificationUseCase,
  ListNotificationsUseCase,
  MarkAllNotificationsReadUseCase,
  MarkNotificationReadUseCase,
} from '@application/use-cases/notifications';

import { NotificationOwner } from '@domain/repositories';
import { AdminGuard, JwtAuthGuard } from '@presentation/http/guards';

import { successResponse, presentNotification } from '@presentation/http/support';

/**
 * Admin notifications are a shared inbox. They used to be filtered by the logged-in id,
 * but they are created for the first `administradores` row, so any other admin (or an
 * admin that logs in through `usuarios`) never saw them.
 */
const ADMIN_INBOX: NotificationOwner = { adminInbox: true };

@ApiTags('notifications')
@Controller('admin/notificacoes')
@UseGuards(JwtAuthGuard, AdminGuard)
export class NotificationsController {
  constructor(
    private readonly listNotifications: ListNotificationsUseCase,
    private readonly markRead: MarkNotificationReadUseCase,
    private readonly markAllRead: MarkAllNotificationsReadUseCase,
    private readonly deleteNotification: DeleteNotificationUseCase,
  ) {}

  @Get()
  async list(@Query() query: Record<string, string>) {
    const result = await this.listNotifications.execute({
      owner: ADMIN_INBOX,
      page: query.page,
      limit: query.limit,
    });
    return successResponse('Notifications loaded successfully', {
      notifications: result.notifications.map(presentNotification),
      unreadCount: result.unreadCount,
      pagination: result.pagination,
    });
  }

  @Put('read-all')
  async readAll() {
    await this.markAllRead.execute(ADMIN_INBOX);
    return successResponse('All notifications marked as read');
  }

  @Put(':id/read')
  async read(@Param('id', ParseIntPipe) id: number) {
    await this.markRead.execute(ADMIN_INBOX, id);
    return successResponse('Notification marked as read');
  }

  @Delete(':id')
  async remove(@Param('id', ParseIntPipe) id: number) {
    await this.deleteNotification.execute(ADMIN_INBOX, id);
    return successResponse('Notification deleted');
  }
}
