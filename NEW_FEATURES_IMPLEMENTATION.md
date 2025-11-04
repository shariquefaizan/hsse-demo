# New Features Implementation Summary

## 🎯 Features Implemented

### 1. ✅ Table Row Selection with Checkboxes
**Location**: `frontend/src/pages/Documents.jsx`

**Features**:
- Checkbox selection for multiple documents
- Selection controls: Select All, Invert Selection, None
- Selected row count display
- Bulk action toolbar

**Code**:
```javascript
const [selectedRowKeys, setSelectedRowKeys] = useState([]);

<Table rowSelection={{
  selectedRowKeys,
  onChange: (keys) => setSelectedRowKeys(keys),
  selections: [Table.SELECTION_ALL, Table.SELECTION_INVERT, Table.SELECTION_NONE]
}} />
```

---

### 2. ✅ Document Approval Actions
**Location**: `frontend/src/pages/Documents.jsx`

**Features**:
- **Single Document Approval**: Individual approve button in actions column
- **Bulk Approval**: Approve multiple documents at once (admin only)
- **Status Change Options**: Approve, Pending, Action Required
- **Permission-based Display**: Only admins see approve options

**Actions Column**:
```javascript
{isAdmin() && record.status !== 'Approved' && (
  <Button type="primary" onClick={() => handleApproveDocument(record._id)}>
    ✓ Approve
  </Button>
)}
```

**Bulk Actions**:
```javascript
{selectedRowKeys.length > 0 && (
  <Alert message={
    <Space>
      {isAdmin() && (
        <>
          <Button onClick={() => handleBulkStatusChange('Approved')}>Approve Selected</Button>
          <Button onClick={() => handleBulkStatusChange('Pending')}>Mark Pending</Button>
          <Button onClick={() => handleBulkStatusChange('Action Required')}>Mark Action Required</Button>
        </>
      )}
      {permissions.canDelete && (
        <Popconfirm onConfirm={handleBulkDelete}>
          <Button danger>Delete Selected</Button>
        </Popconfirm>
      )}
    </Space>
  } />
)}
```

---

### 3. ✅ Backend Permission Enforcement
**Locations**: 
- `backend/middleware/auth.js`
- `backend/routes/upload.js`
- `backend/routes/auth.js`

**Features**:
- **API-level Permission Checks**: All routes validate permissions on backend
- **Cannot Bypass via Console**: Direct API calls blocked without proper permissions
- **Role-based Access**: Admins bypass checks, employees must have specific permissions
- **Ownership Validation**: Employees can only edit/delete their own documents

**Permission Middleware**:
```javascript
function permissionMiddleware(requiredPermission) {
  return async (req, res, next) => {
    // Admins bypass all permission checks
    if (req.user.role === 'Admin') {
      return next();
    }

    // Fetch settings and check employee permissions
    const settings = await Settings.findOne();
    if (!settings?.employeePermissions?.[requiredPermission]) {
      return res.status(403).json({ 
        message: 'You do not have permission to perform this action' 
      });
    }
    next();
  };
}
```

**Protected Routes**:
```javascript
// Upload requires permission
router.post('/upload', authMiddleware, permissionMiddleware('canUploadDocuments'), ...);

// Edit requires permission + ownership
router.put('/documents/:id', authMiddleware, permissionMiddleware('canEditOwnDocuments'), async (req, res) => {
  const oldDoc = await Document.findById(req.params.id);
  
  // Non-admins can only edit their own documents
  if (req.user.role !== 'Admin' && oldDoc.uploadedBy.toString() !== req.user.userId) {
    return res.status(403).json({ message: 'You can only edit your own documents' });
  }
  // ... update logic
});

// Delete requires permission + ownership
router.delete('/documents/:id', authMiddleware, permissionMiddleware('canDeleteOwnDocuments'), ...);

// Bulk delete with ownership filtering
router.post('/documents/bulk-delete', authMiddleware, permissionMiddleware('canDeleteOwnDocuments'), async (req, res) => {
  const docs = await Document.find({ _id: { $in: ids } });
  const deletableIds = docs.filter(doc => 
    req.user.role === 'Admin' || doc.uploadedBy.toString() === req.user.userId
  ).map(doc => doc._id);
  
  await Document.deleteMany({ _id: { $in: deletableIds } });
});

// Bulk status update (admin only)
router.post('/documents/bulk-status', authMiddleware, roleMiddleware(['Admin']), ...);
```

---

### 4. ✅ Invitation-Only Employee Registration
**Locations**: 
- `backend/models/Invitation.js` (NEW)
- `backend/routes/auth.js`
- `backend/utils/emailService.js`
- `frontend/src/pages/Signup.jsx`
- `frontend/src/pages/UsersManagement.jsx`

**Features**:
- **Invitation System**: Admins invite employees via email
- **Token-based Registration**: Employees must use invitation link to signup
- **Direct Signup Blocked**: Cannot register without valid invitation token
- **Automatic Expiry**: Invitations expire after 7 days
- **Email Pre-filled**: Invitation email automatically fills signup form
- **One-time Use**: Token marked as "accepted" after successful registration

**Backend - Invitation Model**:
```javascript
const InvitationSchema = new mongoose.Schema({
  email: { type: String, required: true, lowercase: true, unique: true },
  token: { type: String, required: true, unique: true },
  invitedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  status: { type: String, enum: ['pending', 'accepted', 'expired'], default: 'pending' },
  expiresAt: { type: Date, required: true },
  createdAt: { type: Date, default: Date.now }
});

// TTL index for automatic expiration
InvitationSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
```

**Backend - Invite Employee Endpoint**:
```javascript
router.post('/invite-employee', authMiddleware, roleMiddleware(['Admin']), async (req, res) => {
  const { email } = req.body;
  
  // Generate secure token
  const token = crypto.randomBytes(32).toString('hex');
  
  // Create invitation with 7-day expiry
  const invitation = new Invitation({
    email: email.toLowerCase(),
    token,
    invitedBy: req.user.userId,
    expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
  });
  
  await invitation.save();
  
  // Send email with invitation link
  const inviteLink = `${FRONTEND_URL}/signup?token=${token}&email=${encodeURIComponent(email)}`;
  await sendInvitationEmail({
    email,
    inviteLink,
    invitedBy: req.user.name
  });
  
  res.json({ success: true, message: 'Invitation sent successfully' });
});
```

**Backend - Registration with Token Validation**:
```javascript
router.post('/register', async (req, res) => {
  const { name, email, password, invitationToken } = req.body;

  // Require invitation token
  if (!invitationToken) {
    return res.status(400).json({ 
      message: 'Registration requires an invitation. Please contact your administrator.' 
    });
  }

  // Validate invitation
  const invitation = await Invitation.findOne({
    token: invitationToken,
    email: email.toLowerCase(),
    status: 'pending',
    expiresAt: { $gt: new Date() }
  });

  if (!invitation) {
    return res.status(400).json({ 
      message: 'Invalid or expired invitation token' 
    });
  }

  // Create user
  const user = new User({ name, email, password, role: 'Employee' });
  await user.save();

  // Mark invitation as accepted
  invitation.status = 'accepted';
  await invitation.save();

  res.json({ success: true, message: 'Registration successful' });
});
```

**Frontend - Users Management with Invite Button**:
```javascript
const [isInviteModalVisible, setIsInviteModalVisible] = useState(false);
const [inviteForm] = Form.useForm();

const handleInvite = async (values) => {
  const token = localStorage.getItem('token');
  const res = await fetch(`${API_BASE}/api/auth/invite-employee`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ email: values.email }),
  });

  const data = await res.json();
  if (data.success) {
    message.success('Invitation sent successfully! The employee will receive an email with instructions.');
    setIsInviteModalVisible(false);
    inviteForm.resetFields();
  }
};

// UI with Invite Employee button
<Space>
  <Button
    type="default"
    icon={<UserAddOutlined />}
    onClick={() => setIsInviteModalVisible(true)}
    size="large"
  >
    Invite Employee
  </Button>
  <Button type="primary" icon={<UserAddOutlined />} onClick={handleAdd}>
    Add User
  </Button>
</Space>
```

**Frontend - Signup with Token Verification**:
```javascript
const [searchParams] = useSearchParams();
const [invitationToken, setInvitationToken] = useState(searchParams.get("token") || "");
const [tokenError, setTokenError] = useState("");

useEffect(() => {
  const token = searchParams.get("token");
  if (token) {
    verifyInvitation(token);
  } else {
    setTokenError("Registration requires an invitation. Please contact your administrator.");
  }
}, [searchParams]);

const verifyInvitation = async (token) => {
  const res = await fetch(`${API_BASE}/api/auth/verify-invitation/${token}`);
  const data = await res.json();
  
  if (data.success) {
    setForm(prev => ({ ...prev, email: data.email }));
    setTokenError("");
  } else {
    setTokenError("Invalid or expired invitation token");
  }
};

// Email field disabled and pre-filled
<input 
  name="email" 
  value={form.email} 
  disabled={true} 
  className="bg-gray-100"
/>

// Form submission includes token
await fetch('/api/auth/register', {
  body: JSON.stringify({ ...form, invitationToken })
});
```

**Email Template**:
```javascript
async function sendInvitationEmail({ email, inviteLink, invitedBy }) {
  const mailOptions = {
    to: email,
    subject: 'You have been invited to join our HSSE System',
    html: `
      <h2>Welcome to HSSE Management System</h2>
      <p>Hello,</p>
      <p>${invitedBy} has invited you to join our HSSE Management System.</p>
      <p>Click the button below to accept the invitation and create your account:</p>
      
      <div style="text-align: center; margin: 30px 0;">
        <a href="${inviteLink}" 
           style="background-color: #1890ff; color: white; padding: 12px 30px; 
                  text-decoration: none; border-radius: 4px; display: inline-block;">
          Accept Invitation
        </a>
      </div>
      
      <p>This invitation will expire in 7 days.</p>
      <p>If the button doesn't work, copy and paste this link into your browser:</p>
      <p>${inviteLink}</p>
    `
  };

  await transporter.sendMail(mailOptions);
}
```

---

## 🔒 Security Features

### Backend Permission Enforcement
✅ All document operations check permissions on server
✅ Admins bypass all permission checks
✅ Employees must have specific permissions from Settings
✅ Returns 403 Forbidden if permission denied
✅ Cannot bypass via browser console or direct API calls

### Ownership Validation
✅ Non-admin employees can only edit/delete their own documents
✅ Bulk operations filter out documents user doesn't own
✅ Documents track `uploadedBy` field for ownership

### Invitation Security
✅ Crypto-secure random tokens (32 bytes)
✅ Tokens expire after 7 days
✅ Automatic cleanup with MongoDB TTL index
✅ One-time use tokens (marked as accepted)
✅ Email validation (must match invitation email)
✅ Direct signup completely blocked

---

## 🌐 API Endpoints

### Document Management
- `POST /api/upload` - Upload document (requires `canUploadDocuments` permission)
- `GET /api/documents` - Get documents (supports `uploadedBy` filter)
- `PUT /api/documents/:id` - Edit document (requires `canEditOwnDocuments` + ownership)
- `DELETE /api/documents/:id` - Delete document (requires `canDeleteOwnDocuments` + ownership)
- `POST /api/documents/bulk-delete` - Bulk delete (filters by ownership)
- `POST /api/documents/bulk-status` - Bulk status update (admin only)

### Invitation System
- `POST /api/auth/invite-employee` - Send invitation (admin only)
- `GET /api/auth/verify-invitation/:token` - Verify invitation token
- `POST /api/auth/register` - Register with invitation token (requires `invitationToken`)

---

## 🧪 Testing Guide

### Test 1: Table Selection & Bulk Actions
1. Login as admin
2. Go to Documents page
3. Select multiple documents using checkboxes
4. Verify bulk action toolbar appears
5. Test "Approve Selected" button
6. Test "Mark Pending" button
7. Test "Delete Selected" button
8. Login as employee (with delete permission)
9. Select mix of own and others' documents
10. Try bulk delete - verify only own documents deleted

### Test 2: Document Approval
1. Login as admin
2. Go to Documents page
3. Find document with status ≠ "Approved"
4. Click "✓ Approve" button in actions column
5. Verify status changes to "Approved"
6. Verify approve button disappears for approved documents
7. Login as employee
8. Verify approve button does NOT appear

### Test 3: Backend Permission Enforcement
1. Login as employee
2. Go to Settings page (as admin)
3. Disable "Upload Documents" permission for employees
4. Login as employee again
5. Try to upload document via UI - should be blocked
6. Open browser console
7. Try direct API call:
```javascript
fetch('http://localhost:4000/api/upload', {
  method: 'POST',
  headers: {
    'Authorization': 'Bearer YOUR_TOKEN',
    'Content-Type': 'application/json'
  },
  body: JSON.stringify({...})
})
```
8. Verify response: `403 Forbidden` with message "You do not have permission"

### Test 4: Ownership Validation
1. Login as Employee A
2. Upload a document
3. Note document ID
4. Login as Employee B
5. Try to edit Employee A's document via console:
```javascript
fetch('http://localhost:4000/api/documents/DOCUMENT_ID', {
  method: 'PUT',
  headers: {
    'Authorization': 'Bearer EMPLOYEE_B_TOKEN',
    'Content-Type': 'application/json'
  },
  body: JSON.stringify({ title: 'Hacked' })
})
```
6. Verify response: `403 Forbidden` with message "You can only edit your own documents"

### Test 5: Invitation System (Full Flow)
1. **Admin Invites Employee**:
   - Login as admin
   - Go to Users Management page
   - Click "Invite Employee" button
   - Enter email: `newemployee@example.com`
   - Click "Send Invitation"
   - Verify success message appears

2. **Check Email**:
   - Check email inbox for invitation
   - Verify email contains invitation link
   - Verify link format: `http://localhost:5175/signup?token=XXXXX&email=newemployee@example.com`

3. **Employee Accepts Invitation**:
   - Click invitation link in email
   - Verify redirects to signup page
   - Verify email field is pre-filled and disabled
   - Verify no token error appears
   - Enter name and password
   - Click "Sign Up"
   - Verify success message

4. **Login with New Account**:
   - Go to login page
   - Login with new credentials
   - Verify access granted

5. **Test Direct Signup Blocked**:
   - Logout
   - Navigate directly to `/signup` (without token)
   - Verify error message: "Registration requires an invitation"
   - Verify form is disabled
   - Try submitting form - should fail

6. **Test Invalid Token**:
   - Navigate to `/signup?token=INVALID&email=test@test.com`
   - Verify error: "Invalid or expired invitation token"

7. **Test Expired Token** (Optional - requires waiting 7 days):
   - Use invitation link after 7 days
   - Verify error: "Invalid or expired invitation token"

### Test 6: Permission Settings Integration
1. Login as admin
2. Go to Settings page
3. Test toggling employee permissions:
   - Upload Documents
   - Edit Own Documents
   - Delete Own Documents
4. Login as employee
5. Verify UI reflects permission changes
6. Try API calls with disabled permissions
7. Verify all return 403 Forbidden

---

## 📁 Files Modified/Created

### New Files
- `backend/models/Invitation.js` - Invitation model with token management

### Modified Files
- `frontend/src/pages/Documents.jsx` - Table selection, bulk actions, approve button
- `frontend/src/pages/UsersManagement.jsx` - Invite employee button and modal
- `frontend/src/pages/Signup.jsx` - Token verification, email pre-fill
- `backend/middleware/auth.js` - Permission middleware function
- `backend/routes/upload.js` - Permission checks, ownership validation, bulk operations
- `backend/routes/auth.js` - Invitation endpoints, token-required registration
- `backend/utils/emailService.js` - Invitation email template
- `backend/models/Document.js` - Added `uploadedBy` field

---

## 🚀 Server Status

✅ Backend running on: `http://localhost:4000`
✅ Frontend running on: `http://localhost:5175`
✅ MongoDB connected
✅ Email service ready

---

## 📝 Notes

1. **Node.js Version**: You're using Node.js 20.18.0. Vite requires 20.19+ or 22.12+. Consider upgrading to avoid potential issues.

2. **Email Configuration**: Make sure your SMTP settings in `.env` are correct for sending invitation emails.

3. **Frontend URL**: The invitation email uses `FRONTEND_URL` from environment variables. Ensure this is set correctly:
   ```
   FRONTEND_URL=http://localhost:5175
   ```

4. **Security**: All permission checks are now enforced on the backend. Frontend checks are only for UI/UX - backend validates every request.

5. **Invitation Cleanup**: MongoDB automatically deletes expired invitations using TTL index. No manual cleanup needed.

6. **Admin Users**: Can still be created directly using the "Add User" button. Only employee registration requires invitation.

---

## ✅ All Features Complete!

All 4 requested features are now fully implemented and ready for testing:
1. ✅ Table checkboxes with bulk selection
2. ✅ Approve action buttons (single & bulk)
3. ✅ Backend permission enforcement (cannot bypass via console)
4. ✅ Invitation-only employee registration system
