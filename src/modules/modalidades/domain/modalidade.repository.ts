import type { Modalidade } from './modalidade.js';

export abstract class ModalidadeRepository {
  abstract listar(): Promise<Modalidade[]>;
}