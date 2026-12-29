import { BadRequestException, Injectable, UnauthorizedException } from '@nestjs/common';
import * as argon2 from 'argon2';
import { createHash, randomBytes } from 'node:crypto';
import { EmailService } from '../../email/application/email.service';
import { SenhaRepository } from '../domain/senha.repository';

const sha256 = (v: string) => createHash('sha256').update(v).digest('hex');

@Injectable()
export class SenhaService {
  constructor(
    private readonly repo: SenhaRepository,
    private readonly email: EmailService,
  ) {}

  async esqueciSenha(email: string): Promise<void> {
    const usuario = await this.repo.buscarAtivoPorEmail(email.trim().toLowerCase());
    if (!usuario) return; 

    const token = randomBytes(32).toString('hex');
    await this.repo.salvarToken(usuario.id, sha256(token), new Date(Date.now() + 30 * 60_000));
    void this.email.enviarRedefinicaoSenha(usuario.email, usuario.nome, token);
  }

  async redefinir(token: string, novaSenha: string): Promise<void> {
    const ok = await this.repo.redefinirComToken(sha256(token), await argon2.hash(novaSenha));
    if (!ok) throw new BadRequestException('Link inválido ou expirado');
  }

  async trocar(email: string, senhaAtual: string, novaSenha: string): Promise<void> {
    const usuario = await this.repo.buscarAtivoPorEmail(email.trim().toLowerCase());
    if (!usuario || !(await argon2.verify(usuario.senhaHash, senhaAtual))) {
      throw new UnauthorizedException('Credenciais inválidas');
    }
    if (senhaAtual === novaSenha) {
      throw new BadRequestException('A nova senha deve ser diferente da atual');
    }
    await this.repo.trocarSenha(usuario.id, await argon2.hash(novaSenha));
  }
}
