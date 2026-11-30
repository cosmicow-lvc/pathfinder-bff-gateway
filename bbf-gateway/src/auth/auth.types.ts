import {
  Field,
  GraphQLISODateTime,
  ID,
  InputType,
  ObjectType,
} from '@nestjs/graphql';

@ObjectType('Role')
export class Role {
  @Field(() => ID)
  id: number;

  @Field()
  nombre: string;

  @Field({ nullable: true })
  descripcion?: string;
}

@ObjectType('User')
export class User {
  @Field(() => ID)
  id: string;

  @Field()
  email: string;

  @Field()
  nombre: string;

  @Field()
  activo: boolean;

  @Field(() => [Role])
  roles: Role[];

  @Field(() => GraphQLISODateTime)
  createdAt: Date;
}

@ObjectType('AuthPayload')
export class AuthPayload {
  @Field()
  accessToken: string;

  @Field(() => String, { nullable: true })
  refreshToken: string | null;

  @Field(() => GraphQLISODateTime)
  expiresAt: Date;

  @Field(() => User)
  user: User;
}

@InputType('RegisterInput')
export class RegisterInput {
  @Field()
  email: string;

  @Field()
  nombre: string;

  @Field()
  password: string;
}

@InputType('LoginInput')
export class LoginInput {
  @Field()
  email: string;

  @Field()
  password: string;
}
