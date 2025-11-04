# Inverness Tank - HSSE Compliance Management System

A full-stack MERN (MongoDB, Express, React, Node.js) application for managing Health, Safety, Security, and Environment (HSSE) compliance documents with a professional admin interface.

## ✨ Version 2.0 - Admin Dashboard Edition

### 🎨 **NEW: Professional UI with Ant Design**
- Modern admin dashboard with interactive charts
- User management system with full CRUD operations
- Comprehensive settings panel with multiple tabs
- Responsive design optimized for all devices
- Real-time data visualization with Recharts

## 🚀 Features

### Core Features
- **User Authentication**: Secure login/signup with JWT tokens
- **Role-Based Access Control**: Admin, Manager, and Employee roles
- **Document Management**: Upload, edit, delete, and categorize documents
- **Dashboard Analytics**: Real-time statistics with interactive charts
- **Auto-Tagging**: Intelligent document categorization
- **Secure File Upload**: Validated file types (5MB limit) and sanitized filenames
- **Professional UI**: Ant Design components with Tailwind CSS

### Admin Features
- **Admin Dashboard**: KPI cards, pie charts, line charts, and bar charts
- **User Management**: Add, edit, delete users with role assignment
- **Settings Panel**: Profile, security, notifications, and system configuration
- **Search & Filter**: Advanced table filtering and real-time search
- **Responsive Sidebar**: Collapsible navigation with icons

### Security Features
- ✅ JWT authentication on all protected routes
- ✅ File upload validation (type and size)
- ✅ NoSQL injection protection
- ✅ XSS attack prevention
- ✅ CORS whitelist configuration
- ✅ Password field protection
- ✅ Rate limiting on API endpoints

## 📋 Prerequisites

- Node.js (v16 or higher)
- MongoDB (v4.4 or higher)
- npm or yarn

## 🔧 Installation

### Backend Setup

1. Navigate to the backend folder:
```bash
cd backend
```

2. Install dependencies:
```bash
npm install
```

3. Create a `.env` file (copy from `.env.example`):
```bash
cp .env.example .env
```

4. Update the `.env` file with your configuration:
```env
NODE_ENV=development
PORT=4000
MONGO_URI=mongodb://localhost:27017/hsse
JWT_SECRET=your-super-secret-jwt-key-minimum-32-characters-long
CORS_ORIGIN=http://localhost:5173
BASE_URL=http://localhost:4000
```

**⚠️ IMPORTANT**: Generate a strong JWT secret:
```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

5. Start the backend server:
```bash
node server.js
```

Or with nodemon for development:
```bash
npx nodemon server.js
```

### Frontend Setup

1. Navigate to the frontend folder:
```bash
cd frontend
```

2. Install dependencies:
```bash
npm install
```

3. Create a `.env` file (copy from `.env.example`):
```bash
cp .env.example .env
```

4. Update the `.env` file:
```env
VITE_API_BASE=http://localhost:4000
```

5. Start the development server:
```bash
npm run dev
```

6. Open your browser and navigate to `http://localhost:5173`

## 🔒 Security Features

### Recent Security Enhancements

✅ **Authentication Required**: All document operations (upload, edit, delete) now require authentication
✅ **File Upload Validation**: 
  - Maximum file size: 5MB
  - Allowed types: JPEG, PNG, PDF, DOC, DOCX, XLS, XLSX, TXT
  - Filename sanitization to prevent path traversal attacks
✅ **Input Sanitization**: Protection against NoSQL injection and XSS attacks
✅ **CORS Protection**: Configurable allowed origins
✅ **Password Security**: Passwords excluded from query results by default
✅ **Rate Limiting**: API rate limiting to prevent abuse
✅ **Security Headers**: Helmet.js for secure HTTP headers

## 📁 Project Structure

```
backend/
├── middleware/
│   └── auth.js              # JWT authentication middleware
├── models/
│   ├── Document.js          # Document schema
│   └── User.js              # User schema with bcrypt
├── routes/
│   ├── auth.js              # Login/signup endpoints
│   ├── upload.js            # Document CRUD operations
│   └── users.js             # User statistics
├── uploads/                 # File storage directory
├── .env.example             # Environment template
├── package.json
└── server.js                # Express app entry point

frontend/
├── src/
│   ├── components/
│   │   ├── Footer.jsx
│   │   ├── Header.jsx
│   │   └── Sidebar.jsx
│   ├── pages/
│   │   ├── Added.jsx        # Document list & management
│   │   ├── Dashboard.jsx    # Document upload
│   │   ├── Home.jsx         # Analytics dashboard
│   │   ├── Login.jsx
│   │   └── Signup.jsx
│   ├── App.jsx
│   └── main.jsx
├── .env.example
├── package.json
└── vite.config.js
```

## 🔑 API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - User login

### Documents (Protected)
- `POST /api/upload` - Upload new document
- `GET /api/documents` - List all documents
- `PUT /api/documents/:id` - Update document
- `DELETE /api/documents/:id` - Delete document
- `GET /api/documents-category-counts` - Category statistics
- `GET /api/status-counts` - Status statistics

### Users
- `GET /api/users` - User statistics

## 🧪 Testing

Currently, test infrastructure is being set up. To run tests (once available):

```bash
# Backend tests
cd backend
npm test

# Frontend tests
cd frontend
npm test
```

## 🚢 Deployment

### Production Checklist

- [ ] Generate strong JWT_SECRET (32+ characters)
- [ ] Set NODE_ENV=production
- [ ] Configure production MongoDB URI
- [ ] Set CORS_ORIGIN to your production domain(s)
- [ ] Enable HTTPS/SSL
- [ ] Configure reverse proxy (nginx/Apache)
- [ ] Set up process manager (PM2)
- [ ] Configure database backups
- [ ] Enable logging service
- [ ] Set up monitoring (Sentry, LogRocket)

### Using PM2 (Recommended)

```bash
npm install -g pm2
cd backend
pm2 start server.js --name hsse-backend
pm2 save
pm2 startup
```

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

## 📝 License

This project is licensed under the ISC License.

## 👨‍💻 Developer

Developed by **Sharique Faizan**

## 🐛 Known Issues & Roadmap

### Current Limitations
- No pagination for large document lists
- No email verification for new users
- No password reset functionality
- No document versioning
- No audit logs

### Planned Features
- [ ] Email notifications
- [ ] Advanced search and filtering
- [ ] Document versioning
- [ ] Audit trail
- [ ] Export to PDF/Excel
- [ ] Mobile app (React Native)
- [ ] Real-time collaboration
- [ ] Integration with external storage (S3, Azure Blob)

## 📞 Support

For issues or questions, please open an issue in the GitHub repository.

---

**⚠️ Security Notice**: Always keep your dependencies up to date and never commit `.env` files to version control.
