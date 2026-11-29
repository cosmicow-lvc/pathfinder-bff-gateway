import { InternalServerErrorException } from '@nestjs/common';
import { Args, Context, Mutation, Resolver } from '@nestjs/graphql';
import type { Request } from 'express';
import { AuthGrpcClient } from '../auth-grpc/auth-grpc.service.js';
import type {
  AuthResponse,
  GrpcTimestamp,
} from '../auth-grpc/auth-grpc.types.js';
import { getCorrelationId } from '../common/correlation/correlation.js';
import { Public } from './public.decorator.js';
import { AuthPayload, LoginInput, RegisterInput } from './auth.types.js';

interface AuthGraphqlRequest {
  headers: Request['headers'];
  correlationId?: string;
}

@Resolver()
export class AuthResolver {
  constructor(private readonly authGrpcClient: AuthGrpcClient) {}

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
      user: {
        ...response.user,
        createdAt: this.toDate(response.user.createdAt),
      },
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
