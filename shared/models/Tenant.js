// shared/models/Tenant.js
import mongoose from "mongoose";

const tenantSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true,
    maxlength: 100
  },
  slug: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true,
    match: /^[a-z0-9-]+$/
  },
  ownerEmail: {
    type: String,
    required: true,
    lowercase: true,
    trim: true
  },
  plan: {
    type: String,
    enum: ['starter', 'professional', 'enterprise'],
    default: 'starter'
  },
  status: {
    type: String,
    enum: ['active', 'suspended', 'pending', 'cancelled'],
    default: 'pending'
  },
  
  // Database configuration
  databaseName: {
    type: String,
    required: true
  },
  
  // Customization settings
  customization: {
    logo: {
      type: String, // URL to logo image
      default: null
    },
    favicon: {
      type: String, // URL to favicon
      default: null
    },
    primaryColor: {
      type: String,
      default: '#007bff',
      match: /^#[0-9A-Fa-f]{6}$/
    },
    secondaryColor: {
      type: String,
      default: '#6c757d',
      match: /^#[0-9A-Fa-f]{6}$/
    },
    accentColor: {
      type: String,
      default: '#28a745',
      match: /^#[0-9A-Fa-f]{6}$/
    },
    backgroundImage: {
      type: String, // URL to background image
      default: null
    },
    theme: {
      type: String,
      enum: ['light', 'dark', 'auto'],
      default: 'light'
    },
    customCSS: {
      type: String,
      maxlength: 10000,
      default: ''
    },
    companyDescription: {
      type: String,
      maxlength: 1000,
      default: ''
    },
    socialLinks: {
      website: { type: String, default: '' },
      linkedin: { type: String, default: '' },
      twitter: { type: String, default: '' },
      facebook: { type: String, default: '' },
      instagram: { type: String, default: '' }
    }
  },

  // Application settings
  settings: {
    allowPublicApplications: {
      type: Boolean,
      default: true
    },
    requireCoverLetter: {
      type: Boolean,
      default: false
    },
    emailNotifications: {
      type: Boolean,
      default: true
    },
    autoRejectAfterDays: {
      type: Number,
      default: 30,
      min: 1,
      max: 365
    },
    maxApplicationsPerJob: {
      type: Number,
      default: 1000,
      min: 1
    },
    allowedFileTypes: {
      type: [String],
      default: ['pdf', 'doc', 'docx']
    },
    maxFileSize: {
      type: Number,
      default: 5, // MB
      min: 1,
      max: 50
    },
    timezone: {
      type: String,
      default: 'UTC'
    },
    language: {
      type: String,
      default: 'en',
      enum: ['en', 'es', 'fr', 'de', 'it', 'pt', 'ja', 'ko', 'zh']
    }
  },

  // Subscription details
  subscription: {
    stripeCustomerId: String,
    stripeSubscriptionId: String,
    currentPeriodStart: Date,
    currentPeriodEnd: Date,
    cancelAtPeriodEnd: {
      type: Boolean,
      default: false
    }
  },

  // Usage limits based on plan
  limits: {
    maxUsers: {
      type: Number,
      default: function() {
        const limits = {
          starter: 5,
          professional: 25,
          enterprise: 100
        };
        return limits[this.plan] || 5;
      }
    },
    maxJobs: {
      type: Number,
      default: function() {
        const limits = {
          starter: 10,
          professional: 100,
          enterprise: 1000
        };
        return limits[this.plan] || 10;
      }
    },
    maxApplicationsPerMonth: {
      type: Number,
      default: function() {
        const limits = {
          starter: 100,
          professional: 1000,
          enterprise: 10000
        };
        return limits[this.plan] || 100;
      }
    },
    storageLimit: {
      type: Number, // in GB
      default: function() {
        const limits = {
          starter: 1,
          professional: 10,
          enterprise: 100
        };
        return limits[this.plan] || 1;
      }
    }
  },

  // Analytics and tracking
  analytics: {
    totalApplications: {
      type: Number,
      default: 0
    },
    totalJobs: {
      type: Number,
      default: 0
    },
    totalUsers: {
      type: Number,
      default: 0
    },
    lastActivity: {
      type: Date,
      default: Date.now
    }
  },

  // Metadata
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true
});

// Indexes
tenantSchema.index({ slug: 1 }, { unique: true });
tenantSchema.index({ ownerEmail: 1 });
tenantSchema.index({ status: 1 });
tenantSchema.index({ plan: 1 });
tenantSchema.index({ createdAt: -1 });

// Virtual for subdomain URL
tenantSchema.virtual('subdomainUrl').get(function() {
  const rootDomain = process.env.ROOT_DOMAIN || 'localhost:8000';
  return `https://${this.slug}.${rootDomain}`;
});

// Virtual for database connection string
tenantSchema.virtual('connectionString').get(function() {
  const mongoUri = process.env.TENANT_MONGO_URI || 'mongodb://localhost:27017';
  return `${mongoUri}/${this.databaseName}`;
});

// Pre-save middleware
tenantSchema.pre('save', function(next) {
  if (this.isNew) {
    this.databaseName = `recruiter_ai_tenant_${this.slug}`;
  }
  this.updatedAt = new Date();
  next();
});

// Methods
tenantSchema.methods.updateAnalytics = function(type, increment = 1) {
  this.analytics[type] = (this.analytics[type] || 0) + increment;
  this.analytics.lastActivity = new Date();
  return this.save();
};

tenantSchema.methods.isWithinLimits = function(type, currentCount) {
  return currentCount < this.limits[type];
};

tenantSchema.methods.getCustomTheme = function() {
  return {
    primaryColor: this.customization.primaryColor,
    secondaryColor: this.customization.secondaryColor,
    accentColor: this.customization.accentColor,
    theme: this.customization.theme,
    logo: this.customization.logo,
    favicon: this.customization.favicon,
    backgroundImage: this.customization.backgroundImage,
    customCSS: this.customization.customCSS
  };
};

// Static methods
tenantSchema.statics.findBySlug = function(slug) {
  return this.findOne({ slug: slug.toLowerCase() });
};

tenantSchema.statics.findActiveBySlug = function(slug) {
  return this.findOne({ 
    slug: slug.toLowerCase(), 
    status: 'active' 
  });
};

export default tenantSchema;