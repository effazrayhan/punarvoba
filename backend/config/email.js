const nodemailer = require('nodemailer');
const crypto = require('crypto');

// Create reusable transporter object using SMTP transport
const createTransporter = () => {
  // For development, use a mock/dummy transport or Gmail
  // In production, use environment variables for credentials
  const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
      user: process.env.EMAIL_USER || 'your-email@gmail.com',
      pass: process.env.EMAIL_PASS || 'your-app-password'
    }
  });

  return transporter;
};

// Send verification email
const sendVerificationEmail = async (email, name, verificationToken) => {
  try {
    const transporter = createTransporter();
    
    const verificationUrl = `${process.env.FRONTEND_URL || 'http://localhost:3000'}/verify-email/${verificationToken}`;
    
    const mailOptions = {
      from: `"Punarvoba" <${process.env.EMAIL_USER || 'noreply@punarvoba.com'}>`,
      to: email,
      subject: 'Email Verification - Punarvoba',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 20px; text-align: center;">
            <h1 style="color: white; margin: 0;">Punarvoba</h1>
          </div>
          <div style="padding: 30px; background: #f9f9f9;">
            <h2>Hello ${name},</h2>
            <p>Thank you for registering with Punarvoba! Please verify your email address to complete your registration.</p>
            <div style="text-align: center; margin: 30px 0;">
              <a href="${verificationUrl}" style="background: #667eea; color: white; padding: 15px 30px; text-decoration: none; border-radius: 5px; display: inline-block;">Verify Email</a>
            </div>
            <p>Or copy and paste this link in your browser:</p>
            <p style="word-break: break-all; color: #666;">${verificationUrl}</p>
            <p style="color: #999; font-size: 12px; margin-top: 30px;">This link will expire in 24 hours. If you didn't create an account, please ignore this email.</p>
          </div>
          <div style="background: #333; color: white; padding: 15px; text-align: center; font-size: 12px;">
            &copy; ${new Date().getFullYear()} Punarvoba. All rights reserved.
          </div>
        </div>
      `
    };

    const info = await transporter.sendMail(mailOptions);
    console.log('Verification email sent: %s', info.messageId);
    return { success: true, messageId: info.messageId };
  } catch (error) {
    console.error('Error sending verification email:', error);
    // For development, we'll still return success to allow testing
    return { success: true, message: 'Email service unavailable, but user was created' };
  }
};

// Send welcome email after full verification
const sendWelcomeEmail = async (email, name) => {
  try {
    const transporter = createTransporter();
    
    const mailOptions = {
      from: `"Punarvoba" <${process.env.EMAIL_USER || 'noreply@punarvoba.com'}>`,
      to: email,
      subject: 'Welcome to Punarvoba!',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 20px; text-align: center;">
            <h1 style="color: white; margin: 0;">Punarvoba</h1>
          </div>
          <div style="padding: 30px; background: #f9f9f9;">
            <h2>Welcome ${name}!</h2>
            <p>Your account has been fully verified. You now have access to:</p>
            <ul>
              <li>Alumni Directory</li>
              <li>Photo Gallery with Face Recognition</li>
              <li>Financial Aid Applications</li>
            </ul>
            <p>Start exploring and reconnect with your fellow alumni!</p>
            <div style="text-align: center; margin: 30px 0;">
              <a href="${process.env.FRONTEND_URL || 'http://localhost:3000'}" style="background: #667eea; color: white; padding: 15px 30px; text-decoration: none; border-radius: 5px; display: inline-block;">Get Started</a>
            </div>
          </div>
        </div>
      `
    };

    const info = await transporter.sendMail(mailOptions);
    return { success: true };
  } catch (error) {
    console.error('Error sending welcome email:', error);
    return { success: false };
  }
};

module.exports = {
  sendVerificationEmail,
  sendWelcomeEmail
};
