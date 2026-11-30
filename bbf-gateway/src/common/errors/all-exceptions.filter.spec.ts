import { BadRequestException, UnauthorizedException } from '@nestjs/common';
import { AllExceptionsFilter } from './all-exceptions.filter.js';
import { AppError } from './app-error.js';

describe('AllExceptionsFilter', () => {
  const filter = new AllExceptionsFilter();

  it.each([
    ['BAD_REQUEST', 'BAD_REQUEST'],
    ['UNAUTHENTICATED', 'UNAUTHENTICATED'],
    ['FORBIDDEN', 'FORBIDDEN'],
    ['NOT_FOUND', 'NOT_FOUND'],
    ['CONFLICT', 'BAD_REQUEST'],
    ['BUS_NOT_FOUND', 'BAD_REQUEST'],
    ['BUS_NOT_ACTIVE', 'BAD_REQUEST'],
    ['UPSTREAM_ERROR', 'SERVICE_UNAVAILABLE'],
    ['TIMEOUT', 'TIMEOUT'],
    ['INTERNAL', 'INTERNAL_SERVER_ERROR'],
  ] as const)('maps AppError %s to GraphQL code %s', (code, graphqlCode) => {
    const normalized = (
      filter as unknown as {
        normalize(error: unknown): { code: string; message: string };
      }
    ).normalize(new AppError(code, code === 'INTERNAL'
      ? 'detalle técnico'
      : 'Mensaje de prueba'));

    expect(normalized.code).toBe(code);
    expect(normalized.message).toBe(
      code === 'INTERNAL' ? 'Error interno del servidor' : 'Mensaje de prueba',
    );
  });

  it('maps Nest validation and authentication exceptions', () => {
    const normalize = (
      filter as unknown as {
        normalize(error: unknown): { code: string; message: string };
      }
    ).normalize;

    expect(normalize(new BadRequestException('Datos inválidos')).code).toBe(
      'BAD_REQUEST',
    );
    expect(normalize(new UnauthorizedException('Sin autorización')).code).toBe(
      'UNAUTHENTICATED',
    );
  });

  it('returns a generic Spanish message for unknown failures', () => {
    const normalized = (
      filter as unknown as {
        normalize(error: unknown): { code: string; message: string };
      }
    ).normalize(new Error('SQL connection failed'));

    expect(normalized).toEqual({
      code: 'INTERNAL',
      message: 'Error interno del servidor',
    });
  });
});
