// services/auth-service/routes/userRoutes.js
import express from "express";
import { 
  inviteUser, 
  acceptInvite, 
  listUsers, 
  getUserById, 
  updateUser, 
  deleteUser,
  listInvites,
  cancelInvite
} from "../controllers/userController.js";
import { authMiddleware, requireRole } from "../middleware/authMiddleware.js";

const router = express.Router();

// Invite management
router.post("/invite", authMiddleware, requireRole(["manager"]), inviteUser);
router.post("/invite/accept", acceptInvite);
router.get("/invites", authMiddleware, requireRole(["manager"]), listInvites);
router.patch("/invites/:inviteId/cancel", authMiddleware, requireRole(["manager"]), cancelInvite);

// User management
router.get("/", authMiddleware, requireRole(["manager"]), listUsers);
router.get("/:userId", authMiddleware, requireRole(["manager"]), getUserById);
router.patch("/:userId", authMiddleware, requireRole(["manager"]), updateUser);
router.delete("/:userId", authMiddleware, requireRole(["manager"]), deleteUser);

export default router;