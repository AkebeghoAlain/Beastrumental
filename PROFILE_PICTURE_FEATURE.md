# Profile Picture Upload Feature

## Overview
Profile picture upload functionality has been implemented for both customers and producers in the Beastrumental application.

## Features Implemented

### Backend (API)
1. **Multer Configuration** - Configured file upload handling for profile pictures
   - Location: `backend/routes/users.js`
   - Upload directory: `backend/uploads/profile-pictures/`
   - File size limit: 5MB
   - Allowed formats: JPEG, JPG, PNG, GIF

2. **API Endpoints**
   - `POST /api/users/profile-picture` - Upload/Update profile picture
   - `DELETE /api/users/profile-picture` - Delete profile picture
   - Updated `GET /api/users/producer/:producerId` - Now includes profilePicture field

3. **Database**
   - User model already includes `profilePicture` field (stores file path)

### Frontend (UI)

1. **ProfileSettings.jsx** - Updated with profile picture management
   - Image preview before upload
   - Camera icon overlay for upload prompt
   - Upload button (appears after selecting image)
   - Delete button (for existing profile pictures)
   - Real-time preview
   - 5MB file size validation

2. **Layout.jsx** - Updated header navigation
   - Displays profile picture in top navigation
   - Falls back to User icon if no picture

3. **ProducerProfile.jsx** - Customer view of producer profiles
   - Displays producer profile pictures
   - Falls back to User icon if no picture

4. **ProducerProfileView.jsx** - Producer view of other producers
   - Displays profile pictures
   - Falls back to User icon if no picture

## How to Test

### Prerequisites
1. Ensure backend server is running on port 5000
2. Ensure frontend server is running (usually port 5173)
3. Have a user account (customer or producer)

### Testing Steps

#### For Customers:
1. Log in as a customer
2. Navigate to Profile Settings (click the user icon in top-right)
3. Hover over the profile picture area - camera icon should appear
4. Click the camera icon to select an image
5. After selecting, click "Upload Picture" button
6. Verify the image appears in:
   - Profile settings page
   - Top navigation bar

7. Test deletion:
   - Click "Delete Picture" button
   - Confirm deletion
   - Verify picture is removed

#### For Producers:
1. Log in as a producer
2. Follow the same steps as customers above
3. Additionally verify picture appears in:
   - Other users viewing your producer profile
   - Producer profile pages

### Test Cases

✅ **Upload Tests:**
- [ ] Upload JPEG image (< 5MB)
- [ ] Upload PNG image (< 5MB)
- [ ] Upload GIF image (< 5MB)
- [ ] Try uploading file > 5MB (should show error)
- [ ] Try uploading non-image file (should show error)

✅ **Display Tests:**
- [ ] Picture shows in Profile Settings
- [ ] Picture shows in top navigation
- [ ] Picture shows in producer profile (for producers)
- [ ] Picture shows correctly for other users viewing profile

✅ **Update Tests:**
- [ ] Upload new picture (should replace old one)
- [ ] Old picture file is deleted from server

✅ **Delete Tests:**
- [ ] Delete picture successfully
- [ ] Picture removed from all UI locations
- [ ] File deleted from server

✅ **Fallback Tests:**
- [ ] User icon shows when no picture uploaded
- [ ] No errors when profilePicture is null/undefined

## API Testing with cURL

### Upload Profile Picture
```bash
curl -X POST http://localhost:5000/api/users/profile-picture \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -F "profilePicture=@/path/to/your/image.jpg"
```

### Delete Profile Picture
```bash
curl -X DELETE http://localhost:5000/api/users/profile-picture \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

### Get User Profile (with picture)
```bash
curl -X GET http://localhost:5000/api/users/profile \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

## File Structure
```
backend/
├── routes/
│   └── users.js                    # Profile picture upload routes
├── models/
│   └── User.js                     # User model (already has profilePicture field)
└── uploads/
    └── profile-pictures/           # Storage for profile pictures

frontend/
├── src/
│   ├── pages/
│   │   ├── ProfileSettings.jsx     # Profile picture management UI
│   │   ├── customer/
│   │   │   └── ProducerProfile.jsx # Shows producer profile pictures
│   │   └── producer/
│   │       └── ProducerProfileView.jsx # Shows producer profile pictures
│   └── components/
│       └── Layout.jsx              # Shows profile picture in navigation
└── .env                            # Environment variables (VITE_API_URL)
```

## Troubleshooting

### Issue: Images not displaying
- **Check:** Ensure backend server is serving static files from `/uploads`
- **Verify:** `app.use('/uploads', express.static(path.join(__dirname, 'uploads')));` exists in `server.js`

### Issue: Upload fails with "File too large"
- **Solution:** Image must be under 5MB. Reduce file size or compress image.

### Issue: Upload fails with file type error
- **Solution:** Only JPEG, JPG, PNG, and GIF formats are supported.

### Issue: Picture not updating in UI
- **Check:** Clear browser cache and reload
- **Verify:** AuthContext is properly updating user state after upload

### Issue: 404 when accessing uploaded images
- **Check:** Verify uploads directory exists: `backend/uploads/profile-pictures/`
- **Verify:** VITE_API_URL is set correctly in frontend/.env

## Environment Variables

### Frontend (.env)
```
VITE_API_URL=http://localhost:5000
```

## Security Considerations
- ✅ File size limit (5MB) prevents large uploads
- ✅ File type validation (images only)
- ✅ Authentication required for upload/delete
- ✅ User can only manage their own profile picture
- ✅ Old images are deleted when uploading new ones

## Future Enhancements (Optional)
- Image compression/resizing on upload
- Crop functionality before upload
- Profile picture for admin users
- Profile picture in beat cards (show producer picture)
- Image optimization (WebP format)
