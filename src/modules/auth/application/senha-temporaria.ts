import { randomBytes } from 'node:crypto';

export const gerarSenhaTemporaria = () => randomBytes(12).toString('base64url');
