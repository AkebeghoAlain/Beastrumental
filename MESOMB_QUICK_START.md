# MeSomb Quick Start Guide

## 🚀 Get Started in 5 Minutes

### Step 1: Get MeSomb Credentials

1. Go to https://mesomb.hachther.com/
2. Sign up or log in
3. Navigate to **Settings** → **API Keys**
4. Copy your credentials

### Step 2: Configure Environment

Edit `backend/.env` and add:

```bash
MESOMB_APPLICATION_KEY=your_application_key_here
MESOMB_ACCESS_KEY=your_access_key_here  
MESOMB_SECRET_KEY=your_secret_key_here
MESOMB_ENVIRONMENT=sandbox
```

### Step 3: Start the Application

```bash
# Terminal 1 - Backend
cd backend
npm install
npm start

# Terminal 2 - Frontend  
cd frontend
pnpm install
pnpm run dev
```

### Step 4: Test Payment Flow

1. Open http://localhost:5173
2. Register as a **Producer** (include phone number!)
3. Go to **Subscriptions**
4. Click **Upgrade** on Pro or Premium plan
5. Enter your phone number (e.g., +237 670000000)
6. Click **Proceed to Payment**
7. Check your phone for USSD prompt
8. Approve the payment
9. Click **Verify Payment** button
10. ✅ Subscription activated!

## 📱 Test Phone Numbers

**MTN Mobile Money**: +237 67X XXX XXX, 650-654, 68X

**Orange Money**: +237 69X XXX XXX, 655-659

## ✅ Verification Checklist

- [ ] MeSomb credentials added to `.env`
- [ ] Backend starts without errors
- [ ] Frontend loads subscription page
- [ ] Payment form appears for paid plans
- [ ] Phone number pre-filled from profile
- [ ] Payment pending status shows
- [ ] Verify button works
- [ ] Subscription activates after payment

## 🐛 Quick Troubleshooting

**"MeSomb credentials not configured"**
→ Check your `.env` file has all three keys

**"Payment failed"**
→ Check console logs, verify phone number format

**"Payment pending forever"**
→ Click verify button after approving on phone

**Backend won't start**
→ Run `npm install` in backend folder

## 📚 Full Documentation

See [`MESOMB_INTEGRATION_GUIDE.md`](./MESOMB_INTEGRATION_GUIDE.md) for complete documentation.

## 🎯 What's Included

✅ Complete MeSomb payment integration
✅ MTN Mobile Money support
✅ Orange Money support  
✅ Automatic operator detection
✅ Payment verification system
✅ Transaction tracking
✅ User notifications
✅ Error handling
✅ Sandbox & production modes

## 🔄 Payment Flow

```
User selects plan → Enters phone → Approves payment → Verifies → Subscription active
```

## 💡 Key Features

- **Automatic Detection**: Identifies MTN vs Orange Money
- **Real-time Status**: Shows payment pending state
- **One-click Verification**: Simple button to confirm payment
- **Secure**: All credentials in environment variables
- **Production Ready**: Switch to production mode anytime

## 🌟 Next Steps

1. Test in sandbox mode
2. Get production credentials
3. Update `.env` to production
4. Deploy and go live!

---

Need help? Check the full guide or contact MeSomb support.
