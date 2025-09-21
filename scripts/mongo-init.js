// scripts/mongo-init.js
// MongoDB initialization script

// Switch to master database
db = db.getSiblingDB('recruiter_ai_master');

// Create collections with proper indexes
db.createCollection('tenants');
db.tenants.createIndex({ "slug": 1 }, { unique: true });
db.tenants.createIndex({ "ownerEmail": 1 });
db.tenants.createIndex({ "status": 1 });
db.tenants.createIndex({ "plan": 1 });
db.tenants.createIndex({ "createdAt": -1 });

// Create super admin user collection
db.createCollection('superadmins');
db.superadmins.createIndex({ "email": 1 }, { unique: true });

// Insert default super admin (if not exists)
const superAdminEmail = process.env.SUPER_ADMIN_EMAIL || 'admin@recruiterai.com';
const existingSuperAdmin = db.superadmins.findOne({ email: superAdminEmail });

if (!existingSuperAdmin) {
  db.superadmins.insertOne({
    name: 'Super Admin',
    email: superAdminEmail,
    password: '$2a$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewdBPj6UP9Dv/u2O', // password123
    role: 'super_admin',
    isActive: true,
    createdAt: new Date(),
    updatedAt: new Date()
  });
  
  print('✅ Super admin user created');
} else {
  print('ℹ️ Super admin user already exists');
}

// Create system settings collection
db.createCollection('systemsettings');
db.systemsettings.insertOne({
  _id: 'global',
  maintenance: false,
  allowRegistration: true,
  maxTenantsPerEmail: 1,
  defaultPlan: 'starter',
  createdAt: new Date(),
  updatedAt: new Date()
});

print('✅ Master database initialized successfully');