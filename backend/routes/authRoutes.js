const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const User = require('../models/User');
const Verification = require('../models/Verification');
const auth = require('../middleware/auth');
const { sendVerificationEmail } = require('../config/email');
const { sendOTP, verifyOTP } = require('../utils/sendOTP');

// JWT Configuration
const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET || 'your_jwt_secret', {
    expiresIn: '30d'
  });
};

// Email regex for validation
const isValidEmail = (email) => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
};

// Phone regex for validation (supports international formats)
const isValidPhone = (phone) => {
  const phoneRegex = /^\+?[\d\s-]{10,}$/;
  return phoneRegex.test(phone.replace(/\s/g, ''));
};

// ==========================================
// STEP 1: SIGNUP - Create Account (Email)
// ==========================================

// @route   POST /api/auth/signup
// @desc    Start signup process - create account with email
// @access  Public
router.post('/signup', async (req, res) => {
  try {
    const { name, email, password } = req.body;

    // Validation
    if (!name || !email || !password) {
      return res.status(400).json({ 
        success: false,
        message: 'Please provide name, email, and password' 
      });
    }

    if (!isValidEmail(email)) {
      return res.status(400).json({ 
        success: false,
        message: 'Please provide a valid email address' 
      });
    }

    if (password.length < 6) {
      return res.status(400).json({ 
        success: false,
        message: 'Password must be at least 6 characters' 
      });
    }

    // Check if user already exists
    const existingUser = await User.findOne({ email: email.toLowerCase() });
    if (existingUser) {
      // Check if already fully verified
      if (existingUser.verificationStatus?.signupStep === 'completed') {
        return res.status(400).json({ 
          success: false,
          message: 'An account with this email already exists' 
        });
      }
      // If not fully verified, delete and recreate
      await User.deleteOne({ _id: existingUser._id });
      await Verification.deleteMany({ userId: existingUser._id });
    }

    // Generate email verification token
    const emailToken = crypto.randomBytes(32).toString('hex');
    const verificationTokenExpires = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours

    // Create user (unverified initially)
    const user = await User.create({
      name,
      email: email.toLowerCase(),
      phone: '', // Will be added in step 2
      password,
      verificationStatus: {
        emailVerified: false,
        phoneVerified: false,
        signupStep: 'email_pending'
      },
      verificationToken,
      verificationTokenExpires
    });

    // Create verification record
    await Verification.create({
      userId: user._id,
      email: email.toLowerCase(),
      phone: '',
      emailToken,
      emailVerified: false,
      phoneVerified: false,
      signupStep: 'email_pending'
    });

    // Send verification email
    await sendVerificationEmail(email, name, emailToken);

    res.status(201).json({
      success: true,
      message: 'Verification email sent. Please check your inbox.',
      data: {
        userId: user._id,
        step: 'email_verification',
        email: email.toLowerCase()
      }
    });
  } catch (error) {
    console.error('Signup error:', error);
    res.status(500).json({ 
      success: false,
      message: 'Server error during signup' 
    });
  }
});

// ==========================================
// STEP 2: VERIFY EMAIL
// @route   GET /api/auth/verify-email/:token
// @desc    Verify email address
// @access  Public
// ==========================================
router.get('/verify-email/:token', async (req, res) => {
  try {
    const { token } = req.params;

    const user = await User.findOne({ 
      verificationToken: token,
      verificationTokenExpires: { $gt: new Date() }
    });

    if (!user) {
      return res.status(400).json({
        success: false,
        message: 'Invalid or expired verification token'
      });
    }

    // Update user verification status
    user.verificationStatus.emailVerified = true;
    user.verificationStatus.signupStep = 'phone_pending';
    user.verificationToken = null;
    user.verificationTokenExpires = null;
    await user.save();

    // Update verification record
    await Verification.findOneAndUpdate(
      { userId: user._id },
      { 
        emailVerified: true,
        signupStep: 'phone_pending'
      }
    );

    res.json({
      success: true,
      message: 'Email verified successfully! Please complete phone verification.',
      data: {
        userId: user._id,
        email: user.email,
        step: 'phone_verification'
      }
    });
  } catch (error) {
    console.error('Email verification error:', error);
    res.status(500).json({ 
      success: false,
      message: 'Server error during email verification' 
    });
  }
});

// ==========================================
// STEP 3: RESEND EMAIL VERIFICATION
// @route   POST /api/auth/resend-email-verification
// @desc    Resend email verification link
// @access  Public
// ==========================================
router.post('/resend-email-verification', async (req, res) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({
        success: false,
        message: 'Email is required'
      });
    }

    const user = await User.findOne({ email: email.toLowerCase() });
    
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'No account found with this email'
      });
    }

    if (user.verificationStatus?.emailVerified) {
      return res.status(400).json({
        success: false,
        message: 'Email is already verified'
      });
    }

    // Generate new token
    const emailToken = crypto.randomBytes(32).toString('hex');
    const verificationTokenExpires = new Date(Date.now() + 24 * 60 * 60 * 1000);

    user.verificationToken = emailToken;
    user.verificationTokenExpires = verificationTokenExpires;
    await user.save();

    // Update verification record
    await Verification.findOneAndUpdate(
      { userId: user._id },
      { emailToken }
    );

    // Send new verification email
    await sendVerificationEmail(email, user.name, emailToken);

    res.json({
      success: true,
      message: 'Verification email sent again'
    });
  } catch (error) {
    console.error('Resend email verification error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// ==========================================
// STEP 4: ADD PHONE & SEND OTP
// @route   POST /api/auth/signup/add-phone
// @desc    Add phone number and send OTP
// @access  Public (requires email verification)
// ==========================================
router.post('/signup/add-phone', async (req, res) => {
  try {
    const { userId, phone } = req.body;

    if (!userId || !phone) {
      return res.status(400).json({
        success: false,
        message: 'User ID and phone number are required'
      });
    }

    if (!isValidPhone(phone)) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid phone number'
      });
    }

    // Find user
    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    // Check if email is verified
    if (!user.verificationStatus?.emailVerified) {
      return res.status(400).json({
        success: false,
        message: 'Please verify your email first'
      });
    }

    // Check if phone already exists
    const existingPhoneUser = await User.findOne({ phone });
    if (existingPhoneUser && existingPhoneUser._id.toString() !== userId) {
      return res.status(400).json({
        success: false,
        message: 'This phone number is already in use'
      });
    }

    // Update user's phone
    user.phone = phone;
    await user.save();

    // Update verification record
    await Verification.findOneAndUpdate(
      { userId },
      { 
        phone,
        signupStep: 'phone_pending'
      }
    );

    // Send OTP
    const otpResult = await sendOTP(phone);

    res.json({
      success: true,
      message: otpResult.message,
      data: {
        userId: user._id,
        step: 'phone_otp',
        phone: phone.replace(/(\d{4})\d+(\d{4})/, '$1****$2') // Mask phone
      }
    });
  } catch (error) {
    console.error('Add phone error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// ==========================================
// STEP 5: VERIFY PHONE OTP
// @route   POST /api/auth/signup/verify-phone
// @desc    Verify phone with OTP
// @access  Public
// ==========================================
router.post('/signup/verify-phone', async (req, res) => {
  try {
    const { userId, otp } = req.body;

    if (!userId || !otp) {
      return res.status(400).json({
        success: false,
        message: 'User ID and OTP are required'
      });
    }

    // Find user
    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    // Verify OTP
    const otpResult = await verifyOTP(user.phone, otp);

    if (!otpResult.success) {
      return res.status(400).json(otpResult);
    }

    // Update user verification status
    user.verificationStatus.phoneVerified = true;
    user.verificationStatus.signupStep = 'completed';
    await user.save();

    // Update verification record
    await Verification.findOneAndUpdate(
      { userId },
      { 
        phoneVerified: true,
        signupStep: 'completed'
      }
    );

    // Generate token
    const token = generateToken(user._id);

    res.json({
      success: true,
      message: 'Account created successfully!',
      data: {
        user: {
          _id: user._id,
          name: user.name,
          email: user.email,
          phone: user.phone,
          role: user.role,
          isAdmin: user.isAdmin,
          verificationStatus: user.verificationStatus
        },
        token
      }
    });
  } catch (error) {
    console.error('Verify phone error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// ==========================================
// STEP 6: RESEND PHONE OTP
// @route   POST /api/auth/resend-phone-otp
// @desc    Resend OTP to phone
// @access  Public
// ==========================================
router.post('/resend-phone-otp', async (req, res) => {
  try {
    const { userId } = req.body;

    if (!userId) {
      return res.status(400).json({
        success: false,
        message: 'User ID is required'
      });
    }

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    if (!user.phone) {
      return res.status(400).json({
        success: false,
        message: 'No phone number found'
      });
    }

    const otpResult = await sendOTP(user.phone);

    res.json({
      success: otpResult.success,
      message: otpResult.message
    });
  } catch (error) {
    console.error('Resend OTP error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// ==========================================
// LOGIN
// @route   POST /api/auth/login
// @desc    Authenticate user & get token
// @access  Public
// ==========================================
router.post('/login', async (req, res) => {
  try {
    const { email, phone, password } = req.body;

    // Validate input
    if (!password) {
      return res.status(400).json({
        success: false,
        message: 'Password is required'
      });
    }

    if (!email && !phone) {
      return res.status(400).json({
        success: false,
        message: 'Email or phone number is required'
      });
    }

    // Find user by email or phone
    const user = await User.findOne({
      $or: [
        { email: (email || phone)?.toLowerCase() },
        { phone: phone || email }
      ]
    });

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials'
      });
    }

    // Check password
    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials'
      });
    }

    // Check if account is active
    if (!user.isActive) {
      return res.status(401).json({
        success: false,
        message: 'Account is deactivated'
      });
    }

    // Check verification status
    const verificationStatus = user.verificationStatus;
    if (verificationStatus?.signupStep !== 'completed') {
      return res.status(401).json({
        success: false,
        message: 'Please complete the verification process',
        data: {
          requiresVerification: true,
          step: verificationStatus?.signupStep || 'email_pending',
          userId: user._id
        }
      });
    }

    // Generate token
    const token = generateToken(user._id);

    res.json({
      success: true,
      message: 'Login successful',
      data: {
        user: {
          _id: user._id,
          name: user.name,
          email: user.email,
          phone: user.phone,
          role: user.role,
          isAdmin: user.isAdmin,
          profileImage: user.profileImage,
          graduationYear: user.graduationYear,
          department: user.department,
          currentPosition: user.currentPosition,
          company: user.company
        },
        token
      }
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// ==========================================
// GET CURRENT USER
// @route   GET /api/auth/me
// @desc    Get current user
// @access  Private
// ==========================================
router.get('/me', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select('-password');
    res.json({
      success: true,
      data: user
    });
  } catch (error) {
    console.error('Get user error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// ==========================================
// LOGOUT
// @route   POST /api/auth/logout
// @desc    Logout user
// @access  Private
// ==========================================
router.post('/logout', auth, async (req, res) => {
  res.json({
    success: true,
    message: 'Logged out successfully'
  });
});

// ==========================================
// CHECK VERIFICATION STATUS
// @route   GET /api/auth/verification-status/:userId
// @desc    Check user's verification status
// @access  Public
// ==========================================
router.get('/verification-status/:userId', async (req, res) => {
  try {
    const { userId } = req.params;

    const user = await User.findById(userId).select('verificationStatus email phone name');
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    res.json({
      success: true,
      data: {
        userId: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone ? user.phone.replace(/(\d{4})\d+(\d{4})/, '$1****$2') : null,
        verificationStatus: user.verificationStatus
      }
    });
  } catch (error) {
    console.error('Check verification status error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

module.exports = router;
