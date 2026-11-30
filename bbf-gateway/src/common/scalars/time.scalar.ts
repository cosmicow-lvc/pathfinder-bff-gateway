import { CustomScalar, Scalar } from '@nestjs/graphql';
import { Kind, ValueNode } from 'graphql';

const TIME_PATTERN = /^([01][0-9]|2[0-3]):[0-5][0-9]$/;

@Scalar('Time')
export class TimeScalar implements CustomScalar<string, string> {
  description = 'Time in HH:mm format';

  parseValue(value: unknown): string {
    return this.parseTime(value);
  }

  serialize(value: unknown): string {
    return this.parseTime(value);
  }

  parseLiteral(ast: ValueNode): string {
    if (ast.kind !== Kind.STRING) {
      throw new Error('Time must be a string');
    }
    return this.parseTime(ast.value);
  }

  private parseTime(value: unknown): string {
    if (typeof value !== 'string' || !TIME_PATTERN.test(value)) {
      throw new Error('Time must use HH:mm format');
    }
    return value;
  }
}
