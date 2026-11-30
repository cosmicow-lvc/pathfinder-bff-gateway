import {
  Inject,
  Injectable,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import { ClientKafka } from '@nestjs/microservices';
import { firstValueFrom, TimeoutError, timeout } from 'rxjs';
import {
  KAFKA_REQUEST_REPLY_CLIENT,
  KAFKA_REQUEST_REPLY_OPTIONS,
  KafkaRequestReplyModuleOptions,
} from './kafka-request-reply.constants.js';
import { getCorrelationId } from '../common/correlation/correlation.js';
import { randomUUID } from 'node:crypto';
import { AppError } from '../common/errors/app-error.js';

@Injectable()
export class KafkaRequestReplyClient implements OnModuleInit, OnModuleDestroy {
  private readonly requestTopics: Set<string>;

  constructor(
    @Inject(KAFKA_REQUEST_REPLY_CLIENT)
    private readonly client: ClientKafka,
    @Inject(KAFKA_REQUEST_REPLY_OPTIONS)
    private readonly options: KafkaRequestReplyModuleOptions & {
      defaultTimeoutMs: number;
    },
  ) {
    this.requestTopics = new Set(options.requestTopics);
  }

  async onModuleInit(): Promise<void> {
    for (const topic of this.requestTopics) {
      this.client.subscribeToResponseOf(topic);
    }
    if (process.env.GRAPHQL_SCHEMA_ONLY === 'true') {
      return;
    }
    await this.client.connect();
  }

  async onModuleDestroy(): Promise<void> {
    await this.client.close();
  }

  async request<TResponse, TRequest = unknown>(
    topic: string,
    payload: TRequest,
    timeoutMs = this.options.defaultTimeoutMs,
  ): Promise<TResponse> {
    if (!this.requestTopics.has(topic)) {
      throw new Error(
        `Kafka request topic "${topic}" is not registered in KafkaRequestReplyModule`,
      );
    }
    if (!Number.isFinite(timeoutMs) || timeoutMs <= 0) {
      throw new Error('Kafka request timeout must be a positive number');
    }

    try {
      return await firstValueFrom(
        this.client
          .send<TResponse, TRequest>(topic, {
            value: payload,
            headers: {
              'x-correlation-id':
                getCorrelationId() ?? randomUUID(),
            },
          } as TRequest)
          .pipe(timeout({ first: timeoutMs })),
      );
    } catch (error) {
      if (error instanceof TimeoutError) {
        throw new KafkaRequestTimeoutError(topic, timeoutMs);
      }
      throw new AppError(
        'UPSTREAM_ERROR',
        'El servicio no está disponible',
        error,
      );
    }
  }
}

export class KafkaRequestTimeoutError extends Error {
  constructor(
    readonly topic: string,
    readonly timeoutMs: number,
  ) {
    super(`Kafka request to "${topic}" timed out after ${timeoutMs}ms`);
    this.name = 'KafkaRequestTimeoutError';
  }
}
