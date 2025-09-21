// services/tenant-service/controllers/tenantController.js
import Joi from "joi";
import { dbManager } from "#shared/config/database.js";
import { uploadToS3, deleteFromS3 } from "../utils/fileUpload.js";

// Validation schemas
const createTenantSchema = Joi.object({
  companyName: Joi.string().min(2).max(100).required(),
  ownerEmail: Joi.string().email().required(),
  plan: Joi.string().valid('starter', 'professional', 'enterprise').default('starter')
});

const updateCustomizationSchema = Joi.object({
  primaryColor: Joi.string().pattern(/^#[0-9A-Fa-f]{6}$/),
  secondaryColor: Joi.string().pattern(/^#[0-9A-Fa-f]{6}$/),
  accentColor: Joi.string().pattern(/^#[0-9A-Fa-f]{6}$/),
  theme: Joi.string().valid('light', 'dark', 'auto'),
  customCSS: Joi.string().max(10000),
  companyDescription: Joi.string().max(1000),
  socialLinks: Joi.object({
    website: Joi.string().uri().allow(''),
    linkedin: Joi.string().uri().allow(''),
    twitter: Joi.string().uri().allow(''),
    facebook: Joi.string().uri().allow(''),
    instagram: Joi.string().uri().allow('')
  })
});

const updateSettingsSchema = Joi.object({
  allowPublicApplications: Joi.boolean(),
  requireCoverLetter: Joi.boolean(),
  emailNotifications: Joi.boolean(),
  autoRejectAfterDays: Joi.number().min(1).max(365),
  maxApplicationsPerJob: Joi.number().min(1),
  allowedFileTypes: Joi.array().items(Joi.string()),
  maxFileSize: Joi.number().min(1).max(50),
  timezone: Joi.string(),
  language: Joi.string().valid('en', 'es', 'fr', 'de', 'it', 'pt', 'ja', 'ko', 'zh')
});

// Optimized helper function to generate unique slug
const generateUniqueSlug = async (TenantModel, baseName) => {
  const baseSlug = baseName
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .trim('-');
  // First try the base slug
  const existingBase = await TenantModel.findOne({ slug: baseSlug }).select('slug').lean();
  if (!existingBase) {
    return baseSlug;
  }
  // If base slug exists, create a unique one with timestamp and random string
  const timestamp = Date.now().toString(36);
  const randomStr = Math.random().toString(36).substring(2, 5);
  return `${baseSlug}-${timestamp}${randomStr}`;
};

export const createTenant = async (req, res) => {
  try {
    console.log(`[${new Date().toISOString()}] Start creating tenant`);

    // -------------------------------
    // 1. Validate input
    // -------------------------------
    const { error, value } = createTenantSchema.validate(req.body);
    if (error) {
      console.log('Validation failed:', error.details.map(d => d.message));
      return res.status(400).json({
        success: false,
        message: "Validation error",
        error: "VALIDATION_ERROR",
        details: error.details.map(d => d.message)
      });
    }

    const { companyName, ownerEmail, plan } = value;

    // -------------------------------
    // 2. Check existing tenant
    // -------------------------------
    console.log('Checking if tenant already exists');
    const existingTenant = await req.TenantModel.findOne({ ownerEmail });
    if (existingTenant) {
      console.log('Tenant already exists');
      return res.status(409).json({
        success: false,
        message: "Tenant already exists with this email",
        error: "TENANT_EXISTS"
      });
    }

    // -------------------------------
    // 3. Generate unique slug
    // -------------------------------
    console.log('Generating unique slug');
    const slug = await generateUniqueSlug(req.TenantModel, companyName);

    // -------------------------------
    // 4. Create tenant in main DB
    // -------------------------------
    console.log('Creating tenant document');
    const tenant = new req.TenantModel({
      name: companyName,
      slug,
      ownerEmail,
      plan,
      status: 'active',
      databaseName: `recruiter_ai_tenant_${slug}`,
      subdomainUrl: `https://${slug}.${process.env.ROOT_DOMAIN || 'localhost'}`
    });

    await tenant.save();
    console.log(`Tenant saved with ID: ${tenant._id}`);

    // -------------------------------
    // 5. Create tenant-specific database
    // -------------------------------
    console.log('Creating tenant database');
    try {
      // Set connection timeout to avoid indefinite hanging
      const tenantDbPromise = dbManager.getTenantConnection(slug);
      const timeoutPromise = new Promise((_, reject) =>
        setTimeout(() => reject(new Error('Tenant DB creation timed out')), 10000)
      );

      await Promise.race([tenantDbPromise, timeoutPromise]);

      console.log(`✅ Tenant database created for: ${slug}`);
    } catch (dbError) {
      console.error(`❌ Failed to create tenant database for ${slug}:`, dbError);

      // Rollback tenant document in main DB
      await req.TenantModel.findByIdAndDelete(tenant._id);
      return res.status(500).json({
        success: false,
        message: "Failed to create tenant database",
        error: "TENANT_DB_CREATION_ERROR"
      });
    }

    // -------------------------------
    // 6. Return success response
    // -------------------------------
    console.log('Tenant creation completed successfully');
    return res.status(201).json({
      success: true,
      message: "Tenant created successfully",
      data: {
        tenant: {
          id: tenant._id,
          name: tenant.name,
          slug: tenant.slug,
          plan: tenant.plan,
          status: tenant.status,
          subdomainUrl: tenant.subdomainUrl,
          customization: tenant.customization,
          settings: tenant.settings
        }
      }
    });

  } catch (error) {
    console.error("Create tenant error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to create tenant",
      error: "TENANT_CREATION_ERROR"
    });
  }
};


export const getTenant = async (req, res) => {
  try {
    if (!req.tenant) {
      return res.status(404).json({
        success: false,
        message: "Tenant not found",
        error: "TENANT_NOT_FOUND"
      });
    }

    res.json({
      success: true,
      message: "Tenant retrieved successfully",
      data: {
        tenant: {
          id: req.tenant._id,
          name: req.tenant.name,
          slug: req.tenant.slug,
          plan: req.tenant.plan,
          status: req.tenant.status,
          subdomainUrl: req.tenant.subdomainUrl,
          customization: req.tenant.customization,
          settings: req.tenant.settings,
          limits: req.tenant.limits,
          analytics: req.tenant.analytics,
          createdAt: req.tenant.createdAt
        }
      }
    });
  } catch (error) {
    console.error("Get tenant error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to retrieve tenant",
      error: "TENANT_RETRIEVAL_ERROR"
    });
  }
};

export const updateTenantCustomization = async (req, res) => {
  try {
    if (!req.tenant) {
      return res.status(404).json({
        success: false,
        message: "Tenant not found",
        error: "TENANT_NOT_FOUND"
      });
    }

    // Validate input
    const { error, value } = updateCustomizationSchema.validate(req.body);
    if (error) {
      return res.status(400).json({
        success: false,
        message: "Validation error",
        error: "VALIDATION_ERROR",
        details: error.details.map(d => d.message)
      });
    }

    // Update customization
    Object.keys(value).forEach(key => {
      if (key === 'socialLinks') {
        req.tenant.customization.socialLinks = {
          ...req.tenant.customization.socialLinks,
          ...value.socialLinks
        };
      } else {
        req.tenant.customization[key] = value[key];
      }
    });

    await req.tenant.save();

    res.json({
      success: true,
      message: "Tenant customization updated successfully",
      data: {
        customization: req.tenant.customization
      }
    });
  } catch (error) {
    console.error("Update customization error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to update customization",
      error: "CUSTOMIZATION_UPDATE_ERROR"
    });
  }
};

export const updateTenantSettings = async (req, res) => {
  try {
    if (!req.tenant) {
      return res.status(404).json({
        success: false,
        message: "Tenant not found",
        error: "TENANT_NOT_FOUND"
      });
    }

    // Validate input
    const { error, value } = updateSettingsSchema.validate(req.body);
    if (error) {
      return res.status(400).json({
        success: false,
        message: "Validation error",
        error: "VALIDATION_ERROR",
        details: error.details.map(d => d.message)
      });
    }

    // Update settings
    Object.keys(value).forEach(key => {
      req.tenant.settings[key] = value[key];
    });

    await req.tenant.save();

    res.json({
      success: true,
      message: "Tenant settings updated successfully",
      data: {
        settings: req.tenant.settings
      }
    });
  } catch (error) {
    console.error("Update settings error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to update settings",
      error: "SETTINGS_UPDATE_ERROR"
    });
  }
};

export const uploadLogo = async (req, res) => {
  try {
    if (!req.tenant) {
      return res.status(404).json({
        success: false,
        message: "Tenant not found",
        error: "TENANT_NOT_FOUND"
      });
    }

    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "No file uploaded",
        error: "NO_FILE"
      });
    }

    // Upload to S3 or local storage
    const logoUrl = await uploadToS3(req.file, `tenants/${req.tenant.slug}/logo`);

    // Delete old logo if exists
    if (req.tenant.customization.logo) {
      await deleteFromS3(req.tenant.customization.logo);
    }

    // Update tenant
    req.tenant.customization.logo = logoUrl;
    await req.tenant.save();

    res.json({
      success: true,
      message: "Logo uploaded successfully",
      data: {
        logoUrl
      }
    });
  } catch (error) {
    console.error("Upload logo error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to upload logo",
      error: "LOGO_UPLOAD_ERROR"
    });
  }
};

export const uploadBackgroundImage = async (req, res) => {
  try {
    if (!req.tenant) {
      return res.status(404).json({
        success: false,
        message: "Tenant not found",
        error: "TENANT_NOT_FOUND"
      });
    }

    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "No file uploaded",
        error: "NO_FILE"
      });
    }

    // Upload to S3 or local storage
    const backgroundUrl = await uploadToS3(req.file, `tenants/${req.tenant.slug}/background`);

    // Delete old background if exists
    if (req.tenant.customization.backgroundImage) {
      await deleteFromS3(req.tenant.customization.backgroundImage);
    }

    // Update tenant
    req.tenant.customization.backgroundImage = backgroundUrl;
    await req.tenant.save();

    res.json({
      success: true,
      message: "Background image uploaded successfully",
      data: {
        backgroundUrl
      }
    });
  } catch (error) {
    console.error("Upload background error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to upload background image",
      error: "BACKGROUND_UPLOAD_ERROR"
    });
  }
};

export const getTenantTheme = async (req, res) => {
  try {
    if (!req.tenant) {
      return res.status(404).json({
        success: false,
        message: "Tenant not found",
        error: "TENANT_NOT_FOUND"
      });
    }

    const theme = req.tenant.getCustomTheme();

    res.json({
      success: true,
      message: "Tenant theme retrieved successfully",
      data: {
        theme,
        companyInfo: {
          name: req.tenant.name,
          description: req.tenant.customization.companyDescription,
          socialLinks: req.tenant.customization.socialLinks
        }
      }
    });
  } catch (error) {
    console.error("Get theme error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to retrieve theme",
      error: "THEME_RETRIEVAL_ERROR"
    });
  }
};

export const getTenantStats = async (req, res) => {
  try {
    if (!req.tenant) {
      return res.status(404).json({
        success: false,
        message: "Tenant not found",
        error: "TENANT_NOT_FOUND"
      });
    }

    // Get database connection for tenant-specific stats
    const tenantDb = await dbManager.getTenantConnection(req.tenant.slug);
    
    // You would implement actual stats collection here
    // For now, return the analytics from tenant document
    const stats = {
      ...req.tenant.analytics,
      limits: req.tenant.limits,
      plan: req.tenant.plan,
      status: req.tenant.status
    };

    res.json({
      success: true,
      message: "Tenant statistics retrieved successfully",
      data: { stats }
    });
  } catch (error) {
    console.error("Get stats error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to retrieve statistics",
      error: "STATS_RETRIEVAL_ERROR"
    });
  }
};

export const listTenants = async (req, res) => {
  try {
    const { page = 1, limit = 10, status, search, plan } = req.query;
    const skip = (page - 1) * limit;

    // Build query
    let query = {};
    if (status) query.status = status;
    if (plan) query.plan = plan;
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { slug: { $regex: search, $options: 'i' } },
        { ownerEmail: { $regex: search, $options: 'i' } }
      ];
    }

    const tenants = await req.TenantModel.find(query)
      .select('-customization.customCSS -subscription')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    const total = await req.TenantModel.countDocuments(query);

    res.json({
      success: true,
      message: "Tenants retrieved successfully",
      data: {
        tenants,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          pages: Math.ceil(total / limit)
        }
      }
    });
  } catch (error) {
    console.error("List tenants error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to retrieve tenants",
      error: "TENANTS_RETRIEVAL_ERROR"
    });
  }
};