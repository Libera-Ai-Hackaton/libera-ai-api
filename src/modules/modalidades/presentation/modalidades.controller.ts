import { Controller, Get } from '@nestjs/common';
import { ListarModalidadesUseCase } from '../application/listar-modalidades.use-case.js';

@Controller('modalidades')
export class ModalidadesController {
  constructor(private readonly listarModalidades: ListarModalidadesUseCase) {}

  @Get()
  listar() {
    return this.listarModalidades.executar();
  }
}