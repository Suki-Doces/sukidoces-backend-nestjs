import { Repository } from 'typeorm';
import { Admin } from '@domain/entities';
import { AdminRepository } from '@domain/repositories';

export class TypeOrmAdminRepository implements AdminRepository {
  constructor(private readonly repo: Repository<Admin>) {}

  findByEmail(email: string) {
    return this.repo.findOne({ where: { email } });
  }

  findById(id: number) {
    return this.repo.findOne({ where: { id } });
  }

  async findFirst() {
    const [admin] = await this.repo.find({ order: { id: 'ASC' }, take: 1 });
    return admin ?? null;
  }

  findAll() {
    return this.repo.find({ order: { id: 'ASC' } });
  }

  async updatePassword(id: number, passwordHash: string) {
    await this.repo.update({ id }, { password: passwordHash });
  }

  async update(id: number, data: Partial<Admin>) {
    await this.repo.update({ id }, data);
  }
}
