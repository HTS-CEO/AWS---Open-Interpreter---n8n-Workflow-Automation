# Deployment Guide

## Prerequisites

Before deploying the DevOps AWS Automation Platform, ensure you have:

1. **AWS Account** with appropriate permissions
2. **AWS CLI** configured with credentials
3. **Terraform** v1.0+ installed
4. **Docker** and **Docker Compose** installed
5. **Node.js** 18+ and **Python** 3.9+

## Step-by-Step Deployment

### 1. Initial Setup

\`\`\`bash
# Clone the repository
git clone <repository-url>
cd devops-aws-automation

# Install dependencies
npm install
pip install -r requirements.txt

# Copy environment template
cp .env.example .env
\`\`\`

### 2. Configure Environment Variables

Edit the `.env` file with your specific configuration:

\`\`\`bash
# Required AWS Configuration
AWS_ACCESS_KEY_ID=your_access_key
AWS_SECRET_ACCESS_KEY=your_secret_key
AWS_REGION=us-east-1

# Required OpenAI API Key
OPENAI_API_KEY=your_openai_key

# Database Configuration
POSTGRES_PASSWORD=secure_password_here

# n8n Configuration
N8N_PASSWORD=secure_n8n_password
\`\`\`

### 3. Deploy AWS Infrastructure

\`\`\`bash
# Navigate to infrastructure directory
cd infrastructure

# Initialize Terraform
terraform init

# Review the deployment plan
terraform plan

# Apply the infrastructure
terraform apply
\`\`\`

This will create:
- VPC with public/private subnets
- EC2 instances with Auto Scaling
- RDS PostgreSQL database
- ElastiCache Redis cluster
- S3 buckets for storage
- CloudWatch monitoring

### 4. Deploy Application Services

\`\`\`bash
# Return to project root
cd ..

# Build and start all services
docker-compose up -d

# Verify all services are running
docker-compose ps
\`\`\`

### 5. Initialize Database

\`\`\`bash
# Run database initialization script
docker-compose exec postgres psql -U automation_user -d automation_db -f /docker-entrypoint-initdb.d/init.sql
\`\`\`

### 6. Configure n8n Workflows

1. Access n8n at `http://localhost:5678`
2. Login with credentials from `.env` file
3. Import workflows from `n8n-workflows/` directory
4. Activate the workflows

### 7. Verify Deployment

\`\`\`bash
# Run health check script
npm run health-check

# Check service logs
npm run logs

# Access monitoring dashboard
open http://localhost:3000
\`\`\`

## Production Deployment Considerations

### SSL/TLS Configuration

1. **Obtain SSL Certificates**
\`\`\`bash
# Using Let's Encrypt
certbot certonly --standalone -d yourdomain.com
\`\`\`

2. **Update Nginx Configuration**
\`\`\`bash
# Copy certificates to nginx/ssl/
cp /etc/letsencrypt/live/yourdomain.com/* nginx/ssl/
\`\`\`

### Domain Configuration

1. **Update DNS Records**
   - Point your domain to the Load Balancer DNS name
   - Configure subdomains for different services

2. **Update Environment Variables**
\`\`\`bash
N8N_HOST=n8n.yourdomain.com
N8N_WEBHOOK_URL=https://n8n.yourdomain.com
\`\`\`

### Security Hardening

1. **Update Security Groups**
   - Restrict access to specific IP ranges
   - Use VPN for administrative access

2. **Enable AWS CloudTrail**
   - Audit all API calls
   - Store logs in dedicated S3 bucket

3. **Configure AWS Config**
   - Monitor configuration changes
   - Ensure compliance with security policies

### Monitoring & Alerting

1. **Configure CloudWatch Alarms**
\`\`\`bash
# CPU utilization alarm
aws cloudwatch put-metric-alarm \
  --alarm-name "High-CPU-Utilization" \
  --alarm-description "Alarm when CPU exceeds 80%" \
  --metric-name CPUUtilization \
  --namespace AWS/EC2 \
  --statistic Average \
  --period 300 \
  --threshold 80 \
  --comparison-operator GreaterThanThreshold
\`\`\`

2. **Set Up SNS Notifications**
   - Create SNS topics for different alert types
   - Subscribe email addresses and Slack webhooks

### Backup Strategy

1. **Database Backups**
   - Enable automated RDS backups
   - Configure backup retention period
   - Test restore procedures

2. **Application Data Backups**
   - S3 cross-region replication
   - Versioning for critical files
   - Regular backup verification

## Troubleshooting Common Issues

### Service Won't Start
\`\`\`bash
# Check service logs
docker-compose logs service-name

# Verify environment variables
docker-compose config

# Restart specific service
docker-compose restart service-name
\`\`\`

### Database Connection Issues
\`\`\`bash
# Test database connectivity
docker-compose exec postgres pg_isready

# Check database logs
docker-compose logs postgres

# Verify credentials
docker-compose exec postgres psql -U automation_user -d automation_db -c "SELECT 1;"
\`\`\`

### AWS Resource Issues
\`\`\`bash
# Check Terraform state
terraform show

# Validate AWS credentials
aws sts get-caller-identity

# Review CloudWatch logs
aws logs describe-log-groups
\`\`\`

## Rollback Procedures

### Application Rollback
\`\`\`bash
# Stop current services
docker-compose down

# Checkout previous version
git checkout previous-tag

# Restart services
docker-compose up -d
\`\`\`

### Infrastructure Rollback
\`\`\`bash
# Revert to previous Terraform state
terraform apply -target=resource.name

# Or destroy and recreate
terraform destroy
terraform apply
\`\`\`

## Maintenance

### Regular Updates
\`\`\`bash
# Update Docker images
docker-compose pull
docker-compose up -d

# Update npm dependencies
npm update

# Update Python packages
pip install -r requirements.txt --upgrade
\`\`\`

### Log Rotation
\`\`\`bash
# Configure logrotate for application logs
sudo logrotate -f /etc/logrotate.d/automation-platform
\`\`\`

### Performance Monitoring
\`\`\`bash
# Check system resources
docker stats

# Monitor database performance
docker-compose exec postgres pg_stat_activity
