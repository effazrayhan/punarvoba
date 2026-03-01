const mongoose = require('mongoose');

const financialRequestSchema = new mongoose.Schema({
  requester: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  category: {
    type: String,
    required: true,
    enum: ['Education', 'Emergency', 'Career', 'Research', 'Other']
  },
  amount: {
    type: Number,
    required: true,
    min: 0
  },
  reason: {
    type: String,
    required: true
  },
  proofDocs: [{
    type: String
  }],
  status: {
    type: String,
    enum: ['Pending', 'Approved', 'Funded'],
    default: 'Pending'
  },
  reviewedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  reviewNotes: {
    type: String
  },
  reviewDate: {
    type: Date
  }
}, {
  timestamps: true
});

module.exports = mongoose.model('FinancialRequest', financialRequestSchema);
