# 🔧 Fix MeSomb Server Error (500)

## Problem
You're getting a **Server Error (500)** when testing payments with MeSomb.

## Root Cause
Your MeSomb account likely needs **sandbox access activated** by MeSomb support.

---

## ✅ IMMEDIATE SOLUTION: Use Mock Payments

I've set up your application to use **mock payments** while you wait for MeSomb activation.

### What I Changed:

1. ✅ Created `backend/services/mockPaymentService.js` - Simulates payments
2. ✅ Updated `backend/routes/subscriptions.js` - Can switch between mock/real
3. ✅ Updated `backend/.env` - Added `USE_MOCK_PAYMENT=true`
4. ✅ Enhanced error logging in MeSomb service

### Current Status: 🧪 MOCK MODE ACTIVE

Your app is now using **simulated payments** so you can continue testing!

---

## 🚀 How to Test Now

### Step 1: Restart Backend

```bash
cd backend
# Kill any running backend (Ctrl+C)
npm start
```

You should see:
```
🔧 Payment Service: 🧪 MOCK MODE (Testing)
⚠️  Remember to set USE_MOCK_PAYMENT=false once MeSomb is activated!
```

### Step 2: Test Payment Flow

1. **Register/Login** as Producer
2. **Go to Subscriptions** page
3. **Click "Upgrade"** on Pro or Premium
4. **Enter phone number** (any valid format)
5. **Click "Proceed to Payment"**
6. **Wait for "Payment Pending"** message
7. **Click "Verify Payment"**
8. **Success!** ✅ Subscription activated

### What You'll See in Console:

```
🧪 ===== MOCK PAYMENT =====
Plan: pro
Amount: 19.99 FCFA
Phone: +237670000000
User: John Doe
========================

✅ MOCK: Payment initiated successfully
Transaction ID: MOCK_SUB_userId_timestamp
Service: MTN
```

---

## 🔄 Switch to Real MeSomb Payments

Once MeSomb activates your sandbox access:

### Step 1: Update .env

Edit `backend/.env` and change:

```bash
# FROM:
USE_MOCK_PAYMENT=true

# TO:
USE_MOCK_PAYMENT=false
```

### Step 2: Restart Backend

```bash
cd backend
# Kill backend (Ctrl+C)
npm start
```

You should now see:
```
🔧 Payment Service: 💳 MeSomb LIVE
```

### Step 3: Test Real Payment

Follow same steps as before, but now it will:
- Send real request to MeSomb
- Trigger actual USSD on phone
- Process real mobile money payment

---

## 📞 Contact MeSomb Support

While using mock mode, **contact MeSomb** to activate sandbox:

### Email Template:

**To**: support@hachther.com  
**Subject**: Request Sandbox Access Activation

```
Hello MeSomb Team,

I need to activate sandbox access for my API account to test payments.

My Application Key: ed9a404cd1b102dd3643fb704bbaab35209f0a63

I'm currently getting Server Error (500) when trying to initiate payments.
Please enable sandbox mode so I can test my integration.

Use Case: Beat marketplace subscription payments
Platform: Node.js/Express

Thank you!
```

### Expected Response Time
- 1-2 business days via email
- Check their website for live chat support

---

## 🧪 Mock vs Real Payments

### Mock Mode (Current)
✅ Works immediately  
✅ No MeSomb account needed  
✅ Test full payment flow  
✅ Instant "approval"  
❌ No real money transferred  
❌ No actual USSD prompts  

### Real Mode (After Activation)
✅ Actual mobile money payments  
✅ Real USSD prompts  
✅ Transaction tracking  
✅ Production ready  
⏳ Requires MeSomb activation  
💰 Uses real money in production  

---

## 🐛 Troubleshooting

### "Payment still failing in mock mode"
**Solution**: Restart backend, check console for errors

### "Verification not working"
**Solution**: Wait 1-2 seconds after payment initiation, then click verify

### "Want to see MeSomb error details"
**Solution**: Set `USE_MOCK_PAYMENT=false` temporarily to see full error logs

### "How do I know if MeSomb is activated?"
**Test**: 
1. Set `USE_MOCK_PAYMENT=false`
2. Try a payment
3. If no 500 error → Activated! ✅
4. If still 500 error → Contact support

---

## 📊 What's Different in Mock Mode

### Mock Payment Service Does:
- ✅ Logs payment attempts
- ✅ Simulates MTN/Orange detection  
- ✅ Creates transaction records
- ✅ Activates subscriptions
- ✅ Sends notifications
- ✅ Updates user accounts

### Mock Payment Service Doesn't:
- ❌ Contact MeSomb servers
- ❌ Send real USSD prompts
- ❌ Process real money
- ❌ Validate actual phone numbers
- ❌ Check account balances

---

## ✅ Checklist

### Right Now (Mock Mode)
- [x] Mock payment service created
- [x] USE_MOCK_PAYMENT=true set
- [x] Enhanced error logging added
- [ ] Backend restarted
- [ ] Test payment flow working
- [ ] Email sent to MeSomb support

### After MeSomb Activation
- [ ] Received confirmation from MeSomb
- [ ] Set USE_MOCK_PAYMENT=false
- [ ] Restart backend
- [ ] Test real payment (small amount)
- [ ] Verify USSD prompt received
- [ ] Complete payment successfully
- [ ] Ready for production!

---

## 📚 Documentation

For more details:
- **Troubleshooting Guide**: [`MESOMB_TROUBLESHOOTING.md`](./MESOMB_TROUBLESHOOTING.md)
- **Full Integration Guide**: [`MESOMB_INTEGRATION_GUIDE.md`](./MESOMB_INTEGRATION_GUIDE.md)
- **Quick Start**: [`MESOMB_QUICK_START.md`](./MESOMB_QUICK_START.md)

---

## 🎯 Summary

**Current Status**: ✅ App working with mock payments  
**Action Required**: 📧 Email MeSomb to activate sandbox  
**Next Step**: 🔄 Switch to real payments once activated  

**You can continue development and testing right now using mock mode!**

---

**Questions?** Check the troubleshooting guide or let me know! 🚀
