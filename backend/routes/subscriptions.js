const express = require('express');
const router = express.Router();
const User = require('../models/User');
const Transaction = require('../models/Transaction');
const Notification = require('../models/Notification');
const { protect, authorize } = require('../middleware/auth');

// Payment service selection - can switch between mock and real
const USE_MOCK_PAYMENT = process.env.USE_MOCK_PAYMENT === 'true';
const mesombService = USE_MOCK_PAYMENT 
  ? require('../services/mockPaymentService')
  : require('../services/mesombService');

console.log(`🔧 Payment Service: ${USE_MOCK_PAYMENT ? '🧪 MOCK MODE (Testing)' : '💳 MeSomb LIVE'}`);
if (USE_MOCK_PAYMENT) {
  console.log('⚠️  Remember to set USE_MOCK_PAYMENT=false once MeSomb is activated!');
}

// Subscription plan details
const SUBSCRIPTION_PLANS = {
  free: {
    name: 'Free',
    price: 0,
    uploadLimit: 5,
    commission: 0.20,
    features: ['Basic analytics (total sales only)', 'Up to 5 beats']
  },
  pro: {
    name: 'Pro',
    price: 15000,
    uploadLimit: 50,
    commission: 0.10,
    features: [
      'Sales per beat analytics',
      'Revenue chart',
      'Featured listing',
      'Up to 50 beats'
    ]
  },
  premium: {
    name: 'Premium',
    price: 30000,
    uploadLimit: Infinity,
    commission: 0.05,
    features: [
      'Full analytics dashboard',
      'Audience insights',
      'Homepage priority placement',
      'Unlimited beats'
    ]
  }
};

// @route   GET /api/subscriptions/plans
// @desc    Get all subscription plans
// @access  Public
router.get('/plans', (req, res) => {
  res.json({
    success: true,
    plans: SUBSCRIPTION_PLANS
  });
});

// @route   GET /api/subscriptions/my-plan
// @desc    Get current user's subscription plan
// @access  Private (Producer only)
router.get('/my-plan', protect, authorize('producer'), async (req, res) => {
  try {
    const user = await User.findById(req.user.id);

    res.json({
      success: true,
      currentPlan: user.subscriptionPlan,
      planDetails: SUBSCRIPTION_PLANS[user.subscriptionPlan],
      subscriptionStartDate: user.subscriptionStartDate,
      subscriptionEndDate: user.subscriptionEndDate,
      uploadedBeatsCount: user.uploadedBeatsCount,
      uploadLimit: user.getUploadLimit(),
      commissionRate: user.getCommissionRate()
    });
  } catch (error) {
    console.error('Get subscription error:', error);
    res.status(500).json({ error: 'Error fetching subscription' });
  }
});

// @route   POST /api/subscriptions/upgrade
// @desc    Upgrade subscription plan with MeSomb payment
// @access  Private (Producer only)
router.post('/upgrade', protect, authorize('producer'), async (req, res) => {
  try {
    const { plan, paymentDetails } = req.body;

    if (!['free', 'pro', 'premium'].includes(plan)) {
      return res.status(400).json({ error: 'Invalid subscription plan' });
    }

    const user = await User.findById(req.user.id);

    // Check if downgrading
    const planHierarchy = { free: 0, pro: 1, premium: 2 };
    if (planHierarchy[plan] < planHierarchy[user.subscriptionPlan]) {
      return res.status(400).json({ 
        error: 'Downgrading is not allowed. Please contact support.' 
      });
    }

    if (plan === user.subscriptionPlan) {
      return res.status(400).json({ error: 'You are already on this plan' });
    }

    // For paid plans, process payment with MeSomb
    if (plan !== 'free') {
      if (!paymentDetails || !paymentDetails.phoneNumber) {
        return res.status(400).json({ 
          error: 'Payment details required. Please provide your phone number for mobile money payment.' 
        });
      }

      const planAmount = SUBSCRIPTION_PLANS[plan].price;

      // Process payment through MeSomb
      const paymentResult = await mesombService.processSubscriptionPayment({
        amount: planAmount,
        phoneNumber: paymentDetails.phoneNumber,
        plan: plan,
        userId: req.user.id,
        userName: user.name
      });

      if (!paymentResult.success) {
        return res.status(400).json({ 
          error: paymentResult.message || 'Payment failed. Please try again.',
          details: paymentResult.error
        });
      }

      // Create transaction record
      const transaction = await Transaction.create({
        buyer: req.user.id,
        buyerName: user.name,
        producer: req.user.id, // For subscription, user is both buyer and beneficiary
        producerName: user.name,
        amount: planAmount,
        commission: 0,
        commissionRate: 0,
        producerEarnings: planAmount,
        paymentStatus: 'pending',
        transactionType: 'subscription',
        subscriptionPlan: plan,
        paymentGateway: 'mesomb',
        paymentReference: paymentResult.transactionId,
        gatewayTransactionId: paymentResult.mesombTransactionId,
        paymentService: paymentResult.service,
        paymentPhoneNumber: paymentResult.phoneNumber,
        beatTitle: `${SUBSCRIPTION_PLANS[plan].name} Subscription`,
        beat: null // No beat for subscriptions
      });

      // Return payment pending response
      return res.json({
        success: true,
        requiresConfirmation: true,
        paymentPending: true,
        message: paymentResult.message,
        transactionId: paymentResult.transactionId,
        transactionDbId: transaction._id,
        paymentInfo: {
          service: paymentResult.service,
          amount: planAmount,
          phoneNumber: paymentResult.phoneNumber,
          status: paymentResult.status
        }
      });
    }

    // For free plan, upgrade directly (no payment needed)
    user.subscriptionPlan = plan;
    user.subscriptionStartDate = new Date();
    user.subscriptionEndDate = new Date(Date.now() + 365 * 24 * 60 * 60 * 1000); // 1 year
    await user.save();

    // Create notification
    await Notification.create({
      user: req.user.id,
      type: 'subscription',
      title: 'Subscription Updated',
      message: `Your subscription has been changed to ${SUBSCRIPTION_PLANS[plan].name} plan.`
    });

    res.json({
      success: true,
      message: `Successfully changed to ${SUBSCRIPTION_PLANS[plan].name} plan`,
      currentPlan: user.subscriptionPlan,
      planDetails: SUBSCRIPTION_PLANS[plan]
    });
  } catch (error) {
    console.error('Upgrade subscription error:', error);
    res.status(500).json({ error: 'Error upgrading subscription' });
  }
});

// @route   GET /api/subscriptions/stats
// @desc    Get subscription statistics (Admin only)
// @access  Private (Admin only)
router.get('/stats', protect, authorize('admin'), async (req, res) => {
  try {
    const freeCount = await User.countDocuments({ role: 'producer', subscriptionPlan: 'free' });
    const proCount = await User.countDocuments({ role: 'producer', subscriptionPlan: 'pro' });
    const premiumCount = await User.countDocuments({ role: 'producer', subscriptionPlan: 'premium' });

    res.json({
      success: true,
      stats: {
        free: freeCount,
        pro: proCount,
        premium: premiumCount,
        total: freeCount + proCount + premiumCount
      }
    });
  } catch (error) {
    console.error('Get subscription stats error:', error);
    res.status(500).json({ error: 'Error fetching subscription statistics' });
  }
});

// @route   POST /api/subscriptions/verify-payment
// @desc    Verify payment status and update subscription
// @access  Private (Producer only)
router.post('/verify-payment', protect, authorize('producer'), async (req, res) => {
  try {
    const { transactionId, transactionDbId } = req.body;

    if (!transactionId) {
      return res.status(400).json({ error: 'Transaction ID is required' });
    }

    // Verify payment with MeSomb
    const verification = await mesombService.verifyPayment(transactionId);

    console.log('Payment verification result:', verification);

    // Find transaction in database
    const transaction = await Transaction.findById(transactionDbId);
    if (!transaction) {
      return res.status(404).json({ error: 'Transaction not found in database' });
    }

    // Check if payment was successful
    if (verification.isPaid && verification.success) {
      // Update transaction status
      transaction.paymentStatus = 'completed';
      transaction.updatedAt = new Date();
      await transaction.save();

      // Update user subscription
      const user = await User.findById(req.user.id);
      user.subscriptionPlan = transaction.subscriptionPlan;
      user.subscriptionStartDate = new Date();
      user.subscriptionEndDate = new Date(Date.now() + 365 * 24 * 60 * 60 * 1000); // 1 year
      await user.save();

      // Create notification
      await Notification.create({
        user: req.user.id,
        type: 'subscription',
        title: 'Subscription Activated',
        message: `Your ${SUBSCRIPTION_PLANS[transaction.subscriptionPlan].name} subscription has been activated! Enjoy your new features.`
      });

      return res.json({
        success: true,
        verified: true,
        message: 'Payment verified and subscription activated',
        subscription: {
          plan: user.subscriptionPlan,
          planDetails: SUBSCRIPTION_PLANS[user.subscriptionPlan],
          startDate: user.subscriptionStartDate,
          endDate: user.subscriptionEndDate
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
      // Payment failed
      transaction.paymentStatus = 'failed';
      transaction.updatedAt = new Date();
      await transaction.save();

      return res.status(400).json({
        success: false,
        verified: false,
        message: verification.message || 'Payment verification failed',
        status: verification.status
      });
    }
  } catch (error) {
    console.error('Verify payment error:', error);
    res.status(500).json({ error: 'Error verifying payment' });
  }
});

// @route   GET /api/subscriptions/payment-status/:transactionId
// @desc    Check payment status
// @access  Private
router.get('/payment-status/:transactionId', protect, async (req, res) => {
  try {
    const { transactionId } = req.params;

    // Verify with MeSomb
    const verification = await mesombService.verifyPayment(transactionId);

    res.json({
      success: true,
      status: verification.status,
      isPaid: verification.isPaid,
      message: verification.message,
      details: verification
    });
  } catch (error) {
    console.error('Check payment status error:', error);
    res.status(500).json({ error: 'Error checking payment status' });
  }
});

module.exports = router;

