# Payment Gateway Integration Guide

## Overview
This document outlines the changes made to prepare the Beastrumental application for real payment gateway integration, specifically for local mobile money payment systems.

## Changes Made

### 1. Phone Number Field Addition
- **Backend Model**: Added `phoneNumber` field to User schema (required field)
- **Registration**: Phone number is now collected during user registration
- **Profile Settings**: Users can update their phone number in profile settings

### 2. Payment Simulation Removed
The subscription upgrade endpoint has been modified to remove payment simulation and prepare for real payment gateway integration.

### Backend Changes

#### File: `backend/routes/subscriptions.js`

The subscription upgrade endpoint now:
- Requires `paymentDetails` object with `phoneNumber` for paid plans
- Returns an error message indicating payment gateway integration is needed
- Includes a clear integration point marked with comments

**Integration Point:**
```javascript
// PAYMENT GATEWAY INTEGRATION POINT
// Example structure for payment processing:
// const paymentResult = await processPayment({
//   amount: SUBSCRIPTION_PLANS[plan].price,
//   phoneNumber: paymentDetails.phoneNumber,
//   plan: plan,
//   userId: req.user.id
// });
//
// if (!paymentResult.success) {
//   return res.status(400).json({ 
//     error: 'Payment failed. Please try again or contact support.',
//     details: paymentResult.message 
//   });
// }
```

### Frontend Changes

#### File: `frontend/src/pages/producer/ProducerSubscriptions.jsx`

New features:
- Payment form with phone number input for paid plans
- Free plan upgrades work without payment
- Clear user feedback about payment gateway integration status
- Phone number pre-filled from user profile

## Integration Steps

### Step 1: Install Payment Gateway SDK

Choose your local payment gateway provider and install their SDK:

```bash
cd backend
npm install <your-payment-gateway-sdk>
```

### Step 2: Create Payment Service

Create a new file: `backend/services/paymentService.js`

```javascript
// Example structure - replace with your actual gateway
const PaymentGateway = require('<your-payment-gateway-sdk>');

const gateway = new PaymentGateway({
  apiKey: process.env.PAYMENT_API_KEY,
  apiSecret: process.env.PAYMENT_API_SECRET,
  environment: process.env.NODE_ENV === 'production' ? 'live' : 'sandbox'
});

/**
 * Process subscription payment
 * @param {Object} paymentData - Payment information
 * @param {number} paymentData.amount - Amount in FCFA
 * @param {string} paymentData.phoneNumber - Customer phone number
 * @param {string} paymentData.plan - Subscription plan name
 * @param {string} paymentData.userId - User ID
 * @returns {Promise<Object>} Payment result
 */
const processSubscriptionPayment = async (paymentData) => {
  try {
    const { amount, phoneNumber, plan, userId } = paymentData;

    // Initialize payment request
    const paymentRequest = await gateway.initializePayment({
      amount: amount,
      phoneNumber: phoneNumber,
      description: `Beastrumental ${plan} subscription`,
      reference: `SUB_${userId}_${Date.now()}`,
      callbackUrl: `${process.env.API_URL}/api/subscriptions/payment-callback`
    });

    return {
      success: true,
      transactionId: paymentRequest.transactionId,
      message: 'Payment initiated. Please complete on your phone.',
      status: paymentRequest.status
    };
  } catch (error) {
    console.error('Payment processing error:', error);
    return {
      success: false,
      message: error.message || 'Payment processing failed'
    };
  }
};

/**
 * Verify payment status
 * @param {string} transactionId - Transaction ID from gateway
 * @returns {Promise<Object>} Payment status
 */
const verifyPayment = async (transactionId) => {
  try {
    const status = await gateway.verifyTransaction(transactionId);
    return {
      success: status.isPaid,
      status: status.status,
      amount: status.amount,
      transactionId: status.transactionId
    };
  } catch (error) {
    console.error('Payment verification error:', error);
    return {
      success: false,
      message: error.message || 'Payment verification failed'
    };
  }
};

module.exports = {
  processSubscriptionPayment,
  verifyPayment
};
```

### Step 3: Update Subscription Route

Modify `backend/routes/subscriptions.js`:

```javascript
const { processSubscriptionPayment } = require('../services/paymentService');

// In the /upgrade endpoint, replace the TODO section:
if (plan !== 'free') {
  if (!paymentDetails || !paymentDetails.phoneNumber) {
    return res.status(400).json({ 
      error: 'Payment details required for paid plans. Please provide phone number for mobile money payment.' 
    });
  }

  // Process payment
  const paymentResult = await processSubscriptionPayment({
    amount: SUBSCRIPTION_PLANS[plan].price,
    phoneNumber: paymentDetails.phoneNumber,
    plan: plan,
    userId: req.user.id
  });

  if (!paymentResult.success) {
    return res.status(400).json({ 
      error: 'Payment failed. Please try again or contact support.',
      details: paymentResult.message 
    });
  }

  // Store transaction ID for verification
  user.lastTransactionId = paymentResult.transactionId;
  await user.save();

  // Optionally: Return and verify later via webhook
  return res.json({
    success: true,
    message: 'Payment initiated. Please complete on your phone.',
    transactionId: paymentResult.transactionId,
    requiresConfirmation: true
  });
}
```

### Step 4: Add Payment Callback Endpoint

Add to `backend/routes/subscriptions.js`:

```javascript
const { verifyPayment } = require('../services/paymentService');

// @route   POST /api/subscriptions/payment-callback
// @desc    Handle payment gateway callback
// @access  Public (but validate signature)
router.post('/payment-callback', async (req, res) => {
  try {
    const { transactionId, status } = req.body;

    // Verify payment with gateway
    const verification = await verifyPayment(transactionId);

    if (!verification.success) {
      return res.status(400).json({ error: 'Payment verification failed' });
    }

    // Find user by transaction ID
    const user = await User.findOne({ lastTransactionId: transactionId });
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Update subscription based on amount paid
    let plan = 'free';
    if (verification.amount >= SUBSCRIPTION_PLANS.premium.price) {
      plan = 'premium';
    } else if (verification.amount >= SUBSCRIPTION_PLANS.pro.price) {
      plan = 'pro';
    }

    user.subscriptionPlan = plan;
    user.subscriptionStartDate = new Date();
    user.subscriptionEndDate = new Date(Date.now() + 365 * 24 * 60 * 60 * 1000);
    await user.save();

    // Create notification
    await Notification.create({
      user: user._id,
      type: 'subscription',
      title: 'Subscription Activated',
      message: `Your ${SUBSCRIPTION_PLANS[plan].name} subscription has been activated!`
    });

    res.json({ success: true, message: 'Payment processed successfully' });
  } catch (error) {
    console.error('Payment callback error:', error);
    res.status(500).json({ error: 'Error processing payment callback' });
  }
});
```

### Step 5: Environment Variables

Add to `.env` file:

```bash
# Payment Gateway Configuration
PAYMENT_API_KEY=your_api_key_here
PAYMENT_API_SECRET=your_api_secret_here
PAYMENT_CALLBACK_URL=http://localhost:5000/api/subscriptions/payment-callback
```

### Step 6: Test Integration

1. **Sandbox Testing**: Use your payment gateway's sandbox environment
2. **Test Phone Numbers**: Most gateways provide test phone numbers
3. **Verify Callbacks**: Ensure your callback endpoint is publicly accessible (use ngrok for local testing)

## Common Payment Gateways in Africa

### MTN Mobile Money
- Website: https://momodeveloper.mtn.com/
- Supported: Cameroon, Ghana, Uganda, Rwanda, etc.

### Orange Money
- Website: https://developer.orange.com/
- Supported: Cameroon, Senegal, Côte d'Ivoire, etc.

### Flutterwave
- Website: https://flutterwave.com/
- Supports: Multiple African countries
- SDK: `npm install flutterwave-node-v3`

### Paystack
- Website: https://paystack.com/
- Supports: Nigeria, Ghana, South Africa, Kenya
- SDK: `npm install paystack`

## Security Considerations

1. **Validate Callbacks**: Always verify webhook signatures
2. **HTTPS Only**: Use HTTPS in production
3. **Store Secrets Safely**: Use environment variables, never commit secrets
4. **Phone Number Validation**: Validate phone number format
5. **Transaction IDs**: Store and verify all transaction IDs
6. **Idempotency**: Handle duplicate callbacks gracefully

## Testing Checklist

- [ ] Phone number collection during registration works
- [ ] Phone number appears in profile settings
- [ ] Free plan upgrade works without payment
- [ ] Payment form appears for Pro plan
- [ ] Payment form appears for Premium plan
- [ ] Phone number is pre-filled from profile
- [ ] Error handling for missing payment details
- [ ] Payment gateway integration point is clear
- [ ] Transaction logging is implemented
- [ ] Callback endpoint handles webhooks

## Next Steps

1. Choose your payment gateway provider
2. Register for API access (sandbox first)
3. Install the SDK
4. Implement the payment service
5. Test in sandbox environment
6. Deploy callback endpoint
7. Test end-to-end flow
8. Move to production credentials

## Support

For questions about payment gateway integration, contact your payment provider's developer support or refer to their documentation.
