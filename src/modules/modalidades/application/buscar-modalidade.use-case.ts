import { Injectable } from '@nestjs/common';
import type { Modalidade } from '../domain/modalidade';
import { ModalidadeNaoEncontradaError } from '../domain/modalidade.errors';
import { ModalidadeRepository } from '../domain/modalidade.repository';

@Injectable()
export class BuscarModalidadeUseCase {
  constructor(private readonly repository: ModalidadeRepository) {}

  async execute(id: string): Promise<Modalidade> {
    const modalidade = await this.repository.buscarPorId(id);
    if (!modalidade) throw new ModalidadeNaoEncontradaError();
    return modalidade;
  }
}
