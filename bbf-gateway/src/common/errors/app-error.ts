export type ErrorCode =
  | 'BAD_REQUEST'
  | 'UNAUTHENTICATED'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'CONFLICT'
  | 'BUS_NOT_FOUND'
  | 'BUS_NOT_ACTIVE'
  | 'UPSTREAM_ERROR'
  | 'TIMEOUT'
  | 'INTERNAL';

export class AppError extends Error {
  constructor(
    readonly code: ErrorCode,
    message: string,
    readonly cause?: unknown,
    readonly originalCode?: string | number,
  ) {
    super(message);
    this.name = 'AppError';
  }
}

export const GRAPHQL_CODE: Record<ErrorCode, string> = {
  BAD_REQUEST: 'BAD_REQUEST',
  UNAUTHENTICATED: 'UNAUTHENTICATED',
  FORBIDDEN: 'FORBIDDEN',
  NOT_FOUND: 'NOT_FOUND',
  CONFLICT: 'BAD_REQUEST',
  BUS_NOT_FOUND: 'BAD_REQUEST',
  BUS_NOT_ACTIVE: 'BAD_REQUEST',
  UPSTREAM_ERROR: 'SERVICE_UNAVAILABLE',
  TIMEOUT: 'TIMEOUT',
  INTERNAL: 'INTERNAL_SERVER_ERROR',
};
