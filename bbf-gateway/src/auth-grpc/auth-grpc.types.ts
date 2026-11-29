import type { Metadata } from '@grpc/grpc-js';
import type { Observable } from 'rxjs';

export interface GrpcTimestamp {
  seconds: string;
  nanos: number;
}

export interface Role {
  id: number;
  nombre: string;
  descripcion: string;
}

export interface User {
  id: string;
  email: string;
  nombre: string;
  activo: boolean;
  roles: Role[];
  createdAt: GrpcTimestamp;
}

export interface RegisterRequest {
  email: string;
  nombre: string;
  password: string;
}

export interface LoginRequest {
  email: string;
  password: string;
  userAgent: string;
}

export interface RefreshTokenRequest {
  refreshToken: string;
}

export interface LogoutRequest {
  accessToken: string;
}

export interface ValidateTokenRequest {
  accessToken: string;
}

export interface AssignRoleRequest {
  userId: string;
  roleId: number;
}

export interface ListRolesRequest {}

export interface AuthResponse {
  accessToken: string;
  refreshToken: string;
  expiresAt: GrpcTimestamp;
  user: User;
}

export interface LogoutResponse {
  success: boolean;
}

export interface ValidateTokenResponse {
  valid: boolean;
  user?: User;
  reason: string;
}

export interface ListRolesResponse {
  roles: Role[];
}

export interface AuthGrpcService {
  register(
    request: RegisterRequest,
    metadata: Metadata,
  ): Observable<AuthResponse>;
  login(request: LoginRequest, metadata: Metadata): Observable<AuthResponse>;
  refreshToken(
    request: RefreshTokenRequest,
    metadata: Metadata,
  ): Observable<AuthResponse>;
  logout(
    request: LogoutRequest,
    metadata: Metadata,
  ): Observable<LogoutResponse>;
  validateToken(
    request: ValidateTokenRequest,
    metadata: Metadata,
  ): Observable<ValidateTokenResponse>;
  assignRole(request: AssignRoleRequest, metadata: Metadata): Observable<User>;
  listRoles(
    request: ListRolesRequest,
    metadata: Metadata,
  ): Observable<ListRolesResponse>;
}
