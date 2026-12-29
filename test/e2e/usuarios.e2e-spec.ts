import { randomUUID } from 'node:crypto';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { PrismaService } from '../../src/shared/infrastructure/prisma/prisma.service.js';
import { createTestApp } from '../support/create-test-app.js';
import * as argon2 from 'argon2';

const DOMINIO = '@e2e.test';
const CPF = '52998224725';

describe('API (e2e)', () => {

  const ADMIN = 'admin@admin-e2e.test'; // outro domínio: o limpar() não apaga
  let token: string;
  const http = () =>
    request.agent(app.getHttpServer()).set('Authorization', `Bearer ${token}`);

  beforeAll(async () => {
    app = await createTestApp();
    prisma = app.get(PrismaService);

    await prisma.usuario.deleteMany({ where: { email: ADMIN } });
    await prisma.usuario.create({
      data: { nome: 'Admin', email: ADMIN, senhaHash: await argon2.hash('senha1234'), perfil: 'ADMIN' },
    });
    const { body } = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email: ADMIN, senha: 'senha1234' })
      .expect(200);
    token = body.accessToken;
  });

  afterAll(async () => {
    if (!app) return;
    await limpar();
    await prisma.usuario.deleteMany({ where: { email: ADMIN } });
    await app.close();
  });

  let app: INestApplication;
  let prisma: PrismaService;
  const limpar = () => prisma.usuario.deleteMany({ where: { email: { endsWith: DOMINIO } } });

  beforeEach(async () => {
    await limpar();
  });

  afterAll(async () => {
    if (!app) return;
    await limpar();
    await app.close();
  });

  describe.each([
    { rota: '/clientes', extra: { cpf: CPF, salario: '3500.50' } },
    { rota: '/analistas', extra: {} },
  ])('$rota', ({ rota, extra }) => {
    const dados = {
      nome: 'Maria',
      email: `maria${DOMINIO}`,
      ...(rota === '/clientes' ? { senha: 'senha1234' } : {}),
      ...extra,
    };
    const criar = async () => (await http().post(rota).send(dados).expect(201)).body;

    it('POST cria e não devolve a senha', async () => {
      const usuario = await criar();
      expect(usuario).toMatchObject({ nome: 'Maria', email: dados.email });
      expect(usuario).not.toHaveProperty('senhaHash');
    });

    it('POST responde 400 sem dados e 409 para e-mail repetido', async () => {
      await http().post(rota).send({}).expect(400);
      await criar();
      await http().post(rota).send(dados).expect(409);
    });

    it('GET lista sem salário', async () => {
      const { id } = await criar();
      const { body } = await http().get(rota).expect(200);
      const item = body.find((u: { id: string }) => u.id === id);
      expect(item).toBeDefined();
      expect(item).not.toHaveProperty('salario');
    });

    it('GET /:id busca, com 404 e 400', async () => {
      const { id } = await criar();
      await http().get(`${rota}/${id}`).expect(200);
      await http().get(`${rota}/${randomUUID()}`).expect(404);
      await http().get(`${rota}/abc`).expect(400);
    });

    it('PATCH atualiza e recusa campo proibido', async () => {
      const { id } = await criar();
      const { body } = await http().patch(`${rota}/${id}`).send({ nome: 'Joana' }).expect(200);
      expect(body.nome).toBe('Joana');
      await http().patch(`${rota}/${id}`).send({ perfil: 'ADMIN' }).expect(400);
    });

    it('PATCH e DELETE respondem 404 para id inexistente e 400 para id inválido', async () => {
      await http().patch(`${rota}/${randomUUID()}`).send({ nome: 'X' }).expect(404);
      await http().delete(`${rota}/${randomUUID()}`).expect(404);
      await http().patch(`${rota}/abc`).send({ nome: 'X' }).expect(400);
      await http().delete(`${rota}/abc`).expect(400);
    });

    it('um id não é acessível pela rota do outro perfil', async () => {
      const { id } = await criar();
      const outra = rota === '/clientes' ? '/analistas' : '/clientes';
      await http().get(`${outra}/${id}`).expect(404);
      await http().patch(`${outra}/${id}`).send({ nome: 'X' }).expect(404);
      await http().delete(`${outra}/${id}`).expect(404);
    });

    it('DELETE desativa sem apagar do banco', async () => {
      const { id } = await criar();
      await http().delete(`${rota}/${id}`).expect(204);
      await http().get(`${rota}/${id}`).expect(404);
      await expect(prisma.usuario.findUnique({ where: { id } })).resolves.toMatchObject({ ativo: false });
    });
  });

  describe('CPF', () => {
    const cliente = { nome: 'Cli', email: `cli${DOMINIO}`, senha: 'senha1234', cpf: CPF };

    it('é salvo cifrado e devolvido mascarado', async () => {
      const { body } = await http().post('/clientes').send(cliente).expect(201);
      expect(body.cpf).toBe('***.982.247-**');
      const salvo = await prisma.usuario.findUnique({ where: { id: body.id } });
      expect(salvo?.cpfCifrado).not.toContain(CPF);
    });

    it('inválido responde 422 e repetido responde 409', async () => {
      await http().post('/clientes').send({ ...cliente, cpf: '11111111111' }).expect(422);
      await http().post('/clientes').send(cliente).expect(201);
      await http().post('/clientes').send({ ...cliente, email: `outro${DOMINIO}` }).expect(409);
    });
  });
});
