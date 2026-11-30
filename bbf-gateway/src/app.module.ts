import {
  MiddlewareConsumer,
  Module,
  NestModule,
  RequestMethod,
} from '@nestjs/common';
import { APP_FILTER, APP_GUARD } from '@nestjs/core';
import { GraphQLModule } from '@nestjs/graphql';
import { ApolloDriver, ApolloDriverConfig } from '@nestjs/apollo';
import { AuthGrpcModule } from './auth-grpc/auth-grpc.module.js';
import { AuthModule } from './auth/auth.module.js';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { BusesModule } from './buses/buses.module.js';
import { McpOptimizerModule } from './mcp-optimizer/mcp-optimizer.module.js';
import { RutasModule } from './rutas/rutas.module.js';
import { CorrelationMiddleware } from './common/correlation/correlation.js';
import { AllExceptionsFilter } from './common/errors/all-exceptions.filter.js';
import { AuthGuard } from './auth/auth.guard.js';
import { Request, Response } from 'express';
import { TimeScalar } from './common/scalars/time.scalar.js';

@Module({
  imports: [
    GraphQLModule.forRoot<ApolloDriverConfig>({
      driver: ApolloDriver,
      autoSchemaFile: {
        path: 'schema/schema.graphql',
      },
      context: ({ req, res }: { req: Request; res: Response }) => ({
        req,
        res,
      }),
    }),
    AuthGrpcModule,
    AuthModule,
    BusesModule,
    McpOptimizerModule,
    RutasModule,
  ],
  controllers: [AppController],
  providers: [
    AppService,
    TimeScalar,
    { provide: APP_GUARD, useClass: AuthGuard },
    { provide: APP_FILTER, useClass: AllExceptionsFilter },
  ],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer): void {
    consumer
      .apply(CorrelationMiddleware)
      .forRoutes({ path: 'graphql', method: RequestMethod.ALL });
  }
}
