import { Injectable } from '@nestjs/common';
import { ModalidadeRepository } from '../domain/modalidade.repository.js';

@Injectable()
export class ListarModalidadesUseCase {
  constructor(private readonly modalidades: ModalidadeRepository) {}

  executar() {
    return this.modalidades.listar();
  }
}