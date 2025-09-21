// services/notification-service/server.js
import express from "express";
import "dotenv/config";
import cors from "cors";
import morgan from "morgan";
import helmet from "helmet";
import { emailQueue } from "./queues/emailQueue.js";
import notificationRoutes from "./routes/notificationRoutes.js";
import { errorHandler } from "./middleware/errorHandler.js";

const app = express();

// Security and middleware
app.use(helmet());
app.use(cors());
app.use(express.json());
app.use(morgan("combined"));

// Health check
app.get('/health', async (req, res) => {
  try {
    const queueHealth = await emailQueue.getWaiting();
    res.json({ 
      status: 'OK', 
      service: 'notification-service',
      queue: {
        waiting: queueHealth.length,
        status: 'connected'
      },
      timestamp: new Date().toISOString() 
    });
  } catch (error) {
    res.status(503).json({
      status: 'ERROR',
      service: 'notification-service',
      error: error.message,
      timestamp: new Date().toISOString()
    });
  }
});

// Routes
app.use('/', notificationRoutes);

// Error handling
app.use(errorHandler);

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: "Notification service route not found",
    error: "ROUTE_NOT_FOUND"
  });
});

const PORT = process.env.NOTIFICATION_SERVICE_PORT || 3005;

app.listen(PORT, '0.0.0.0', () => {
  console.log(`📧 Notification Service running on port ${PORT}`);
});