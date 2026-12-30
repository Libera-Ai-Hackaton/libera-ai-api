import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

const DINHEIRO = /^\d{1,10}(\.\d{1,2})?$/;
const TAXA = /^\d{1,2}(\.\d{1,6})?$/;

const aparar = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;

export class CriarModalidadeDto {
  @ApiProperty({ example: 'Empréstimo pessoal' })
  @Transform(aparar)
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  nome: string;

  @ApiProperty({ example: '0.020000', description: '0.02 = 2% ao mês' })
  @Matches(TAXA, { message: 'taxaMensal deve ser um texto decimal, ex.: "0.02"' })
  taxaMensal: string;

  @ApiProperty({ example: '1000.00' })
  @Matches(DINHEIRO, { message: 'valorMinimo deve ser um texto decimal, ex.: "1000.00"' })
  valorMinimo: string;

  @ApiProperty({ example: '50000.00' })
  @Matches(DINHEIRO, { message: 'valorMaximo deve ser um texto decimal, ex.: "50000.00"' })
  valorMaximo: string;

  @ApiProperty({ example: 48 })
  @IsInt()
  @Min(1)
  @Max(600)
  prazoMaximoMeses: number;
}

// skipNullProperties: false faz um null enviado no PATCH ser rejeitado
export class AtualizarModalidadeDto extends PartialType(CriarModalidadeDto, {
  skipNullProperties: false,
}) {}

export class FiltroModalidadesDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(100)
  nome?: string;
}
