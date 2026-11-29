import { Module } from '@nestjs/common';
import { BusesModule } from '../buses/buses.module.js';
import { KafkaRequestReplyModule } from '../kafka-request-reply/kafka-request-reply.module.js';
import { McpOptimizerModule } from '../mcp-optimizer/mcp-optimizer.module.js';
import { RutasResolver } from './rutas.resolver.js';
import { RutasService } from './rutas.service.js';

const RUTAS_REQUEST_TOPICS = [
  'rutas.city.list',
  'rutas.city.get',
  'rutas.city.create',
  'rutas.city.update',
  'rutas.city.delete',
  'rutas.ruta.list',
  'rutas.ruta.get',
  'rutas.ruta.create',
  'rutas.ruta.delete',
  'rutas.travel.list',
  'rutas.travel.get',
  'rutas.travel.create',
  'rutas.travel.update',
];

@Module({
  imports: [
    BusesModule,
    McpOptimizerModule,
    KafkaRequestReplyModule.register({
      clientId: process.env.KAFKA_CLIENT_ID?.trim() || 'bff-gateway',
      brokers: (process.env.KAFKA_BROKERS?.trim() || 'localhost:9092')
        .split(',')
        .map((broker) => broker.trim())
        .filter(Boolean),
      groupId:
        process.env.KAFKA_GROUP_ID?.trim() || 'bff-gateway-client',
      requestTopics: RUTAS_REQUEST_TOPICS,
      defaultTimeoutMs: 5000,
    }),
  ],
  providers: [RutasService, RutasResolver],
  exports: [RutasService],
})
export class RutasModule {}
