import { HttpService } from '@nestjs/axios';
import { Injectable } from '@nestjs/common';
import { AxiosError, isAxiosError } from 'axios';
import { randomUUID } from 'node:crypto';
import { firstValueFrom } from 'rxjs';
import {
  OptimizeRequest,
  OptimizeResponse,
} from './mcp-optimizer.types.js';

export type McpOptimizerErrorCode =
  | 'BAD_REQUEST'
  | 'UNAUTHENTICATED'
  | 'FORBIDDEN'
  | 'UPSTREAM_ERROR'
  | 'TIMEOUT'
  | 'INTERNAL';

export class McpOptimizerError extends Error {
  constructor(
    readonly code: McpOptimizerErrorCode,
    message: string,
    options?: ErrorOptions,
  ) {
    super(message, options);
    this.name = 'McpOptimizerError';
  }
}

const MCP_ERROR_CODES: Record<string, McpOptimizerErrorCode> = {
  BAD_REQUEST: 'BAD_REQUEST',
  UNAUTHENTICATED: 'UNAUTHENTICATED',
  UNAUTHORIZED: 'UNAUTHENTICATED',
  FORBIDDEN: 'FORBIDDEN',
  UPSTREAM_ERROR: 'UPSTREAM_ERROR',
  TIMEOUT: 'TIMEOUT',
  INTERNAL: 'INTERNAL',
};

const GENERIC_ERROR_MESSAGES: Record<McpOptimizerErrorCode, string> = {
  BAD_REQUEST: 'La solicitud de optimización no es válida',
  UNAUTHENTICATED: 'El optimizador rechazó la autenticación',
  FORBIDDEN: 'El optimizador rechazó la solicitud',
  UPSTREAM_ERROR: 'El optimizador no está disponible',
  TIMEOUT: 'El optimizador tardó demasiado en responder',
  INTERNAL: 'Error interno del servidor',
};

@Injectable()
export class McpOptimizerService {
  constructor(private readonly httpService: HttpService) {}

  async optimize(
    request: OptimizeRequest,
    correlationId: string = randomUUID(),
  ): Promise<OptimizeResponse> {
    try {
      const response = await firstValueFrom(
        this.httpService.post<OptimizeResponse>('/optimize', request, {
          headers: { 'x-correlation-id': correlationId },
        }),
      );
      return response.data;
    } catch (error) {
      if (!isAxiosError(error)) {
        throw error;
      }
      throw this.mapHttpError(error);
    }
  }

  private mapHttpError(error: AxiosError<unknown>): McpOptimizerError {
    if (error.code === 'ECONNABORTED' || error.code === 'ETIMEDOUT') {
      return new McpOptimizerError('TIMEOUT', GENERIC_ERROR_MESSAGES.TIMEOUT, {
        cause: error,
      });
    }

    const body = error.response?.data;
    if (typeof body === 'object' && body !== null && 'error' in body) {
      const upstreamError = body.error;
      if (
        typeof upstreamError === 'object' &&
        upstreamError !== null &&
        'code' in upstreamError &&
        typeof upstreamError.code === 'string' &&
        upstreamError.code in MCP_ERROR_CODES
      ) {
        const code = MCP_ERROR_CODES[upstreamError.code];
        const message =
          code === 'INTERNAL'
            ? GENERIC_ERROR_MESSAGES.INTERNAL
            : 'message' in upstreamError &&
                typeof upstreamError.message === 'string'
              ? upstreamError.message
              : GENERIC_ERROR_MESSAGES[code];
        return new McpOptimizerError(code, message, { cause: error });
      }
    }

    if (error.response?.status === 504) {
      return new McpOptimizerError('TIMEOUT', GENERIC_ERROR_MESSAGES.TIMEOUT, {
        cause: error,
      });
    }
    if (error.response?.status === 500) {
      return new McpOptimizerError('INTERNAL', GENERIC_ERROR_MESSAGES.INTERNAL, {
        cause: error,
      });
    }

    return new McpOptimizerError(
      'UPSTREAM_ERROR',
      GENERIC_ERROR_MESSAGES.UPSTREAM_ERROR,
      { cause: error },
    );
  }
}
