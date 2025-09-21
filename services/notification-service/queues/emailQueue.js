// services/notification-service/queues/emailQueue.js
import { Queue } from "bullmq";
import Redis from "ioredis";

// Redis connection
export const connection = new Redis({
  host: process.env.REDIS_HOST || 'redis',
  port: process.env.REDIS_PORT || 6379,
  password: process.env.REDIS_PASSWORD,
  maxRetriesPerRequest: 3,
  retryDelayOnFailover: 100,
  lazyConnect: true
});

// Email queue
export const emailQueue = new Queue('email-queue', {
  connection,
  defaultJobOptions: {
    removeOnComplete: 100,
    removeOnFail: 50,
    attempts: 3,
    backoff: {
      type: 'exponential',
      delay: 2000,
    },
  },
});

// Queue event handlers
emailQueue.on('error', (error) => {
  console.error('📧 Email queue error:', error);
});

emailQueue.on('waiting', (jobId) => {
  console.log(`📧 Email job ${jobId} is waiting`);
});

emailQueue.on('active', (job) => {
  console.log(`📧 Email job ${job.id} is now active`);
});

emailQueue.on('completed', (job) => {
  console.log(`✅ Email job ${job.id} completed`);
});

emailQueue.on('failed', (job, err) => {
  console.error(`❌ Email job ${job.id} failed:`, err.message);
});

console.log('📧 Email queue initialized');