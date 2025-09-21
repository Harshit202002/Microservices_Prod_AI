// services/auth-service/controllers/authController.js
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import Joi from "joi";
import { generateRecruiterCode } from "../utils/generateId.js";

// Validation schemas
const registerManagerSchema = Joi.object({
  name: Joi.string().min(2).max(100).required(),
  email: Joi.string().email().required(),
  password: Joi.string().min(6).required()
});

const loginSchema = Joi.object({
  email: Joi.string().email().required(),
  password: Joi.string().required()
});

// Helper functions
const signToken = (user, tenantId) =>
  jwt.sign(
    { 
      userId: user._id, 
      tenantId, 
      role: user.role 
    }, 
    process.env.JWT_SECRET, 
    { expiresIn: process.env.JWT_EXPIRES_IN || "24h" }
  );

export const registerManager = async (req, res) => {
  try {
    if (!req.tenant) {
      return res.status(400).json({
        success: false,
        message: "Tenant context required",
        error: "TENANT_REQUIRED"
      });
    }

    // Validate input
    const { error, value } = registerManagerSchema.validate(req.body);
    if (error) {
      return res.status(400).json({
        success: false,
        message: "Validation error",
        error: "VALIDATION_ERROR",
        details: error.details.map(d => d.message)
      });
    }

    const { name, email, password } = value;

    // Check if manager already exists for this tenant
    const existingManager = await req.UserModel.findOne({ 
      role: "manager", 
      tenantId: req.tenant._id.toString() 
    });
    
    if (existingManager) {
      return res.status(409).json({
        success: false,
        message: "Manager already exists for this tenant",
        error: "MANAGER_EXISTS"
      });
    }

    // Check if user already exists with this email
    const existingUser = await req.UserModel.findByEmail(email, req.tenant._id.toString());
    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: "User with this email already exists",
        error: "USER_EXISTS"
      });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 12);

    // Create manager user
    const user = new req.UserModel({
      name,
      email,
      password: hashedPassword,
      role: "manager",
      tenantId: req.tenant._id.toString(),
      isVerified: true,
      isActive: true
    });

    await user.save();

    // Generate token
    const token = signToken(user, req.tenant._id.toString());

    res.status(201).json({
      success: true,
      message: "Manager registered successfully",
      data: {
        user: {
          id: user._id,
          name: user.name,
          email: user.email,
          role: user.role,
          tenant: {
            id: req.tenant._id,
            name: req.tenant.name,
            slug: req.tenant.slug
          }
        },
        token
      }
    });
  } catch (error) {
    console.error("Register manager error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to register manager",
      error: "REGISTRATION_ERROR"
    });
  }
};

export const login = async (req, res) => {
  try {
    // Validate input
    const { error, value } = loginSchema.validate(req.body);
    if (error) {
      return res.status(400).json({
        success: false,
        message: "Validation error",
        error: "VALIDATION_ERROR",
        details: error.details.map(d => d.message)
      });
    }

    const { email, password } = value;

    // Find user - if tenant context exists, search within tenant
    let user;
    if (req.tenant) {
      user = await req.UserModel.findByEmail(email, req.tenant._id.toString());
    } else {
      // For super admin or cross-tenant login
      user = await req.UserModel.findOne({ email });
    }

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Invalid credentials",
        error: "INVALID_CREDENTIALS"
      });
    }

    // Check if account is locked
    if (user.isLocked) {
      return res.status(423).json({
        success: false,
        message: "Account is locked due to too many failed login attempts",
        error: "ACCOUNT_LOCKED"
      });
    }

    // Check if account is active
    if (!user.isActive) {
      return res.status(401).json({
        success: false,
        message: "Account is deactivated",
        error: "ACCOUNT_DEACTIVATED"
      });
    }

    // Verify password
    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      // Increment login attempts
      await user.incLoginAttempts();
      
      return res.status(401).json({
        success: false,
        message: "Invalid credentials",
        error: "INVALID_CREDENTIALS"
      });
    }

    // Reset login attempts on successful login
    await user.resetLoginAttempts();

    // Generate token
    const tenantId = req.tenant ? req.tenant._id.toString() : user.tenantId;
    const token = signToken(user, tenantId);

    res.json({
      success: true,
      message: "Login successful",
      data: {
        user: {
          id: user._id,
          name: user.name,
          email: user.email,
          role: user.role,
          tenant: req.tenant ? {
            id: req.tenant._id,
            name: req.tenant.name,
            slug: req.tenant.slug
          } : null
        },
        token
      }
    });
  } catch (error) {
    console.error("Login error:", error);
    res.status(500).json({
      success: false,
      message: "Login failed",
      error: "LOGIN_ERROR"
    });
  }
};

export const getProfile = async (req, res) => {
  try {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: "Authentication required",
        error: "AUTHENTICATION_REQUIRED"
      });
    }

    res.json({
      success: true,
      message: "Profile retrieved successfully",
      data: {
        user: {
          id: req.user._id,
          name: req.user.name,
          email: req.user.email,
          role: req.user.role,
          profile: req.user.profile,
          preferences: req.user.preferences,
          isVerified: req.user.isVerified,
          lastLogin: req.user.lastLogin,
          createdAt: req.user.createdAt,
          tenant: req.tenant ? {
            id: req.tenant._id,
            name: req.tenant.name,
            slug: req.tenant.slug
          } : null
        }
      }
    });
  } catch (error) {
    console.error("Get profile error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to retrieve profile",
      error: "PROFILE_ERROR"
    });
  }
};

export const refreshToken = async (req, res) => {
  try {
    const { token } = req.body;
    
    if (!token) {
      return res.status(400).json({
        success: false,
        message: "Token is required",
        error: "MISSING_TOKEN"
      });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    
    // Find user
    const user = await req.UserModel.findById(decoded.userId);
    if (!user || !user.isActive) {
      return res.status(401).json({
        success: false,
        message: "Invalid token",
        error: "INVALID_TOKEN"
      });
    }

    // Generate new token
    const newToken = signToken(user, decoded.tenantId);

    res.json({
      success: true,
      message: "Token refreshed successfully",
      data: {
        token: newToken,
        user: {
          id: user._id,
          name: user.name,
          email: user.email,
          role: user.role
        }
      }
    });
  } catch (error) {
    console.error("Refresh token error:", error);
    res.status(401).json({
      success: false,
      message: "Invalid or expired token",
      error: "TOKEN_ERROR"
    });
  }
};

export const logout = async (req, res) => {
  try {
    // In a real implementation, you might want to blacklist the token
    res.json({
      success: true,
      message: "Logged out successfully"
    });
  } catch (error) {
    console.error("Logout error:", error);
    res.status(500).json({
      success: false,
      message: "Logout failed",
      error: "LOGOUT_ERROR"
    });
  }
};