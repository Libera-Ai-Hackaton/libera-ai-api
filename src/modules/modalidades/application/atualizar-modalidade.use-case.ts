import { Injectable } from '@nestjs/common';
import { validarFaixaDeValores, type DadosModalidade, type Modalidade } from '../domain/modalidade';
import { ModalidadeNaoEncontradaError } from '../domain/modalidade.errors';
import { ModalidadeRepository } from '../domain/modalidade.repository';

@Injectable()
export class AtualizarModalidadeUseCase {
  constructor(private readonly repository: ModalidadeRepository) {}

  async execute(id: string, dados: Partial<DadosModalidade>): Promise<Modalidade> {
    const atual = await this.repository.buscarPorId(id);
    if (!atual) throw new ModalidadeNaoEncontradaError();

    // Valida a faixa final, mesmo que só um dos limites tenha sido enviado
    validarFaixaDeValores(
      dados.valorMinimo ?? atual.valorMinimo,
      dados.valorMaximo ?? atual.valorMaximo,
    );
    return this.repository.atualizar(id, dados);
  }
}
