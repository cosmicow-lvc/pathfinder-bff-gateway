import { Field, ID, InputType, Int, ObjectType } from '@nestjs/graphql';
import { Bus } from '../buses/buses.types.js';
import { OptimizationCriterion } from '../mcp-optimizer/mcp-optimizer.types.js';

@ObjectType('City')
export class City {
  @Field(() => ID)
  id: string;

  @Field()
  nombre: string;

  @Field()
  pais: string;

  @Field()
  region: string;
}

@ObjectType('Ruta')
export class Ruta {
  @Field(() => ID)
  id: string;

  @Field(() => City)
  inicio: City;

  @Field(() => City)
  destino: City;
}

@InputType()
export class CityInput {
  @Field()
  nombre: string;

  @Field()
  pais: string;

  @Field()
  region: string;
}

@InputType()
export class RutaInput {
  @Field(() => ID)
  inicioId: string;

  @Field(() => ID)
  destinoId: string;
}

@ObjectType('Travel')
export class Travel {
  @Field(() => ID)
  id: string;

  @Field(() => Ruta)
  ruta: Ruta;

  @Field(() => Bus)
  bus: Bus;

  @Field(() => Int)
  costo: number;

  @Field()
  divisa: string;

  @Field(() => Int)
  duracionMinutos: number;

  @Field()
  horaSalida: string;

  @Field(() => [Int])
  diasOperacion: number[];

  @Field()
  activo: boolean;

  @Field()
  createdAt: string;

  @Field()
  updatedAt: string;
}

@InputType()
export class CreateTravelInput {
  @Field(() => ID)
  rutaId: string;

  @Field(() => ID)
  busId: string;

  @Field(() => Int)
  costo: number;

  @Field()
  divisa: string;

  @Field(() => Int)
  duracionMinutos: number;

  @Field()
  horaSalida: string;

  @Field(() => [Int])
  diasOperacion: number[];
}

@InputType()
export class UpdateTravelInput {
  @Field(() => Int, { nullable: true })
  costo?: number;

  @Field({ nullable: true })
  divisa?: string;

  @Field(() => Int, { nullable: true })
  duracionMinutos?: number;

  @Field({ nullable: true })
  horaSalida?: string;

  @Field(() => [Int], { nullable: true })
  diasOperacion?: number[];

  @Field({ nullable: true })
  activo?: boolean;
}

@InputType()
export class TravelFilter {
  @Field(() => ID, { nullable: true })
  inicioId?: string;

  @Field(() => ID, { nullable: true })
  destinoId?: string;

  @Field({ nullable: true, defaultValue: true })
  soloActivos?: boolean;

  @Field(() => Int, { nullable: true })
  diaOperacion?: number;
}

export interface RawTravel {
  id: string;
  ruta: Ruta;
  busId: string;
  costo: number;
  divisa: string;
  duracionMinutos: number;
  horaSalida: string;
  diasOperacion: number[];
  activo: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface OptimizeRouteInput {
  inicioId: string;
  destinoId: string;
  criterio?: OptimizationCriterion;
}

export interface KafkaEnvelope<T> {
  ok: boolean;
  data?: T;
  error?: {
    code: string;
    message: string;
  };
}
