import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../shared/infrastructure/prisma/prisma.service';
import { AuthRepository } from '../domain/auth.repository';
import { Perfil, UsuarioAutenticavel } from '../domain/usuario-autenticavel';

@Injectable()
export class PrismaAuthRepository extends AuthRepository {
  constructor(private readonly prisma: PrismaService) {
    super();
  }

  async buscarPorEmail(email: string): Promise<UsuarioAutenticavel | null> {
    const usuario = await this.prisma.usuario.findUnique({
      where: { email },
      select: {
        id: true,
        nome: true,
        email: true,
        senhaHash: true,
        perfil: true,
        ativo: true,
        deveTrocarSenha: true,
      },
    });
    if (!usuario) return null;

    return {
      id: usuario.id,
      nome: usuario.nome,
      email: usuario.email,
      senhaHash: usuario.senhaHash,
      perfil: usuario.perfil as Perfil,
      ativo: usuario.ativo,
      deveTrocarSenha: usuario.deveTrocarSenha,
    };
  }

  async reativar(id: string): Promise<void> {
    await this.prisma.usuario.update({
      where: { id },
      data: { ativo: true },
    });
  }
}
