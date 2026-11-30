import 'reflect-metadata';
import {
  ExecutionContext,
  ForbiddenException,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Request } from 'express';
import { AuthGuard } from './auth.guard.js';
import { Public } from './public.decorator.js';
import { Roles } from './roles.decorator.js';
import type { User } from '../auth-grpc/auth-grpc.types.js';
import { AuthGrpcClient } from '../auth-grpc/auth-grpc.service.js';

describe('AuthGuard', () => {
  const user: User = {
    id: 'user-id',
    email: 'user@example.com',
    nombre: 'User',
    activo: true,
    roles: [],
    createdAt: { seconds: '0', nanos: 0 },
  };
  const adminUser: User = {
    ...user,
    roles: [{ id: 1, nombre: 'ADMIN', descripcion: 'Administrator' }],
  };

  function createGuard(
    request: Partial<Request> & { correlationId?: string },
    validation: { valid: boolean; user?: User; reason: string } = {
      valid: true,
      user,
      reason: '',
    },
  ) {
    const validateToken = vi.fn().mockResolvedValue(validation);
    const authGrpcClient: Pick<AuthGrpcClient, 'validateToken'> = {
      validateToken,
    };
    const guard = new AuthGuard(authGrpcClient as unknown as AuthGrpcClient, new Reflector());
    const resolver = { operation: () => undefined };
    const executionContext = {
      getArgs: () => [undefined, undefined, { req: request }, undefined],
      getClass: () => resolver.constructor,
      getHandler: () => resolver.operation,
      getType: () => 'graphql',
    } as unknown as ExecutionContext;

    return { guard, executionContext, validateToken, resolver };
  }

  it('rejects requests without a bearer token', async () => {
    const { guard, executionContext, validateToken } = createGuard({
      headers: {} as Request['headers'],
    });

    await expect(guard.canActivate(executionContext)).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
    expect(validateToken).not.toHaveBeenCalled();
  });

  it('does not affect non-GraphQL execution contexts', async () => {
    const { guard } = createGuard({});
    const executionContext = {
      getType: () => 'http',
    } as ExecutionContext;

    await expect(guard.canActivate(executionContext)).resolves.toBe(true);
  });

  it('allows public GraphQL operations without validating a token', async () => {
    const { guard, executionContext, validateToken, resolver } = createGuard({
      headers: {} as Request['headers'],
    });
    const descriptor = Object.getOwnPropertyDescriptor(resolver, 'operation');
    Public()(resolver, 'operation', descriptor!);

    await expect(guard.canActivate(executionContext)).resolves.toBe(true);
    expect(validateToken).not.toHaveBeenCalled();
  });

  it('validates the token and attaches the user to the request', async () => {
    const request = {
      headers: { authorization: 'Bearer access-token' },
      correlationId: 'correlation-123',
    } as Request & { correlationId: string; user?: User };
    const { guard, executionContext, validateToken } = createGuard(request);

    await expect(guard.canActivate(executionContext)).resolves.toBe(true);

    expect(validateToken).toHaveBeenCalledWith(
      { accessToken: 'access-token' },
      'correlation-123',
    );
    expect(request.user).toEqual(user);
  });

  it('rejects tokens that ValidateToken reports as invalid', async () => {
    const { guard, executionContext } = createGuard(
      {
        headers: {
          authorization: 'Bearer expired-token',
        } as Request['headers'],
        correlationId: 'correlation-123',
      },
      { valid: false, reason: 'expired' },
    );

    await expect(guard.canActivate(executionContext)).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
  });

  it('blocks users without the required role', async () => {
    const { guard, executionContext, resolver } = createGuard({
      headers: { authorization: 'Bearer access-token' } as Request['headers'],
      correlationId: 'correlation-123',
    });
    const descriptor = Object.getOwnPropertyDescriptor(resolver, 'operation');
    Roles('ADMIN')(resolver, 'operation', descriptor!);

    await expect(guard.canActivate(executionContext)).rejects.toBeInstanceOf(
      ForbiddenException,
    );
  });

  it('allows a user with any required role', async () => {
    const request = {
      headers: { authorization: 'Bearer access-token' } as Request['headers'],
      correlationId: 'correlation-123',
    };
    const { guard, executionContext, resolver } = createGuard(request, {
      valid: true,
      user: adminUser,
      reason: '',
    });
    const descriptor = Object.getOwnPropertyDescriptor(resolver, 'operation');
    Roles('ADMIN')(resolver, 'operation', descriptor!);

    await expect(guard.canActivate(executionContext)).resolves.toBe(true);
  });
});

it('resolves dependencies via NestJS DI container', async () => {
    const { Test } = await import('@nestjs/testing');
    const moduleRef = await Test.createTestingModule({
      providers: [
        AuthGuard,
        {
          provide: AuthGrpcClient,
          useValue: { validateToken: vi.fn() },
        },
      ],
    }).compile();

    expect(moduleRef.get(AuthGuard)).toBeInstanceOf(AuthGuard);
  });