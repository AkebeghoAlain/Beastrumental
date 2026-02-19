# MeSomb Payment Integration Guide for Beastrumental

## Overview
This guide covers the complete MeSomb payment gateway integration for handling subscription payments via MTN Mobile Money and Orange Money in Cameroon.

## Table of Contents
1. [Prerequisites](#prerequisites)
2. [Configuration](#configuration)
3. [How It Works](#how-it-works)
4. [Testing](#testing)
5. [Production Deployment](#production-deployment)
6. [Troubleshooting](#troubleshooting)

## Prerequisites

### 1. MeSomb Account Setup
1. Visit [https://mesomb.hachther.com/](https://mesomb.hachther.com/)
2. Create an account or sign in
3. Complete KYC verification
4. Get your API credentials:
   - Application Key
   - Access Key
   - Secret Key

### 2. Technical Requirements
- ✅ Node.js 14+ installed
- ✅ MongoDB database running
- ✅ Phone number field added to User model
- ✅ MeSomb package installed (`@hachther/mesomb`)

## Configuration

### Step 1: Environment Variables

Update your `backend/.env` file with your MeSomb credentials:

```bash
# MeSomb Payment Gateway Configuration
MESOMB_APPLICATION_KEY=your_application_key_here
MESOMB_ACCESS_KEY=your_access_key_here
MESOMB_SECRET_KEY=your_secret_key_here
MESOMB_ENVIRONMENT=sandbox  # Change to 'production' when ready
```

**Important**: Never commit these credentials to version control!

### Step 2: Get Your MeSomb Credentials

1. Log in to [MeSomb Dashboard](https://mesomb.hachther.com/en/dashboard/)
2. Navigate to **Settings** → **API Keys**
3. Copy your credentials:
   - Application Key
   - Access Key  
   - Secret Key
4. Paste them in your `.env` file

### Step 3: Verify Installation

Run the following command to ensure everything is installed:

```bash
cd backend
npm list @hachther/mesomb
```

You should see:
```
backend@1.0.0 C:\...\backend
└── @hachther/mesomb@1.x.x
```

## How It Works

### Payment Flow

```
1. User selects subscription plan (Pro/Premium)
   ↓
2. User enters phone number
   ↓
3. Frontend sends payment request to backend
   ↓
4. Backend initiates MeSomb payment collection
   ↓
5. User receives USSD prompt on phone
   ↓
6. User enters PIN to approve payment
   ↓
7. User clicks "Verify Payment" button
   ↓
8. Backend verifies payment with MeSomb
   ↓
9. Subscription activated
```

### Architecture

#### Backend Components

1. **MeSomb Service** (`backend/services/mesombService.js`)
   - Handles payment initiation
   - Manages payment verification
   - Detects MTN vs Orange Money
   - Formats phone numbers

2. **Subscription Routes** (`backend/routes/subscriptions.js`)
   - `/api/subscriptions/upgrade` - Initiate payment
   - `/api/subscriptions/verify-payment` - Verify and activate
   - `/api/subscriptions/payment-status/:transactionId` - Check status

3. **Transaction Model** (`backend/models/Transaction.js`)
   - Stores payment records
   - Tracks payment status
   - Links to user subscriptions

#### Frontend Components

1. **ProducerSubscriptions.jsx**
   - Payment form UI
   - Payment pending status
   - Verification button
   - Error handling

### Phone Number Detection

The service automatically detects the mobile money operator:

**MTN Mobile Money**:
- Prefixes: 67, 650-654, 68
- Example: +237 67X XXX XXX

**Orange Money**:
- Prefixes: 69, 655-659
- Example: +237 69X XXX XXX

## Testing

### Sandbox Testing

MeSomb provides sandbox credentials for testing without real money.

#### Test Phone Numbers

**MTN Mobile Money Test Numbers**:
```
+237 6XX XXX XXX (Use any valid MTN format)
```

**Orange Money Test Numbers**:
```
+237 6XX XXX XXX (Use any valid Orange format)
```

#### Test Scenario 1: Successful Payment

1. Start both backend and frontend:
```bash
# Terminal 1 - Backend
cd backend
npm start

# Terminal 2 - Frontend
cd frontend
pnpm run dev
```

2. Register as a Producer with a phone number
3. Navigate to Subscriptions page
4. Click "Upgrade" on Pro or Premium plan
5. Enter your test phone number
6. Click "Proceed to Payment"
7. Check console logs for payment initiation
8. Click "Verify Payment" to simulate approval
9. Verify subscription is activated

#### Test Scenario 2: Payment Timeout

1. Follow steps 1-6 above
2. Wait without verifying (simulates user not completing payment)
3. Click "Verify Payment" after delay
4. System should show "Payment still pending" message

#### Test Scenario 3: Invalid Phone Number

1. Enter an invalid phone number (e.g., "123456")
2. Click "Proceed to Payment"
3. Verify error message appears

### Checking Logs

Monitor backend logs for payment processing:

```bash
cd backend
npm start
```

Look for:
```
Initiating MTN payment for 237670000000: 19.99 XAF
MeSomb Payment Response: { success: true, ... }
```

### Database Verification

Check MongoDB for transaction records:

```javascript
// Connect to MongoDB
use beastrumental

// View recent transactions
db.transactions.find({ transactionType: 'subscription' }).sort({ createdAt: -1 }).limit(5)

// Check specific user subscription
db.users.findOne({ email: 'producer@example.com' }, { subscriptionPlan: 1, subscriptionStartDate: 1 })
```

## Production Deployment

### Checklist Before Going Live

- [ ] Replace sandbox credentials with production keys
- [ ] Change `MESOMB_ENVIRONMENT=production` in `.env`
- [ ] Test with small real transactions
- [ ] Set up error monitoring (Sentry, LogRocket)
- [ ] Configure webhook URL (if using webhooks)
- [ ] Enable HTTPS on your server
- [ ] Set up database backups
- [ ] Document rollback procedures

### Production Environment Variables

```bash
# Production .env
MESOMB_APPLICATION_KEY=prod_app_key_here
MESOMB_ACCESS_KEY=prod_access_key_here
MESOMB_SECRET_KEY=prod_secret_key_here
MESOMB_ENVIRONMENT=production
```

### Security Best Practices

1. **Never expose credentials**:
   - Don't commit `.env` to Git
   - Use environment variables in production
   - Rotate keys periodically

2. **Validate all inputs**:
   - Phone number format
   - Amount ranges
   - User authentication

3. **Implement rate limiting**:
```javascript
// Example with express-rate-limit
const rateLimit = require('express-rate-limit');

const paymentLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5, // 5 requests per window
  message: 'Too many payment attempts, please try again later'
});

router.post('/upgrade', paymentLimiter, protect, authorize('producer'), ...);
```

4. **Log all transactions**:
   - Payment initiation
   - Verification attempts
   - Status changes
   - Errors

### Monitoring

Set up alerts for:
- Failed payment rates > 30%
- Unusual transaction volumes
- API errors from MeSomb
- Timeout rates

## Troubleshooting

### Common Issues

#### 1. "MeSomb credentials not configured properly"

**Problem**: Missing or invalid API credentials

**Solution**:
```bash
# Check your .env file
cat backend/.env | grep MESOMB

# Verify credentials are not empty
# Should show:
MESOMB_APPLICATION_KEY=abc123...
MESOMB_ACCESS_KEY=xyz789...
MESOMB_SECRET_KEY=secret123...
```

#### 2. "Payment initiation failed"

**Problem**: MeSomb API error

**Solutions**:
- Check internet connection
- Verify API credentials are correct
- Check MeSomb service status
- Review backend console logs for specific error

#### 3. "Insufficient balance"

**Problem**: User's mobile money account has insufficient funds

**Solution**: Inform user to recharge their account

#### 4. "Invalid phone number"

**Problem**: Phone number format not recognized

**Solutions**:
- Ensure number starts with +237 or 237
- Check for valid MTN/Orange prefix
- Remove spaces and special characters

#### 5. Payment stuck in "pending" status

**Problem**: Payment not approved on phone

**Solutions**:
- Ask user to check for USSD prompt
- Verify phone number is correct
- Check if user has active SIM card
- Wait and retry verification

### Debug Mode

Enable detailed logging in MeSomb service:

```javascript
// In mesombService.js
console.log('Payment request:', {
  amount,
  phoneNumber: formattedPhone,
  service,
  reference
});
```

### Testing API Endpoints Directly

Using curl or Postman:

```bash
# Test payment initiation
curl -X POST http://localhost:5000/api/subscriptions/upgrade \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "plan": "pro",
    "paymentDetails": {
      "phoneNumber": "+237670000000"
    }
  }'

# Test payment verification
curl -X POST http://localhost:5000/api/subscriptions/verify-payment \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "transactionId": "SUB_userId_timestamp",
    "transactionDbId": "mongoDbId"
  }'
```

## API Reference

### Subscription Upgrade

**Endpoint**: `POST /api/subscriptions/upgrade`

**Headers**:
```
Authorization: Bearer <jwt_token>
Content-Type: application/json
```

**Request Body**:
```json
{
  "plan": "pro",
  "paymentDetails": {
    "phoneNumber": "+237670000000"
  }
}
```

**Success Response** (Payment Pending):
```json
{
  "success": true,
  "requiresConfirmation": true,
  "paymentPending": true,
  "message": "Payment initiated successfully. Please approve on your phone.",
  "transactionId": "SUB_123_1234567890",
  "transactionDbId": "507f1f77bcf86cd799439011",
  "paymentInfo": {
    "service": "MTN",
    "amount": 19.99,
    "phoneNumber": "237670000000",
    "status": "PENDING"
  }
}
```

**Error Response**:
```json
{
  "error": "Payment failed. Please try again.",
  "details": "Insufficient balance"
}
```

### Payment Verification

**Endpoint**: `POST /api/subscriptions/verify-payment`

**Request Body**:
```json
{
  "transactionId": "SUB_123_1234567890",
  "transactionDbId": "507f1f77bcf86cd799439011"
}
```

**Success Response**:
```json
{
  "success": true,
  "verified": true,
  "message": "Payment verified and subscription activated",
  "subscription": {
    "plan": "pro",
    "planDetails": { ... },
    "startDate": "2025-10-31T00:00:00.000Z",
    "endDate": "2026-10-31T00:00:00.000Z"
  }
}
```

## Support

### MeSomb Support
- Website: https://mesomb.hachther.com/
- Documentation: https://mesomb.hachther.com/en/documentation/
- Email: support@hachther.com

### Common Questions

**Q: How long does a payment take?**
A: Usually 5-30 seconds for approval, instant verification

**Q: Can I refund a payment?**
A: Contact MeSomb support for refund procedures

**Q: What are the transaction fees?**
A: Check MeSomb pricing: https://mesomb.hachther.com/en/pricing/

**Q: Is there a transaction limit?**
A: Depends on your MeSomb account tier and mobile money provider

**Q: Can I use this outside Cameroon?**
A: MeSomb currently supports Cameroon. For other countries, integrate different gateways.

## Next Steps

1. ✅ Complete configuration
2. ✅ Test in sandbox mode
3. ⏳ Request production credentials from MeSomb
4. ⏳ Test with small real transactions
5. ⏳ Deploy to production
6. ⏳ Monitor and optimize

---

**Last Updated**: October 31, 2025
**Integration Version**: 1.0.0
**MeSomb SDK**: @hachther/mesomb v1.x
