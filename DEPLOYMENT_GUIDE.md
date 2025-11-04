# HSSE Compliance System - Complete Setup Guide

## ✅ All Recent Updates (November 2, 2025)

### 1. Nodemon Added ✅
- Development auto-restart on file changes
- Custom nodemon configuration
- New npm scripts

### 2. Environment Variables Enhanced ✅  
- Comprehensive `.env` for backend with all configs
- Vite `.env` for frontend with VITE_ prefix
- `.env.example` templates for both

### 3. FormData Upload ✅
- Already implemented correctly in Documents.jsx
- Uses FormData for file uploads with metadata
- Proper Authorization headers

### 4. Modern Folder Structure ✅
- Guide created in `FOLDER_STRUCTURE_GUIDE.md`
- Ready to implement when needed
- Feature-based frontend architecture
- Clean architecture backend pattern

---

## 🚀 Quick Start

### Backend Setup

```powershell
# Navigate to backend
cd c:\Hsse-Demo\backend

# Install dependencies (if not done)
npm install

# Run with nodemon (auto-restart)
npm run dev

# Or run normally
npm start

# Seed admin user
npm run seed

# Clean database
npm run cleanup

# Test authentication
npm run test-auth
```

### Frontend Setup

```powershell
# Navigate to frontend  
cd c:\Hsse-Demo\frontend

# Install dependencies
npm install

# Run development server
npm run dev

# Build for production
npm run build

# Preview production build
npm run preview
```

---

## 📦 NPM Scripts

### Backend (package.json)
```json
{
  "start": "node server.js",         // Production
  "dev": "nodemon server.js",        // Development with auto-restart
  "seed": "node seed-admin.js",      // Create admin user
  "cleanup": "node cleanup-db.js",   // Fix database roles
  "test-auth": "node test-auth.js"   // Test authentication
}
```

### Frontend (package.json)
```json
{
  "dev": "vite",                     // Development server
  "build": "vite build",             // Production build
  "preview": "vite preview",         // Preview build
  "lint": "eslint ."                 // Lint code
}
```

---

## 🔧 Environment Variables

### Backend (.env)

```env
# Server
NODE_ENV=development
PORT=4000
BASE_URL=http://localhost:4000

# Database
MONGO_URI=mongodb+srv://...

# JWT
JWT_SECRET=your-secret-key
JWT_EXPIRE=8h

# SMTP Email
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-email@gmail.com
SMTP_PASSWORD=your-app-password
EMAIL_FROM="HSSE System <your-email@gmail.com>"

# CORS
CORS_ORIGIN=http://localhost:5173,http://localhost:3000

# File Upload
MAX_FILE_SIZE=5242880
ALLOWED_FILE_TYPES=.pdf,.doc,.docx,.xls,.xlsx,.jpg,.jpeg,.png

# Rate Limiting
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=200

# Admin
ADMIN_DEFAULT_PASSWORD=admin123
```

### Frontend (.env)

```env
# API (must have VITE_ prefix)
VITE_API_BASE=http://localhost:4000

# App Config
VITE_APP_NAME="HSSE Compliance System"
VITE_APP_VERSION=1.0.0

# Features
VITE_ENABLE_EMAIL_NOTIFICATIONS=true
VITE_ENABLE_DOCUMENT_PREVIEW=true

# File Upload (must match backend)
VITE_MAX_FILE_SIZE=5242880
VITE_ALLOWED_FILE_TYPES=.pdf,.doc,.docx,.xls,.xlsx,.jpg,.jpeg,.png
```

---

## 🎯 Testing Workflow

### 1. Start Backend
```powershell
cd backend
npm run dev
```
Expected output:
```
[nodemon] starting `node server.js`
Connected to MongoDB
Server listening on port 4000
✅ SMTP Server is ready to send emails
```

### 2. Start Frontend
```powershell
cd frontend
npm run dev
```
Expected output:
```
VITE v7.1.7  ready in 500 ms

➜  Local:   http://localhost:5173/
➜  Network: use --host to expose
```

### 3. Test Admin Login
- Navigate to: http://localhost:5173/login
- Email: `admin@hsse.com`
- Password: `admin123`
- Should redirect to dashboard

### 4. Test Employee Signup
- Navigate to: http://localhost:5173/signup
- Fill all fields
- Submit
- Check email (or spam folder)
- Login with new credentials

### 5. Test Document Upload
- Login as admin or employee
- Go to Documents page
- Click "Upload Document"
- Select file and fill metadata
- Submit
- Check email for confirmation

---

## 🐛 Common Issues & Solutions

### Issue 1: "Cannot set property query"
**Status**: ✅ FIXED
**Solution**: Updated mongoSanitize configuration in server.js

### Issue 2: Login not working after signup
**Status**: ✅ FIXED  
**Solution**: Added email normalization (lowercase) in auth routes

### Issue 3: MongoDB deprecation warnings
**Status**: ✅ FIXED
**Solution**: Removed deprecated useNewUrlParser and useUnifiedTopology options

### Issue 4: No email received
**Check**:
- Spam folder
- SMTP credentials in .env
- Backend console for email logs
- Gmail security settings (use App Password)

### Issue 5: Nodemon not restarting
**Solutions**:
- Check nodemon.json configuration
- Try: `npm run dev` instead of `npm start`
- Verify file changes in watched directories

### Issue 6: Frontend env variables not working
**Remember**:
- Must be prefixed with `VITE_`
- Restart dev server after changing .env
- Access via `import.meta.env.VITE_VARIABLE_NAME`

---

## 📁 Current Project Structure

```
Hsse-Demo/
├── backend/
│   ├── middleware/          # Auth middleware
│   ├── models/              # Mongoose models
│   ├── routes/              # API routes
│   ├── uploads/             # Uploaded files
│   ├── utils/               # Email service, helpers
│   ├── scripts/             # Utility scripts
│   │   ├── seed-admin.js
│   │   ├── cleanup-db.js
│   │   └── test-auth.js
│   ├── .env                 # Environment variables
│   ├── nodemon.json         # Nodemon configuration
│   ├── package.json
│   └── server.js            # Entry point
│
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── assets/
│   │   ├── components/      # Reusable components
│   │   │   ├── AdminLayout.jsx
│   │   │   ├── Header.jsx
│   │   │   ├── Sidebar.jsx
│   │   │   └── Footer.jsx
│   │   ├── pages/           # Page components
│   │   │   ├── Login.jsx
│   │   │   ├── Signup.jsx
│   │   │   ├── Dashboard.jsx
│   │   │   ├── Documents.jsx
│   │   │   ├── UsersManagement.jsx
│   │   │   └── Settings.jsx
│   │   ├── App.jsx
│   │   ├── main.jsx
│   │   └── index.css
│   ├── .env                 # Environment variables
│   ├── package.json
│   ├── vite.config.js
│   └── tailwind.config.js
│
├── FOLDER_STRUCTURE_GUIDE.md     # Modern structure guide
├── AUTHENTICATION_FIXES.md       # Auth fixes documentation
├── AUTH_TESTING_GUIDE.md         # Testing guide
├── FIXES_SUMMARY.md              # Quick reference
├── QUICKSTART.md                 # Quick start guide
└── README.md                     # Project readme
```

---

## 🔒 Security Features

- ✅ Password hashing (bcrypt, 10 rounds)
- ✅ JWT authentication (8h expiration)
- ✅ NoSQL injection prevention (custom middleware)
- ✅ Rate limiting (200 req/15min)
- ✅ CORS whitelist
- ✅ Security headers (Helmet)
- ✅ XSS protection
- ✅ Admin user protection
- ✅ File upload validation
- ✅ Email normalization (case-insensitive)

---

## 📊 Tech Stack

### Backend
- **Runtime**: Node.js
- **Framework**: Express 5.1.0
- **Database**: MongoDB + Mongoose 8.19.2
- **Authentication**: JWT + bcryptjs
- **Email**: Nodemailer
- **Security**: Helmet, express-rate-limit, custom sanitization
- **Dev Tools**: Nodemon, Morgan (logging)

### Frontend
- **Framework**: React 19.1.1
- **Build Tool**: Vite 7.1.7
- **UI Library**: Ant Design 5.x
- **Styling**: Tailwind CSS 4.1.16
- **Charts**: Recharts 2.x
- **Routing**: React Router 7.9.5
- **Notifications**: SweetAlert2
- **Date**: dayjs

---

## 🚀 Production Deployment Checklist

### Backend
- [ ] Set `NODE_ENV=production` in .env
- [ ] Use strong JWT_SECRET (generate new)
- [ ] Set proper CORS_ORIGIN (your domain)
- [ ] Configure MongoDB Atlas properly
- [ ] Set up proper logging (Winston/Pino)
- [ ] Enable HTTPS
- [ ] Set up process manager (PM2)
- [ ] Configure firewall rules
- [ ] Set up monitoring (New Relic/DataDog)
- [ ] Create backup strategy

### Frontend
- [ ] Build: `npm run build`
- [ ] Update VITE_API_BASE to production API
- [ ] Test build: `npm run preview`
- [ ] Deploy dist folder to hosting
- [ ] Configure CDN (optional)
- [ ] Set up SSL certificate
- [ ] Configure DNS
- [ ] Test all features in production
- [ ] Set up error tracking (Sentry)
- [ ] Configure analytics (optional)

---

## 📞 Support & Documentation

- **Folder Structure**: See `FOLDER_STRUCTURE_GUIDE.md`
- **Authentication**: See `AUTHENTICATION_FIXES.md`
- **Testing**: See `AUTH_TESTING_GUIDE.md`
- **Quick Reference**: See `FIXES_SUMMARY.md`

---

## 🎉 Recent Fixes Applied

1. ✅ Fixed "Cannot set property query" error
2. ✅ Added nodemon for development
3. ✅ Enhanced environment variables
4. ✅ Verified FormData usage
5. ✅ Created modern folder structure guide
6. ✅ Fixed MongoDB deprecation warnings
7. ✅ Added comprehensive npm scripts
8. ✅ Improved documentation

**System Status**: 🟢 All Systems Operational

---

Last Updated: November 2, 2025
