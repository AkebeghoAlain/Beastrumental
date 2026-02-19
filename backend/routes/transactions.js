const express = require('express');
const router = express.Router();
const Transaction = require('../models/Transaction');
const Beat = require('../models/Beat');
const User = require('../models/User');
const Notification = require('../models/Notification');
const { protect, authorize } = require('../middleware/auth');

// Payment service selection - can switch between mock and real
const USE_MOCK_PAYMENT = process.env.USE_MOCK_PAYMENT === 'true';
const paymentService = USE_MOCK_PAYMENT 
  ? require('../services/mockPaymentService')
  : require('../services/mesombService');

// @route   POST /api/transactions/purchase
// @desc    Purchase a beat with MeSomb payment
// @access  Private (Customer only)
router.post('/purchase', protect, authorize('customer'), async (req, res) => {
  try {
    const { beatId, paymentDetails } = req.body;

    if (!paymentDetails || !paymentDetails.phoneNumber) {
      return res.status(400).json({ 
        error: 'Payment details required. Please provide your phone number for mobile money payment.' 
      });
    }

    const beat = await Beat.findById(beatId).populate('producer');

    if (!beat) {
      return res.status(404).json({ error: 'Beat not found' });
    }

    if (beat.status === 'sold') {
      return res.status(400).json({ error: 'This beat has already been sold' });
    }

    if (beat.status === 'payment_pending') {
      return res.status(400).json({ error: 'A payment is already pending for this beat. Please wait for completion or cancellation.' });
    }

    // Get producer and calculate commission
    const producer = await User.findById(beat.producer);
    const commissionRate = producer.getCommissionRate();
    const commission = beat.price * commissionRate;
    const producerEarnings = beat.price - commission;

    // Get customer info
    const customer = await User.findById(req.user.id);

    // Process payment through MeSomb or Mock service
    const paymentResult = await paymentService.processBeatPurchasePayment({
      amount: beat.price,
      phoneNumber: paymentDetails.phoneNumber,
      beatId: beat._id.toString(),
      beatTitle: beat.title,
      buyerId: req.user.id,
      buyerName: customer.name,
      producerId: producer._id.toString(),
      producerName: producer.name
    });

    if (!paymentResult.success) {
      return res.status(400).json({ 
        error: paymentResult.message || 'Payment failed. Please try again.',
        details: paymentResult.error
      });
    }

    // Create pending transaction record
    const transaction = await Transaction.create({
      beat: beat._id,
      beatTitle: beat.title,
      buyer: req.user.id,
      buyerName: customer.name,
      producer: producer._id,
      producerName: producer.name,
      amount: beat.price,
      commission,
      commissionRate,
      producerEarnings,
      paymentStatus: 'pending',
      transactionType: 'purchase',
      paymentGateway: 'mesomb',
      paymentReference: paymentResult.transactionId,
      gatewayTransactionId: paymentResult.mesombTransactionId,
      paymentService: paymentResult.service,
      paymentPhoneNumber: paymentResult.phoneNumber
    });

    // Update beat status to payment_pending
    beat.status = 'payment_pending';
    beat.pendingTransaction = transaction._id;
    await beat.save();

    // Return payment pending response
    return res.json({
      success: true,
      requiresConfirmation: true,
      paymentPending: true,
      message: paymentResult.message,
      transactionId: paymentResult.transactionId,
      transactionDbId: transaction._id,
      beatId: beat._id,
      paymentInfo: {
        service: paymentResult.service,
        amount: beat.price,
        phoneNumber: paymentResult.phoneNumber,
        status: paymentResult.status,
        beatTitle: beat.title
      }
    });
  } catch (error) {
    console.error('Purchase error:', error);
    res.status(500).json({ error: 'Error processing purchase' });
  }
});

// @route   GET /api/transactions/my-purchases
// @desc    Get customer's purchase history
// @access  Private (Customer only)
router.get('/my-purchases', protect, authorize('customer'), async (req, res) => {
  try {
    const transactions = await Transaction.find({ buyer: req.user.id })
      .sort({ createdAt: -1 })
      .populate('beat');

    res.json({
      success: true,
      count: transactions.length,
      transactions
    });
  } catch (error) {
    console.error('Get purchases error:', error);
    res.status(500).json({ error: 'Error fetching purchases' });
  }
});

// @route   POST /api/transactions/verify-purchase-payment
// @desc    Verify beat purchase payment and complete transaction
// @access  Private (Customer only)
router.post('/verify-purchase-payment', protect, authorize('customer'), async (req, res) => {
  try {
    const { transactionId, transactionDbId, beatId } = req.body;

    if (!transactionId || !transactionDbId) {
      return res.status(400).json({ error: 'Transaction ID is required' });
    }

    // Verify payment with MeSomb/Mock service
    const verification = await paymentService.verifyPayment(transactionId);

    console.log('Beat purchase payment verification result:', verification);

    // Find transaction in database
    const transaction = await Transaction.findById(transactionDbId);
    if (!transaction) {
      return res.status(404).json({ error: 'Transaction not found in database' });
    }

    // Verify user owns this transaction
    if (transaction.buyer.toString() !== req.user.id) {
      return res.status(403).json({ error: 'Unauthorized to verify this transaction' });
    }

    // Get beat and producer
    const beat = await Beat.findById(transaction.beat);
    const producer = await User.findById(transaction.producer);
    const customer = await User.findById(req.user.id);

    // Check if payment was successful
    if (verification.isPaid && verification.success) {
      // Update transaction status
      transaction.paymentStatus = 'completed';
      transaction.updatedAt = new Date();
      await transaction.save();

      // Update beat status to sold
      beat.status = 'sold';
      beat.buyer = req.user.id;
      beat.soldAt = new Date();
      beat.deletionScheduledAt = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours
      beat.pendingTransaction = null;
      await beat.save();

      // Update producer revenue
      producer.totalRevenue += transaction.producerEarnings;
      await producer.save();

      // Add beat to customer's purchased beats
      if (!customer.purchasedBeats.includes(beat._id)) {
        customer.purchasedBeats.push(beat._id);
        await customer.save();
      }

      // Create notification for producer
      await Notification.create({
        user: producer._id,
        type: 'sale',
        title: 'Beat Sold!',
        message: `Your beat "${beat.title}" has been sold to ${customer.name} for ${beat.price} FCFA. You earned ${transaction.producerEarnings.toFixed(2)} FCFA.`,
        relatedBeat: beat._id,
        relatedTransaction: transaction._id
      });

      // Create notification for customer
      await Notification.create({
        user: req.user.id,
        type: 'purchase',
        title: 'Purchase Successful!',
        message: `You have successfully purchased "${beat.title}" for ${beat.price} FCFA. Download it within 24 hours.`,
        relatedBeat: beat._id,
        relatedTransaction: transaction._id
      });

      return res.json({
        success: true,
        verified: true,
        message: 'Payment verified and beat purchase completed!',
        purchase: {
          beat: beat,
          transaction: transaction,
          downloadAvailableUntil: beat.deletionScheduledAt
        }
      });
    } else if (verification.status === 'PENDING') {
      // Payment still pending
      return res.json({
        success: true,
        verified: false,
        pending: true,
        message: verification.message || 'Payment is still pending. Please approve on your phone.',
        status: verification.status
      });
    } else {
      // Payment failed - release the beat
      transaction.paymentStatus = 'failed';
      transaction.updatedAt = new Date();
      await transaction.save();

      beat.status = 'in_stock';
      beat.pendingTransaction = null;
      await beat.save();

      return res.status(400).json({
        success: false,
        verified: false,
        message: verification.message || 'Payment verification failed. The beat is now available again.',
        status: verification.status
      });
    }
  } catch (error) {
    console.error('Verify purchase payment error:', error);
    res.status(500).json({ error: 'Error verifying payment' });
  }
});

// @route   GET /api/transactions/my-sales
// @desc    Get producer's sales history
// @access  Private (Producer only)
router.get('/my-sales', protect, authorize('producer'), async (req, res) => {
  try {
    const transactions = await Transaction.find({ producer: req.user.id })
      .sort({ createdAt: -1 })
      .populate('beat')
      .populate('buyer', 'name email');

    res.json({
      success: true,
      count: transactions.length,
      transactions
    });
  } catch (error) {
    console.error('Get sales error:', error);
    res.status(500).json({ error: 'Error fetching sales' });
  }
});

// @route   POST /api/transactions/withdraw
// @desc    Request withdrawal (simulated)
// @access  Private (Producer only)
router.post('/withdraw', protect, authorize('producer'), async (req, res) => {
  try {
    const { amount } = req.body;

    const producer = await User.findById(req.user.id);

    if (amount > producer.totalRevenue) {
      return res.status(400).json({ error: 'Insufficient balance' });
    }

    if (amount <= 0) {
      return res.status(400).json({ error: 'Invalid withdrawal amount' });
    }

    // Create withdrawal transaction
    const transaction = await Transaction.create({
      beat: null,
      beatTitle: 'Withdrawal',
      buyer: null,
      buyerName: 'N/A',
      producer: req.user.id,
      producerName: req.user.name,
      amount: amount,
      commission: 0,
      commissionRate: 0,
      producerEarnings: amount,
      paymentStatus: 'completed',
      transactionType: 'withdrawal'
    });

    // Update producer revenue
    producer.totalRevenue -= amount;
    await producer.save();

    // Create notification
    await Notification.create({
      user: req.user.id,
      type: 'system',
      title: 'Withdrawal Processed',
      message: `Your withdrawal request of $${amount.toFixed(2)} has been processed successfully.`,
      relatedTransaction: transaction._id
    });

    res.status(201).json({
      success: true,
      transaction,
      remainingBalance: producer.totalRevenue,
      message: 'Withdrawal processed successfully'
    });
  } catch (error) {
    console.error('Withdrawal error:', error);
    res.status(500).json({ error: 'Error processing withdrawal' });
  }
});

// @route   GET /api/transactions
// @desc    Get all transactions (Admin only)
// @access  Private (Admin only)
router.get('/', protect, authorize('admin'), async (req, res) => {
  try {
    const transactions = await Transaction.find()
      .sort({ createdAt: -1 })
      .populate('beat')
      .populate('buyer', 'name email')
      .populate('producer', 'name email');

    // Calculate total commission
    const totalCommission = transactions
      .filter(t => t.transactionType === 'purchase')
      .reduce((sum, t) => sum + t.commission, 0);

    res.json({
      success: true,
      count: transactions.length,
      totalCommission,
      transactions
    });
  } catch (error) {
    console.error('Get all transactions error:', error);
    res.status(500).json({ error: 'Error fetching transactions' });
  }
});

module.exports = router;

