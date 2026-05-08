const requireRole = (...roles) => (req, res, next) => {
  if (!req.user || !roles.includes(req.user.role)) {
    return res.status(403).json({ success: false, message: 'Access denied' });
  }
  next();
};

const requireAnyAdmin = requireRole('super_admin', 'institute_admin');
const requireSuperAdmin = requireRole('super_admin');

// Legacy alias kept for any existing references
const requireAdmin = requireSuperAdmin;

module.exports = { requireRole, requireAnyAdmin, requireSuperAdmin, requireAdmin };
