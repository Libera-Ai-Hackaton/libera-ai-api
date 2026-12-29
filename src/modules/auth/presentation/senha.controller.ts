import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { SenhaService } from '../application/senha.service';
import { EsqueciSenhaDto, RedefinirSenhaDto, TrocarSenhaDto } from './dto/senha.dto';
import { Public } from './decorators/public.decorator';
import { ApiTags } from '@nestjs/swagger';

@ApiTags('senha')
@Controller('auth')
export class SenhaController {
  constructor(private readonly senhas: SenhaService) {}

  @Public()
  @Post('esqueci-senha')
  @HttpCode(202)
  async esqueci(@Body() dto: EsqueciSenhaDto) {
    await this.senhas.esqueciSenha(dto.email);
    return { mensagem: 'Você receberá as instruções por e-mail. Caso não receba, verifique seu spam.' };
  }

  @Post('redefinir-senha')
  @HttpCode(204)
  redefinir(@Body() dto: RedefinirSenhaDto) {
    return this.senhas.redefinir(dto.token, dto.novaSenha);
  }

  @Post('trocar-senha')
  @HttpCode(204)
  trocar(@Body() dto: TrocarSenhaDto) {
    return this.senhas.trocar(dto.email, dto.senhaAtual, dto.novaSenha);
  }
}
