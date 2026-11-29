import { Test } from '@nestjs/testing';
import { HttpService } from '@nestjs/axios';
import { AxiosError, AxiosHeaders } from 'axios';
import { of, throwError } from 'rxjs';
import { McpOptimizerService } from './mcp-optimizer.service.js';
import { McpOptimizerModule } from './mcp-optimizer.module.js';
import {
  OptimizeRequest,
  OptimizeResponse,
} from './mcp-optimizer.types.js';

describe('McpOptimizerService', () => {
  const request: OptimizeRequest = {
    inicio: { id: '1', nombre: 'Coquimbo' },
    destino: { id: '2', nombre: 'Santiago' },
    travels: [
      {
        id: '10',
        costo: 12_000,
        divisa: 'CLP',
        duracionMinutos: 400,
        horaSalida: '08:30',
        diasOperacion: [1, 2, 3, 4, 5],
        bus: {
          id: 'bus-1',
          patente: 'ABCD12',
          empresa: 'Buses Norte',
          estado: 'ACTIVO',
        },
      },
    ],
  };
  const result: OptimizeResponse = {
    recommendedTravelId: '10',
    criterioUsado: 'BALANCED',
    justificacion: 'Mejor equilibrio entre costo y duración',
    alternativas: [],
  };
  let post: ReturnType<typeof vi.fn>;
  let service: McpOptimizerService;

  beforeEach(() => {
    post = vi.fn();
    service = new McpOptimizerService({ post } as unknown as HttpService);
  });

  it('posts the request and forwards its correlation id', async () => {
    post.mockReturnValue(of({ data: result }));

    await expect(service.optimize(request, 'trace-123')).resolves.toEqual(
      result,
    );
    expect(post).toHaveBeenCalledWith('/optimize', request, {
      headers: { 'x-correlation-id': 'trace-123' },
    });
  });

  it('maps HTTP client timeouts to a TIMEOUT error', async () => {
    post.mockReturnValue(
      throwError(() => new AxiosError('timeout', 'ECONNABORTED')),
    );

    await expect(service.optimize(request)).rejects.toMatchObject({
      code: 'TIMEOUT',
      message: 'El optimizador tardó demasiado en responder',
    });
  });

  it('preserves structured optimizer errors', async () => {
    const error = new AxiosError(
      'Request failed',
      'ERR_BAD_REQUEST',
      undefined,
      undefined,
      {
        status: 400,
        statusText: 'Bad Request',
        headers: new AxiosHeaders(),
        config: { headers: new AxiosHeaders() },
        data: {
          error: {
            code: 'BAD_REQUEST',
            message: 'Los viajes deben tener la misma divisa',
          },
        },
      },
    );
    post.mockReturnValue(throwError(() => error));

    await expect(service.optimize(request)).rejects.toMatchObject({
      code: 'BAD_REQUEST',
      message: 'Los viajes deben tener la misma divisa',
    });
  });

  it('maps unstructured HTTP failures to UPSTREAM_ERROR', async () => {
    const error = new AxiosError('Request failed', 'ERR_BAD_RESPONSE');
    error.response = {
      status: 502,
      statusText: 'Bad Gateway',
      headers: new AxiosHeaders(),
      config: { headers: new AxiosHeaders() },
      data: 'unavailable',
    };
    post.mockReturnValue(throwError(() => error));

    await expect(service.optimize(request)).rejects.toMatchObject({
      code: 'UPSTREAM_ERROR',
      message: 'El optimizador no está disponible',
    });
  });

  it('creates a correlation id when the caller does not provide one', async () => {
    post.mockReturnValue(of({ data: result }));

    await service.optimize(request);

    expect(post.mock.calls[0][2].headers['x-correlation-id']).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,
    );
  });

  it('does not mask non-HTTP errors', async () => {
    const error = new Error('unexpected');
    post.mockReturnValue(throwError(() => error));

    await expect(service.optimize(request)).rejects.toBe(error);
  });

  it('configures the HTTP client with the contract timeout', async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [McpOptimizerModule],
    }).compile();

    try {
      expect(moduleRef.get(HttpService).axiosRef.defaults.timeout).toBe(
        25_000,
      );
    } finally {
      await moduleRef.close();
    }
  });
});
