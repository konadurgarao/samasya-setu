import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import Admin from '../models/Admin.js';

export const protect = async (req, res, next) => {
  try {
    let token = null;
    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer ')) {
      token = req.headers.authorization.split(' ')[1];
    }

    if (!token) {
      return res.status(401).json({ success: false, message: 'Authentication required. Please log in.' });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    let principal = null;
    if (decoded.principalType === 'admin' || ['admin', 'superadmin'].includes(decoded.role)) {
      principal = await Admin.findById(decoded.id)
        .populate('ward', 'name code')
        .populate('department', 'name code');
    }

    if (!principal) {
      principal = await User.findById(decoded.id)
        .populate('ward', 'name code')
        .populate('department', 'name code');
    }

    if (!principal) {
      return res.status(401).json({ success: false, message: 'Account no longer exists.' });
    }
    if (!principal.isActive) {
      return res.status(403).json({ success: false, message: 'Account has been deactivated. Contact Super Admin.' });
    }

    req.user = principal;
    next();
  } catch (error) {
    return res.status(401).json({ success: false, message: 'Invalid or expired session token.' });
  }
};

export const optionalAuth = async (req, res, next) => {
  try {
    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer ')) {
      const token = req.headers.authorization.split(' ')[1];
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      let principal = null;
      if (decoded.principalType === 'admin' || ['admin', 'superadmin'].includes(decoded.role)) {
        principal = await Admin.findById(decoded.id);
      }
      if (!principal) {
        principal = await User.findById(decoded.id);
      }
      if (principal && principal.isActive) {
        req.user = principal;
      }
    }
  } catch {
    // Ignore invalid optional token
  }
  next();
};

export const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: 'You do not have permission to perform this action.',
      });
    }
    next();
  };
};
