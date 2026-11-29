import { DynamicModule, Module } from '@nestjs/common';
import { ClientKafka } from '@nestjs/microservices';
import { KafkaRequestReplyClient } from './kafka-request-reply.service.js';

export const KAFKA_REQUEST_REPLY_OPTIONS = Symbol(
  'KAFKA_REQUEST_REPLY_OPTIONS',
);
export const KAFKA_REQUEST_REPLY_CLIENT = Symbol('KAFKA_REQUEST_REPLY_CLIENT');

export interface KafkaRequestReplyModuleOptions {
  clientId: string;
  brokers: string[];
  groupId: string;
  requestTopics: string[];
  defaultTimeoutMs?: number;
}

@Module({})
export class KafkaRequestReplyModule {
  static register(options: KafkaRequestReplyModuleOptions): DynamicModule {
    const defaultTimeoutMs = options.defaultTimeoutMs ?? 5000;

    if (!options.clientId.trim()) {
      throw new Error('Kafka clientId must not be empty');
    }
    if (options.brokers.length === 0 || options.brokers.some((broker) => !broker.trim())) {
      throw new Error('At least one valid Kafka broker is required');
    }
    if (!options.groupId.trim()) {
      throw new Error('Kafka groupId must not be empty');
    }
    if (
      options.requestTopics.length === 0 ||
      options.requestTopics.some((topic) => !topic.trim())
    ) {
      throw new Error('At least one valid Kafka request topic is required');
    }
    if (!Number.isFinite(defaultTimeoutMs) || defaultTimeoutMs <= 0) {
      throw new Error('Kafka defaultTimeoutMs must be a positive number');
    }

    const configuredOptions = { ...options, defaultTimeoutMs };

    return {
      module: KafkaRequestReplyModule,
      providers: [
        {
          provide: KAFKA_REQUEST_REPLY_OPTIONS,
          useValue: configuredOptions,
        },
        {
          provide: KAFKA_REQUEST_REPLY_CLIENT,
          useFactory: (moduleOptions: KafkaRequestReplyModuleOptions) =>
            new ClientKafka({
              client: {
                clientId: moduleOptions.clientId,
                brokers: moduleOptions.brokers,
              },
              consumer: { groupId: moduleOptions.groupId },
            }),
          inject: [KAFKA_REQUEST_REPLY_OPTIONS],
        },
        KafkaRequestReplyClient,
      ],
      exports: [KafkaRequestReplyClient],
    };
  }
}
