import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../shared/infrastructure/prisma/prisma.service.js';
import type { Modalidade } from '../domain/modalidade.js';
import { ModalidadeRepository } from '../domain/modalidade.repository.js';

@Injectable()
export class PrismaModalidadeRepository extends ModalidadeRepository {
  constructor(private readonly prisma: PrismaService) {
    super();
  }

  async listar(): Promise<Modalidade[]> {
    const registros = await this.prisma.modalidades.findMany({ orderBy: { nome: 'asc' } });

    return registros.map((r) => ({
      id: r.id,
      nome: r.nome,
      taxaMensal: r.taxa_mensal.toFixed(6),
      valorMinimo: r.valor_minimo.toFixed(2),
      valorMaximo: r.valor_maximo.toFixed(2),
      prazoMaximoMeses: r.prazo_maximo_meses,
    }));
  }
}