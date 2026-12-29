import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { EmailService } from './application/email.service';
import { EmailProvider } from './application/ports/email.provider';
import { NodemailerEmailProvider } from './infrastructure/nodemailer-email.provider';

@Module({
  imports: [ConfigModule],
  providers: [EmailService, { provide: EmailProvider, useClass: NodemailerEmailProvider }],
  exports: [EmailService],
})
export class EmailModule {}
