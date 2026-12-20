const notFound = (req, res, next) => {
  res.status(404).json({
    success: false,
    message: `Route not found: ${req.originalUrl}`,
    code: 'NOT_FOUND',
  });
};

const errorHandler = (err, req, res, next) => {
  const statusCode =
    err.statusCode || (res.statusCode >= 400 ? res.statusCode : 500);

  // Duplicate key error (e.g., double-booked slot or duplicate email)
  if (err.code === 11000) {
    const isSlot = err.keyPattern && err.keyPattern.startTime;
    return res.status(409).json({
      success: false,
      message: isSlot
        ? 'This slot has already been booked'
        : 'Duplicate value exists',
      code: isSlot ? 'SLOT_ALREADY_BOOKED' : 'DUPLICATE_KEY',
    });
  }

  res.status(statusCode).json({
    success: false,
    message: err.message || 'Internal Server Error',
    code: err.code || 'SERVER_ERROR',
  });
};

module.exports = { notFound, errorHandler };
