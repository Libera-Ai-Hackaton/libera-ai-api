import { Body, Controller, Delete, Get, HttpCode, Param, ParseUUIDPipe, Patch, Post, UsePipes, ValidationPipe } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Perfil } from '../domain/perfil.js';
import { UsuariosService } from '../application/usuarios.service.js';
import { AtualizarClienteDto, CriarClienteDto } from './dto/usuario.dto.js';
import { Public } from '../../auth/presentation/decorators/public.decorator.js';

// TODO: proteger com autenticação e perfil antes de publicar
@ApiTags('clientes')
@Controller('clientes')
@UsePipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }))
export class ClientesController {
  constructor(private readonly usuarios: UsuariosService) {}

  @Public()
  @Post()
  criar(@Body() dto: CriarClienteDto) {
    return this.usuarios.criarCliente(dto);
  }

  @Get()
  listar() {
    return this.usuarios.listar(Perfil.CLIENT);
  }

  @Get(':id')
  buscar(@Param('id', ParseUUIDPipe) id: string) {
    return this.usuarios.buscar(id, Perfil.CLIENT);
  }

  @Patch(':id')
  atualizar(@Param('id', ParseUUIDPipe) id: string, @Body() dto: AtualizarClienteDto) {
    return this.usuarios.atualizar(id, Perfil.CLIENT, dto);
  }

  @Delete(':id')
  @HttpCode(204)
  desativar(@Param('id', ParseUUIDPipe) id: string) {
    return this.usuarios.desativar(id, Perfil.CLIENT);
  }
}
