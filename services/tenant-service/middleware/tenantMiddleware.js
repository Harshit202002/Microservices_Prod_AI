// services/tenant-service/middleware/tenantMiddleware.js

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