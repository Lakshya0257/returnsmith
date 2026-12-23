import type { Request, Response } from 'express';
import responseLib from '@/utils/response';
import { asyncHandler } from '@/utils/async-handler';
import { returnService } from '@/services/return.service';

export const portalControllers = () => {
  const getPortal = asyncHandler(async (req: Request<Record<string, string>>, res: Response) => {
    const portal = await returnService().getPortal(req.params.slug);
    return void responseLib.sendResponse(res, portal, null, 200);
  });

  return { getPortal };
};
