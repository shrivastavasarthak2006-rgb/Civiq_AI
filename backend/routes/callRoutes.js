import { Router } from 'express';
import { getCalls, getCall, addDemoCall } from '../controllers/callController.js';

const router = Router();
router.get('/', getCalls);
router.get('/:id', getCall);
router.post('/demo', addDemoCall);
export default router;
