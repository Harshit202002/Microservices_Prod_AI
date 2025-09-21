// services/tenant-service/server.js
import express from "express";
import "dotenv/config";
import cors from "cors";
import morgan from "morgan";
import helmet from "helmet";
import { dbManager } from "./shared/config/database.js";
import tenantSchema from "./shared/models/Tenant.js";
import tenantRoutes from "./routes/tenantRoutes.js";
import { errorHandler } from "./middleware/errorHandler.js";
import { tenantMiddleware } from "./middleware/tenantMiddleware.js";

const app = express();

// Security and middleware
app.use(helmet());
app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use(morgan("combined"));

// Initialize master database connection
let masterDb;
let TenantModel;

async function initializeDatabase() {
  try {
    masterDb = await dbManager.connectMaster();
    TenantModel = masterDb.model('Tenant', tenantSchema);
    console.log('✅ Tenant service database initialized');
  } catch (error) {
    console.error('❌ Failed to initialize database:', error);
    process.exit(1);
  }
}

// Make models available to routes
app.use((req, res, next) => {
  req.db = masterDb;
  req.TenantModel = TenantModel;
  next();
});

// Tenant resolution middleware
app.use(tenantMiddleware);

// Health check
app.get('/health', (req, res) => {
  const dbStats = dbManager.getConnectionStats();
  res.json({ 
    status: 'OK', 
    service: 'tenant-service',
    database: dbStats,
    timestamp: new Date().toISOString() 
  });
});

// Routes
app.use('/', tenantRoutes);

// Error handling
app.use(errorHandler);

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: "Tenant service route not found",
    error: "ROUTE_NOT_FOUND"
  });
});

const PORT = process.env.TENANT_SERVICE_PORT || 3002;

// Start server
async function startServer() {
  await initializeDatabase();
  
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`🏢 Tenant Service running on port ${PORT}`);
  });
}

startServer().catch(console.error);