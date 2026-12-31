import mongoose from 'mongoose';
import Complaint from '../models/Complaint.js';
import Department from '../models/Department.js';
import Notification from '../models/Notification.js';
import Admin from '../models/Admin.js';
import { generateComplaintId, detectWardForCoordinates } from '../utils/geoHelper.js';
import { logActivity } from '../utils/activityLogger.js';

export const createComplaint = async (req, res) => {
  try {
    const { title, description, category, priority, latitude, longitude, address, landmark, ward } = req.body;

    const lat = parseFloat(latitude);
    const lng = parseFloat(longitude);

    if (!title || !description || !category) {
      return res.status(400).json({ success: false, message: 'Title, description, and category are required.' });
    }
    if (Number.isNaN(lat) || Number.isNaN(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180) {
      return res.status(400).json({ success: false, message: 'Valid map coordinates (latitude & longitude) are required.' });
    }

    const detectedWardId = ward || (await detectWardForCoordinates(lng, lat));

    // Match department handling this category
    const matchedDept = await Department.findOne({ categories: category, isActive: true });

    const images = (req.files || []).map((f) => `/uploads/complaints/${f.filename}`);

    let complaint = null;
    for (let attempt = 0; attempt < 3; attempt++) {
      const complaintId = await generateComplaintId();
      try {
        complaint = await Complaint.create({
          complaintId,
          title: title.trim(),
          description: description.trim(),
          category,
          priority: priority || 'Medium',
          status: 'Pending',
          userId: req.user._id,
          citizen: req.user._id,
          ward: detectedWardId || null,
          department: matchedDept?._id || null,
          location: {
            type: 'Point',
            coordinates: [lng, lat],
            address: address?.trim() || '',
            landmark: landmark?.trim() || '',
          },
          latitude: lat,
          longitude: lng,
          image: images[0] || '',
          images,
          history: [
            {
              status: 'Pending',
              remark: 'Complaint registered by citizen via Samasya Setu Smart Portal.',
              updatedBy: req.user._id,
              updatedByName: req.user.name,
              updatedByRole: req.user.role,
              timestamp: new Date(),
            },
          ],
        });
        break;
      } catch (createErr) {
        if (createErr.code === 11000 && attempt < 2) {
          continue;
        }
        throw createErr;
      }
    }

    // Notify citizen confirmation
    await Notification.create({
      user: req.user._id,
      userId: req.user._id,
      title: 'Complaint Registered',
      message: `Your complaint ${complaint.complaintId} (${complaint.title}) has been submitted and queued for review.`,
      type: 'complaint',
      relatedComplaint: complaint._id,
      complaintId: complaint._id,
      complaintCode: complaint.complaintId,
    });

    // Notify admins
    const admins = await Admin.find({ isActive: true }).select('_id');
    if (admins.length) {
      await Notification.insertMany(
        admins.map((a) => ({
          user: a._id,
          userId: a._id,
          title: `New ${complaint.priority} Priority Issue`,
          message: `${complaint.complaintId}: ${complaint.title} (${complaint.category})`,
          type: 'complaint',
          relatedComplaint: complaint._id,
          complaintId: complaint._id,
          complaintCode: complaint.complaintId,
        }))
      );
    }

    await logActivity({
      actor: req.user,
      action: 'Complaint submitted',
      entityType: 'Complaint',
      entityId: complaint.complaintId,
      details: `${complaint.category} at [${lat.toFixed(4)}, ${lng.toFixed(4)}]`,
    });

    const populated = await Complaint.findById(complaint._id)
      .populate('ward', 'name code zone')
      .populate('department', 'name code');

    return res.status(201).json({
      success: true,
      message: `Complaint ${complaint.complaintId} registered successfully.`,
      complaint: populated,
    });
  } catch (error) {
    console.error('Create complaint error:', error);
    return res.status(500).json({ success: false, message: error.message || 'Failed to submit complaint.' });
  }
};

// Map endpoint: Citizens see ONLY their own complaints; Admins see all; unauthenticated sees none
export const getPublicMapComplaints = async (req, res) => {
  try {
    if (!req.user) {
      return res.json({ success: true, count: 0, complaints: [] });
    }

    const { category, status, ward, priority, search, lat, lng, radiusKm } = req.query;
    const filter = {};

    if (!['admin', 'superadmin'].includes(req.user.role)) {
      filter.$or = [{ citizen: req.user._id }, { userId: req.user._id }];
    }

    if (category && category !== 'All') filter.category = category;
    if (status && status !== 'All') filter.status = status;
    if (ward && ward !== 'All') filter.ward = ward;
    if (priority && priority !== 'All') filter.priority = priority;
    if (search) {
      const searchCond = [
        { complaintId: { $regex: search, $options: 'i' } },
        { title: { $regex: search, $options: 'i' } },
        { 'location.address': { $regex: search, $options: 'i' } },
      ];
      if (filter.$or) {
        filter.$and = [{ $or: filter.$or }, { $or: searchCond }];
        delete filter.$or;
      } else {
        filter.$or = searchCond;
      }
    }

    if (lat && lng && radiusKm) {
      const parsedLat = parseFloat(lat);
      const parsedLng = parseFloat(lng);
      const parsedRadius = parseFloat(radiusKm);
      if (!Number.isNaN(parsedLat) && !Number.isNaN(parsedLng) && !Number.isNaN(parsedRadius)) {
        filter.location = {
          $geoWithin: {
            $centerSphere: [[parsedLng, parsedLat], parsedRadius / 6378.1],
          },
        };
      }
    }

    const complaints = await Complaint.find(filter)
      .select('complaintId title description category status priority location ward department images upvotes createdAt updatedAt')
      .populate('ward', 'name code zone')
      .populate('department', 'name code')
      .sort({ createdAt: -1 })
      .limit(500)
      .lean();

    const sanitized = complaints.map((c) => ({
      _id: c._id,
      complaintId: c.complaintId,
      title: c.title,
      description: c.description?.slice(0, 180) + (c.description?.length > 180 ? '...' : ''),
      category: c.category,
      status: c.status,
      priority: c.priority,
      location: {
        coordinates: c.location?.coordinates,
        address: c.location?.address || '',
        landmark: c.location?.landmark || '',
      },
      ward: c.ward,
      department: c.department,
      thumbnail: c.images?.[0] || null,
      upvoteCount: c.upvotes?.length || 0,
      createdAt: c.createdAt,
      updatedAt: c.updatedAt,
    }));

    return res.json({ success: true, count: sanitized.length, complaints: sanitized });
  } catch (error) {
    console.error('Map complaints error:', error);
    return res.status(500).json({ success: false, message: 'Failed to load map complaints.' });
  }
};

export const getMyComplaints = async (req, res) => {
  try {
    const { status, category, search, page = 1, limit = 12 } = req.query;
    const filter = { $or: [{ citizen: req.user._id }, { userId: req.user._id }] };

    if (status && status !== 'All') filter.status = status;
    if (category && category !== 'All') filter.category = category;
    if (search) {
      filter.$and = [
        { $or: filter.$or },
        {
          $or: [
            { complaintId: { $regex: search, $options: 'i' } },
            { title: { $regex: search, $options: 'i' } },
            { 'location.address': { $regex: search, $options: 'i' } },
          ],
        },
      ];
      delete filter.$or;
    }

    const skip = (Number(page) - 1) * Number(limit);
    const [complaints, total] = await Promise.all([
      Complaint.find(filter)
        .populate('ward', 'name code zone')
        .populate('department', 'name code')
        .populate('assignedAdmin', 'name designation')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(Number(limit)),
      Complaint.countDocuments(filter),
    ]);

    return res.json({
      success: true,
      complaints,
      pagination: {
        total,
        page: Number(page),
        limit: Number(limit),
        pages: Math.ceil(total / Number(limit)),
      },
    });
  } catch (error) {
    console.error('Get my complaints error:', error);
    return res.status(500).json({ success: false, message: 'Failed to fetch your complaints.' });
  }
};

export const trackComplaint = async (req, res) => {
  try {
    const code = req.params.complaintId.trim().toUpperCase();
    const complaint = await Complaint.findOne({ complaintId: code })
      .populate('ward', 'name code zone')
      .populate('department', 'name code headName')
      .populate('assignedAdmin', 'name designation')
      .lean();

    if (!complaint) {
      return res.status(404).json({ success: false, message: `No complaint found with ID ${code}.` });
    }

    // Enforce strict privacy: only complaint owner or authorized admins
    const isPrivileged =
      req.user &&
      (req.user.role === 'admin' ||
        req.user.role === 'superadmin' ||
        String(req.user._id) === String(complaint.citizen || complaint.userId));

    if (!isPrivileged) {
      return res.status(403).json({
        success: false,
        message: 'Access denied. You can only track your own complaints.',
      });
    }

    return res.json({
      success: true,
      complaint: {
        _id: complaint._id,
        complaintId: complaint.complaintId,
        title: complaint.title,
        description: complaint.description,
        category: complaint.category,
        status: complaint.status,
        priority: complaint.priority,
        location: complaint.location,
        ward: complaint.ward,
        department: complaint.department,
        assignedAdmin: complaint.assignedAdmin,
        assignedOfficer: complaint.assignedOfficer,
        images: complaint.images,
        resolutionProofImages: complaint.resolutionProofImages,
        adminReply: complaint.adminReply,
        adminRemarks: complaint.adminRemarks,
        history: complaint.history,
        upvoteCount: complaint.upvotes?.length || 0,
        resolvedAt: complaint.resolvedAt,
        createdAt: complaint.createdAt,
        updatedAt: complaint.updatedAt,
        isOwner: isPrivileged,
      },
    });
  } catch (error) {
    console.error('Track complaint error:', error);
    return res.status(500).json({ success: false, message: 'Failed to track complaint.' });
  }
};

export const getComplaintById = async (req, res) => {
  try {
    const { id } = req.params;
    const query = mongoose.Types.ObjectId.isValid(id) ? { _id: id } : { complaintId: id.toUpperCase() };

    const complaint = await Complaint.findOne(query)
      .populate('ward', 'name code zone')
      .populate('department', 'name code headName contactEmail')
      .populate('assignedAdmin', 'name designation')
      .populate('citizen', 'name avatar');

    if (!complaint) {
      return res.status(404).json({ success: false, message: 'Complaint not found.' });
    }

    const isPrivileged =
      req.user &&
      (req.user.role === 'admin' ||
        req.user.role === 'superadmin' ||
        String(req.user._id) === String(complaint.citizen?._id || complaint.userId));

    if (!isPrivileged) {
      return res.status(403).json({
        success: false,
        message: 'Access denied. You can only view your own complaints.',
      });
    }

    const data = complaint.toObject();
    return res.json({ success: true, complaint: data, isPrivileged: true });
  } catch (error) {
    console.error('Get complaint details error:', error);
    return res.status(500).json({ success: false, message: 'Failed to load complaint details.' });
  }
};

export const toggleUpvote = async (req, res) => {
  try {
    const complaint = await Complaint.findById(req.params.id);
    if (!complaint) {
      return res.status(404).json({ success: false, message: 'Complaint not found.' });
    }

    const idx = complaint.upvotes.findIndex((u) => String(u) === String(req.user._id));
    let upvoted = false;
    if (idx === -1) {
      complaint.upvotes.push(req.user._id);
      upvoted = true;
    } else {
      complaint.upvotes.splice(idx, 1);
    }
    await complaint.save();

    return res.json({
      success: true,
      upvoted,
      upvoteCount: complaint.upvotes.length,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Failed to update support upvote.' });
  }
};

export const getMyReportsData = async (req, res) => {
  try {
    const { from, to, category, status } = req.query;
    const filter = {
      $or: [{ citizen: req.user._id }, { userId: req.user._id }],
    };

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
      .populate('assignedAdmin', 'name designation')
      .populate('citizen', 'name email mobileNumber phone')
      .sort({ createdAt: -1 })
      .limit(1000)
      .lean();

    const total = complaints.length;
    const resolved = complaints.filter((c) => c.status === 'Resolved').length;
    const pending = complaints.filter((c) => ['Submitted', 'Pending', 'Under Review'].includes(c.status)).length;
    const approved = complaints.filter((c) => c.status === 'Accepted').length;
    const inProgress = complaints.filter((c) => c.status === 'In Progress').length;
    const rejected = complaints.filter((c) => c.status === 'Rejected').length;

    return res.json({
      success: true,
      summary: {
        total,
        pending,
        approved,
        inProgress,
        resolved,
        rejected,
        resolutionRate: total ? Math.round((resolved / total) * 100) : 0,
      },
      complaints,
    });
  } catch (error) {
    console.error('Citizen reports error:', error);
    return res.status(500).json({ success: false, message: 'Failed to generate your complaint report.' });
  }
};

export const deleteMyComplaint = async (req, res) => {
  try {
    const complaint = await Complaint.findById(req.params.id);
    if (!complaint) {
      return res.status(404).json({ success: false, message: 'Complaint not found.' });
    }
    if (String(complaint.citizen) !== String(req.user._id) && req.user.role !== 'superadmin') {
      return res.status(403).json({ success: false, message: 'Not authorized to withdraw this complaint.' });
    }
    if (complaint.status !== 'Pending' && req.user.role === 'citizen') {
      return res.status(400).json({ success: false, message: 'Only Pending complaints can be withdrawn.' });
    }

    await complaint.deleteOne();
    await logActivity({
      actor: req.user,
      action: 'Complaint withdrawn',
      entityType: 'Complaint',
      entityId: complaint.complaintId,
      details: complaint.title,
    });

    return res.json({ success: true, message: 'Complaint withdrawn successfully.' });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Failed to withdraw complaint.' });
  }
};

export const getCitizenDashboardStats = async (req, res) => {
  try {
    const userId = new mongoose.Types.ObjectId(req.user._id);

    const [statusCounts, categoryBreakdown, monthlyTrend, recentComplaints] = await Promise.all([
      Complaint.aggregate([
        { $match: { citizen: userId } },
        { $group: { _id: '$status', count: { $sum: 1 } } },
      ]),
      Complaint.aggregate([
        { $match: { citizen: userId } },
        { $group: { _id: '$category', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
      ]),
      Complaint.aggregate([
        { $match: { citizen: userId } },
        {
          $group: {
            _id: {
              year: { $year: '$createdAt' },
              month: { $month: '$createdAt' },
            },
            submitted: { $sum: 1 },
            resolved: {
              $sum: { $cond: [{ $eq: ['$status', 'Resolved'] }, 1, 0] },
            },
          },
        },
        { $sort: { '_id.year': 1, '_id.month': 1 } },
        { $limit: 12 },
      ]),
      Complaint.find({ citizen: userId })
        .populate('ward', 'name code')
        .populate('department', 'name code')
        .sort({ createdAt: -1 })
        .limit(5),
    ]);

    const statusMap = statusCounts.reduce((acc, cur) => {
      acc[cur._id] = cur.count;
      return acc;
    }, {});

    const total = Object.values(statusMap).reduce((a, b) => a + b, 0);
    const pending = (statusMap['Pending'] || 0) + (statusMap['Under Review'] || 0);
    const inProgress = statusMap['In Progress'] || 0;
    const resolved = statusMap['Resolved'] || 0;
    const rejected = statusMap['Rejected'] || 0;

    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const formattedMonthly = monthlyTrend.map((m) => ({
      month: `${monthNames[m._id.month - 1]} ${String(m._id.year).slice(-2)}`,
      submitted: m.submitted,
      resolved: m.resolved,
    }));

    return res.json({
      success: true,
      stats: { total, pending, inProgress, resolved, rejected, statusMap },
      categoryBreakdown: categoryBreakdown.map((c) => ({ name: c._id, count: c.count })),
      monthlyTrend: formattedMonthly,
      recentComplaints,
    });
  } catch (error) {
    console.error('Citizen dashboard stats error:', error);
    return res.status(500).json({ success: false, message: 'Failed to load dashboard analytics.' });
  }
};

export const getAllComplaintsAdmin = async (req, res) => {
  try {
    const { status, category, ward, priority, search, department, page = 1, limit = 15, sort = '-createdAt' } = req.query;
    const filter = {};

    if (status && status !== 'All') filter.status = status;
    if (category && category !== 'All') filter.category = category;
    if (ward && ward !== 'All') filter.ward = ward;
    if (department && department !== 'All') filter.department = department;
    if (priority && priority !== 'All') filter.priority = priority;
    if (search) {
      filter.$or = [
        { complaintId: { $regex: search, $options: 'i' } },
        { title: { $regex: search, $options: 'i' } },
        { 'location.address': { $regex: search, $options: 'i' } },
      ];
    }

    const skip = (Number(page) - 1) * Number(limit);
    const [complaints, total] = await Promise.all([
      Complaint.find(filter)
        .populate('citizen', 'name email mobileNumber phone avatar')
        .populate('userId', 'name email mobileNumber phone avatar')
        .populate('ward', 'name code zone')
        .populate('department', 'name code')
        .populate('assignedAdmin', 'name email designation')
        .populate('adminId', 'name email designation')
        .sort(sort)
        .skip(skip)
        .limit(Number(limit)),
      Complaint.countDocuments(filter),
    ]);

    return res.json({
      success: true,
      complaints,
      pagination: {
        total,
        page: Number(page),
        limit: Number(limit),
        pages: Math.ceil(total / Number(limit)),
      },
    });
  } catch (error) {
    console.error('Admin complaints error:', error);
    return res.status(500).json({ success: false, message: 'Failed to fetch complaints.' });
  }
};

export const updateComplaintAdmin = async (req, res) => {
  try {
    const {
      status,
      priority,
      assignedAdmin,
      assignedOfficer,
      department,
      ward,
      adminRemarks,
      adminReply,
      rejectionReason,
    } = req.body;
    const complaint = await Complaint.findById(req.params.id);

    if (!complaint) {
      return res.status(404).json({ success: false, message: 'Complaint not found.' });
    }

    if (status === 'Rejected' && !String(rejectionReason || '').trim()) {
      return res.status(400).json({ success: false, message: 'Rejection reason is required when rejecting a complaint.' });
    }

    const prevStatus = complaint.status;
    if (status) complaint.status = status;
    if (priority) complaint.priority = priority;
    if (assignedAdmin !== undefined) complaint.assignedAdmin = assignedAdmin || null;
    if (department !== undefined) complaint.department = department || null;
    if (ward !== undefined) complaint.ward = ward || null;

    if (assignedOfficer !== undefined) {
      let parsedOfficer = assignedOfficer;
      if (typeof assignedOfficer === 'string') {
        try {
          parsedOfficer = JSON.parse(assignedOfficer);
        } catch {
          parsedOfficer = null;
        }
      }
      if (parsedOfficer && typeof parsedOfficer === 'object') {
        const officerName = String(parsedOfficer.name || '').trim();
        complaint.assignedOfficer = {
          name: officerName,
          department: String(parsedOfficer.department || '').trim(),
          designation: String(parsedOfficer.designation || '').trim(),
          contact: String(parsedOfficer.contact || '').trim(),
          assignedAt: officerName ? new Date() : null,
        };
      }
    }

    const replyText = adminReply !== undefined ? adminReply : adminRemarks;
    if (replyText !== undefined) {
      complaint.adminReply = String(replyText).trim();
      complaint.adminRemarks = String(replyText).trim();
    }

    if (rejectionReason !== undefined) {
      complaint.rejectionReason = String(rejectionReason).trim();
    }

    complaint.adminId = req.user._id;
    complaint.actionTimestamp = new Date();

    if (req.files && req.files.length > 0) {
      const proofPaths = req.files.map((f) => `/uploads/resolutions/${f.filename}`);
      complaint.resolutionProofImages.push(...proofPaths);
    }

    if (status === 'Resolved' && !complaint.resolvedAt) {
      complaint.resolvedAt = new Date();
    }

    const historyRemark =
      status === 'Rejected'
        ? `Rejected: ${complaint.rejectionReason}`
        : replyText?.trim() ||
          (prevStatus !== complaint.status
            ? `Status updated from ${prevStatus} to ${complaint.status}.`
            : 'Administrative record updated.');

    complaint.history.push({
      status: complaint.status,
      remark: historyRemark,
      updatedBy: req.user._id,
      updatedByName: req.user.name,
      updatedByRole: req.user.role,
      timestamp: new Date(),
    });

    await complaint.save();

    const targetUserId = complaint.citizen || complaint.userId;
    const notifMsg =
      complaint.status === 'Rejected'
        ? `Your complaint ${complaint.complaintId} was Rejected. Reason: ${complaint.rejectionReason}`
        : `Your complaint ${complaint.complaintId} is now "${complaint.status}".${
            complaint.adminReply ? ` Admin Reply: ${complaint.adminReply}` : ''
          }`;

    await Notification.create({
      user: targetUserId,
      userId: targetUserId,
      title: `Complaint ${complaint.complaintId} — ${complaint.status}`,
      message: notifMsg,
      type: 'status',
      relatedComplaint: complaint._id,
      complaintId: complaint._id,
      complaintCode: complaint.complaintId,
    });

    await logActivity({
      actor: req.user,
      action: `Updated complaint to ${complaint.status}`,
      entityType: 'Complaint',
      entityId: complaint.complaintId,
      details: historyRemark,
    });

    const updated = await Complaint.findById(complaint._id)
      .populate('citizen', 'name email mobileNumber phone avatar')
      .populate('userId', 'name email mobileNumber phone avatar')
      .populate('ward', 'name code zone')
      .populate('department', 'name code')
      .populate('assignedAdmin', 'name email designation')
      .populate('adminId', 'name email designation');

    return res.json({
      success: true,
      message: `Complaint ${complaint.complaintId} updated successfully.`,
      complaint: updated,
    });
  } catch (error) {
    console.error('Update complaint admin error:', error);
    return res.status(500).json({ success: false, message: 'Failed to update complaint.' });
  }
};
