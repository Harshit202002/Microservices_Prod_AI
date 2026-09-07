# RecruiterAI Platform - Production-Grade Multi-Tenant System

A comprehensive, production-ready multi-tenant recruitment platform built with microservices architecture, featuring separate databases per tenant, subdomain support, and extensive customization options.

## 📁 Project Structure

```
recruiter-ai-platform/
├── services/                    # Microservices
│   ├── api-gateway/            # API Gateway & Routing
│   ├── auth-service/           # Authentication & Users
│   ├── tenant-service/         # Multi-tenant Management
│   ├── job-service/            # Job Management
│   ├── application-service/    # Application Tracking
│   ├── notification-service/   # Email & Notifications
│   └── payment-service/        # Payment Processing
├── shared/                     # Shared Resources
│   ├── config/                 # Database Configuration
│   └── models/                 # Shared Data Models
├── scripts/                    # Deployment Scripts
├── nginx/                      # Load Balancer Config
├── docker-compose.yml          # Container Orchestration
└── README.md                   # This File
```

## 🏗️ Architecture Overview

### Microservices Architecture
- **API Gateway** - Routes requests and handles subdomain resolution
- **Auth Service** - Authentication, authorization, and user management
- **Tenant Service** - Multi-tenant management with customization
- **Job Service** - Job description management
- **Application Service** - Application tracking and management
- **Notification Service** - Email notifications with queue processing
- **Payment Service** - Stripe integration for subscriptions

### Key Features
- 🏢 **Multi-tenant with separate databases** per company
- 🌐 **Subdomain support** (company.yourdomain.com)
- 🎨 **Full tenant customization** (logos, colors, themes, CSS)
- 🔐 **Role-based access control** (Manager, Recruiter, Candidate)
- 📧 **Asynchronous email processing** with Redis queues
- 💳 **Stripe payment integration** for subscriptions
- 🐳 **Production-ready Docker setup** with health checks
- 📊 **Monitoring and logging** capabilities
- 🔒 **Security best practices** implemented

## 🚀 Quick Start

### Prerequisites
- Docker & Docker Compose
- Node.js 18+ (for local development)
- Git

### 1. Clone and Setup
```bash
git clone <repository-url>
cd recruiter-ai-platform
cp .env.example .env
```

### 2. Configure Environment
Edit `.env` file with your settings:
```bash
# Required configurations
MONGO_ROOT_PASSWORD=your-secure-password
JWT_SECRET=your-super-secret-jwt-key
SMTP_HOST=your-smtp-host
SMTP_USER=your-email
SMTP_PASS=your-password
```

### 3. Start the Platform

**Windows:**
```cmd
scripts\start-dev.bat
```

**Linux/Mac:**
```bash
chmod +x scripts/start-dev.sh
./scripts/start-dev.sh
```

**Manual Docker Compose:**
```bash
docker-compose up -d
```

### 4. Verify Installation
- API Gateway: http://localhost:8000/health
- All services: `docker-compose ps`

## 🌐 Subdomain Testing (Local Development)

Add to your hosts file (`/etc/hosts` on Linux/Mac, `C:\Windows\System32\drivers\etc\hosts` on Windows):
```
127.0.0.1 test-company.localhost
127.0.0.1 demo-corp.localhost
```

Then access:
- http://test-company.localhost:8000/api/tenant/theme
- http://demo-corp.localhost:8000/api/jd

## 📚 API Documentation

### Core Endpoints

#### 1. Create Tenant
```http
POST http://localhost:8000/api/tenant/create
Content-Type: application/json

{
  "companyName": "Tech Innovations Inc",
  "ownerEmail": "admin@techinnovations.com",
  "plan": "professional"
}
```

#### 2. Register Manager (Subdomain Required)
```http
POST http://test-company.localhost:8000/api/auth/register-manager
Content-Type: application/json

{
  "name": "John Manager",
  "email": "admin@techinnovations.com",
  "password": "SecurePass123"
}
```

#### 3. Customize Tenant
```http
PATCH http://test-company.localhost:8000/api/tenant/customization
Authorization: Bearer <token>
Content-Type: application/json

{
  "primaryColor": "#007bff",
  "secondaryColor": "#6c757d",
  "theme": "light",
  "companyDescription": "We are a leading tech company...",
  "socialLinks": {
    "website": "https://techinnovations.com",
    "linkedin": "https://linkedin.com/company/techinnovations"
  }
}
```

#### 4. Upload Logo
```http
POST http://test-company.localhost:8000/api/tenant/upload/logo
Authorization: Bearer <token>
Content-Type: multipart/form-data

logo: <file>
```

### Complete API Collection
Import `RecruiterAI.postman_collection.json` into Postman for full API testing.

## 🏢 Multi-Tenant Database Architecture

### Database Structure
```
recruiter_ai_master/          # Master database
├── tenants                   # Tenant configurations
├── superadmins              # Super admin users
└── systemsettings           # Global settings

recruiter_ai_tenant_company1/ # Tenant-specific database
├── users                    # Company users
├── jobs                     # Job descriptions
├── applications            # Applications
└── invites                 # User invitations

recruiter_ai_tenant_company2/ # Another tenant database
├── users
├── jobs
├── applications
└── invites
```

### Tenant Isolation
- Each tenant gets a separate MongoDB database
- Complete data isolation between tenants
- Automatic database creation on tenant setup
- Tenant resolution via subdomain middleware

## 🎨 Tenant Customization Features

### Visual Customization
- **Logo Upload** - Company logo with automatic resizing
- **Color Scheme** - Primary, secondary, and accent colors
- **Background Image** - Custom background for job pages
- **Theme Mode** - Light, dark, or auto themes
- **Custom CSS** - Advanced styling capabilities
- **Favicon** - Custom favicon support

### Content Customization
- **Company Description** - About the company
- **Social Links** - Website, LinkedIn, Twitter, etc.
- **Email Templates** - Branded email notifications
- **Job Page Layout** - Customizable job posting appearance

### Settings Configuration
- **Application Settings** - Public applications, cover letter requirements
- **File Upload Limits** - Allowed file types and sizes
- **Notification Preferences** - Email notification settings
- **Localization** - Language and timezone settings

## 🔐 Security Features

### Authentication & Authorization
- JWT-based authentication with refresh tokens
- Role-based access control (RBAC)
- Account lockout after failed attempts
- Password strength requirements
- Secure session management

### Data Protection
- Tenant data isolation
- Input validation and sanitization
- SQL injection prevention
- XSS protection
- CSRF protection via headers
- Rate limiting on all endpoints

### Infrastructure Security
- Docker security best practices
- Non-root container users
- Health checks and monitoring
- Secure environment variable handling
- Network isolation between services

## 📊 Monitoring & Observability

### Health Checks
All services include comprehensive health checks:
```bash
# Check all services
curl http://localhost:8000/health

# Individual service health
curl http://localhost:3001/health  # Auth Service
curl http://localhost:3002/health  # Tenant Service
```

### Logging
- Structured logging with Morgan
- Request tracing with unique IDs
- Error tracking and reporting
- Performance monitoring

### Optional Monitoring Stack
Enable with `--profile monitoring`:
```bash
docker-compose --profile monitoring up -d
```
- **Prometheus** - Metrics collection (http://localhost:9090)
- **Grafana** - Dashboards and visualization (http://localhost:3000)

## 🚀 Production Deployment

### Environment Setup
1. **Domain Configuration**
   ```bash
   ROOT_DOMAIN=yourdomain.com
   BASE_URL=https://api.yourdomain.com
   ```

2. **SSL/TLS Setup**
   - Configure SSL certificates in `nginx/ssl/`
   - Update nginx configuration for HTTPS

3. **Database Security**
   - Use strong MongoDB credentials
   - Enable MongoDB authentication
   - Configure replica sets for high availability

4. **Email Configuration**
   - Configure production SMTP settings
   - Set up email templates
   - Configure bounce handling

### Scaling Considerations
- **Horizontal Scaling** - Multiple instances of each service
- **Database Sharding** - Distribute tenant databases
- **Load Balancing** - Nginx or cloud load balancers
- **Caching** - Redis for session and application caching
- **CDN** - For static assets and file uploads

### Production Checklist
- [ ] Update all default passwords
- [ ] Configure SSL certificates
- [ ] Set up monitoring and alerting
- [ ] Configure backup strategies
- [ ] Set up log aggregation
- [ ] Configure auto-scaling policies
- [ ] Test disaster recovery procedures

## 🛠️ Development

### Local Development Setup
```bash
# Install dependencies for all services
npm run install:all

# Start individual services
npm run dev:auth
npm run dev:tenant
npm run dev:notification

# Run tests
npm test

# Lint code
npm run lint
```

### Service Development
Each service is independently deployable:
```bash
cd services/auth-service
npm install
npm run dev
```

### Database Migrations
```bash
# Run migrations for all tenants
npm run migrate

# Create new migration
npm run migrate:create <migration-name>
```

## 📋 API Testing

### Postman Collection
1. Import `RecruiterAI.postman_collection.json`
2. Set up environment variables
3. Follow the testing guide in `API_TESTING_GUIDE.md`

### Testing Workflow
1. **Create Tenant** → Get subdomain
2. **Register Manager** → Get auth token
3. **Customize Tenant** → Upload logo, set colors
4. **Create Jobs** → Add job descriptions
5. **Manage Applications** → Track candidates

## 🤝 Contributing

### Development Guidelines
- Follow microservices principles
- Maintain API consistency
- Write comprehensive tests
- Document all endpoints
- Follow security best practices

### Code Style
- ESLint configuration provided
- Prettier for code formatting
- Conventional commits
- Pull request reviews required

## 📄 License

This project is licensed under the MIT License - see the LICENSE file for details.

## 🆘 Support

### Common Issues
- **Port conflicts** - Check if ports 8000, 3001-3006 are available
- **Database connection** - Ensure MongoDB is running and accessible
- **Subdomain resolution** - Update hosts file for local testing
- **Email delivery** - Configure SMTP settings correctly

### Getting Help
- Check the troubleshooting guide
- Review service logs: `docker-compose logs <service-name>`
- Open an issue with detailed error information

---

## 🎯 Next Steps

After setup, you can:
1. **Customize the platform** - Add your branding and styling
2. **Integrate with your systems** - Connect to existing HR tools
3. **Scale the infrastructure** - Add more services as needed
4. **Extend functionality** - Add new features and integrations

**Happy recruiting! 🚀**#   M i c r o s e r v i c e s _ P r o d _ A I  
 #   A I _ R e c r u i t e r _ B a c k u p  
 