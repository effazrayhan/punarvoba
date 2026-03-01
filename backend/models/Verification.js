const mongoose = require('mongoose');

const verificationSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  email: {
    type: String,
    required: true
  },
  phone: {
    type: String,
    required: true
  },
  emailToken: {
    type: String,
    default: null
  },
  emailVerified: {
    type: Boolean,
    default: false
  },
  phoneOTP: {
    type: String,
    default: null
  },
  phoneOTPExpires: {
    type: Date,
    default: null
  },
  phoneVerified: {
    type: Boolean,
    default: false
  },
  signupStep: {
    type: String,
    enum: ['email_pending', 'phone_pending', 'completed'],
    default: 'email_pending'
  }
}, {
  timestamps: true
});

// Index for faster queries
verificationSchema.index({ userId: 1 });
verificationSchema.index({ email: 1 });
verificationSchema.index({ phone: 1 });
verificationSchema.index({ emailToken: 1 });

module.exports = mongoose.model('Verification', verificationSchema);
