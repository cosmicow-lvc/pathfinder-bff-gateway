import { AppError } from '../common/errors/app-error.js';
import { KafkaRequestTimeoutError } from '../kafka-request-reply/kafka-request-reply.service.js';
import { BusesService } from './buses.service.js';

describe('BusesService', () => {
  let kafka: { request: ReturnType<typeof vi.fn> };
  let service: BusesService;

  beforeEach(() => {
    kafka = { request: vi.fn() };
    service = new BusesService(kafka as never);
  });

  it('lists buses with an optional status filter', async () => {
    kafka.request.mockResolvedValue({ ok: true, data: [] });

    await expect(service.listBuses('ACTIVO')).resolves.toEqual([]);
    await expect(service.listBuses()).resolves.toEqual([]);
    expect(kafka.request).toHaveBeenNthCalledWith(
      1,
      'buses.bus.list',
      { estado: 'ACTIVO' },
    );
    expect(kafka.request).toHaveBeenNthCalledWith(
      2,
      'buses.bus.list',
      {},
    );
  });

  it('sends driver, bus, and status mutations to their Kafka topics', async () => {
    kafka.request.mockResolvedValue({ ok: true, data: { id: '1' } });

    const driverInput = {
      nombre: 'Ana',
      telefono: '5551234',
      rut: '12345678-9',
    };
    await service.listDrivers();
    await service.getBus('bus-1');
    const busInput = {
      patente: 'ABCD12',
      empresa: 'Transporte',
      driverId: 'driver-1',
    };

    await service.createDriver(driverInput);
    await service.createBus(busInput);
    await service.changeBusStatus('bus-1', 'EN_MANTENCION');

    expect(kafka.request).toHaveBeenNthCalledWith(
      1,
      'buses.driver.list',
      {},
    );
    expect(kafka.request).toHaveBeenNthCalledWith(
      2,
      'buses.bus.get',
      { busId: 'bus-1' },
    );
    expect(kafka.request).toHaveBeenNthCalledWith(
      3,
      'buses.driver.create',
      driverInput,
    );
    expect(kafka.request).toHaveBeenNthCalledWith(
      4,
      'buses.bus.create',
      busInput,
    );
    expect(kafka.request).toHaveBeenNthCalledWith(
      5,
      'buses.bus.change-status',
      { id: 'bus-1', estado: 'EN_MANTENCION' },
    );
  });

  it('lists buses by ids for batch travel hydration', async () => {
    kafka.request.mockResolvedValue({ ok: true, data: [] });

    await service.listBuses(undefined, ['bus-1', 'bus-2']);

    expect(kafka.request).toHaveBeenCalledWith('buses.bus.list', {
      ids: ['bus-1', 'bus-2'],
    });
  });

  it('maps Kafka errors and timeouts to application errors', async () => {
    kafka.request.mockResolvedValue({
      ok: false,
      error: { code: 'CONFLICT', message: 'Patente duplicada' },
    });

    await expect(
      service.createBus({
        patente: 'ABCD12',
        empresa: 'Transporte',
        driverId: 'driver-1',
      }),
    ).rejects.toMatchObject({
      code: 'CONFLICT',
      message: 'Patente duplicada',
    } satisfies Partial<AppError>);

    kafka.request.mockRejectedValue(
      new KafkaRequestTimeoutError('buses.bus.get', 5000),
    );
    await expect(service.getBus('bus-1')).rejects.toMatchObject({
      code: 'TIMEOUT',
    } satisfies Partial<AppError>);
  });
});
