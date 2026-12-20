const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: `Role ${req.user?.role || 'UNKNOWN'} is not allowed to access this resource`,
        code: 'FORBIDDEN',
      });
    }
    next();
  };
};

module.exports = { authorize };
