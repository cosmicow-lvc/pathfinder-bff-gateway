import { Args, Mutation, Query, Resolver } from '@nestjs/graphql';
import { Roles } from '../auth/roles.decorator.js';
import { RutasService } from './rutas.service.js';
import {
  City,
  CityInput,
  CreateTravelInput,
  Ruta,
  RutaInput,
  Travel,
  TravelFilter,
  UpdateTravelInput,
} from './rutas.types.js';
import type { OptimizeRouteInput } from './rutas.types.js';

@Resolver()
export class RutasResolver {
  constructor(private readonly rutasService: RutasService) {}

  @Query(() => Object, { name: 'optimizeRoute' })
  optimizeRoute(
    @Args('input') input: OptimizeRouteInput,
  ) {
    return this.rutasService.optimizeRoute(input);
  }

  @Query(() => [City], { name: 'cities' })
  cities(@Args('pais', { nullable: true }) pais?: string): Promise<City[]> {
    return this.rutasService.listCities(pais);
  }

  @Query(() => City, { name: 'city', nullable: true })
  city(@Args('id') id: string): Promise<City> {
    return this.rutasService.getCity(id);
  }

  @Query(() => [Ruta], { name: 'rutas' })
  rutas(
    @Args('inicioId', { nullable: true }) inicioId?: string,
    @Args('destinoId', { nullable: true }) destinoId?: string,
  ): Promise<Ruta[]> {
    return this.rutasService.listRutas(inicioId, destinoId);
  }

  @Query(() => Ruta, { name: 'ruta', nullable: true })
  ruta(@Args('id') id: string): Promise<Ruta> {
    return this.rutasService.getRuta(id);
  }

  @Mutation(() => City, { name: 'createCity' })
  @Roles('ADMIN')
  createCity(
    @Args('input', { type: () => CityInput }) input: CityInput,
  ): Promise<City> {
    return this.rutasService.createCity(input);
  }

  @Mutation(() => City, { name: 'updateCity' })
  @Roles('ADMIN')
  updateCity(
    @Args('id') id: string,
    @Args('input', { type: () => CityInput }) input: CityInput,
  ): Promise<City> {
    return this.rutasService.updateCity(id, input);
  }

  @Mutation(() => Boolean, { name: 'deleteCity' })
  @Roles('ADMIN')
  deleteCity(@Args('id') id: string): Promise<boolean> {
    return this.rutasService.deleteCity(id);
  }

  @Mutation(() => Ruta, { name: 'createRuta' })
  @Roles('ADMIN')
  createRuta(
    @Args('input', { type: () => RutaInput }) input: RutaInput,
  ): Promise<Ruta> {
    return this.rutasService.createRuta(input);
  }

  @Mutation(() => Boolean, { name: 'deleteRuta' })
  @Roles('ADMIN')
  deleteRuta(@Args('id') id: string): Promise<boolean> {
    return this.rutasService.deleteRuta(id);
  }

  @Query(() => [Travel], { name: 'travels' })
  travels(
    @Args('filter', { type: () => TravelFilter, nullable: true })
    filter?: TravelFilter,
  ): Promise<Travel[]> {
    return this.rutasService.listTravels(filter);
  }

  @Query(() => Travel, { name: 'travel', nullable: true })
  travel(@Args('id') id: string): Promise<Travel> {
    return this.rutasService.getTravel(id);
  }

  @Mutation(() => Travel, { name: 'createTravel' })
  @Roles('ADMIN')
  createTravel(
    @Args('input', { type: () => CreateTravelInput })
    input: CreateTravelInput,
  ): Promise<Travel> {
    return this.rutasService.createTravel(input);
  }

  @Mutation(() => Travel, { name: 'updateTravel' })
  @Roles('ADMIN')
  updateTravel(
    @Args('id') id: string,
    @Args('input', { type: () => UpdateTravelInput })
    input: UpdateTravelInput,
  ): Promise<Travel> {
    return this.rutasService.updateTravel(id, input);
  }
}
