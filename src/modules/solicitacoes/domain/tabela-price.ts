import { Decimal } from 'decimal.js';

const LIMITE_COMPROMETIMENTO = new Decimal('0.30');

/** PMT = PV * i / (1 - (1 + i)^-n), arredondado para centavos (meio para cima). */
export function calcularParcela(valor: Decimal, taxaMensal: Decimal, parcelas: number): Decimal {
  const pmt = taxaMensal.isZero()
    ? valor.div(parcelas)
    : valor.mul(taxaMensal).div(new Decimal(1).minus(taxaMensal.plus(1).pow(-parcelas)));
  return pmt.toDecimalPlaces(2, Decimal.ROUND_HALF_UP);
}

export function excedeLimiteRenda(parcela: Decimal, renda: Decimal): boolean {
  return parcela.gt(renda.mul(LIMITE_COMPROMETIMENTO));
}

export function calcularValorTotal(parcela: Decimal, parcelas: number): Decimal {
  return parcela.mul(parcelas);
}
