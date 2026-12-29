import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { JwtModule } from '@nestjs/jwt';
import { PrismaModule } from '../../shared/infrastructure/prisma/prisma.module';
import { EmailModule } from '../email/email.module';
import { LoginUseCase } from './application/login.use-case';
import { SenhaService } from './application/senha.service';
import { AuthRepository } from './domain/auth.repository';
import { PrismaAuthRepository } from './infrastructure/prisma-auth.repository';
import { PrismaSenhaRepository } from './infrastructure/prisma-senha.repository';
import { AuthController } from './presentation/auth.controller';
import { JwtAuthGuard } from './presentation/guards/jwt-auth.guard';
import { RolesGuard } from './presentation/guards/roles.guard';
import { SenhaController } from './presentation/senha.controller';
import { SenhaRepository } from './domain/senha.repository';

@Module({
  imports: [
    PrismaModule,
    EmailModule,
    JwtModule.registerAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        secret: config.getOrThrow<string>('JWT_SECRET'),
        signOptions: { expiresIn: '30m' },
      }),
    }),
  ],
  controllers: [AuthController, SenhaController],
  providers: [
    LoginUseCase,
    SenhaService,
    { provide: AuthRepository, useClass: PrismaAuthRepository },
    { provide: SenhaRepository, useClass: PrismaSenhaRepository },
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_GUARD, useClass: RolesGuard },
  ],
})
export class AuthModule {}