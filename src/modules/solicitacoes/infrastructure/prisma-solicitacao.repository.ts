import { Injectable } from '@nestjs/common';
import { Decimal } from 'decimal.js';
import { PrismaService } from '../../../shared/infrastructure/prisma/prisma.service.js';
import {
  Filtros,
  MudancaStatus,
  NovaSolicitacao,
  Solicitacao,
  SolicitacaoDetalhada,
  SolicitacaoRepository,
} from '../domain/solicitacao.repository.js';
import { Risco, StatusSolicitacao } from '../domain/status.js';
import { CpfCriptoService } from '../../usuarios/infrastructure/cpf-cripto.service.js';

const decimal = (v: { toString(): string }) => new Decimal(v.toString());

@Injectable()
export class PrismaSolicitacaoRepository extends SolicitacaoRepository {
  constructor(
    private readonly prisma: PrismaService,
    private readonly cpfCripto: CpfCriptoService,
  ) {
    super();
  }

  async criar(d: NovaSolicitacao) {
    const row = await this.prisma.$transaction(async (tx) => {
      const criada = await tx.solicitacoes.create({
        data: {
          cliente_id: d.clienteId,
          modalidade_id: d.modalidadeId,
          status: StatusSolicitacao.SOLICITADA,
          valor_solicitado: d.valorSolicitado.toFixed(2),
          numero_parcelas: d.numeroParcelas,
          finalidade: d.finalidade,
          renda_mensal: d.rendaMensal.toFixed(2),
          taxa_juros: d.taxaJuros.toFixed(6),
          valor_parcela: d.valorParcela.toFixed(2),
          alerta_renda: d.alertaRenda,
          valor_total: d.valorTotal.toFixed(2),
        },
      });
      await tx.historico_status.create({
        data: {
          solicitacao_id: criada.id,
          status_novo: StatusSolicitacao.SOLICITADA,
          usuario_id: d.clienteId,
        },
      });
      return criada;
    });
    return this.paraDominio(row);
  }

  async buscarPorId(id: string) {
    const row = await this.prisma.solicitacoes.findUnique({ where: { id } });
    return row ? this.paraDominio(row) : null;
  }

  async listar(f: Filtros) {
    const where = {
      codigo: f.codigo,
      status: f.status?.length
        ? { in: f.status }
        : f.codigo
          ? undefined
          : { not: StatusSolicitacao.CANCELADA },
      risco: f.risco,
      modalidade_id: f.modalidadeId,
      cliente_id: f.clienteId,
      analista_id: f.analistaId,
      numero_parcelas: f.numeroParcelas,
      alerta_renda: f.alertaRenda,
      finalidade: f.finalidade
        ? { contains: f.finalidade, mode: 'insensitive' as const }
        : undefined,
      valor_solicitado: { gte: f.valorMin, lte: f.valorMax },
      renda_mensal: { gte: f.rendaMin, lte: f.rendaMax },
      solicitado_em: { gte: f.solicitadoDe, lte: f.solicitadoAte },
    };
    const [rows, total] = await Promise.all([
      this.prisma.solicitacoes.findMany({
        where,
        orderBy: { solicitado_em: 'desc' },
        skip: (f.pagina - 1) * f.limite,
        take: f.limite,
      }),
      this.prisma.solicitacoes.count({ where }),
    ]);
    return { itens: rows.map((r) => this.paraDominio(r)), total };
  }


  async atribuirAnalista(id: string, analistaId: string) {
    await this.prisma.solicitacoes.update({ where: { id }, data: { analista_id: analistaId } });
  }

  async definirRisco(id: string, risco: Risco) {
    await this.prisma.solicitacoes.update({ where: { id }, data: { risco } });
  }

  mudarStatus({ id, de, para, usuarioId, observacao }: MudancaStatus) {
    return this.prisma.$transaction(async (tx) => {
      const { count } = await tx.solicitacoes.updateMany({
        where: { id, status: de },
        data: { status: para },
      });
      if (count === 0) return false;
      await tx.historico_status.create({
        data: {
          solicitacao_id: id,
          status_anterior: de,
          status_novo: para,
          usuario_id: usuarioId,
          observacao,
        },
      });
      return true;
    });
  }

  async buscarModalidade(id: string) {
    const m = await this.prisma.modalidades.findUnique({ where: { id } });
    return m
      ? {
        taxaMensal: decimal(m.taxa_mensal),
        valorMinimo: decimal(m.valor_minimo),
        valorMaximo: decimal(m.valor_maximo),
        prazoMaximoMeses: m.prazo_maximo_meses,
      }
      : null;
  }

  async buscarUsuario(id: string) {
    const u = await this.prisma.usuario.findUnique({ where: { id } });
    return u
      ? { perfil: u.perfil, ativo: u.ativo, salario: u.salario ? decimal(u.salario) : null }
      : null;
  }

  private paraDominio(r: any): Solicitacao {
    return {
      id: r.id,
      clienteId: r.cliente_id,
      analistaId: r.analista_id,
      modalidadeId: r.modalidade_id,
      status: r.status as StatusSolicitacao,
      risco: r.risco as Risco | null,
      valorSolicitado: decimal(r.valor_solicitado),
      numeroParcelas: r.numero_parcelas,
      finalidade: r.finalidade,
      rendaMensal: decimal(r.renda_mensal),
      taxaJuros: decimal(r.taxa_juros),
      valorParcela: decimal(r.valor_parcela),
      alertaRenda: r.alerta_renda,
      solicitadoEm: r.solicitado_em,
      atualizadoEm: r.atualizado_em,
      codigo: r.codigo,
      valorTotal: decimal(r.valor_total),
    };
  }

  async detalhar(s: Solicitacao): Promise<SolicitacaoDetalhada> {
    const [cliente, modalidade, analista] = await Promise.all([
      this.prisma.usuario.findUniqueOrThrow({
        where: { id: s.clienteId },
        select: { nome: true, email: true, cpfCifrado: true, dataNascimento: true },
      }),
      this.prisma.modalidades.findUniqueOrThrow({
        where: { id: s.modalidadeId },
        select: { nome: true },
      }),
      s.analistaId
        ? this.prisma.usuario.findUnique({
          where: { id: s.analistaId },
          select: { nome: true },
        })
        : null,
    ]);

    const { cpfCifrado, ...dados } = cliente;
    const digitos = cpfCifrado
      ? this.cpfCripto.decifrar(cpfCifrado).replace(/\D/g, '')
      : null;

    return {
      ...s,
      cliente: {
        ...dados,
        cpf: digitos ? `***.${digitos.slice(3, 6)}.${digitos.slice(6, 9)}-**` : null,
      },
      modalidade,
      analista,
    };
  }
}
