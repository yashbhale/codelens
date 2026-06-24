import { Router } from 'express';
import * as askController from '../controllers/ask.controller';

const router = Router();

router.post('/', askController.askQuestion);
router.post('/debug', askController.askQuestionDebug);

export default router;
