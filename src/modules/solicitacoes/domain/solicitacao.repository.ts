import type { Decimal } from 'decimal.js';
import type { Risco, StatusSolicitacao } from './status.js';

export interface Solicitacao {
  id: string;
  clienteId: string;
  analistaId: string | null;
  modalidadeId: string;
  status: StatusSolicitacao;
  risco: Risco | null;
  valorSolicitado: Decimal;
  numeroParcelas: number;
  finalidade: string;
  rendaMensal: Decimal;
  taxaJuros: Decimal;
  valorParcela: Decimal;
  alertaRenda: boolean;
  solicitadoEm: Date;
  atualizadoEm: Date;
  codigo: number;
  valorTotal: Decimal;
}

export type NovaSolicitacao = Pick<
  Solicitacao,
  | 'clienteId'
  | 'modalidadeId'
  | 'valorSolicitado'
  | 'numeroParcelas'
  | 'finalidade'
  | 'rendaMensal'
  | 'taxaJuros'
  | 'valorParcela'
  | 'alertaRenda'
  | 'valorTotal'
>;

export interface Filtros {
  status?: StatusSolicitacao[];
  risco?: Risco;
  modalidadeId?: string;
  clienteId?: string;
  analistaId?: string;
  numeroParcelas?: number;
  alertaRenda?: boolean;
  finalidade?: string;
  valorMin?: number;
  valorMax?: number;
  rendaMin?: number;
  rendaMax?: number;
  solicitadoDe?: Date;
  solicitadoAte?: Date;
  pagina: number;
  limite: number;
  codigo?: number;
}

export interface MudancaStatus {
  id: string;
  de: StatusSolicitacao;
  para: StatusSolicitacao;
  usuarioId: string;
  observacao?: string;
}

export interface SolicitacaoDetalhada extends Solicitacao {
  cliente: {
    nome: string;
    email: string;
    cpf: string | null;
    dataNascimento: Date | null;
  };
  modalidade: { nome: string };
  analista: { nome: string } | null;
}

export abstract class SolicitacaoRepository {
  abstract criar(dados: NovaSolicitacao): Promise<Solicitacao>;
  abstract buscarPorId(id: string): Promise<Solicitacao | null>;
  abstract listar(filtros: Filtros): Promise<{ itens: Solicitacao[]; total: number }>;
  abstract atribuirAnalista(id: string, analistaId: string): Promise<void>;
  abstract definirRisco(id: string, risco: Risco): Promise<void>;
  abstract detalhar(solicitacao: Solicitacao): Promise<SolicitacaoDetalhada>
  abstract mudarStatus(mudanca: MudancaStatus): Promise<boolean>;

  abstract buscarModalidade(id: string): Promise<{
    taxaMensal: Decimal;
    valorMinimo: Decimal;
    valorMaximo: Decimal;
    prazoMaximoMeses: number;
  } | null>;
  abstract buscarUsuario(id: string): Promise<{
    perfil: string;
    ativo: boolean;
    salario: Decimal | null;
  } | null>;
}