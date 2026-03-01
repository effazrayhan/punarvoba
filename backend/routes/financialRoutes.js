const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const FinancialRequest = require('../models/FinancialRequest');
const auth = require('../middleware/auth');

// Ensure uploads directory exists
const uploadDir = path.join(__dirname, '../uploads/financial');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, uploadDir);
  },
  filename: function (req, file, cb) {
    cb(null, Date.now() + '-' + Math.round(Math.random() * 1E9) + path.extname(file.originalname));
  }
});

const upload = multer({ 
  storage: storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB limit
  fileFilter: (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|pdf|doc|docx/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);
    if (extname && mimetype) {
      return cb(null, true);
    }
    cb(new Error('Only images and PDF files are allowed'));
  }
});

// @route   POST /api/financial/request
// @desc    Submit a financial help request
// @access  Private
router.post('/request', auth, upload.array('proofDocs', 5), async (req, res) => {
  try {
    const { category, amount, reason } = req.body;
    
    const proofDocs = req.files ? req.files.map(file => `/uploads/financial/${file.filename}`) : [];
    
    const request = new FinancialRequest({
      requester: req.user._id,
      category,
      amount: parseFloat(amount),
      reason,
      proofDocs
    });
    
    const savedRequest = await request.save();
    const populatedRequest = await FinancialRequest.findById(savedRequest._id)
      .populate('requester', 'name email phone');
    
    res.status(201).json(populatedRequest);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @route   GET /api/financial/requests
// @desc    Get all requests (admin sees all, users see their own)
// @access  Private
router.get('/requests', auth, async (req, res) => {
  try {
    let requests;
    
    // Check if user is admin or leader
    const isLeader = req.user.isAdmin || req.user.role === 'leader';
    
    if (isLeader) {
      // Admin/Leader sees all requests
      requests = await FinancialRequest.find()
        .populate('requester', 'name email phone profileImage graduationYear')
        .populate('reviewedBy', 'name')
        .sort({ createdAt: -1 });
    } else {
      // Regular users see only their requests
      requests = await FinancialRequest.find({ requester: req.user._id })
        .populate('reviewedBy', 'name')
        .sort({ createdAt: -1 });
    }
    
    res.json(requests);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @route   GET /api/financial/requests/:id
// @desc    Get request by ID
// @access  Private
router.get('/requests/:id', auth, async (req, res) => {
  try {
    const request = await FinancialRequest.findById(req.params.id)
      .populate('requester', 'name email phone profileImage')
      .populate('reviewedBy', 'name');
    
    if (!request) {
      return res.status(404).json({ message: 'Request not found' });
    }
    
    // Check if user owns the request or is admin/leader
    const isLeader = req.user.isAdmin || req.user.role === 'leader';
    if (request.requester._id.toString() !== req.user._id.toString() && !isLeader) {
      return res.status(403).json({ message: 'Not authorized to view this request' });
    }
    
    res.json(request);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @route   PATCH /api/financial/requests/:id/status
// @desc    Update request status (admin/leader only)
// @access  Private
router.patch('/requests/:id/status', auth, async (req, res) => {
  try {
    const isLeader = req.user.isAdmin || req.user.role === 'leader';
    if (!isLeader) {
      return res.status(403).json({ message: 'Only leaders can update requests' });
    }

    const { status, reviewNotes } = req.body;

    const request = await FinancialRequest.findById(req.params.id);

    if (!request) {
      return res.status(404).json({ message: 'Request not found' });
    }

    request.status = status || request.status;
    request.reviewNotes = reviewNotes || request.reviewNotes;
    request.reviewedBy = req.user._id;
    request.reviewDate = Date.now();

    const updatedRequest = await request.save();
    const populatedRequest = await FinancialRequest.findById(updatedRequest._id)
      .populate('requester', 'name email phone')
      .populate('reviewedBy', 'name');
    
    res.json(populatedRequest);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @route   GET /api/financial/info
// @desc    Get donation info
// @access  Public
router.get('/info', (req, res) => {
  // Static donation information
  res.json({
    bkash: {
      number: '017XXXXXXXX',
      type: 'Personal'
    },
    nagad: {
      number: '018XXXXXXXX',
      type: 'Personal'
    },
    bank: {
      name: 'XXXX Bank',
      accountNumber: 'XXXXXXXXXXXX',
      routingNumber: 'XXXXXX',
      branch: 'Main Branch'
    },
    note: 'All donations are tax deductible. Please keep your transaction ID for records.'
  });
});

module.exports = router;
