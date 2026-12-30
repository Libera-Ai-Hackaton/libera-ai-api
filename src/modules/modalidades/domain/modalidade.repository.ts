import type { DadosModalidade, Modalidade } from './modalidade';

export abstract class ModalidadeRepository {
  abstract listar(nome?: string): Promise<Modalidade[]>;
  abstract buscarPorId(id: string): Promise<Modalidade | null>;
  abstract criar(dados: DadosModalidade): Promise<Modalidade>;
  abstract atualizar(id: string, dados: Partial<DadosModalidade>): Promise<Modalidade>;
  abstract excluir(id: string): Promise<void>;
}
