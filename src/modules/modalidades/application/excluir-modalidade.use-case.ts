import { Injectable } from '@nestjs/common';
import { ModalidadeRepository } from '../domain/modalidade.repository';

@Injectable()
export class ExcluirModalidadeUseCase {
  constructor(private readonly repository: ModalidadeRepository) {}

  execute(id: string): Promise<void> {
    return this.repository.excluir(id);
  }
}
