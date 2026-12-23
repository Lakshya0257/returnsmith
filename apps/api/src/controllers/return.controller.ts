import type { Request, Response } from 'express';
import responseLib from '@/utils/response';
import { asyncHandler } from '@/utils/async-handler';
import { returnService } from '@/services/return.service';
import type { CarrierEventDto, CreateReturnDto } from '@/dto/return.dto';

export const returnControllers = () => {
  const getQuote = asyncHandler(async (req: Request<Record<string, string>, unknown, CreateReturnDto>, res: Response) => {
    const quote = await returnService().getQuote(req.body.orderId, req.body.lines);
    return void responseLib.sendResponse(res, quote, null, 200);
  });

  const createReturn = asyncHandler(async (req: Request<Record<string, string>, unknown, CreateReturnDto>, res: Response) => {
    const record = await returnService().createReturn(req.body.orderId, req.body.lines);
    return void responseLib.sendResponse(res, record, null, 201);
  });

  const getReturn = asyncHandler(async (req: Request<Record<string, string>>, res: Response) => {
    const record = await returnService().getReturn(req.params.id);
    return void responseLib.sendResponse(res, record, null, 200);
  });

  const recordCarrierEvent = asyncHandler(async (req: Request<Record<string, string>, unknown, CarrierEventDto>, res: Response) => {
    const record = await returnService().recordCarrierEvent(req.params.id, req.body.event);
    return void responseLib.sendResponse(res, record, null, 200);
  });

  return { getQuote, createReturn, getReturn, recordCarrierEvent };
};
