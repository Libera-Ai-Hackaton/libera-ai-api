export type Perfil = 'CLIENT' | 'ANALYST' | 'ADMIN';

export interface UsuarioAutenticavel {
  id: string;
  nome: string;
  email: string;
  senhaHash: string;
  perfil: Perfil;
  ativo: boolean;
  deveTrocarSenha: boolean;
}

export interface UsuarioAutenticado {
  id: string;
  perfil: Perfil;
}