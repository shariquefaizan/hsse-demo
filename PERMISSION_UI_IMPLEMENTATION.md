# Permission-Based UI Implementation Guide

## Overview
This document outlines the permission-based UI changes implemented in the HSSE Compliance System to ensure proper access control for employees based on their configured permissions.

## Changes Summary

### 1. Route Protection

#### Admin-Only Routes
**File**: `frontend/src/App.jsx`

- Created `AdminRoute` component wrapper for admin-only pages
- Protected `/admin/users` route - only accessible by Admin role
- Employees attempting to access are redirected to dashboard with warning message

```javascript
const AdminRoute = ({ children }) => {
  const role = localStorage.getItem("role");
  
  if (role !== "Admin") {
    message.warning("Access denied. Admin privileges required.");
    return <Navigate to="/admin/dashboard" replace />;
  }
  
  return children;
};
```

### 2. Dynamic Menu Navigation

#### Conditional Menu Items
**File**: `frontend/src/components/AdminLayout.jsx`

Menu items now dynamically appear based on:
- **Dashboard**: Only visible if `canViewDashboard` permission is enabled
- **Documents**: Always visible (features inside are controlled by permissions)
- **Users**: Admin-only (automatically hidden for employees)
- **Settings**: Visible for Admins or if `canEditProfile` permission is enabled

```javascript
useEffect(() => {
  const buildMenu = async () => {
    const items = [];
    
    // Dashboard - check permission
    const canViewDashboard = await hasPermission(PERMISSIONS.CAN_VIEW_DASHBOARD);
    if (canViewDashboard) {
      items.push({ key: '/admin/dashboard', icon: <DashboardOutlined />, label: 'Dashboard' });
    }
    
    // Documents - always visible
    items.push({ key: '/documents', icon: <FileTextOutlined />, label: 'Documents' });
    
    // Users - Admin only
    if (isAdmin()) {
      items.push({ key: '/admin/users', icon: <TeamOutlined />, label: 'Users' });
    }
    
    // Settings - Admin or can edit profile
    const canEditProfile = await hasPermission(PERMISSIONS.CAN_EDIT_PROFILE);
    if (isAdmin() || canEditProfile) {
      items.push({ key: '/admin/settings', icon: <SettingOutlined />, label: 'Settings' });
    }
    
    setMenuItems(items);
  };
  
  buildMenu();
}, [user]);
```

### 3. Documents Page Permissions

#### Permission-Controlled Features
**File**: `frontend/src/pages/Documents.jsx`

**A. Upload Button**
- Only visible if `canUploadDocuments` permission is enabled
- Warning alert shown when upload is disabled

**B. Action Buttons (Per Document)**
- **Download**: Visible only if `canDownloadDocuments` permission is enabled
- **Edit**: Visible only if:
  - User is Admin, OR
  - User has `canEditOwnDocuments` permission AND is the document owner
- **Delete**: Visible only if:
  - User is Admin, OR
  - User has `canDeleteOwnDocuments` permission AND is the document owner

**C. Document Filtering**
- If `canViewAllDocuments` is disabled, users only see their own documents
- Automatic `uploadedBy` filter applied to API requests
- Info alert displayed when viewing limited documents

**D. Permission State Management**
```javascript
const [permissions, setPermissions] = useState({
  canUpload: false,
  canEdit: false,
  canDelete: false,
  canDownload: false,
  canViewAll: false,
});

useEffect(() => {
  const loadPermissions = async () => {
    setPermissions({
      canUpload: await hasPermission(PERMISSIONS.CAN_UPLOAD_DOCUMENTS),
      canEdit: await hasPermission(PERMISSIONS.CAN_EDIT_OWN_DOCUMENTS),
      canDelete: await hasPermission(PERMISSIONS.CAN_DELETE_OWN_DOCUMENTS),
      canDownload: await hasPermission(PERMISSIONS.CAN_DOWNLOAD_DOCUMENTS),
      canViewAll: await hasPermission(PERMISSIONS.CAN_VIEW_ALL_DOCUMENTS),
    });
  };
  loadPermissions();
}, []);
```

**E. User Notifications**
```javascript
// Limited view alert
{!permissions.canViewAll && !isAdmin() && (
  <Alert
    message="Limited View"
    description="You are viewing only documents uploaded by you. Contact your administrator for access to all documents."
    type="info"
    showIcon
    closable
  />
)}

// Upload restricted alert
{!permissions.canUpload && (
  <Alert
    message="Upload Restricted"
    description="Document upload is disabled for your account. Contact your administrator to enable this feature."
    type="warning"
    showIcon
    closable
  />
)}
```

### 4. Dashboard Access Control

#### Permission Check
**File**: `frontend/src/pages/AdminDashboard.jsx`

- Dashboard checks `canViewDashboard` permission on load
- Shows loading spinner while checking permission
- Displays access denied message if permission is disabled
- Admin users always have access

```javascript
useEffect(() => {
  const checkPermission = async () => {
    const hasAccess = await hasPermission(PERMISSIONS.CAN_VIEW_DASHBOARD);
    setCanView(hasAccess);
    setCheckingPermission(false);
    
    if (hasAccess) {
      fetchData();
    }
  };
  
  checkPermission();
}, []);

// In render
if (checkingPermission) {
  return <Spin size="large" tip="Loading dashboard..." />;
}

if (!canView) {
  return (
    <Alert
      message="Access Denied"
      description="You do not have permission to view the dashboard..."
      type="error"
      showIcon
    />
  );
}
```

### 5. User ID Storage

#### Login Enhancement
**File**: `frontend/src/pages/Login.jsx`

- JWT token is decoded to extract `userId`
- `userId` stored in localStorage for ownership checks
- Used to determine if user owns a document for edit/delete permissions

```javascript
// Decode token to get userId
try {
  const tokenPayload = JSON.parse(atob(data.token.split('.')[1]));
  if (tokenPayload.userId) {
    localStorage.setItem("userId", tokenPayload.userId);
  }
} catch (e) {
  console.error('Failed to decode token:', e);
}
```

## Permission Matrix

| Feature | Admin | Employee (with permission) | Employee (without permission) |
|---------|-------|----------------------------|------------------------------|
| View Dashboard | ✅ Always | ✅ If enabled | ❌ Access Denied |
| View All Documents | ✅ Always | ✅ If enabled | ❌ Own docs only |
| Upload Documents | ✅ Always | ✅ If enabled | ❌ Hidden |
| Edit Own Documents | ✅ Always | ✅ If enabled | ❌ Hidden |
| Edit Others' Documents | ✅ Always | ❌ Never | ❌ Never |
| Delete Own Documents | ✅ Always | ✅ If enabled | ❌ Hidden |
| Delete Others' Documents | ✅ Always | ❌ Never | ❌ Never |
| Download Documents | ✅ Always | ✅ If enabled | ❌ Hidden |
| Access Users Page | ✅ Always | ❌ Redirected | ❌ Redirected |
| Access Settings | ✅ Always | ✅ Profile only | ❌ If disabled |

## Testing Checklist

### As Admin
- ✅ Can access all menu items (Dashboard, Documents, Users, Settings)
- ✅ Can view all documents regardless of owner
- ✅ Can edit/delete any document
- ✅ Can access Users Management page
- ✅ Can configure employee permissions in Settings

### As Employee (All Permissions Enabled)
- ✅ Can access Dashboard
- ✅ Can view all documents
- ✅ Can upload new documents
- ✅ Can edit own documents
- ✅ Can delete own documents (if enabled)
- ✅ Can download documents
- ✅ Users menu item is hidden
- ✅ Cannot access /admin/users route

### As Employee (Limited Permissions)
- ✅ Dashboard hidden if disabled
- ✅ Only sees own documents if canViewAll disabled
- ✅ Upload button hidden if disabled
- ✅ Edit button hidden for own docs if disabled
- ✅ Delete button hidden for own docs if disabled
- ✅ Download button hidden if disabled
- ✅ Appropriate warning messages displayed

### Permission Changes
- ✅ Menu updates after permission changes (may require page refresh)
- ✅ Features appear/disappear based on new permissions
- ✅ Cache clears after settings update

## User Experience Notes

1. **Clear Communication**: Users see informative alerts explaining why features are restricted
2. **Graceful Degradation**: Pages don't break when permissions are disabled, features simply hide
3. **Admin Override**: Admins always have full access regardless of permission settings
4. **Real-time Checks**: Permissions checked on component mount and when needed
5. **Security**: Both frontend (UX) and backend (enforcement) validate permissions

## Best Practices

1. **Always check permissions before rendering features**
   ```javascript
   {permissions.canUpload && <UploadButton />}
   ```

2. **Show helpful messages when features are disabled**
   ```javascript
   {!permissions.canUpload && <Alert message="Upload Disabled" />}
   ```

3. **Check ownership for own-document permissions**
   ```javascript
   const isOwner = record.uploadedBy === localStorage.getItem('userId');
   const canEdit = isAdmin() || (permissions.canEdit && isOwner);
   ```

4. **Use loading states while checking permissions**
   ```javascript
   if (checkingPermission) return <Spin />;
   ```

## Future Enhancements

1. **Real-time Permission Updates**: WebSocket notifications when permissions change
2. **Permission Caching Strategy**: More sophisticated cache invalidation
3. **Audit Trail**: Log when users attempt to access restricted features
4. **Permission Templates**: Quick preset configurations (Viewer, Editor, Manager)
5. **Time-based Permissions**: Temporary access grants
6. **Department-level Permissions**: Different settings per department

## Troubleshooting

### Features Not Updating After Permission Change
**Solution**: Clear localStorage cache or call `clearSettingsCache()` utility function

### User Sees "Access Denied" After Login
**Solution**: Check that default permissions are properly set in Settings model

### Actions Visible But Not Working
**Solution**: Verify backend also validates permissions (frontend checks are for UX only)

### Menu Items Not Appearing
**Solution**: Check that permissions utility is imported and user is authenticated

## Related Files

- `frontend/src/utils/permissions.js` - Core permission utility
- `frontend/src/App.jsx` - Route protection
- `frontend/src/components/AdminLayout.jsx` - Dynamic menu
- `frontend/src/pages/Documents.jsx` - Document permission checks
- `frontend/src/pages/AdminDashboard.jsx` - Dashboard access control
- `frontend/src/pages/Settings.jsx` - Permission configuration UI
- `backend/models/Settings.js` - Permission schema
- `backend/routes/settings.js` - Permission API

## Summary

The permission-based UI system provides a comprehensive, user-friendly access control mechanism that:
- Hides features users don't have access to
- Provides clear explanations for restrictions
- Maintains security through both frontend and backend validation
- Gives administrators full control over employee capabilities
- Ensures a smooth user experience regardless of permission level
