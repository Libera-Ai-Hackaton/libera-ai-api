import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ModalidadesModule } from './modules/modalidades/modalidades.module.js';
import { PrismaModule } from './shared/infrastructure/prisma/prisma.module.js';

@Module({
  imports: [ConfigModule.forRoot({ isGlobal: true }), PrismaModule, ModalidadesModule],
})
export class AppModule {}