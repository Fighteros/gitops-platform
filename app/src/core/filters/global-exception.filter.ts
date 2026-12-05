import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Request, Response } from 'express';
import { QueryFailedError } from 'typeorm';

@Catch()
export class GlobalExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(GlobalExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    let status: number = HttpStatus.INTERNAL_SERVER_ERROR;
    let message = 'Internal server error';
    let details: string | undefined | null = null;

    if (exception instanceof HttpException) {
      status = exception.getStatus();
      const exceptionResponse = exception.getResponse();

      if (
        typeof exceptionResponse === 'object' &&
        exceptionResponse !== null &&
        'message' in exceptionResponse &&
        typeof exceptionResponse.message === 'string' &&
        exceptionResponse.message.includes('Unexpected field')
      ) {
        status = HttpStatus.CONFLICT;
        message = exceptionResponse.message;
      } else if (
        typeof exceptionResponse === 'object' &&
        exceptionResponse !== null
      ) {
        const resp = exceptionResponse as Record<string, unknown>;
        message =
          typeof resp.message === 'string' ? resp.message : exception.message;
        details = resp.details as string | undefined | null;
      } else {
        message = exceptionResponse;
      }
    } else if (exception instanceof QueryFailedError) {
      status = HttpStatus.BAD_REQUEST;
      message = 'Database query failed';
      details =
        process.env.NODE_ENV === 'development' ? exception.message : null;
      const driverError = exception.driverError as
        { code?: string; detail?: string } | undefined;
      if (driverError?.code === '23505') {
        status = HttpStatus.CONFLICT;
        message = 'Duplicate entry violates unique constraint';
        details =
          process.env.NODE_ENV === 'development' ? driverError.detail : null;
      }
    } else if (exception instanceof Error) {
      if (process.env.NODE_ENV === 'development') {
        message = exception.message;
        details = exception.stack;
      }
    }

    if (process.env.NODE_ENV !== 'development' && status >= 500) {
      details = null;
    }

    this.logger.error(
      `${request.method} ${request.url} - ${status}`,
      exception instanceof Error ? exception.stack : exception,
    );

    response.status(status).json({
      code: status,
      timestamp: new Date().toISOString(),
      path: request.url,
      method: request.method,
      message,
      ...(details && { details }),
    });
  }
}
