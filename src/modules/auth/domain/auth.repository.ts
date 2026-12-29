import { UsuarioAutenticavel } from './usuario-autenticavel';

export abstract class AuthRepository {
  abstract buscarPorEmail(email: string): Promise<UsuarioAutenticavel | null>;
  abstract reativar(id: string): Promise<void>;
}