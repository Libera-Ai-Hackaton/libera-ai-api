import { Injectable } from '@nestjs/common';
import { Prisma } from '../../../generated/prisma/client';
import { PrismaService } from '../../../shared/infrastructure/prisma/prisma.service';
import type { DadosModalidade, Modalidade } from '../domain/modalidade';
import {
  ModalidadeComSolicitacoesError,
  ModalidadeNaoEncontradaError,
  NomeDeModalidadeEmUsoError,
} from '../domain/modalidade.errors';
import { ModalidadeRepository } from '../domain/modalidade.repository';
import { normalizarTexto } from '../domain/normalizar-texto';

type Registro = Prisma.modalidadesGetPayload<object>;

@Injectable()
export class PrismaModalidadeRepository extends ModalidadeRepository {
  constructor(private readonly prisma: PrismaService) {
    super();
  }

  async listar(nome?: string): Promise<Modalidade[]> {
    const registros = await this.prisma.modalidades.findMany({
      orderBy: { nome: 'asc' },
    });
    
    const termo = normalizarTexto(nome ?? '');
    return registros
      .filter((r) => normalizarTexto(r.nome).includes(termo))
      .map((r) => this.paraDominio(r));
  }

  async buscarPorId(id: string): Promise<Modalidade | null> {
    const registro = await this.prisma.modalidades.findUnique({ where: { id } });
    return registro ? this.paraDominio(registro) : null;
  }

  async criar(dados: DadosModalidade): Promise<Modalidade> {
    try {
      const registro = await this.prisma.modalidades.create({
        data: {
          nome: dados.nome,
          taxa_mensal: dados.taxaMensal,
          valor_minimo: dados.valorMinimo,
          valor_maximo: dados.valorMaximo,
          prazo_maximo_meses: dados.prazoMaximoMeses,
        },
      });
      return this.paraDominio(registro);
    } catch (erro) {
      throw this.traduzirErro(erro);
    }
  }

  async atualizar(id: string, dados: Partial<DadosModalidade>): Promise<Modalidade> {
    try {
      // O Prisma ignora os campos undefined
      const registro = await this.prisma.modalidades.update({
        where: { id },
        data: {
          nome: dados.nome,
          taxa_mensal: dados.taxaMensal,
          valor_minimo: dados.valorMinimo,
          valor_maximo: dados.valorMaximo,
          prazo_maximo_meses: dados.prazoMaximoMeses,
        },
      });
      return this.paraDominio(registro);
    } catch (erro) {
      throw this.traduzirErro(erro);
    }
  }

  async excluir(id: string): Promise<void> {
    try {
      await this.prisma.modalidades.delete({ where: { id } });
    } catch (erro) {
      throw this.traduzirErro(erro);
    }
  }

  private paraDominio(r: Registro): Modalidade {
    return {
      id: r.id,
      nome: r.nome,
      taxaMensal: r.taxa_mensal.toFixed(6),
      valorMinimo: r.valor_minimo.toFixed(2),
      valorMaximo: r.valor_maximo.toFixed(2),
      prazoMaximoMeses: r.prazo_maximo_meses,
    };
  }

  private traduzirErro(erro: unknown): unknown {
    if (erro instanceof Prisma.PrismaClientKnownRequestError) {
      if (erro.code === 'P2002') return new NomeDeModalidadeEmUsoError();
      if (erro.code === 'P2003') return new ModalidadeComSolicitacoesError();
      if (erro.code === 'P2025') return new ModalidadeNaoEncontradaError();
    }
    return erro;
  }
}
