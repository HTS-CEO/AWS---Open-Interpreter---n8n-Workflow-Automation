#!/bin/bash

# Health check script for DevOps Automation Platform
# Usage: ./scripts/health-check.sh [environment]

set -e

ENVIRONMENT=${1:-local}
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

# Load environment configuration
load_environment() {
    ENV_FILE="$PROJECT_ROOT/.env.$ENVIRONMENT"
    if [ -f "$ENV_FILE" ]; then
        set -a
        source "$ENV_FILE"
        set +a
    elif [ -f "$PROJECT_ROOT/.env" ]; then
        set -a
        source "$PROJECT_ROOT/.env"
        set +a
    fi
}

# Get base URL based on environment
get_base_url() {
    if [ "$ENVIRONMENT" = "local" ] || [ "$ENVIRONMENT" = "development" ]; then
        echo "http://localhost:3000"
    else
        # Get load balancer URL from AWS
        aws elbv2 describe-load-balancers \
            --names devops-automation-$ENVIRONMENT-alb \
            --query 'LoadBalancers[0].DNSName' \
            --output text \
            --region ${AWS_REGION:-us-east-1} | \
            sed 's/^/http:\/\//'
    fi
}

# Check service health
check_service_health() {
    local service_name=$1
    local endpoint=$2
    local expected_status=${3:-200}
    
    log_info "Checking $service_name health..."
    
    response=$(curl -s -w "%{http_code}" -o /tmp/health_response "$endpoint" || echo "000")
    
    if [ "$response" = "$expected_status" ]; then
        log_success "$service_name is healthy"
        return 0
    else
        log_error "$service_name health check failed (HTTP $response)"
        if [ -f /tmp/health_response ]; then
            cat /tmp/health_response
        fi
        return 1
    fi
}

# Check database connectivity
check_database() {
    log_info "Checking database connectivity..."
    
    if [ "$ENVIRONMENT" = "local" ] || [ "$ENVIRONMENT" = "development" ]; then
        # Check via Docker container
        if docker-compose exec -T postgres pg_isready -U ${POSTGRES_USER:-automation_user} >/dev/null 2>&1; then
            log_success "Database is accessible"
            return 0
        else
            log_error "Database is not accessible"
            return 1
        fi
    else
        # Check RDS instance
        DB_ENDPOINT=$(aws rds describe-db-instances \
            --db-instance-identifier devops-automation-db \
            --query 'DBInstances[0].Endpoint.Address' \
            --output text \
            --region ${AWS_REGION:-us-east-1})
        
        if [ "$DB_ENDPOINT" != "None" ] && [ -n "$DB_ENDPOINT" ]; then
            log_success "Database endpoint is available: $DB_ENDPOINT"
            return 0
        else
            log_error "Database endpoint is not available"
            return 1
        fi
    fi
}

# Check Redis connectivity
check_redis() {
    log_info "Checking Redis connectivity..."
    
    if [ "$ENVIRONMENT" = "local" ] || [ "$ENVIRONMENT" = "development" ]; then
        # Check via Docker container
        if docker-compose exec -T redis redis-cli ping | grep -q "PONG"; then
            log_success "Redis is accessible"
            return 0
        else
            log_error "Redis is not accessible"
            return 1
        fi
    else
        # Check ElastiCache
        REDIS_ENDPOINT=$(aws elasticache describe-replication-groups \
            --replication-group-id devops-automation-redis \
            --query 'ReplicationGroups[0].NodeGroups[0].PrimaryEndpoint.Address' \
            --output text \
            --region ${AWS_REGION:-us-east-1})
        
        if [ "$REDIS_ENDPOINT" != "None" ] && [ -n "$REDIS_ENDPOINT" ]; then
            log_success "Redis endpoint is available: $REDIS_ENDPOINT"
            return 0
        else
            log_error "Redis endpoint is not available"
            return 1
        fi
    fi
}

# Check container status (for local/development)
check_containers() {
    if [ "$ENVIRONMENT" = "local" ] || [ "$ENVIRONMENT" = "development" ]; then
        log_info "Checking container status..."
        
        # Get container status
        containers=$(docker-compose ps --services)
        all_healthy=true
        
        for container in $containers; do
            status=$(docker-compose ps $container | tail -n +3 | awk '{print $4}')
            if [[ "$status" == *"Up"* ]]; then
                log_success "$container is running"
            else
                log_error "$container is not running (status: $status)"
                all_healthy=false
            fi
        done
        
        if [ "$all_healthy" = true ]; then
            return 0
        else
            return 1
        fi
    fi
}

# Check AWS resources (for cloud environments)
check_aws_resources() {
    if [ "$ENVIRONMENT" != "local" ] && [ "$ENVIRONMENT" != "development" ]; then
        log_info "Checking AWS resources..."
        
        # Check ECS service
        service_status=$(aws ecs describe-services \
            --cluster devops-automation-cluster \
            --services devops-automation-service \
            --query 'services[0].status' \
            --output text \
            --region ${AWS_REGION:-us-east-1})
        
        if [ "$service_status" = "ACTIVE" ]; then
            log_success "ECS service is active"
        else
            log_error "ECS service is not active (status: $service_status)"
            return 1
        fi
        
        # Check load balancer
        lb_state=$(aws elbv2 describe-load-balancers \
            --names devops-automation-$ENVIRONMENT-alb \
            --query 'LoadBalancers[0].State.Code' \
            --output text \
            --region ${AWS_REGION:-us-east-1})
        
        if [ "$lb_state" = "active" ]; then
            log_success "Load balancer is active"
        else
            log_error "Load balancer is not active (state: $lb_state)"
            return 1
        fi
    fi
}

# Check API endpoints
check_api_endpoints() {
    local base_url=$1
    
    log_info "Checking API endpoints..."
    
    # Health endpoint
    check_service_health "Health endpoint" "$base_url/health" 200
    
    # Metrics endpoint
    check_service_health "Metrics API" "$base_url/api/metrics" 200
    
    # Services endpoint
    check_service_health "Services API" "$base_url/api/services" 200
    
    # Alerts endpoint
    check_service_health "Alerts API" "$base_url/api/alerts" 200
}

# Check n8n workflows
check_n8n_workflows() {
    log_info "Checking n8n workflows..."
    
    if [ "$ENVIRONMENT" = "local" ] || [ "$ENVIRONMENT" = "development" ]; then
        n8n_url="http://localhost:5678"
    else
        base_url=$(get_base_url)
        n8n_url="$base_url/n8n"
    fi
    
    # Check n8n health
    if curl -f "$n8n_url/healthz" >/dev/null 2>&1; then
        log_success "n8n is healthy"
    else
        log_warning "n8n health check failed"
    fi
}

# Performance check
performance_check() {
    local base_url=$1
    
    log_info "Running performance checks..."
    
    # Measure response time
    response_time=$(curl -o /dev/null -s -w "%{time_total}" "$base_url/health")
    
    if (( $(echo "$response_time < 1.0" | bc -l) )); then
        log_success "Response time is good: ${response_time}s"
    elif (( $(echo "$response_time < 3.0" | bc -l) )); then
        log_warning "Response time is acceptable: ${response_time}s"
    else
        log_error "Response time is poor: ${response_time}s"
    fi
}

# Generate health report
generate_report() {
    local overall_status=$1
    
    echo ""
    echo "=================================="
    echo "Health Check Report"
    echo "=================================="
    echo "Environment: $ENVIRONMENT"
    echo "Timestamp: $(date)"
    echo "Overall Status: $overall_status"
    echo "=================================="
}

# Main health check function
main() {
    log_info "Starting health check for $ENVIRONMENT environment"
    
    load_environment
    
    local base_url
    base_url=$(get_base_url)
    
    local overall_healthy=true
    
    # Run all health checks
    check_containers || overall_healthy=false
    check_database || overall_healthy=false
    check_redis || overall_healthy=false
    check_aws_resources || overall_healthy=false
    check_api_endpoints "$base_url" || overall_healthy=false
    check_n8n_workflows || overall_healthy=false
    performance_check "$base_url" || overall_healthy=false
    
    # Generate report
    if [ "$overall_healthy" = true ]; then
        generate_report "HEALTHY"
        log_success "All health checks passed"
        exit 0
    else
        generate_report "UNHEALTHY"
        log_error "Some health checks failed"
        exit 1
    fi
}

# Show usage
usage() {
    echo "Usage: $0 [environment]"
    echo ""
    echo "Arguments:"
    echo "  environment  Target environment (local, development, staging, production)"
    echo ""
    echo "Examples:"
    echo "  $0 local"
    echo "  $0 production"
}

# Parse command line arguments
case "$1" in
    -h|--help)
        usage
        exit 0
        ;;
    *)
        main
        ;;
esac
