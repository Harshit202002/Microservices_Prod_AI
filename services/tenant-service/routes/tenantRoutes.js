// services/tenant-service/routes/tenantRoutes.js
import express from "express";
import multer from "multer";
import {
  createTenant,
  getTenant,
  updateTenantCustomization,
  updateTenantSettings,
  uploadLogo,
  uploadBackgroundImage,
  getTenantTheme,
  getTenantStats,
  listTenants
} from "../controllers/tenantController.js";
import { validateImageFile } from "../utils/fileUpload.js";

const router = express.Router();

// Configure multer for file uploads
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB
  },
  fileFilter: (req, file, cb) => {
    try {
      validateImageFile(file);
      cb(null, true);
    } catch (error) {
      cb(error, false);
    }
  }
});

// Public routes (no tenant context required)
router.post('/create', createTenant);
router.get('/list', listTenants);

// Tenant-specific routes (require tenant context from subdomain)
router.get('/', getTenant);
router.patch('/customization', updateTenantCustomization);
router.patch('/settings', updateTenantSettings);
router.get('/theme', getTenantTheme);
router.get('/stats', getTenantStats);

// File upload routes
router.post('/upload/logo', upload.single('logo'), uploadLogo);
router.post('/upload/background', upload.single('background'), uploadBackgroundImage);
router.post('/upload/favicon', upload.single('favicon'), (req, res, next) => {
  // Reuse logo upload logic for favicon
  req.uploadType = 'favicon';
  uploadLogo(req, res, next);
});

export default router;