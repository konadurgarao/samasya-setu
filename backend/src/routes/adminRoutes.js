import express from 'express';
import {
  getAdminDashboardAnalytics,
  getUsersList,
  createAdminAccount,
  updateUserStatusOrRole,
  getPlatformSettings,
  updatePlatformSettings,
  getReportsData,
} from '../controllers/adminController.js';
import { protect, authorize } from '../middleware/auth.js';

const router = express.Router();

router.use(protect, authorize('admin', 'superadmin'));

router.get('/analytics', getAdminDashboardAnalytics);
router.get('/reports', getReportsData);
router.get('/users', getUsersList);
router.patch('/users/:id', authorize('superadmin'), updateUserStatusOrRole);
router.post('/admins', authorize('superadmin'), createAdminAccount);
router.get('/settings', getPlatformSettings);
router.put('/settings', authorize('superadmin'), updatePlatformSettings);

export default router;
