import {
  Field,
  GraphQLISODateTime,
  ID,
  InputType,
  ObjectType,
  registerEnumType,
} from '@nestjs/graphql';

export const BusStatus = {
  ACTIVO: 'ACTIVO',
  EN_MANTENCION: 'EN_MANTENCION',
  INACTIVO: 'INACTIVO',
} as const;

export type BusStatus = (typeof BusStatus)[keyof typeof BusStatus];

registerEnumType(BusStatus, { name: 'BusStatus' });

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

  @Field(() => BusStatus)
  estado: BusStatus;

  @Field(() => Driver)
  driver: Driver;

  @Field(() => GraphQLISODateTime)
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
