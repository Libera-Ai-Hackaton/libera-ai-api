import { Module } from '@nestjs/common';
import { PrismaModule } from '../../shared/infrastructure/prisma/prisma.module';
import { UsuariosService } from './application/usuarios.service.js';
import { CpfCriptoService } from './infrastructure/cpf-cripto.service.js';
import { AnalistasController } from './presentation/analistas.controller.js';
import { ClientesController } from './presentation/clientes.controller.js';
import { EmailModule } from '../email/email.module';

@Module({
  imports: [PrismaModule, EmailModule],
  controllers: [ClientesController, AnalistasController],
  providers: [UsuariosService, CpfCriptoService],
  exports: [UsuariosService, CpfCriptoService],
})
export class UsuariosModule {}