import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { EmailProvider } from './ports/email.provider';
import { boasVindas, redefinirSenha, senhaTemporaria } from './templates';

@Injectable()
export class EmailService {
  private readonly logger = new Logger(EmailService.name);

  constructor(
    private readonly provider: EmailProvider,
    private readonly config: ConfigService,
  ) { }

  private get url(): string {
    return this.config.getOrThrow<string>('APP_URL');
  }

  enviarBoasVindas(para: string, nome: string) {
    return this.enviar(para, 'Boas-vindas ao Libera Aí', boasVindas(nome, this.url));
  }

  enviarSenhaTemporaria(para: string, nome: string, senha: string) {
    return this.enviar(para, 'Seu acesso de analista', senhaTemporaria(nome, senha, this.url));
  }

  enviarRedefinicaoSenha(para: string, nome: string, token: string) {
    const link = `${this.url}/redefinir-senha?token=${token}`;
    return this.enviar(para, 'Redefinição de senha', redefinirSenha(nome, link));
  }

  private async enviar(
    para: string,
    assunto: string,
    html: string,
  ): Promise<void> {
    try {
      this.logger.log(`Iniciando envio de "${assunto}" para ${para}`);

      await this.provider.enviar({ para, assunto, html });

      this.logger.log(`Envio concluído para ${para}`);
    } catch (erro) {
      const mensagem = erro instanceof Error
        ? erro.stack ?? erro.message
        : String(erro);

      this.logger.error(`Falha ao enviar "${assunto}"`, mensagem);
    }
  }
}
