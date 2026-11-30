import { status } from '@grpc/grpc-js';
import { AppError } from './app-error.js';
import {
  fromGrpcError,
  fromHttpError,
  fromKafkaEnvelope,
  normalizeExternalCode,
} from './mappers.js';

describe('external error mappers', () => {
  it.each([
    [status.INVALID_ARGUMENT, 'BAD_REQUEST'],
    [status.UNAUTHENTICATED, 'UNAUTHENTICATED'],
    [status.PERMISSION_DENIED, 'FORBIDDEN'],
    [status.NOT_FOUND, 'NOT_FOUND'],
    [status.ALREADY_EXISTS, 'CONFLICT'],
    [status.UNAVAILABLE, 'UPSTREAM_ERROR'],
    [status.DEADLINE_EXCEEDED, 'TIMEOUT'],
    [status.INTERNAL, 'INTERNAL'],
  ] as const)('maps gRPC status %s to %s', (grpcStatus, expectedCode) => {
    expect(fromGrpcError({
      code: grpcStatus,
      message: 'technical upstream detail',
    })).toMatchObject({ code: expectedCode });
  });

  it('preserves structured MCP error codes and messages', () => {
    expect(fromHttpError({
      response: {
        status: 400,
        data: {
          error: {
            code: 'BAD_REQUEST',
            message: 'Los viajes deben tener la misma divisa',
          },
        },
      },
    })).toMatchObject({
      code: 'BAD_REQUEST',
      message: 'Los viajes deben tener la misma divisa',
    });
  });

  it('maps MCP connection failures to unavailable', () => {
    expect(fromHttpError({ code: 'ECONNREFUSED' })).toMatchObject({
      code: 'UPSTREAM_ERROR',
    });
  });

  it('maps Kafka business envelopes through AppError', () => {
    expect(() => fromKafkaEnvelope({
      ok: false,
      error: { code: 'BUS_NOT_ACTIVE', message: 'El bus no está activo' },
    }, 'buses')).toThrowError(AppError);

    try {
      fromKafkaEnvelope({
        ok: false,
        error: { code: 'BUS_NOT_ACTIVE', message: 'El bus no está activo' },
      }, 'buses');
    } catch (error) {
      expect(error).toMatchObject({
        code: 'BUS_NOT_ACTIVE',
        message: 'El bus no está activo',
        originalCode: 'BUS_NOT_ACTIVE',
      });
    }
  });

  it('normalizes unknown external codes to internal errors', () => {
    expect(normalizeExternalCode('UNKNOWN')).toBe('INTERNAL');
  });
});
