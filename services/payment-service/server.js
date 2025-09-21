// services/payment-service/server.js
import express from "express";
import "dotenv/config";
import cors from "cors";
import morgan from "morgan";
import helmet from "helmet";

const app = express();

// Security and middleware
app.use(helmet());
app.use(cors());
app.use(express.json());
app.use(morgan("combined"));

// Health check
app.get('/health', (req, res) => {
  res.json({ 
    status: 'OK', 
    service: 'payment-service',
    timestamp: new Date().toISOString() 
  });
});

// Basic payment routes
app.get('/', (req, res) => {
  res.json({ message: 'Payment Service API' });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: "Payment service route not found",
    error: "ROUTE_NOT_FOUND"
  });
});

const PORT = process.env.PAYMENT_SERVICE_PORT || 3006;

app.listen(PORT, '0.0.0.0', () => {
  console.log(`💳 Payment Service running on port ${PORT}`);
});