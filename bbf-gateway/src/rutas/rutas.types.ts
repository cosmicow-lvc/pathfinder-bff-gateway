import { Field, ID, InputType, ObjectType } from '@nestjs/graphql';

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

export interface KafkaEnvelope<T> {
  ok: boolean;
  data?: T;
  error?: {
    code: string;
    message: string;
  };
}
