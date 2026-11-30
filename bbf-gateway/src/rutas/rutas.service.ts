import { Injectable } from '@nestjs/common';
import { BusesService } from '../buses/buses.service.js';
import { Bus } from '../buses/buses.types.js';
import { KafkaRequestReplyClient } from '../kafka-request-reply/kafka-request-reply.service.js';
import { KafkaRequestTimeoutError } from '../kafka-request-reply/kafka-request-reply.service.js';
import {
  AppError,
  ErrorCode,
} from '../common/errors/app-error.js';
import { getCorrelationId } from '../common/correlation/correlation.js';
import {
  McpOptimizerError,
  McpOptimizerService,
} from '../mcp-optimizer/mcp-optimizer.service.js';
import {
  OptimizationCriterion,
  OptimizeRequest,
  OptimizeResponse,
} from '../mcp-optimizer/mcp-optimizer.types.js';
import {
  City,
  CityInput,
  KafkaEnvelope,
  Ruta,
  RutaInput,
  RawTravel,
  Travel,
  CreateTravelInput,
  UpdateTravelInput,
  TravelFilter,
} from './rutas.types.js';

const KAFKA_ERROR_CODES = new Set<ErrorCode>([
  'BAD_REQUEST',
  'NOT_FOUND',
  'CONFLICT',
  'BUS_NOT_FOUND',
  'BUS_NOT_ACTIVE',
  'INTERNAL',
]);

@Injectable()
export class RutasService {
  constructor(
    private readonly kafka: KafkaRequestReplyClient,
    private readonly busesService: BusesService,
    private readonly mcpOptimizer?: McpOptimizerService,
  ) {}

  async optimizeRoute(input: {
    inicioId: string;
    destinoId: string;
    criterio?: OptimizationCriterion;
  }): Promise<{
    recommended: Travel;
    justificacion: string;
    alternativas: Travel[];
  }> {
    if (!this.mcpOptimizer) {
      throw new AppError(
        'UPSTREAM_ERROR',
        'El optimizador de rutas no está disponible',
      );
    }

    try {
      const [inicio, destino, rutas, travels] = await Promise.all([
        this.getCity(input.inicioId),
        this.getCity(input.destinoId),
        this.listRutas(input.inicioId, input.destinoId),
        this.listTravels({
          inicioId: input.inicioId,
          destinoId: input.destinoId,
          soloActivos: true,
        }),
      ]);

      if (rutas.length === 0) {
        throw new AppError(
          'NOT_FOUND',
          'No existe una ruta entre las ciudades indicadas',
        );
      }

      if (travels.length === 0) {
        throw new AppError(
          'NOT_FOUND',
          'No existen viajes activos para la ruta indicada',
        );
      }

      const optimizerRequest: OptimizeRequest = {
        ...(input.criterio ? { criterio: input.criterio } : {}),
        inicio: {
          id: String(inicio.id),
          nombre: inicio.nombre,
          pais: inicio.pais,
          region: inicio.region,
        },
        destino: {
          id: String(destino.id),
          nombre: destino.nombre,
          pais: destino.pais,
          region: destino.region,
        },
        travels: travels.map((travel) => ({
          id: String(travel.id),
          costo: travel.costo,
          divisa: travel.divisa,
          duracionMinutos: travel.duracionMinutos,
          horaSalida: travel.horaSalida,
          diasOperacion: travel.diasOperacion,
          bus: {
            id: String(travel.bus.id),
            patente: travel.bus.patente,
            empresa: travel.bus.empresa,
            estado: travel.bus.estado,
          },
        })),
      };

      const correlationId = getCorrelationId();
      const result: OptimizeResponse = correlationId
        ? await this.mcpOptimizer.optimize(optimizerRequest, correlationId)
        : await this.mcpOptimizer.optimize(optimizerRequest);
      const travelsById = new Map(
        travels.map((travel) => [travel.id, travel]),
      );
      const recommended = travelsById.get(result.recommendedTravelId);

      if (!recommended) {
        throw new AppError(
          'UPSTREAM_ERROR',
          'El optimizador devolvió una recomendación inválida',
        );
      }

      return {
        recommended,
        justificacion: result.justificacion,
        alternativas: result.alternativas
          .map((id) => travelsById.get(id))
          .filter((travel): travel is Travel => travel !== undefined),
      };
    } catch (error) {
      if (error instanceof McpOptimizerError) {
        throw new AppError(
          error.code === 'UNAUTHENTICATED'
            ? 'UNAUTHENTICATED'
            : error.code === 'FORBIDDEN'
              ? 'FORBIDDEN'
              : error.code === 'TIMEOUT'
                ? 'TIMEOUT'
                : error.code === 'BAD_REQUEST'
                  ? 'BAD_REQUEST'
                  : error.code === 'INTERNAL'
                    ? 'INTERNAL'
                    : 'UPSTREAM_ERROR',
          error.message,
        );
      }
      throw error;
    }
  }

  async listCities(pais?: string): Promise<City[]> {
    const cities = await this.request<City[]>('rutas.city.list', {
      ...(pais ? { pais } : {}),
    });
    return cities.map((city) => this.normalizeCity(city));
  }

  async getCity(id: string): Promise<City> {
    const city = await this.request<City>('rutas.city.get', { id });
    return this.normalizeCity(city);
  }

  async createCity(input: CityInput): Promise<City> {
    const city = await this.request<City>('rutas.city.create', input);
    return this.normalizeCity(city);
  }

  async updateCity(id: string, input: CityInput): Promise<City> {
    const city = await this.request<City>('rutas.city.update', { id, ...input });
    return this.normalizeCity(city);
  }

  deleteCity(id: string): Promise<boolean> {
    return this.request<{ deleted: boolean }>(
      'rutas.city.delete',
      { id },
    ).then((result) => result.deleted);
  }

  listRutas(inicioId?: string, destinoId?: string): Promise<Ruta[]> {
    return this.request<Ruta[]>('rutas.ruta.list', {
      ...(inicioId ? { inicioId } : {}),
      ...(destinoId ? { destinoId } : {}),
    });
  }

  getRuta(id: string): Promise<Ruta> {
    return this.request<Ruta>('rutas.ruta.get', { id });
  }

  createRuta(input: RutaInput): Promise<Ruta> {
    return this.request<Ruta>('rutas.ruta.create', input);
  }

  deleteRuta(id: string): Promise<boolean> {
    return this.request<{ deleted: boolean }>(
      'rutas.ruta.delete',
      { id },
    ).then((result) => result.deleted);
  }

  async listTravels(filter?: TravelFilter): Promise<Travel[]> {
    const payload: Record<string, unknown> = {};
    if (filter?.inicioId) payload.inicioId = filter.inicioId;
    if (filter?.destinoId) payload.destinoId = filter.destinoId;
    if (filter?.diaOperacion !== undefined) {
      payload.diaOperacion = filter.diaOperacion;
    }
    if (filter?.soloActivos !== undefined) {
      payload.soloActivos = filter.soloActivos;
    }

    const rawTravels = await this.request<RawTravel[]>(
      'rutas.travel.list',
      payload,
    );
    return this.hydrateTravels(rawTravels);
  }

  async getTravel(id: string): Promise<Travel> {
    const rawTravel = await this.request<RawTravel>(
      'rutas.travel.get',
      { id },
    );
    return this.hydrateTravel(rawTravel);
  }

  async createTravel(input: CreateTravelInput): Promise<Travel> {
    const rawTravel = await this.request<RawTravel>(
      'rutas.travel.create',
      input,
    );
    return this.hydrateTravel(rawTravel);
  }

  async updateTravel(
    id: string,
    input: UpdateTravelInput,
  ): Promise<Travel> {
    const rawTravel = await this.request<RawTravel>(
      'rutas.travel.update',
      { id, ...input },
    );
    return this.hydrateTravel(rawTravel);
  }

  private normalizeCity(city: City): City {
    return {
      ...city,
      id: String(city.id),
    };
  }

  private async hydrateTravels(rawTravels: RawTravel[]): Promise<Travel[]> {
    const busIds = [...new Set(rawTravels.map((travel) => travel.busId))];
    if (!busIds.length) return [];

    const buses = await this.busesService.listBuses(undefined, busIds);
    const busesById = new Map(buses.map((bus) => [bus.id, bus]));

    return rawTravels.map((travel) => {
      const bus = busesById.get(travel.busId);
      if (!bus) {
        throw new AppError(
          'UPSTREAM_ERROR',
          'El servicio de buses devolvió una respuesta incompleta',
        );
      }
      return this.toTravel(travel, bus);
    });
  }

  private async hydrateTravel(rawTravel: RawTravel): Promise<Travel> {
    const bus = await this.busesService.getBus(rawTravel.busId);
    return this.toTravel(rawTravel, bus);
  }

  private toTravel(
    rawTravel: RawTravel,
    bus: Bus,
  ): Travel {
    return {
      id: rawTravel.id,
      ruta: rawTravel.ruta,
      bus,
      costo: rawTravel.costo,
      divisa: rawTravel.divisa,
      duracionMinutos: rawTravel.duracionMinutos,
      horaSalida: rawTravel.horaSalida,
      diasOperacion: rawTravel.diasOperacion,
      activo: rawTravel.activo,
      createdAt: rawTravel.createdAt,
      updatedAt: rawTravel.updatedAt,
    };
  }

  private async request<T>(
    topic: string,
    payload: unknown,
  ): Promise<T> {
    try {
      const envelope = await this.kafka.request<
        KafkaEnvelope<T>,
        unknown
      >(topic, payload);

      if (!envelope || typeof envelope.ok !== 'boolean') {
        throw new AppError(
          'UPSTREAM_ERROR',
          'El servicio de rutas devolvió una respuesta inválida',
        );
      }
      if (!envelope.ok) {
        const code = envelope.error?.code;
        if (code === 'CONFLICT') {
          throw new AppError(
            'CONFLICT',
            envelope.error?.message ?? 'El recurso ya existe',
          );
        }
        if (code && KAFKA_ERROR_CODES.has(code as ErrorCode)) {
          throw new AppError(
            code as ErrorCode,
            code === 'INTERNAL'
              ? 'Error interno del servidor'
              : (envelope.error?.message ?? 'La solicitud no es válida'),
          );
        }
        throw new AppError(
          'UPSTREAM_ERROR',
          'El servicio de rutas no está disponible',
        );
      }
      return envelope.data as T;
    } catch (error) {
      if (error instanceof KafkaRequestTimeoutError) {
        throw new AppError(
          'TIMEOUT',
          'El servicio de rutas tardó demasiado en responder',
        );
      }
      if (error instanceof AppError) {
        throw error;
      }
      throw new AppError(
        'UPSTREAM_ERROR',
        'El servicio de rutas no está disponible',
      );
    }
  }
}