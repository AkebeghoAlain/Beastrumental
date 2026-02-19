# Notification Badge Feature

## Overview
A red notification badge with count indicator has been implemented on the notification bell icon in the header navigation. The badge displays the number of unread notifications and updates in real-time.

## Features Implemented

### 1. NotificationContext (`frontend/src/contexts/NotificationContext.jsx`)
A new React Context to manage notification state globally across the application.

**Features:**
- Tracks unread notification count
- Polls for new notifications every 30 seconds
- Provides methods to refresh and reset the count
- Automatically clears when user logs out

**API:**
```javascript
const { unreadCount, fetchUnreadCount, markAsRead, resetUnreadCount } = useNotifications();
```

### 2. Visual Badge Indicator
Located on the notification bell icon in the header navigation.

**Badge Variations:**
- **No notifications**: No badge shown
- **1-9 unread**: Shows exact number in red circular badge
- **10+ unread**: Shows "9+" in red circular badge

**Styling:**
- Red background (`bg-red-500`)
- White text
- Circular shape
- Ring border to stand out against any background
- Positioned at top-right corner of bell icon

### 3. Real-time Updates

**Automatic Polling:**
- Checks for new notifications every 30 seconds
- Only active when user is logged in
- Stops polling when user logs out

**Manual Updates:**
- Refreshes when user marks notification as read
- Refreshes when user marks all as read
- Refreshes when notifications page loads

### 4. Integration Points

**Updated Files:**
1. `frontend/src/App.jsx` - Added NotificationProvider wrapper
2. `frontend/src/components/Layout.jsx` - Added badge to Bell icon
3. `frontend/src/pages/NotificationsPage.jsx` - Integrated with context
4. `frontend/src/contexts/NotificationContext.jsx` - New context created

## Usage

### For Users
1. **See unread count**: Look at the notification bell icon in the header
2. **Number badge**: Shows exact count (1-9) or "9+" for more
3. **Click to view**: Click bell icon to go to notifications page
4. **Auto-updates**: Badge updates automatically every 30 seconds
5. **Mark as read**: Badge count decreases when you mark notifications as read

### For Developers

**Access notification count in any component:**
```javascript
import { useNotifications } from '../contexts/NotificationContext';

function MyComponent() {
  const { unreadCount, fetchUnreadCount } = useNotifications();
  
  // Use unreadCount in your component
  // Call fetchUnreadCount() to manually refresh
}
```

**Manually trigger a refresh:**
```javascript
const { fetchUnreadCount } = useNotifications();

// After an action that might create notifications
await someAction();
fetchUnreadCount();
```

## Technical Details

### Backend API
Uses existing endpoint: `GET /users/notifications`

**Response includes:**
```javascript
{
  success: true,
  count: 10,
  unreadCount: 3,  // This is what we use
  notifications: [...]
}
```

### Polling Strategy
- **Interval**: 30 seconds
- **Active**: Only when user is authenticated
- **Cleanup**: Automatically stops on logout or component unmount

### Performance Considerations
- Lightweight API call (only fetches count, not full notification data)
- Polling is cancelled when user navigates away
- Uses React Context to prevent unnecessary re-renders
- Badge only shows when count > 0 (conditional rendering)

## Badge Display Logic

```javascript
{unreadCount > 0 && (
  <>
    {unreadCount <= 9 ? (
      // Show exact number (1-9)
      <span className="...">
        {unreadCount}
      </span>
    ) : (
      // Show "9+" for 10 or more
      <span className="...">
        9+
      </span>
    )}
  </>
)}
```

## Testing

### Manual Testing Steps

1. **Create a notification:**
   - As a customer, like a beat
   - As a producer, receive a purchase notification
   - Wait up to 30 seconds for badge to appear

2. **Verify badge appears:**
   - Check bell icon in header
   - Should see red badge with number

3. **Test count accuracy:**
   - Create multiple notifications
   - Verify badge shows correct count
   - Verify "9+" appears for 10+ notifications

4. **Test mark as read:**
   - Click bell icon to view notifications
   - Mark one notification as read
   - Badge count should decrease by 1

5. **Test mark all as read:**
   - Click "Mark All Read" button
   - Badge should disappear

6. **Test polling:**
   - Wait 30 seconds without refreshing
   - New notifications should appear in badge

7. **Test logout:**
   - Badge should disappear on logout
   - Should reappear on login if unread notifications exist

### Automated Testing Ideas

```javascript
// Example test cases
describe('Notification Badge', () => {
  it('should show badge when unread count > 0');
  it('should hide badge when unread count = 0');
  it('should show exact count for 1-9 notifications');
  it('should show "9+" for 10+ notifications');
  it('should poll every 30 seconds');
  it('should stop polling on logout');
  it('should update when notifications are marked as read');
});
```

## Future Enhancements

### Possible Improvements:
1. **WebSocket Integration**: Real-time updates without polling
2. **Notification Sound**: Play sound when new notification arrives
3. **Browser Notifications**: Native OS notifications
4. **Animation**: Pulse or shake animation when new notification arrives
5. **Notification Grouping**: Show different badges for different notification types
6. **Read receipts**: Track when user actually viewed notification
7. **Notification preferences**: Let users control polling frequency

### Performance Optimizations:
1. **Exponential backoff**: Increase polling interval when no new notifications
2. **Visibility API**: Only poll when tab is active
3. **Service Worker**: Background sync for notifications
4. **Local caching**: Cache notification state in localStorage

## Troubleshooting

### Badge not appearing
- **Check**: User is logged in
- **Check**: Backend is running and accessible
- **Check**: User has unread notifications in database
- **Verify**: Console for API errors

### Count not updating
- **Check**: Polling is active (every 30s)
- **Check**: Network requests in DevTools
- **Try**: Manually refresh notifications page
- **Verify**: Backend returns correct unreadCount

### Badge shows wrong number
- **Check**: Database notification isRead status
- **Try**: Clear localStorage and re-login
- **Verify**: Backend query logic for unread count

### Polling issues
- **Check**: No JavaScript errors in console
- **Check**: useEffect cleanup is working
- **Verify**: Interval is being set correctly

## Code Structure

```
frontend/
├── src/
│   ├── contexts/
│   │   ├── AuthContext.jsx           # User authentication
│   │   └── NotificationContext.jsx   # NEW: Notification management
│   ├── components/
│   │   └── Layout.jsx                # UPDATED: Badge display
│   ├── pages/
│   │   └── NotificationsPage.jsx     # UPDATED: Context integration
│   └── App.jsx                       # UPDATED: Provider wrapper
```

## Summary

The notification badge feature provides users with real-time awareness of unread notifications through:
- **Visual indicator**: Red badge with count
- **Smart display**: Shows exact count or "9+" for many
- **Auto-updates**: Polls every 30 seconds
- **User feedback**: Updates when notifications are read
- **Clean design**: Matches app's design system

This improves user engagement by making it obvious when there are new notifications without requiring users to manually check the notifications page.
