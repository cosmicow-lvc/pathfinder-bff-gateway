import {
  ArgumentsHost,
  Catch,
  HttpException,
  Logger,
} from '@nestjs/common';
import {
  GqlArgumentsHost,
  GqlExceptionFilter,
} from '@nestjs/graphql';
import { GraphQLError } from 'graphql';
import { randomUUID } from 'node:crypto';
import { getCorrelationId } from '../correlation/correlation.js';
import {
  AppError,
  ErrorCode,
  GRAPHQL_CODE,
} from './app-error.js';

const HTTP_TO_CODE: Record<number, ErrorCode> = {
  400: 'BAD_REQUEST',
  401: 'UNAUTHENTICATED',
  403: 'FORBIDDEN',
  404: 'NOT_FOUND',
  409: 'CONFLICT',
};

@Catch()
export class AllExceptionsFilter implements GqlExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  catch(exception: unknown, host: ArgumentsHost): GraphQLError {
    const gqlHost = GqlArgumentsHost.create(host);
    const ctx = gqlHost.getContext<{
      req?: { correlationId?: string };
    }>();
    const correlationId =
      getCorrelationId() ?? ctx?.req?.correlationId ?? randomUUID();
    const { code, message } = this.normalize(exception);

    if (code === 'INTERNAL' || code === 'UPSTREAM_ERROR') {
      this.logger.error(
        JSON.stringify({
          correlationId,
          code,
          msg: (exception as Error)?.message ?? 'GraphQL error',
        }),
      );
    }

    return new GraphQLError(message, {
      extensions: { code: GRAPHQL_CODE[code], correlationId },
    });
  }

  private normalize(exception: unknown): {
    code: ErrorCode;
    message: string;
  } {
    if (exception instanceof AppError) {
      return {
        code: exception.code,
        message:
          exception.code === 'INTERNAL'
            ? 'Error interno del servidor'
            : exception.message,
      };
    }

    if (exception instanceof HttpException) {
      const code = HTTP_TO_CODE[exception.getStatus()] ?? 'INTERNAL';
      if (code === 'INTERNAL') {
        return {
          code,
          message: 'Error interno del servidor',
        };
      }
      if (code === 'BAD_REQUEST') {
        return {
          code,
          message: 'Los datos proporcionados no son válidos',
        };
      }
      if (code === 'UNAUTHENTICATED') {
        return {
          code,
          message: 'La autenticación no es válida',
        };
      }
      if (code === 'FORBIDDEN') {
        return {
          code,
          message: 'No tienes permiso para realizar esta operación',
        };
      }
      if (code === 'NOT_FOUND') {
        return {
          code,
          message: 'El recurso solicitado no existe',
        };
      }
      if (code === 'CONFLICT') {
        return {
          code,
          message: 'El recurso ya existe',
        };
      }
      const response = exception.getResponse();
      const message =
        typeof response === 'string'
          ? response
          : Array.isArray(
                (response as { message?: unknown }).message,
              )
            ? (
                (response as { message: unknown[] }).message
              ).join('; ')
            : (
                (response as { message?: string }).message ??
                exception.message
              );
      return { code, message };
    }

    return {
      code: 'INTERNAL',
      message: 'Error interno del servidor',
    };
  }
}
