import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  UsePipes,
  ValidationPipe,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../../auth/presentation/decorators/current-user.decorator.js';
import { Roles } from '../../auth/presentation/decorators/roles.decorator.js';
import { Ator, SolicitacoesService } from '../application/solicitacoes.service.js';
import {
  AtribuirAnalistaDto,
  CancelarDto,
  CriarSolicitacaoDto,
  DefinirRiscoDto,
  FiltrosDto,
  MudarStatusDto,
} from './dto/solicitacao.dto.js';

/** Ajuste aqui se o seu payload do JWT usar outros nomes. */
interface UsuarioToken {
  id?: string;
  sub?: string;
  perfil: string;
}
const ator = (u: UsuarioToken): Ator => ({ id: (u.id ?? u.sub)!, perfil: u.perfil });

@ApiTags('solicitacoes')
@ApiBearerAuth()
@UsePipes(new ValidationPipe({ transform: true, whitelist: true, forbidNonWhitelisted: true }))
@Controller('solicitacoes')
export class SolicitacoesController {
  constructor(private readonly service: SolicitacoesService) {}

  @Post()
  @Roles('CLIENT')
  criar(@CurrentUser() u: UsuarioToken, @Body() dto: CriarSolicitacaoDto) {
    return this.service.criar(ator(u), dto);
  }

  @Get()
  @Roles('CLIENT', 'ANALYST')
  listar(@CurrentUser() u: UsuarioToken, @Query() filtros: FiltrosDto) {
    return this.service.listar(ator(u), filtros);
  }

  @Get('analista/:analistaId')
  @Roles('ANALYST')
  listarPorAnalista(
    @CurrentUser() u: UsuarioToken,
    @Param('analistaId', ParseUUIDPipe) analistaId: string,
    @Query() filtros: FiltrosDto,
  ) {
    return this.service.listar(ator(u), { ...filtros, analistaId });
  }

  @Get(':id')
  @Roles('CLIENT', 'ANALYST')
  buscar(@CurrentUser() u: UsuarioToken, @Param('id', ParseUUIDPipe) id: string) {
    return this.service.buscarPorId(ator(u), id);
  }

  @Patch(':id/analista')
  @Roles('ANALYST')
  atribuirAnalista(
    @CurrentUser() u: UsuarioToken,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: AtribuirAnalistaDto,
  ) {
    return this.service.atribuirAnalista(ator(u), id, dto.analistaId);
  }

  @Patch(':id/status')
  @Roles('ANALYST')
  mudarStatus(
    @CurrentUser() u: UsuarioToken,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: MudarStatusDto,
  ) {
    return this.service.mudarStatus(ator(u), id, dto.status, dto.observacao);
  }

  @Patch(':id/risco')
  @Roles('ANALYST')
  definirRisco(
    @CurrentUser() u: UsuarioToken,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: DefinirRiscoDto,
  ) {
    return this.service.definirRisco(ator(u), id, dto.risco);
  }

  @Delete(':id')
  @Roles('CLIENT', 'ANALYST')
  cancelar(
    @CurrentUser() u: UsuarioToken,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: CancelarDto,
  ) {
    return this.service.cancelar(ator(u), id, dto.observacao);
  }
}
