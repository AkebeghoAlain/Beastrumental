const mongoose = require('mongoose');

const TransactionSchema = new mongoose.Schema({
  beat: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Beat',
    required: function() {
      // Only required for 'purchase' transactions, not for 'subscription' or 'withdrawal'
      return this.transactionType === 'purchase';
    }
  },
  beatTitle: {
    type: String,
    required: true
  },
  buyer: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  buyerName: {
    type: String,
    required: true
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
  amount: {
    type: Number,
    required: true,
    min: 0
  },
  commission: {
    type: Number,
    required: true,
    min: 0
  },
  commissionRate: {
    type: Number,
    required: true
  },
  producerEarnings: {
    type: Number,
    required: true,
    min: 0
  },
  paymentStatus: {
    type: String,
    enum: ['pending', 'completed', 'failed'],
    default: 'completed'
  },
  transactionType: {
    type: String,
    enum: ['purchase', 'withdrawal', 'subscription'],
    default: 'purchase'
  },
  // Subscription-specific fields
  subscriptionPlan: {
    type: String,
    enum: ['free', 'pro', 'premium'],
    required: function() { return this.transactionType === 'subscription'; }
  },
  // Payment gateway fields
  paymentGateway: {
    type: String,
    enum: ['mesomb', 'flutterwave', 'manual'],
    default: 'manual'
  },
  paymentReference: {
    type: String,
    index: true
  },
  gatewayTransactionId: {
    type: String
  },
  paymentService: {
    type: String,
    enum: ['MTN', 'ORANGE', 'CARD', 'OTHER']
  },
  paymentPhoneNumber: {
    type: String
  },
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
});

// Index for querying
TransactionSchema.index({ buyer: 1, createdAt: -1 });
TransactionSchema.index({ producer: 1, createdAt: -1 });

module.exports = mongoose.model('Transaction', TransactionSchema);

