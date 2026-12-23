import type { NextFunction, Request, Response } from 'express';
import { plainToInstance, type ClassConstructor } from 'class-transformer';
import { validate } from 'class-validator';
import responseLib from '@/utils/response';

export const validationMiddleware =
  <T extends object>(dtoClass: ClassConstructor<T>) =>
  async (req: Request<Record<string, string>>, res: Response, next: NextFunction): Promise<void> => {
    if (!req.body) return void responseLib.sendResponse(res, null, 'Request body is missing', 400);

    const dto = plainToInstance(dtoClass, req.body);
    const errors = await validate(dto, { whitelist: true });
    if (errors.length) {
      const messages = errors.flatMap((error) => [
        ...Object.values(error.constraints ?? {}),
        ...(error.children ?? []).flatMap((child) => child.children?.flatMap((c) => Object.values(c.constraints ?? {})) ?? []),
      ]);
      return void responseLib.sendResponse(res, null, `Validation failed: ${messages.join(', ')}`, 400);
    }

    req.body = dto;
    next();
  };
