import { normalizarTexto } from './normalizar-texto';

describe('normalizarTexto', () => {
  it('ignora acentos, cedilha e maiúsculas', () => {
    expect(normalizarTexto('Crédito com Garantia de IMÓVEL')).toBe(
      'credito com garantia de imovel',
    );
    expect(normalizarTexto('Antecipação')).toBe('antecipacao');
  });
});
