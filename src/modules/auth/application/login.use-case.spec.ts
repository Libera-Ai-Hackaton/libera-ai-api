import { UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as argon2 from 'argon2';
import { AuthRepository } from '../domain/auth.repository';
import { UsuarioAutenticavel } from '../domain/usuario-autenticavel';
import { LoginUseCase } from './login.use-case';

describe('LoginUseCase', () => {
  const jwt = new JwtService({ secret: 'segredo-de-teste' });
  let senhaHash: string;
  let usuario: UsuarioAutenticavel;
  let reativados: string[];
  let useCase: LoginUseCase;

  beforeAll(async () => {
    senhaHash = await argon2.hash('Senha@123');
  });

  // Estado novo a cada teste, para um não interferir no outro.
  beforeEach(() => {
    usuario = {
      id: 'u1',
      nome: 'Ana',
      email: 'ana@teste.com',
      senhaHash,
      perfil: 'ANALYST',
      ativo: true,
    };
    reativados = [];
    const repository: AuthRepository = {
      buscarPorEmail: async (email) => (email === usuario.email ? usuario : null),
      reativar: async (id) => {
        reativados.push(id);
      },
    };
    useCase = new LoginUseCase(repository, jwt);
  });

  it('devolve um token com o id e o perfil', async () => {
    const resultado = await useCase.executar(' ANA@teste.com ', 'Senha@123');
    const payload = await jwt.verifyAsync(resultado.accessToken);

    expect(payload).toMatchObject({ sub: 'u1', perfil: 'ANALYST' });
    expect(resultado.usuario).not.toHaveProperty('senhaHash');
    expect(reativados).toEqual([]);
  });

  it.each([
    ['ana@teste.com', 'errada'],
    ['ninguem@teste.com', 'Senha@123'],
  ])('recusa credenciais inválidas (%s)', async (email, senha) => {
    await expect(useCase.executar(email, senha)).rejects.toThrow(UnauthorizedException);
  });

  it('reativa o cliente desativado que acerta a senha', async () => {
    usuario.perfil = 'CLIENT';
    usuario.ativo = false;

    const resultado = await useCase.executar('ana@teste.com', 'Senha@123');

    expect(resultado.accessToken).toBeDefined();
    expect(reativados).toEqual(['u1']);
  });

  it('não reativa o cliente desativado que erra a senha', async () => {
    usuario.perfil = 'CLIENT';
    usuario.ativo = false;

    await expect(useCase.executar('ana@teste.com', 'errada')).rejects.toThrow(
      UnauthorizedException,
    );
    expect(reativados).toEqual([]);
  });

  it('não reativa analista desativado', async () => {
    usuario.ativo = false;

    await expect(useCase.executar('ana@teste.com', 'Senha@123')).rejects.toThrow(
      UnauthorizedException,
    );
    expect(reativados).toEqual([]);
  });
});