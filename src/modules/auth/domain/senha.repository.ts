export interface UsuarioSenha {
  id: string;
  nome: string;
  email: string;
  senhaHash: string;
}

export abstract class SenhaRepository {
  abstract buscarAtivoPorEmail(email: string): Promise<UsuarioSenha | null>;
  abstract salvarToken(usuarioId: string, tokenHash: string, expiraEm: Date): Promise<void>;
  /** Consome o token e troca a senha na mesma transação. */
  abstract redefinirComToken(tokenHash: string, senhaHash: string): Promise<boolean>;
  abstract trocarSenha(usuarioId: string, senhaHash: string): Promise<void>;
}
