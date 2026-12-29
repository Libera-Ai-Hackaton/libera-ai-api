import { jest } from '@jest/globals';
import { BadRequestException, UnauthorizedException } from '@nestjs/common';
import * as argon2 from 'argon2';
import { createHash } from 'node:crypto';
import { SenhaService } from './senha.service';

const sha256 = (v: string) => createHash('sha256').update(v).digest('hex');

describe('SenhaService', () => {
  let repo: any;
  let email: any;
  let service: SenhaService;
  let usuario: any;

  beforeEach(async () => {
    usuario = { id: 'u1', nome: 'Ana', email: 'ana@teste.com', senhaHash: await argon2.hash('SenhaAtual1') };
    repo = {
      buscarAtivoPorEmail: jest.fn<any>().mockResolvedValue(usuario),
      salvarToken: jest.fn<any>(),
      redefinirComToken: jest.fn<any>().mockResolvedValue(true),
      trocarSenha: jest.fn<any>(),
    };
    email = { enviarRedefinicaoSenha: jest.fn<any>() };
    service = new SenhaService(repo, email);
  });

  describe('esqueciSenha', () => {
    it('salva o hash do token e envia o token original por e-mail', async () => {
      const antes = Date.now();
      await service.esqueciSenha('  ANA@teste.com ');

      expect(repo.buscarAtivoPorEmail).toHaveBeenCalledWith('ana@teste.com');
      const token = email.enviarRedefinicaoSenha.mock.calls[0][2];
      const [id, hash, expiraEm] = repo.salvarToken.mock.calls[0];
      expect(id).toBe('u1');
      expect(hash).toBe(sha256(token));
      expect(expiraEm.getTime() - antes).toBeGreaterThanOrEqual(30 * 60_000);
      expect(expiraEm.getTime() - antes).toBeLessThan(31 * 60_000);
    });

    it('não revela e-mail inexistente', async () => {
      repo.buscarAtivoPorEmail.mockResolvedValue(null);

      await expect(service.esqueciSenha('x@y.com')).resolves.toBeUndefined();
      expect(repo.salvarToken).not.toHaveBeenCalled();
      expect(email.enviarRedefinicaoSenha).not.toHaveBeenCalled();
    });
  });

  describe('redefinir', () => {
    it('busca pelo hash do token e grava a senha com hash', async () => {
      await service.redefinir('abc', 'NovaSenha123');

      const [tokenHash, senhaHash] = repo.redefinirComToken.mock.calls[0];
      expect(tokenHash).toBe(sha256('abc'));
      expect(await argon2.verify(senhaHash, 'NovaSenha123')).toBe(true);
    });

    it('rejeita token inválido, usado ou expirado', async () => {
      repo.redefinirComToken.mockResolvedValue(false);

      await expect(service.redefinir('abc', 'NovaSenha123')).rejects.toThrow(BadRequestException);
    });
  });

  describe('trocar', () => {
    it('troca a senha quando a atual está correta', async () => {
      await service.trocar('ana@teste.com', 'SenhaAtual1', 'NovaSenha123');

      const [id, hash] = repo.trocarSenha.mock.calls[0];
      expect(id).toBe('u1');
      expect(await argon2.verify(hash, 'NovaSenha123')).toBe(true);
    });

    it('rejeita senha atual errada', async () => {
      await expect(service.trocar('ana@teste.com', 'errada', 'NovaSenha123')).rejects.toThrow(UnauthorizedException);
      expect(repo.trocarSenha).not.toHaveBeenCalled();
    });

    it('rejeita nova senha igual à atual', async () => {
      await expect(service.trocar('ana@teste.com', 'SenhaAtual1', 'SenhaAtual1')).rejects.toThrow(BadRequestException);
      expect(repo.trocarSenha).not.toHaveBeenCalled();
    });
  });
});
