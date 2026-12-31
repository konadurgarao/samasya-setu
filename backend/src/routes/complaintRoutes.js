import express from 'express';
import {
  createComplaint,
  getPublicMapComplaints,
  getMyComplaints,
  trackComplaint,
  getComplaintById,
  toggleUpvote,
  deleteMyComplaint,
  getCitizenDashboardStats,
  getMyReportsData,
  getAllComplaintsAdmin,
  updateComplaintAdmin,
} from '../controllers/complaintController.js';
import { protect, optionalAuth, authorize } from '../middleware/auth.js';
import { uploadComplaintImages, uploadResolutionImages } from '../middleware/upload.js';

const router = express.Router();

router.get('/map', optionalAuth, getPublicMapComplaints);
router.get('/track/:complaintId', protect, trackComplaint);
router.get('/dashboard-stats', protect, getCitizenDashboardStats);
router.get('/my/reports', protect, getMyReportsData);
router.get('/my', protect, getMyComplaints);

router.get('/admin/all', protect, authorize('admin', 'superadmin'), getAllComplaintsAdmin);
router.put(
  '/admin/:id',
  protect,
  authorize('admin', 'superadmin'),
  uploadResolutionImages.array('resolutionProofImages', 5),
  updateComplaintAdmin
);

router.post('/', protect, uploadComplaintImages.array('images', 5), createComplaint);
router.post('/:id/upvote', protect, toggleUpvote);
router.get('/:id', protect, getComplaintById);
router.delete('/:id', protect, deleteMyComplaint);

export default router;
