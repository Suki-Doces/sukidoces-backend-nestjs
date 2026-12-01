import { Injectable } from '@nestjs/common';
import { AdminRepository, NotificationOwner } from '@domain/repositories';

@Injectable()
export class ResolveAdminNotificationOwnerUseCase {
  constructor(private readonly admins: AdminRepository) {}

  async execute(claims: { id: number; email?: string }): Promise<NotificationOwner> {
    if (claims.email) {
      const byEmail = await this.admins.findByEmail(claims.email.trim().toLowerCase());
      if (byEmail) {
        return { adminId: byEmail.id };
      }
    }

    const byId = await this.admins.findById(claims.id);
    if (byId) {
      return { adminId: byId.id };
    }

    const firstAdmin = await this.admins.findFirst();
    if (firstAdmin) {
      return { adminId: firstAdmin.id };
    }

    return { userId: claims.id };
  }
}
