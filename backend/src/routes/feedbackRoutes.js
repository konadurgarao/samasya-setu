import express from 'express';
import { submitFeedback, getMyFeedback, getAllFeedbackAdmin } from '../controllers/feedbackController.js';
import { protect, authorize } from '../middleware/auth.js';

const router = express.Router();

router.post('/', protect, submitFeedback);
router.get('/my', protect, getMyFeedback);
router.get('/admin/all', protect, authorize('admin', 'superadmin'), getAllFeedbackAdmin);

export default router;
