# Beat Purchase Payment Integration Guide

## Overview
Complete MeSomb payment integration for beat purchases. Customers can now buy beats using MTN Mobile Money or Orange Money, with automatic commission distribution to producers.

## 🎯 How It Works

### Payment Flow
```
Customer browses beat → Clicks "Buy Now" → Enters phone number → 
Approves payment on phone → Clicks "Verify Payment" → 
Beat purchased & available for download
```

### Commission Distribution
- **Platform Commission**: Deducted based on producer's subscription plan
  - Free Plan: 20% commission
  - Pro Plan: 10% commission
  - Premium Plan: 5% commission
- **Producer Earnings**: Automatically calculated and credited after payment verification

## 📋 What Changed

### Backend Changes

#### 1. Beat Model (`backend/models/Beat.js`)
**Added**:
- `payment_pending` status for beats awaiting payment confirmation
- `pendingTransaction` field to track ongoing payment

#### 2. Payment Services
**MeSomb Service** (`backend/services/mesombService.js`):
- Added `processBeatPurchasePayment()` method
- Handles MTN/Orange Money payments for beat purchases

**Mock Payment Service** (`backend/services/mockPaymentService.js`):
- Added `processBeatPurchasePayment()` for testing

#### 3. Transaction Routes (`backend/routes/transactions.js`)
**Modified**:
- `POST /api/transactions/purchase` - Now requires phone number, processes real payment
- **New**: `POST /api/transactions/verify-purchase-payment` - Verifies payment and completes purchase

### API Endpoints

#### Purchase Beat (Initiate Payment)
```http
POST /api/transactions/purchase
Authorization: Bearer <customer_token>
Content-Type: application/json

{
  "beatId": "mongoId",
  "paymentDetails": {
    "phoneNumber": "+237670000000"
  }
}
```

**Response** (Payment Pending):
```json
{
  "success": true,
  "requiresConfirmation": true,
  "paymentPending": true,
  "message": "Payment initiated. Please approve on your phone.",
  "transactionId": "BEAT_beatId_buyerId_timestamp",
  "transactionDbId": "mongoId",
  "beatId": "mongoId",
  "paymentInfo": {
    "service": "MTN",
    "amount": 5000,
    "phoneNumber": "237670000000",
    "status": "PENDING",
    "beatTitle": "Amazing Beat"
  }
}
```

#### Verify Payment
```http
POST /api/transactions/verify-purchase-payment
Authorization: Bearer <customer_token>
Content-Type: application/json

{
  "transactionId": "BEAT_beatId_buyerId_timestamp",
  "transactionDbId": "mongoId",
  "beatId": "mongoId"
}
```

**Response** (Success):
```json
{
  "success": true,
  "verified": true,
  "message": "Payment verified and beat purchase completed!",
  "purchase": {
    "beat": { ... },
    "transaction": { ... },
    "downloadAvailableUntil": "2025-11-01T12:00:00.000Z"
  }
}
```

## 💰 Commission Calculation Example

### Scenario
- **Beat Price**: 5000 FCFA
- **Producer**: Pro Plan (10% commission)

### Calculation
```
Beat Price:         5000 FCFA
Commission (10%):    500 FCFA
Producer Earnings: 4500 FCFA
```

### What Happens
1. Customer pays **5000 FCFA** via mobile money
2. Platform keeps **500 FCFA** as commission
3. Producer receives **4500 FCFA** in their account
4. Beat marked as "sold"
5. Customer can download for 24 hours

## 🔄 Beat States

### 1. In Stock
- Beat is available for purchase
- Anyone can buy

### 2. Payment Pending
- A customer initiated payment
- Beat is temporarily locked
- If payment fails/expires, returns to "in_stock"

### 3. Sold
- Payment verified and completed
- Beat no longer available
- Buyer can download for 24 hours
- Automatically deleted after 24 hours

## 🎨 Frontend Implementation

### Example: Beat Purchase Button

```jsx
import { useState } from 'react';
import api from '../services/api';

function BeatPurchaseButton({ beat }) {
  const [phoneNumber, setPhoneNumber] = useState('');
  const [paymentPending, setPaymentPending] = useState(false);
  const [pendingTxId, setPendingTxId] = useState(null);
  const [pendingTxDbId, setPendingTxDbId] = useState(null);

  const handlePurchase = async () => {
    try {
      const response = await api.post('/transactions/purchase', {
        beatId: beat._id,
        paymentDetails: { phoneNumber }
      });

      if (response.data.paymentPending) {
        setPendingTxId(response.data.transactionId);
        setPendingTxDbId(response.data.transactionDbId);
        setPaymentPending(true);
        alert(response.data.message);
      }
    } catch (error) {
      alert(error.response?.data?.error || 'Purchase failed');
    }
  };

  const verifyPayment = async () => {
    try {
      const response = await api.post('/transactions/verify-purchase-payment', {
        transactionId: pendingTxId,
        transactionDbId: pendingTxDbId,
        beatId: beat._id
      });

      if (response.data.verified) {
        alert('Beat purchased successfully!');
        // Redirect to downloads or refresh
        window.location.reload();
      } else if (response.data.pending) {
        alert(response.data.message);
      }
    } catch (error) {
      alert(error.response?.data?.error || 'Verification failed');
    }
  };

  if (paymentPending) {
    return (
      <div>
        <p>Payment Pending...</p>
        <button onClick={verifyPayment}>Verify Payment</button>
      </div>
    );
  }

  return (
    <div>
      <input 
        type="tel" 
        placeholder="+237 6XX XXX XXX"
        value={phoneNumber}
        onChange={(e) => setPhoneNumber(e.target.value)}
      />
      <button onClick={handlePurchase}>
        Buy for {beat.price} FCFA
      </button>
    </div>
  );
}
```

## 🧪 Testing

### Mock Mode (Current Setup)
```bash
# .env
USE_MOCK_PAYMENT=true
```

**Testing Steps**:
1. Browse beats as customer
2. Click "Buy" on a beat
3. Enter any phone number
4. Click purchase
5. Payment initiates (mock)
6. Click "Verify Payment"
7. Beat purchased successfully!

### Real Mode (MeSomb Live)
```bash
# .env
USE_MOCK_PAYMENT=false
```

**Testing Steps**:
1. Same as above
2. Receive USSD prompt on phone
3. Enter PIN to approve
4. Return to website
5. Click "Verify Payment"
6. Beat purchased!

## 🔒 Security Features

### 1. Concurrent Purchase Protection
- Beat locked with `payment_pending` status
- Only one customer can purchase at a time
- Failed payments release the beat

### 2. User Verification
- Only beat buyer can verify their payment
- Transaction ownership checked

### 3. Idempotency
- Multiple verification attempts handled safely
- No duplicate purchases

### 4. Auto-cleanup
- Failed payments auto-expire
- Beat returns to "in_stock" if not verified

## 📊 Transaction Tracking

### Transaction Record Includes
```javascript
{
  beat: beatId,
  beatTitle: "Beat Name",
  buyer: customerId,
  buyerName: "Customer Name",
  producer: producerId,
  producerName: "Producer Name",
  amount: 5000,
  commission: 500,
  commissionRate: 0.10,
  producerEarnings: 4500,
  paymentStatus: "completed", // or "pending", "failed"
  transactionType: "purchase",
  paymentGateway: "mesomb",
  paymentReference: "BEAT_xxx",
  gatewayTransactionId: "MESOMB_TX_xxx",
  paymentService: "MTN",
  paymentPhoneNumber: "237670000000"
}
```

## 🎯 Producer Benefits

### Automatic Revenue Tracking
- All earnings auto-calculated
- Commission deducted automatically
- Total revenue updated in real-time

### Notifications
```
"Your beat 'Amazing Beat' has been sold to John Doe 
for 5000 FCFA. You earned 4500 FCFA."
```

### Sales History
- View all beat sales
- Filter by date
- Export reports (future feature)

## 👥 Customer Benefits

### Secure Payment
- Protected by MTN/Orange Money
- PIN verification required
- Payment confirmation

### Instant Access
- Download immediately after payment
- 24-hour access window
- Email notification (future feature)

### Purchase History
- View all purchased beats
- Re-download within 24 hours
- Transaction receipts

## 🚨 Error Handling

### Payment Failures
**Scenario**: Insufficient balance
**Handling**: 
- Payment fails
- Beat returns to "in_stock"
- Customer notified
- Can try again

### Network Issues
**Scenario**: Connection lost during payment
**Handling**:
- Transaction remains "pending"
- Customer can verify later
- Auto-expire after timeout (future feature)

### Beat Already Sold
**Scenario**: Two customers try buying simultaneously
**Handling**:
- First one gets `payment_pending` lock
- Second one gets "payment already pending" error
- Fair queue system

## 📈 Analytics

### For Producers
- Total sales count
- Revenue per beat
- Commission breakdown
- Popular beats

### For Platform (Admin)
- Total commission earned
- Sales volume
- Popular payment methods (MTN vs Orange)
- Transaction success rate

## 🔄 Refund Process (Future Feature)

### Planned Functionality
1. Customer requests refund
2. Admin reviews
3. Refund processed via MeSomb
4. Beat returns to "in_stock"
5. Producer revenue adjusted

## 🎓 Best Practices

### For Producers
1. Price beats competitively
2. Upgrade to higher plans for lower commissions
3. Promote exclusive beats
4. Monitor sales analytics

### For Customers
1. Verify beat preview before buying
2. Keep phone handy for payment
3. Download within 24 hours
4. Save transaction ID for reference

## 📞 Troubleshooting

### "Payment details required"
**Fix**: Provide phone number in request

### "Beat already sold"
**Fix**: Browse other beats, this one is taken

### "Payment pending for this beat"
**Fix**: Wait or try different beat

### "Payment verification failed"
**Fix**: 
1. Check if you approved on phone
2. Wait 30 seconds and verify again
3. Contact support if persists

## 🚀 Going Live

### Pre-Production Checklist
- [ ] Test in mock mode
- [ ] Test with real MeSomb sandbox
- [ ] Verify commission calculations
- [ ] Test all error scenarios
- [ ] Setup monitoring
- [ ] Configure notifications

### Production Deployment
1. Set `USE_MOCK_PAYMENT=false`
2. Use production MeSomb credentials
3. Monitor first transactions
4. Have support ready
5. Gradual rollout recommended

## 📚 Related Documentation
- [`MESOMB_INTEGRATION_GUIDE.md`](./MESOMB_INTEGRATION_GUIDE.md) - MeSomb setup
- [`MESOMB_TROUBLESHOOTING.md`](./MESOMB_TROUBLESHOOTING.md) - Common issues
- [`FIX_MESOMB_ERROR.md`](./FIX_MESOMB_ERROR.md) - Quick fixes

---

**Status**: ✅ Backend Complete  
**Next**: Frontend implementation  
**Ready for**: Testing with mock payments
