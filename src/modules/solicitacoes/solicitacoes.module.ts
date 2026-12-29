import { Module } from '@nestjs/common';
import { SolicitacoesService } from './application/solicitacoes.service.js';
import { SolicitacaoRepository } from './domain/solicitacao.repository.js';
import { PrismaSolicitacaoRepository } from './infrastructure/prisma-solicitacao.repository.js';
import { SolicitacoesController } from './presentation/solicitacoes.controller.js';
import { UsuariosModule } from '../usuarios/usuarios.module.js';

@Module({
  imports: [UsuariosModule],
  controllers: [SolicitacoesController],
  providers: [
    SolicitacoesService,
    { provide: SolicitacaoRepository, useClass: PrismaSolicitacaoRepository },
  ],
})
export class SolicitacoesModule {}
