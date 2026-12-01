import { Injectable } from '@nestjs/common';
import { Notification } from '@domain/entities';
import { NotificationOwner, NotificationRepository } from '@domain/repositories';
import { buildPagination, clampPagination, Pagination } from '@application/common';
import { InternalError } from '@application/errors';
import { AppLogger } from '@application/ports';

@Injectable()
export class ListNotificationsUseCase {
  constructor(
    private readonly notifications: NotificationRepository,
    private readonly logger: AppLogger,
  ) {}

  async execute(input: {
    owner: NotificationOwner;
    page?: string;
    limit?: string;
  }): Promise<{ notifications: Notification[]; unreadCount: number; pagination: Pagination }> {
    try {
      const { page, limit, skip } = clampPagination(input.page, input.limit, 4);

      const notifications = await this.notifications.findByOwner(input.owner, {
        take: limit,
        skip,
      });
      const total = await this.notifications.countByOwner(input.owner);
      const unreadCount = await this.notifications.countByOwner(input.owner, true);

      return { notifications, unreadCount, pagination: buildPagination(total, page, limit) };
    } catch (error) {
      this.logger.error('Error fetching notifications', error);
      throw new InternalError('Error fetching notifications');
    }
  }
}
