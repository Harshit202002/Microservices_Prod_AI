# RecruiterAI Platform - Production Deployment Guide

## 🚀 Production Deployment Checklist

### Pre-Deployment Requirements

#### Infrastructure
- [ ] **Docker & Docker Compose** installed on production server
- [ ] **Domain name** configured with DNS
- [ ] **SSL certificates** obtained (Let's Encrypt recommended)
- [ ] **MongoDB cluster** or managed database service
- [ ] **Redis cluster** or managed cache service
- [ ] **SMTP service** for email delivery
- [ ] **S3 bucket** or file storage service
- [ ] **Load balancer** (if using multiple instances)

#### Security
- [ ] **Firewall rules** configured
- [ ] **VPN access** for management
- [ ] **Backup strategy** implemented
- [ ] **Monitoring** and alerting setup
- [ ] **Log aggregation** configured

### 1. Server Setup

#### System Requirements
```bash
# Minimum production requirements
CPU: 4 cores
RAM: 8GB
Storage: 100GB SSD
Network: 1Gbps

# Recommended for high traffic
CPU: 8 cores
RAM: 16GB
Storage: 500GB SSD
Network: 10Gbps
```

#### Install Dependencies
```bash
# Update system
sudo apt update && sudo apt upgrade -y

# Install Docker
curl -fsSL https://get.docker.com -o get-docker.sh
sudo sh get-docker.sh
sudo usermod -aG docker $USER

# Install Docker Compose
sudo curl -L "https://github.com/docker/compose/releases/latest/download/docker-compose-$(uname -s)-$(uname -m)" -o /usr/local/bin/docker-compose
sudo chmod +x /usr/local/bin/docker-compose

# Install additional tools
sudo apt install -y nginx certbot python3-certbot-nginx htop iotop
```

### 2. Domain and SSL Configuration

#### DNS Setup
```bash
# A Records
yourdomain.com          → YOUR_SERVER_IP
*.yourdomain.com        → YOUR_SERVER_IP
api.yourdomain.com      → YOUR_SERVER_IP
```

#### SSL Certificate (Let's Encrypt)
```bash
# Install certbot
sudo apt install certbot python3-certbot-nginx

# Generate wildcard certificate
sudo certbot certonly --manual --preferred-challenges=dns \
  -d yourdomain.com -d *.yourdomain.com

# Auto-renewal
sudo crontab -e
# Add: 0 12 * * * /usr/bin/certbot renew --quiet
```

### 3. Production Environment Configuration

#### Create Production .env
```bash
# Copy and customize
cp .env.example .env.production

# Edit with production values
nano .env.production
```

#### Production Environment Variables
```bash
# Environment
NODE_ENV=production

# Domain Configuration
ROOT_DOMAIN=yourdomain.com
BASE_URL=https://api.yourdomain.com

# Database (Use managed MongoDB service)
MONGO_ROOT_USERNAME=admin
MONGO_ROOT_PASSWORD=SUPER_SECURE_PASSWORD_HERE
MASTER_MONGO_URI=mongodb+srv://admin:PASSWORD@cluster.mongodb.net/recruiter_ai_master
TENANT_MONGO_URI=mongodb+srv://admin:PASSWORD@cluster.mongodb.net

# Redis (Use managed Redis service)
REDIS_HOST=your-redis-cluster.cache.amazonaws.com
REDIS_PORT=6379
REDIS_PASSWORD=REDIS_SECURE_PASSWORD

# JWT (Generate strong secret)
JWT_SECRET=$(openssl rand -base64 64)
JWT_EXPIRES_IN=24h

# Email (Use production SMTP)
SMTP_HOST=smtp.sendgrid.net
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=apikey
SMTP_PASS=YOUR_SENDGRID_API_KEY
FROM_EMAIL=noreply@yourdomain.com

# File Storage (Use S3)
USE_S3=true
AWS_ACCESS_KEY_ID=YOUR_AWS_ACCESS_KEY
AWS_SECRET_ACCESS_KEY=YOUR_AWS_SECRET_KEY
AWS_REGION=us-east-1
S3_BUCKET_NAME=recruiter-ai-production-assets

# Stripe
STRIPE_SECRET_KEY=sk_live_YOUR_LIVE_SECRET_KEY
STRIPE_WEBHOOK_SECRET=whsec_YOUR_WEBHOOK_SECRET

# Security
CORS_ORIGIN=https://yourdomain.com,https://api.yourdomain.com
RATE_LIMIT_MAX_REQUESTS=100
```

### 4. Production Docker Compose

#### Create production compose file
```yaml
# docker-compose.prod.yml
version: '3.8'

services:
  # Use external databases in production
  api-gateway:
    build:
      context: ./services/api-gateway
      dockerfile: Dockerfile
    restart: unless-stopped
    environment:
      - NODE_ENV=production
    env_file:
      - .env.production
    ports:
      - "8000:8000"
    deploy:
      replicas: 2
      resources:
        limits:
          memory: 512M
        reservations:
          memory: 256M
    healthcheck:
      test: ["CMD", "curl", "-f", "http://localhost:8000/health"]
      interval: 30s
      timeout: 10s
      retries: 3
    logging:
      driver: "json-file"
      options:
        max-size: "10m"
        max-file: "3"

  auth-service:
    build:
      context: .
      dockerfile: services/auth-service/Dockerfile
    restart: unless-stopped
    environment:
      - NODE_ENV=production
    env_file:
      - .env.production
    deploy:
      replicas: 2
      resources:
        limits:
          memory: 512M
        reservations:
          memory: 256M
    healthcheck:
      test: ["CMD", "curl", "-f", "http://localhost:3001/health"]
      interval: 30s
      timeout: 10s
      retries: 3

  # ... other services with similar configuration

  nginx:
    image: nginx:alpine
    restart: unless-stopped
    ports:
      - "80:80"
      - "443:443"
    volumes:
      - ./nginx/nginx.prod.conf:/etc/nginx/nginx.conf:ro
      - /etc/letsencrypt:/etc/letsencrypt:ro
      - ./logs/nginx:/var/log/nginx
    depends_on:
      - api-gateway
    logging:
      driver: "json-file"
      options:
        max-size: "10m"
        max-file: "3"

networks:
  default:
    driver: bridge
    ipam:
      config:
        - subnet: 172.20.0.0/16
```

### 5. Production Nginx Configuration

#### Create production nginx config
```nginx
# nginx/nginx.prod.conf
user nginx;
worker_processes auto;
error_log /var/log/nginx/error.log warn;
pid /var/run/nginx.pid;

events {
    worker_connections 2048;
    use epoll;
    multi_accept on;
}

http {
    include /etc/nginx/mime.types;
    default_type application/octet-stream;

    # Logging
    log_format main '$remote_addr - $remote_user [$time_local] "$request" '
                    '$status $body_bytes_sent "$http_referer" '
                    '"$http_user_agent" "$http_x_forwarded_for" '
                    '$request_time $upstream_response_time';
    
    access_log /var/log/nginx/access.log main;

    # Performance optimizations
    sendfile on;
    tcp_nopush on;
    tcp_nodelay on;
    keepalive_timeout 65;
    types_hash_max_size 2048;
    client_max_body_size 50M;
    client_body_timeout 60s;
    client_header_timeout 60s;

    # Gzip compression
    gzip on;
    gzip_vary on;
    gzip_min_length 1024;
    gzip_proxied any;
    gzip_comp_level 6;
    gzip_types
        text/plain
        text/css
        text/xml
        text/javascript
        application/json
        application/javascript
        application/xml+rss
        application/atom+xml
        image/svg+xml;

    # Security headers
    add_header X-Frame-Options "SAMEORIGIN" always;
    add_header X-Content-Type-Options "nosniff" always;
    add_header X-XSS-Protection "1; mode=block" always;
    add_header Referrer-Policy "strict-origin-when-cross-origin" always;
    add_header Strict-Transport-Security "max-age=31536000; includeSubDomains" always;

    # Rate limiting
    limit_req_zone $binary_remote_addr zone=api:10m rate=10r/s;
    limit_req_zone $binary_remote_addr zone=login:10m rate=5r/m;
    limit_req_zone $binary_remote_addr zone=global:10m rate=100r/s;

    # Upstream for API Gateway with load balancing
    upstream api_gateway {
        least_conn;
        server api-gateway:8000 max_fails=3 fail_timeout=30s;
        keepalive 32;
    }

    # HTTP to HTTPS redirect
    server {
        listen 80;
        server_name yourdomain.com *.yourdomain.com;
        return 301 https://$server_name$request_uri;
    }

    # Main HTTPS server
    server {
        listen 443 ssl http2;
        server_name yourdomain.com *.yourdomain.com;

        # SSL configuration
        ssl_certificate /etc/letsencrypt/live/yourdomain.com/fullchain.pem;
        ssl_certificate_key /etc/letsencrypt/live/yourdomain.com/privkey.pem;
        ssl_session_timeout 1d;
        ssl_session_cache shared:SSL:50m;
        ssl_session_tickets off;

        # Modern configuration
        ssl_protocols TLSv1.2 TLSv1.3;
        ssl_ciphers ECDHE-ECDSA-AES128-GCM-SHA256:ECDHE-RSA-AES128-GCM-SHA256:ECDHE-ECDSA-AES256-GCM-SHA384:ECDHE-RSA-AES256-GCM-SHA384;
        ssl_prefer_server_ciphers off;

        # HSTS
        add_header Strict-Transport-Security "max-age=63072000" always;

        # API routes with rate limiting
        location /api/ {
            limit_req zone=global burst=50 nodelay;
            limit_req zone=api burst=20 nodelay;
            
            proxy_pass http://api_gateway;
            proxy_http_version 1.1;
            proxy_set_header Upgrade $http_upgrade;
            proxy_set_header Connection 'upgrade';
            proxy_set_header Host $host;
            proxy_set_header X-Real-IP $remote_addr;
            proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
            proxy_set_header X-Forwarded-Proto $scheme;
            proxy_cache_bypass $http_upgrade;
            
            # Timeouts
            proxy_connect_timeout 60s;
            proxy_send_timeout 60s;
            proxy_read_timeout 60s;
            
            # Buffer settings
            proxy_buffering on;
            proxy_buffer_size 128k;
            proxy_buffers 4 256k;
            proxy_busy_buffers_size 256k;
        }

        # Login endpoint with stricter rate limiting
        location /api/auth/login {
            limit_req zone=login burst=3 nodelay;
            
            proxy_pass http://api_gateway;
            proxy_set_header Host $host;
            proxy_set_header X-Real-IP $remote_addr;
            proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
            proxy_set_header X-Forwarded-Proto $scheme;
        }

        # Health check (no rate limiting)
        location /health {
            proxy_pass http://api_gateway/health;
            access_log off;
        }

        # Static files (if serving frontend)
        location / {
            root /var/www/html;
            try_files $uri $uri/ /index.html;
            
            # Cache static assets
            location ~* \.(js|css|png|jpg|jpeg|gif|ico|svg|woff|woff2|ttf|eot)$ {
                expires 1y;
                add_header Cache-Control "public, immutable";
            }
        }
    }
}
```

### 6. Deployment Process

#### Automated Deployment Script
```bash
#!/bin/bash
# deploy.sh

set -e

echo "🚀 Starting production deployment..."

# Backup current deployment
if [ -d "/opt/recruiter-ai" ]; then
    echo "📦 Creating backup..."
    sudo cp -r /opt/recruiter-ai /opt/recruiter-ai-backup-$(date +%Y%m%d-%H%M%S)
fi

# Create deployment directory
sudo mkdir -p /opt/recruiter-ai
cd /opt/recruiter-ai

# Pull latest code
echo "📥 Pulling latest code..."
git pull origin main

# Build and deploy
echo "🔧 Building services..."
docker-compose -f docker-compose.prod.yml build --no-cache

echo "🛑 Stopping old services..."
docker-compose -f docker-compose.prod.yml down

echo "🚀 Starting new services..."
docker-compose -f docker-compose.prod.yml up -d

# Wait for services to be ready
echo "⏳ Waiting for services..."
sleep 30

# Health check
echo "🏥 Performing health checks..."
for service in api-gateway auth-service tenant-service; do
    if ! curl -f -s "http://localhost:8000/health" > /dev/null; then
        echo "❌ Health check failed for $service"
        exit 1
    fi
done

echo "✅ Deployment completed successfully!"

# Clean up old images
docker image prune -f

echo "📊 Service status:"
docker-compose -f docker-compose.prod.yml ps
```

### 7. Monitoring and Logging

#### Log Management
```bash
# Configure log rotation
sudo nano /etc/logrotate.d/recruiter-ai

# Content:
/opt/recruiter-ai/logs/*.log {
    daily
    missingok
    rotate 30
    compress
    delaycompress
    notifempty
    create 644 root root
    postrotate
        docker-compose -f /opt/recruiter-ai/docker-compose.prod.yml restart nginx
    endscript
}
```

#### Monitoring Setup
```bash
# Install monitoring tools
sudo apt install -y prometheus grafana

# Configure Prometheus
sudo nano /etc/prometheus/prometheus.yml

# Configure Grafana
sudo systemctl enable grafana-server
sudo systemctl start grafana-server
```

### 8. Backup Strategy

#### Database Backup
```bash
#!/bin/bash
# backup-db.sh

BACKUP_DIR="/opt/backups/mongodb"
DATE=$(date +%Y%m%d-%H%M%S)

# Create backup directory
mkdir -p $BACKUP_DIR

# Backup master database
mongodump --uri="$MASTER_MONGO_URI" --out="$BACKUP_DIR/master-$DATE"

# Backup tenant databases (implement tenant discovery)
# This would need to query the master database for tenant list

# Compress backups
tar -czf "$BACKUP_DIR/backup-$DATE.tar.gz" "$BACKUP_DIR/master-$DATE"

# Upload to S3 (optional)
aws s3 cp "$BACKUP_DIR/backup-$DATE.tar.gz" s3://your-backup-bucket/

# Clean old backups (keep 30 days)
find $BACKUP_DIR -name "*.tar.gz" -mtime +30 -delete

echo "✅ Backup completed: backup-$DATE.tar.gz"
```

#### Automated Backup Cron
```bash
# Add to crontab
sudo crontab -e

# Daily backup at 2 AM
0 2 * * * /opt/recruiter-ai/scripts/backup-db.sh

# Weekly full system backup
0 3 * * 0 /opt/recruiter-ai/scripts/backup-full.sh
```

### 9. Security Hardening

#### Firewall Configuration
```bash
# Configure UFW
sudo ufw default deny incoming
sudo ufw default allow outgoing
sudo ufw allow ssh
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp
sudo ufw enable

# Allow specific IPs for management
sudo ufw allow from YOUR_MANAGEMENT_IP to any port 22
```

#### Docker Security
```bash
# Create docker daemon configuration
sudo nano /etc/docker/daemon.json

{
  "log-driver": "json-file",
  "log-opts": {
    "max-size": "10m",
    "max-file": "3"
  },
  "live-restore": true,
  "userland-proxy": false,
  "no-new-privileges": true
}

sudo systemctl restart docker
```

### 10. Performance Optimization

#### System Optimization
```bash
# Increase file limits
echo "* soft nofile 65536" | sudo tee -a /etc/security/limits.conf
echo "* hard nofile 65536" | sudo tee -a /etc/security/limits.conf

# Optimize kernel parameters
echo "net.core.somaxconn = 65536" | sudo tee -a /etc/sysctl.conf
echo "net.ipv4.tcp_max_syn_backlog = 65536" | sudo tee -a /etc/sysctl.conf
sudo sysctl -p
```

#### Database Optimization
```javascript
// MongoDB indexes for performance
db.tenants.createIndex({ "slug": 1 }, { unique: true })
db.tenants.createIndex({ "status": 1 })
db.tenants.createIndex({ "createdAt": -1 })

// Per-tenant database indexes
db.users.createIndex({ "email": 1, "tenantId": 1 }, { unique: true })
db.users.createIndex({ "role": 1 })
db.jobs.createIndex({ "status": 1 })
db.jobs.createIndex({ "createdAt": -1 })
db.applications.createIndex({ "jd": 1, "status": 1 })
```

### 11. Disaster Recovery

#### Recovery Plan
1. **Service Failure**: Auto-restart with Docker health checks
2. **Database Failure**: Restore from latest backup
3. **Complete System Failure**: Rebuild from infrastructure as code
4. **Data Corruption**: Point-in-time recovery from backups

#### Recovery Testing
```bash
# Test backup restoration monthly
./scripts/test-restore.sh

# Test service failover
./scripts/test-failover.sh

# Validate data integrity
./scripts/validate-data.sh
```

### 12. Maintenance

#### Regular Maintenance Tasks
```bash
# Weekly maintenance script
#!/bin/bash
# maintenance.sh

echo "🔧 Starting weekly maintenance..."

# Update system packages
sudo apt update && sudo apt upgrade -y

# Clean Docker resources
docker system prune -f
docker volume prune -f

# Rotate logs
sudo logrotate -f /etc/logrotate.d/recruiter-ai

# Check disk space
df -h

# Check service health
docker-compose -f docker-compose.prod.yml ps

echo "✅ Maintenance completed"
```

#### Monitoring Checklist
- [ ] **Service Health**: All containers running
- [ ] **Database Performance**: Query response times
- [ ] **Disk Space**: < 80% usage
- [ ] **Memory Usage**: < 80% usage
- [ ] **SSL Certificate**: Valid and not expiring soon
- [ ] **Backup Status**: Recent backups successful
- [ ] **Security Updates**: System packages up to date

This comprehensive deployment guide ensures your RecruiterAI platform runs reliably and securely in production! 🚀