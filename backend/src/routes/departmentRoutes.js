import express from 'express';
import {
  getDepartments,
  createDepartment,
  updateDepartment,
  deleteDepartment,
} from '../controllers/departmentController.js';
import { protect, authorize } from '../middleware/auth.js';

const router = express.Router();

router.get('/', getDepartments);
router.post('/', protect, authorize('admin', 'superadmin'), createDepartment);
router.put('/:id', protect, authorize('admin', 'superadmin'), updateDepartment);
router.delete('/:id', protect, authorize('superadmin'), deleteDepartment);

export default router;
