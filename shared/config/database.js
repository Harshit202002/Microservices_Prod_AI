// shared/config/database.js
import mongoose from "mongoose";

class DatabaseManager {
  constructor() {
    this.connections = new Map();
    this.masterConnection = null;
  }

  // Connect to master database (for tenant management)
  async connectMaster() {
    if (this.masterConnection) {
      return this.masterConnection;
    }

    try {
      const masterUri = process.env.MASTER_MONGO_URI || 'mongodb://localhost:27017/recruiter_ai_master';
      this.masterConnection = await mongoose.createConnection(masterUri, {
        maxPoolSize: 10,
        serverSelectionTimeoutMS: 5000,
        socketTimeoutMS: 45000,
      });

      console.log(`✅ Connected to master database`);
      return this.masterConnection;
    } catch (error) {
      console.error('❌ Master database connection failed:', error);
      throw error;
    }
  }

  // Get or create tenant-specific database connection
  async getTenantConnection(tenantSlug) {
    if (!tenantSlug) {
      throw new Error('Tenant slug is required');
    }

    // Return existing connection if available
    if (this.connections.has(tenantSlug)) {
      const connection = this.connections.get(tenantSlug);
      if (connection.readyState === 1) { // Connected
        return connection;
      } else {
        // Remove stale connection
        this.connections.delete(tenantSlug);
      }
    }

    try {
      // Create tenant-specific database name
      const safeSlug = tenantSlug.toLowerCase().replace(/[^a-z0-9]/g, "_");
      const dbName = `tenant_${safeSlug}`;
      // const dbName = `recruiter_ai_tenant_${tenantSlug}`;
      const mongoUri = process.env.TENANT_MONGO_URI || 'mongodb://localhost:27017';
      const fullUri = `${mongoUri}/${dbName}`;

      const connection = await mongoose.createConnection(fullUri, {
        maxPoolSize: 5,
        serverSelectionTimeoutMS: 5000,
        socketTimeoutMS: 45000,
      });

      // Store connection
      this.connections.set(tenantSlug, connection);
      
      console.log(`✅ Connected to tenant database: ${dbName}`);
      return connection;
    } catch (error) {
      console.error(`❌ Tenant database connection failed for ${tenantSlug}:`, error);
      throw error;
    }
  }

  // Close tenant connection
  async closeTenantConnection(tenantSlug) {
    if (this.connections.has(tenantSlug)) {
      const connection = this.connections.get(tenantSlug);
      await connection.close();
      this.connections.delete(tenantSlug);
      console.log(`🔌 Closed connection for tenant: ${tenantSlug}`);
    }
  }

  // Close all connections
  async closeAllConnections() {
    // Close tenant connections
    for (const [tenantSlug, connection] of this.connections) {
      try {
        await connection.close();
        console.log(`🔌 Closed connection for tenant: ${tenantSlug}`);
      } catch (error) {
        console.error(`Error closing connection for ${tenantSlug}:`, error);
      }
    }
    this.connections.clear();

    // Close master connection
    if (this.masterConnection) {
      await this.masterConnection.close();
      this.masterConnection = null;
      console.log(`🔌 Closed master database connection`);
    }
  }

  // Get connection stats
  getConnectionStats() {
    return {
      masterConnected: this.masterConnection?.readyState === 1,
      tenantConnections: Array.from(this.connections.keys()),
      totalConnections: this.connections.size + (this.masterConnection ? 1 : 0)
    };
  }
}

// Singleton instance
export const dbManager = new DatabaseManager();

// Graceful shutdown
process.on('SIGINT', async () => {
  console.log('🛑 Received SIGINT, closing database connections...');
  await dbManager.closeAllConnections();
  process.exit(0);
});

process.on('SIGTERM', async () => {
  console.log('🛑 Received SIGTERM, closing database connections...');
  await dbManager.closeAllConnections();
  process.exit(0);
});