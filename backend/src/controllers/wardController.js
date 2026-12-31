import Ward from '../models/Ward.js';
import Complaint from '../models/Complaint.js';
import { logActivity } from '../utils/activityLogger.js';

export const getWards = async (req, res) => {
  try {
    const [wards, stats] = await Promise.all([
      Ward.find().populate('assignedOfficer', 'name email designation').sort({ code: 1 }).lean(),
      Complaint.aggregate([
        {
          $group: {
            _id: '$ward',
            total: { $sum: 1 },
            resolved: { $sum: { $cond: [{ $eq: ['$status', 'Resolved'] }, 1, 0] } },
            pending: { $sum: { $cond: [{ $in: ['$status', ['Pending', 'Under Review']] }, 1, 0] } },
            inProgress: { $sum: { $cond: [{ $eq: ['$status', 'In Progress'] }, 1, 0] } },
          },
        },
      ]),
    ]);

    const statMap = stats.reduce((acc, s) => {
      if (s._id) acc[String(s._id)] = s;
      return acc;
    }, {});

    const enriched = wards.map((w) => {
      const st = statMap[String(w._id)] || { total: 0, resolved: 0, pending: 0, inProgress: 0 };
      return {
        ...w,
        stats: {
          total: st.total,
          resolved: st.resolved,
          pending: st.pending,
          inProgress: st.inProgress,
          resolutionRate: st.total > 0 ? Math.round((st.resolved / st.total) * 100) : 0,
        },
      };
    });

    return res.json({ success: true, wards: enriched });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Failed to load wards.' });
  }
};

export const createWard = async (req, res) => {
  try {
    const { name, code, zone, population, areaSqKm, center, boundary, assignedOfficer } = req.body;
    if (!name || !code || !center?.lat || !center?.lng) {
      return res.status(400).json({ success: false, message: 'Ward name, code, and center coordinates are required.' });
    }

    const ward = await Ward.create({
      name: name.trim(),
      code: code.trim().toUpperCase(),
      zone: zone?.trim() || 'Central Zone',
      population: Number(population) || 0,
      areaSqKm: Number(areaSqKm) || 0,
      center: { lat: Number(center.lat), lng: Number(center.lng) },
      boundary: boundary || { type: 'Polygon', coordinates: [] },
      assignedOfficer: assignedOfficer || null,
    });

    await logActivity({
      actor: req.user,
      action: 'Created ward',
      entityType: 'Ward',
      entityId: ward.code,
      details: ward.name,
    });

    return res.status(201).json({ success: true, message: 'Ward created successfully.', ward });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message || 'Failed to create ward.' });
  }
};

export const updateWard = async (req, res) => {
  try {
    const ward = await Ward.findByIdAndUpdate(req.params.id, { $set: req.body }, { new: true, runValidators: true });
    if (!ward) return res.status(404).json({ success: false, message: 'Ward not found.' });

    await logActivity({
      actor: req.user,
      action: 'Updated ward',
      entityType: 'Ward',
      entityId: ward.code,
      details: ward.name,
    });

    return res.json({ success: true, message: 'Ward updated successfully.', ward });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message || 'Failed to update ward.' });
  }
};

export const deleteWard = async (req, res) => {
  try {
    const ward = await Ward.findByIdAndDelete(req.params.id);
    if (!ward) return res.status(404).json({ success: false, message: 'Ward not found.' });
    return res.json({ success: true, message: 'Ward deleted successfully.' });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Failed to delete ward.' });
  }
};
