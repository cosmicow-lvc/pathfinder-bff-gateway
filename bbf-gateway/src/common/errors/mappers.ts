import { status } from '@grpc/grpc-js';
import { AppError, ErrorCode } from './app-error.js';

const GRPC_TO_CODE: Record<number, ErrorCode> = {
  [status.INVALID_ARGUMENT]: 'BAD_REQUEST',
  [status.UNAUTHENTICATED]: 'UNAUTHENTICATED',
  [status.PERMISSION_DENIED]: 'FORBIDDEN',
  [status.NOT_FOUND]: 'NOT_FOUND',
  [status.ALREADY_EXISTS]: 'CONFLICT',
  [status.UNAVAILABLE]: 'UPSTREAM_ERROR',
  [status.DEADLINE_EXCEEDED]: 'TIMEOUT',
  [status.INTERNAL]: 'INTERNAL',
};

const GRPC_MESSAGES: Record<ErrorCode, string> = {
  BAD_REQUEST: 'Los datos proporcionados no son válidos',
  UNAUTHENTICATED: 'La autenticación no es válida',
  FORBIDDEN: 'No tienes permiso para realizar esta operación',
  NOT_FOUND: 'El recurso solicitado no existe',
  CONFLICT: 'El recurso ya existe',
  BUS_NOT_FOUND: 'El bus solicitado no existe',
  BUS_NOT_ACTIVE: 'El bus no está activo',
  UPSTREAM_ERROR: 'El servicio de autenticación no está disponible',
  TIMEOUT: 'El servicio de autenticación tardó demasiado en responder',
  INTERNAL: 'Error interno del servidor',
};

export function fromGrpcError(error: unknown): AppError {
  if (error instanceof AppError) return error;
  const grpcError = error as { code?: number; message?: string; details?: string };
  const code = typeof grpcError.code === 'number'
    ? (GRPC_TO_CODE[grpcError.code] ?? 'INTERNAL')
    : 'INTERNAL';
  return new AppError(
    code,
    GRPC_MESSAGES[code],
    error,
    grpcError.code,
  );
}

export function fromHttpError(error: unknown): AppError {
  const httpError = error as {
    code?: string;
    response?: {
      status?: number;
      data?: {
        error?: { code?: string; message?: string };
      };
    };
  };

  if (httpError.code === 'ECONNABORTED' || httpError.code === 'ETIMEDOUT') {
    return new AppError(
      'TIMEOUT',
      'El optimizador tardó demasiado en responder',
      error,
      httpError.code,
    );
  }

  const bodyError = httpError.response?.data?.error;
  if (bodyError?.code) {
    const code = normalizeExternalCode(bodyError.code);
    return new AppError(
      code,
      code === 'INTERNAL'
        ? 'Error interno del servidor'
        : (bodyError.message?.trim() || 'El optimizador no está disponible'),
      error,
      bodyError.code,
    );
  }

  const statusCode = httpError.response?.status;
  if (statusCode === 504) {
    return new AppError('TIMEOUT', 'El optimizador tardó demasiado en responder', error, statusCode);
  }
  if (statusCode === 400) {
    return new AppError('BAD_REQUEST', 'La solicitud de optimización no es válida', error, statusCode);
  }
  if (statusCode === 401) {
    return new AppError('UNAUTHENTICATED', 'La autenticación no es válida', error, statusCode);
  }
  if (statusCode === 403) {
    return new AppError('FORBIDDEN', 'No tienes permiso para realizar esta operación', error, statusCode);
  }
  if (statusCode === 404) {
    return new AppError('NOT_FOUND', 'El recurso solicitado no existe', error, statusCode);
  }
  if (statusCode === 409) {
    return new AppError('CONFLICT', 'El recurso ya existe', error, statusCode);
  }
  if (statusCode === 500) {
    return new AppError('INTERNAL', 'Error interno del servidor', error, statusCode);
  }
  return new AppError('UPSTREAM_ERROR', 'El optimizador no está disponible', error, statusCode);
}

export function normalizeExternalCode(code: string): ErrorCode {
  switch (code) {
    case 'BAD_REQUEST':
    case 'UNAUTHENTICATED':
    case 'FORBIDDEN':
    case 'NOT_FOUND':
    case 'CONFLICT':
    case 'BUS_NOT_FOUND':
    case 'BUS_NOT_ACTIVE':
    case 'UPSTREAM_ERROR':
    case 'TIMEOUT':
    case 'INTERNAL':
      return code;
    case 'UNAUTHORIZED':
      return 'UNAUTHENTICATED';
    default:
      return 'INTERNAL';
  }
}

export function fromKafkaEnvelope<T>(
  envelope: unknown,
  serviceName: 'rutas' | 'buses',
): T {
  if (!envelope || typeof envelope !== 'object' || !('ok' in envelope)) {
    throw new AppError(
      'UPSTREAM_ERROR',
      `El servicio de ${serviceName} devolvió una respuesta inválida`,
    );
  }

  const typed = envelope as {
    ok: boolean;
    data?: T;
    error?: { code?: string; message?: string };
  };

  if (!typed.ok) {
    const code = typed.error?.code
      ? normalizeExternalCode(typed.error.code)
      : 'UPSTREAM_ERROR';
    if (code === 'UPSTREAM_ERROR' || code === 'INTERNAL') {
      throw new AppError(
        code,
        code === 'INTERNAL'
          ? 'Error interno del servidor'
          : `El servicio de ${serviceName} no está disponible`,
        undefined,
        typed.error?.code,
      );
    }
    throw new AppError(
      code,
      typed.error?.message?.trim() ||
        `El servicio de ${serviceName} devolvió un error`,
      undefined,
      typed.error?.code,
    );
  }

  return typed.data as T;
}
