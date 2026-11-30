import type { NextFunction, Request, Response } from 'express';
import { CorrelationMiddleware, getCorrelationId } from './correlation.js';

describe('CorrelationMiddleware', () => {
  const middleware = new CorrelationMiddleware();

  function createRequest(header?: string): Request {
    return {
      headers: header ? { 'x-correlation-id': header } : {},
    } as Request;
  }

  function createResponse(): Response {
    const headers = new Map<string, string>();
    return {
      setHeader: (name: string, value: string) => {
        headers.set(name, value);
      },
      getHeader: (name: string) => headers.get(name),
    } as unknown as Response;
  }

  it('preserves a valid correlation id and exposes it in the response', () => {
    const req = createRequest('prueba-123');
    const res = createResponse();
    let correlationInsideNext = '';

    middleware.use(req, res, (() => {
      correlationInsideNext = getCorrelationId() ?? '';
    }) as NextFunction);

    expect((req as Request & { correlationId: string }).correlationId).toBe('prueba-123');
    expect(res.getHeader('x-correlation-id')).toBe('prueba-123');
    expect(correlationInsideNext).toBe('prueba-123');
  });

  it('generates a non-empty correlation id when the header is absent', () => {
    const req = createRequest();
    const res = createResponse();

    middleware.use(req, res, (() => {}) as NextFunction);

    const id = (req as Request & { correlationId: string }).correlationId;
    expect(id).toMatch(/^[0-9a-f-]{36}$/i);
    expect(res.getHeader('x-correlation-id')).toBe(id);
  });
});
