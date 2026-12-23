import { Body, Controller, Delete, Get, HttpCode, Param, ParseUUIDPipe, Patch, Post, UsePipes, ValidationPipe } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Perfil } from '../domain/perfil.js';
import { UsuariosService } from '../application/usuarios.service.js';
import { AtualizarAnalistaDto, CriarAnalistaDto } from './dto/usuario.dto.js';

// TODO: proteger com autenticação e perfil antes de publicar
@ApiTags('analistas')
@Controller('analistas')
@UsePipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }))
export class AnalistasController {
  constructor(private readonly usuarios: UsuariosService) {}

  @Post()
  criar(@Body() dto: CriarAnalistaDto) {
    return this.usuarios.criarAnalista(dto);
  }

  @Get()
  listar() {
    return this.usuarios.listar(Perfil.ANALYST);
  }

  @Get(':id')
  buscar(@Param('id', ParseUUIDPipe) id: string) {
    return this.usuarios.buscar(id, Perfil.ANALYST);
  }

  @Patch(':id')
  atualizar(@Param('id', ParseUUIDPipe) id: string, @Body() dto: AtualizarAnalistaDto) {
    return this.usuarios.atualizar(id, Perfil.ANALYST, dto);
  }

  @Delete(':id')
  @HttpCode(204)
  desativar(@Param('id', ParseUUIDPipe) id: string) {
    return this.usuarios.desativar(id, Perfil.ANALYST);
  }
}
