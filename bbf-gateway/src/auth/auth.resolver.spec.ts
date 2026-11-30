import type { AuthGrpcClient } from '../auth-grpc/auth-grpc.service.js';
import type { AuthResponse } from '../auth-grpc/auth-grpc.types.js';
import { AuthResolver } from './auth.resolver.js';

describe('AuthResolver', () => {
  const grpcResponse: AuthResponse = {
    accessToken: 'access-token',
    refreshToken: 'refresh-token',
    expiresAt: { seconds: '1735689600', nanos: 0 },
    user: {
      id: 'user-id',
      email: 'user@example.com',
      nombre: 'User',
      activo: true,
      roles: [],
      createdAt: { seconds: '1735603200', nanos: 0 },
    },
  };
  let grpcClient: {
    register: ReturnType<typeof vi.fn>;
    login: ReturnType<typeof vi.fn>;
    refreshToken: ReturnType<typeof vi.fn>;
    logout: ReturnType<typeof vi.fn>;
  };
  let resolver: AuthResolver;

  beforeEach(() => {
    grpcClient = {
      register: vi.fn().mockResolvedValue(grpcResponse),
      login: vi.fn().mockResolvedValue(grpcResponse),
      refreshToken: vi.fn().mockResolvedValue(grpcResponse),
      logout: vi.fn().mockResolvedValue({ success: true }),
    };
    resolver = new AuthResolver(grpcClient as unknown as AuthGrpcClient);
  });

  it('registers a user through gRPC and maps protobuf timestamps', async () => {
    const result = await resolver.register(
      {
        email: 'user@example.com',
        nombre: 'User',
        password: 'secret',
      },
      {
        correlationId: 'correlation-123',
        headers: {},
      },
    );

    expect(grpcClient.register).toHaveBeenCalledWith(
      {
        email: 'user@example.com',
        nombre: 'User',
        password: 'secret',
      },
      'correlation-123',
    );
    expect(result.expiresAt).toEqual(new Date('2025-01-01T00:00:00.000Z'));
    expect(result.user.createdAt).toEqual(new Date('2024-12-31T00:00:00.000Z'));
  });

  it('passes the user agent to login and the token to refresh', async () => {
    const request = {
      correlationId: 'correlation-456',
      headers: { 'user-agent': 'test-agent' },
    };

    await resolver.login(
      { email: 'user@example.com', password: 'secret' },
      request,
    );
    await resolver.refreshToken('refresh-token', request);

    expect(grpcClient.login).toHaveBeenCalledWith(
      {
        email: 'user@example.com',
        password: 'secret',
        userAgent: 'test-agent',
      },
      'correlation-456',
    );
    expect(grpcClient.refreshToken).toHaveBeenCalledWith(
      { refreshToken: 'refresh-token' },
      'correlation-456',
    );
  });

  it('exposes an empty gRPC refresh token as null', async () => {
    grpcClient.login.mockResolvedValue({
      ...grpcResponse,
      refreshToken: '',
    });

    const result = await resolver.login(
      { email: 'user@example.com', password: 'secret' },
      {
        correlationId: 'correlation-789',
        headers: {},
      },
    );

    expect(result.refreshToken).toBeNull();
  });

  it('returns me from the authenticated request context', () => {
    const result = resolver.me({
      correlationId: 'correlation-me',
      headers: { authorization: 'Bearer access-token' },
      user: grpcResponse.user,
    });

    expect(result).toMatchObject({
      id: 'user-id',
      email: 'user@example.com',
      nombre: 'User',
      activo: true,
    });
    expect(result.createdAt).toEqual(new Date('2024-12-31T00:00:00.000Z'));
  });

  it('rejects me when the authenticated user is absent', () => {
    expect(() =>
      resolver.me({
        correlationId: 'correlation-me',
        headers: { authorization: 'Bearer access-token' },
      }),
    ).toThrow('El usuario autenticado no está disponible');
  });

  it('rejects me with an invalid request context', () => {
    expect(() => resolver.me(null as never)).toThrow();
  });

  it('logs out through gRPC using the bearer token', async () => {
    await expect(
      resolver.logout({
        correlationId: 'correlation-logout',
        headers: { authorization: 'Bearer access-token' },
      }),
    ).resolves.toBe(true);

    expect(grpcClient.logout).toHaveBeenCalledWith(
      { accessToken: 'access-token' },
      'correlation-logout',
    );
  });

  it('returns false when the auth service cannot find the session', async () => {
    grpcClient.logout.mockResolvedValue({ success: false });

    await expect(
      resolver.logout({
        correlationId: 'correlation-logout',
        headers: { authorization: 'Bearer unknown-token' },
      }),
    ).resolves.toBe(false);
  });

  it('maps logout gRPC errors to a service unavailable error', async () => {
    grpcClient.logout.mockRejectedValue(new Error('gRPC unavailable'));

    await expect(
      resolver.logout({
        correlationId: 'correlation-logout',
        headers: { authorization: 'Bearer access-token' },
      }),
    ).rejects.toMatchObject({
      code: 'UPSTREAM_ERROR',
    });
  });

  it('rejects logout without a bearer token', async () => {
    await expect(
      resolver.logout({
        correlationId: 'correlation-logout',
        headers: {},
      }),
    ).rejects.toThrow('Se requiere un token de acceso Bearer');
  });
});
