const express = require('express');
const router = express.Router();
const Photo = require('../models/Photo');
const User = require('../models/User');
const auth = require('../middleware/auth');
const multer = require('multer');
const path = require('path');

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, 'uploads/');
  },
  filename: function (req, file, cb) {
    cb(null, Date.now() + path.extname(file.originalname));
  }
});

const upload = multer({ storage: storage });

// @route   POST /api/photos
// @desc    Upload a photo
// @access  Private
router.post('/', auth, upload.single('image'), async (req, res) => {
  try {
    const { title, description, isPublic } = req.body;
    
    const photo = new Photo({
      user: req.user._id,
      imageUrl: req.file ? `/uploads/${req.file.filename}` : '',
      title,
      description,
      isPublic: isPublic === 'true'
    });

    const savedPhoto = await photo.save();
    res.status(201).json(savedPhoto);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @route   GET /api/photos
// @desc    Get all photos
// @access  Public
router.get('/', async (req, res) => {
  try {
    const photos = await Photo.find({ isPublic: true })
      .populate('user', 'name profileImage')
      .populate('tags', 'name profileImage')
      .sort({ createdAt: -1 });
    res.json(photos);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @route   GET /api/photos/:id
// @desc    Get photo by ID
// @access  Public
router.get('/:id', async (req, res) => {
  try {
    const photo = await Photo.findById(req.params.id)
      .populate('user', 'name profileImage')
      .populate('tags', 'name profileImage')
      .populate('faces.user', 'name profileImage');
    
    if (!photo) {
      return res.status(404).json({ message: 'Photo not found' });
    }
    res.json(photo);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @route   POST /api/photos/detect-faces
// @desc    Detect faces in a photo
// @access  Private
router.post('/detect-faces', auth, async (req, res) => {
  try {
    const { photoId } = req.body;
    // This is a placeholder for face detection logic
    // In production, you would use a library like face-api.js or a cloud service
    res.json({ message: 'Face detection not implemented yet' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @route   GET /api/photos/user/:userId
// @desc    Get photos by user
// @access  Public
router.get('/user/:userId', async (req, res) => {
  try {
    const photos = await Photo.find({ 
      $or: [
        { user: req.params.userId },
        { tags: req.params.userId }
      ]
    })
      .populate('user', 'name profileImage')
      .sort({ createdAt: -1 });
    res.json(photos);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
