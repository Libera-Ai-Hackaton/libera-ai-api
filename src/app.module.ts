import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { PrismaModule } from './shared/infrastructure/prisma/prisma.module.js';
import { UsuariosModule } from './modules/usuarios/usuarios.module.js';
import { AuthModule } from './modules/auth/auth.module.js';
import { SolicitacoesModule } from './modules/solicitacoes/solicitacoes.module.js';
import { ModalidadesModule } from './modules/modalidades/modalidades.module.js';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    PrismaModule,
    AuthModule,
    UsuariosModule,
    SolicitacoesModule,
    ModalidadesModule
  ],
})
export class AppModule {}