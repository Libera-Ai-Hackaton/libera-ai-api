import { Decimal } from 'decimal.js';
import { FaixaDeValoresInvalidaError } from './modalidade.errors';

/** Valores e taxa trafegam como string para nunca passar por ponto flutuante. */
export interface DadosModalidade {
  nome: string;
  taxaMensal: string;
  valorMinimo: string;
  valorMaximo: string;
  prazoMaximoMeses: number;
}

export interface Modalidade extends DadosModalidade {
  id: string;
}

export function validarFaixaDeValores(valorMinimo: string, valorMaximo: string): void {
  const minimo = new Decimal(valorMinimo);

  if (minimo.lte(0)) {
    throw new FaixaDeValoresInvalidaError('O valor mínimo deve ser maior que zero');
  }
  if (minimo.gt(valorMaximo)) {
    throw new FaixaDeValoresInvalidaError('O valor mínimo não pode ser maior que o máximo');
  }
}
