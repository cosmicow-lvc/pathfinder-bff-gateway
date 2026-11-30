import { Metadata } from '@grpc/grpc-js';
import type { ClientGrpc } from '@nestjs/microservices';
import { of } from 'rxjs';
import { AuthGrpcClient } from './auth-grpc.service.js';

describe('AuthGrpcClient', () => {
  const response = {
    accessToken: 'access-token',
    refreshToken: 'refresh-token',
    expiresAt: { seconds: '0', nanos: 0 },
    user: {
      id: 'user-id',
      email: 'user@example.com',
      nombre: 'User',
      activo: true,
      roles: [],
      createdAt: { seconds: '0', nanos: 0 },
    },
  };
  let authService: {
    login: ReturnType<typeof vi.fn>;
    validateToken: ReturnType<typeof vi.fn>;
    logout: ReturnType<typeof vi.fn>;
  };
  let client: AuthGrpcClient;

  beforeEach(() => {
    authService = {
      login: vi.fn().mockReturnValue(of(response)),
      validateToken: vi
        .fn()
        .mockReturnValue(of({ valid: false, reason: 'expired' })),
      logout: vi.fn().mockReturnValue(of({ success: true })),
    };
    const grpcClient = {
      getService: vi.fn().mockReturnValue(authService),
    };
    client = new AuthGrpcClient(grpcClient as unknown as ClientGrpc);
    client.onModuleInit();
  });

  it('resolves login responses and forwards correlation metadata', async () => {
    await expect(
      client.login(
        { email: 'user@example.com', password: 'secret', userAgent: 'test' },
        'correlation-123',
      ),
    ).resolves.toEqual(response);

    const metadata = authService.login.mock.calls[0][1] as Metadata;
    expect(metadata.get('x-correlation-id')).toEqual(['correlation-123']);
  });

  it('returns invalid-token results from Auth without treating them as errors', async () => {
    await expect(
      client.validateToken({ accessToken: 'expired-token' }, 'correlation-456'),
    ).resolves.toEqual({ valid: false, reason: 'expired' });

    expect(authService.validateToken.mock.calls[0][1]).toBeInstanceOf(Metadata);
  });

  it('rejects calls without a correlation id before making the RPC', async () => {
    await expect(
      client.login(
        { email: 'user@example.com', password: 'secret', userAgent: 'test' },
        '',
      ),
    ).rejects.toThrow('non-empty correlationId');

    expect(authService.login).not.toHaveBeenCalled();
  });

  it('forwards logout and correlation metadata to the auth RPC', async () => {
    await expect(
      client.logout(
        { accessToken: 'access-token' },
        'correlation-logout',
      ),
    ).resolves.toEqual({ success: true });

    expect(authService.logout).toHaveBeenCalledWith(
      { accessToken: 'access-token' },
      expect.any(Metadata),
    );
  });
});
