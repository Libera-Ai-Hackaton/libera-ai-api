import { Injectable } from '@nestjs/common';
import type { Modalidade } from '../domain/modalidade';
import { ModalidadeRepository } from '../domain/modalidade.repository';

@Injectable()
export class ListarModalidadesUseCase {
  constructor(private readonly repository: ModalidadeRepository) {}

  execute(nome?: string): Promise<Modalidade[]> {
    return this.repository.listar(nome?.trim() || undefined);
  }
}
