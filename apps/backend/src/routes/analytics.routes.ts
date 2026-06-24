import { Router } from 'express';
import * as analyticsController from '../controllers/analytics.controller';

const router = Router();

router.get('/stats', analyticsController.getCacheStats);

export default router;
