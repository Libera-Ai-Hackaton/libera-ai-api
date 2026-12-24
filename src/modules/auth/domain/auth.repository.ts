import { UsuarioAutenticavel } from './usuario-autenticavel';

// Porta: o caso de uso depende disto, não do Prisma.
export abstract class AuthRepository {
  abstract buscarPorEmail(email: string): Promise<UsuarioAutenticavel | null>;
  abstract reativar(id: string): Promise<void>;
}