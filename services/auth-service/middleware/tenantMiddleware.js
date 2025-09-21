// services/auth-service/middleware/tenantMiddleware.js

export const tenantMiddleware = async (req, res, next) => {
  try {
    // Get subdomain from gateway header
    const subdomain = req.get('X-Tenant-Subdomain');
    
    if (subdomain) {
      // Find tenant by subdomain
      const tenant = await req.TenantModel.findActiveBySlug(subdomain);
      
      if (!tenant) {
        return res.status(404).json({
          success: false,
          message: "Tenant not found or inactive",
          error: "TENANT_NOT_FOUND"
        });
      }
      
      req.tenant = tenant;
      req.tenantSlug = subdomain;
      
      // Get tenant-specific database connection
      try {
        req.tenantDb = await req.dbManager.getTenantConnection(subdomain);
        
        // Create tenant-specific models
        req.UserModel = req.tenantDb.model('User', req.userSchema);
        req.InviteModel = req.tenantDb.model('Invite', req.inviteSchema);
      } catch (dbError) {
        console.error('Failed to connect to tenant database:', dbError);
        return res.status(500).json({
          success: false,
          message: "Database connection error",
          error: "DATABASE_ERROR"
        });
      }
    }
    
    next();
  } catch (error) {
    console.error('Tenant middleware error:', error);
    res.status(500).json({
      success: false,
      message: "Error resolving tenant",
      error: "TENANT_RESOLUTION_ERROR"
    });
  }
};