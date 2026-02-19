# Beastrumental Installation Guide

## Prerequisites

Before installing Beastrumental, ensure you have the following installed on your system:

1. **Node.js** (v18 or higher)
   - Download from: https://nodejs.org/
   - Verify installation: `node --version`

2. **npm** (comes with Node.js)
   - Verify installation: `npm --version`

3. **pnpm** (for frontend)
   - Install: `npm install -g pnpm`
   - Verify installation: `pnpm --version`

4. **MongoDB**
   - **Option 1 - Local Installation:**
     - Ubuntu/Debian: `sudo apt-get install mongodb`
     - macOS: `brew install mongodb-community`
     - Windows: Download from https://www.mongodb.com/try/download/community
   
   - **Option 2 - MongoDB Atlas (Cloud):**
     - Create free account at https://www.mongodb.com/cloud/atlas
     - Create a cluster and get connection string
     - Update `backend/.env` with your connection string

## Installation Steps

### 1. Extract the Application

```bash
unzip beastrumental.zip
cd beastrumental
```

### 2. Set Up MongoDB

**For Local MongoDB:**
```bash
# Ubuntu/Debian
sudo systemctl start mongod
sudo systemctl enable mongod

# macOS
brew services start mongodb-community

# Windows
# Start MongoDB service from Services panel
```

**For MongoDB Atlas:**
- Edit `backend/.env`
- Replace `MONGODB_URI` with your Atlas connection string:
```
MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/beastrumental
```

### 3. Install Backend Dependencies

```bash
cd backend
npm install
```

### 4. Install Frontend Dependencies

```bash
cd ../frontend
pnpm install
```

### 5. Configure Environment Variables

Backend environment variables are already configured in `backend/.env`:
```
PORT=5000
MONGODB_URI=mongodb://localhost:27017/beastrumental
JWT_SECRET=beastrumental_jwt_secret_key_2025
JWT_EXPIRE=7d
```

Frontend environment variables are already configured in `frontend/.env`:
```
VITE_API_URL=http://localhost:5000/api
```

**Note:** For production, update these values with secure credentials.

## Running the Application

### Option 1: Using the Startup Script (Recommended)

```bash
cd /path/to/beastrumental
./start.sh
```

This will start both backend and frontend servers.

### Option 2: Manual Start

**Terminal 1 - Backend:**
```bash
cd backend
npm start
```

**Terminal 2 - Frontend:**
```bash
cd frontend
pnpm run dev
```

## Accessing the Application

Once both servers are running:

- **Frontend:** http://localhost:5173
- **Backend API:** http://localhost:5000
- **API Health Check:** http://localhost:5000/api/health

## Creating Your First Admin User

Since admin users cannot be created through the registration page, you have two options:

### Option 1: Using MongoDB Shell

```bash
mongosh
use beastrumental

# Create admin user
db.users.insertOne({
  name: "Admin User",
  email: "admin@beastrumental.com",
  password: "$2a$10$YourHashedPasswordHere", // Use bcrypt to hash
  role: "admin",
  isEmailVerified: true,
  createdAt: new Date()
})
```

### Option 2: Temporarily Modify Registration

1. Register a normal user through the app
2. Use MongoDB to update their role:
```bash
mongosh
use beastrumental
db.users.updateOne(
  { email: "your@email.com" },
  { $set: { role: "admin" } }
)
```

## Testing the Application

### Create Test Users

1. **Customer Account:**
   - Go to http://localhost:5173/register
   - Choose "Buy Beats"
   - Fill in details and register

2. **Producer Account:**
   - Go to http://localhost:5173/register
   - Choose "Sell Beats"
   - Fill in details and register

### Test Workflow

1. **As Producer:**
   - Login with producer account
   - Upload a beat (title, genre, BPM, price, audio file)
   - View dashboard analytics

2. **As Customer:**
   - Login with customer account
   - Browse beats
   - Add beat to cart
   - Complete simulated purchase
   - Download purchased beat

3. **As Admin:**
   - Login with admin account
   - View dashboard statistics
   - Manage users and beats
   - Handle support requests

## Troubleshooting

### MongoDB Connection Error

**Error:** `MongoDB connection error`

**Solution:**
- Ensure MongoDB is running: `sudo systemctl status mongod`
- Check connection string in `backend/.env`
- For Atlas, ensure IP is whitelisted

### Port Already in Use

**Error:** `Port 5000 is already in use`

**Solution:**
- Change port in `backend/.env`: `PORT=5001`
- Update frontend API URL in `frontend/.env`: `VITE_API_URL=http://localhost:5001/api`

### Frontend Build Errors

**Error:** `Module not found` or dependency errors

**Solution:**
```bash
cd frontend
rm -rf node_modules pnpm-lock.yaml
pnpm install
```

### File Upload Issues

**Error:** Beats not uploading

**Solution:**
- Ensure `backend/uploads` directory exists
- Check file size (max 50MB)
- Verify file format (MP3 or WAV for audio, JPG/PNG for cover)

## Production Deployment

For production deployment:

1. **Build Frontend:**
```bash
cd frontend
pnpm run build
```

2. **Set Production Environment Variables:**
- Update `MONGODB_URI` with production database
- Change `JWT_SECRET` to a secure random string
- Set `NODE_ENV=production`

3. **Use Process Manager:**
```bash
npm install -g pm2
cd backend
pm2 start server.js --name beastrumental-api
```

4. **Deploy Frontend:**
- Upload `frontend/dist` to hosting service (Vercel, Netlify, etc.)
- Update API URL to production backend

## Support

For issues or questions:
- Check the README.md file
- Review error logs in terminal
- Use the Help & Support page in the application

## Next Steps

1. Create your first accounts (customer, producer, admin)
2. Upload test beats as a producer
3. Make test purchases as a customer
4. Explore the admin dashboard
5. Customize the application for your needs

Enjoy using Beastrumental! 🎵

