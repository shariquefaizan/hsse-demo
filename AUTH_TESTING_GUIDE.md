# Authentication Flow Testing Guide

## Current System Overview

### User Roles
- **Admin**: Full system access (can manage all employees, access all features)
- **Employee**: Limited access (can upload documents, view own data)

### Authentication Flows

## 1. Admin Login Flow
**Use Case**: System administrator accessing the dashboard

**Test Credentials**:
```
Email: admin@hsse.com
Password: admin123
```

**Expected Flow**:
1. Navigate to `/login`
2. Enter admin credentials
3. Backend validates credentials
4. JWT token generated with role="Admin"
5. Token saved to localStorage
6. User redirected to `/admin/dashboard`
7. Full admin panel visible with all features

**What Admin Can Do**:
- ✅ View dashboard with statistics
- ✅ Manage all employees (view, edit, delete)
- ✅ Upload and manage all documents
- ✅ Configure system settings (SMTP, file types, notifications)
- ✅ View all system data

**What Admin CANNOT Do**:
- ❌ Sign up through the signup page (Admin must be created via seed script or database)
- ❌ Edit/delete other Admin users (protected)

---

## 2. Employee Signup Flow
**Use Case**: New employee creating an account

**Test Steps**:
1. Navigate to `/signup`
2. Fill in the form:
   - Full Name: `John Doe`
   - Email: `john.doe@company.com`
   - Password: `password123` (min 6 chars)
   - Confirm Password: `password123`
3. Click "Sign Up"

**Expected Backend Actions**:
- ✅ Validate email format
- ✅ Check if email already exists
- ✅ Hash password with bcrypt (10 salt rounds)
- ✅ Create user with role="Employee" (forced)
- ✅ Save to MongoDB
- ✅ Send welcome email to user's email address
- ✅ Return success response

**Expected Frontend Actions**:
- ✅ Show success modal with:
  - Welcome message with user's name
  - Confirmation that email was sent
  - User's credentials info
- ✅ Redirect to `/login` page
- ✅ User can now login with credentials

**Email Notification**:
- **Subject**: "Welcome to HSSE Compliance System"
- **Content**: Professional HTML email with:
  - Welcome message
  - User's name and role
  - Login instructions
  - System features overview

---

## 3. Employee Login Flow
**Use Case**: Registered employee accessing the system

**Test Credentials** (use newly created account):
```
Email: john.doe@company.com
Password: password123
```

**Expected Flow**:
1. Navigate to `/login`
2. Enter employee credentials
3. Backend validates:
   - Email exists in database
   - Password matches hashed password
4. JWT token generated with role="Employee"
5. Token saved to localStorage
6. User redirected to `/admin/dashboard`
7. Employee view visible (limited features)

**What Employee Can Do**:
- ✅ View dashboard (their own statistics)
- ✅ Upload documents
- ✅ View/manage own documents
- ✅ Update own profile
- ✅ Change own password

**What Employee CANNOT Do**:
- ❌ Manage other users
- ❌ Access admin settings
- ❌ Configure system settings
- ❌ Delete other users' documents
- ❌ Change their role to Admin

---

## 4. Backend Logging (for debugging)

When testing, check the backend console for detailed logs:

### Registration Logs:
```
📝 Registration attempt: { name: 'John Doe', email: 'john.doe@company.com' }
🔒 Hashing password for user: john.doe@company.com
✅ Password hashed successfully
✅ User created: john.doe@company.com
📧 Welcome email sent: { success: true, messageId: '...' }
```

### Login Logs:
```
🔐 Login attempt: john.doe@company.com
👤 User found: { email: 'john.doe@company.com', role: 'Employee' }
🔍 Comparing passwords...
🔍 Comparison result: true
🔑 Password match: true
✅ Login successful: john.doe@company.com
```

### Error Logs:
```
❌ User not found: wrong@email.com
❌ Password mismatch for: john.doe@company.com
❌ Email already exists: existing@email.com
```

---

## 5. Common Issues & Solutions

### Issue 1: "Invalid credentials" after signup
**Cause**: Password not being hashed correctly or comparison failing
**Solution**: 
- Check User model has bcrypt pre-save hook
- Verify comparePassword method is working
- Check backend logs for password comparison result

### Issue 2: "Email not received"
**Cause**: SMTP configuration or Gmail security
**Solution**:
- Verify SMTP credentials in `.env`
- Check Gmail allows "Less secure apps" or use App Password
- Check backend logs for email send errors
- Email might be in spam folder

### Issue 3: "Login not redirecting"
**Cause**: Frontend navigation or state management issue
**Solution**:
- Check browser console for errors
- Verify localStorage has token after login
- Check App.jsx user state is being updated
- Verify onLogin callback is called

### Issue 4: "Cannot signup as Admin"
**Cause**: By design - signup is Employee only
**Solution**:
- Admin users must be created via `node seed-admin.js`
- Or manually created in database with role="Admin"
- This is a security feature

---

## 6. Testing Checklist

### Before Testing:
- [ ] Backend server running on port 4000
- [ ] MongoDB connected
- [ ] SMTP configured in `.env`
- [ ] Frontend running (requires Node.js 20.19+ or 22.12+)

### Admin Flow:
- [ ] Login with admin@hsse.com / admin123
- [ ] Dashboard loads with full statistics
- [ ] Can access Users Management
- [ ] Can access Settings
- [ ] Can edit/delete Employee users
- [ ] Cannot edit/delete Admin users
- [ ] Can upload documents

### Employee Signup:
- [ ] Signup form accessible at `/signup`
- [ ] Name, email, password, confirm password fields work
- [ ] Password validation (min 6 chars)
- [ ] Password match validation
- [ ] Success modal shows after signup
- [ ] Welcome email received
- [ ] Redirects to login page

### Employee Login:
- [ ] Login with newly created employee account
- [ ] Dashboard loads with limited features
- [ ] Cannot access Users Management
- [ ] Cannot access admin Settings
- [ ] Can upload documents
- [ ] Can view own documents

---

## 7. API Endpoints

### POST `/api/auth/register`
**Body**:
```json
{
  "name": "John Doe",
  "email": "john@example.com",
  "password": "password123"
}
```

**Success Response** (200):
```json
{
  "success": true,
  "message": "Registration successful! You can now login with your credentials."
}
```

**Error Response** (400):
```json
{
  "success": false,
  "message": "Email already registered"
}
```

### POST `/api/auth/login`
**Body**:
```json
{
  "email": "john@example.com",
  "password": "password123"
}
```

**Success Response** (200):
```json
{
  "success": true,
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "role": "Employee",
  "name": "John Doe",
  "email": "john@example.com"
}
```

**Error Response** (401):
```json
{
  "success": false,
  "message": "Invalid email or password"
}
```

---

## 8. Database Schema

### User Document:
```javascript
{
  _id: ObjectId("..."),
  name: "John Doe",
  email: "john@example.com",
  password: "$2a$10$hashed_password...", // bcrypt hash
  role: "Employee", // or "Admin"
  createdAt: ISODate("2025-11-02T..."),
  updatedAt: ISODate("2025-11-02T...")
}
```

---

## 9. Security Features

1. **Password Hashing**: bcrypt with 10 salt rounds
2. **JWT Tokens**: 8-hour expiration
3. **Role-based Access**: Admin vs Employee permissions
4. **NoSQL Injection Prevention**: express-mongo-sanitize
5. **Rate Limiting**: 200 requests per 15 minutes per IP
6. **CORS**: Whitelist for localhost:5173 and localhost:3000
7. **Helmet**: Security headers
8. **Admin Protection**: Cannot edit/delete other Admins

---

## 10. Quick Commands

```bash
# Create/reset admin user
cd backend
node seed-admin.js

# Clean up database (fix invalid roles)
node cleanup-db.js

# Start backend
node server.js

# Start frontend (requires Node.js 20.19+)
cd ../frontend
npm run dev
```

---

## Support

If you encounter issues:
1. Check backend console logs for detailed error messages
2. Check browser console for frontend errors
3. Verify MongoDB connection
4. Verify SMTP configuration
5. Check Node.js version (20.19+ or 22.12+ required for frontend)
