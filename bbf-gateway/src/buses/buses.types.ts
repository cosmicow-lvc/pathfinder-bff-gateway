import { Field, ID, InputType, ObjectType } from '@nestjs/graphql';

export type BusStatus = 'ACTIVO' | 'EN_MANTENCION' | 'INACTIVO';

@ObjectType('Driver')
export class Driver {
  @Field(() => ID)
  id: string;

  @Field()
  nombre: string;

  @Field()
  telefono: string;

  @Field()
  rut: string;

  @Field()
  activo: boolean;
}

@ObjectType('Bus')
export class Bus {
  @Field(() => ID)
  id: string;

  @Field()
  patente: string;

  @Field()
  empresa: string;

  @Field(() => String)
  estado: BusStatus;

  @Field(() => Driver)
  driver: Driver;

  @Field()
  updatedAt: string;
}

@InputType()
export class DriverInput {
  @Field()
  nombre: string;

  @Field()
  telefono: string;

  @Field()
  rut: string;
}

@InputType()
export class BusInput {
  @Field()
  patente: string;

  @Field()
  empresa: string;

  @Field(() => ID)
  driverId: string;
}

export interface KafkaEnvelope<T> {
  ok: boolean;
  data?: T;
  error?: {
    code: string;
    message: string;
  };
}
