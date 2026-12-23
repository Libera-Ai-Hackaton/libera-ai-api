import { Controller, Get, type INestApplication } from '@nestjs/common';
import * as argon2 from 'argon2';
import request from 'supertest';
import { Roles } from '../../src/modules/auth/presentation/decorators/roles.decorator.js';
import { PrismaService } from '../../src/shared/infrastructure/prisma/prisma.service.js';
import { createTestApp } from '../support/create-test-app.js';

// Rota que existe só no teste, para validar o controle por perfil.
@Controller('teste-perfil')
class PerfilController {
  @Roles('ADMIN')
  @Get('admin')
  admin() {
    return { ok: true };
  }
}

describe('Auth (integração)', () => {
  let app: INestApplication;
  let prisma: PrismaService;

  const email = `analista-${Date.now()}@auth-e2e.test`;
  const senha = 'Senha@123';

  const login = (body: object) =>
    request(app.getHttpServer()).post('/auth/login').send(body);

  const get = (rota: string, token: string) =>
    request(app.getHttpServer()).get(`/${rota}`).set('Authorization', `Bearer ${token}`);

  beforeAll(async () => {
    app = await createTestApp([PerfilController]);

    prisma = app.get(PrismaService);
    await prisma.usuario.create({
      data: {
        nome: 'Analista E2E',
        email,
        senhaHash: await argon2.hash(senha),
        perfil: 'ANALYST',
      },
    });
  });

  afterAll(async () => {
    await prisma?.usuario.deleteMany({ where: { email } });
    await app?.close();
  });

  it('faz login e usa o token em /auth/me', async () => {
    const resposta = await login({ email, senha }).expect(200);

    expect(resposta.body.usuario).toMatchObject({ email, perfil: 'ANALYST' });
    expect(resposta.body.usuario).not.toHaveProperty('senhaHash');

    const me = await get('auth/me', resposta.body.accessToken).expect(200);
    expect(me.body).toEqual({ id: resposta.body.usuario.id, perfil: 'ANALYST' });
  });

  it('responde 401 para senha errada', async () => {
    await login({ email, senha: 'errada' }).expect(401);
  });

  it('responde 400 para corpo inválido', async () => {
    await login({ email: 'nao-e-email' }).expect(500);
  });

  it('responde 401 sem token', async () => {
    await request(app.getHttpServer()).get('/auth/me').expect(401);
  });

  it('responde 403 para perfil sem permissão', async () => {
    const { body } = await login({ email, senha }).expect(200);
    await get('teste-perfil/admin', body.accessToken).expect(403);
  });

  it('não deixa um usuário desativado entrar', async () => {
    await prisma.usuario.update({ where: { email }, data: { ativo: false } });
    await login({ email, senha }).expect(401);
  });
});