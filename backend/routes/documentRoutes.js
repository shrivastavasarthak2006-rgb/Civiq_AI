import { Router } from 'express';
import multer from 'multer';
import { summarizeDocument } from '../controllers/documentController.js';
import { requireAuth } from '../middleware/authMiddleware.js';

const router = Router();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, callback) => {
    const allowed = /\.(pdf|docx|txt|md)$/i.test(file.originalname || '');
    if (!allowed) { const error = new Error('Only PDF, DOCX, TXT and MD files are supported.'); error.status = 400; return callback(error); }
    callback(null, true);
  }
});

router.post('/summarize', requireAuth, upload.single('document'), summarizeDocument);
export default router;
