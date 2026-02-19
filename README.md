# Beastrumental - Online Beat Store

A full-stack web application for buying and selling exclusive beats. Built with React, Node.js, Express, and MongoDB.

## Features

### For Customers
- Browse and search beats by genre, BPM, and price
- Preview beats before purchase
- Like and save favorite beats
- Simulated purchase with shopping cart
- Download purchased beats within 24 hours
- Leave reviews for producers

### For Producers
- Upload beats (MP3/WAV) with metadata
- Three subscription tiers (Free, Pro, Premium)
- Analytics dashboard (sales, revenue, likes, plays)
- Manage beat catalog
- Simulated earnings withdrawal
- Browse other producers' beats

### For Admins
- Dashboard with platform statistics
- User management
- Beat management
- Transaction monitoring
- Support request handling

## Tech Stack

**Frontend:**
- React 19
- TailwindCSS
- shadcn/ui components
- Axios for API calls
- React Router for navigation

**Backend:**
- Node.js
- Express.js
- MongoDB with Mongoose
- JWT authentication
- Multer for file uploads
- bcrypt for password hashing

## Installation

### Prerequisites
- Node.js (v18 or higher)
- MongoDB (local or cloud instance)
- npm or pnpm

### Backend Setup

1. Navigate to the backend directory:
```bash
cd backend
```

2. Install dependencies:
```bash
npm install
```

3. Configure environment variables:
Edit `.env` file with your MongoDB connection string:
```
PORT=5000
MONGODB_URI=mongodb://localhost:27017/beastrumental
JWT_SECRET=beastrumental_jwt_secret_key_2025
JWT_EXPIRE=7d
```

4. Start the backend server:
```bash
npm start
```

The backend API will run on `http://localhost:5000`

### Frontend Setup

1. Navigate to the frontend directory:
```bash
cd frontend
```

2. Install dependencies:
```bash
pnpm install
```

3. Configure environment variables:
The `.env` file is already configured:
```
VITE_API_URL=http://localhost:5000/api
```

4. Start the development server:
```bash
pnpm run dev
```

The frontend will run on `http://localhost:5173`

## Default Users

You can create users through the registration page. Choose your role:
- **Customer**: Browse and purchase beats
- **Producer**: Upload and sell beats
- **Admin**: Manage the platform

To create an admin user, you'll need to manually update the database or modify the registration endpoint temporarily.

## Usage

### Customer Workflow
1. Register as a customer
2. Browse available beats
3. Add beats to cart
4. Proceed to checkout (simulated payment)
5. Download purchased beats within 24 hours

### Producer Workflow
1. Register as a producer
2. Upload beats with title, genre, BPM, price, and audio file
3. View analytics on dashboard
4. Manage subscription plan
5. Withdraw earnings (simulated)

### Admin Workflow
1. Login as admin
2. View platform statistics
3. Manage users and beats
4. Monitor transactions
5. Handle support requests

## Key Features

### Exclusive Beat Sales
- Each beat can only be sold once
- Beats are automatically marked as "Sold" after purchase
- Sold beats are hidden from public view
- Beats are automatically deleted 24 hours after sale

### Subscription Plans

**Free Plan**
- Upload up to 5 beats
- 20% commission per sale
- Basic analytics

**Pro Plan**
- Upload up to 50 beats
- 10% commission per sale
- Advanced analytics
- Featured listing

**Premium Plan**
- Unlimited beat uploads
- 5% commission per sale
- Full analytics dashboard
- Homepage priority placement

### Simulated Features
- All payments are simulated (no real payment gateway)
- Withdrawals are simulated
- Email notifications are logged but not sent

## File Structure

```
beastrumental/
├── backend/
│   ├── models/          # Mongoose schemas
│   ├── routes/          # API routes
│   ├── middleware/      # Authentication middleware
│   ├── uploads/         # Uploaded files
│   ├── server.js        # Express server
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── components/  # React components
│   │   ├── contexts/    # React contexts
│   │   ├── pages/       # Page components
│   │   ├── services/    # API services
│   │   └── App.jsx      # Main app component
│   └── package.json
└── README.md
```

## API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login user
- `GET /api/auth/me` - Get current user

### Beats
- `GET /api/beats` - Get all beats (with filters)
- `POST /api/beats/upload` - Upload beat (Producer)
- `GET /api/beats/:id` - Get single beat
- `PUT /api/beats/:id` - Update beat (Producer)
- `DELETE /api/beats/:id` - Delete beat (Producer)
- `POST /api/beats/:id/like` - Like/unlike beat

### Transactions
- `POST /api/transactions/purchase` - Purchase beat (Customer)
- `GET /api/transactions/my-purchases` - Get purchases (Customer)
- `GET /api/transactions/my-sales` - Get sales (Producer)
- `POST /api/transactions/withdraw` - Withdraw funds (Producer)

### Subscriptions
- `GET /api/subscriptions/plans` - Get all plans
- `GET /api/subscriptions/my-plan` - Get current plan (Producer)
- `POST /api/subscriptions/upgrade` - Upgrade plan (Producer)

### Admin
- `GET /api/admin/dashboard` - Get dashboard stats
- `GET /api/admin/users` - Get all users
- `DELETE /api/admin/users/:id` - Delete user
- `GET /api/admin/beats` - Get all beats
- `DELETE /api/admin/beats/:id` - Delete beat
- `GET /api/admin/support-requests` - Get support requests
- `PUT /api/admin/support-requests/:id` - Update support request

## Development Notes

- This is an MVP (Minimum Viable Product) with simulated payments
- File uploads are stored locally in the `backend/uploads` directory
- MongoDB is required for data persistence
- CORS is enabled for local development

## Future Enhancements

- Real payment gateway integration (Stripe, PayPal)
- Email notification system
- Audio player with waveform visualization
- Advanced search and filtering
- Producer profiles and portfolios
- Beat licensing options
- Social features (comments, shares)
- Mobile app

## License

This project is for demonstration purposes.

## Support

For issues or questions, use the Help & Support page in the application.

