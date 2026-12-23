import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createCipheriv, createDecipheriv, createHmac, randomBytes } from 'node:crypto';

@Injectable()
export class CpfCriptoService {
  private readonly chave: Buffer;
  private readonly chaveHmac: Buffer;

  constructor(config: ConfigService) {
    this.chave = Buffer.from(config.getOrThrow<string>('CPF_ENCRYPTION_KEY'), 'base64');
    this.chaveHmac = Buffer.from(config.getOrThrow<string>('CPF_HMAC_KEY'), 'base64');
    if (this.chave.length !== 32 || this.chaveHmac.length !== 32) {
      throw new Error('As chaves de CPF devem ter 32 bytes em base64');
    }
  }

  cifrar(cpf: string): string {
    const iv = randomBytes(12);
    const cipher = createCipheriv('aes-256-gcm', this.chave, iv);
    const dados = Buffer.concat([cipher.update(cpf, 'utf8'), cipher.final()]);
    return Buffer.concat([iv, cipher.getAuthTag(), dados]).toString('base64');
  }

  decifrar(valor: string): string {
    const bytes = Buffer.from(valor, 'base64');
    const decipher = createDecipheriv('aes-256-gcm', this.chave, bytes.subarray(0, 12), {
      authTagLength: 16,
    });
    decipher.setAuthTag(bytes.subarray(12, 28));
    return Buffer.concat([decipher.update(bytes.subarray(28)), decipher.final()]).toString('utf8');
  }

  hash(cpf: string): string {
    return createHmac('sha256', this.chaveHmac).update(cpf).digest('hex');
  }
}
