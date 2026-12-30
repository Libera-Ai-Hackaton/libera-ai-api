import { Module } from '@nestjs/common';
import { PrismaModule } from '../../shared/infrastructure/prisma/prisma.module';
import { AtualizarModalidadeUseCase } from './application/atualizar-modalidade.use-case';
import { BuscarModalidadeUseCase } from './application/buscar-modalidade.use-case';
import { CriarModalidadeUseCase } from './application/criar-modalidade.use-case';
import { ExcluirModalidadeUseCase } from './application/excluir-modalidade.use-case';
import { ListarModalidadesUseCase } from './application/listar-modalidades.use-case';
import { ModalidadeRepository } from './domain/modalidade.repository';
import { PrismaModalidadeRepository } from './infrastructure/prisma-modalidade.repository';
import { ModalidadesController } from './presentation/modalidades.controller';

@Module({
  imports: [PrismaModule],
  controllers: [ModalidadesController],
  providers: [
    ListarModalidadesUseCase,
    BuscarModalidadeUseCase,
    CriarModalidadeUseCase,
    AtualizarModalidadeUseCase,
    ExcluirModalidadeUseCase,
    { provide: ModalidadeRepository, useClass: PrismaModalidadeRepository },
  ],
})
export class ModalidadesModule {}
