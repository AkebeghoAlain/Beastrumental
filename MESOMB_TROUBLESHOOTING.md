# MeSomb Troubleshooting Guide

## Error: Server Error (500)

You're seeing this error when trying to process a payment. This is the most common issue when first setting up MeSomb integration.

### 🔍 What This Error Means

A Server Error (500) from MeSomb typically indicates:
1. **API credentials are not activated** (most common)
2. **Incorrect environment configuration**
3. **Account not set up for sandbox/production**
4. **MeSomb server issues** (rare)

---

## ✅ Solution Steps

### Step 1: Verify MeSomb Account Status

1. **Log in to MeSomb Dashboard**
   - Go to: https://mesomb.hachther.com/
   - Sign in with your account

2. **Check Account Activation**
   - Look for account status
   - Verify KYC (Know Your Customer) is completed
   - Check if sandbox mode is enabled

3. **Verify API Access**
   - Go to Settings → API Keys
   - Check if keys are marked as "Active"
   - Look for any warnings or restrictions

### Step 2: Verify Your API Credentials

Check your `backend/.env` file:

```bash
MESOMB_APPLICATION_KEY=ed9a404cd1b102dd3643fb704bbaab35209f0a63
MESOMB_ACCESS_KEY=56f50481-85e7-43e0-a0ea-78c89711700a
MESOMB_SECRET_KEY=70b2d480-83bd-4ffd-8c48-8702d0855343
MESOMB_ENVIRONMENT=sandbox
```

**Verify**:
- [ ] All three keys are present
- [ ] No extra spaces or quotes
- [ ] Keys match exactly what's in MeSomb dashboard
- [ ] Environment is set to `sandbox` for testing

### Step 3: Contact MeSomb Support

If your credentials are correct, you likely need to **activate sandbox access**:

1. **Email MeSomb Support**:
   - Email: support@hachther.com
   - Subject: "Activate Sandbox Access for API"
   - Message:
   ```
   Hello,

   I need to activate sandbox access for my MeSomb API account.
   
   Application Key: ed9a404cd1b102dd3643fb704bbaab35209f0a63
   
   I'm getting Server Error (500) when testing payments.
   Please enable sandbox mode for testing.
   
   Thank you!
   ```

2. **Or use MeSomb Support Chat**:
   - Visit https://mesomb.hachther.com/
   - Look for live chat support
   - Request sandbox activation

### Step 4: Test with Simplified Request

While waiting for support, let's test with minimal parameters:

I've updated the code to use a simpler payment request. Now when you retry:

1. **Check the backend console logs** for detailed debug information:
```
=== MeSomb Payment Debug Info ===
Application Key: ed9a404cd1...
Access Key: 56f50481-8...
Secret Key: 70b2d480-8...
Service: MTN
Phone: 237670000000
Amount: 19.99
Reference: SUB_userId_timestamp
================================
```

2. **Look for specific error details** in the error output

3. **Share this information** with MeSomb support if needed

---

## 🔄 Alternative: Use Mock Payment Mode

While waiting for MeSomb to activate your account, you can use a **mock payment mode** for testing:

### Option 1: Create Mock Payment Service

Create `backend/services/mockPaymentService.js`:

```javascript
/**
 * Mock Payment Service for Testing
 * Remove this once MeSomb is activated
 */
class MockPaymentService {
  async processSubscriptionPayment(paymentData) {
    console.log('🧪 MOCK PAYMENT - Using simulated payment');
    console.log('Payment Data:', paymentData);
    
    // Simulate payment success
    return {
      success: true,
      transactionId: `MOCK_SUB_${paymentData.userId}_${Date.now()}`,
      mesombTransactionId: `MOCK_TX_${Date.now()}`,
      status: 'SUCCESS',
      message: 'MOCK: Payment successful (simulated)',
      service: 'MTN',
      phoneNumber: paymentData.phoneNumber,
      amount: paymentData.amount
    };
  }

  async verifyPayment(transactionId) {
    console.log('🧪 MOCK PAYMENT - Verifying:', transactionId);
    
    return {
      success: true,
      status: 'SUCCESS',
      amount: 19.99,
      transactionId: transactionId,
      isPaid: true,
      message: 'MOCK: Payment verified (simulated)'
    };
  }
}

module.exports = new MockPaymentService();
```

### Option 2: Update Subscription Route Temporarily

In `backend/routes/subscriptions.js`, add at the top:

```javascript
// TEMPORARY: Use mock service while MeSomb activates
const USE_MOCK_PAYMENT = process.env.USE_MOCK_PAYMENT === 'true';
const mesombService = USE_MOCK_PAYMENT 
  ? require('../services/mockPaymentService')
  : require('../services/mesombService');

console.log(`Payment Service: ${USE_MOCK_PAYMENT ? 'MOCK MODE' : 'MeSomb LIVE'}`);
```

Then in `.env`:
```bash
# Set to true to use mock payments while waiting for MeSomb activation
USE_MOCK_PAYMENT=true
```

**Remember**: Change back to `USE_MOCK_PAYMENT=false` once MeSomb is activated!

---

## 📞 Getting Help from MeSomb

### Information to Provide

When contacting MeSomb support, provide:

1. **Your Application Key**: `ed9a404cd1b102dd3643fb704bbaab35209f0a63`
2. **Error you're getting**: Server Error (500)
3. **What you need**: Sandbox access activation
4. **Use case**: Testing subscription payments for beat marketplace

### Expected Response Time

- Email support: 1-2 business days
- Live chat: Immediate to few hours
- Phone support: Check website for number

### What They'll Likely Do

1. Verify your account
2. Enable sandbox mode
3. Provide test credentials (if different)
4. May ask you to complete additional KYC

---

## 🧪 How to Test After Activation

Once MeSomb activates your account:

### Test 1: Check Backend Logs

Start your backend and look for:
```
Payment Service: MeSomb LIVE
```

### Test 2: Small Payment Test

1. Use a small amount (e.g., 100 FCFA)
2. Use a valid MTN/Orange test number
3. Check console for detailed logs
4. Verify no 500 errors

### Test 3: End-to-End Flow

1. Register as producer
2. Go to subscriptions
3. Try upgrading to Pro
4. Check phone for USSD prompt
5. Complete payment
6. Verify subscription activates

---

## 📋 Checklist for Going Live

After sandbox testing works:

- [ ] Test successful payment
- [ ] Test payment verification
- [ ] Test failed payment handling
- [ ] Request production credentials from MeSomb
- [ ] Update `.env` with production keys
- [ ] Set `MESOMB_ENVIRONMENT=production`
- [ ] Test with real small amount
- [ ] Monitor first real transactions
- [ ] Document any issues

---

## 🐛 Other Common Errors

### "Invalid credentials"
**Fix**: Double-check API keys in `.env`

### "Invalid phone number"
**Fix**: Use format `+237 6XX XXX XXX` or `237XXXXXXXXX`

### "Insufficient balance"
**Fix**: User needs to recharge mobile money account

### "Network timeout"
**Fix**: Check internet connection, retry

### "Service unavailable"
**Fix**: MeSomb servers might be down, check status page

---

## 💡 Quick Debug Commands

### Check Environment Variables
```bash
cd backend
node -e "console.log(process.env.MESOMB_APPLICATION_KEY)"
```

### Test MeSomb Connection
Create `backend/test-mesomb.js`:

```javascript
require('dotenv').config();
const { PaymentOperation } = require('@hachther/mesomb');

const payment = new PaymentOperation({
  applicationKey: process.env.MESOMB_APPLICATION_KEY,
  accessKey: process.env.MESOMB_ACCESS_KEY,
  secretKey: process.env.MESOMB_SECRET_KEY
});

console.log('MeSomb connection test...');
console.log('App Key:', process.env.MESOMB_APPLICATION_KEY);
console.log('Access Key:', process.env.MESOMB_ACCESS_KEY);
console.log('Secret Key:', process.env.MESOMB_SECRET_KEY);
console.log('If no errors above, credentials are loaded correctly!');
```

Run:
```bash
node backend/test-mesomb.js
```

---

## 📚 Additional Resources

- **MeSomb Documentation**: https://mesomb.hachther.com/en/documentation/
- **MeSomb API Reference**: Check dashboard for latest API docs
- **MeSomb Status Page**: Check for service outages
- **Support Email**: support@hachther.com

---

## 🎯 Summary

**The most likely cause** of your Server Error (500) is that your MeSomb account needs sandbox access activated.

**Immediate actions**:
1. ✅ Email MeSomb support to activate sandbox
2. ✅ Use mock payment mode temporarily (see above)
3. ✅ Verify all credentials are correct
4. ✅ Check account status in dashboard

**Once activated**:
1. Test with updated code (better error logging)
2. Verify payment flow works
3. Switch to production when ready

---

**Need more help?** Share the detailed error logs from the updated code and I can help debug further!
