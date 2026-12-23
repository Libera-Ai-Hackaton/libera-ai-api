import { ApiProperty, ApiPropertyOptional, OmitType, PartialType } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsEmail, IsISO8601, IsNotEmpty, IsString, Matches, MaxLength, MinLength, ValidateIf } from 'class-validator';

const aparar = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);
const minusculo = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim().toLowerCase() : value;
// Campo opcional: pode ser omitido, mas não aceita null
const Opcional = () => ValidateIf((_, value) => value !== undefined);

export class CriarAnalistaDto {
  @ApiProperty({ example: 'Ana Souza' })
  @Transform(aparar)
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  nome: string;

  @ApiProperty({ example: 'ana@liberaai.com' })
  @Transform(minusculo)
  @IsEmail()
  email: string;

  @ApiProperty({ minLength: 8 })
  @IsString()
  @MinLength(8)
  @MaxLength(72)
  senha: string;
}

export class CriarClienteDto extends CriarAnalistaDto {
  @ApiProperty({ example: '529.982.247-25' })
  @IsString()
  @Matches(/^(\d{11}|\d{3}\.\d{3}\.\d{3}-\d{2})$/)
  cpf: string;

  @ApiPropertyOptional({ example: '1995-04-20' })
  @Opcional()
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  @IsISO8601({ strict: true })
  dataNascimento?: string;

  @ApiPropertyOptional({ example: '3500.00', description: 'Texto, para não usar ponto flutuante' })
  @Opcional()
  @Matches(/^\d{1,10}(\.\d{1,2})?$/)
  salario?: string;
}

export class AtualizarAnalistaDto extends PartialType(CriarAnalistaDto, { skipNullProperties: false }) {}

export class AtualizarClienteDto extends PartialType(OmitType(CriarClienteDto, ['cpf'] as const), {
  skipNullProperties: false,
}) {}
