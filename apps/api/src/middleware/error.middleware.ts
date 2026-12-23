import type { NextFunction, Request, Response } from 'express';
import responseLib from '@/utils/response';
import { HttpError } from '@/utils/http-error';

export const errorMiddleware = (error: Error, _req: Request, res: Response, _next: NextFunction) => {
  if (error instanceof HttpError) return void responseLib.sendResponse(res, null, error.message, error.status);
  console.error(error);
  responseLib.sendResponse(res, null, 'Something went wrong', 500);
};
