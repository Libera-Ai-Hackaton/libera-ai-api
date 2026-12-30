import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  UseFilters,
  ValidationPipe,
  UsePipes,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Public } from '../../auth/presentation/decorators/public.decorator';
import { Roles } from '../../auth/presentation/decorators/roles.decorator';
import { Perfil } from '../../usuarios/domain/perfil';
import { AtualizarModalidadeUseCase } from '../application/atualizar-modalidade.use-case';
import { BuscarModalidadeUseCase } from '../application/buscar-modalidade.use-case';
import { CriarModalidadeUseCase } from '../application/criar-modalidade.use-case';
import { ExcluirModalidadeUseCase } from '../application/excluir-modalidade.use-case';
import { ListarModalidadesUseCase } from '../application/listar-modalidades.use-case';
import {
  AtualizarModalidadeDto,
  CriarModalidadeDto,
  FiltroModalidadesDto,
} from './dto/modalidade.dto';
import { ModalidadeErrorFilter } from './modalidade-error.filter';

@ApiTags('modalidades')
@Controller('modalidades')
@UseFilters(ModalidadeErrorFilter)
@UsePipes(new ValidationPipe({ transform: true, whitelist: true, forbidNonWhitelisted: true }))
export class ModalidadesController {
  constructor(
    private readonly listarModalidades: ListarModalidadesUseCase,
    private readonly buscarModalidade: BuscarModalidadeUseCase,
    private readonly criarModalidade: CriarModalidadeUseCase,
    private readonly atualizarModalidade: AtualizarModalidadeUseCase,
    private readonly excluirModalidade: ExcluirModalidadeUseCase,
  ) {}

  @Get()
  listar(@Query() filtro: FiltroModalidadesDto) {
    return this.listarModalidades.execute(filtro.nome);
  }

  @Get(':id')
  buscar(@Param('id', ParseUUIDPipe) id: string) {
    return this.buscarModalidade.execute(id);
  }

  @Roles(Perfil.ADMIN)
  @ApiBearerAuth()
  @Post()
  criar(@Body() dto: CriarModalidadeDto) {
    return this.criarModalidade.execute(dto);
  }

  @Roles(Perfil.ADMIN)
  @ApiBearerAuth()
  @Patch(':id')
  atualizar(@Param('id', ParseUUIDPipe) id: string, @Body() dto: AtualizarModalidadeDto) {
    return this.atualizarModalidade.execute(id, dto);
  }

  @Roles(Perfil.ADMIN)
  @ApiBearerAuth()
  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  excluir(@Param('id', ParseUUIDPipe) id: string) {
    return this.excluirModalidade.execute(id);
  }
}
