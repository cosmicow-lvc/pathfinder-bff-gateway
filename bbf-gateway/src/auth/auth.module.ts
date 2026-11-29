import { Module } from '@nestjs/common';
import { AuthGrpcModule } from '../auth-grpc/auth-grpc.module.js';
import { AuthResolver } from './auth.resolver.js';

@Module({
  imports: [AuthGrpcModule],
  providers: [AuthResolver],
})
export class AuthModule {}
