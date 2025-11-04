const nodemailer = require('nodemailer');

// Create transporter with Gmail SMTP
const transporter = nodemailer.createTransport({
  host: 'smtp.gmail.com',
  port: 587,
  secure: false, // true for 465, false for other ports
  auth: {
    user: process.env.SMTP_USER || 'shariquefaizan2001@gmail.com',
    pass: process.env.SMTP_PASSWORD || 'cixw fcye mloi sjjj',
  },
});

// Verify transporter configuration
transporter.verify((error, success) => {
  if (error) {
    console.error('❌ SMTP Connection Error:', error.message);
  } else {
    console.log('✅ SMTP Server is ready to send emails');
  }
});

/**
 * Send email notification
 * @param {Object} options - Email options
 * @param {string} options.to - Recipient email
 * @param {string} options.subject - Email subject
 * @param {string} options.html - HTML content
 * @param {string} options.text - Plain text content (optional)
 */
async function sendEmail({ to, subject, html, text }) {
  try {
    const info = await transporter.sendMail({
      from: `"HSSE System" <${process.env.SMTP_USER || 'shariquefaizan2001@gmail.com'}>`,
      to,
      subject,
      text: text || '',
      html,
    });

    console.log('📧 Email sent:', info.messageId);
    return { success: true, messageId: info.messageId };
  } catch (error) {
    console.error('❌ Email sending failed:', error.message);
    return { success: false, error: error.message };
  }
}

/**
 * Send document upload notification
 */
async function sendDocumentUploadNotification({ userEmail, userName, documentTitle, category }) {
  const html = `
    <!DOCTYPE html>
    <html>
      <head>
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background: #1890ff; color: white; padding: 20px; text-align: center; border-radius: 5px 5px 0 0; }
          .content { background: #f5f5f5; padding: 30px; border-radius: 0 0 5px 5px; }
          .info-box { background: white; padding: 15px; margin: 15px 0; border-left: 4px solid #1890ff; }
          .footer { text-align: center; margin-top: 20px; color: #666; font-size: 12px; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>📄 New Document Uploaded</h1>
          </div>
          <div class="content">
            <p>Hello <strong>${userName}</strong>,</p>
            <p>Your document has been successfully uploaded to the HSSE Compliance System.</p>
            
            <div class="info-box">
              <p><strong>Document Title:</strong> ${documentTitle}</p>
              <p><strong>Category:</strong> ${category}</p>
              <p><strong>Status:</strong> Uploaded</p>
              <p><strong>Date:</strong> ${new Date().toLocaleString()}</p>
            </div>
            
            <p>You can view and manage your documents in the system dashboard.</p>
            <p>Thank you for using HSSE Compliance System!</p>
          </div>
          <div class="footer">
            <p>HSSE Compliance System © ${new Date().getFullYear()}</p>
            <p>This is an automated message, please do not reply.</p>
          </div>
        </div>
      </body>
    </html>
  `;

  return sendEmail({
    to: userEmail,
    subject: `Document Uploaded: ${documentTitle}`,
    html,
  });
}

/**
 * Send document status change notification
 */
async function sendDocumentStatusNotification({ userEmail, userName, documentTitle, oldStatus, newStatus }) {
  const statusColors = {
    'Uploaded': '#1890ff',
    'Pending Review': '#faad14',
    'Action Required': '#ff4d4f',
    'Approved': '#52c41a',
  };

  const html = `
    <!DOCTYPE html>
    <html>
      <head>
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background: ${statusColors[newStatus] || '#1890ff'}; color: white; padding: 20px; text-align: center; border-radius: 5px 5px 0 0; }
          .content { background: #f5f5f5; padding: 30px; border-radius: 0 0 5px 5px; }
          .info-box { background: white; padding: 15px; margin: 15px 0; border-left: 4px solid ${statusColors[newStatus] || '#1890ff'}; }
          .status-badge { display: inline-block; padding: 5px 15px; border-radius: 15px; font-weight: bold; }
          .footer { text-align: center; margin-top: 20px; color: #666; font-size: 12px; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>🔔 Document Status Updated</h1>
          </div>
          <div class="content">
            <p>Hello <strong>${userName}</strong>,</p>
            <p>The status of your document has been updated.</p>
            
            <div class="info-box">
              <p><strong>Document:</strong> ${documentTitle}</p>
              <p><strong>Previous Status:</strong> <span class="status-badge" style="background: ${statusColors[oldStatus] || '#ccc'}; color: white;">${oldStatus}</span></p>
              <p><strong>New Status:</strong> <span class="status-badge" style="background: ${statusColors[newStatus] || '#1890ff'}; color: white;">${newStatus}</span></p>
              <p><strong>Updated:</strong> ${new Date().toLocaleString()}</p>
            </div>
            
            ${newStatus === 'Action Required' ? '<p style="color: #ff4d4f; font-weight: bold;">⚠️ Action Required: Please review and take necessary action on this document.</p>' : ''}
            ${newStatus === 'Approved' ? '<p style="color: #52c41a; font-weight: bold;">✅ Congratulations! Your document has been approved.</p>' : ''}
            
            <p>Log in to the system to view details and take action if needed.</p>
          </div>
          <div class="footer">
            <p>HSSE Compliance System © ${new Date().getFullYear()}</p>
            <p>This is an automated message, please do not reply.</p>
          </div>
        </div>
      </body>
    </html>
  `;

  return sendEmail({
    to: userEmail,
    subject: `Document Status Updated: ${documentTitle} - ${newStatus}`,
    html,
  });
}

/**
 * Send welcome email to new user
 */
async function sendWelcomeEmail({ userEmail, userName, role, tempPassword }) {
  const html = `
    <!DOCTYPE html>
    <html>
      <head>
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background: #52c41a; color: white; padding: 20px; text-align: center; border-radius: 5px 5px 0 0; }
          .content { background: #f5f5f5; padding: 30px; border-radius: 0 0 5px 5px; }
          .info-box { background: white; padding: 15px; margin: 15px 0; border-left: 4px solid #52c41a; }
          .credentials { background: #fffbe6; border: 1px solid #faad14; padding: 15px; margin: 15px 0; border-radius: 5px; }
          .footer { text-align: center; margin-top: 20px; color: #666; font-size: 12px; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>🎉 Welcome to HSSE Compliance System</h1>
          </div>
          <div class="content">
            <p>Hello <strong>${userName}</strong>,</p>
            <p>Your account has been created successfully! Welcome to the HSSE Compliance System.</p>
            
            <div class="info-box">
              <p><strong>Name:</strong> ${userName}</p>
              <p><strong>Email:</strong> ${userEmail}</p>
              <p><strong>Role:</strong> ${role}</p>
            </div>
            
            <div class="credentials">
              <p><strong>🔐 Your Login Credentials:</strong></p>
              <p><strong>Email:</strong> ${userEmail}</p>
              ${tempPassword ? `<p><strong>Temporary Password:</strong> ${tempPassword}</p>` : '<p><strong>Password:</strong> As set during registration</p>'}
              ${tempPassword ? '<p style="color: #ff4d4f;">⚠️ Please change your password after first login for security.</p>' : ''}
            </div>
            
            <p>You can now log in and start using the system to manage HSSE documents and compliance.</p>
            <p>If you have any questions, please contact your administrator.</p>
          </div>
          <div class="footer">
            <p>HSSE Compliance System © ${new Date().getFullYear()}</p>
            <p>This is an automated message, please do not reply.</p>
          </div>
        </div>
      </body>
    </html>
  `;

  return sendEmail({
    to: userEmail,
    subject: 'Welcome to HSSE Compliance System',
    html,
  });
}

/**
 * Send document deletion notification
 */
async function sendDocumentDeletedNotification({ userEmail, userName, documentTitle }) {
  const html = `
    <!DOCTYPE html>
    <html>
      <head>
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background: #ff4d4f; color: white; padding: 20px; text-align: center; border-radius: 5px 5px 0 0; }
          .content { background: #f5f5f5; padding: 30px; border-radius: 0 0 5px 5px; }
          .info-box { background: white; padding: 15px; margin: 15px 0; border-left: 4px solid #ff4d4f; }
          .footer { text-align: center; margin-top: 20px; color: #666; font-size: 12px; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>🗑️ Document Deleted</h1>
          </div>
          <div class="content">
            <p>Hello <strong>${userName}</strong>,</p>
            <p>A document has been deleted from the system.</p>
            
            <div class="info-box">
              <p><strong>Document Title:</strong> ${documentTitle}</p>
              <p><strong>Deleted On:</strong> ${new Date().toLocaleString()}</p>
            </div>
            
            <p>This document has been permanently removed from the system.</p>
            <p>If this was done in error, please contact your administrator immediately.</p>
          </div>
          <div class="footer">
            <p>HSSE Compliance System © ${new Date().getFullYear()}</p>
            <p>This is an automated message, please do not reply.</p>
          </div>
        </div>
      </body>
    </html>
  `;

  return sendEmail({
    to: userEmail,
    subject: `Document Deleted: ${documentTitle}`,
    html,
  });
}

/**
 * Send employee invitation email
 */
async function sendInvitationEmail({ email, inviteLink, invitedBy }) {
  const html = `
    <!DOCTYPE html>
    <html>
      <head>
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background: #1890ff; color: white; padding: 20px; text-align: center; border-radius: 5px 5px 0 0; }
          .content { background: #f5f5f5; padding: 30px; border-radius: 0 0 5px 5px; }
          .info-box { background: white; padding: 20px; margin: 15px 0; border-left: 4px solid #1890ff; text-align: center; }
          .button { display: inline-block; padding: 12px 30px; background: #1890ff; color: white; text-decoration: none; border-radius: 5px; font-weight: bold; margin: 20px 0; }
          .footer { text-align: center; margin-top: 20px; color: #666; font-size: 12px; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>✉️ You're Invited!</h1>
          </div>
          <div class="content">
            <p>Hello,</p>
            <p><strong>${invitedBy}</strong> has invited you to join the <strong>HSSE Compliance System</strong>.</p>
            
            <div class="info-box">
              <p style="font-size: 16px; margin-bottom: 20px;">Click the button below to create your account and get started:</p>
              <a href="${inviteLink}" class="button">Accept Invitation</a>
              <p style="margin-top: 20px; font-size: 14px; color: #666;">This invitation will expire in 7 days.</p>
            </div>
            
            <p>If the button doesn't work, copy and paste this link into your browser:</p>
            <p style="word-break: break-all; color: #1890ff;">${inviteLink}</p>
            
            <p style="margin-top: 30px;">Welcome to our team!</p>
          </div>
          <div class="footer">
            <p>HSSE Compliance System © ${new Date().getFullYear()}</p>
            <p>This is an automated message, please do not reply.</p>
          </div>
        </div>
      </body>
    </html>
  `;

  return sendEmail({
    to: email,
    subject: 'You\'re Invited to Join HSSE Compliance System',
    html,
  });
}

module.exports = {
  sendEmail,
  sendDocumentUploadNotification,
  sendDocumentStatusNotification,
  sendWelcomeEmail,
  sendDocumentDeletedNotification,
  sendInvitationEmail,
};
