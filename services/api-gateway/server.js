// services/api-gateway/server.js
import express from "express";
import "dotenv/config";
import cors from "cors";
import morgan from "morgan";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import { createProxyMiddleware } from "http-proxy-middleware";

const app = express();

// ===== Middleware =====

// Security headers
app.use(helmet());

// CORS
app.use(cors({
  origin: (origin, callback) => {
    if (!origin) return callback(null, true);
    const allowedDomains = ['localhost', '127.0.0.1', process.env.ROOT_DOMAIN || 'localhost'];
    const isAllowed = allowedDomains.some(domain =>
      origin.includes(domain) || origin.endsWith(`.${domain}`)
    );
    callback(null, isAllowed);
  },
  credentials: true
}));

// Body parser
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true, limit: "10mb" }));

// HTTP request logging
app.use(morgan("combined"));

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 min
  max: 1000,
  message: {
    success: false,
    message: "Too many requests from this IP, please try again later.",
    error: "RATE_LIMIT_EXCEEDED"
  }
});
app.use(limiter);

// ===== Health check =====
app.get("/health", (req, res) => {
  res.json({
    status: "OK",
    service: "api-gateway",
    timestamp: new Date().toISOString()
  });
});

// ===== Subdomain extraction =====
app.use((req, res, next) => {
  const host = req.get("host") || "";
  const subdomain = host.split(".")[0];
  req.subdomain = (host.includes("localhost") || host.match(/^\d+\.\d+\.\d+\.\d+/))
    ? null
    : subdomain !== "www" && subdomain !== process.env.ROOT_DOMAIN
      ? subdomain
      : null;

  console.log(`[GATEWAY] Incoming request: ${req.method} ${req.originalUrl}, host: ${host}, subdomain: ${req.subdomain}`);
  next();
});

// ===== Service URLs =====
const useDocker = process.env.DOCKER_ENV === "true";

const SERVICES = {
  AUTH_SERVICE: process.env.AUTH_SERVICE_URL || (useDocker ? "http://auth-service:3001" : "http://localhost:3001"),
  TENANT_SERVICE: process.env.TENANT_SERVICE_URL || (useDocker ? "http://tenant-service:3002" : "http://localhost:3002"),
  JOB_SERVICE: process.env.JOB_SERVICE_URL || (useDocker ? "http://job-service:3003" : "http://localhost:3003"),
  APPLICATION_SERVICE: process.env.APPLICATION_SERVICE_URL || (useDocker ? "http://application-service:3004" : "http://localhost:3004"),
  NOTIFICATION_SERVICE: process.env.NOTIFICATION_SERVICE_URL || (useDocker ? "http://notification-service:3005" : "http://localhost:3005"),
  PAYMENT_SERVICE: process.env.PAYMENT_SERVICE_URL || (useDocker ? "http://payment-service:3006" : "http://localhost:3006")
};

// ===== Proxy configuration helper =====
const createServiceProxy = (target, pathRewrite = {}) => createProxyMiddleware({
  target,
  changeOrigin: true,
  pathRewrite,
  proxyTimeout: 30000, // 30s timeout for connecting to target
  timeout: 30000,      // 30s timeout for receiving response
  onProxyReq: (proxyReq, req, res) => {
    if (req.subdomain) {
      proxyReq.setHeader('X-Tenant-Subdomain', req.subdomain);
    }
    proxyReq.setHeader('X-Original-Host', req.get('host'));

    // Add request ID
    const requestId = `req_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    proxyReq.setHeader('X-Request-ID', requestId);
    req.requestId = requestId;

    // Important: forward body for POST/PUT/PATCH requests
    if (req.body && Object.keys(req.body).length) {
      const bodyData = JSON.stringify(req.body);
      proxyReq.setHeader('Content-Type', 'application/json');
      proxyReq.setHeader('Content-Length', Buffer.byteLength(bodyData));
      proxyReq.write(bodyData);
      proxyReq.end();
    }
  },
  onError: (err, req, res) => {
    console.error(`Proxy error for ${req.url}:`, err.message);
    res.status(503).json({
      success: false,
      message: "Service temporarily unavailable",
      error: "SERVICE_UNAVAILABLE",
      requestId: req.requestId
    });
  }
});


// ===== Route proxying =====
app.use("/api/auth", createServiceProxy(SERVICES.AUTH_SERVICE, { "^/api/auth": "" }));
app.use("/api/tenant", createServiceProxy(SERVICES.TENANT_SERVICE, { "^/api/tenant": "" }));
app.use("/api/jd", createServiceProxy(SERVICES.JOB_SERVICE, { "^/api/jd": "" }));
app.use("/api/applications", createServiceProxy(SERVICES.APPLICATION_SERVICE, { "^/api/applications": "" }));
app.use("/api/notifications", createServiceProxy(SERVICES.NOTIFICATION_SERVICE, { "^/api/notifications": "" }));
app.use("/api/payments", createServiceProxy(SERVICES.PAYMENT_SERVICE, { "^/api/payments": "" }));
app.use("/api/users", createServiceProxy(SERVICES.AUTH_SERVICE, { "^/api/users": "/users" }));

// ===== Catch-all 404 =====
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: "Route not found",
    error: "ROUTE_NOT_FOUND",
    path: req.originalUrl
  });
});

// ===== Global error handler =====
app.use((err, req, res, next) => {
  console.error("[GATEWAY] Internal error:", err);
  res.status(500).json({
    success: false,
    message: "Internal gateway error",
    error: "GATEWAY_ERROR",
    requestId: req.requestId
  });
});

// ===== Start server =====
const PORT = process.env.GATEWAY_PORT || 8000;
app.listen(PORT, "0.0.0.0", () => {
  console.log(`🚀 API Gateway running on port ${PORT}`);
  console.log(`📡 Proxying to services:`, SERVICES);
});
