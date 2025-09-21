// services/notification-service/utils/emailService.js
import nodemailer from "nodemailer";

// Create email transporter
const createTransporter = () => {
  const config = {
    host: process.env.SMTP_HOST || 'localhost',
    port: process.env.SMTP_PORT || 587,
    secure: process.env.SMTP_SECURE === 'true',
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS
    }
  };

  // For development, use Ethereal Email or console logging
  if (process.env.NODE_ENV === 'development' && !process.env.SMTP_HOST) {
    return nodemailer.createTransporter({
      streamTransport: true,
      newline: 'unix',
      buffer: true
    });
  }

  return nodemailer.createTransporter(config);
};

const transporter = createTransporter();

// Verify transporter configuration
transporter.verify((error, success) => {
  if (error) {
    console.error('❌ Email transporter configuration error:', error);
  } else {
    console.log('✅ Email transporter is ready');
  }
});

export const sendEmail = async ({ to, subject, html, text, attachments = [] }) => {
  try {
    const mailOptions = {
      from: process.env.FROM_EMAIL || 'noreply@recruiterai.com',
      to,
      subject,
      html,
      text: text || html.replace(/<[^>]*>/g, ''), // Strip HTML for text version
      attachments
    };

    // In development, log email instead of sending
    if (process.env.NODE_ENV === 'development' && !process.env.SMTP_HOST) {
      console.log('📧 [DEV] Email would be sent:', {
        to: mailOptions.to,
        subject: mailOptions.subject,
        html: mailOptions.html.substring(0, 200) + '...'
      });
      return { messageId: 'dev-' + Date.now() };
    }

    const info = await transporter.sendMail(mailOptions);
    console.log('✅ Email sent successfully:', info.messageId);
    return info;
  } catch (error) {
    console.error('❌ Failed to send email:', error);
    throw error;
  }
};

// Email templates
export const emailTemplates = {
  invite: (data) => ({
    subject: `You're invited to join ${data.companyName} on RecruiterAI`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #333;">You're Invited!</h2>
        <p>Hello ${data.name || ''},</p>
        <p>You've been invited to join <strong>${data.companyName}</strong> as a ${data.role} on RecruiterAI.</p>
        <div style="margin: 30px 0;">
          <a href="${data.inviteUrl}" 
             style="background: #007bff; color: white; padding: 12px 24px; text-decoration: none; border-radius: 5px; display: inline-block;">
            Accept Invitation
          </a>
        </div>
        <p>This invitation will expire in 7 days.</p>
        <p>If you have any questions, please contact the team at ${data.companyName}.</p>
        <hr style="margin: 30px 0; border: none; border-top: 1px solid #eee;">
        <p style="color: #666; font-size: 12px;">
          This email was sent by RecruiterAI. If you didn't expect this invitation, you can safely ignore this email.
        </p>
      </div>
    `
  }),

  applicationReceived: (data) => ({
    subject: `New application for ${data.jobTitle}`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #333;">New Job Application</h2>
        <p>A new application has been received for the position:</p>
        <div style="background: #f8f9fa; padding: 20px; border-radius: 5px; margin: 20px 0;">
          <h3 style="margin: 0 0 10px 0; color: #007bff;">${data.jobTitle}</h3>
          <p><strong>Candidate:</strong> ${data.candidateName}</p>
          <p><strong>Email:</strong> ${data.candidateEmail}</p>
          ${data.candidatePhone ? `<p><strong>Phone:</strong> ${data.candidatePhone}</p>` : ''}
          ${data.resumeUrl ? `<p><strong>Resume:</strong> <a href="${data.resumeUrl}">View Resume</a></p>` : ''}
        </div>
        ${data.coverLetter ? `
          <div style="background: #f8f9fa; padding: 20px; border-radius: 5px; margin: 20px 0;">
            <h4 style="margin: 0 0 10px 0;">Cover Letter:</h4>
            <p style="white-space: pre-wrap;">${data.coverLetter}</p>
          </div>
        ` : ''}
        <div style="margin: 30px 0;">
          <a href="${data.applicationUrl}" 
             style="background: #28a745; color: white; padding: 12px 24px; text-decoration: none; border-radius: 5px; display: inline-block;">
            Review Application
          </a>
        </div>
      </div>
    `
  }),

  applicationStatusUpdate: (data) => ({
    subject: `Application Update: ${data.jobTitle}`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #333;">Application Status Update</h2>
        <p>Dear ${data.candidateName},</p>
        <p>We have an update regarding your application for the position of <strong>${data.jobTitle}</strong>.</p>
        <div style="background: #f8f9fa; padding: 20px; border-radius: 5px; margin: 20px 0;">
          <p><strong>Status:</strong> <span style="color: #007bff;">${data.status}</span></p>
          ${data.notes ? `<p><strong>Notes:</strong> ${data.notes}</p>` : ''}
        </div>
        <p>Thank you for your interest in joining our team.</p>
        <p>Best regards,<br>${data.companyName}</p>
      </div>
    `
  }),

  welcomeEmail: (data) => ({
    subject: `Welcome to ${data.companyName} - Your RecruiterAI account is ready!`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #333;">Welcome to RecruiterAI!</h2>
        <p>Hello ${data.name},</p>
        <p>Your account has been successfully created for <strong>${data.companyName}</strong>.</p>
        <div style="background: #f8f9fa; padding: 20px; border-radius: 5px; margin: 20px 0;">
          <p><strong>Company:</strong> ${data.companyName}</p>
          <p><strong>Plan:</strong> ${data.plan}</p>
          <p><strong>Your Role:</strong> ${data.role}</p>
        </div>
        <div style="margin: 30px 0;">
          <a href="${data.loginUrl}" 
             style="background: #007bff; color: white; padding: 12px 24px; text-decoration: none; border-radius: 5px; display: inline-block;">
            Access Your Dashboard
          </a>
        </div>
        <p>If you have any questions, please don't hesitate to contact our support team.</p>
        <p>Best regards,<br>The RecruiterAI Team</p>
      </div>
    `
  })
};