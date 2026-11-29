import { AsyncLocalStorage } from 'node:async_hooks';
import { randomUUID } from 'node:crypto';
import {
  Injectable,
  NestMiddleware,
} from '@nestjs/common';
import { NextFunction, Request, Response } from 'express';

const store = new AsyncLocalStorage<{ correlationId: string }>();

export const getCorrelationId = (): string | undefined =>
  store.getStore()?.correlationId;

@Injectable()
export class CorrelationMiddleware implements NestMiddleware {
  use(req: Request, res: Response, next: NextFunction): void {
    const header = req.headers['x-correlation-id'];
    const id =
      (Array.isArray(header) ? header[0] : header)?.trim() || randomUUID();

    (req as Request & { correlationId: string }).correlationId = id;
    res.setHeader('x-correlation-id', id);
    store.run({ correlationId: id }, () => next());
  }
}
