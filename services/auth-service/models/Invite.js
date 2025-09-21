// services/auth-service/models/Invite.js
import mongoose from "mongoose";

const inviteSchema = new mongoose.Schema({
  tenantId: {
    type: String,
    required: true
  },
  email: {
    type: String,
    required: true,
    lowercase: true,
    trim: true
  },
  role: {
    type: String,
    enum: ['recruiter', 'candidate'],
    required: true
  },
  token: {
    type: String,
    required: true,
    unique: true
  },
  status: {
    type: String,
    enum: ['pending', 'accepted', 'expired', 'cancelled'],
    default: 'pending'
  },
  invitedBy: {
    type: mongoose.Schema.Types.ObjectId,
    required: true
  },
  invitedByName: {
    type: String,
    required: true
  },
  expiresAt: {
    type: Date,
    required: true,
    default: () => new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) // 7 days
  },
  acceptedAt: Date,
  createdAt: {
    type: Date,
    default: Date.now
  }
});

// Indexes
inviteSchema.index({ token: 1 }, { unique: true });
inviteSchema.index({ tenantId: 1, email: 1 });
inviteSchema.index({ status: 1 });
inviteSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

// Methods
inviteSchema.methods.isExpired = function() {
  return this.expiresAt < new Date();
};

inviteSchema.methods.accept = function() {
  this.status = 'accepted';
  this.acceptedAt = new Date();
  return this.save();
};

inviteSchema.methods.cancel = function() {
  this.status = 'cancelled';
  return this.save();
};

// Static methods
inviteSchema.statics.findValidInvite = function(token) {
  return this.findOne({
    token,
    status: 'pending',
    expiresAt: { $gt: new Date() }
  });
};

inviteSchema.statics.findPendingInvites = function(tenantId) {
  return this.find({
    tenantId,
    status: 'pending',
    expiresAt: { $gt: new Date() }
  }).sort({ createdAt: -1 });
};

export default inviteSchema;