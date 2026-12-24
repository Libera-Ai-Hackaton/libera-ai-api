import 'dotenv/config';
import { randomBytes } from 'node:crypto';
import type { INestApplication, Type } from '@nestjs/common';
import { Test } from '@nestjs/testing';

export async function createTestApp(controllers: Type[] = []): Promise<INestApplication> {
  const url = process.env.DATABASE_URL_TEST;
  // Trava de segurança: nunca usar o banco de desenvolvimento por engano
  if (!url) throw new Error('Defina DATABASE_URL_TEST apontando para um banco só de testes');

  process.env.DATABASE_URL = url;
  process.env.CPF_ENCRYPTION_KEY = randomBytes(32).toString('base64');
  process.env.CPF_HMAC_KEY = randomBytes(32).toString('base64');
  process.env.JWT_SECRET = randomBytes(48).toString('base64');

  const { AppModule } = await import('../../src/app.module.js');
  const modulo = await Test.createTestingModule({ imports: [AppModule], controllers }).compile();
  const app = modulo.createNestApplication();
  await app.init();
  return app;
}