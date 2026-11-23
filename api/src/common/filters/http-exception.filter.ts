import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { randomUUID } from 'crypto';
import { Request, Response } from 'express';

@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(HttpExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    const correlationId =
      (request.headers['x-correlation-id'] as string) ?? randomUUID();

    const isHttpException = exception instanceof HttpException;
    const status = isHttpException
      ? exception.getStatus()
      : HttpStatus.INTERNAL_SERVER_ERROR;

    const exceptionResponse = isHttpException ? exception.getResponse() : null;

    let message: string | string[] = 'Erro interno no servidor';
    let errorType = 'InternalServerError';
    let extraPayload: Record<string, unknown> = {};

    if (isHttpException) {
      errorType = exception.name;
      if (typeof exceptionResponse === 'string') {
        message = exceptionResponse;
      } else if (
        exceptionResponse &&
        typeof exceptionResponse === 'object'
      ) {
        const respObj = exceptionResponse as Record<string, unknown>;
        if ('message' in respObj) {
          message = respObj.message as string | string[];
        }
        const { statusCode: _sc, error: _err, message: _msg, ...rest } = respObj;
        extraPayload = rest;
      }
    } else if (exception instanceof Error) {
      this.logger.error(
        `[UNHANDLED EXCEPTION] correlationId=${correlationId} path=${request.url}: ${exception.message}`,
        exception.stack,
      );
    }

    response.setHeader('X-Correlation-Id', correlationId);
    response.status(status).json({
      statusCode: status,
      error: errorType,
      message,
      ...extraPayload,
      timestamp: new Date().toISOString(),
      path: request.url,
      correlationId,
    });
  }
}
