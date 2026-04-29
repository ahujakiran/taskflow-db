import mongoose from 'mongoose';

export const ensureDbConnection = (req, res, next) => {
  if (mongoose.connection.readyState !== 1) {
    return res.status(503).json({
      success: false,
      error: 'Database unavailable. Please try again shortly.'
    });
  }

  next();
};

export const databaseErrorHandler = (error, req, res, next) => {
  if (!error) {
    return next();
  }

  if (error.name === 'ValidationError') {
    return res.status(400).json({
      success: false,
      error: error.message
    });
  }

  if (error.name === 'CastError') {
    return res.status(400).json({
      success: false,
      error: 'Invalid resource id format'
    });
  }

  if (error.code === 11000) {
    return res.status(409).json({
      success: false,
      error: 'Duplicate data conflict'
    });
  }

  if (error.name?.startsWith('Mongo')) {
    return res.status(500).json({
      success: false,
      error: 'Database operation failed'
    });
  }

  return next(error);
};
