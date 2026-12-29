import 'reflect-metadata';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { EsqueciSenhaDto, RedefinirSenhaDto } from './senha.dto';

describe('DTOs de senha', () => {
  it('rejeita e-mail com formato inválido', async () => {
    const erros = await validate(plainToInstance(EsqueciSenhaDto, { email: 'abc' }));
    expect(erros.map((e) => e.property)).toEqual(['email']);
  });

  it('rejeita nova senha com menos de 8 caracteres', async () => {
    const erros = await validate(plainToInstance(RedefinirSenhaDto, { token: 't', novaSenha: '1234567' }));
    expect(erros.map((e) => e.property)).toEqual(['novaSenha']);
  });
});
