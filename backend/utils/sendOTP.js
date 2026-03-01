const crypto = require('crypto');

// Store for OTP storage (in-memory for demonstration)
// In production, use Redis or database
const otpStore = new Map();

// OTP configuration
const OTP_LENGTH = 6;
const OTP_EXPIRY_MINUTES = 10;
const MAX_OTP_ATTEMPTS = 3;
const OTP_COOLDOWN_MINUTES = 15;

/**
 * Generate a random OTP
 */
const generateOTP = () => {
  return crypto.randomInt(100000, 999999).toString();
};

/**
 * Mock sendOTP function - simulates sending OTP via SMS
 * In production, integrate with Twilio, Nexmo, or other SMS providers
 */
const sendOTP = async (phoneNumber) => {
  try {
    // Normalize phone number
    const normalizedPhone = phoneNumber.replace(/\D/g, '');
    
    // Check if there's a recent OTP request (rate limiting)
    const existingOTP = otpStore.get(normalizedPhone);
    if (existingOTP && existingOTP.lastAttempt) {
      const timeSinceLastAttempt = (Date.now() - existingOTP.lastAttempt) / 1000 / 60;
      if (timeSinceLastAttempt < 1) {
        return {
          success: false,
          message: 'Please wait before requesting another OTP'
        };
      }
    }

    // Check if too many attempts
    const attempts = existingOTP?.attempts || 0;
    if (attempts >= MAX_OTP_ATTEMPTS) {
      const cooldownEnd = existingOTP?.cooldownEnd;
      if (cooldownEnd && Date.now() < cooldownEnd) {
        const remainingMinutes = Math.ceil((cooldownEnd - Date.now()) / 1000 / 60);
        return {
          success: false,
          message: `Too many attempts. Please try again in ${remainingMinutes} minutes`
        };
      }
    }

    // Generate new OTP
    const otp = generateOTP();
    const expiresAt = new Date(Date.now() + OTP_EXPIRY_MINUTES * 60 * 1000);

    // Store OTP
    otpStore.set(normalizedPhone, {
      otp,
      expiresAt,
      attempts: 0,
      lastAttempt: Date.now(),
      cooldownEnd: null
    });

    // In production, integrate with actual SMS service
    // For now, log the OTP (in development) or send via SMS service
    console.log(`📱 OTP for ${phoneNumber}: ${otp}`);
    console.log(`   (This is a mock - in production, SMS would be sent)`);

    // Simulate SMS sending delay
    await new Promise(resolve => setTimeout(resolve, 500));

    return {
      success: true,
      message: `OTP sent successfully to ${maskPhone(phoneNumber)}`,
      // In development, return OTP for testing
      devOTP: process.env.NODE_ENV === 'development' ? otp : undefined
    };
  } catch (error) {
    console.error('Error sending OTP:', error);
    return {
      success: false,
      message: 'Failed to send OTP. Please try again.'
    };
  }
};

/**
 * Verify OTP
 */
const verifyOTP = async (phoneNumber, otp) => {
  try {
    const normalizedPhone = phoneNumber.replace(/\D/g, '');
    const storedData = otpStore.get(normalizedPhone);

    if (!storedData) {
      return {
        success: false,
        message: 'No OTP found. Please request a new OTP.'
      };
    }

    // Check expiry
    if (new Date() > storedData.expiresAt) {
      otpStore.delete(normalizedPhone);
      return {
        success: false,
        message: 'OTP expired. Please request a new one.'
      };
    }

    // Check attempts
    if (storedData.attempts >= MAX_OTP_ATTEMPTS) {
      storedData.cooldownEnd = new Date(Date.now() + OTP_COOLDOWN_MINUTES * 60 * 1000);
      otpStore.set(normalizedPhone, storedData);
      return {
        success: false,
        message: 'Too many failed attempts. Please request a new OTP.'
      };
    }

    // Verify OTP
    if (storedData.otp !== otp) {
      storedData.attempts += 1;
      otpStore.set(normalizedPhone, storedData);
      const remainingAttempts = MAX_OTP_ATTEMPTS - storedData.attempts;
      return {
        success: false,
        message: `Invalid OTP. ${remainingAttempts} attempts remaining.`
      };
    }

    // Success - remove OTP
    otpStore.delete(normalizedPhone);
    return {
      success: true,
      message: 'Phone number verified successfully!'
    };
  } catch (error) {
    console.error('Error verifying OTP:', error);
    return {
      success: false,
      message: 'Failed to verify OTP. Please try again.'
    };
  }
};

/**
 * Resend OTP
 */
const resendOTP = async (phoneNumber) => {
  return sendOTP(phoneNumber);
};

/**
 * Mask phone number for display
 */
const maskPhone = (phone) => {
  if (!phone || phone.length < 4) return phone;
  return phone.slice(0, -4).replace(/./g, '*') + phone.slice(-4);
};

/**
 * Clean up expired OTPs (call periodically)
 */
const cleanupExpiredOTPs = () => {
  const now = new Date();
  for (const [phone, data] of otpStore.entries()) {
    if (now > data.expiresAt) {
      otpStore.delete(phone);
    }
  }
};

// Run cleanup every 5 minutes
setInterval(cleanupExpiredOTPs, 5 * 60 * 1000);

module.exports = {
  sendOTP,
  verifyOTP,
  resendOTP,
  maskPhone
};
