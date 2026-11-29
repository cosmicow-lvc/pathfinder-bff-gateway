import { MiddlewareConsumer, Module, NestModule, RequestMethod } from '@nestjs/common';
import { APP_FILTER } from '@nestjs/core';
import { GraphQLModule } from '@nestjs/graphql';
import { ApolloDriver, ApolloDriverConfig } from '@nestjs/apollo';
import { AuthGrpcModule } from './auth-grpc/auth-grpc.module.js';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { McpOptimizerModule } from './mcp-optimizer/mcp-optimizer.module.js';
import { RutasModule } from './rutas/rutas.module.js';
import { CorrelationMiddleware } from './common/correlation/correlation.js';
import { AllExceptionsFilter } from './common/errors/all-exceptions.filter.js';
import { Request, Response } from 'express';

@Module({
  imports: [
    GraphQLModule.forRoot<ApolloDriverConfig>({
      driver: ApolloDriver,
      typePaths: ['./contracts/schema.graphql'],
      context: ({
        req,
        res,
      }: {
        req: Request;
        res: Response;
      }) => ({ req, res }),
    }),
    AuthGrpcModule,
    McpOptimizerModule,
    RutasModule,
  ],
  controllers: [AppController],
  providers: [
    AppService,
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
