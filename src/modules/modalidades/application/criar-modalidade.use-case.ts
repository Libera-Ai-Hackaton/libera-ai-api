import { Injectable } from '@nestjs/common';
import { validarFaixaDeValores, type DadosModalidade, type Modalidade } from '../domain/modalidade';
import { ModalidadeRepository } from '../domain/modalidade.repository';

@Injectable()
export class CriarModalidadeUseCase {
  constructor(private readonly repository: ModalidadeRepository) {}

  async execute(dados: DadosModalidade): Promise<Modalidade> {
    validarFaixaDeValores(dados.valorMinimo, dados.valorMaximo);
    return this.repository.criar(dados);
  }
}
