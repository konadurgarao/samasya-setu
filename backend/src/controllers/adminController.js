import Complaint from '../models/Complaint.js';
import User from '../models/User.js';
import Admin from '../models/Admin.js';
import Ward from '../models/Ward.js';
import Department from '../models/Department.js';
import ActivityLog from '../models/ActivityLog.js';
import PlatformSettings from '../models/PlatformSettings.js';
import { logActivity } from '../utils/activityLogger.js';
import { normalizeIndianMobile } from '../utils/phoneHelper.js';

export const getAdminDashboardAnalytics = async (req, res) => {
  try {
    const [
      totalComplaints,
      statusGroups,
      priorityGroups,
      categoryGroups,
      monthlyTrend,
      wards,
      wardStatsRaw,
      departments,
      deptStatsRaw,
      highPriorityAlerts,
      totalCitizens,
      totalAdmins,
      recentActivity,
    ] = await Promise.all([
      Complaint.countDocuments(),
      Complaint.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
      Complaint.aggregate([{ $group: { _id: '$priority', count: { $sum: 1 } } }]),
      Complaint.aggregate([{ $group: { _id: '$category', count: { $sum: 1 } } }, { $sort: { count: -1 } }]),
      Complaint.aggregate([
        {
          $group: {
            _id: { year: { $year: '$createdAt' }, month: { $month: '$createdAt' } },
            submitted: { $sum: 1 },
            resolved: { $sum: { $cond: [{ $eq: ['$status', 'Resolved'] }, 1, 0] } },
          },
        },
        { $sort: { '_id.year': 1, '_id.month': 1 } },
        { $limit: 12 },
      ]),
      Ward.find({ isActive: true }).lean(),
      Complaint.aggregate([
        {
          $group: {
            _id: '$ward',
            total: { $sum: 1 },
            resolved: { $sum: { $cond: [{ $eq: ['$status', 'Resolved'] }, 1, 0] } },
            pending: {
              $sum: { $cond: [{ $in: ['$status', ['Pending', 'Under Review']] }, 1, 0] },
            },
            inProgress: { $sum: { $cond: [{ $eq: ['$status', 'In Progress'] }, 1, 0] } },
          },
        },
      ]),
      Department.find({ isActive: true }).lean(),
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
      Complaint.find({
        priority: { $in: ['High', 'Critical'] },
        status: { $in: ['Pending', 'Under Review', 'In Progress'] },
      })
        .populate('ward', 'name code')
        .populate('department', 'name code')
        .sort({ createdAt: -1 })
        .limit(8)
        .lean(),
      User.countDocuments({ role: 'citizen' }),
      Admin.countDocuments(),
      ActivityLog.find().sort({ createdAt: -1 }).limit(15).lean(),
    ]);

    const statusMap = statusGroups.reduce((acc, s) => ({ ...acc, [s._id]: s.count }), {});
    const priorityMap = priorityGroups.reduce((acc, p) => ({ ...acc, [p._id]: p.count }), {});

    const resolvedCount = statusMap['Resolved'] || 0;
    const acceptedCount = statusMap['Accepted'] || 0;
    const rejectedCount = statusMap['Rejected'] || 0;
    const pendingCount = (statusMap['Pending'] || 0) + (statusMap['Submitted'] || 0) + (statusMap['Under Review'] || 0);
    const inProgressCount = statusMap['In Progress'] || 0;
    const resolutionRate = totalComplaints > 0 ? Math.round((resolvedCount / totalComplaints) * 100) : 0;

    const wardStatLookup = wardStatsRaw.reduce((acc, w) => {
      if (w._id) acc[String(w._id)] = w;
      return acc;
    }, {});

    const wardPerformance = wards.map((w) => {
      const st = wardStatLookup[String(w._id)] || { total: 0, resolved: 0, pending: 0, inProgress: 0 };
      return {
        _id: w._id,
        name: w.name,
        code: w.code,
        zone: w.zone,
        center: w.center,
        boundary: w.boundary,
        total: st.total,
        resolved: st.resolved,
        pending: st.pending,
        inProgress: st.inProgress,
        resolutionRate: st.total > 0 ? Math.round((st.resolved / st.total) * 100) : 0,
      };
    });

    const deptStatLookup = deptStatsRaw.reduce((acc, d) => {
      if (d._id) acc[String(d._id)] = d;
      return acc;
    }, {});

    const departmentPerformance = departments.map((d) => {
      const st = deptStatLookup[String(d._id)] || { total: 0, resolved: 0, pending: 0 };
      return {
        _id: d._id,
        name: d.name,
        code: d.code,
        total: st.total,
        resolved: st.resolved,
        pending: st.pending,
        resolutionRate: st.total > 0 ? Math.round((st.resolved / st.total) * 100) : 0,
      };
    });

    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const formattedMonthly = monthlyTrend.map((m) => ({
      month: `${monthNames[m._id.month - 1]} ${String(m._id.year).slice(-2)}`,
      submitted: m.submitted,
      resolved: m.resolved,
    }));

    return res.json({
      success: true,
      summary: {
        totalComplaints,
        pending: pendingCount,
        accepted: acceptedCount,
        inProgress: inProgressCount,
        resolved: resolvedCount,
        rejected: rejectedCount,
        resolutionRate,
        totalCitizens,
        totalAdmins,
        statusMap,
        priorityMap,
      },
      categoryStats: categoryGroups.map((c) => ({ name: c._id, count: c.count })),
      monthlyTrend: formattedMonthly,
      wardPerformance,
      departmentPerformance,
      highPriorityAlerts,
      recentActivity,
    });
  } catch (error) {
    console.error('Admin analytics error:', error);
    return res.status(500).json({ success: false, message: 'Failed to load administrative analytics.' });
  }
};

export const getUsersList = async (req, res) => {
  try {
    const { role, search, page = 1, limit = 20 } = req.query;
    const filter = {};
    if (role && role !== 'All') filter.role = role;
    if (search) {
      filter.$or = [
        { name: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
      ];
    }

    const skip = (Number(page) - 1) * Number(limit);

    if (role === 'admin' || role === 'superadmin') {
      const [admins, total] = await Promise.all([
        Admin.find(filter)
          .populate('ward', 'name code')
          .populate('department', 'name code')
          .sort({ createdAt: -1 })
          .skip(skip)
          .limit(Number(limit)),
        Admin.countDocuments(filter),
      ]);
      return res.json({
        success: true,
        users: admins.map((a) => a.toSafeObject()),
        pagination: { total, page: Number(page), pages: Math.ceil(total / Number(limit)) },
      });
    }

    const [users, total] = await Promise.all([
      User.find(filter)
        .populate('ward', 'name code')
        .populate('department', 'name code')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(Number(limit)),
      User.countDocuments(filter),
    ]);

    return res.json({
      success: true,
      users: users.map((u) => u.toSafeObject()),
      pagination: { total, page: Number(page), pages: Math.ceil(total / Number(limit)) },
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Failed to fetch users.' });
  }
};

export const createAdminAccount = async (req, res) => {
  try {
    const { name, email, password, phone, mobileNumber, department, ward, designation, role = 'admin' } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({ success: false, message: 'Name, email, and password are required.' });
    }
    if (!['admin', 'superadmin'].includes(role)) {
      return res.status(400).json({ success: false, message: 'Invalid administrative role.' });
    }

    const normalizedMobile = normalizeIndianMobile(mobileNumber || phone);
    if (!normalizedMobile) {
      return res.status(400).json({ success: false, message: 'Valid 10-digit Indian mobile number (+91) is required for Admin OTP.' });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const existing = await Admin.findOne({ $or: [{ email: normalizedEmail }, { mobileNumber: normalizedMobile }] });
    if (existing) {
      return res.status(409).json({ success: false, message: 'An admin with this email or mobile number already exists.' });
    }

    const admin = await Admin.create({
      name: name.trim(),
      email: normalizedEmail,
      mobileNumber: normalizedMobile,
      passwordHash: password,
      role,
      department: department || null,
      ward: ward || null,
      designation: designation?.trim() || 'Civic Officer',
      isActive: true,
    });

    await logActivity({
      actor: req.user,
      action: `Created ${role} account`,
      entityType: 'Admin',
      entityId: admin._id,
      details: `${admin.name} (${admin.email})`,
    });

    const populated = await Admin.findById(admin._id).populate('ward', 'name code').populate('department', 'name code');
    return res.status(201).json({ success: true, message: 'Administrator created successfully.', user: populated.toSafeObject() });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message || 'Failed to create administrator.' });
  }
};

export const updateUserStatusOrRole = async (req, res) => {
  try {
    const { isActive, role, ward, department, designation } = req.body;
    let account = await User.findById(req.params.id);
    if (!account) {
      account = await Admin.findById(req.params.id);
    }
    if (!account) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }

    if (String(account._id) === String(req.user._id) && isActive === false) {
      return res.status(400).json({ success: false, message: 'You cannot deactivate your own active session.' });
    }

    if (isActive !== undefined) account.isActive = isActive;
    if (role && ['citizen', 'admin', 'superadmin'].includes(role)) account.role = role;
    if (ward !== undefined) account.ward = ward || null;
    if (department !== undefined) account.department = department || null;
    if (designation !== undefined) account.designation = designation;

    await account.save();
    await account.populate('ward', 'name code');
    await account.populate('department', 'name code');

    await logActivity({
      actor: req.user,
      action: 'Updated user permissions/status',
      entityType: 'User',
      entityId: account._id,
      details: `${account.email} -> role:${account.role}, active:${account.isActive}`,
    });

    return res.json({ success: true, message: 'User updated successfully.', user: account.toSafeObject() });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Failed to update user.' });
  }
};

export const getPlatformSettings = async (req, res) => {
  try {
    let settings = await PlatformSettings.findOne({ singletonKey: 'default' });
    if (!settings) {
      settings = await PlatformSettings.create({ singletonKey: 'default' });
    }
    return res.json({ success: true, settings });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Failed to load platform settings.' });
  }
};

export const updatePlatformSettings = async (req, res) => {
  try {
    const settings = await PlatformSettings.findOneAndUpdate(
      { singletonKey: 'default' },
      { $set: req.body },
      { new: true, upsert: true }
    );

    await logActivity({
      actor: req.user,
      action: 'Updated platform settings',
      entityType: 'Settings',
      entityId: 'default',
      details: 'Global system configuration saved',
    });

    return res.json({ success: true, message: 'Platform settings saved.', settings });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Failed to update settings.' });
  }
};

export const getReportsData = async (req, res) => {
  try {
    const { from, to, ward, category, status } = req.query;
    const filter = {};
    if (ward && ward !== 'All') filter.ward = ward;
    if (category && category !== 'All') filter.category = category;
    if (status && status !== 'All') filter.status = status;
    if (from || to) {
      filter.createdAt = {};
      if (from) filter.createdAt.$gte = new Date(from);
      if (to) {
        const end = new Date(to);
        end.setHours(23, 59, 59, 999);
        filter.createdAt.$lte = end;
      }
    }

    const complaints = await Complaint.find(filter)
      .populate('ward', 'name code zone')
      .populate('department', 'name code')
      .populate('assignedAdmin', 'name email designation')
      .populate('citizen', 'name email mobileNumber phone')
      .sort({ createdAt: -1 })
      .limit(1000)
      .lean();

    const total = complaints.length;
    const resolved = complaints.filter((c) => c.status === 'Resolved').length;
    const approved = complaints.filter((c) => c.status === 'Accepted').length;
    const pending = complaints.filter((c) => ['Submitted', 'Pending', 'Under Review'].includes(c.status)).length;
    const inProgress = complaints.filter((c) => c.status === 'In Progress').length;
    const rejected = complaints.filter((c) => c.status === 'Rejected').length;
    const avgResolutionHrs = (() => {
      const resolvedList = complaints.filter((c) => c.resolvedAt && c.createdAt);
      if (!resolvedList.length) return 0;
      const sumHrs = resolvedList.reduce(
        (acc, c) => acc + (new Date(c.resolvedAt) - new Date(c.createdAt)) / (1000 * 60 * 60),
        0
      );
      return Math.round((sumHrs / resolvedList.length) * 10) / 10;
    })();

    return res.json({
      success: true,
      summary: {
        total,
        resolved,
        approved,
        pending,
        inProgress,
        rejected,
        resolutionRate: total ? Math.round((resolved / total) * 100) : 0,
        avgResolutionHrs,
      },
      complaints,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Failed to generate report.' });
  }
};
