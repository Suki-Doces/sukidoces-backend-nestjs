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
import { TokenClaims } from '@application/ports';
import {
  DeleteNotificationUseCase,
  ListNotificationsUseCase,
  MarkAllNotificationsReadUseCase,
  MarkNotificationReadUseCase,
  ResolveAdminNotificationOwnerUseCase,
} from '@application/use-cases/notifications';

import { CurrentUser } from '@presentation/http/decorators';
import { AdminGuard, JwtAuthGuard } from '@presentation/http/guards';

import { successResponse, presentNotification } from '@presentation/http/support';

@ApiTags('notifications')
@Controller('admin/notificacoes')
@UseGuards(JwtAuthGuard, AdminGuard)
export class NotificationsController {
  constructor(
    private readonly listNotifications: ListNotificationsUseCase,
    private readonly markRead: MarkNotificationReadUseCase,
    private readonly markAllRead: MarkAllNotificationsReadUseCase,
    private readonly deleteNotification: DeleteNotificationUseCase,
    private readonly resolveOwner: ResolveAdminNotificationOwnerUseCase,
  ) {}

  @Get()
  async list(@CurrentUser() user: TokenClaims, @Query() query: Record<string, string>) {
    const owner = await this.resolveOwner.execute(user);
    const result = await this.listNotifications.execute({
      owner,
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
  async readAll(@CurrentUser() user: TokenClaims) {
    const owner = await this.resolveOwner.execute(user);
    await this.markAllRead.execute(owner);
    return successResponse('All notifications marked as read');
  }

  @Put(':id/read')
  async read(@CurrentUser() user: TokenClaims, @Param('id', ParseIntPipe) id: number) {
    const owner = await this.resolveOwner.execute(user);
    await this.markRead.execute(owner, id);
    return successResponse('Notification marked as read');
  }

  @Delete(':id')
  async remove(@CurrentUser() user: TokenClaims, @Param('id', ParseIntPipe) id: number) {
    const owner = await this.resolveOwner.execute(user);
    await this.deleteNotification.execute(owner, id);
    return successResponse('Notification deleted');
  }
}
