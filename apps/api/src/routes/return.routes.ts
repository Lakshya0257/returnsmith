import { Router, type Router as ExpressRouter } from 'express';
import { returnControllers } from '@/controllers/return.controller';
import { validationMiddleware } from '@/middleware/validation.middleware';
import { CarrierEventDto, CreateReturnDto } from '@/dto/return.dto';

export const returnRoutes = (): ExpressRouter => {
  const router = Router();
  const controllers = returnControllers();

  router.post('/quote', validationMiddleware(CreateReturnDto), controllers.getQuote);
  router.post('/', validationMiddleware(CreateReturnDto), controllers.createReturn);
  router.get('/:id', controllers.getReturn);
  router.post('/:id/carrier', validationMiddleware(CarrierEventDto), controllers.recordCarrierEvent);

  return router;
};
