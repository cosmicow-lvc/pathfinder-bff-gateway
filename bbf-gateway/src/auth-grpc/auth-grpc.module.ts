import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Module } from '@nestjs/common';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { AUTH_GRPC_CLIENT } from './auth-grpc.constants.js';
import { AuthGrpcClient } from './auth-grpc.service.js';

const moduleDirectory = resolve(fileURLToPath(new URL('.', import.meta.url)));
const authProtoPath = [
  resolve(moduleDirectory, '../auth.proto'),
  resolve(moduleDirectory, '../contracts/auth.proto'),
  resolve(moduleDirectory, '../../contracts/auth.proto'),
].find(existsSync);

if (!authProtoPath) {
  throw new Error('Auth gRPC proto file was not found in contracts/auth.proto');
}

@Module({
  imports: [
    ClientsModule.register([
      {
        name: AUTH_GRPC_CLIENT,
        transport: Transport.GRPC,
        options: {
          package: 'auth.v1',
          protoPath: authProtoPath,
          url: process.env.AUTH_GRPC_URL?.trim() || 'ms-auth:5000',
        },
      },
    ]),
  ],
  providers: [AuthGrpcClient],
  exports: [AuthGrpcClient],
})
export class AuthGrpcModule {}
