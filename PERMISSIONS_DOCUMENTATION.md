# Employee Permissions & Access Control Documentation

## Overview

The HSSE Compliance System now includes a comprehensive permissions management system that allows administrators to control which features employees can access. This granular permission system ensures proper access control while maintaining flexibility.

## Features

### Permission Categories

The system organizes permissions into three main categories:

#### 📄 Document Management
- **Upload Documents**: Control whether employees can upload new documents
- **Edit Own Documents**: Allow/restrict editing of documents they uploaded
- **Delete Own Documents**: Control deletion rights for own documents
- **View All Documents**: Restrict viewing to only own documents or allow viewing all
- **Download Documents**: Control document download capabilities

#### 🎯 System Features
- **View Dashboard**: Control access to the main dashboard
- **View Reports**: Manage access to system reports and analytics

#### 👤 Profile & Settings
- **Edit Profile**: Control ability to modify profile information
- **Receive Notifications**: Enable/disable notification capabilities

## Backend Implementation

### Database Schema

Location: `backend/models/Settings.js`

```javascript
employeePermissions: {
  canUploadDocuments: { type: Boolean, default: true },
  canEditOwnDocuments: { type: Boolean, default: true },
  canDeleteOwnDocuments: { type: Boolean, default: false },
  canViewAllDocuments: { type: Boolean, default: true },
  canDownloadDocuments: { type: Boolean, default: true },
  canViewDashboard: { type: Boolean, default: true },
  canViewReports: { type: Boolean, default: false },
  canEditProfile: { type: Boolean, default: true },
  canReceiveNotifications: { type: Boolean, default: true }
}
```

### API Endpoints

#### Get Settings
```http
GET /api/settings
Authorization: Bearer <token>
```

Response includes `employeePermissions` object with all permission flags.

#### Update Permissions
```http
PUT /api/settings
Authorization: Bearer <token>
Content-Type: application/json

{
  "employeePermissions": {
    "canUploadDocuments": true,
    "canEditOwnDocuments": true,
    ...
  }
}
```

**Note**: Only Admin users can update permissions.

## Frontend Implementation

### Settings Page

Location: `frontend/src/pages/Settings.jsx`

The Settings page includes a new "Permissions" tab that:
- Shows all available permissions organized by category
- Displays current permission status with visual indicators
- Provides toggle switches for each permission
- Shows permission summary with colored tags
- Restricts access to Admin users only

### Permissions Utility

Location: `frontend/src/utils/permissions.js`

A comprehensive utility module for checking permissions throughout the application:

#### Functions

**`fetchSettings()`**
- Fetches settings with 1-minute caching
- Reduces unnecessary API calls

**`clearSettingsCache()`**
- Clears the cached settings
- Call after updating permissions

**`isAdmin()`**
- Returns true if current user is Admin
- Quick role check

**`hasPermission(permissionKey)`**
- Async function to check a specific permission
- Returns true for Admins
- Returns permission value for Employees

**`checkPermissions(permissionKeys)`**
- Check multiple permissions at once
- Returns object with all requested permissions

**`PERMISSIONS`**
- Constants object with all permission keys
- Use these constants for consistency

#### Usage Examples

```javascript
import { hasPermission, PERMISSIONS, isAdmin } from '../utils/permissions';

// Check single permission
const canUpload = await hasPermission(PERMISSIONS.CAN_UPLOAD_DOCUMENTS);
if (canUpload) {
  // Show upload button
}

// Check if admin
if (isAdmin()) {
  // Show admin features
}

// Check multiple permissions
const perms = await checkPermissions([
  PERMISSIONS.CAN_UPLOAD_DOCUMENTS,
  PERMISSIONS.CAN_EDIT_OWN_DOCUMENTS
]);

if (perms.canUploadDocuments) {
  // Enable upload
}
```

## Implementation in Components

### Recommended Integration Pattern

```javascript
import { useState, useEffect } from 'react';
import { hasPermission, PERMISSIONS } from '../utils/permissions';

function DocumentsPage() {
  const [canUpload, setCanUpload] = useState(false);
  const [canEdit, setCanEdit] = useState(false);

  useEffect(() => {
    const checkPerms = async () => {
      setCanUpload(await hasPermission(PERMISSIONS.CAN_UPLOAD_DOCUMENTS));
      setCanEdit(await hasPermission(PERMISSIONS.CAN_EDIT_OWN_DOCUMENTS));
    };
    checkPerms();
  }, []);

  return (
    <div>
      {canUpload && <Button onClick={handleUpload}>Upload</Button>}
      {canEdit && <Button onClick={handleEdit}>Edit</Button>}
    </div>
  );
}
```

## Default Permissions

When a new system is initialized, these are the default permissions:

| Permission | Default | Reason |
|------------|---------|---------|
| Upload Documents | ✅ Enabled | Essential for document management |
| Edit Own Documents | ✅ Enabled | Users should update their content |
| Delete Own Documents | ❌ Disabled | Prevents accidental data loss |
| View All Documents | ✅ Enabled | Promotes transparency |
| Download Documents | ✅ Enabled | Essential for document usage |
| View Dashboard | ✅ Enabled | Basic system access |
| View Reports | ❌ Disabled | May contain sensitive analytics |
| Edit Profile | ✅ Enabled | Users control their info |
| Receive Notifications | ✅ Enabled | Important for communication |

## Admin Privileges

**Important**: Admin users always have full access to all features regardless of permission settings. Permission restrictions only apply to Employee role users.

## Security Considerations

1. **Backend Validation**: Always validate permissions on the backend. Frontend checks are for UX only.

2. **Middleware Integration**: Consider adding permission checks in route middleware:
   ```javascript
   const checkPermission = (permission) => async (req, res, next) => {
     if (req.user.role === 'Admin') return next();
     
     const settings = await Settings.getSettings();
     if (settings.employeePermissions[permission]) {
       return next();
     }
     
     return res.status(403).json({ 
       success: false, 
       message: 'Access denied' 
     });
   };
   ```

3. **Cache Management**: Settings are cached for 1 minute. If you need immediate updates, call `clearSettingsCache()`.

## Testing Permissions

1. **As Admin**:
   - Go to Settings → Permissions tab
   - Toggle various permissions
   - Click "Update Permissions"

2. **As Employee**:
   - Log in with Employee account
   - Verify that disabled features are hidden/inaccessible
   - Check that enabled features work properly

3. **Edge Cases**:
   - Test with no network (cached permissions)
   - Test permission changes without logout/login
   - Verify admin override works

## Future Enhancements

Potential improvements for the permissions system:

1. **Role-Based Templates**: Pre-defined permission sets (Viewer, Contributor, Power User)
2. **Temporary Permissions**: Time-limited access grants
3. **Department-Level Permissions**: Different settings per department
4. **Audit Logging**: Track who changed which permissions when
5. **Permission Groups**: Bundle related permissions together
6. **User-Level Overrides**: Grant specific permissions to individual users

## Troubleshooting

### Permissions Not Updating
- Check if backend server is running
- Verify user is Admin
- Clear browser cache
- Call `clearSettingsCache()` in code

### Employee Can Access Restricted Feature
- Check if user role is actually 'Employee'
- Verify permission is being checked in code
- Ensure backend validates permissions
- Check for caching issues

### Settings Not Loading
- Verify MongoDB connection
- Check if Settings document exists
- Look for API errors in browser console
- Verify authentication token is valid

## API Response Examples

### Get Settings Response
```json
{
  "success": true,
  "settings": {
    "_id": "...",
    "allowedFileTypes": ["pdf", "doc", "docx"],
    "maxFileSize": 5242880,
    "employeePermissions": {
      "canUploadDocuments": true,
      "canEditOwnDocuments": true,
      "canDeleteOwnDocuments": false,
      "canViewAllDocuments": true,
      "canDownloadDocuments": true,
      "canViewDashboard": true,
      "canViewReports": false,
      "canEditProfile": true,
      "canReceiveNotifications": true
    },
    "createdAt": "2024-01-01T00:00:00.000Z",
    "updatedAt": "2024-01-01T00:00:00.000Z"
  }
}
```

### Update Permissions Response
```json
{
  "success": true,
  "message": "Settings updated successfully",
  "settings": { /* updated settings object */ }
}
```

## Conclusion

The Employee Permissions system provides flexible, granular control over feature access while maintaining security and ease of use. Administrators can easily configure permissions through the Settings interface, and developers can integrate permission checks throughout the application using the provided utility functions.
