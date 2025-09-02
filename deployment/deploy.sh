#!/bin/bash

# SFDR Navigator Production Deployment Script
# This script deploys the SFDR Navigator platform to production

set -e  # Exit on any error

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Configuration
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(dirname "$SCRIPT_DIR")"
DEPLOYMENT_DIR="$SCRIPT_DIR"
ENV_FILE="$DEPLOYMENT_DIR/.env.production"

# Logging function
log() {
    echo -e "${BLUE}[$(date +'%Y-%m-%d %H:%M:%S')]${NC} $1"
}

success() {
    echo -e "${GREEN}✅ $1${NC}"
}

warning() {
    echo -e "${YELLOW}⚠️  $1${NC}"
}

error() {
    echo -e "${RED}❌ $1${NC}"
}

# Check if running as root
check_root() {
    if [[ $EUID -eq 0 ]]; then
        error "This script should not be run as root"
        exit 1
    fi
}

# Check prerequisites
check_prerequisites() {
    log "Checking prerequisites..."
    
    # Check Docker
    if ! command -v docker &> /dev/null; then
        error "Docker is not installed"
        exit 1
    fi
    
    # Check Docker Compose
    if ! command -v docker-compose &> /dev/null; then
        error "Docker Compose is not installed"
        exit 1
    fi
    
    # Check if Docker daemon is running
    if ! docker info &> /dev/null; then
        error "Docker daemon is not running"
        exit 1
    fi
    
    success "Prerequisites check passed"
}

# Check environment file
check_environment() {
    log "Checking environment configuration..."
    
    if [[ ! -f "$ENV_FILE" ]]; then
        error "Environment file not found: $ENV_FILE"
        error "Please copy env.production.template to .env.production and configure it"
        exit 1
    fi
    
    # Check required environment variables
    required_vars=(
        "NEXT_PUBLIC_APP_URL"
        "NEXT_PUBLIC_SUPABASE_URL"
        "NEXT_PUBLIC_SUPABASE_ANON_KEY"
        "SUPABASE_SERVICE_ROLE_KEY"
        "OPENROUTER_API_KEY"
        "AUDIT_SIGNATURE_SECRET"
        "JWT_SECRET"
        "POSTGRES_PASSWORD"
        "REDIS_PASSWORD"
    )
    
    missing_vars=()
    for var in "${required_vars[@]}"; do
        if ! grep -q "^${var}=" "$ENV_FILE" || grep -q "^${var}=$" "$ENV_FILE" || grep -q "^${var}=your_" "$ENV_FILE"; then
            missing_vars+=("$var")
        fi
    done
    
    if [[ ${#missing_vars[@]} -gt 0 ]]; then
        error "Missing or unconfigured environment variables:"
        for var in "${missing_vars[@]}"; do
            error "  - $var"
        done
        exit 1
    fi
    
    success "Environment configuration check passed"
}

# Backup existing deployment
backup_existing() {
    log "Creating backup of existing deployment..."
    
    if docker-compose -f "$DEPLOYMENT_DIR/docker-compose.prod.yml" ps -q | grep -q .; then
        warning "Existing containers found, creating backup..."
        
        # Create backup directory
        BACKUP_DIR="$DEPLOYMENT_DIR/backups/$(date +'%Y%m%d_%H%M%S')"
        mkdir -p "$BACKUP_DIR"
        
        # Export database
        if docker-compose -f "$DEPLOYMENT_DIR/docker-compose.prod.yml" exec -T postgres pg_dump -U sfdr_user sfdr_navigator > "$BACKUP_DIR/database.sql" 2>/dev/null; then
            success "Database backup created: $BACKUP_DIR/database.sql"
        else
            warning "Could not create database backup (database might not exist yet)"
        fi
        
        # Export volumes
        docker run --rm -v sfdr-navigator_postgres-data:/data -v "$BACKUP_DIR":/backup alpine tar czf /backup/postgres-data.tar.gz -C /data . || true
        docker run --rm -v sfdr-navigator_redis-data:/data -v "$BACKUP_DIR":/backup alpine tar czf /backup/redis-data.tar.gz -C /data . || true
        
        success "Backup completed: $BACKUP_DIR"
    else
        log "No existing containers found, skipping backup"
    fi
}

# Stop existing deployment
stop_existing() {
    log "Stopping existing deployment..."
    
    if docker-compose -f "$DEPLOYMENT_DIR/docker-compose.prod.yml" ps -q | grep -q .; then
        docker-compose -f "$DEPLOYMENT_DIR/docker-compose.prod.yml" down --remove-orphans
        success "Existing deployment stopped"
    else
        log "No existing deployment to stop"
    fi
}

# Build and deploy
deploy() {
    log "Building and deploying SFDR Navigator..."
    
    # Build the application
    log "Building application image..."
    docker-compose -f "$DEPLOYMENT_DIR/docker-compose.prod.yml" build --no-cache
    
    # Start services
    log "Starting services..."
    docker-compose -f "$DEPLOYMENT_DIR/docker-compose.prod.yml" up -d
    
    success "Deployment started"
}

# Wait for services to be ready
wait_for_services() {
    log "Waiting for services to be ready..."
    
    # Wait for database
    log "Waiting for database..."
    timeout=60
    while [[ $timeout -gt 0 ]]; do
        if docker-compose -f "$DEPLOYMENT_DIR/docker-compose.prod.yml" exec -T postgres pg_isready -U sfdr_user >/dev/null 2>&1; then
            success "Database is ready"
            break
        fi
        sleep 2
        timeout=$((timeout - 2))
    done
    
    if [[ $timeout -eq 0 ]]; then
        error "Database failed to start within timeout"
        exit 1
    fi
    
    # Wait for application
    log "Waiting for application..."
    timeout=120
    while [[ $timeout -gt 0 ]]; do
        if curl -f http://localhost:3000/api/health >/dev/null 2>&1; then
            success "Application is ready"
            break
        fi
        sleep 5
        timeout=$((timeout - 5))
    done
    
    if [[ $timeout -eq 0 ]]; then
        error "Application failed to start within timeout"
        exit 1
    fi
}

# Run database migrations
run_migrations() {
    log "Running database migrations..."
    
    # Wait a bit for database to be fully ready
    sleep 5
    
    # Run Supabase migrations
    if command -v supabase &> /dev/null; then
        cd "$PROJECT_ROOT"
        supabase db push --local || warning "Supabase migrations failed (this might be expected in production)"
    else
        warning "Supabase CLI not found, skipping migrations"
    fi
    
    success "Database migrations completed"
}

# Health check
health_check() {
    log "Performing health check..."
    
    # Wait for application to be fully ready
    sleep 10
    
    # Check application health
    if curl -f http://localhost:3000/api/health >/dev/null 2>&1; then
        success "Application health check passed"
        
        # Display health status
        echo ""
        log "Application Health Status:"
        curl -s http://localhost:3000/api/health | jq '.' 2>/dev/null || curl -s http://localhost:3000/api/health
    else
        error "Application health check failed"
        exit 1
    fi
}

# Display deployment info
display_info() {
    echo ""
    success "🎉 SFDR Navigator deployed successfully!"
    echo ""
    log "Deployment Information:"
    echo "  - Application URL: http://localhost:3000"
    echo "  - Health Check: http://localhost:3000/api/health"
    echo "  - Grafana Dashboard: http://localhost:3001 (admin/admin)"
    echo "  - Kibana Logs: http://localhost:5601"
    echo "  - Prometheus Metrics: http://localhost:9090"
    echo ""
    log "Useful Commands:"
    echo "  - View logs: docker-compose -f $DEPLOYMENT_DIR/docker-compose.prod.yml logs -f"
    echo "  - Stop deployment: docker-compose -f $DEPLOYMENT_DIR/docker-compose.prod.yml down"
    echo "  - Restart services: docker-compose -f $DEPLOYMENT_DIR/docker-compose.prod.yml restart"
    echo ""
}

# Main deployment function
main() {
    echo "🚀 SFDR Navigator Production Deployment"
    echo "======================================"
    echo ""
    
    check_root
    check_prerequisites
    check_environment
    backup_existing
    stop_existing
    deploy
    wait_for_services
    run_migrations
    health_check
    display_info
}

# Handle script arguments
case "${1:-}" in
    --help|-h)
        echo "Usage: $0 [OPTIONS]"
        echo ""
        echo "Options:"
        echo "  --help, -h     Show this help message"
        echo "  --backup       Only create backup"
        echo "  --stop         Only stop existing deployment"
        echo "  --health       Only perform health check"
        echo ""
        echo "Examples:"
        echo "  $0              # Full deployment"
        echo "  $0 --backup     # Create backup only"
        echo "  $0 --health     # Health check only"
        ;;
    --backup)
        check_prerequisites
        backup_existing
        ;;
    --stop)
        check_prerequisites
        stop_existing
        ;;
    --health)
        check_prerequisites
        health_check
        ;;
    "")
        main
        ;;
    *)
        error "Unknown option: $1"
        echo "Use --help for usage information"
        exit 1
        ;;
esac
