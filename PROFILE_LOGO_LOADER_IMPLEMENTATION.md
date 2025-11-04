# Profile & Logo Upload Implementation - Complete

## ✅ All Three Requirements Implemented Precisely

### 1. Profile Updates Use Profile API (Not Settings API)

#### Backend Changes:

**User Model (`backend/models/User.js`)**
- Added `profilePhoto` field to store profile photo path

**User Routes (`backend/routes/users.js`)**
- Added multer configuration for profile photos
- Upload directory: `uploads/profiles/`
- Allowed formats: JPEG, JPG, PNG, GIF
- Max size: 5MB
- **New Endpoint**: `POST /api/users/profile/photo`
  - Requires authentication
  - Handles profile photo upload
  - Automatically deletes old photo when uploading new one
  - Returns updated user data

#### Frontend Changes:

**Settings Page (`frontend/src/pages/Settings.jsx`)**
- Profile photo now displayed in Avatar with actual image
- Added `handleProfilePhotoUpload` function
- Upload uses `customRequest` to call profile API endpoint
- Shows loading spinner during upload
- Updates localStorage and dispatches `userUpdated` event
- Photo preview updates immediately after upload

**Profile Photo Upload Flow:**
1. User clicks "Change Profile Photo" button
2. File selected → `handleProfilePhotoUpload` called
3. FormData created with photo file
4. POST to `/api/users/profile/photo` endpoint
5. Backend validates, saves file, updates User model
6. Frontend updates localStorage, user state, and UI
7. All components listening for `userUpdated` event refresh

---

### 2. Global Ant Design Loader Added to Website

#### Implementation:

**App.jsx Changes:**
- Created `LoadingContext` using React Context API
- Added `globalLoading` state
- Wrapped entire app in `<Spin>` component with `fullscreen` prop
- Custom spinner using `LoadingOutlined` icon (48px size)
- Context provider exposes `setGlobalLoading` to all components

**LoadingContext API:**
```javascript
import { LoadingContext } from '../App';

// In any component:
const { setGlobalLoading } = useContext(LoadingContext);

// Show loader
setGlobalLoading(true);

// Hide loader
setGlobalLoading(false);
```

**Usage in Settings.jsx:**
- Profile photo upload shows global loader
- Logo upload shows global loader
- Prevents multiple operations during loading
- User sees fullscreen spinner overlay

**Features:**
- ✅ Fullscreen overlay
- ✅ Large spinning icon
- ✅ Prevents user interaction during loading
- ✅ Accessible from any component via context
- ✅ Automatically handles z-index and positioning

---

### 3. Admin Logo Upload in Settings

#### Backend Changes:

**Settings Model (`backend/models/Settings.js`)**
- Added `websiteLogo` field (String, default: null)
- Stores logo file path

**Settings Routes (`backend/routes/settings.js`)**
- Added multer configuration for logo uploads
- Upload directory: `uploads/logos/`
- Allowed formats: JPEG, JPG, PNG, GIF, SVG
- Max size: 5MB
- **New Endpoint**: `POST /api/settings/logo`
  - Admin only (roleMiddleware)
  - Requires authentication
  - Handles logo file upload
  - Automatically deletes old logo when uploading new one
  - Returns updated settings with logo path

#### Frontend Changes:

**Settings Page - File Types Tab:**
- Added "Website Logo" card section at top
- Shows current logo preview or placeholder
- Upload button (admin only)
- Preview updates immediately after upload
- Disabled for non-admin users

**AdminLayout Component:**
- Fetches settings on mount to get logo
- Displays logo in sidebar header
- Falls back to "HSSE Panel" text if no logo
- Logo responsive to sidebar collapse state
- Updates all pages throughout the app

**Logo Upload Flow:**
1. Admin goes to Settings → File Types tab
2. Sees "Website Logo" section with current logo or placeholder
3. Clicks "Upload Website Logo" button
4. Selects image file
5. `handleLogoUpload` called with FormData
6. Global loader shown
7. POST to `/api/settings/logo` endpoint
8. Backend validates, saves file, updates Settings model
9. Frontend updates settings state
10. Logo appears in sidebar immediately
11. All pages show new logo

**Logo Display:**
- Sidebar: Shows in header (responsive sizing)
- Collapses to smaller size when sidebar collapsed
- Max height: 40px
- Max width: 160px (full) / 40px (collapsed)
- Object-fit: contain (maintains aspect ratio)

---

## 📁 File Structure

### New Directories Created:
```
backend/
  uploads/
    profiles/     ← Profile photos stored here
    logos/        ← Website logos stored here
```

### Modified Files:

**Backend:**
- ✅ `models/User.js` - Added profilePhoto field
- ✅ `models/Settings.js` - Added websiteLogo field
- ✅ `routes/users.js` - Added profile photo upload endpoint
- ✅ `routes/settings.js` - Added logo upload endpoint

**Frontend:**
- ✅ `App.jsx` - Added LoadingContext and global Spin
- ✅ `pages/Settings.jsx` - Profile photo & logo upload handlers
- ✅ `components/AdminLayout.jsx` - Logo display and profile photo

---

## 🔌 API Endpoints

### Profile Photo Upload
```
POST /api/users/profile/photo
Authorization: Bearer <token>
Content-Type: multipart/form-data

Body:
  photo: <file>

Response:
{
  "success": true,
  "message": "Profile photo updated successfully",
  "user": {
    "_id": "...",
    "name": "...",
    "email": "...",
    "role": "...",
    "profilePhoto": "/uploads/profiles/profile-1234567890.jpg"
  }
}
```

### Logo Upload
```
POST /api/settings/logo
Authorization: Bearer <token> (Admin only)
Content-Type: multipart/form-data

Body:
  logo: <file>

Response:
{
  "success": true,
  "message": "Website logo updated successfully",
  "settings": {
    ...settings,
    "websiteLogo": "/uploads/logos/logo-1234567890.png"
  }
}
```

---

## 🎨 UI Components

### Profile Photo Section
```jsx
<Avatar 
  size={80} 
  icon={<UserOutlined />} 
  src={user.profilePhoto ? `${API_BASE}${user.profilePhoto}` : null}
  style={{ backgroundColor: user.profilePhoto ? 'transparent' : '#1890ff' }} 
/>
<Upload
  customRequest={handleProfilePhotoUpload}
  accept="image/*"
  showUploadList={false}
  maxCount={1}
>
  <Button icon={<CameraOutlined />}>Change Profile Photo</Button>
</Upload>
```

### Logo Section
```jsx
<Card type="inner" title="Website Logo">
  {settings?.websiteLogo ? (
    <img 
      src={`${API_BASE}${settings.websiteLogo}`} 
      alt="Website Logo"
      style={{ maxHeight: 80, maxWidth: 200, objectFit: 'contain' }}
    />
  ) : (
    <div>No Logo Uploaded</div>
  )}
  <Upload
    customRequest={handleLogoUpload}
    accept="image/*"
    showUploadList={false}
    maxCount={1}
    disabled={user.role !== 'Admin'}
  >
    <Button icon={<UploadOutlined />}>Upload Website Logo</Button>
  </Upload>
</Card>
```

### Global Loader
```jsx
<LoadingContext.Provider value={{ globalLoading, setGlobalLoading }}>
  <Spin 
    spinning={globalLoading} 
    size="large"
    indicator={<LoadingOutlined style={{ fontSize: 48 }} spin />}
    fullscreen
  >
    {/* App content */}
  </Spin>
</LoadingContext.Provider>
```

---

## 🧪 Testing Guide

### Test 1: Profile Photo Upload
1. Login as any user
2. Go to Settings → Profile tab
3. Click "Change Profile Photo"
4. Select an image (JPG/PNG/GIF)
5. Verify:
   - ✅ Global loader appears
   - ✅ Upload succeeds with success message
   - ✅ Avatar updates immediately
   - ✅ Profile photo shows in header dropdown
   - ✅ Photo persists after page refresh

### Test 2: Logo Upload (Admin)
1. Login as Admin
2. Go to Settings → File Types tab
3. See "Website Logo" section
4. Click "Upload Website Logo"
5. Select logo image (JPG/PNG/SVG)
6. Verify:
   - ✅ Global loader appears
   - ✅ Upload succeeds with success message
   - ✅ Logo preview updates immediately
   - ✅ Logo appears in sidebar
   - ✅ Logo resizes when sidebar collapses
   - ✅ Logo shows on all pages
   - ✅ Logo persists after page refresh

### Test 3: Logo Upload (Non-Admin)
1. Login as Employee
2. Go to Settings → File Types tab
3. Verify:
   - ✅ Logo section visible (read-only)
   - ✅ Upload button disabled
   - ✅ Can see current logo but cannot change

### Test 4: Global Loader
1. Trigger any upload operation
2. Verify:
   - ✅ Fullscreen overlay appears
   - ✅ Large spinner visible
   - ✅ Cannot click anything during loading
   - ✅ Loader disappears after operation
   - ✅ Success/error message shown

### Test 5: Profile Photo in Multiple Places
1. Upload profile photo
2. Check these locations:
   - ✅ Settings page Avatar
   - ✅ Header dropdown Avatar
   - ✅ All pages show updated photo

### Test 6: File Validation
1. Try uploading invalid file types
2. Try uploading files > 5MB
3. Verify:
   - ✅ Rejected with error message
   - ✅ Only images accepted

---

## 🔒 Security Features

### Profile Photo Upload:
- ✅ Authentication required
- ✅ User can only update own photo
- ✅ File type validation (images only)
- ✅ File size limit (5MB)
- ✅ Secure filename generation
- ✅ Old photo deleted automatically

### Logo Upload:
- ✅ Admin role required
- ✅ Authentication required
- ✅ File type validation (images + SVG)
- ✅ File size limit (5MB)
- ✅ Secure filename generation
- ✅ Old logo deleted automatically

### General:
- ✅ Multer handles file uploads securely
- ✅ Directory traversal prevention
- ✅ Unique filenames prevent collisions
- ✅ Validates MIME types and extensions

---

## 📝 Notes

1. **Profile API vs Settings API**: All profile-related updates (name, email, photo) now use `/api/users/profile/*` endpoints, not settings API. This follows proper RESTful design.

2. **Global Loader**: Can be triggered from any component by importing LoadingContext. Useful for any long-running operations.

3. **Logo Dynamic**: Logo updates immediately across all pages without requiring page refresh. Uses React state management.

4. **Backward Compatible**: If no photo/logo uploaded, falls back to default Avatar icon and text label.

5. **Responsive**: Logo and photos resize appropriately based on container size and sidebar state.

---

## ✅ Implementation Complete!

All three requirements implemented precisely:
1. ✅ Profile updates (including photo) use profile API
2. ✅ Global Ant Design loader added
3. ✅ Admin can upload website logo dynamically

Server running on: `http://localhost:4000`
Frontend running on: `http://localhost:5175`
