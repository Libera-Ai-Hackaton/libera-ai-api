import { randomUUID } from 'node:crypto';
import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { Prisma } from '../../src/generated/prisma/client';
import { ModalidadesModule } from '../../src/modules/modalidades/modalidades.module';
import { PrismaService } from '../../src/shared/infrastructure/prisma/prisma.service';

type Registro = Record<string, any>;

const erroPrisma = (code: string) =>
  new Prisma.PrismaClientKnownRequestError('erro', { code, clientVersion: 'teste' });

const decimais = (dados: Registro) => {
  const saida: Registro = {};
  for (const [chave, valor] of Object.entries(dados)) {
    if (valor === undefined) continue;
    saida[chave] = /^(taxa|valor)_/.test(chave) ? new Prisma.Decimal(valor) : valor;
  }
  return saida;
};

function criarPrismaEmMemoria(comSolicitacoes: Set<string>) {
  const registros = new Map<string, Registro>();
  const validarNome = (nome: string | undefined, id?: string) => {
    if ([...registros.values()].some((r) => r.nome === nome && r.id !== id)) {
      throw erroPrisma('P2002');
    }
  };
  const obter = (id: string) => {
    const registro = registros.get(id);
    if (!registro) throw erroPrisma('P2025');
    return registro;
  };

  return {
    modalidades: {
      findMany: async () =>
        [...registros.values()].sort((a, b) => a.nome.localeCompare(b.nome)),
      findUnique: async ({ where }: Registro) => registros.get(where.id) ?? null,
      create: async ({ data }: Registro) => {
        validarNome(data.nome);
        const registro = { id: randomUUID(), ...decimais(data) };
        registros.set(registro.id, registro);
        return registro;
      },
      update: async ({ where, data }: Registro) => {
        const atual = obter(where.id);
        validarNome(data.nome, where.id);
        const registro = { ...atual, ...decimais(data) };
        registros.set(where.id, registro);
        return registro;
      },
      delete: async ({ where }: Registro) => {
        obter(where.id);
        if (comSolicitacoes.has(where.id)) throw erroPrisma('P2003');
        registros.delete(where.id);
      },
    },
  };
}

const nova = {
  nome: 'Crédito consignado',
  taxaMensal: '0.018',
  valorMinimo: '1000',
  valorMaximo: '80000',
  prazoMaximoMeses: 84,
};

describe('Modalidades (e2e)', () => {
  let app: INestApplication;
  let comSolicitacoes: Set<string>;
  const http = () => request(app.getHttpServer());
  const criar = async (dados: object = nova) =>
    (await http().post('/modalidades').send(dados).expect(201)).body;

  beforeEach(async () => {
    comSolicitacoes = new Set();
    const modulo = await Test.createTestingModule({ imports: [ModalidadesModule] })
      .overrideProvider(PrismaService)
      .useValue(criarPrismaEmMemoria(comSolicitacoes))
      .compile();
    app = modulo.createNestApplication();
    await app.init();
  });

  afterEach(async () => {
    await app.close();
  });

  it('cria e devolve os valores como texto decimal', async () => {
    const criada = await criar();

    expect(criada).toMatchObject({
      nome: 'Crédito consignado',
      taxaMensal: '0.018000',
      valorMinimo: '1000.00',
      valorMaximo: '80000.00',
      prazoMaximoMeses: 84,
    });
  });

  it.each(['credito', 'CRÉDITO', 'consig'])('filtra pelo nome com "%s"', async (nome) => {
    await criar();
    await criar({ ...nova, nome: 'Empréstimo pessoal' });

    const { body } = await http().get('/modalidades').query({ nome }).expect(200);

    expect(body.map((m: Registro) => m.nome)).toEqual(['Crédito consignado']);
  });

  it('lista tudo em ordem de nome quando não há filtro', async () => {
    await criar({ ...nova, nome: 'Veículo' });
    await criar();

    const { body } = await http().get('/modalidades').expect(200);

    expect(body.map((m: Registro) => m.nome)).toEqual(['Crédito consignado', 'Veículo']);
  });

  it('devolve lista vazia quando nada corresponde', async () => {
    await criar();

    await http().get('/modalidades').query({ nome: 'xyz' }).expect(200, []);
  });

  it('busca, atualiza e exclui', async () => {
    const { id } = await criar();

    await http().get(`/modalidades/${id}`).expect(200);
    const { body } = await http()
      .patch(`/modalidades/${id}`)
      .send({ prazoMaximoMeses: 96 })
      .expect(200);
    expect(body).toMatchObject({ prazoMaximoMeses: 96, nome: nova.nome });
    await http().delete(`/modalidades/${id}`).expect(204);
    await http().get(`/modalidades/${id}`).expect(404);
  });

  it.each([
    ['nome vazio', { nome: '   ' }],
    ['nome com mais de 100 caracteres', { nome: 'a'.repeat(101) }],
    ['dinheiro como número', { valorMinimo: 1000 }],
    ['taxa negativa', { taxaMensal: '-0.01' }],
    ['prazo zero', { prazoMaximoMeses: 0 }],
    ['campo desconhecido', { extra: true }],
  ])('responde 400 para %s', async (_caso, alteracao) => {
    await http()
      .post('/modalidades')
      .send({ ...nova, ...alteracao })
      .expect(400);
  });

  it('responde 400 para null na atualização e id que não é UUID', async () => {
    const { id } = await criar();

    await http().patch(`/modalidades/${id}`).send({ nome: null }).expect(400);
    await http().get('/modalidades/123').expect(400);
  });

  it('responde 422 para faixa de valores inválida', async () => {
    await http()
      .post('/modalidades')
      .send({ ...nova, valorMinimo: '90000' })
      .expect(422);
  });

  it('responde 404 para id inexistente', async () => {
    const id = randomUUID();

    await http().get(`/modalidades/${id}`).expect(404);
    await http().patch(`/modalidades/${id}`).send({ nome: 'A' }).expect(404);
    await http().delete(`/modalidades/${id}`).expect(404);
  });

  it('responde 409 para nome repetido', async () => {
    await criar();

    await http().post('/modalidades').send(nova).expect(409);
  });

  it('responde 409 ao excluir modalidade com solicitações', async () => {
    const { id } = await criar();
    comSolicitacoes.add(id);

    await http().delete(`/modalidades/${id}`).expect(409);
  });
});
