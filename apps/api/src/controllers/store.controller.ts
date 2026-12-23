import type { Request, Response } from 'express';
import responseLib from '@/utils/response';
import { asyncHandler } from '@/utils/async-handler';
import { storeService } from '@/services/store.service';
import { conversation } from '@/agents/conversation';
import type { CreateStoreDto, PublishVersionDto } from '@/dto/store.dto';

export const storeControllers = () => {
  const createStore = asyncHandler(async (req: Request<Record<string, string>, unknown, CreateStoreDto>, res: Response) => {
    const store = await storeService().createStore(req.body.url, req.body.prompt);
    return void responseLib.sendResponse(res, store, null, 201);
  });

  const getStores = asyncHandler(async (_req: Request, res: Response) => {
    const stores = await storeService().getStores();
    return void responseLib.sendResponse(res, stores, null, 200);
  });

  const getStore = asyncHandler(async (req: Request<Record<string, string>>, res: Response) => {
    const store = await storeService().getStore(req.params.id);
    return void responseLib.sendResponse(res, store, null, 200);
  });

  const getConversation = asyncHandler(async (req: Request<Record<string, string>>, res: Response) => {
    const turns = await conversation.chatTurns(req.params.id);
    return void responseLib.sendResponse(res, turns, null, 200);
  });

  const publishVersion = asyncHandler(async (req: Request<Record<string, string>, unknown, PublishVersionDto>, res: Response) => {
    const store = await storeService().publishVersion(req.params.id, req.body.version);
    return void responseLib.sendResponse(res, store, null, 200);
  });

  const refreshBrand = asyncHandler(async (req: Request<Record<string, string>>, res: Response) => {
    const store = await storeService().refreshBrand(req.params.id);
    return void responseLib.sendResponse(res, store, null, 200);
  });

  return { createStore, getStores, getStore, getConversation, publishVersion, refreshBrand };
};
