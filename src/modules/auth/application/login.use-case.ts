import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as argon2 from 'argon2';
import { AuthRepository } from '../domain/auth.repository';
import { Perfil } from '../../usuarios/domain/perfil';

@Injectable()
export class LoginUseCase {
  // Usado quando o e-mail não existe, para o tempo de resposta ser parecido.
  private readonly hashFalso = argon2.hash('senha-inexistente');

  constructor(
    private readonly repository: AuthRepository,
    private readonly jwt: JwtService,
  ) { }

  async executar(email: string, senha: string) {
    const usuario = await this.repository.buscarPorEmail(email.trim().toLowerCase());
    const hash = usuario?.senhaHash ?? (await this.hashFalso);
    const senhaConfere = await argon2.verify(hash, senha);

    if (!usuario || !senhaConfere) {
      throw new UnauthorizedException('E-mail ou senha inválidos');
    }

    if (!usuario.ativo) {
      if (usuario.perfil !== Perfil.CLIENT) {
        throw new UnauthorizedException('E-mail ou senha inválidos');
      }
      await this.repository.reativar(usuario.id);
    }

    const accessToken = await this.jwt.signAsync({ sub: usuario.id, perfil: usuario.perfil });

    return {
      accessToken,
      usuario: {
        id: usuario.id,
        nome: usuario.nome,
        email: usuario.email,
        perfil: usuario.perfil,
      },
    };
  }
}