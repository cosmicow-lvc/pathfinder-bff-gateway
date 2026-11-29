import { Injectable } from '@nestjs/common';
import { KafkaRequestReplyClient } from '../kafka-request-reply/kafka-request-reply.service.js';
import { KafkaRequestTimeoutError } from '../kafka-request-reply/kafka-request-reply.service.js';
import {
  AppError,
  ErrorCode,
} from '../common/errors/app-error.js';
import {
  City,
  CityInput,
  KafkaEnvelope,
  Ruta,
  RutaInput,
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
  constructor(private readonly kafka: KafkaRequestReplyClient) {}

  listCities(pais?: string): Promise<City[]> {
    return this.request<City[]>('rutas.city.list', {
      ...(pais ? { pais } : {}),
    });
  }

  getCity(id: string): Promise<City> {
    return this.request<City>('rutas.city.get', { id });
  }

  createCity(input: CityInput): Promise<City> {
    return this.request<City>('rutas.city.create', input);
  }

  updateCity(id: string, input: CityInput): Promise<City> {
    return this.request<City>('rutas.city.update', { id, ...input });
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
