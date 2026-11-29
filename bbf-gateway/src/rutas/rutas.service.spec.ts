import { AppError } from '../common/errors/app-error.js';
import { KafkaRequestTimeoutError } from '../kafka-request-reply/kafka-request-reply.service.js';
import { RutasService } from './rutas.service.js';

describe('RutasService', () => {
  let kafka: { request: ReturnType<typeof vi.fn> };
  let buses: {
    listBuses: ReturnType<typeof vi.fn>;
    getBus: ReturnType<typeof vi.fn>;
  };
  let service: RutasService;

  beforeEach(() => {
    kafka = { request: vi.fn() };
    buses = {
      listBuses: vi.fn(),
      getBus: vi.fn(),
    };
    service = new RutasService(kafka as never, buses as never);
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

  it('lists and hydrates travels with buses in a batch', async () => {
    kafka.request.mockResolvedValue({
      ok: true,
      data: [
        {
          id: 'travel-1',
          ruta: {
            id: 'ruta-1',
            inicio: { id: 'city-1', nombre: 'Santiago', pais: 'Chile', region: 'RM' },
            destino: { id: 'city-2', nombre: 'Valparaíso', pais: 'Chile', region: 'Valparaíso' },
          },
          busId: 'bus-1',
          costo: 12000,
          divisa: 'CLP',
          duracionMinutos: 120,
          horaSalida: '08:30',
          diasOperacion: [1, 2, 3],
          activo: true,
          createdAt: '2026-11-29T12:00:00Z',
          updatedAt: '2026-11-29T12:00:00Z',
        },
      ],
    });
    buses.listBuses.mockResolvedValue([
      {
        id: 'bus-1',
        patente: 'ABCD12',
        empresa: 'Transporte',
        estado: 'ACTIVO',
        driver: {
          id: 'driver-1',
          nombre: 'Ana',
          telefono: '555',
          rut: '123',
          activo: true,
        },
        updatedAt: '2026-11-29T12:00:00Z',
      },
    ]);

    await expect(
      service.listTravels({ inicioId: 'city-1', soloActivos: true }),
    ).resolves.toMatchObject([
      { id: 'travel-1', bus: { id: 'bus-1', patente: 'ABCD12' } },
    ]);
    expect(kafka.request).toHaveBeenCalledWith('rutas.travel.list', {
      inicioId: 'city-1',
      soloActivos: true,
    });
    expect(buses.listBuses).toHaveBeenCalledWith(undefined, ['bus-1']);
  });

  it('creates and updates travels through Kafka', async () => {
    kafka.request.mockResolvedValue({
      ok: true,
      data: {
        id: 'travel-1',
        ruta: { id: 'ruta-1', inicio: {}, destino: {} },
        busId: 'bus-1',
        costo: 12000,
        divisa: 'CLP',
        duracionMinutos: 120,
        horaSalida: '08:30',
        diasOperacion: [1, 2, 3],
        activo: true,
        createdAt: '2026-11-29T12:00:00Z',
        updatedAt: '2026-11-29T12:00:00Z',
      },
    });
    buses.getBus.mockResolvedValue({
      id: 'bus-1',
      patente: 'ABCD12',
      empresa: 'Transporte',
      estado: 'ACTIVO',
      driver: {},
      updatedAt: '2026-11-29T12:00:00Z',
    });

    await service.createTravel({
      rutaId: 'ruta-1',
      busId: 'bus-1',
      costo: 12000,
      divisa: 'CLP',
      duracionMinutos: 120,
      horaSalida: '08:30',
      diasOperacion: [1, 2, 3],
    });
    await service.updateTravel('travel-1', { activo: false });

    expect(kafka.request).toHaveBeenNthCalledWith(
      1,
      'rutas.travel.create',
      expect.objectContaining({ rutaId: 'ruta-1', busId: 'bus-1' }),
    );
    expect(kafka.request).toHaveBeenNthCalledWith(
      2,
      'rutas.travel.update',
      { id: 'travel-1', activo: false },
    );
  });

  it('gathers route data and returns the MCP recommendation', async () => {
    const mcp = { optimize: vi.fn() };
    service = new RutasService(kafka as never, buses as never, mcp as never);

    kafka.request.mockImplementation((topic: string) => {
      if (topic === 'rutas.city.get') {
        return Promise.resolve({
          ok: true,
          data:
            kafka.request.mock.calls.filter(
              ([calledTopic]) => calledTopic === 'rutas.city.get',
            ).length === 1
              ? { id: 'city-1', nombre: 'Santiago', pais: 'Chile', region: 'RM' }
              : { id: 'city-2', nombre: 'Valparaíso', pais: 'Chile', region: 'Valparaíso' },
        });
      }
      if (topic === 'rutas.ruta.list') {
        return Promise.resolve({
          ok: true,
          data: [{ id: 'ruta-1', inicio: {}, destino: {} }],
        });
      }
      return Promise.resolve({
        ok: true,
        data: [{
          id: 'travel-1',
          ruta: { id: 'ruta-1', inicio: {}, destino: {} },
          busId: 'bus-1',
          costo: 12000,
          divisa: 'CLP',
          duracionMinutos: 120,
          horaSalida: '08:30',
          diasOperacion: [1, 2, 3],
          activo: true,
          createdAt: '2026-11-29T12:00:00Z',
          updatedAt: '2026-11-29T12:00:00Z',
        }],
      });
    });
    buses.listBuses.mockResolvedValue([{
      id: 'bus-1',
      patente: 'ABCD12',
      empresa: 'Transporte',
      estado: 'ACTIVO',
      driver: {},
      updatedAt: '2026-11-29T12:00:00Z',
    }]);
    mcp.optimize.mockResolvedValue({
      recommendedTravelId: 'travel-1',
      criterioUsado: 'BALANCED',
      justificacion: 'Mejor opción',
      alternativas: [],
    });

    await expect(service.optimizeRoute({
      inicioId: 'city-1',
      destinoId: 'city-2',
      criterio: 'BALANCED',
    })).resolves.toMatchObject({
      recommended: { id: 'travel-1', bus: { id: 'bus-1' } },
      justificacion: 'Mejor opción',
      alternativas: [],
    });
    expect(kafka.request).toHaveBeenCalledWith('rutas.ruta.list', {
      inicioId: 'city-1',
      destinoId: 'city-2',
    });
    expect(kafka.request).toHaveBeenCalledWith('rutas.travel.list', {
      inicioId: 'city-1',
      destinoId: 'city-2',
      soloActivos: true,
    });
    expect(mcp.optimize).toHaveBeenCalledWith(
      expect.objectContaining({
        criterio: 'BALANCED',
        inicio: expect.objectContaining({ id: 'city-1' }),
        destino: expect.objectContaining({ id: 'city-2' }),
        travels: [expect.objectContaining({ id: 'travel-1' })],
      }),
    );
  });
});
