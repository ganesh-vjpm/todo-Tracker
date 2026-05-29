import { Router } from 'express';
import { exportTodoPdf, exportTodoCsv, exportAllPdf, exportAllCsv } from '../controllers/export.controller';
import { authMiddleware } from '../middleware/auth.middleware';

const router = Router();

router.use(authMiddleware);

router.get('/todo/:todoId/pdf', exportTodoPdf);
router.get('/todo/:todoId/csv', exportTodoCsv);
router.get('/all/pdf', exportAllPdf);
router.get('/all/csv', exportAllCsv);

export default router;
