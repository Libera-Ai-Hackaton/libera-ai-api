import { SetMetadata } from '@nestjs/common';
import { Perfil } from '../../domain/usuario-autenticavel';

export const ROLES = 'roles';
export const Roles = (...perfis: Perfil[]) => SetMetadata(ROLES, perfis);