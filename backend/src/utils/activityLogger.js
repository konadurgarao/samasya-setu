import ActivityLog from '../models/ActivityLog.js';

export async function logActivity({ actor, action, entityType = 'Complaint', entityId = '', details = '' }) {
  try {
    await ActivityLog.create({
      actor: actor?._id || null,
      actorName: actor?.name || 'System',
      actorRole: actor?.role || 'system',
      action,
      entityType,
      entityId: String(entityId || ''),
      details,
    });
  } catch (err) {
    console.error('ActivityLog error:', err.message);
  }
}
