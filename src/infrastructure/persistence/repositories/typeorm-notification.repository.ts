import { FindOptionsWhere, IsNull, Repository } from 'typeorm';
import { Notification } from '@domain/entities';
import { NotificationOwner, NotificationRepository } from '@domain/repositories';

export class TypeOrmNotificationRepository implements NotificationRepository {
  constructor(private readonly repo: Repository<Notification>) {}

  findByOwner(owner: NotificationOwner, params: { take: number; skip: number }) {
    return this.repo.find({
      where: this.whereForOwner(owner),
      order: { createdAt: 'DESC', id: 'DESC' },
      take: params.take,
      skip: params.skip,
    });
  }

  countByOwner(owner: NotificationOwner, unreadOnly = false) {
    return this.repo.count({
      where: this.whereForOwner(owner, unreadOnly ? { isRead: false } : {}),
    });
  }

  async markAsRead(id: number, owner: NotificationOwner) {
    const result = await this.repo.update(this.whereForOwner(owner, { id }), { isRead: true });
    return !!result.affected;
  }

  async markAllAsRead(owner: NotificationOwner) {
    await this.repo.update(this.whereForOwner(owner), { isRead: true });
  }

  async deleteOwned(id: number, owner: NotificationOwner) {
    const result = await this.repo.delete(this.whereForOwner(owner, { id }));
    return !!result.affected;
  }

  create(data: { userId: number; title: string; message: string; type: string }) {
    return this.repo.save(this.repo.create({ ...data, isRead: false }));
  }

  createForAdmin(data: { adminId: number; title: string; message: string; type: string }) {
    return this.repo.save(this.repo.create({ ...data, isRead: false }));
  }

  private whereForOwner(
    owner: NotificationOwner,
    conditions: FindOptionsWhere<Notification> = {},
  ): FindOptionsWhere<Notification>[] {
    const where: FindOptionsWhere<Notification>[] = [{ ...owner, ...conditions }];

    if ('adminId' in owner) {
      where.push({
        ...conditions,
        adminId: IsNull(),
        userId: IsNull(),
      });
    }

    return where;
  }
}
