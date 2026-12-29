import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../shared/infrastructure/prisma/prisma.service';
import { SenhaRepository, UsuarioSenha } from '../domain/senha.repository';

@Injectable()
export class PrismaSenhaRepository extends SenhaRepository {
  constructor(private readonly prisma: PrismaService) {
    super();
  }

  // Cliente inativo também pode recuperar a senha, para se reativar no login
  buscarAtivoPorEmail(email: string): Promise<UsuarioSenha | null> {
    return this.prisma.usuario.findFirst({
      where: { email, OR: [{ ativo: true }, { perfil: 'CLIENT' }] },
      select: { id: true, nome: true, email: true, senhaHash: true },
    });
  }

  async salvarToken(usuarioId: string, tokenHash: string, expiraEm: Date): Promise<void> {
    await this.prisma.$transaction([
      this.prisma.tokenRedefinicaoSenha.deleteMany({ where: { usuarioId } }),
      this.prisma.tokenRedefinicaoSenha.create({ data: { usuarioId, tokenHash, expiraEm } }),
    ]);
  }

  redefinirComToken(tokenHash: string, senhaHash: string): Promise<boolean> {
    return this.prisma.$transaction(async (tx) => {
      const registro = await tx.tokenRedefinicaoSenha.findUnique({ where: { tokenHash } });
      if (!registro) return false;

      const { count } = await tx.tokenRedefinicaoSenha.deleteMany({
        where: { tokenHash, expiraEm: { gt: new Date() } },
      });
      if (count !== 1) return false;

      await tx.usuario.update({
        where: { id: registro.usuarioId },
        data: { senhaHash, deveTrocarSenha: false },
      });
      return true;
    });
  }

  async trocarSenha(usuarioId: string, senhaHash: string): Promise<void> {
    await this.prisma.usuario.update({
      where: { id: usuarioId },
      data: { senhaHash, deveTrocarSenha: false },
    });
  }
}