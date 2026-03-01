const express = require('express');
const router = express.Router();
const User = require('../models/User');
const auth = require('../middleware/auth');

// @route   GET /api/users
// @desc    Get all users
// @access  Private (authenticated users only)
router.get('/', auth, async (req, res) => {
  try {
    // Only include contact info (email, phone) for authenticated users
    const users = await User.find().select('-password -faceDescriptors').lean();
    
    // If user is authenticated, include contact info
    if (req.user) {
      users.forEach(user => {
        user.showContact = true;
      });
    } else {
      users.forEach(user => {
        user.email = undefined;
        user.phone = undefined;
        user.showContact = false;
      });
    }
    res.json(users);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @route   GET /api/users/:id
// @desc    Get user by ID
// @access  Private (authenticated users only)
router.get('/:id', auth, async (req, res) => {
  try {
    // Only include contact info for authenticated users
    const user = await User.findById(req.params.id).select('-password -faceDescriptors').lean();
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    
    // If user is authenticated, include contact info
    if (req.user) {
      user.showContact = true;
    } else {
      user.email = undefined;
      user.phone = undefined;
      user.showContact = false;
    }
    res.json(user);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @route   PUT /api/users/profile
// @desc    Update user profile
// @access  Private
router.put('/profile', auth, async (req, res) => {
  try {
    const { name, email, phone, graduationYear, department, currentPosition, company, profileImage } = req.body;

    const user = await User.findById(req.user._id);

    if (user) {
      user.name = name || user.name;
      user.email = email || user.email;
      user.phone = phone || user.phone;
      user.graduationYear = graduationYear || user.graduationYear;
      user.department = department || user.department;
      user.currentPosition = currentPosition || user.currentPosition;
      user.company = company || user.company;
      user.profileImage = profileImage || user.profileImage;

      const updatedUser = await user.save();
      res.json(updatedUser);
    } else {
      res.status(404).json({ message: 'User not found' });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @route   POST /api/users/face-descriptor
// @desc    Save user's face descriptor
// @access  Private
router.post('/face-descriptor', auth, async (req, res) => {
  try {
    const { faceDescriptor, profileImage } = req.body;

    if (!faceDescriptor || !Array.isArray(faceDescriptor)) {
      return res.status(400).json({ message: 'Valid face descriptor is required' });
    }

    const user = await User.findById(req.user._id);

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Update face descriptor and profile image
    user.faceDescriptors = [faceDescriptor];
    if (profileImage) {
      user.profileImage = profileImage;
    }

    await user.save();

    res.json({ 
      success: true, 
      message: 'Face descriptor saved successfully',
      hasFaceDescriptor: true
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @route   GET /api/users/:id/face-descriptor
// @desc    Get user's face descriptor (for photo matching)
// @access  Private (authenticated users only)
router.get('/:id/face-descriptor', auth, async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    if (!user.faceDescriptors || user.faceDescriptors.length === 0) {
      return res.status(404).json({ message: 'No face descriptor found for this user' });
    }

    res.json({
      userId: user._id,
      name: user.name,
      faceDescriptor: user.faceDescriptors[0],
      profileImage: user.profileImage
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @route   GET /api/users/me/face-status
// @desc    Check if user has face descriptor
// @access  Private
router.get('/me/face-status', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    res.json({
      hasFaceDescriptor: user.faceDescriptors && user.faceDescriptors.length > 0,
      profileImage: user.profileImage
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
