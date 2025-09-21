// services/notification-service/worker.js
import "dotenv/config";
import { Worker } from "bullmq";
import { emailQueue, connection } from "./queues/emailQueue.js";
import { sendEmail } from "./utils/emailService.js";

console.log('🔄 Starting notification worker...');

// Email worker
const emailWorker = new Worker('email-queue', async (job) => {
  const { type, data } = job.data;
  
  console.log(`📧 Processing email job: ${type}`, { to: data.to, subject: data.subject });
  
  try {
    switch (type) {
      case 'sendInvite':
        await sendEmail({
          to: data.to,
          subject: data.subject,
          html: data.html
        });
        break;
        
      case 'applicationReceived':
        await sendEmail({
          to: data.to,
          subject: data.subject,
          html: data.html
        });
        break;
        
      case 'applicationStatusUpdate':
        await sendEmail({
          to: data.to,
          subject: data.subject,
          html: data.html
        });
        break;
        
      case 'jdCreated':
        await sendEmail({
          to: data.to,
          subject: data.subject,
          html: data.html
        });
        break;
        
      case 'welcomeEmail':
        await sendEmail({
          to: data.to,
          subject: data.subject,
          html: data.html
        });
        break;
        
      case 'passwordReset':
        await sendEmail({
          to: data.to,
          subject: data.subject,
          html: data.html
        });
        break;
        
      default:
        console.warn(`Unknown email type: ${type}`);
        await sendEmail(data);
    }
    
    console.log(`✅ Email sent successfully: ${type}`);
    return { success: true, type };
  } catch (error) {
    console.error(`❌ Failed to send email: ${type}`, error);
    throw error;
  }
}, {
  connection,
  concurrency: 5,
  removeOnComplete: 100,
  removeOnFail: 50
});

// Worker event handlers
emailWorker.on('completed', (job) => {
  console.log(`✅ Job ${job.id} completed successfully`);
});

emailWorker.on('failed', (job, err) => {
  console.error(`❌ Job ${job.id} failed:`, err.message);
});

emailWorker.on('error', (err) => {
  console.error('📧 Email worker error:', err);
});

// Graceful shutdown
process.on('SIGINT', async () => {
  console.log('🛑 Shutting down notification worker...');
  await emailWorker.close();
  await connection.quit();
  process.exit(0);
});

process.on('SIGTERM', async () => {
  console.log('🛑 Shutting down notification worker...');
  await emailWorker.close();
  await connection.quit();
  process.exit(0);
});

console.log('✅ Notification worker started successfully');