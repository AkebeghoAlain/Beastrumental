const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const UserSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Please provide a name'],
    trim: true
  },
  email: {
    type: String,
    required: [true, 'Please provide an email'],
    unique: true,
    lowercase: true,
    match: [
      /^\w+([\.-]?\w+)*@\w+([\.-]?\w+)*(\.\w{2,3})+$/,
      'Please provide a valid email'
    ]
  },
  phoneNumber: {
    type: String,
    required: false,
    trim: true
  },
  password: {
    type: String,
    required: [true, 'Please provide a password'],
    minlength: 6,
    select: false
  },
  role: {
    type: String,
    enum: ['customer', 'producer', 'admin'],
    default: 'customer'
  },
  isEmailVerified: {
    type: Boolean,
    default: false
  },
  emailVerificationToken: String,
  resetPasswordToken: String,
  resetPasswordExpire: Date,
  // Producer-specific fields
  subscriptionPlan: {
    type: String,
    enum: ['free', 'pro', 'premium'],
    default: 'free'
  },
  subscriptionStartDate: Date,
  subscriptionEndDate: Date,
  uploadedBeatsCount: {
    type: Number,
    default: 0
  },
  uploadedSamplePacksCount: {
    type: Number,
    default: 0
  },
  totalRevenue: {
    type: Number,
    default: 0
  },
  totalLikes: {
    type: Number,
    default: 0
  },
  totalPlays: {
    type: Number,
    default: 0
  },
  followerCount: {
    type: Number,
    default: 0
  },
  profilePicture: {
    type: String,
    default: null
  },
  // Customer-specific fields
  favorites: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Beat'
  }],
  purchasedBeats: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Beat'
  }],
  createdAt: {
    type: Date,
    default: Date.now
  }
});

// Encrypt password before saving
UserSchema.pre('save', async function(next) {
  if (!this.isModified('password')) {
    next();
  }
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
});

// Match password
UserSchema.methods.matchPassword = async function(enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.password);
};

// Get upload limit based on subscription
UserSchema.methods.getUploadLimit = function() {
  const limits = {
    free: 5,
    pro: 50,
    premium: Infinity
  };
  return limits[this.subscriptionPlan] || 5;
};

// Get commission rate based on subscription
UserSchema.methods.getCommissionRate = function() {
  const rates = {
    free: 0.20,
    pro: 0.10,
    premium: 0.05
  };
  return rates[this.subscriptionPlan] || 0.20;
};

module.exports = mongoose.model('User', UserSchema);

