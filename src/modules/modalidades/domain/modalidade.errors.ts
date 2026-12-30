export abstract class ModalidadeError extends Error {}

export class ModalidadeNaoEncontradaError extends ModalidadeError {
  constructor() {
    super('Modalidade não encontrada');
  }
}

export class NomeDeModalidadeEmUsoError extends ModalidadeError {
  constructor() {
    super('Já existe uma modalidade com esse nome');
  }
}

export class ModalidadeComSolicitacoesError extends ModalidadeError {
  constructor() {
    super('Modalidade possui solicitações e não pode ser excluída');
  }
}

export class FaixaDeValoresInvalidaError extends ModalidadeError {}
