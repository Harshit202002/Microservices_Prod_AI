// services/auth-service/server.js
import express from "express";
import "dotenv/config";
import cors from "cors";
import morgan from "morgan";
import helmet from "helmet";
import { dbManager } from "./shared/config/database.js";
import tenantSchema from "./shared/models/Tenant.js";
import userSchema from "./models/User.js";
import inviteSchema from "./models/Invite.js";
import authRoutes from "./routes/authRoutes.js";
import userRoutes from "./routes/userRoutes.js";
import { errorHandler } from "./middleware/errorHandler.js";
import { tenantMiddleware } from "./middleware/tenantMiddleware.js";

const app = express();

// Security and middleware
app.use(helmet());
app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(morgan("combined"));

// Initialize master database connection
let masterDb;
let TenantModel;

async function initializeDatabase() {
  try {
    masterDb = await dbManager.connectMaster();
    TenantModel = masterDb.model('Tenant', tenantSchema);
    console.log('✅ Auth service database initialized');
  } catch (error) {
    console.error('❌ Failed to initialize database:', error);
    process.exit(1);
  }
}

// Make models available to routes
app.use((req, res, next) => {
  req.masterDb = masterDb;
  req.TenantModel = TenantModel;
  req.dbManager = dbManager;
  req.userSchema = userSchema;
  req.inviteSchema = inviteSchema;
  next();
});

// Tenant resolution middleware
app.use(tenantMiddleware);

// Health check
app.get('/health', (req, res) => {
  const dbStats = dbManager.getConnectionStats();
  res.json({ 
    status: 'OK', 
    service: 'auth-service',
    database: dbStats,
    timestamp: new Date().toISOString() 
  });
});

// Routes
app.use('/', authRoutes);
app.use('/users', userRoutes);

// Error handling
app.use(errorHandler);

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: "Auth service route not found",
    error: "ROUTE_NOT_FOUND"
  });
});

const PORT = process.env.AUTH_SERVICE_PORT || 3001;

// Start server
async function startServer() {
  await initializeDatabase();
  
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`🔐 Auth Service running on port ${PORT}`);
  });
}

startServer().catch(console.error);