import type { NextFunction, Request, Response } from 'express';

export const asyncHandler =
  (fn: (req: Request<Record<string, string>>, res: Response, next: NextFunction) => Promise<void>) =>
  (req: Request<Record<string, string>>, res: Response, next: NextFunction) => {
    fn(req, res, next).catch(next);
  };
