const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const User = require('../models/User');
const Beat = require('../models/Beat');
const Notification = require('../models/Notification');
const { protect } = require('../middleware/auth');

// Configure multer for profile picture uploads
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    const uploadDir = path.join(__dirname, '../uploads/profile-pictures');
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, 'profile-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const uploadProfilePicture = multer({
  storage: storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB limit
  fileFilter: function (req, file, cb) {
    const imageTypes = /jpeg|jpg|png|gif/;
    const extname = imageTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = imageTypes.test(file.mimetype);
    
    if (extname && mimetype) {
      return cb(null, true);
    }
    cb(new Error('Only JPEG, PNG, and GIF images are allowed'));
  }
});

// @route   GET /api/users/profile
// @desc    Get user profile
// @access  Private
router.get('/profile', protect, async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select('-password');
    res.json({
      success: true,
      user
    });
  } catch (error) {
    console.error('Get profile error:', error);
    res.status(500).json({ error: 'Error fetching profile' });
  }
});

// @route   PUT /api/users/profile
// @desc    Update user profile
// @access  Private
router.put('/profile', protect, async (req, res) => {
  try {
    const { name, email, phoneNumber } = req.body;

    // Validate required fields
    if (!name || !email) {
      return res.status(400).json({ error: 'Name and email are required' });
    }

    // Check if email is already taken by another user
    if (email !== req.user.email) {
      const existingUser = await User.findOne({ email, _id: { $ne: req.user.id } });
      if (existingUser) {
        return res.status(400).json({ error: 'Email is already in use' });
      }
    }

    // Find and update user
    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    user.name = name;
    user.email = email;
    if (phoneNumber) {
      user.phoneNumber = phoneNumber;
    }

    await user.save({ validateBeforeSave: true });

    // Return user without password
    const updatedUser = await User.findById(req.user.id).select('-password');

    res.json({
      success: true,
      message: 'Profile updated successfully',
      user: updatedUser
    });
  } catch (error) {
    console.error('Update profile error:', error);
    
    // Handle validation errors
    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map(err => err.message);
      return res.status(400).json({ error: messages.join(', ') });
    }
    
    res.status(500).json({ error: 'Error updating profile' });
  }
});

// @route   POST /api/users/profile-picture
// @desc    Upload/Update profile picture
// @access  Private
router.post('/profile-picture', protect, uploadProfilePicture.single('profilePicture'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'Please upload an image file' });
    }

    const user = await User.findById(req.user.id);

    // Delete old profile picture if exists
    if (user.profilePicture) {
      const oldImagePath = path.join(__dirname, '..', user.profilePicture);
      if (fs.existsSync(oldImagePath)) {
        fs.unlinkSync(oldImagePath);
      }
    }

    // Update user with new profile picture path
    const profilePicturePath = '/uploads/profile-pictures/' + req.file.filename;
    user.profilePicture = profilePicturePath;
    await user.save();

    const updatedUser = await User.findById(req.user.id).select('-password');

    res.json({
      success: true,
      message: 'Profile picture uploaded successfully',
      user: updatedUser
    });
  } catch (error) {
    console.error('Upload profile picture error:', error);
    res.status(500).json({ error: 'Error uploading profile picture' });
  }
});

// @route   DELETE /api/users/profile-picture
// @desc    Delete profile picture
// @access  Private
router.delete('/profile-picture', protect, async (req, res) => {
  try {
    const user = await User.findById(req.user.id);

    if (!user.profilePicture) {
      return res.status(400).json({ error: 'No profile picture to delete' });
    }

    // Delete profile picture file
    const imagePath = path.join(__dirname, '..', user.profilePicture);
    if (fs.existsSync(imagePath)) {
      fs.unlinkSync(imagePath);
    }

    // Remove profile picture from database
    user.profilePicture = null;
    await user.save();

    const updatedUser = await User.findById(req.user.id).select('-password');

    res.json({
      success: true,
      message: 'Profile picture deleted successfully',
      user: updatedUser
    });
  } catch (error) {
    console.error('Delete profile picture error:', error);
    res.status(500).json({ error: 'Error deleting profile picture' });
  }
});

// @route   GET /api/users/favorites
// @desc    Get user's favorite beats
// @access  Private
router.get('/favorites', protect, async (req, res) => {
  try {
    const user = await User.findById(req.user.id).populate({
      path: 'favorites',
      match: { status: 'in_stock' },
      populate: { path: 'producer', select: 'name' }
    });

    res.json({
      success: true,
      count: user.favorites.length,
      favorites: user.favorites
    });
  } catch (error) {
    console.error('Get favorites error:', error);
    res.status(500).json({ error: 'Error fetching favorites' });
  }
});

// @route   POST /api/users/favorites/:beatId
// @desc    Add/remove beat from favorites
// @access  Private
router.post('/favorites/:beatId', protect, async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    const beat = await Beat.findById(req.params.beatId);

    if (!beat) {
      return res.status(404).json({ error: 'Beat not found' });
    }

    const favoriteIndex = user.favorites.indexOf(req.params.beatId);

    if (favoriteIndex > -1) {
      // Remove from favorites
      user.favorites.splice(favoriteIndex, 1);
      await user.save();

      res.json({
        success: true,
        favorited: false,
        message: 'Removed from favorites'
      });
    } else {
      // Add to favorites
      user.favorites.push(req.params.beatId);
      await user.save();

      res.json({
        success: true,
        favorited: true,
        message: 'Added to favorites'
      });
    }
  } catch (error) {
    console.error('Toggle favorite error:', error);
    res.status(500).json({ error: 'Error updating favorites' });
  }
});

// @route   GET /api/users/purchased-beats
// @desc    Get user's purchased beats
// @access  Private
router.get('/purchased-beats', protect, async (req, res) => {
  try {
    const user = await User.findById(req.user.id).populate({
      path: 'purchasedBeats',
      populate: { path: 'producer', select: 'name' }
    });

    res.json({
      success: true,
      count: user.purchasedBeats.length,
      purchasedBeats: user.purchasedBeats
    });
  } catch (error) {
    console.error('Get purchased beats error:', error);
    res.status(500).json({ error: 'Error fetching purchased beats' });
  }
});

// @route   GET /api/users/notifications
// @desc    Get user's notifications
// @access  Private
router.get('/notifications', protect, async (req, res) => {
  try {
    const notifications = await Notification.find({ user: req.user.id })
      .sort({ createdAt: -1 })
      .limit(50);

    const unreadCount = await Notification.countDocuments({ 
      user: req.user.id, 
      isRead: false 
    });

    res.json({
      success: true,
      count: notifications.length,
      unreadCount,
      notifications
    });
  } catch (error) {
    console.error('Get notifications error:', error);
    res.status(500).json({ error: 'Error fetching notifications' });
  }
});

// @route   PUT /api/users/notifications/:id/read
// @desc    Mark notification as read
// @access  Private
router.put('/notifications/:id/read', protect, async (req, res) => {
  try {
    const notification = await Notification.findById(req.params.id);

    if (!notification) {
      return res.status(404).json({ error: 'Notification not found' });
    }

    if (notification.user.toString() !== req.user.id) {
      return res.status(403).json({ error: 'Not authorized' });
    }

    notification.isRead = true;
    await notification.save();

    res.json({
      success: true,
      notification
    });
  } catch (error) {
    console.error('Mark notification read error:', error);
    res.status(500).json({ error: 'Error updating notification' });
  }
});

// @route   PUT /api/users/notifications/read-all
// @desc    Mark all notifications as read
// @access  Private
router.put('/notifications/read-all', protect, async (req, res) => {
  try {
    await Notification.updateMany(
      { user: req.user.id, isRead: false },
      { isRead: true }
    );

    res.json({
      success: true,
      message: 'All notifications marked as read'
    });
  } catch (error) {
    console.error('Mark all notifications read error:', error);
    res.status(500).json({ error: 'Error updating notifications' });
  }
});

// @route   GET /api/users/producer/:producerId
// @desc    Get producer public profile
// @access  Public
router.get('/producer/:producerId', async (req, res) => {
  try {
    const producer = await User.findById(req.params.producerId)
      .select('name role subscriptionPlan totalLikes totalPlays totalRevenue uploadedBeatsCount createdAt profilePicture followerCount');

    if (!producer) {
      return res.status(404).json({ error: 'Producer not found' });
    }

    if (producer.role !== 'producer') {
      return res.status(400).json({ error: 'User is not a producer' });
    }

    // Get producer's beats count
    const beatsCount = await Beat.countDocuments({ 
      producer: req.params.producerId,
      status: 'in_stock'
    });

    // Calculate average rating from reviews
    const Review = require('../models/Review');
    const reviews = await Review.find({ producer: req.params.producerId });
    const averageRating = reviews.length > 0
      ? reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length
      : 0;

    res.json({
      success: true,
      producer: {
        ...producer.toObject(),
        beatsCount,
        averageRating: averageRating.toFixed(1),
        reviewsCount: reviews.length
      }
    });
  } catch (error) {
    console.error('Get producer profile error:', error);
    res.status(500).json({ error: 'Error fetching producer profile' });
  }
});

module.exports = router;

