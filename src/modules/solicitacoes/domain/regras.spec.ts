import { Decimal } from 'decimal.js';
import { calcularParcela, excedeLimiteRenda } from './tabela-price.js';
import { podeTransicionar, StatusSolicitacao as S } from './status.js';

describe('Tabela Price', () => {
  it('calcula o exemplo do edital', () => {
    const pmt = calcularParcela(new Decimal(10000), new Decimal('0.02'), 12);
    expect(pmt.toFixed(2)).toBe('945.60');
  });

  it('divide o valor quando a taxa é zero', () => {
    expect(calcularParcela(new Decimal(1200), new Decimal(0), 12).toFixed(2)).toBe('100.00');
  });

  it('alerta somente acima de 30% da renda', () => {
    expect(excedeLimiteRenda(new Decimal('300.00'), new Decimal(1000))).toBe(false);
    expect(excedeLimiteRenda(new Decimal('300.01'), new Decimal(1000))).toBe(true);
  });
});

describe('Transições de status', () => {
  it('segue o fluxo permitido', () => {
    expect(podeTransicionar(S.SOLICITADA, S.EM_ANALISE)).toBe(true);
    expect(podeTransicionar(S.SOLICITADA, S.APROVADA)).toBe(false);
  });

  it.each([S.REPROVADA, S.CONTRATADA, S.CANCELADA])('%s é estado final', (final) => {
    for (const destino of Object.values(S)) {
      expect(podeTransicionar(final, destino)).toBe(false);
    }
  });
});
