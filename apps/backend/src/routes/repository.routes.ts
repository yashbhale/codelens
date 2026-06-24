import { Router } from 'express';
import { upload } from '../config/upload';
import * as repositoryController from '../controllers/repository.controller';

const router = Router();

router.post('/import', repositoryController.importRepository);
router.post('/upload', upload.single('file'), repositoryController.uploadRepository);
router.get('/', repositoryController.getRepositories);
router.get('/:id/files', repositoryController.getRepositoryFiles);
router.get('/:id/stats', repositoryController.getRepositoryStats);
router.post('/:id/chunk', repositoryController.chunkRepository);
router.get('/:id/chunks/preview', repositoryController.previewChunks);
router.get('/:id/chunks', repositoryController.getRepositoryChunks);
router.get('/:id/chunk-stats', repositoryController.getChunkStats);
router.post('/:id/embed-preview', repositoryController.previewEmbeddings);
router.post('/:id/embed', repositoryController.embedRepository);
router.get('/:id/embedding-stats', repositoryController.getEmbeddingStats);

export default router;
