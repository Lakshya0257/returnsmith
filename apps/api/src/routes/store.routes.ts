import { Router, type Router as ExpressRouter } from 'express';
import { storeControllers } from '@/controllers/store.controller';
import { validationMiddleware } from '@/middleware/validation.middleware';
import { CreateStoreDto, PublishVersionDto } from '@/dto/store.dto';

export const storeRoutes = (): ExpressRouter => {
  const router = Router();
  const controllers = storeControllers();

  router.post('/', validationMiddleware(CreateStoreDto), controllers.createStore);
  router.get('/', controllers.getStores);
  router.get('/:id', controllers.getStore);
  router.get('/:id/conversation', controllers.getConversation);
  router.post('/:id/publish', validationMiddleware(PublishVersionDto), controllers.publishVersion);
  router.post('/:id/refresh-brand', controllers.refreshBrand);

  return router;
};
