const mongoose = require('mongoose');

const FollowSchema = new mongoose.Schema({
  follower_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  following_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  created_at: {
    type: Date,
    default: Date.now
  }
});

// Create unique compound index to prevent duplicate follows
FollowSchema.index({ follower_id: 1, following_id: 1 }, { unique: true });

// Prevent users from following themselves
FollowSchema.pre('save', function(next) {
  if (this.follower_id.equals(this.following_id)) {
    next(new Error('Users cannot follow themselves'));
  }
  next();
});

module.exports = mongoose.model('Follow', FollowSchema);
