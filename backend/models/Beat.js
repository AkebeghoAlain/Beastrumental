const mongoose = require('mongoose');

const BeatSchema = new mongoose.Schema({
  title: {
    type: String,
    required: [true, 'Please provide a title'],
    trim: true
  },
  producer: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  producerName: {
    type: String,
    required: true
  },
  genre: {
    type: String,
    required: [true, 'Please provide a genre'],
    trim: true
  },
  bpm: {
    type: Number,
    required: [true, 'Please provide BPM'],
    min: 1,
    max: 300
  },
  price: {
    type: Number,
    required: [true, 'Please provide a price'],
    min: 0
  },
  coverArt: {
    type: String,
    default: '/uploads/default-cover.jpg'
  },
  audioFile: {
    type: String,
    required: [true, 'Please provide an audio file']
  },
  status: {
    type: String,
    enum: ['in_stock', 'sold', 'payment_pending'],
    default: 'in_stock'
  },
  buyer: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  pendingTransaction: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Transaction'
  },
  soldAt: Date,
  deletionScheduledAt: Date,
  likes: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }],
  likesCount: {
    type: Number,
    default: 0
  },
  plays: {
    type: Number,
    default: 0
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

// Index for searching
BeatSchema.index({ title: 'text', genre: 'text' });
BeatSchema.index({ status: 1, createdAt: -1 });
BeatSchema.index({ producer: 1 });

module.exports = mongoose.model('Beat', BeatSchema);

