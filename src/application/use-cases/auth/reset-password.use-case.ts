import { Injectable } from '@nestjs/common';
import { BadRequestError } from '@application/errors';
import { PasswordHasher, RefreshTokenStore } from '@application/ports';
import { UserRepository } from '@domain/repositories';

export interface ResetPasswordInput {
  email: string;
  novaSenha: string;
}

@Injectable()
export class ResetPasswordUseCase {
  constructor(
    private readonly users: UserRepository,
    private readonly hasher: PasswordHasher,
    private readonly refreshTokens: RefreshTokenStore,
  ) {}

  async execute(input: ResetPasswordInput): Promise<void> {
    const email = input.email.trim().toLowerCase();
    const user = await this.users.findByEmail(email);
    if (!user) {
      throw new BadRequestError('Email not found');
    }

    if (input.novaSenha.length < 6) {
      throw new BadRequestError('Password must be at least 6 characters long');
    }

    await this.users.updatePassword(user.id, await this.hasher.hash(input.novaSenha));
    await this.refreshTokens.revokeAllForUser(user.id, user.role);
  }
}
