import {
  InternalServerErrorException,
  UnauthorizedException,
} from '@nestjs/common';
import {
  Args,
  Context,
  Mutation,
  Query,
  Resolver,
} from '@nestjs/graphql';
import type { Request } from 'express';
import { AuthGrpcClient } from '../auth-grpc/auth-grpc.service.js';
import type {
  AuthResponse,
  GrpcTimestamp,
  User as GrpcUser,
} from '../auth-grpc/auth-grpc.types.js';
import { getCorrelationId } from '../common/correlation/correlation.js';
import { Public } from './public.decorator.js';
import {
  AuthPayload,
  LoginInput,
  RegisterInput,
  User,
} from './auth.types.js';
import { AppError } from '../common/errors/app-error.js';

interface AuthGraphqlRequest {
  headers: Request['headers'];
  correlationId?: string;
  user?: GrpcUser;
}

@Resolver()
export class AuthResolver {
  constructor(private readonly authGrpcClient: AuthGrpcClient) {}

  @Query(() => User, { name: 'me' })
  me(@Context('req') request: AuthGraphqlRequest): User {
    if (!request?.user) {
      throw new UnauthorizedException('El usuario autenticado no está disponible');
    }
    return this.toUser(request.user);
  }

  @Mutation(() => Boolean, { name: 'logout' })
  async logout(@Context('req') request: AuthGraphqlRequest): Promise<boolean> {
    const authorization = request?.headers?.authorization?.trim() ?? '';
    const token = /^Bearer\s+(\S+)$/i.exec(authorization)?.[1];

    if (!token) {
      throw new UnauthorizedException('Se requiere un token de acceso Bearer');
    }

    const correlationId = this.requireCorrelationId(request);
    try {
      const response = await this.authGrpcClient.logout(
        { accessToken: token },
        correlationId,
      );
      return response.success;
    } catch (error) {
      if (error instanceof AppError) {
        throw error;
      }
      throw new AppError(
        'UPSTREAM_ERROR',
        'El servicio de autenticación no está disponible',
      );
    }
  }

  @Mutation(() => AuthPayload, { name: 'register' })
  @Public()
  async register(
    @Args('input', { type: () => RegisterInput }) input: RegisterInput,
    @Context('req') request: AuthGraphqlRequest,
  ): Promise<AuthPayload> {
    const response = await this.authGrpcClient.register(
      input,
      this.requireCorrelationId(request),
    );
    return this.toAuthPayload(response);
  }

  @Mutation(() => AuthPayload, { name: 'login' })
  @Public()
  async login(
    @Args('input', { type: () => LoginInput }) input: LoginInput,
    @Context('req') request: AuthGraphqlRequest,
  ): Promise<AuthPayload> {
    const userAgentHeader = request.headers['user-agent'];
    const response = await this.authGrpcClient.login(
      {
        email: input.email,
        password: input.password,
        userAgent: Array.isArray(userAgentHeader)
          ? (userAgentHeader[0] ?? '')
          : (userAgentHeader ?? ''),
      },
      this.requireCorrelationId(request),
    );
    return this.toAuthPayload(response);
  }

  @Mutation(() => AuthPayload, { name: 'refreshToken' })
  @Public()
  async refreshToken(
    @Args('refreshToken') refreshToken: string,
    @Context('req') request: AuthGraphqlRequest,
  ): Promise<AuthPayload> {
    const response = await this.authGrpcClient.refreshToken(
      { refreshToken },
      this.requireCorrelationId(request),
    );
    return this.toAuthPayload(response);
  }

  private requireCorrelationId(request: AuthGraphqlRequest): string {
    const correlationId = request.correlationId ?? getCorrelationId();
    if (!correlationId?.trim()) {
      throw new InternalServerErrorException('Correlation ID is unavailable');
    }
    return correlationId;
  }

  private toAuthPayload(response: AuthResponse): AuthPayload {
    return {
      ...response,
      refreshToken: response.refreshToken || null,
      expiresAt: this.toDate(response.expiresAt),
      user: this.toUser(response.user),
    };
  }

  private toUser(user: GrpcUser): User {
    return {
      ...user,
      createdAt: this.toDate(user.createdAt),
    };
  }

  private toDate(timestamp: GrpcTimestamp): Date {
    const milliseconds =
      Number(timestamp.seconds) * 1000 + timestamp.nanos / 1_000_000;
    const date = new Date(milliseconds);

    if (!Number.isFinite(milliseconds) || Number.isNaN(date.getTime())) {
      throw new InternalServerErrorException(
        'Auth service returned an invalid timestamp',
      );
    }
    return date;
  }
}
