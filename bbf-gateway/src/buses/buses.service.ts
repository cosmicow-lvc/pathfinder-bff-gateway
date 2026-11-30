import { Injectable } from '@nestjs/common';
import { AppError } from '../common/errors/app-error.js';
import { fromKafkaEnvelope } from '../common/errors/mappers.js';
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


@Injectable()
export class BusesService {
  constructor(private readonly kafka: KafkaRequestReplyClient) {}

  async listBuses(estado?: BusStatus, ids?: string[]): Promise<Bus[]> {
    const payload: { estado?: BusStatus; ids?: string[] } = {};
    if (estado) payload.estado = estado;
    if (ids?.length) payload.ids = ids;
    const buses = await this.request<Bus[]>('buses.bus.list', payload);
    return buses.map((bus) => ({ ...bus, updatedAt: new Date(bus.updatedAt) }));
  }

  async getBus(id: string): Promise<Bus> {
    const bus = await this.request<Bus>('buses.bus.get', { busId: id });
    return { ...bus, updatedAt: new Date(bus.updatedAt) };
  }

  listDrivers(): Promise<Driver[]> {
    return this.request<Driver[]>('buses.driver.list', {});
  }

  async createDriver(input: DriverInput): Promise<Driver> {
    return this.request<Driver>('buses.driver.create', input);
  }

  async createBus(input: BusInput): Promise<Bus> {
    return this.request<Bus>('buses.bus.create', input);
  }

  async changeBusStatus(id: string, estado: BusStatus): Promise<Bus> {
    return this.request<Bus>('buses.bus.change-status', { id, estado });
  }

  private async request<T>(topic: string, payload: unknown): Promise<T> {
    try {
      const envelope = await this.kafka.request<
        KafkaEnvelope<T>,
        unknown
      >(topic, payload);

      return fromKafkaEnvelope<T>(envelope, 'buses');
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
