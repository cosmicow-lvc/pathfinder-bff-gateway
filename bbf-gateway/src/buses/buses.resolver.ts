import { Args, ID, Mutation, Query, Resolver } from '@nestjs/graphql';
import { Roles } from '../auth/roles.decorator.js';
import { BusesService } from './buses.service.js';
import {
  Bus,
  BusInput,
  BusStatus,
  Driver,
  DriverInput,
} from './buses.types.js';

@Resolver()
export class BusesResolver {
  constructor(private readonly busesService: BusesService) {}

  @Query(() => [Bus], { name: 'buses' })
  buses(
    @Args('estado', { type: () => BusStatus, nullable: true })
    estado?: BusStatus,
  ): Promise<Bus[]> {
    return this.busesService.listBuses(estado);
  }

  @Query(() => Bus, { name: 'bus', nullable: true })
  bus(@Args('id', { type: () => ID }) id: string): Promise<Bus> {
    return this.busesService.getBus(id);
  }

  @Query(() => [Driver], { name: 'drivers' })
  drivers(): Promise<Driver[]> {
    return this.busesService.listDrivers();
  }

  @Mutation(() => Driver, { name: 'createDriver' })
  @Roles('ADMIN')
  createDriver(
    @Args('input', { type: () => DriverInput }) input: DriverInput,
  ): Promise<Driver> {
    return this.busesService.createDriver(input);
  }

  @Mutation(() => Bus, { name: 'createBus' })
  @Roles('ADMIN')
  createBus(
    @Args('input', { type: () => BusInput }) input: BusInput,
  ): Promise<Bus> {
    return this.busesService.createBus(input);
  }

  @Mutation(() => Bus, { name: 'changeBusStatus' })
  @Roles('ADMIN')
  changeBusStatus(
    @Args('id', { type: () => ID }) id: string,
    @Args('estado', { type: () => BusStatus }) estado: BusStatus,
  ): Promise<Bus> {
    return this.busesService.changeBusStatus(id, estado);
  }
}
