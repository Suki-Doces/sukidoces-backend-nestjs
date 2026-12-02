import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { DataSource } from 'typeorm';
import { AppModule } from '../src/app.module';
import { applyCors, applyHttpConventions } from '../src/app.setup';
import { CacheStore, ImageStorage } from '@application/ports';
import { DatabaseModule } from '@infrastructure/persistence';
import { TestDatabaseModule } from './test-database.module';

describe('Password reset (integration)', () => {
  let app: INestApplication;
  const server = () => app.getHttpServer();
  const user = {
    nome: 'Senha Reset Teste',
    email: 'password.reset.e2e@teste.com',
    senha: 'senha-antiga',
    telefone: '11999999999',
  };

  beforeAll(async () => {
    const moduleRef: TestingModule = await Test.createTestingModule({ imports: [AppModule] })
      .overrideModule(DatabaseModule)
      .useModule(TestDatabaseModule)
      .overrideProvider(CacheStore)
      .useValue({
        get: jest.fn().mockResolvedValue(undefined),
        set: jest.fn().mockResolvedValue(undefined),
      })
      .overrideProvider(ImageStorage)
      .useValue({ upload: jest.fn().mockResolvedValue('https://img.example/photo.png') })
      .compile();

    app = moduleRef.createNestApplication();
    applyCors(app, 'http://localhost:3000');
    applyHttpConventions(app);
    await app.init();

    const registration = await request(server()).post('/suki-doces/usuario/registro').send(user);
    expect(registration.status).toBe(201);
  });

  afterAll(async () => {
    const dataSource = app.get(DataSource);
    if (dataSource.isInitialized) {
      await dataSource.destroy();
    }
    await app.close();
  });

  it('returns 400 when the e-mail does not belong to an account', async () => {
    const response = await request(server())
      .post('/suki-doces/usuario/redefinir-senha')
      .send({ email: 'missing@teste.com', novaSenha: 'nova-senha' });

    expect(response.status).toBe(400);
    expect(response.body.message).toBe('Email not found');
  });

  it('returns 400 when the new password is shorter than six characters', async () => {
    const response = await request(server())
      .post('/suki-doces/usuario/redefinir-senha')
      .send({ email: user.email, novaSenha: '12345' });

    expect(response.status).toBe(400);
  });

  it('accepts a new password and rejects the old one at login', async () => {
    const reset = await request(server())
      .post('/suki-doces/usuario/redefinir-senha')
      .send({ email: ` ${user.email.toUpperCase()} `, novaSenha: 'senha-nova' });

    expect(reset.status).toBe(200);
    expect(reset.body.message).toBe('Password reset successfully');

    const newPasswordLogin = await request(server())
      .post('/suki-doces/usuario/login')
      .send({ email: user.email, senha: 'senha-nova' });
    expect(newPasswordLogin.status).toBe(200);

    const oldPasswordLogin = await request(server())
      .post('/suki-doces/usuario/login')
      .send({ email: user.email, senha: user.senha });
    expect(oldPasswordLogin.status).toBe(401);
  });
});
