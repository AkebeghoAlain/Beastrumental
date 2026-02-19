# Quick Test Guide - Beat Purchase with Payment

## 🚀 Test Beat Purchase in 5 Minutes

### Prerequisites
- ✅ Backend running (`npm start` in backend folder)
- ✅ Mock payment mode active (`USE_MOCK_PAYMENT=true` in .env)
- ✅ Customer account created
- ✅ At least one beat uploaded by a producer

---

## Testing with API Client (Postman/Thunder Client)

### Step 1: Login as Customer

```http
POST http://localhost:5000/api/auth/login
Content-Type: application/json

{
  "email": "customer@test.com",
  "password": "password123"
}
```

**Save the token from response!**

---

### Step 2: Browse Available Beats

```http
GET http://localhost:5000/api/beats
Authorization: Bearer YOUR_CUSTOMER_TOKEN
```

**Find a beat with `status: "in_stock"`** and copy its `_id`.

---

### Step 3: Purchase Beat (Initiate Payment)

```http
POST http://localhost:5000/api/transactions/purchase
Authorization: Bearer YOUR_CUSTOMER_TOKEN
Content-Type: application/json

{
  "beatId": "BEAT_ID_FROM_STEP_2",
  "paymentDetails": {
    "phoneNumber": "+237670123456"
  }
}
```

**Expected Response**:
```json
{
  "success": true,
  "paymentPending": true,
  "message": "🧪 MOCK PAYMENT: Please approve on your phone (simulated)",
  "transactionId": "MOCK_BEAT_xxx",
  "transactionDbId": "mongoId",
  "beatId": "xxx",
  "paymentInfo": {
    "service": "MTN",
    "amount": 5000,
    "phoneNumber": "237670123456",
    "beatTitle": "Amazing Beat"
  }
}
```

**Save `transactionId` and `transactionDbId`!**

---

### Step 4: Check Backend Console

You should see:
```
🧪 ===== MOCK BEAT PURCHASE PAYMENT =====
Beat: Amazing Beat
Amount: 5000 FCFA
Buyer: Customer Name
Producer: Producer Name
Phone: +237670123456
====================================

✅ MOCK: Beat purchase payment initiated successfully
Transaction ID: MOCK_BEAT_xxx_yyy_timestamp
Service: MTN
```

---

### Step 5: Verify Payment

```http
POST http://localhost:5000/api/transactions/verify-purchase-payment
Authorization: Bearer YOUR_CUSTOMER_TOKEN
Content-Type: application/json

{
  "transactionId": "TRANSACTION_ID_FROM_STEP_3",
  "transactionDbId": "TRANSACTION_DB_ID_FROM_STEP_3",
  "beatId": "BEAT_ID_FROM_STEP_2"
}
```

**Expected Response**:
```json
{
  "success": true,
  "verified": true,
  "message": "Payment verified and beat purchase completed!",
  "purchase": {
    "beat": {
      "_id": "xxx",
      "title": "Amazing Beat",
      "status": "sold",
      "buyer": "customerId",
      "soldAt": "2025-10-31...",
      "deletionScheduledAt": "2025-11-01..."
    },
    "transaction": {
      "_id": "xxx",
      "amount": 5000,
      "commission": 500,
      "producerEarnings": 4500,
      "paymentStatus": "completed"
    },
    "downloadAvailableUntil": "2025-11-01T12:00:00.000Z"
  }
}
```

---

### Step 6: Verify Results

#### Check Beat Status
```http
GET http://localhost:5000/api/beats/BEAT_ID
```

Should show:
- `status: "sold"`
- `buyer: customerObjectId`
- `soldAt: timestamp`

#### Check Customer Purchases
```http
GET http://localhost:5000/api/transactions/my-purchases
Authorization: Bearer YOUR_CUSTOMER_TOKEN
```

Should include your purchase.

#### Check Producer Sales (Login as Producer)
```http
POST http://localhost:5000/api/auth/login
Content-Type: application/json

{
  "email": "producer@test.com",
  "password": "password123"
}
```

Then:
```http
GET http://localhost:5000/api/transactions/my-sales
Authorization: Bearer PRODUCER_TOKEN
```

Should show the sale with commission deducted.

---

## Expected Backend Console Output

```
Payment Service: 🧪 MOCK MODE (Testing)

🧪 ===== MOCK BEAT PURCHASE PAYMENT =====
Beat: Amazing Beat
Amount: 5000 FCFA
Buyer: John Customer
Producer: Jane Producer
Phone: +237670123456
====================================

✅ MOCK: Beat purchase payment initiated successfully
Transaction ID: MOCK_BEAT_beatId_buyerId_1761871234567
Service: MTN

🧪 ===== MOCK VERIFICATION =====
Verifying transaction: MOCK_BEAT_beatId_buyerId_1761871234567
✅ MOCK: Payment verified successfully
================================
```

---

## Success Indicators

### ✅ Payment Initiated Successfully
- Beat status changed to `payment_pending`
- Transaction created with `paymentStatus: "pending"`
- Response includes `transactionId` and `transactionDbId`

### ✅ Payment Verified Successfully
- Beat status changed to `sold`
- Transaction status changed to `completed`
- Producer revenue increased
- Customer's `purchasedBeats` array updated
- Notifications created for both parties

### ✅ Commission Calculated Correctly
```
Example (Producer on Pro Plan - 10% commission):
Beat Price:         5000 FCFA
Commission (10%):    500 FCFA
Producer Earnings:  4500 FCFA
```

---

## Testing Different Scenarios

### Test 1: Try to Buy Already Sold Beat
```http
POST /api/transactions/purchase
{
  "beatId": "ALREADY_SOLD_BEAT_ID",
  "paymentDetails": { "phoneNumber": "+237..." }
}
```

**Expected**: Error "This beat has already been sold"

### Test 2: Try to Buy Beat with Payment Pending
After initiating payment but before verifying, try to buy same beat with different account.

**Expected**: Error "A payment is already pending for this beat"

### Test 3: Concurrent Purchase Protection
Two customers try to buy same beat simultaneously.

**Expected**: First one locks it, second gets error

### Test 4: Different Producer Subscription Plans

**Free Plan (20% commission)**:
- Beat Price: 10,000 FCFA
- Commission: 2,000 FCFA
- Producer Gets: 8,000 FCFA

**Pro Plan (10% commission)**:
- Beat Price: 10,000 FCFA
- Commission: 1,000 FCFA
- Producer Gets: 9,000 FCFA

**Premium Plan (5% commission)**:
- Beat Price: 10,000 FCFA
- Commission: 500 FCFA
- Producer Gets: 9,500 FCFA

---

## Troubleshooting

### "Payment details required"
**Fix**: Include `paymentDetails.phoneNumber` in request body

### "Beat not found"
**Fix**: Use correct beat ID from Step 2

### "Transaction not found"
**Fix**: Use correct `transactionDbId` from purchase response

### "Unauthorized to verify this transaction"
**Fix**: Use the same customer account that initiated the purchase

### No console output
**Fix**: Check backend is running, look for errors in terminal

---

## Real Mode Testing (After MeSomb Activation)

### Change .env
```bash
USE_MOCK_PAYMENT=false
```

### Restart Backend
```bash
cd backend
npm start
```

### Expected Difference
- Real USSD prompt sent to phone
- Must approve with PIN
- Real money deducted
- Real payment verification with MeSomb

---

## Quick Commands

### Restart Backend
```bash
cd backend
npm start
```

### Check Environment
```bash
# In backend folder
node -e "console.log('Mock Mode:', process.env.USE_MOCK_PAYMENT)"
```

### View All Transactions (Admin)
```http
GET http://localhost:5000/api/transactions
Authorization: Bearer ADMIN_TOKEN
```

---

## Next Steps

1. ✅ Test purchase flow (you're here!)
2. ⏳ Implement frontend UI
3. ⏳ Test with real MeSomb sandbox
4. ⏳ Deploy to production
5. ⏳ Monitor and optimize

---

**Happy Testing!** 🚀

If everything works, your beat purchase payment system is ready!
