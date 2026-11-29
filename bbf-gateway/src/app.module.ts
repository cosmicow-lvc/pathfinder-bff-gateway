import { Module } from '@nestjs/common';
import { AuthGrpcModule } from './auth-grpc/auth-grpc.module.js';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';

@Module({
  imports: [AuthGrpcModule],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
