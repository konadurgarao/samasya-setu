import Complaint from '../models/Complaint.js';
import User from '../models/User.js';
import Ward from '../models/Ward.js';
import Department from '../models/Department.js';
import ContactMessage from '../models/ContactMessage.js';
import PlatformSettings from '../models/PlatformSettings.js';

export const getPublicStats = async (req, res) => {
  try {
    const [totalComplaints, resolvedComplaints, totalCitizens, totalWards, totalDepartments, settings] =
      await Promise.all([
        Complaint.countDocuments(),
        Complaint.countDocuments({ status: 'Resolved' }),
        User.countDocuments({ role: 'citizen', isVerified: true }),
        Ward.countDocuments({ isActive: true }),
        Department.countDocuments({ isActive: true }),
        PlatformSettings.findOne({ singletonKey: 'default' }).lean(),
      ]);

    const resolutionRate = totalComplaints > 0 ? Math.round((resolvedComplaints / totalComplaints) * 100) : 0;

    return res.json({
      success: true,
      stats: {
        totalComplaints,
        resolvedComplaints,
        totalCitizens,
        totalWards,
        totalDepartments,
        resolutionRate,
      },
      mapDefaults: settings?.defaultMapCenter || { lat: 18.5204, lng: 73.8567, zoom: 12 },
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Failed to load public platform stats.' });
  }
};

export const reverseGeocode = async (req, res) => {
  try {
    const { lat, lng } = req.query;
    const parsedLat = parseFloat(lat);
    const parsedLng = parseFloat(lng);

    if (Number.isNaN(parsedLat) || Number.isNaN(parsedLng)) {
      return res.status(400).json({ success: false, message: 'Valid lat and lng query parameters are required.' });
    }

    const userAgent = process.env.NOMINATIM_USER_AGENT || 'SamasyaSetuSmartCity/1.0';
    const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${parsedLat}&lon=${parsedLng}&addressdetails=1`;

    const response = await fetch(url, {
      headers: {
        'User-Agent': userAgent,
        Accept: 'application/json',
      },
      signal: AbortSignal.timeout(6000),
    });

    if (!response.ok) {
      throw new Error(`Geocoding service responded with status ${response.status}`);
    }

    const data = await response.json();
    return res.json({
      success: true,
      address: data.display_name || `${parsedLat.toFixed(5)}, ${parsedLng.toFixed(5)}`,
      details: data.address || {},
    });
  } catch (error) {
    // Graceful fallback if offline or Nominatim throttled
    return res.json({
      success: false,
      address: `${Number(req.query.lat).toFixed(5)}, ${Number(req.query.lng).toFixed(5)}`,
      message: 'Address lookup unavailable; exact coordinates recorded.',
    });
  }
};

export const submitContactMessage = async (req, res) => {
  try {
    const { name, email, subject, message } = req.body;
    if (!name || !email || !subject || !message) {
      return res.status(400).json({ success: false, message: 'All contact fields are required.' });
    }

    const doc = await ContactMessage.create({
      name: name.trim(),
      email: email.trim().toLowerCase(),
      subject: subject.trim(),
      message: message.trim(),
    });

    return res.status(201).json({
      success: true,
      message: 'Your inquiry has been received by the Samasya Setu Civic Desk.',
      ticketId: doc._id,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Failed to submit contact message.' });
  }
};
