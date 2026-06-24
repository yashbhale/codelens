import { Router } from 'express';
import * as searchController from '../controllers/search.controller';

const router = Router();

router.post('/', searchController.search);
router.post('/debug', searchController.searchDebug);

export default router;
