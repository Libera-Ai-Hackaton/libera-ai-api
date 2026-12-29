import {
  ConflictException,
  ForbiddenException,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { IDS, InMemorySolicitacaoRepository } from '../../../../test/support/in-memory-solicitacao.repository.js';
import { Risco, StatusSolicitacao as S } from '../domain/status.js';
import { SolicitacoesService } from './solicitacoes.service.js';

const cliente = { id: IDS.cliente, perfil: 'CLIENT' };
const outroCliente = { id: IDS.outroCliente, perfil: 'CLIENT' };
const analista = { id: IDS.analista, perfil: 'ANALYST' };
const pedido = {
  modalidadeId: IDS.modalidade,
  valorSolicitado: 10000,
  numeroParcelas: 12,
  finalidade: 'Reforma',
};
const pagina = { pagina: 1, limite: 20 };

describe('SolicitacoesService', () => {
  let repo: InMemorySolicitacaoRepository;
  let service: SolicitacoesService;

  beforeEach(() => {
    repo = new InMemorySolicitacaoRepository();
    service = new SolicitacoesService(repo);
  });

  describe('criar', () => {
    it('cria sem analista, com código, parcela e total', async () => {
      const s = await service.criar(cliente, pedido);
      expect(s.status).toBe(S.SOLICITADA);
      expect(s.analistaId).toBeNull();
      expect(s.codigo).toBe(1000);
      expect(s.valorParcela.toFixed(2)).toBe('945.60');
      expect(s.valorTotal.toFixed(2)).toBe('11347.20');
      expect(s.alertaRenda).toBe(false);
    });

    it('sinaliza parcela acima de 30% da renda', async () => {
      const s = await service.criar(cliente, { ...pedido, rendaMensal: 2000 });
      expect(s.alertaRenda).toBe(true);
    });

    it.each([1000, 50000])('aceita o valor no limite da modalidade: %d', async (valorSolicitado) => {
      await expect(service.criar(cliente, { ...pedido, valorSolicitado })).resolves.toBeDefined();
    });

    it('aceita o prazo máximo', async () => {
      await expect(service.criar(cliente, { ...pedido, numeroParcelas: 60 })).resolves.toBeDefined();
    });

    it.each([
      ['valor acima do máximo', { valorSolicitado: 50000.01 }],
      ['valor abaixo do mínimo', { valorSolicitado: 999.99 }],
      ['prazo acima do máximo', { numeroParcelas: 61 }],
      ['modalidade inexistente', { modalidadeId: 'nao-existe' }],
    ])('recusa %s', async (_caso, alteracao) => {
      await expect(service.criar(cliente, { ...pedido, ...alteracao })).rejects.toThrow(
        UnprocessableEntityException,
      );
      expect(repo.itens).toHaveLength(0);
    });

    it('recusa cliente sem renda informada nem salário', async () => {
      const semSalario = { id: IDS.clienteSemSalario, perfil: 'CLIENT' };
      await expect(service.criar(semSalario, pedido)).rejects.toThrow(UnprocessableEntityException);
    });

    it('impede o analista de criar', async () => {
      await expect(service.criar(analista, pedido)).rejects.toThrow(ForbiddenException);
    });
  });

  describe('consultas', () => {
    it('cliente vê só as próprias, mesmo pedindo o id de outro', async () => {
      await service.criar(cliente, pedido);
      await service.criar(outroCliente, pedido);
      const r = await service.listar(cliente, { ...pagina, clienteId: IDS.outroCliente });
      expect(r.total).toBe(1);
      expect(r.itens[0].clienteId).toBe(IDS.cliente);
    });

    it('não mostra a renda na listagem do analista', async () => {
      await service.criar(cliente, pedido);
      const r = await service.listar(analista, pagina);
      expect(r.itens[0]).not.toHaveProperty('rendaMensal');
    });

    it('responde não encontrada para pedido de outro cliente', async () => {
      const s = await service.criar(cliente, pedido);
      await expect(service.detalhar(outroCliente, s.id)).rejects.toThrow(NotFoundException);
    });

    it('detalha com os dados do cliente', async () => {
      const s = await service.criar(cliente, pedido);
      const r = await service.detalhar(analista, s.id);
      expect(r.cliente.nome).toBeDefined();
    });
  });

  describe('alterações', () => {
    let id: string;
    beforeEach(async () => {
      ({ id } = await service.criar(cliente, pedido));
    });

    it('atribui o analista logado e define o risco', async () => {
      await service.atribuirAnalista(analista, id);
      const s = await service.definirRisco(analista, id, Risco.ALTO);
      expect(s.analistaId).toBe(IDS.analista);
      expect(s.risco).toBe(Risco.ALTO);
    });

    it.each([IDS.cliente, IDS.analistaInativo, 'nao-existe'])(
      'recusa analista inválido: %s',
      async (analistaId) => {
        await expect(service.atribuirAnalista(analista, id, analistaId)).rejects.toThrow(
          UnprocessableEntityException,
        );
      },
    );

    it('muda o status e grava o histórico', async () => {
      const s = await service.mudarStatus(analista, id, S.EM_ANALISE);
      expect(s.status).toBe(S.EM_ANALISE);
      expect(repo.historico).toEqual([
        expect.objectContaining({ de: S.SOLICITADA, para: S.EM_ANALISE, usuarioId: IDS.analista }),
      ]);
    });

    it('recusa transição não permitida', async () => {
      await expect(service.mudarStatus(analista, id, S.CONTRATADA)).rejects.toThrow(ConflictException);
    });

    it('exige observação para reprovar', async () => {
      await service.mudarStatus(analista, id, S.EM_ANALISE);
      await expect(service.mudarStatus(analista, id, S.REPROVADA, '   ')).rejects.toThrow(
        UnprocessableEntityException,
      );
    });

    it('responde conflito se o status mudou em paralelo', async () => {
      repo.simularConflito = true;
      await expect(service.mudarStatus(analista, id, S.EM_ANALISE)).rejects.toThrow(ConflictException);
    });

    it.each([
      ['o cliente dono', cliente],
      ['o analista', analista],
    ])('permite que %s cancele', async (_quem, ator) => {
      const s = await service.cancelar(ator, id, 'Desistência');
      expect(s.status).toBe(S.CANCELADA);
      expect((await service.listar(analista, pagina)).total).toBe(0);
    });

    it('impede outro cliente de cancelar', async () => {
      await expect(service.cancelar(outroCliente, id, 'x')).rejects.toThrow(NotFoundException);
    });

    it('bloqueia alterações depois de cancelada', async () => {
      await service.cancelar(cliente, id, 'Desistência');
      await expect(service.definirRisco(analista, id, Risco.BAIXO)).rejects.toThrow(ConflictException);
      await expect(service.cancelar(cliente, id, 'De novo')).rejects.toThrow(ConflictException);
    });
  });
});
