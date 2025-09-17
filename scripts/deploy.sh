#!/bin/bash

# Deployment script for DevOps Automation Platform
# Usage: ./scripts/deploy.sh [environment] [version]

set -e

ENVIRONMENT=${1:-production}
VERSION=${2:-latest}
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(dirname "$SCRIPT_DIR")"

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Logging functions
log_info() {
    echo -e "${BLUE}[INFO]${NC} $1"
}

log_success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
}

log_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

log_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# Check prerequisites
check_prerequisites() {
    log_info "Checking prerequisites..."
    
    # Check if required tools are installed
    command -v docker >/dev/null 2>&1 || { log_error "Docker is required but not installed. Aborting."; exit 1; }
    command -v docker-compose >/dev/null 2>&1 || { log_error "Docker Compose is required but not installed. Aborting."; exit 1; }
    command -v aws >/dev/null 2>&1 || { log_error "AWS CLI is required but not installed. Aborting."; exit 1; }
    
    # Check AWS credentials
    aws sts get-caller-identity >/dev/null 2>&1 || { log_error "AWS credentials not configured. Aborting."; exit 1; }
    
    log_success "Prerequisites check passed"
}

# Load environment variables
load_environment() {
    log_info "Loading environment configuration for $ENVIRONMENT..."
    
    ENV_FILE="$PROJECT_ROOT/.env.$ENVIRONMENT"
    if [ -f "$ENV_FILE" ]; then
        set -a
        source "$ENV_FILE"
        set +a
        log_success "Environment configuration loaded"
    else
        log_warning "Environment file $ENV_FILE not found, using default .env"
        if [ -f "$PROJECT_ROOT/.env" ]; then
            set -a
            source "$PROJECT_ROOT/.env"
            set +a
        fi
    fi
}

# Build Docker images
build_images() {
    log_info "Building Docker images..."
    
    cd "$PROJECT_ROOT"
    
    # Build monitoring service
    log_info "Building monitoring service..."
    docker build -t devops-automation-monitoring:$VERSION ./monitoring
    
    # Build open-interpreter service
    log_info "Building open-interpreter service..."
    docker build -t devops-automation-interpreter:$VERSION ./open-interpreter
    
    # Build nginx
    log_info "Building nginx..."
    docker build -t devops-automation-nginx:$VERSION ./nginx
    
    log_success "Docker images built successfully"
}

# Push images to ECR (if in AWS environment)
push_to_ecr() {
    if [ "$ENVIRONMENT" = "production" ] || [ "$ENVIRONMENT" = "staging" ]; then
        log_info "Pushing images to ECR..."
        
        # Login to ECR
        aws ecr get-login-password --region $AWS_REGION | docker login --username AWS --password-stdin $ECR_REGISTRY
        
        # Tag and push images
        docker tag devops-automation-monitoring:$VERSION $ECR_REGISTRY/devops-automation-monitoring:$VERSION
        docker tag devops-automation-interpreter:$VERSION $ECR_REGISTRY/devops-automation-interpreter:$VERSION
        docker tag devops-automation-nginx:$VERSION $ECR_REGISTRY/devops-automation-nginx:$VERSION
        
        docker push $ECR_REGISTRY/devops-automation-monitoring:$VERSION
        docker push $ECR_REGISTRY/devops-automation-interpreter:$VERSION
        docker push $ECR_REGISTRY/devops-automation-nginx:$VERSION
        
        log_success "Images pushed to ECR"
    fi
}

# Deploy using Docker Compose (for local/development)
deploy_compose() {
    log_info "Deploying using Docker Compose..."
    
    cd "$PROJECT_ROOT"
    
    # Create docker-compose override for environment
    cat > docker-compose.override.yml << EOF
version: '3.8'
services:
  monitoring:
    image: devops-automation-monitoring:$VERSION
    environment:
      - NODE_ENV=$ENVIRONMENT
  
  open-interpreter:
    image: devops-automation-interpreter:$VERSION
    environment:
      - ENVIRONMENT=$ENVIRONMENT
  
  nginx:
    image: devops-automation-nginx:$VERSION
EOF
    
    # Deploy services
    docker-compose down
    docker-compose up -d
    
    log_success "Services deployed with Docker Compose"
}

# Deploy to ECS (for AWS environments)
deploy_ecs() {
    log_info "Deploying to ECS..."
    
    # Update ECS service
    aws ecs update-service \
        --cluster $ECS_CLUSTER \
        --service $ECS_SERVICE \
        --force-new-deployment \
        --region $AWS_REGION
    
    # Wait for deployment to complete
    log_info "Waiting for deployment to complete..."
    aws ecs wait services-stable \
        --cluster $ECS_CLUSTER \
        --services $ECS_SERVICE \
        --region $AWS_REGION
    
    log_success "ECS deployment completed"
}

# Health check
health_check() {
    log_info "Performing health check..."
    
    if [ "$ENVIRONMENT" = "local" ] || [ "$ENVIRONMENT" = "development" ]; then
        HEALTH_URL="http://localhost:3000/health"
    else
        # Get load balancer URL from AWS
        LB_DNS=$(aws elbv2 describe-load-balancers \
            --names devops-automation-$ENVIRONMENT-alb \
            --query 'LoadBalancers[0].DNSName' \
            --output text \
            --region $AWS_REGION)
        HEALTH_URL="http://$LB_DNS/health"
    fi
    
    # Wait for service to be ready
    for i in {1..30}; do
        if curl -f "$HEALTH_URL" >/dev/null 2>&1; then
            log_success "Health check passed"
            return 0
        fi
        log_info "Waiting for service to be ready... ($i/30)"
        sleep 10
    done
    
    log_error "Health check failed"
    return 1
}

# Run database migrations
run_migrations() {
    log_info "Running database migrations..."
    
    if [ "$ENVIRONMENT" = "local" ] || [ "$ENVIRONMENT" = "development" ]; then
        docker-compose exec -T postgres psql -U $POSTGRES_USER -d $POSTGRES_DB -f /docker-entrypoint-initdb.d/init.sql
    else
        # Run migrations via ECS task
        TASK_DEF_ARN=$(aws ecs describe-task-definition \
            --task-definition migration-task \
            --query 'taskDefinition.taskDefinitionArn' \
            --output text \
            --region $AWS_REGION)
        
        aws ecs run-task \
            --cluster $ECS_CLUSTER \
            --task-definition $TASK_DEF_ARN \
            --region $AWS_REGION
    fi
    
    log_success "Database migrations completed"
}

# Backup before deployment
backup_database() {
    if [ "$ENVIRONMENT" = "production" ]; then
        log_info "Creating database backup before deployment..."
        
        BACKUP_ID="pre-deploy-$(date +%Y%m%d-%H%M%S)"
        
        aws rds create-db-snapshot \
            --db-instance-identifier devops-automation-db \
            --db-snapshot-identifier $BACKUP_ID \
            --region $AWS_REGION
        
        log_success "Database backup created: $BACKUP_ID"
    fi
}

# Rollback function
rollback() {
    log_warning "Rolling back deployment..."
    
    if [ "$ENVIRONMENT" = "local" ] || [ "$ENVIRONMENT" = "development" ]; then
        docker-compose down
        docker-compose up -d
    else
        # Get previous task definition
        PREV_TASK_DEF=$(aws ecs describe-services \
            --cluster $ECS_CLUSTER \
            --services $ECS_SERVICE \
            --query 'services[0].deployments[1].taskDefinition' \
            --output text \
            --region $AWS_REGION)
        
        # Rollback to previous version
        aws ecs update-service \
            --cluster $ECS_CLUSTER \
            --service $ECS_SERVICE \
            --task-definition $PREV_TASK_DEF \
            --region $AWS_REGION
        
        # Wait for rollback to complete
        aws ecs wait services-stable \
            --cluster $ECS_CLUSTER \
            --services $ECS_SERVICE \
            --region $AWS_REGION
    fi
    
    log_success "Rollback completed"
}

# Send notification
send_notification() {
    local status=$1
    local message=$2
    
    if [ -n "$SLACK_WEBHOOK_URL" ]; then
        curl -X POST -H 'Content-type: application/json' \
            --data "{\"text\":\"$message\"}" \
            $SLACK_WEBHOOK_URL
    fi
    
    # Update monitoring system
    if [ -n "$MONITORING_API_URL" ]; then
        curl -X POST "$MONITORING_API_URL/api/deployments" \
            -H "Content-Type: application/json" \
            -H "Authorization: Bearer $API_TOKEN" \
            -d "{
                \"version\": \"$VERSION\",
                \"status\": \"$status\",
                \"timestamp\": \"$(date -u +%Y-%m-%dT%H:%M:%SZ)\",
                \"environment\": \"$ENVIRONMENT\"
            }"
    fi
}

# Main deployment function
main() {
    log_info "Starting deployment to $ENVIRONMENT environment with version $VERSION"
    
    # Trap errors and rollback
    trap 'log_error "Deployment failed"; rollback; send_notification "failed" "Deployment to $ENVIRONMENT failed"; exit 1' ERR
    
    check_prerequisites
    load_environment
    
    # Backup database for production
    if [ "$ENVIRONMENT" = "production" ]; then
        backup_database
    fi
    
    build_images
    
    # Choose deployment method based on environment
    if [ "$ENVIRONMENT" = "local" ] || [ "$ENVIRONMENT" = "development" ]; then
        deploy_compose
    else
        push_to_ecr
        deploy_ecs
    fi
    
    run_migrations
    health_check
    
    log_success "Deployment completed successfully"
    send_notification "success" "Deployment to $ENVIRONMENT completed successfully"
}

# Show usage
usage() {
    echo "Usage: $0 [environment] [version]"
    echo ""
    echo "Arguments:"
    echo "  environment  Target environment (local, development, staging, production)"
    echo "  version      Version tag for Docker images (default: latest)"
    echo ""
    echo "Examples:"
    echo "  $0 local"
    echo "  $0 production v2.1.4"
    echo "  $0 staging latest"
}

# Parse command line arguments
case "$1" in
    -h|--help)
        usage
        exit 0
        ;;
    "")
        main
        ;;
    *)
        main
        ;;
esac
