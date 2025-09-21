// services/auth-service/middleware/authMiddleware.js
import jwt from "jsonwebtoken";

export const authMiddleware = async (req, res, next) => {
  try {
    const authHeader = req.get('Authorization');
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        success: false,
        message: "Access token required",
        error: "MISSING_TOKEN"
      });
    }

    const token = authHeader.substring(7);
    
    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      
      // Ensure we have tenant context for user lookup
      if (!req.UserModel) {
        return res.status(400).json({
          success: false,
          message: "Tenant context required",
          error: "TENANT_REQUIRED"
        });
      }
      
      // Find user in tenant database
      const user = await req.UserModel.findById(decoded.userId).select('-password');
      
      if (!user) {
        return res.status(401).json({
          success: false,
          message: "User not found",
          error: "USER_NOT_FOUND"
        });
      }

      if (!user.isActive) {
        return res.status(401).json({
          success: false,
          message: "Account is deactivated",
          error: "ACCOUNT_DEACTIVATED"
        });
      }

      if (user.isLocked) {
        return res.status(401).json({
          success: false,
          message: "Account is locked due to too many failed login attempts",
          error: "ACCOUNT_LOCKED"
        });
      }

      req.user = user;
      req.userId = user._id;
      next();
    } catch (jwtError) {
      if (jwtError.name === 'TokenExpiredError') {
        return res.status(401).json({
          success: false,
          message: "Token expired",
          error: "TOKEN_EXPIRED"
        });
      }
      
      return res.status(401).json({
        success: false,
        message: "Invalid token",
        error: "INVALID_TOKEN"
      });
    }
  } catch (error) {
    console.error('Auth middleware error:', error);
    res.status(500).json({
      success: false,
      message: "Authentication error",
      error: "AUTH_ERROR"
    });
  }
};

export const requireRole = (allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: "Authentication required",
        error: "AUTHENTICATION_REQUIRED"
      });
    }

    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: "Insufficient permissions",
        error: "INSUFFICIENT_PERMISSIONS",
        required: allowedRoles,
        current: req.user.role
      });
    }

    next();
  };
};