import express from 'express';
import { getWards, createWard, updateWard, deleteWard } from '../controllers/wardController.js';
import { protect, authorize } from '../middleware/auth.js';

const router = express.Router();

router.get('/', getWards);
router.post('/', protect, authorize('admin', 'superadmin'), createWard);
router.put('/:id', protect, authorize('admin', 'superadmin'), updateWard);
router.delete('/:id', protect, authorize('superadmin'), deleteWard);

export default router;
