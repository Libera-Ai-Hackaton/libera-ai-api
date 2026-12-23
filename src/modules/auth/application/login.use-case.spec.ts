import { UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as argon2 from 'argon2';
import { AuthRepository } from '../domain/auth.repository';
import { UsuarioAutenticavel } from '../domain/usuario-autenticavel';
import { LoginUseCase } from './login.use-case';

describe('LoginUseCase', () => {
  const jwt = new JwtService({ secret: 'segredo-de-teste' });
  let usuario: UsuarioAutenticavel;
  let useCase: LoginUseCase;

  beforeAll(async () => {
    usuario = {
      id: 'u1',
      nome: 'Ana',
      email: 'ana@teste.com',
      senhaHash: await argon2.hash('Senha@123'),
      perfil: 'ANALYST',
    };
    const repository: AuthRepository = {
      buscarPorEmail: async (email) => (email === usuario.email ? usuario : null),
    };
    useCase = new LoginUseCase(repository, jwt);
  });

  it('devolve um token com o id e o perfil', async () => {
    const resultado = await useCase.executar(' ANA@teste.com ', 'Senha@123');
    const payload = await jwt.verifyAsync(resultado.accessToken);

    expect(payload).toMatchObject({ sub: 'u1', perfil: 'ANALYST' });
    expect(resultado.usuario).not.toHaveProperty('senhaHash');
  });

  it.each([
    ['ana@teste.com', 'errada'],
    ['ninguem@teste.com', 'Senha@123'],
  ])('recusa credenciais inválidas (%s)', async (email, senha) => {
    await expect(useCase.executar(email, senha)).rejects.toThrow(UnauthorizedException);
  });
});