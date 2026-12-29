import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createTransport } from 'nodemailer';
import { Email, EmailProvider } from '../application/ports/email.provider';

@Injectable()
export class NodemailerEmailProvider extends EmailProvider {
  private readonly transporte;
  private readonly remetente: string;

  constructor(config: ConfigService) {
    super();
    const user = config.get<string>('SMTP_USER');
    this.remetente = config.getOrThrow<string>('SMTP_FROM');
    this.transporte = createTransport({
      host: config.getOrThrow<string>('SMTP_HOST'),
      port: Number(config.getOrThrow('SMTP_PORT')),
      secure: Number(config.get('SMTP_PORT')) === 465,
      auth: user ? { user, pass: config.get<string>('SMTP_PASS') } : undefined,
    });
  }

  async enviar({ para, assunto, html }: Email): Promise<void> {
    await this.transporte.sendMail({ from: this.remetente, to: para, subject: assunto, html });
  }
}
