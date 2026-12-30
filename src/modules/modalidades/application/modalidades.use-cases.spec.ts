import { AtualizarModalidadeUseCase } from './atualizar-modalidade.use-case';
import { CriarModalidadeUseCase } from './criar-modalidade.use-case';
import { FaixaDeValoresInvalidaError } from '../domain/modalidade.errors';
import type { ModalidadeRepository } from '../domain/modalidade.repository';

const modalidade = {
  id: 'id-1',
  nome: 'Empréstimo pessoal',
  taxaMensal: '0.020000',
  valorMinimo: '1000.00',
  valorMaximo: '50000.00',
  prazoMaximoMeses: 48,
};

describe('Casos de uso de modalidades', () => {
  it('não cria quando o mínimo é maior que o máximo', async () => {
    const repository = {} as ModalidadeRepository;
    const useCase = new CriarModalidadeUseCase(repository);

    await expect(
      useCase.execute({ ...modalidade, valorMinimo: '60000.00' }),
    ).rejects.toThrow(FaixaDeValoresInvalidaError);
  });

  it('valida a atualização parcial contra os valores já gravados', async () => {
    const repository = {
      buscarPorId: async () => modalidade,
    } as unknown as ModalidadeRepository;
    const useCase = new AtualizarModalidadeUseCase(repository);

    await expect(
      useCase.execute('id-1', { valorMaximo: '500.00' }),
    ).rejects.toThrow(FaixaDeValoresInvalidaError);
  });
});
