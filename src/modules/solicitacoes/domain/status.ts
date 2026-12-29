export enum StatusSolicitacao {
  SOLICITADA = 'SOLICITADA',
  EM_ANALISE = 'EM_ANALISE',
  PENDENTE_DOCUMENTACAO = 'PENDENTE_DOCUMENTACAO',
  APROVADA = 'APROVADA',
  REPROVADA = 'REPROVADA',
  CONTRATADA = 'CONTRATADA',
  CANCELADA = 'CANCELADA',
}

export enum Risco {
  BAIXO = 'BAIXO',
  MEDIO = 'MEDIO',
  ALTO = 'ALTO',
}

const S = StatusSolicitacao;

const TRANSICOES: Record<StatusSolicitacao, StatusSolicitacao[]> = {
  [S.SOLICITADA]: [S.EM_ANALISE, S.CANCELADA],
  [S.EM_ANALISE]: [S.PENDENTE_DOCUMENTACAO, S.APROVADA, S.REPROVADA, S.CANCELADA],
  [S.PENDENTE_DOCUMENTACAO]: [S.EM_ANALISE, S.CANCELADA],
  [S.APROVADA]: [S.CONTRATADA, S.CANCELADA],
  [S.REPROVADA]: [],
  [S.CONTRATADA]: [],
  [S.CANCELADA]: [],
};

export function podeTransicionar(de: StatusSolicitacao, para: StatusSolicitacao): boolean {
  return TRANSICOES[de].includes(para);
}

export function estadoFinal(status: StatusSolicitacao): boolean {
  return TRANSICOES[status].length === 0;
}

/**
 * Status que o analista pode definir pela rota genérica.
 * APROVADA exige proposta e PENDENTE_DOCUMENTACAO exige pendência: terão rotas próprias.
 */
export const STATUS_DA_ROTA_GENERICA = [S.EM_ANALISE, S.REPROVADA] as const;
