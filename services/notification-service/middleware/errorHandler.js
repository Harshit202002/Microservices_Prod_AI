// services/notification-service/middleware/errorHandler.js

export const errorHandler = (err, req, res, next) => {
  console.error('Notification Service Error:', err);

  // Default error
  res.status(err.status || 500).json({
    success: false,
    message: err.message || "Internal server error",
    error: err.code || "INTERNAL_ERROR",
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack })
  });
};