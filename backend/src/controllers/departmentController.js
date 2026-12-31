import Department from '../models/Department.js';
import Complaint from '../models/Complaint.js';
import { logActivity } from '../utils/activityLogger.js';

export const getDepartments = async (req, res) => {
  try {
    const [departments, stats] = await Promise.all([
      Department.find().sort({ name: 1 }).lean(),
      Complaint.aggregate([
        {
          $group: {
            _id: '$department',
            total: { $sum: 1 },
            resolved: { $sum: { $cond: [{ $eq: ['$status', 'Resolved'] }, 1, 0] } },
            pending: { $sum: { $cond: [{ $in: ['$status', ['Pending', 'Under Review']] }, 1, 0] } },
          },
        },
      ]),
    ]);

    const statMap = stats.reduce((acc, s) => {
      if (s._id) acc[String(s._id)] = s;
      return acc;
    }, {});

    const enriched = departments.map((d) => {
      const st = statMap[String(d._id)] || { total: 0, resolved: 0, pending: 0 };
      return {
        ...d,
        stats: {
          total: st.total,
          resolved: st.resolved,
          pending: st.pending,
          resolutionRate: st.total > 0 ? Math.round((st.resolved / st.total) * 100) : 0,
        },
      };
    });

    return res.json({ success: true, departments: enriched });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Failed to load departments.' });
  }
};

export const createDepartment = async (req, res) => {
  try {
    const { name, code, description, headName, contactEmail, categories, slaHours } = req.body;
    if (!name || !code) {
      return res.status(400).json({ success: false, message: 'Department name and code are required.' });
    }

    const dept = await Department.create({
      name: name.trim(),
      code: code.trim().toUpperCase(),
      description: description?.trim() || '',
      headName: headName?.trim() || '',
      contactEmail: contactEmail?.trim() || '',
      categories: Array.isArray(categories) ? categories : [],
      slaHours: Number(slaHours) || 48,
    });

    await logActivity({
      actor: req.user,
      action: 'Created department',
      entityType: 'Department',
      entityId: dept.code,
      details: dept.name,
    });

    return res.status(201).json({ success: true, message: 'Department created successfully.', department: dept });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message || 'Failed to create department.' });
  }
};

export const updateDepartment = async (req, res) => {
  try {
    const dept = await Department.findByIdAndUpdate(
      req.params.id,
      { $set: req.body },
      { new: true, runValidators: true }
    );
    if (!dept) return res.status(404).json({ success: false, message: 'Department not found.' });

    await logActivity({
      actor: req.user,
      action: 'Updated department',
      entityType: 'Department',
      entityId: dept.code,
      details: dept.name,
    });

    return res.json({ success: true, message: 'Department updated successfully.', department: dept });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message || 'Failed to update department.' });
  }
};

export const deleteDepartment = async (req, res) => {
  try {
    const dept = await Department.findByIdAndDelete(req.params.id);
    if (!dept) return res.status(404).json({ success: false, message: 'Department not found.' });
    return res.json({ success: true, message: 'Department deleted successfully.' });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Failed to delete department.' });
  }
};
