// services/notification-service/routes/notificationRoutes.js
import express from "express";
import { emailQueue } from "../queues/emailQueue.js";

const router = express.Router();

// Send email endpoint
router.post('/send-email', async (req, res) => {
  try {
    const { type, data } = req.body;
    
    if (!type || !data) {
      return res.status(400).json({
        success: false,
        message: "Type and data are required",
        error: "MISSING_FIELDS"
      });
    }

    // Add email job to queue
    const job = await emailQueue.add(type, { type, data });

    res.json({
      success: true,
      message: "Email queued successfully",
      data: {
        jobId: job.id,
        type
      }
    });
  } catch (error) {
    console.error("Send email error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to queue email",
      error: "EMAIL_QUEUE_ERROR"
    });
  }
});

// Get queue status
router.get('/queue/status', async (req, res) => {
  try {
    const waiting = await emailQueue.getWaiting();
    const active = await emailQueue.getActive();
    const completed = await emailQueue.getCompleted();
    const failed = await emailQueue.getFailed();

    res.json({
      success: true,
      message: "Queue status retrieved successfully",
      data: {
        waiting: waiting.length,
        active: active.length,
        completed: completed.length,
        failed: failed.length
      }
    });
  } catch (error) {
    console.error("Queue status error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to get queue status",
      error: "QUEUE_STATUS_ERROR"
    });
  }
});

export default router;