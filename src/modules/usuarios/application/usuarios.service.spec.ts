import { ConflictException, NotFoundException, UnprocessableEntityException } from '@nestjs/common';
import { verify } from 'argon2';
import { Prisma } from '../../../generated/prisma/client.js';
import { UsuariosService } from './usuarios.service.js';

// Dublês simples: sem banco, sem chaves reais e sem envio de e-mail
function montar() {
  const linhas: any[] = [];
  const estado = { duplicado: false };
  const emails = { boasVindas: [] as string[][], senhaTemporaria: [] as string[][] };
  const filtrar = (where: any) =>
    linhas.filter((u) => Object.entries(where).every(([k, v]) => u[k] === v));
  const conferir = () => {
    if (estado.duplicado) {
      throw new Prisma.PrismaClientKnownRequestError('duplicado', { code: 'P2002', clientVersion: 'teste' });
    }
  };
  const definidos = (data: any) =>
    Object.fromEntries(Object.entries(data).filter(([, v]) => v !== undefined));
  const prisma = {
    usuario: {
      create: async ({ data }: any) => {
        conferir();
        const linha = {
          id: `id-${linhas.length + 1}`, ativo: true, criadoEm: new Date(), ...data,
          salario: data.salario ? new Prisma.Decimal(data.salario) : null,
        };
        linhas.push(linha);
        return linha;
      },
      findMany: async ({ where }: any) => filtrar(where),
      findFirst: async ({ where }: any) => filtrar(where)[0] ?? null,
      update: async ({ where, data }: any) => {
        conferir();
        return Object.assign(filtrar(where)[0], definidos(data));
      },
    },
  };
  const cripto = {
    cifrar: (v: string) => `cifrado:${v}`,
    decifrar: (v: string) => v.replace('cifrado:', ''),
    hash: (v: string) => `hash:${v}`,
  };
  const email = {
    enviarBoasVindas: async (...args: string[]) => void emails.boasVindas.push(args),
    enviarSenhaTemporaria: async (...args: string[]) => void emails.senhaTemporaria.push(args),
  };
  const service = new UsuariosService(prisma as any, cripto as any, email as any);
  return { service, linhas, estado, emails };
}

const analista = { nome: 'Ana', email: 'ana@teste.com' };
const cliente = { nome: 'Cli', email: 'cli@teste.com', senha: 'senha1234', cpf: '529.982.247-25', salario: '3500.50' };

describe.each([
  { perfil: 'CLIENT' as const, outro: 'ANALYST' as const, criar: (s: UsuariosService) => s.criarCliente(cliente as any) },
  { perfil: 'ANALYST' as const, outro: 'CLIENT' as const, criar: (s: UsuariosService) => s.criarAnalista(analista as any) },
])('UsuariosService ($perfil)', ({ perfil, outro, criar }) => {
  it('cria com o perfil certo, sem guardar a senha pura', async () => {
    const { service, linhas } = montar();
    const resposta: any = await criar(service);
    expect(resposta.perfil).toBe(perfil);
    expect(resposta).not.toHaveProperty('senhaHash');
    expect(linhas[0].senhaHash).toMatch(/^\$argon2/);
    expect(linhas[0]).not.toHaveProperty('senha');
  });

  it('transforma duplicidade em conflito ao criar e ao atualizar', async () => {
    const { service, estado } = montar();
    const { id }: any = await criar(service);
    estado.duplicado = true;
    await expect(criar(service)).rejects.toThrow(ConflictException);
    await expect(service.atualizar(id, perfil, { email: 'x@teste.com' } as any)).rejects.toThrow(ConflictException);
  });

  it('lista só os ativos do perfil, sem salário', async () => {
    const { service } = montar();
    await criar(service);
    const lista: any[] = await service.listar(perfil);
    expect(lista).toHaveLength(1);
    expect(lista[0].salario).toBeUndefined();
    await expect(service.listar(outro)).resolves.toEqual([]);
  });

  it('busca por id e não encontra pelo outro perfil', async () => {
    const { service } = montar();
    const { id }: any = await criar(service);
    await expect(service.buscar(id, perfil)).resolves.toMatchObject({ id });
    await expect(service.buscar(id, outro)).rejects.toThrow(NotFoundException);
  });

  it('atualiza nome e senha', async () => {
    const { service, linhas } = montar();
    const { id }: any = await criar(service);
    const hashAnterior = linhas[0].senhaHash;
    await expect(
      service.atualizar(id, perfil, { nome: 'Novo', senha: 'outrasenha1' } as any),
    ).resolves.toMatchObject({ nome: 'Novo' });
    expect(linhas[0].senhaHash).not.toBe(hashAnterior);
  });

  it('desativa e depois não permite buscar, atualizar ou desativar', async () => {
    const { service, linhas } = montar();
    const { id }: any = await criar(service);
    await service.desativar(id, perfil);
    expect(linhas[0].ativo).toBe(false);
    await expect(service.buscar(id, perfil)).rejects.toThrow(NotFoundException);
    await expect(service.atualizar(id, perfil, { nome: 'X' } as any)).rejects.toThrow(NotFoundException);
    await expect(service.desativar(id, perfil)).rejects.toThrow(NotFoundException);
  });
});

describe('UsuariosService: regras do cliente', () => {
  it('rejeita CPF inválido sem gravar', async () => {
    const { service, linhas } = montar();
    await expect(
      service.criarCliente({ ...cliente, cpf: '11111111111' } as any),
    ).rejects.toThrow(UnprocessableEntityException);
    expect(linhas).toHaveLength(0);
  });

  it('cifra o CPF e devolve mascarado', async () => {
    const { service, linhas } = montar();
    await expect(service.criarCliente(cliente as any)).resolves.toMatchObject({ cpf: '***.982.247-**', salario: '3500.50' });
    expect(linhas[0]).toMatchObject({ cpfCifrado: 'cifrado:52998224725', cpfHash: 'hash:52998224725' });
  });

  it('envia boas-vindas ao novo cliente', async () => {
    const { service, emails } = montar();
    await service.criarCliente(cliente as any);
    expect(emails.boasVindas).toEqual([['cli@teste.com', 'Cli']]);
  });
});

describe('UsuariosService: senha temporária do analista', () => {
  it('envia por e-mail a senha gravada e exige a troca', async () => {
    const { service, linhas, emails } = montar();
    await service.criarAnalista(analista as any);

    const [para, nome, senha] = emails.senhaTemporaria[0];
    expect([para, nome]).toEqual(['ana@teste.com', 'Ana']);
    expect(await verify(linhas[0].senhaHash, senha)).toBe(true);
    expect(linhas[0].deveTrocarSenha).toBe(true);
  });
});