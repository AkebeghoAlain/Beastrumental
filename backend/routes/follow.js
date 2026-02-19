const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const {
  followProducer,
  unfollowProducer,
  getFollowing,
  getFollowers,
  checkFollowStatus
} = require('../controllers/followController');

// @route   POST /api/follow/:producerId
// @desc    Follow a producer
// @access  Private
router.post('/:producerId', protect, followProducer);

// @route   DELETE /api/follow/:producerId
// @desc    Unfollow a producer
// @access  Private
router.delete('/:producerId', protect, unfollowProducer);

// @route   GET /api/follow/following
// @desc    Get all producers a customer follows
// @access  Private
router.get('/following', protect, getFollowing);

// @route   GET /api/follow/status/:producerId
// @desc    Check if user is following a producer
// @access  Private
router.get('/status/:producerId', protect, checkFollowStatus);

// @route   GET /api/follow/followers/:producerId
// @desc    Get all followers of a producer
// @access  Public
router.get('/followers/:producerId', getFollowers);

module.exports = router;
