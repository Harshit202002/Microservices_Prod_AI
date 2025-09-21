# 🌐 Subdomain Setup Guide - lvh.me Integration

## 🎯 **What is lvh.me?**

`lvh.me` is a magic domain that automatically resolves to `127.0.0.1` (localhost) for any subdomain. This means:
- `company.lvh.me` → `127.0.0.1`
- `test.lvh.me` → `127.0.0.1`
- `anything.lvh.me` → `127.0.0.1`

**No hosts file modification needed!** 🎉

---

## 🚀 **Quick Start**

### **1. Start the Backend:**
```bash
docker-compose up -d --build
```

### **2. Verify Health:**
```bash
curl http://localhost:8000/health
```

### **3. Access Main Portal:**
```
http://lvh.me:8000
```

---

## 🏗️ **Subdomain Structure**

### **Main Domains:**
- **API Server**: `http://lvh.me:8000`
- **Frontend**: `http://lvh.me:3000` (when frontend is ready)

### **Tenant Subdomains:**
- **TechCorp**: `http://techcorp-solutions.lvh.me:8000`
- **StartupCorp**: `http://startupcorp.lvh.me:8000`
- **Any Company**: `http://{company-slug}.lvh.me:8000`

### **Example URLs:**
```
Main Portal:     http://lvh.me:8000
TechCorp API:    http://techcorp-solutions.lvh.me:8000
StartupCorp API: http://startupcorp.lvh.me:8000
Job Page:        http://techcorp-solutions.lvh.me:8000/api/jd/j/job_123
```

---

## 🧪 **Complete Testing Workflow**

### **Step 1: Register Super Admin**
```bash
curl -X POST http://lvh.me:8000/api/auth/register-super-admin \
  -H "Content-Type: application/json" \
  -d '{
    "name": "System Administrator",
    "email": "admin@recruiterai.com",
    "password": "SuperSecure123!",
    "superAdminKey": "super-admin-key-change-in-production"
  }'
```

### **Step 2: Login as Super Admin**
```bash
curl -X POST http://lvh.me:8000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "admin@recruiterai.com",
    "password": "SuperSecure123!"
  }'
```

### **Step 3: Create Tenant**
```bash
curl -X POST http://lvh.me:8000/api/super-admin/create-tenant \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "companyName": "TechCorp Solutions",
    "tenantAdminName": "John Smith",
    "tenantAdminEmail": "john@techcorp.com",
    "plan": "professional"
  }'
```

**Response includes:**
```json
{
  "success": true,
  "data": {
    "tenant": {
      "subdomain": "techcorp-solutions.lvh.me",
      "localUrl": "http://techcorp-solutions.lvh.me:8000"
    }
  }
}
```

### **Step 4: Test Tenant Subdomain**
```bash
# Test tenant-specific API
curl http://techcorp-solutions.lvh.me:8000/api/tenant/theme

# Test tenant login
curl -X POST http://techcorp-solutions.lvh.me:8000/api/auth/tenant-login/techcorp-solutions \
  -H "Content-Type: application/json" \
  -d '{
    "email": "john@techcorp.com",
    "password": "GENERATED_PASSWORD"
  }'
```

---

## 🔧 **Backend Configuration**

### **Updated CORS Settings:**
```javascript
app.use(cors({
  origin: [
    'http://lvh.me:3000',
    'http://localhost:3000',
    /^http:\/\/.*\.lvh\.me:3000$/,
    /^http:\/\/.*\.lvh\.me:8000$/,
    /^http:\/\/.*\.localhost:3000$/
  ],
  credentials: true
}));
```

### **Subdomain Detection:**
```javascript
const host = req.get('host');
const subdomain = host?.split('.')[0];

if (subdomain && subdomain !== 'localhost' && subdomain !== 'lvh' && !subdomain.includes('localhost')) {
  tenant = await Tenant.findOne({ slug: subdomain });
}
```

### **Tenant Creation:**
```javascript
const subdomain = `${slug}.lvh.me`;
const localUrl = `http://${slug}.lvh.me:8000`;
```

---

## 📧 **Email Notifications**

### **Email Content Updated:**
When you create a tenant, the email will contain:
```
Portal URL: http://techcorp-solutions.lvh.me:8000
Email: john@techcorp.com
Password: [Generated Password]
```

### **All Roles Get Emails:**
- **Tenant Admin**: Welcome email with portal URL
- **RMG Admin**: Credentials with subdomain access
- **Recruiters**: Onboarding with company-specific URL

---

## 🎯 **Testing Each Role**

### **1. Super Admin Testing:**
```bash
# Main portal access
curl http://lvh.me:8000/api/auth/login

# Create multiple tenants
curl -X POST http://lvh.me:8000/api/super-admin/create-tenant \
  -H "Authorization: Bearer TOKEN" \
  -d '{"companyName": "StartupCorp", ...}'
```

### **2. Tenant Admin Testing:**
```bash
# Tenant-specific login
curl -X POST http://techcorp-solutions.lvh.me:8000/api/auth/tenant-login/techcorp-solutions

# Create RMG
curl -X POST http://techcorp-solutions.lvh.me:8000/api/tenant-admin/create-rmg

# Create recruiters
curl -X POST http://techcorp-solutions.lvh.me:8000/api/tenant-admin/create-recruiter
```

### **3. Recruiter Testing:**
```bash
# Login as recruiter
curl -X POST http://techcorp-solutions.lvh.me:8000/api/auth/tenant-login/techcorp-solutions

# Create jobs
curl -X POST http://techcorp-solutions.lvh.me:8000/api/jd

# View applications
curl http://techcorp-solutions.lvh.me:8000/api/applications
```

---

## 🌍 **Browser Testing**

### **Open in Browser:**
1. **Main Portal**: `http://lvh.me:8000/health`
2. **Tenant Portal**: `http://techcorp-solutions.lvh.me:8000/health`
3. **Public Job**: `http://techcorp-solutions.lvh.me:8000/api/jd/j/job_123`

### **Subdomain Verification:**
```javascript
// In browser console
console.log(window.location.hostname);
// Should show: "techcorp-solutions.lvh.me"
```

---

## 🔍 **Troubleshooting**

### **Common Issues:**

#### **1. Subdomain Not Working**
- **Problem**: `company.lvh.me` not resolving
- **Solution**: Check internet connection (lvh.me requires DNS lookup)
- **Alternative**: Use `company.localhost` and add to hosts file

#### **2. CORS Errors**
- **Problem**: Frontend can't connect to subdomain API
- **Solution**: Verify CORS configuration includes `*.lvh.me` patterns

#### **3. Tenant Not Found**
- **Problem**: API returns "Tenant not found"
- **Solution**: Ensure tenant slug matches subdomain exactly

### **Debug Commands:**
```bash
# Test DNS resolution
nslookup techcorp-solutions.lvh.me

# Test API connectivity
curl -v http://techcorp-solutions.lvh.me:8000/health

# Check tenant exists
curl http://lvh.me:8000/api/tenants/list
```

---

## 📊 **Advantages of lvh.me**

### **✅ Benefits:**
- **No hosts file editing** required
- **Works immediately** on any machine
- **Real subdomain behavior** for testing
- **Easy sharing** with team members
- **Production-like** environment locally

### **✅ Perfect for:**
- **Local development** with real subdomains
- **Team collaboration** without setup
- **Demo environments** that work anywhere
- **Testing subdomain logic** before production

---

## 🚀 **Production Migration**

### **When Ready for Production:**
1. **Buy Domain**: `recruiterai.com`
2. **Update Code**: Replace `lvh.me` with `recruiterai.com`
3. **DNS Setup**: Configure wildcard `*.recruiterai.com`
4. **SSL**: Add certificates for subdomains

### **Code Changes for Production:**
```javascript
// Change from:
const subdomain = `${slug}.lvh.me`;

// To:
const subdomain = `${slug}.recruiterai.com`;
```

---

## 🎉 **Ready to Use!**

Your RecruiterAI platform now supports **real subdomains** with:
- ✅ **Automatic subdomain resolution** via lvh.me
- ✅ **No hosts file modification** needed
- ✅ **Complete tenant isolation** per subdomain
- ✅ **Production-like behavior** locally
- ✅ **Easy team sharing** and collaboration

**Start testing with real subdomains immediately!** 🚀

---

## 📋 **Quick Reference**

### **Main URLs:**
- API Health: `http://lvh.me:8000/health`
- Super Admin: `http://lvh.me:8000/api/auth/login`
- Tenant List: `http://lvh.me:8000/api/tenants/list`

### **Tenant URLs:**
- Tenant API: `http://{slug}.lvh.me:8000`
- Tenant Login: `http://{slug}.lvh.me:8000/api/auth/tenant-login/{slug}`
- Tenant Theme: `http://{slug}.lvh.me:8000/api/tenant/theme`

**Your subdomain-enabled RecruiterAI platform is ready!** 🎯