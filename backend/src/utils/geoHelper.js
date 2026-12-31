import Complaint from '../models/Complaint.js';
import Ward from '../models/Ward.js';

export async function generateComplaintId() {
  const year = new Date().getFullYear();
  const prefix = `SS-${year}-`;
  const existing = await Complaint.find({
    complaintId: { $regex: `^${prefix}` },
  })
    .select('complaintId')
    .lean();

  let maxNum = 0;
  for (const doc of existing) {
    const parts = doc.complaintId?.split('-');
    const parsed = parts?.[2] ? parseInt(parts[2], 10) : NaN;
    if (!Number.isNaN(parsed) && parsed > maxNum) {
      maxNum = parsed;
    }
  }
  return `${prefix}${String(maxNum + 1).padStart(4, '0')}`;
}

// Ray-casting point-in-polygon algorithm for [lng, lat]
function isPointInPolygon(point, polygonCoords) {
  if (!Array.isArray(polygonCoords) || polygonCoords.length === 0) return false;
  const ring = polygonCoords[0];
  if (!Array.isArray(ring) || ring.length < 3) return false;

  const [x, y] = point;
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i];
    const [xj, yj] = ring[j];
    const intersect =
      yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi + 1e-12) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

export async function detectWardForCoordinates(lng, lat) {
  const wards = await Ward.find({ isActive: true }).lean();
  if (!wards.length) return null;

  for (const ward of wards) {
    if (ward.boundary?.coordinates?.length && isPointInPolygon([lng, lat], ward.boundary.coordinates)) {
      return ward._id;
    }
  }

  // Nearest ward center fallback within reasonable distance
  let nearestWard = null;
  let minDist = Infinity;
  for (const ward of wards) {
    if (ward.center?.lat != null && ward.center?.lng != null) {
      const d = Math.hypot(ward.center.lat - lat, ward.center.lng - lng);
      if (d < minDist) {
        minDist = d;
        nearestWard = ward._id;
      }
    }
  }
  return minDist < 0.25 ? nearestWard : null;
}
