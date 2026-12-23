import { Router, type Router as ExpressRouter } from 'express';
import { portalControllers } from '@/controllers/portal.controller';

export const portalRoutes = (): ExpressRouter => {
  const router = Router();
  const controllers = portalControllers();

  router.get('/:slug', controllers.getPortal);

  return router;
};
