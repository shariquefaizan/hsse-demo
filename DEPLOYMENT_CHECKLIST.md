# 🚀 Production Deployment Checklist

## Pre-Deployment Security Audit

### ✅ Environment Variables
- [ ] JWT_SECRET is 32+ characters (use crypto.randomBytes)
- [ ] MONGO_URI uses authentication (username/password)
- [ ] NODE_ENV is set to "production"
- [ ] CORS_ORIGIN contains only production domains
- [ ] BASE_URL points to production domain
- [ ] .env files are NOT committed to git (.gitignore configured)

### ✅ Authentication & Authorization
- [ ] All protected routes use authMiddleware
- [ ] JWT expiration time is appropriate (currently 8h)
- [ ] Password field has `select: false` in User model
- [ ] Login route explicitly selects password with `.select('+password')`

### ✅ File Upload Security
- [ ] File size limit set (currently 5MB)
- [ ] File type validation configured
- [ ] Filename sanitization implemented
- [ ] Upload directory has proper permissions (not publicly writable)
- [ ] Old file is deleted when document is updated/deleted

### ✅ Input Validation & Sanitization
- [ ] express-mongo-sanitize configured
- [ ] Request body size limited (10kb for JSON)
- [ ] Consider adding express-validator to routes

### ✅ CORS Configuration
- [ ] CORS whitelist contains only trusted origins
- [ ] Credentials enabled if using cookies
- [ ] No `origin: true` in production

### ✅ Rate Limiting
- [ ] API rate limiter configured (200 requests / 15 min)
- [ ] Consider stricter limits for auth endpoints
- [ ] Consider Redis for distributed rate limiting

### ✅ Security Headers
- [ ] Helmet.js configured
- [ ] Consider adding CSP (Content Security Policy)
- [ ] HSTS header for HTTPS enforcement

---

## Database Configuration

### ✅ MongoDB Setup
- [ ] Production database has authentication enabled
- [ ] Database user has minimal required permissions
- [ ] Connection uses SSL/TLS if available
- [ ] Backups are configured and tested
- [ ] Indexes are created for frequently queried fields

**Recommended Indexes:**
```javascript
// User collection
db.users.createIndex({ email: 1 }, { unique: true })

// Document collection
db.documents.createIndex({ category: 1, createdAt: -1 })
db.documents.createIndex({ status: 1 })
db.documents.createIndex({ uploader: 1 })
```

### ✅ Connection Pooling
- [ ] maxPoolSize configured (default: 10)
- [ ] minPoolSize configured
- [ ] socketTimeoutMS set appropriately

---

## Application Configuration

### ✅ Process Management
- [ ] Using PM2, forever, or systemd for process management
- [ ] Application restarts on crash
- [ ] Application starts on server reboot

**PM2 Setup:**
```bash
npm install -g pm2
cd backend
pm2 start server.js --name hsse-api -i max
pm2 save
pm2 startup
```

### ✅ Logging
- [ ] Production logging configured (Winston/Pino)
- [ ] Log rotation enabled
- [ ] Sensitive data not logged (passwords, tokens)
- [ ] Error tracking service configured (Sentry/Rollbar)

### ✅ Monitoring
- [ ] Uptime monitoring configured
- [ ] Performance monitoring (APM) if needed
- [ ] Disk space alerts for uploads directory
- [ ] Database connection monitoring

---

## Infrastructure

### ✅ Server Configuration
- [ ] Node.js version matches development (v16+)
- [ ] npm packages installed with `npm ci`
- [ ] File upload directory exists and has proper permissions
- [ ] Log directory exists and is writable

### ✅ Reverse Proxy (nginx/Apache)
- [ ] HTTPS/SSL configured
- [ ] HTTP redirects to HTTPS
- [ ] Compression enabled (gzip)
- [ ] Static files cached appropriately
- [ ] Request size limits configured

**Example nginx config:**
```nginx
server {
    listen 443 ssl http2;
    server_name api.yourdomain.com;
    
    ssl_certificate /path/to/cert.pem;
    ssl_certificate_key /path/to/key.pem;
    
    client_max_body_size 6M;
    
    location / {
        proxy_pass http://localhost:4000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
    
    location /uploads {
        alias /path/to/backend/uploads;
        expires 1y;
        add_header Cache-Control "public, immutable";
    }
}
```

### ✅ Firewall
- [ ] Only necessary ports open (443, 22)
- [ ] MongoDB port not publicly accessible
- [ ] Rate limiting at firewall level if available

---

## Frontend Deployment

### ✅ Build Configuration
- [ ] Environment variables set for production
- [ ] `npm run build` succeeds without errors
- [ ] Build files optimized and minified
- [ ] Source maps generated (or excluded if sensitive)

### ✅ Hosting
- [ ] Static files served from CDN if possible
- [ ] Compression enabled (Brotli/gzip)
- [ ] Cache headers configured
- [ ] HTTPS enabled
- [ ] HTTP redirects to HTTPS

**Vite Build:**
```bash
cd frontend
npm run build
# Output in dist/ directory
```

### ✅ Performance
- [ ] Lighthouse score checked (aim for 90+)
- [ ] Images optimized
- [ ] Code splitting implemented
- [ ] Bundle size analyzed

---

## Testing Before Go-Live

### ✅ Manual Testing
- [ ] User registration works
- [ ] User login works
- [ ] Document upload works (various file types)
- [ ] Document editing works
- [ ] Document deletion works
- [ ] Dashboard statistics load correctly
- [ ] File downloads work
- [ ] Unauthorized access is blocked

### ✅ Security Testing
- [ ] Try uploading without authentication (should fail)
- [ ] Try uploading invalid file type (should fail)
- [ ] Try uploading oversized file (should fail)
- [ ] Test CORS from unauthorized origin (should fail)
- [ ] Verify passwords not in API responses
- [ ] Test with SQL/NoSQL injection payloads
- [ ] Test XSS vectors in form inputs

### ✅ Load Testing (Optional)
- [ ] Use Apache Bench or Artillery to test load
- [ ] Database performance under load
- [ ] Memory leaks checked

---

## Data Migration (if applicable)

### ✅ Backup
- [ ] Existing data backed up
- [ ] Backup tested and can be restored
- [ ] Rollback plan documented

### ✅ Migration
- [ ] Test migration on staging environment first
- [ ] Document any schema changes
- [ ] Consider data validation after migration

---

## Documentation

### ✅ For Team
- [ ] README.md updated with production setup
- [ ] API documentation available (Swagger)
- [ ] Environment variable documentation
- [ ] Deployment runbook created
- [ ] Rollback procedures documented

### ✅ For Users
- [ ] User guide created
- [ ] FAQ page if needed
- [ ] Support contact information
- [ ] Terms of service / Privacy policy

---

## Post-Deployment

### ✅ Immediate (First Hour)
- [ ] Verify application is accessible
- [ ] Test critical user flows
- [ ] Monitor error logs
- [ ] Check server resource usage
- [ ] Verify database connectivity

### ✅ First Day
- [ ] Monitor error rates
- [ ] Check response times
- [ ] Verify backups running
- [ ] Test alerting/monitoring
- [ ] Review security logs

### ✅ First Week
- [ ] Analyze usage patterns
- [ ] Performance optimization if needed
- [ ] User feedback collection
- [ ] Security audit results review

---

## Maintenance Schedule

### Daily
- [ ] Check error logs
- [ ] Monitor disk space
- [ ] Verify backups completed

### Weekly
- [ ] Review security alerts
- [ ] Check for dependency updates
- [ ] Performance metrics review

### Monthly
- [ ] Security patches applied
- [ ] Dependency updates (after testing)
- [ ] Database optimization
- [ ] Log cleanup/archival

---

## Rollback Plan

### If Issues Occur:

1. **Identify the Issue**
   - Check error logs
   - Check monitoring dashboards
   - Check user reports

2. **Quick Fixes**
   - Restart application: `pm2 restart hsse-api`
   - Clear cache if using Redis
   - Check database connectivity

3. **Rollback Procedure**
   ```bash
   # Stop current version
   pm2 stop hsse-api
   
   # Restore previous version
   git checkout <previous-commit-hash>
   npm ci
   
   # Restart
   pm2 start server.js --name hsse-api
   ```

4. **Database Rollback (if needed)**
   ```bash
   # Restore from backup
   mongorestore --host <host> --db hsse /path/to/backup
   ```

---

## Emergency Contacts

**Technical Team:**
- Lead Developer: [Name, Email, Phone]
- DevOps: [Name, Email, Phone]
- Database Admin: [Name, Email, Phone]

**Hosting/Infrastructure:**
- Hosting Provider Support: [URL, Phone]
- Domain Registrar: [URL, Phone]
- SSL Certificate Provider: [URL]

**Third-Party Services:**
- MongoDB Atlas: support.mongodb.com
- Email Service: [If applicable]
- CDN Provider: [If applicable]

---

## Success Criteria

Deployment is successful when:
- ✅ Application accessible at production URL
- ✅ HTTPS working correctly
- ✅ Users can register and login
- ✅ File uploads work
- ✅ No critical errors in logs
- ✅ Response times < 500ms for most requests
- ✅ Database backups running
- ✅ Monitoring/alerting operational

---

## Final Sign-Off

| Role | Name | Signature | Date |
|------|------|-----------|------|
| Developer | | | |
| Tech Lead | | | |
| Security | | | |
| Operations | | | |

---

**Notes:**
- This checklist should be completed for staging deployment first
- All items should be checked before production deployment
- Keep this document updated as requirements change
- Schedule post-deployment review meeting

---

*Last updated: November 2, 2025*
*Version: 1.0*
