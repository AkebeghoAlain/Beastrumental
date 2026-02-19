#!/bin/bash

# Beastrumental Startup Script
echo "========================================="
echo "Starting Beastrumental Application"
echo "========================================="

# Check if MongoDB is running
echo "Checking MongoDB connection..."
if ! mongosh --eval "db.adminCommand('ping')" > /dev/null 2>&1; then
    echo "WARNING: MongoDB doesn't seem to be running."
    echo "Please start MongoDB before running this application."
    echo "On Ubuntu/Debian: sudo systemctl start mongod"
    echo "On macOS: brew services start mongodb-community"
fi

# Start backend
echo ""
echo "Starting backend server..."
cd backend
npm start &
BACKEND_PID=$!
echo "Backend started with PID: $BACKEND_PID"

# Wait for backend to be ready
sleep 3

# Start frontend
echo ""
echo "Starting frontend development server..."
cd ../frontend
pnpm run dev &
FRONTEND_PID=$!
echo "Frontend started with PID: $FRONTEND_PID"

echo ""
echo "========================================="
echo "Beastrumental is now running!"
echo "========================================="
echo "Backend API: http://localhost:5000"
echo "Frontend App: http://localhost:5173"
echo ""
echo "Press Ctrl+C to stop both servers"
echo "========================================="

# Wait for user interrupt
wait

