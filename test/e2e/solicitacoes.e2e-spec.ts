import { CanActivate, ExecutionContext, INestApplication, Injectable, UnauthorizedException } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { RolesGuard } from '../../src/modules/auth/presentation/guards/roles.guard.js';
import { SolicitacoesService } from '../../src/modules/solicitacoes/application/solicitacoes.service.js';
import { SolicitacaoRepository } from '../../src/modules/solicitacoes/domain/solicitacao.repository.js';
import { SolicitacoesController } from '../../src/modules/solicitacoes/presentation/solicitacoes.controller.js';
import { IDS, InMemorySolicitacaoRepository } from '../support/in-memory-solicitacao.repository.js';


@Injectable()
class AuthFalsoGuard implements CanActivate {
  canActivate(ctx: ExecutionContext) {
    const req = ctx.switchToHttp().getRequest();
    const id = req.headers['x-user-id'];
    if (!id) throw new UnauthorizedException();
    req.user = { id, perfil: req.headers['x-perfil'] };
    return true;
  }
}

const CLIENTE = { 'x-user-id': IDS.cliente, 'x-perfil': 'CLIENT' };
const OUTRO = { 'x-user-id': IDS.outroCliente, 'x-perfil': 'CLIENT' };
const ANALISTA = { 'x-user-id': IDS.analista, 'x-perfil': 'ANALYST' };
const PEDIDO = {
  modalidadeId: IDS.modalidade,
  valorSolicitado: 10000,
  numeroParcelas: 12,
  finalidade: 'Reforma',
};

describe('Solicitações (e2e HTTP)', () => {
  let app: INestApplication;
  const http = () => request(app.getHttpServer());
  const criar = async () =>
    (await http().post('/solicitacoes').set(CLIENTE).send(PEDIDO).expect(201)).body;

  beforeEach(async () => {
    const modulo = await Test.createTestingModule({
      controllers: [SolicitacoesController],
      providers: [
        SolicitacoesService,
        { provide: SolicitacaoRepository, useValue: new InMemorySolicitacaoRepository() },
        { provide: APP_GUARD, useClass: AuthFalsoGuard },
        { provide: APP_GUARD, useClass: RolesGuard },
      ],
    }).compile();
    app = modulo.createNestApplication();
    await app.init();
  });

  afterEach(async () => {
    await app.close();
  });

  it('fluxo completo: cria, atribui, classifica, analisa e reprova', async () => {
    const { id, codigo, status, valorTotal } = await criar();
    expect(status).toBe('SOLICITADA');
    expect(Number(valorTotal)).toBe(11347.2);

    await http().patch(`/solicitacoes/${id}/analista`).set(ANALISTA).send({}).expect(200);
    await http().patch(`/solicitacoes/${id}/risco`).set(ANALISTA).send({ risco: 'BAIXO' }).expect(200);
    await http().patch(`/solicitacoes/${id}/status`).set(ANALISTA).send({ status: 'EM_ANALISE' }).expect(200);
    await http()
      .patch(`/solicitacoes/${id}/status`)
      .set(ANALISTA)
      .send({ status: 'REPROVADA', observacao: 'Renda não comprovada' })
      .expect(200);

    const lista = await http().get(`/solicitacoes/analista/${IDS.analista}?codigo=${codigo}`).set(ANALISTA).expect(200);
    expect(lista.body.total).toBe(1);

    const detalhe = await http().get(`/solicitacoes/${id}`).set(ANALISTA).expect(200);
    expect(detalhe.body.cliente.cpf).toBe('***.456.789-**');
  });

  it.each([
    ['valor acima do máximo', { valorSolicitado: 60000 }, 422],
    ['valor abaixo do mínimo', { valorSolicitado: 500 }, 422],
    ['prazo acima do máximo', { numeroParcelas: 120 }, 422],
    ['valor negativo', { valorSolicitado: -1 }, 400],
    ['três casas decimais', { valorSolicitado: 1000.123 }, 400],
    ['parcelas fracionadas', { numeroParcelas: 1.5 }, 400],
    ['finalidade vazia', { finalidade: '' }, 400],
    ['campo não permitido', { status: 'APROVADA' }, 400],
  ])('criação com %s responde erro', async (_caso, alteracao, codigoHttp) => {
    await http().post('/solicitacoes').set(CLIENTE).send({ ...PEDIDO, ...alteracao }).expect(codigoHttp);
  });

  it('controla o acesso', async () => {
    const { id } = await criar();
    await http().get('/solicitacoes').expect(401);
    await http().post('/solicitacoes').set(ANALISTA).send(PEDIDO).expect(403);
    await http().patch(`/solicitacoes/${id}/risco`).set(CLIENTE).send({ risco: 'BAIXO' }).expect(403);
    await http().get(`/solicitacoes/analista/${IDS.analista}`).set(CLIENTE).expect(403);
    await http().get(`/solicitacoes/${id}`).set(OUTRO).expect(404);
    await http().delete(`/solicitacoes/${id}`).set(OUTRO).send({ observacao: 'x' }).expect(404);
  });

  it('cancela logicamente, com motivo', async () => {
    const { id, codigo } = await criar();
    await http().delete(`/solicitacoes/${id}`).set(CLIENTE).send({}).expect(400);
    await http().delete(`/solicitacoes/${id}`).set(ANALISTA).send({ observacao: 'Duplicada' }).expect(200);
    await http().delete(`/solicitacoes/${id}`).set(CLIENTE).send({ observacao: 'x' }).expect(409);

    expect((await http().get('/solicitacoes').set(CLIENTE).expect(200)).body.total).toBe(0);
    expect((await http().get('/solicitacoes?status=CANCELADA').set(CLIENTE).expect(200)).body.total).toBe(1);
    expect((await http().get(`/solicitacoes?codigo=${codigo}`).set(CLIENTE).expect(200)).body.total).toBe(1);
  });

  it('recusa parâmetros inválidos', async () => {
    const { id } = await criar();
    await http().get('/solicitacoes/abc').set(ANALISTA).expect(400);
    await http().get('/solicitacoes?codigo=12').set(ANALISTA).expect(400);
    await http().get('/solicitacoes?status=XPTO').set(ANALISTA).expect(400);
    await http().patch(`/solicitacoes/${id}/status`).set(ANALISTA).send({ status: 'APROVADA' }).expect(400);
  });
});
