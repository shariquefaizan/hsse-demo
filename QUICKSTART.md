# 🚀 Quick Start Guide - Inverness Tank HSSE System

## For Developers - Get Running in 5 Minutes

### Prerequisites Check
```powershell
node --version    # Should be v16+
npm --version     # Should be 8+
mongod --version  # Should be 4.4+
```

---

## Step 1: Start MongoDB (2 minutes)

### Option A: MongoDB installed locally
```powershell
# Start MongoDB service
net start MongoDB
```

### Option B: MongoDB Atlas (Cloud)
1. Go to https://www.mongodb.com/cloud/atlas
2. Create free cluster
3. Get connection string (mongodb+srv://...)
4. Use in Step 3

---

## Step 2: Backend Setup (1 minute)

```powershell
# Navigate to backend
cd c:\Hsse-Demo\backend

# Copy environment file
copy .env.example .env

# Generate strong JWT secret
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"

# IMPORTANT: Copy the output and paste into .env as JWT_SECRET
```

**Edit `.env` file:**
```env
MONGO_URI=mongodb://localhost:27017/hsse
JWT_SECRET=<paste-generated-secret-here>
CORS_ORIGIN=http://localhost:5173
BASE_URL=http://localhost:4000
```

**Start backend:**
```powershell
node server.js
```

✅ You should see:
```
Connected to MongoDB
Server listening on port 4000
```

---

## Step 3: Frontend Setup (1 minute)

**Open NEW terminal window:**

```powershell
# Navigate to frontend
cd c:\Hsse-Demo\frontend

# Copy environment file
copy .env.example .env

# Start frontend
npm run dev
```

✅ You should see:
```
VITE ready in XXX ms
Local: http://localhost:5173/
```

---

## Step 4: Access Application (30 seconds)

1. Open browser: **http://localhost:5173**
2. Click **"Sign up here"**
3. Create account:
   - Name: Admin User
   - Email: admin@test.com
   - Password: Test123!
   - Role: Admin
4. Click **"Login"** and use the credentials
5. ✅ **You're in!**

---

## Step 5: Test Upload (30 seconds)

1. Click **"Upload Docs"** in sidebar
2. Fill form:
   - Title: Test Safety Report
   - Category: Safety
   - File: (choose any PDF/image)
3. Click **Upload**
4. Go to **"Documents"** to see uploaded file
5. ✅ **Success!**

---

## 🔧 Troubleshooting

### Backend won't start

**Problem**: `Error: Missing required environment variable: MONGO_URI`
**Solution**: 
```powershell
cd backend
# Make sure .env exists
dir .env
# If not, copy from example
copy .env.example .env
```

---

**Problem**: `MongoNetworkError: failed to connect to server`
**Solution**: 
```powershell
# Check if MongoDB is running
net start MongoDB

# Or use MongoDB Atlas connection string
# Edit backend/.env:
MONGO_URI=mongodb+srv://username:password@cluster.mongodb.net/hsse
```

---

**Problem**: `Error: JWT_SECRET must be at least 32 characters`
**Solution**:
```powershell
# Generate new secret
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
# Copy output to .env file
```

---

### Frontend Issues

**Problem**: `Failed to fetch` or `Network Error`
**Solution**:
1. Check backend is running on port 4000
2. Check `frontend/.env` has correct API URL:
   ```env
   VITE_API_BASE=http://localhost:4000
   ```
3. Restart frontend: `Ctrl+C` then `npm run dev`

---

**Problem**: `Cannot upload file - 401 Unauthorized`
**Solution**: Make sure you're logged in. Clear localStorage and login again:
```javascript
// In browser console (F12)
localStorage.clear();
location.reload();
```

---

### Common Errors

**Error**: `EADDRINUSE: address already in use :::4000`
**Solution**: Port 4000 already in use
```powershell
# Find process using port 4000
netstat -ano | findstr :4000
# Kill process (replace PID)
taskkill /PID <PID> /F
```

---

**Error**: `File too large`
**Solution**: File must be under 5MB. Compress or choose smaller file.

---

**Error**: `Invalid file type`
**Solution**: Only these types allowed:
- Images: JPG, PNG
- Documents: PDF, DOC, DOCX, XLS, XLSX, TXT

---

## 📱 Testing API with Postman

### 1. Register User
```
POST http://localhost:4000/api/auth/register
Content-Type: application/json

{
  "name": "Test User",
  "email": "test@example.com",
  "password": "Test123!",
  "role": "Employee"
}
```

### 2. Login
```
POST http://localhost:4000/api/auth/login
Content-Type: application/json

{
  "email": "test@example.com",
  "password": "Test123!"
}
```

**Copy the `token` from response!**

### 3. Upload Document
```
POST http://localhost:4000/api/upload
Authorization: Bearer <paste-token-here>
Content-Type: multipart/form-data

Form Data:
- file: (select file)
- title: Test Document
- category: safety
- metadata: {}
```

---

## 🎓 Quick Tips

### View Logs
```powershell
# Backend logs show in terminal where you ran `node server.js`
# Look for:
# ✅ "Connected to MongoDB"
# ✅ "Server listening on port 4000"
# ❌ Any error messages
```

### Stop Servers
```powershell
# In each terminal window, press:
Ctrl + C
```

### Restart Backend
```powershell
cd backend
node server.js
# Or with auto-reload:
npx nodemon server.js
```

### Restart Frontend
```powershell
cd frontend
npm run dev
```

### Clear Database (Start Fresh)
```javascript
// In MongoDB shell
use hsse
db.dropDatabase()
```

Or using Compass:
1. Open MongoDB Compass
2. Connect to localhost:27017
3. Delete "hsse" database

---

## 🎯 What to Try Next

1. **Create multiple users** with different roles
2. **Upload various file types** (PDF, images, docs)
3. **Test document editing** - click Edit on Documents page
4. **View dashboard statistics** - go to Home page
5. **Test delete functionality** - delete a document
6. **Check role-based features** (if implemented)

---

## 📚 Additional Resources

- **Full Documentation**: See README.md
- **Security Details**: See SECURITY_FIXES_SUMMARY.md
- **API Reference**: Coming soon (Swagger)

---

## 🆘 Still Having Issues?

1. **Check this guide again** - most issues are environment-related
2. **Verify .env files** - both backend and frontend
3. **Check MongoDB** is running
4. **Clear browser cache** and localStorage
5. **Restart both servers**
6. **Check port availability** (4000 and 5173)

---

## ✅ Success Indicators

You know everything is working when:
- ✅ Backend shows "Connected to MongoDB"
- ✅ Backend shows "Server listening on port 4000"
- ✅ Frontend opens at http://localhost:5173
- ✅ You can create an account
- ✅ You can login successfully
- ✅ You can upload a file
- ✅ Dashboard shows statistics

---

**Happy Coding! 🚀**

*Last updated: November 2, 2025*
