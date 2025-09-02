# SFDR Navigator - Production Deployment Guide

This guide provides comprehensive instructions for deploying the SFDR Navigator platform to production.

## 🚀 Quick Start

### Prerequisites

- Docker and Docker Compose installed
- At least 8GB RAM and 4 CPU cores
- 100GB available disk space
- SSL certificates for HTTPS
- Domain name configured

### 1. Environment Setup

```bash
# Clone the repository
git clone <repository-url>
cd sfdr-navigator

# Copy environment template
cp deployment/env.production.template deployment/.env.production

# Edit environment variables
nano deployment/.env.production
```

### 2. Deploy

```bash
# Make deployment script executable
chmod +x deployment/deploy.sh

# Run deployment
./deployment/deploy.sh
```

### 3. Verify Deployment

```bash
# Check application health
curl http://localhost:3000/api/health

# View logs
docker-compose -f deployment/docker-compose.prod.yml logs -f
```

## 📋 Architecture Overview

The production deployment includes:

- **SFDR Navigator Application**: Next.js application with MCP Orchestrator
- **PostgreSQL**: Main database with pgvector extension
- **Redis**: Caching and session management
- **Nginx**: Reverse proxy with SSL termination
- **Prometheus**: Metrics collection
- **Grafana**: Monitoring dashboards
- **Elasticsearch**: Log aggregation
- **Kibana**: Log visualization
- **Filebeat**: Log shipping

## 🔧 Configuration

### Environment Variables

Key environment variables to configure:

```bash
# Application
NEXT_PUBLIC_APP_URL=https://sfdr-navigator.yourdomain.com
NODE_ENV=production

# Database
DATABASE_URL=postgresql://sfdr_user:password@postgres:5432/sfdr_navigator
POSTGRES_PASSWORD=secure_password

# Redis
REDIS_PASSWORD=secure_redis_password

# Security
AUDIT_SIGNATURE_SECRET=your_audit_secret
JWT_SECRET=your_jwt_secret

# External APIs
OPENROUTER_API_KEY=sk-or-v1-your_key
MSCI_CLIENT_ID=your_msci_client_id
MSCI_CLIENT_SECRET=your_msci_client_secret
```

### SSL Configuration

1. Place your SSL certificates in `deployment/nginx/ssl/`:
   - `cert.pem` - SSL certificate
   - `key.pem` - Private key

2. Update Nginx configuration if needed:
   ```bash
   nano deployment/nginx/nginx.conf
   ```

### Monitoring Configuration

1. **Grafana**: Access at `http://localhost:3001`
   - Default credentials: `admin/admin`
   - Change password on first login

2. **Prometheus**: Access at `http://localhost:9090`

3. **Kibana**: Access at `http://localhost:5601`

## 📊 Monitoring & Observability

### Health Checks

The application provides comprehensive health checks:

```bash
# Overall health
curl http://localhost:3000/api/health

# Specific service health
curl http://localhost:3000/api/health/database
curl http://localhost:3000/api/health/redis
curl http://localhost:3000/api/health/orchestrator
```

### Metrics

Custom metrics are available at:
- `/api/metrics` - Application metrics
- `/api/metrics/custom` - SFDR-specific metrics
- `/api/orchestrator/metrics` - Orchestrator metrics

### Logging

Logs are aggregated in Elasticsearch and visualized in Kibana:

```bash
# View application logs
docker-compose -f deployment/docker-compose.prod.yml logs -f sfdr-navigator

# View all logs
docker-compose -f deployment/docker-compose.prod.yml logs -f
```

## 🔒 Security

### Network Security

- All services run in isolated Docker network
- Only Nginx exposes ports 80/443 externally
- Internal services communicate via Docker network

### Data Security

- Database encryption at rest
- TLS encryption in transit
- Audit logging for all operations
- Tenant isolation with row-level security

### Access Control

- JWT-based authentication
- Role-based access control
- API rate limiting
- CORS configuration

## 📈 Performance

### Resource Requirements

- **Minimum**: 8GB RAM, 4 CPU cores, 100GB disk
- **Recommended**: 16GB RAM, 8 CPU cores, 200GB disk
- **Production**: 32GB RAM, 16 CPU cores, 500GB disk

### Performance Tuning

1. **Database**: Configure connection pooling
2. **Redis**: Enable persistence and replication
3. **Application**: Adjust worker processes
4. **Nginx**: Configure caching and compression

### Scaling

For horizontal scaling:

1. **Load Balancer**: Add HAProxy or AWS ALB
2. **Database**: Set up read replicas
3. **Redis**: Configure Redis Cluster
4. **Application**: Deploy multiple instances

## 🛠️ Maintenance

### Backups

Automated backups are configured:

```bash
# Manual backup
./deployment/backup.sh

# Restore from backup
./deployment/restore.sh /path/to/backup
```

### Updates

```bash
# Update application
git pull
docker-compose -f deployment/docker-compose.prod.yml build
docker-compose -f deployment/docker-compose.prod.yml up -d

# Update dependencies
npm update
docker-compose -f deployment/docker-compose.prod.yml build --no-cache
```

### Monitoring

Set up alerts for:
- High CPU/memory usage
- Database connection issues
- API response time degradation
- Error rate increases
- Disk space usage

## 🚨 Troubleshooting

### Common Issues

1. **Application won't start**
   ```bash
   # Check logs
   docker-compose -f deployment/docker-compose.prod.yml logs sfdr-navigator
   
   # Check environment variables
   docker-compose -f deployment/docker-compose.prod.yml config
   ```

2. **Database connection issues**
   ```bash
   # Check database status
   docker-compose -f deployment/docker-compose.prod.yml exec postgres pg_isready
   
   # Check database logs
   docker-compose -f deployment/docker-compose.prod.yml logs postgres
   ```

3. **Performance issues**
   ```bash
   # Check resource usage
   docker stats
   
   # Check application metrics
   curl http://localhost:3000/api/metrics
   ```

### Recovery Procedures

1. **Service Recovery**
   ```bash
   # Restart specific service
   docker-compose -f deployment/docker-compose.prod.yml restart sfdr-navigator
   
   # Restart all services
   docker-compose -f deployment/docker-compose.prod.yml restart
   ```

2. **Database Recovery**
   ```bash
   # Restore from backup
   ./deployment/restore.sh /path/to/backup
   
   # Run migrations
   docker-compose -f deployment/docker-compose.prod.yml exec sfdr-navigator npm run db:migrate
   ```

## 📞 Support

For deployment issues:

1. Check the logs: `docker-compose -f deployment/docker-compose.prod.yml logs`
2. Verify configuration: `docker-compose -f deployment/docker-compose.prod.yml config`
3. Check health status: `curl http://localhost:3000/api/health`
4. Review monitoring dashboards in Grafana

## 🔄 CI/CD Integration

For automated deployments:

1. **GitHub Actions**: Use provided workflow files
2. **Docker Registry**: Push images to registry
3. **Kubernetes**: Use provided Helm charts
4. **AWS ECS**: Use provided task definitions

## 📚 Additional Resources

- [Architecture Documentation](../ARCHITECTURE.md)
- [API Documentation](../docs/api.md)
- [Security Guide](../docs/security.md)
- [Performance Guide](../docs/performance.md)
- [Troubleshooting Guide](../docs/troubleshooting.md)
