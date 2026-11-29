import { Injectable } from '@nestjs/common';
import { AppError, ErrorCode } from '../common/errors/app-error.js';
import {
  KafkaRequestReplyClient,
  KafkaRequestTimeoutError,
} from '../kafka-request-reply/kafka-request-reply.service.js';
import {
  Bus,
  BusInput,
  BusStatus,
  Driver,
  DriverInput,
  KafkaEnvelope,
} from './buses.types.js';

const KAFKA_ERROR_CODES = new Set<ErrorCode>([
  'BAD_REQUEST',
  'NOT_FOUND',
  'CONFLICT',
  'BUS_NOT_FOUND',
  'BUS_NOT_ACTIVE',
  'INTERNAL',
]);

@Injectable()
export class BusesService {
  constructor(private readonly kafka: KafkaRequestReplyClient) {}

  listBuses(estado?: BusStatus, ids?: string[]): Promise<Bus[]> {
    const payload: { estado?: BusStatus; ids?: string[] } = {};
    if (estado) payload.estado = estado;
    if (ids?.length) payload.ids = ids;
    return this.request<Bus[]>('buses.bus.list', payload);
  }

  getBus(id: string): Promise<Bus> {
    return this.request<Bus>('buses.bus.get', { id });
  }

  listDrivers(): Promise<Driver[]> {
    return this.request<Driver[]>('buses.driver.list', {});
  }

  createDriver(input: DriverInput): Promise<Driver> {
    return this.request<Driver>('buses.driver.create', input);
  }

  createBus(input: BusInput): Promise<Bus> {
    return this.request<Bus>('buses.bus.create', input);
  }

  changeBusStatus(id: string, estado: BusStatus): Promise<Bus> {
    return this.request<Bus>('buses.bus.change-status', { id, estado });
  }

  private async request<T>(topic: string, payload: unknown): Promise<T> {
    try {
      const envelope = await this.kafka.request<
        KafkaEnvelope<T>,
        unknown
      >(topic, payload);

      if (!envelope || typeof envelope.ok !== 'boolean') {
        throw new AppError(
          'UPSTREAM_ERROR',
          'El servicio de buses devolvió una respuesta inválida',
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
          'El servicio de buses no está disponible',
        );
      }
      return envelope.data as T;
    } catch (error) {
      if (error instanceof KafkaRequestTimeoutError) {
        throw new AppError(
          'TIMEOUT',
          'El servicio de buses tardó demasiado en responder',
        );
      }
      if (error instanceof AppError) {
        throw error;
      }
      throw new AppError(
        'UPSTREAM_ERROR',
        'El servicio de buses no está disponible',
      );
    }
  }
}
