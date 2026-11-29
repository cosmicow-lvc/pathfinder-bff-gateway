import { ClientKafka } from '@nestjs/microservices';
import { NEVER, of } from 'rxjs';
import {
  KafkaRequestReplyClient,
  KafkaRequestTimeoutError,
} from './kafka-request-reply.service.js';

describe('KafkaRequestReplyClient', () => {
  const options = {
    clientId: 'test-client',
    brokers: ['localhost:9092'],
    groupId: 'test-group',
    requestTopics: ['orders'],
    defaultTimeoutMs: 100,
  };
  let kafka: {
    subscribeToResponseOf: ReturnType<typeof vi.fn>;
    connect: ReturnType<typeof vi.fn>;
    close: ReturnType<typeof vi.fn>;
    send: ReturnType<typeof vi.fn>;
  };
  let client: KafkaRequestReplyClient;

  beforeEach(() => {
    kafka = {
      subscribeToResponseOf: vi.fn(),
      connect: vi.fn().mockResolvedValue(undefined),
      close: vi.fn().mockResolvedValue(undefined),
      send: vi.fn(),
    };
    client = new KafkaRequestReplyClient(
      kafka as unknown as ClientKafka,
      options,
    );
  });

  it('subscribes to response topics before connecting', async () => {
    await client.onModuleInit();

    expect(kafka.subscribeToResponseOf).toHaveBeenCalledWith('orders');
    expect(kafka.connect).toHaveBeenCalledOnce();
  });

  it('sends a request and resolves with its reply', async () => {
    kafka.send.mockReturnValue(of({ accepted: true }));

    await expect(
      client.request('orders', { orderId: '123' }),
    ).resolves.toEqual({ accepted: true });
    expect(kafka.send).toHaveBeenCalledWith(
      'orders',
      expect.objectContaining({
        value: { orderId: '123' },
        headers: expect.objectContaining({
          'x-correlation-id': expect.any(String),
        }),
      }),
    );
  });

  it('rejects when the reply does not arrive before the timeout', async () => {
    kafka.send.mockReturnValue(NEVER);

    await expect(client.request('orders', {}, 5)).rejects.toBeInstanceOf(
      KafkaRequestTimeoutError,
    );
  });

  it('rejects unregistered topics before sending', async () => {
    await expect(client.request('unknown', {})).rejects.toThrow(
      'not registered',
    );
    expect(kafka.send).not.toHaveBeenCalled();
  });

  it('closes the Kafka client during module shutdown', async () => {
    await client.onModuleDestroy();

    expect(kafka.close).toHaveBeenCalledOnce();
  });
});
