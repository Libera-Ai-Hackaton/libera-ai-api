import { AtualizarModalidadeUseCase } from './atualizar-modalidade.use-case';
import { BuscarModalidadeUseCase } from './buscar-modalidade.use-case';
import { CriarModalidadeUseCase } from './criar-modalidade.use-case';
import { ExcluirModalidadeUseCase } from './excluir-modalidade.use-case';
import { ListarModalidadesUseCase } from './listar-modalidades.use-case';
import type { DadosModalidade } from '../domain/modalidade';
import {
  FaixaDeValoresInvalidaError,
  ModalidadeNaoEncontradaError,
} from '../domain/modalidade.errors';
import type { ModalidadeRepository } from '../domain/modalidade.repository';

const dados: DadosModalidade = {
  nome: 'Empréstimo pessoal',
  taxaMensal: '0.020000',
  valorMinimo: '1000.00',
  valorMaximo: '50000.00',
  prazoMaximoMeses: 48,
};
const modalidade = { id: 'id-1', ...dados };

function criarRepositorio() {
  const chamadas: unknown[][] = [];
  const repository: ModalidadeRepository = {
    listar: async (nome) => {
      chamadas.push(['listar', nome]);
      return [modalidade];
    },
    buscarPorId: async (id) => (id === modalidade.id ? modalidade : null),
    criar: async (novos) => {
      chamadas.push(['criar', novos]);
      return { id: 'id-2', ...novos };
    },
    atualizar: async (id, novos) => {
      chamadas.push(['atualizar', id, novos]);
      return { ...modalidade, ...novos };
    },
    excluir: async (id) => {
      chamadas.push(['excluir', id]);
    },
  };
  return { repository, chamadas };
}

describe('Casos de uso de modalidades', () => {
  it('cria uma modalidade válida', async () => {
    const { repository } = criarRepositorio();

    const criada = await new CriarModalidadeUseCase(repository).execute(dados);

    expect(criada).toEqual({ id: 'id-2', ...dados });
  });

  it.each([
    ['mínimo maior que o máximo', '60000.00'],
    ['mínimo zero', '0.00'],
  ])('não cria com %s', async (_caso, valorMinimo) => {
    const { repository, chamadas } = criarRepositorio();
    const useCase = new CriarModalidadeUseCase(repository);

    await expect(useCase.execute({ ...dados, valorMinimo })).rejects.toThrow(
      FaixaDeValoresInvalidaError,
    );
    expect(chamadas).toHaveLength(0);
  });

  it('aceita mínimo igual ao máximo', async () => {
    const { repository } = criarRepositorio();
    const useCase = new CriarModalidadeUseCase(repository);

    await expect(
      useCase.execute({ ...dados, valorMinimo: '50000.00' }),
    ).resolves.toBeDefined();
  });

  it.each([
    [undefined, undefined],
    ['   ', undefined],
    ['  pessoal ', 'pessoal'],
  ])('lista tratando o filtro %j', async (filtro, esperado) => {
    const { repository, chamadas } = criarRepositorio();

    await new ListarModalidadesUseCase(repository).execute(filtro);

    expect(chamadas).toEqual([['listar', esperado]]);
  });

  it('busca por id', async () => {
    const { repository } = criarRepositorio();

    await expect(new BuscarModalidadeUseCase(repository).execute('id-1')).resolves.toEqual(
      modalidade,
    );
  });

  it('lança erro ao buscar id inexistente', async () => {
    const { repository } = criarRepositorio();

    await expect(new BuscarModalidadeUseCase(repository).execute('x')).rejects.toThrow(
      ModalidadeNaoEncontradaError,
    );
  });

  it('atualiza parcialmente', async () => {
    const { repository } = criarRepositorio();

    const atualizada = await new AtualizarModalidadeUseCase(repository).execute('id-1', {
      nome: 'Consignado',
    });

    expect(atualizada).toEqual({ ...modalidade, nome: 'Consignado' });
  });

  it('valida a atualização parcial contra os valores gravados', async () => {
    const { repository, chamadas } = criarRepositorio();
    const useCase = new AtualizarModalidadeUseCase(repository);

    await expect(useCase.execute('id-1', { valorMaximo: '500.00' })).rejects.toThrow(
      FaixaDeValoresInvalidaError,
    );
    expect(chamadas).toHaveLength(0);
  });

  it('não atualiza id inexistente', async () => {
    const { repository } = criarRepositorio();

    await expect(
      new AtualizarModalidadeUseCase(repository).execute('x', { nome: 'A' }),
    ).rejects.toThrow(ModalidadeNaoEncontradaError);
  });

  it('exclui pelo id', async () => {
    const { repository, chamadas } = criarRepositorio();

    await new ExcluirModalidadeUseCase(repository).execute('id-1');

    expect(chamadas).toEqual([['excluir', 'id-1']]);
  });
});
