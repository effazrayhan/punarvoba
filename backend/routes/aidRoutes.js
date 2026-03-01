const express = require('express');
const router = express.Router();
const AidApplication = require('../models/AidApplication');
const auth = require('../middleware/auth');

// @route   POST /api/aid/apply
// @desc    Apply for financial aid
// @access  Private
router.post('/apply', auth, async (req, res) => {
  try {
    const { grantType, amount, description, documents } = req.body;

    const application = new AidApplication({
      user: req.user._id,
      grantType,
      amount,
      description,
      documents: documents || []
    });

    const savedApplication = await application.save();
    res.status(201).json(savedApplication);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @route   GET /api/aid/applications
// @desc    Get all applications (admin sees all, users see their own)
// @access  Private
router.get('/applications', auth, async (req, res) => {
  try {
    let applications;
    
    if (req.user.isAdmin) {
      // Admin sees all applications
      applications = await AidApplication.find()
        .populate('user', 'name email phone')
        .populate('reviewedBy', 'name')
        .sort({ createdAt: -1 });
    } else {
      // Regular users see only their applications
      applications = await AidApplication.find({ user: req.user._id })
        .populate('reviewedBy', 'name')
        .sort({ createdAt: -1 });
    }
    
    res.json(applications);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @route   GET /api/aid/applications/:id
// @desc    Get application by ID
// @access  Private
router.get('/applications/:id', auth, async (req, res) => {
  try {
    const application = await AidApplication.findById(req.params.id)
      .populate('user', 'name email phone profileImage')
      .populate('reviewedBy', 'name');
    
    if (!application) {
      return res.status(404).json({ message: 'Application not found' });
    }
    
    // Check if user owns the application or is admin
    if (application.user._id.toString() !== req.user._id.toString() && !req.user.isAdmin) {
      return res.status(403).json({ message: 'Not authorized to view this application' });
    }
    
    res.json(application);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @route   PATCH /api/aid/applications/:id
// @desc    Update application status (admin only)
// @access  Private/Admin
router.patch('/applications/:id', auth, async (req, res) => {
  try {
    if (!req.user.isAdmin) {
      return res.status(403).json({ message: 'Only admins can update applications' });
    }

    const { status, reviewNotes } = req.body;

    const application = await AidApplication.findById(req.params.id);

    if (!application) {
      return res.status(404).json({ message: 'Application not found' });
    }

    application.status = status || application.status;
    application.reviewNotes = reviewNotes || application.reviewNotes;
    application.reviewedBy = req.user._id;
    application.reviewDate = Date.now();

    const updatedApplication = await application.save();
    res.json(updatedApplication);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
