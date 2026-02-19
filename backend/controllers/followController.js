const Follow = require('../models/Follow');
const User = require('../models/User');

// @desc    Follow a producer
// @route   POST /api/follow/:producerId
// @access  Private
exports.followProducer = async (req, res) => {
  try {
    const followerId = req.user.id;
    const followingId = req.params.producerId;

    // Check if trying to follow themselves
    if (followerId === followingId) {
      return res.status(400).json({ 
        success: false, 
        error: 'You cannot follow yourself' 
      });
    }

    // Check if the user to follow exists and is a producer
    const producer = await User.findById(followingId);
    if (!producer) {
      return res.status(404).json({ 
        success: false, 
        error: 'Producer not found' 
      });
    }

    if (producer.role !== 'producer') {
      return res.status(400).json({ 
        success: false, 
        error: 'You can only follow producers' 
      });
    }

    // Check if already following
    const existingFollow = await Follow.findOne({ 
      follower_id: followerId, 
      following_id: followingId 
    });

    if (existingFollow) {
      return res.status(400).json({ 
        success: false, 
        error: 'You are already following this producer' 
      });
    }

    // Create follow relationship
    const follow = await Follow.create({
      follower_id: followerId,
      following_id: followingId
    });

    // Increment follower count
    await User.findByIdAndUpdate(followingId, { $inc: { followerCount: 1 } });

    // Get updated follower count
    const updatedProducer = await User.findById(followingId);

    res.status(201).json({
      success: true,
      message: 'Successfully followed producer',
      followerCount: updatedProducer.followerCount,
      follow: {
        id: follow._id,
        follower_id: follow.follower_id,
        following_id: follow.following_id,
        created_at: follow.created_at
      }
    });
  } catch (error) {
    console.error('Follow producer error:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Error following producer' 
    });
  }
};

// @desc    Unfollow a producer
// @route   DELETE /api/follow/:producerId
// @access  Private
exports.unfollowProducer = async (req, res) => {
  try {
    const followerId = req.user.id;
    const followingId = req.params.producerId;

    // Find and delete the follow relationship
    const follow = await Follow.findOneAndDelete({
      follower_id: followerId,
      following_id: followingId
    });

    if (!follow) {
      return res.status(404).json({ 
        success: false, 
        error: 'You are not following this producer' 
      });
    }

    // Decrement follower count
    await User.findByIdAndUpdate(followingId, { $inc: { followerCount: -1 } });

    // Get updated follower count
    const updatedProducer = await User.findById(followingId);

    res.json({
      success: true,
      message: 'Successfully unfollowed producer',
      followerCount: updatedProducer ? updatedProducer.followerCount : 0
    });
  } catch (error) {
    console.error('Unfollow producer error:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Error unfollowing producer' 
    });
  }
};

// @desc    Get all producers a customer follows
// @route   GET /api/follow/following
// @access  Private
exports.getFollowing = async (req, res) => {
  try {
    const userId = req.user.id;

    const following = await Follow.find({ follower_id: userId })
      .populate('following_id', 'name email subscriptionPlan totalLikes totalPlays uploadedBeatsCount followerCount')
      .sort({ created_at: -1 });

    res.json({
      success: true,
      count: following.length,
      following: following.map(f => ({
        id: f._id,
        producer: f.following_id,
        followedAt: f.created_at
      }))
    });
  } catch (error) {
    console.error('Get following error:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Error fetching following list' 
    });
  }
};

// @desc    Get all followers of a producer
// @route   GET /api/follow/followers/:producerId
// @access  Public
exports.getFollowers = async (req, res) => {
  try {
    const producerId = req.params.producerId;

    // Check if producer exists
    const producer = await User.findById(producerId);
    if (!producer) {
      return res.status(404).json({ 
        success: false, 
        error: 'Producer not found' 
      });
    }

    const followers = await Follow.find({ following_id: producerId })
      .populate('follower_id', 'name email role')
      .sort({ created_at: -1 });

    res.json({
      success: true,
      count: followers.length,
      followers: followers.map(f => ({
        id: f._id,
        user: f.follower_id,
        followedAt: f.created_at
      }))
    });
  } catch (error) {
    console.error('Get followers error:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Error fetching followers list' 
    });
  }
};

// @desc    Check if user is following a producer
// @route   GET /api/follow/status/:producerId
// @access  Private
exports.checkFollowStatus = async (req, res) => {
  try {
    const followerId = req.user.id;
    const followingId = req.params.producerId;

    const follow = await Follow.findOne({ 
      follower_id: followerId, 
      following_id: followingId 
    });

    res.json({
      success: true,
      isFollowing: !!follow
    });
  } catch (error) {
    console.error('Check follow status error:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Error checking follow status' 
    });
  }
};
