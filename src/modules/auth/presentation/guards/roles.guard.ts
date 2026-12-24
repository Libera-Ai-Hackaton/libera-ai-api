import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Perfil } from '../../domain/usuario-autenticavel';
import { ROLES } from '../decorators/roles.decorator';

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const perfis = this.reflector.getAllAndOverride<Perfil[]>(ROLES, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (!perfis) return true;

    const { user } = context.switchToHttp().getRequest();
    return !!user && perfis.includes(user.perfil);
  }
}