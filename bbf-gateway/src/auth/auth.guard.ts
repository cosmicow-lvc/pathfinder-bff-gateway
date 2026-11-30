import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Inject,
  Injectable,
  InternalServerErrorException,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { GqlExecutionContext } from '@nestjs/graphql';
import type { Request } from 'express';
import { AuthGrpcClient } from '../auth-grpc/auth-grpc.service.js';
import type { User } from '../auth-grpc/auth-grpc.types.js';
import { getCorrelationId } from '../common/correlation/correlation.js';
import { IS_PUBLIC_KEY } from './public.decorator.js';
import { ROLES_KEY } from './roles.decorator.js';

interface AuthenticatedRequest extends Request {
  correlationId?: string;
  user?: User;
}

interface GraphqlContext {
  req: AuthenticatedRequest;
}

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(
    @Inject(AuthGrpcClient)
    private readonly authGrpcClient: Pick<AuthGrpcClient, 'validateToken'>,
    private readonly reflector: Reflector,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    if (context.getType<string>() !== 'graphql') {
      return true;
    }

    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) {
      return true;
    }

    const graphqlContext = GqlExecutionContext.create(context);
    const request = graphqlContext.getContext<GraphqlContext>().req;
    const authorization = request.headers.authorization?.trim() ?? '';
    const token = /^Bearer\s+(\S+)$/i.exec(authorization)?.[1];

    if (!token) {
      throw new UnauthorizedException('Se requiere un token de acceso Bearer');
    }

    const correlationId = request.correlationId ?? getCorrelationId();
    if (!correlationId) {
      throw new InternalServerErrorException('El identificador de correlación no está disponible');
    }

    const validation = await this.authGrpcClient.validateToken(
      { accessToken: token },
      correlationId,
    );

    if (!validation.valid || !validation.user) {
      throw new UnauthorizedException('El token de acceso no es válido');
    }

    request.user = validation.user;

    const requiredRoles =
      this.reflector.getAllAndOverride<string[]>(ROLES_KEY, [
        context.getHandler(),
        context.getClass(),
      ]) ?? [];

    if (
      requiredRoles.length > 0 &&
      !requiredRoles.some((requiredRole) =>
        validation.user?.roles.some(
          (role) => role.nombre.toUpperCase() === requiredRole.toUpperCase(),
        ),
      )
    ) {
      throw new ForbiddenException('You do not have the required role');
    }

    return true;
  }
}
