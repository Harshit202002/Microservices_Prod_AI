// services/auth-service/controllers/userController.js
import bcrypt from "bcryptjs";
import Joi from "joi";
import { generateInviteToken, generateRecruiterCode } from "../utils/generateId.js";

// Validation schemas
const inviteUserSchema = Joi.object({
  email: Joi.string().email().required(),
  name: Joi.string().min(2).max(100),
  role: Joi.string().valid('recruiter', 'candidate').default('recruiter')
});

const acceptInviteSchema = Joi.object({
  token: Joi.string().required(),
  password: Joi.string().min(6).required(),
  name: Joi.string().min(2).max(100).required()
});

export const inviteUser = async (req, res) => {
  try {
    if (!req.tenant) {
      return res.status(400).json({
        success: false,
        message: "Tenant context required",
        error: "TENANT_REQUIRED"
      });
    }

    // Validate input
    const { error, value } = inviteUserSchema.validate(req.body);
    if (error) {
      return res.status(400).json({
        success: false,
        message: "Validation error",
        error: "VALIDATION_ERROR",
        details: error.details.map(d => d.message)
      });
    }

    const { email, name, role } = value;

    // Check if user already exists
    const existingUser = await req.UserModel.findByEmail(email, req.tenant._id.toString());
    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: "User with this email already exists",
        error: "USER_EXISTS"
      });
    }

    // Check if there's already a pending invite
    const existingInvite = await req.InviteModel.findOne({
      tenantId: req.tenant._id.toString(),
      email,
      status: 'pending',
      expiresAt: { $gt: new Date() }
    });

    if (existingInvite) {
      return res.status(409).json({
        success: false,
        message: "Pending invite already exists for this email",
        error: "INVITE_EXISTS"
      });
    }

    // Create invite
    const token = generateInviteToken();
    const invite = new req.InviteModel({
      tenantId: req.tenant._id.toString(),
      email,
      role,
      token,
      invitedBy: req.user._id,
      invitedByName: req.user.name,
      status: 'pending'
    });

    await invite.save();

    // TODO: Send email notification via notification service
    // This would be handled by making a request to the notification service

    res.status(201).json({
      success: true,
      message: "Invite sent successfully",
      data: {
        invite: {
          id: invite._id,
          email: invite.email,
          role: invite.role,
          expiresAt: invite.expiresAt,
          inviteUrl: `${process.env.BASE_URL}/invite/${token}`
        }
      }
    });
  } catch (error) {
    console.error("Invite user error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to send invite",
      error: "INVITE_ERROR"
    });
  }
};

export const acceptInvite = async (req, res) => {
  try {
    // Validate input
    const { error, value } = acceptInviteSchema.validate(req.body);
    if (error) {
      return res.status(400).json({
        success: false,
        message: "Validation error",
        error: "VALIDATION_ERROR",
        details: error.details.map(d => d.message)
      });
    }

    const { token, password, name } = value;

    // Find valid invite across all tenant databases
    // This is a bit complex as we need to check all tenant databases
    // For now, we'll assume the invite token is globally unique
    
    // TODO: Implement cross-tenant invite lookup
    // This would require checking the master database for invite records
    // or implementing a different invite system

    res.status(501).json({
      success: false,
      message: "Accept invite functionality needs to be implemented with cross-tenant lookup",
      error: "NOT_IMPLEMENTED"
    });
  } catch (error) {
    console.error("Accept invite error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to accept invite",
      error: "ACCEPT_INVITE_ERROR"
    });
  }
};

export const listUsers = async (req, res) => {
  try {
    if (!req.tenant) {
      return res.status(400).json({
        success: false,
        message: "Tenant context required",
        error: "TENANT_REQUIRED"
      });
    }

    const { page = 1, limit = 10, role, search } = req.query;
    const skip = (page - 1) * limit;

    // Build query
    let query = { tenantId: req.tenant._id.toString() };
    if (role) query.role = role;
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } }
      ];
    }

    const users = await req.UserModel.find(query)
      .select('-password')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    const total = await req.UserModel.countDocuments(query);

    res.json({
      success: true,
      message: "Users retrieved successfully",
      data: {
        users,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          pages: Math.ceil(total / limit)
        }
      }
    });
  } catch (error) {
    console.error("List users error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to retrieve users",
      error: "LIST_USERS_ERROR"
    });
  }
};

export const getUserById = async (req, res) => {
  try {
    if (!req.tenant) {
      return res.status(400).json({
        success: false,
        message: "Tenant context required",
        error: "TENANT_REQUIRED"
      });
    }

    const { userId } = req.params;
    const user = await req.UserModel.findOne({
      _id: userId,
      tenantId: req.tenant._id.toString()
    }).select('-password');

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
        error: "USER_NOT_FOUND"
      });
    }

    res.json({
      success: true,
      message: "User retrieved successfully",
      data: { user }
    });
  } catch (error) {
    console.error("Get user error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to retrieve user",
      error: "GET_USER_ERROR"
    });
  }
};

export const updateUser = async (req, res) => {
  try {
    if (!req.tenant) {
      return res.status(400).json({
        success: false,
        message: "Tenant context required",
        error: "TENANT_REQUIRED"
      });
    }

    const { userId } = req.params;
    const { name, email, profile, preferences } = req.body;

    const user = await req.UserModel.findOne({
      _id: userId,
      tenantId: req.tenant._id.toString()
    });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
        error: "USER_NOT_FOUND"
      });
    }

    // Update fields
    if (name) user.name = name;
    if (email) {
      // Check if email is already taken
      const existingUser = await req.UserModel.findOne({
        email,
        tenantId: req.tenant._id.toString(),
        _id: { $ne: userId }
      });
      
      if (existingUser) {
        return res.status(409).json({
          success: false,
          message: "Email already taken",
          error: "EMAIL_TAKEN"
        });
      }
      
      user.email = email;
    }
    
    if (profile) {
      user.profile = { ...user.profile, ...profile };
    }
    
    if (preferences) {
      user.preferences = { ...user.preferences, ...preferences };
    }

    await user.save();

    res.json({
      success: true,
      message: "User updated successfully",
      data: {
        user: {
          id: user._id,
          name: user.name,
          email: user.email,
          role: user.role,
          profile: user.profile,
          preferences: user.preferences
        }
      }
    });
  } catch (error) {
    console.error("Update user error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to update user",
      error: "UPDATE_USER_ERROR"
    });
  }
};

export const deleteUser = async (req, res) => {
  try {
    if (!req.tenant) {
      return res.status(400).json({
        success: false,
        message: "Tenant context required",
        error: "TENANT_REQUIRED"
      });
    }

    const { userId } = req.params;

    // Prevent deleting yourself
    if (userId === req.user._id.toString()) {
      return res.status(400).json({
        success: false,
        message: "Cannot delete your own account",
        error: "CANNOT_DELETE_SELF"
      });
    }

    const user = await req.UserModel.findOneAndDelete({
      _id: userId,
      tenantId: req.tenant._id.toString()
    });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
        error: "USER_NOT_FOUND"
      });
    }

    res.json({
      success: true,
      message: "User deleted successfully"
    });
  } catch (error) {
    console.error("Delete user error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to delete user",
      error: "DELETE_USER_ERROR"
    });
  }
};

export const listInvites = async (req, res) => {
  try {
    if (!req.tenant) {
      return res.status(400).json({
        success: false,
        message: "Tenant context required",
        error: "TENANT_REQUIRED"
      });
    }

    const { status = 'pending' } = req.query;
    const invites = await req.InviteModel.find({
      tenantId: req.tenant._id.toString(),
      status
    }).sort({ createdAt: -1 });

    res.json({
      success: true,
      message: "Invites retrieved successfully",
      data: { invites }
    });
  } catch (error) {
    console.error("List invites error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to retrieve invites",
      error: "LIST_INVITES_ERROR"
    });
  }
};

export const cancelInvite = async (req, res) => {
  try {
    if (!req.tenant) {
      return res.status(400).json({
        success: false,
        message: "Tenant context required",
        error: "TENANT_REQUIRED"
      });
    }

    const { inviteId } = req.params;
    const invite = await req.InviteModel.findOneAndUpdate(
      {
        _id: inviteId,
        tenantId: req.tenant._id.toString(),
        status: 'pending'
      },
      { status: 'cancelled' },
      { new: true }
    );

    if (!invite) {
      return res.status(404).json({
        success: false,
        message: "Invite not found or already processed",
        error: "INVITE_NOT_FOUND"
      });
    }

    res.json({
      success: true,
      message: "Invite cancelled successfully",
      data: { invite }
    });
  } catch (error) {
    console.error("Cancel invite error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to cancel invite",
      error: "CANCEL_INVITE_ERROR"
    });
  }
};