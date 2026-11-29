import { Module } from '@nestjs/common';
import { KafkaRequestReplyModule } from '../kafka-request-reply/kafka-request-reply.module.js';
import { BusesResolver } from './buses.resolver.js';
import { BusesService } from './buses.service.js';

const BUSES_REQUEST_TOPICS = [
  'buses.driver.list',
  'buses.driver.create',
  'buses.bus.list',
  'buses.bus.get',
  'buses.bus.create',
  'buses.bus.change-status',
];

@Module({
  imports: [
    KafkaRequestReplyModule.register({
      clientId: `${process.env.KAFKA_CLIENT_ID?.trim() || 'bff-gateway'}-buses`,
      brokers: (process.env.KAFKA_BROKERS?.trim() || 'localhost:9092')
        .split(',')
        .map((broker) => broker.trim())
        .filter(Boolean),
      groupId: `${process.env.KAFKA_GROUP_ID?.trim() || 'bff-gateway-client'}-buses`,
      requestTopics: BUSES_REQUEST_TOPICS,
      defaultTimeoutMs: 5000,
    }),
  ],
  providers: [BusesService, BusesResolver],
  exports: [BusesService],
})
export class BusesModule {}
