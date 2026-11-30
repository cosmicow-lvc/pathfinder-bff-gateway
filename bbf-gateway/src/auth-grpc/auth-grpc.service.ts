import { Metadata } from '@grpc/grpc-js';
import { Inject, Injectable, OnModuleInit } from '@nestjs/common';
import type { ClientGrpc } from '@nestjs/microservices';
import { firstValueFrom } from 'rxjs';
import type { Observable } from 'rxjs';
import { fromGrpcError } from '../common/errors/mappers.js';
import { AUTH_GRPC_CLIENT } from './auth-grpc.constants.js';
import type {
  AssignRoleRequest,
  AuthGrpcService as AuthGrpcServiceContract,
  AuthResponse,
  ListRolesRequest,
  ListRolesResponse,
  LoginRequest,
  LogoutRequest,
  LogoutResponse,
  RefreshTokenRequest,
  RegisterRequest,
  User,
  ValidateTokenRequest,
  ValidateTokenResponse,
} from './auth-grpc.types.js';

@Injectable()
export class AuthGrpcClient implements OnModuleInit {
  private authService!: AuthGrpcServiceContract;

  constructor(
    @Inject(AUTH_GRPC_CLIENT) private readonly grpcClient: ClientGrpc,
  ) {}

  onModuleInit(): void {
    this.authService =
      this.grpcClient.getService<AuthGrpcServiceContract>('AuthService');
  }

  register(
    request: RegisterRequest,
    correlationId: string,
  ): Promise<AuthResponse> {
    return this.invoke(correlationId, (metadata) =>
      this.authService.register(request, metadata),
    );
  }

  login(request: LoginRequest, correlationId: string): Promise<AuthResponse> {
    return this.invoke(correlationId, (metadata) =>
      this.authService.login(request, metadata),
    );
  }

  refreshToken(
    request: RefreshTokenRequest,
    correlationId: string,
  ): Promise<AuthResponse> {
    return this.invoke(correlationId, (metadata) =>
      this.authService.refreshToken(request, metadata),
    );
  }

  logout(
    request: LogoutRequest,
    correlationId: string,
  ): Promise<LogoutResponse> {
    return this.invoke(correlationId, (metadata) =>
      this.authService.logout(request, metadata),
    );
  }

  validateToken(
    request: ValidateTokenRequest,
    correlationId: string,
  ): Promise<ValidateTokenResponse> {
    return this.invoke(correlationId, (metadata) =>
      this.authService.validateToken(request, metadata),
    );
  }

  assignRole(request: AssignRoleRequest, correlationId: string): Promise<User> {
    return this.invoke(correlationId, (metadata) =>
      this.authService.assignRole(request, metadata),
    );
  }

  listRoles(
    request: ListRolesRequest,
    correlationId: string,
  ): Promise<ListRolesResponse> {
    return this.invoke(correlationId, (metadata) =>
      this.authService.listRoles(request, metadata),
    );
  }

  private async invoke<T>(
    correlationId: string,
    call: (metadata: Metadata) => Observable<T>,
  ): Promise<T> {
    if (!correlationId.trim()) {
      throw new Error('Auth gRPC calls require a non-empty correlationId');
    }

    const metadata = new Metadata();
    metadata.set('x-correlation-id', correlationId);
    try {
      return await firstValueFrom(call(metadata));
    } catch (error) {
      throw fromGrpcError(error);
    }
  }
}
