import { Module } from '@nestjs/common';
import { ListarModalidadesUseCase } from './application/listar-modalidades.use-case.js';
import { ModalidadeRepository } from './domain/modalidade.repository.js';
import { PrismaModalidadeRepository } from './infrastructure/prisma-modalidade.repository.js';
import { ModalidadesController } from './presentation/modalidades.controller.js';

@Module({
  controllers: [ModalidadesController],
  providers: [
    ListarModalidadesUseCase,
    { provide: ModalidadeRepository, useClass: PrismaModalidadeRepository },
  ],
})
export class ModalidadesModule {}