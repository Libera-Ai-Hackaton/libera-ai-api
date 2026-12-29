import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { Decimal } from 'decimal.js';
import { Filtros, Solicitacao, SolicitacaoRepository } from '../domain/solicitacao.repository.js';
import { estadoFinal, podeTransicionar, Risco, StatusSolicitacao } from '../domain/status.js';
import { calcularParcela, calcularValorTotal, excedeLimiteRenda } from '../domain/tabela-price.js';

export interface Ator {
  id: string;
  perfil: string;
}

export interface DadosCriacao {
  modalidadeId: string;
  valorSolicitado: number;
  numeroParcelas: number;
  finalidade: string;
  rendaMensal?: number;
}

@Injectable()
export class SolicitacoesService {
  constructor(private readonly repo: SolicitacaoRepository) { }

  async criar(ator: Ator, dados: DadosCriacao) {
    if (ator.perfil !== 'CLIENT') {
      throw new ForbiddenException('Somente clientes criam solicitações');
    }

    const modalidade = await this.repo.buscarModalidade(dados.modalidadeId);
    if (!modalidade) throw new UnprocessableEntityException('Modalidade inexistente');

    const valor = new Decimal(dados.valorSolicitado);
    if (valor.lt(modalidade.valorMinimo) || valor.gt(modalidade.valorMaximo)) {
      throw new UnprocessableEntityException('Valor fora da faixa da modalidade');
    }
    if (dados.numeroParcelas > modalidade.prazoMaximoMeses) {
      throw new UnprocessableEntityException('Prazo acima do máximo da modalidade');
    }

    const usuario = await this.repo.buscarUsuario(ator.id);
    const renda = dados.rendaMensal ? new Decimal(dados.rendaMensal) : usuario?.salario;
    if (!renda || renda.lte(0)) {
      throw new UnprocessableEntityException('Informe a renda mensal');
    }

    const valorParcela = calcularParcela(valor, modalidade.taxaMensal, dados.numeroParcelas);

    return this.repo.criar({
      clienteId: ator.id,
      modalidadeId: dados.modalidadeId,
      valorSolicitado: valor,
      numeroParcelas: dados.numeroParcelas,
      finalidade: dados.finalidade,
      rendaMensal: renda,
      taxaJuros: modalidade.taxaMensal,
      valorParcela,
      alertaRenda: excedeLimiteRenda(valorParcela, renda),
      valorTotal: calcularValorTotal(valorParcela, dados.numeroParcelas),
    });
  }

  async listar(ator: Ator, filtros: Filtros) {
    // Cliente nunca escolhe o clienteId: vê apenas o que é dele.
    const efetivos =
      ator.perfil === 'CLIENT' ? { ...filtros, clienteId: ator.id } : filtros;
    const { itens, total } = await this.repo.listar(efetivos);

    return {
      total,
      pagina: filtros.pagina,
      limite: filtros.limite,
      // LGPD: a renda só aparece na listagem para o próprio cliente.
      itens: itens.map(({ rendaMensal, ...resto }) =>
        ator.perfil === 'CLIENT' ? { ...resto, rendaMensal } : resto,
      ),
    };
  }

  async buscarPorId(ator: Ator, id: string): Promise<Solicitacao> {
    const solicitacao = await this.repo.buscarPorId(id);
    const semAcesso = ator.perfil === 'CLIENT' && solicitacao?.clienteId !== ator.id;
    // 404 também para pedido de outro cliente: não revela que ele existe.
    if (!solicitacao || semAcesso) throw new NotFoundException('Solicitação não encontrada');
    return solicitacao;
  }

  async atribuirAnalista(ator: Ator, id: string, analistaId = ator.id) {
    await this.buscarAberta(ator, id);
    const analista = await this.repo.buscarUsuario(analistaId);
    if (!analista || !analista.ativo || analista.perfil !== 'ANALYST') {
      throw new UnprocessableEntityException('Analista inválido');
    }
    await this.repo.atribuirAnalista(id, analistaId);
    return this.buscarPorId(ator, id);
  }

  async definirRisco(ator: Ator, id: string, risco: Risco) {
    await this.buscarAberta(ator, id);
    await this.repo.definirRisco(id, risco);
    return this.buscarPorId(ator, id);
  }

  async mudarStatus(ator: Ator, id: string, para: StatusSolicitacao, observacao?: string) {
    const { status: de } = await this.buscarPorId(ator, id);
    if (!podeTransicionar(de, para)) {
      throw new ConflictException(`Transição não permitida: ${de} -> ${para}`);
    }
    const exigeObservacao =
      para === StatusSolicitacao.REPROVADA || para === StatusSolicitacao.CANCELADA;
    if (exigeObservacao && !observacao?.trim()) {
      throw new UnprocessableEntityException('Observação obrigatória');
    }

    const mudou = await this.repo.mudarStatus({ id, de, para, usuarioId: ator.id, observacao });
    if (!mudou) throw new ConflictException('A solicitação foi alterada por outra pessoa');
    return this.buscarPorId(ator, id);
  }

  /** Exclusão lógica: somente o cliente dono, com motivo. */
  cancelar(ator: Ator, id: string, observacao: string) {
    return this.mudarStatus(ator, id, StatusSolicitacao.CANCELADA, observacao);
  }

  private async buscarAberta(ator: Ator, id: string) {
    const solicitacao = await this.buscarPorId(ator, id);
    if (estadoFinal(solicitacao.status)) {
      throw new ConflictException(`Solicitação ${solicitacao.status} não pode ser alterada`);
    }
    return solicitacao;
  }

  async detalhar(ator: Ator, id: string) {
    const solicitacao = await this.buscarPorId(ator, id);
    return this.repo.detalhar(solicitacao);
  }
}
