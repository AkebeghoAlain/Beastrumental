# Notification Badge Visual Guide

## Badge Appearance

### 1. No Unread Notifications
```
┌─────────────────────────────────────────┐
│  🔔  [Profile]  [Logout]                │
└─────────────────────────────────────────┘
```
**State**: No badge visible
**Condition**: `unreadCount === 0`

---

### 2. Single Unread Notification
```
┌─────────────────────────────────────────┐
│  🔔①  [Profile]  [Logout]               │
└─────────────────────────────────────────┘
```
**State**: Red badge with "1"
**Condition**: `unreadCount === 1`

---

### 3. Multiple Unread Notifications (2-9)
```
┌─────────────────────────────────────────┐
│  🔔⑤  [Profile]  [Logout]               │
└─────────────────────────────────────────┘
```
**State**: Red badge with exact count
**Condition**: `1 < unreadCount <= 9`

---

### 4. Many Unread Notifications (10+)
```
┌─────────────────────────────────────────┐
│  🔔9+  [Profile]  [Logout]              │
└─────────────────────────────────────────┘
```
**State**: Red badge with "9+"
**Condition**: `unreadCount > 9`

---

## Badge Design Specifications

### Size & Position
- **Badge Size**: 20px × 20px (h-5 w-5)
- **Position**: Top-right corner of bell icon
- **Offset**: -4px from top, -4px from right
- **Z-index**: Above bell icon

### Colors
- **Background**: Red 500 (`#ef4444`)
- **Text**: White (`#ffffff`)
- **Ring**: Background color (creates separation)

### Typography
- **Font Size**: 12px (text-xs) for 1-9
- **Font Size**: 10px (text-[10px]) for "9+"
- **Font Weight**: Bold
- **Alignment**: Centered

### Border & Effects
- **Border Radius**: 9999px (fully rounded)
- **Ring Width**: 2px
- **Ring Color**: Matches page background

---

## CSS Classes Used

```jsx
// Badge container
className="absolute -top-1 -right-1 h-5 w-5 bg-red-500 text-white text-xs font-bold rounded-full flex items-center justify-center ring-2 ring-background"

// For 9+ badge (smaller text)
className="absolute -top-1 -right-1 h-5 w-5 bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center ring-2 ring-background"
```

---

## Responsive Behavior

### Desktop (≥768px)
```
Header
├── Logo + Nav Links
└── [Bell Icon with Badge] [Profile] [Logout]
```

### Mobile (<768px)
```
Header
├── Logo
└── [Bell Icon with Badge] [Profile] [Logout] [Menu]
```

---

## Animation States

### On New Notification
Currently: Badge appears immediately
Future: Could add pulse animation

### On Click
- User clicks bell icon
- Navigates to notifications page
- Badge updates after viewing notifications

### On Mark as Read
- Count decreases by 1
- Badge updates immediately
- Disappears when count reaches 0

---

## User Interaction Flow

```
[User receives notification]
       ↓
[Badge appears with count]
       ↓
[User sees red badge]
       ↓
[User clicks bell icon]
       ↓
[Navigates to notifications page]
       ↓
[User marks notification as read]
       ↓
[Badge count decreases]
       ↓
[Badge disappears when count = 0]
```

---

## Real Examples

### Scenario 1: New Beat Purchase (Producer)
```
Time: 10:30 AM
Action: Customer buys your beat
Result: 🔔① appears immediately (within 30s)
```

### Scenario 2: Multiple Likes (Producer)
```
Time: 2:15 PM
Actions: 5 customers like your beats
Result: 🔔⑤ shows exact count
```

### Scenario 3: Heavy Activity Day (Producer)
```
Time: 8:00 PM
Actions: 15 notifications accumulated
Result: 🔔9+ indicates many notifications
```

### Scenario 4: Customer Purchase Confirmation
```
Time: 11:00 AM
Action: You purchase a beat
Result: 🔔① for purchase confirmation
```

---

## Accessibility

### Screen Readers
```html
<Button aria-label={`Notifications ${unreadCount > 0 ? `(${unreadCount} unread)` : ''}`}>
  <Bell />
  {/* Badge */}
</Button>
```

### Keyboard Navigation
- Bell icon is focusable
- Badge doesn't interfere with focus
- Can navigate with Tab key

### Color Contrast
- Red (#ef4444) on white text: ✅ WCAG AA compliant
- Visible against light and dark backgrounds

---

## Comparison: Badge Styles

### Option 1: Dot Badge (Not Used)
```
🔔•  ← Simple red dot
```
**Pros**: Minimal, subtle
**Cons**: Doesn't show count

### Option 2: Number Badge (Current)
```
🔔③  ← Shows count
```
**Pros**: Informative, clear
**Cons**: Takes more space

### Option 3: Pill Badge (Not Used)
```
🔔[3]  ← Rectangular badge
```
**Pros**: More space for text
**Cons**: Less common, harder to align

---

## Theme Support

### Light Mode
```
Background: White/Light Gray
Badge: Red (#ef4444)
Text: White
Ring: White/Light Gray (matches background)
```

### Dark Mode (Future)
```
Background: Dark Gray/Black
Badge: Red (#ef4444) 
Text: White
Ring: Dark Gray/Black (matches background)
```

The red badge color works well in both themes!

---

## Browser Compatibility

✅ **Supported Browsers:**
- Chrome/Edge 90+
- Firefox 88+
- Safari 14+
- Opera 76+

✅ **Mobile Browsers:**
- iOS Safari 14+
- Chrome Mobile 90+
- Samsung Internet 14+

---

## Performance Notes

### Rendering Cost
- **Very Low**: Small conditional component
- **No animation**: Static appearance (for now)
- **Minimal re-renders**: Only when count changes

### Memory Usage
- **Negligible**: Single number stored in context
- **No leaks**: Proper cleanup on unmount

---

## Quick Reference

| Unread Count | Badge Display | CSS Class |
|--------------|---------------|-----------|
| 0            | Hidden        | N/A       |
| 1            | `1`           | `text-xs` |
| 2-9          | `2-9`         | `text-xs` |
| 10+          | `9+`          | `text-[10px]` |

---

This visual guide helps developers and designers understand exactly how the notification badge should appear and behave in different scenarios!
