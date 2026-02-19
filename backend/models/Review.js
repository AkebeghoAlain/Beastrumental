const mongoose = require('mongoose');

const ReviewSchema = new mongoose.Schema({
  producer: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  customer: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  customerName: {
    type: String,
    required: true
  },
  beat: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Beat'
  },
  beatTitle: String,
  rating: {
    type: Number,
    required: [true, 'Please provide a rating'],
    min: 1,
    max: 5
  },
  comment: {
    type: String,
    trim: true
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

// Index for querying
ReviewSchema.index({ producer: 1, createdAt: -1 });
ReviewSchema.index({ customer: 1, beat: 1 }, { unique: true });

module.exports = mongoose.model('Review', ReviewSchema);

