import { AppError } from '../common/errors/app-error.js';
import { KafkaRequestTimeoutError } from '../kafka-request-reply/kafka-request-reply.service.js';
import { RutasService } from './rutas.service.js';

describe('RutasService', () => {
  let kafka: { request: ReturnType<typeof vi.fn> };
  let service: RutasService;

  beforeEach(() => {
    kafka = { request: vi.fn() };
    service = new RutasService(kafka as never);
  });

  it('returns city data from an ok envelope', async () => {
    kafka.request.mockResolvedValue({
      ok: true,
      data: [
        { id: '1', nombre: 'Santiago', pais: 'Chile', region: 'RM' },
      ],
    });

    await expect(service.listCities('Chile')).resolves.toEqual([
      { id: '1', nombre: 'Santiago', pais: 'Chile', region: 'RM' },
    ]);
    expect(kafka.request).toHaveBeenCalledWith(
      'rutas.city.list',
      { pais: 'Chile' },
    );
  });

  it('maps a Kafka error envelope to AppError', async () => {
    kafka.request.mockResolvedValue({
      ok: false,
      error: { code: 'NOT_FOUND', message: 'Ciudad no encontrada' },
    });

    await expect(service.getCity('missing')).rejects.toMatchObject({
      code: 'NOT_FOUND',
      message: 'Ciudad no encontrada',
    } satisfies Partial<AppError>);
  });

  it('maps Kafka timeout to TIMEOUT', async () => {
    kafka.request.mockRejectedValue(
      new KafkaRequestTimeoutError('rutas.city.list', 5000),
    );

    await expect(service.listCities()).rejects.toMatchObject({
      code: 'TIMEOUT',
    } satisfies Partial<AppError>);
  });
});
