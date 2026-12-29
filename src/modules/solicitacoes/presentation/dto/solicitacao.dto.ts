import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  IsBoolean,
  IsDate,
  IsEnum,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsPositive,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { Risco, STATUS_DA_ROTA_GENERICA, StatusSolicitacao } from '../../domain/status.js';

const DINHEIRO = { maxDecimalPlaces: 2 };
const MAXIMO = 9_999_999_999.99; // NUMERIC(12,2)

export class CriarSolicitacaoDto {
  @ApiProperty({ example: '11b1bdc7-4add-4f1b-92f9-045f5c0f1380' }) @IsUUID() modalidadeId!: string;

  @ApiProperty({ example: 10000 })
  @IsNumber(DINHEIRO) @IsPositive() @Max(MAXIMO)
  valorSolicitado!: number;

  @ApiProperty({ example: 12 }) @IsInt() @Min(1) numeroParcelas!: number;

  @ApiProperty() @IsString() @IsNotEmpty() @MaxLength(500) finalidade!: string;

  @ApiPropertyOptional({ description: 'Se omitida, usa o salário do cadastro' })
  @IsOptional() @IsNumber(DINHEIRO) @IsPositive() @Max(MAXIMO)
  rendaMensal?: number;
}

export class AtribuirAnalistaDto {
  @ApiPropertyOptional({ description: 'Se omitido, o analista logado assume' })
  @IsOptional() @IsUUID()
  analistaId?: string;
}

export class DefinirRiscoDto {
  @ApiProperty({ enum: Risco }) @IsEnum(Risco) risco!: Risco;
}

export class MudarStatusDto {
  @ApiProperty({ enum: STATUS_DA_ROTA_GENERICA })
  @IsIn(STATUS_DA_ROTA_GENERICA)
  status!: StatusSolicitacao;

  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(1000) observacao?: string;
}

export class CancelarDto {
  @ApiProperty() @IsString() @IsNotEmpty() @MaxLength(1000) observacao!: string;
}

export class FiltrosDto {
  @ApiPropertyOptional({ description: 'Um ou vários, separados por vírgula' })
  @IsOptional()
  @Transform(({ value }) => (typeof value === 'string' ? value.split(',') : value))
  @IsEnum(StatusSolicitacao, { each: true })
  status?: StatusSolicitacao[];

  @ApiPropertyOptional({ example: 1000 })
  @IsOptional() @Type(() => Number) @IsInt() @Min(1000)
  codigo?: number;

  @ApiPropertyOptional({ enum: Risco }) @IsOptional() @IsEnum(Risco) risco?: Risco;
  @ApiPropertyOptional() @IsOptional() @IsUUID() modalidadeId?: string;
  @ApiPropertyOptional() @IsOptional() @IsUUID() clienteId?: string;
  @ApiPropertyOptional() @IsOptional() @IsUUID() analistaId?: string;
  @ApiPropertyOptional() @IsOptional() @Type(() => Number) @IsInt() numeroParcelas?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @Transform(({ obj, key }) => ({ true: true, false: false })[obj[key] as string] ?? obj[key])
  @IsBoolean()
  alertaRenda?: boolean;

  @ApiPropertyOptional() @IsOptional() @IsString() finalidade?: string;
  @ApiPropertyOptional() @IsOptional() @Type(() => Number) @IsNumber() valorMin?: number;
  @ApiPropertyOptional() @IsOptional() @Type(() => Number) @IsNumber() valorMax?: number;
  @ApiPropertyOptional() @IsOptional() @Type(() => Number) @IsNumber() rendaMin?: number;
  @ApiPropertyOptional() @IsOptional() @Type(() => Number) @IsNumber() rendaMax?: number;
  @ApiPropertyOptional() @IsOptional() @Type(() => Date) @IsDate() solicitadoDe?: Date;
  @ApiPropertyOptional() @IsOptional() @Type(() => Date) @IsDate() solicitadoAte?: Date;

  @ApiPropertyOptional({ default: 1 })
  @IsOptional() @Type(() => Number) @IsInt() @Min(1)
  pagina: number = 1;

  @ApiPropertyOptional({ default: 20 })
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(100)
  limite: number = 20;
}
