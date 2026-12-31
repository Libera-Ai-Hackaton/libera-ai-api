import { ArgumentsHost, Catch, ExceptionFilter, HttpStatus } from '@nestjs/common';
import type { Response } from 'express';
import {
  FaixaDeValoresInvalidaError,
  ModalidadeError,
  ModalidadeNaoEncontradaError,
} from '../domain/modalidade.errors';

@Catch(ModalidadeError)
export class ModalidadeErrorFilter implements ExceptionFilter {
  catch(erro: ModalidadeError, host: ArgumentsHost) {
    const status =
      erro instanceof ModalidadeNaoEncontradaError
        ? HttpStatus.NOT_FOUND
        : erro instanceof FaixaDeValoresInvalidaError
          ? HttpStatus.UNPROCESSABLE_ENTITY
          : HttpStatus.CONFLICT;

    host.switchToHttp().getResponse<Response>().status(status).json({
      statusCode: status,
      message: erro.message,
    });
  }
}
