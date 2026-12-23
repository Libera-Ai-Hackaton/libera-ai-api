import { Module } from '@nestjs/common';
import { PrismaModule } from '../../shared/infrastructure/prisma/prisma.module';
import { UsuariosService } from './application/usuarios.service.js';
import { CpfCriptoService } from './infrastructure/cpf-cripto.service.js';
import { AnalistasController } from './presentation/analistas.controller.js';
import { ClientesController } from './presentation/clientes.controller.js';

@Module({
  imports: [PrismaModule], // é isto que resolve o erro
  controllers: [ClientesController, AnalistasController],
  providers: [UsuariosService, CpfCriptoService],
  exports: [UsuariosService],
})
export class UsuariosModule {}