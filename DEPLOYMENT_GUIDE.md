# SFDR Navigator - Production Deployment Guide

## 🚀 Overview

This guide covers the complete deployment process for SFDR Navigator with enhanced PAI calculation engine and MSCI integration.

## 📋 Prerequisites

### Required Environment Variables

```bash
# Supabase Configuration
SUPABASE_URL=your_supabase_url
SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key

# LLM Configuration
OPENROUTER_API_KEY=sk-or-v1-your_openrouter_api_key_here

# Security
JWT_SECRET=your_jwt_secret_key
AUDIT_SIGNATURE_SECRET=your_audit_signature_secret

# Database
DATABASE_URL=postgresql://user:password@host:port/database
POSTGRES_PASSWORD=your_secure_postgres_password

# Redis
REDIS_PASSWORD=your_secure_redis_password

# Vector Database
VECTOR_DB_URL=your_vector_db_url
VECTOR_DB_API_KEY=your_vector_db_api_key

# Application
NEXT_PUBLIC_APP_URL=https://your-domain.com
NODE_ENV=production
```

### MSCI API Configuration (Post-MVP)

```bash
# MSCI API Configuration (Post-MVP)
# MSCI_CLIENT_ID=your_msci_client_id_here
# MSCI_CLIENT_SECRET=your_msci_client_secret_here
# MSCI_API_URL=https://api.msci.com
# MSCI_API_TIMEOUT=30000
# MSCI_API_MAX_RETRIES=3
# MSCI_ENABLE_HISTORICAL_DATA=true
# MSCI_ENABLE_CLIMATE_DATA=true
# MSCI_ENABLE_FUND_DATA=true
```

## 🔧 Deployment Steps

### 1. Environment Setup

```bash
# Copy environment template
cp deployment/env.production.template deployment/.env.production

# Edit environment variables
nano deployment/.env.production
```

### 2. Pre-Deployment Testing

```bash
# Run all tests
npm test

# Test MSCI integration
npm run test:msci

# Test enhanced PAI calculation
npm run test:enhanced
```

### 3. Production Deployment

```bash
# Deploy to production
npm run deploy:prod
```

This script will:
- Validate environment configuration
- Run pre-deployment tests
- Build the application
- Deploy using Docker Compose
- Wait for health checks
- Run post-deployment tests
- Setup monitoring
- Generate deployment report

### 4. Manual Deployment (Alternative)

```bash
# Build application
npm run build

# Start Docker containers
docker-compose -f deployment/docker-compose.prod.yml up -d

# Check container status
docker-compose -f deployment/docker-compose.prod.yml ps
```

## 📊 Monitoring and Performance

### Start Performance Monitoring

```bash
# Start monitoring
npm run monitor
```

This will:
- Monitor API performance
- Track data quality metrics
- Calculate error rates
- Generate performance reports
- Save metrics to files

### Manual Health Checks

```bash
# Check application health
curl https://your-domain.com/api/health

# Check MSCI integration
curl https://your-domain.com/api/msci/health

# Check enhanced PAI calculation
curl -X POST https://your-domain.com/api/enhanced-pai/calculate \
  -H "Content-Type: application/json" \
  -d '{"isin":"LU1234567890","name":"Test Fund","holdings":[{"isin":"US0378331005","weight":0.1}]}'
```

## 🔍 Testing Integration

### MSCI Integration Test

```bash
# Run comprehensive MSCI tests
npm run test:msci
```

Tests include:
- Health check
- ESG data retrieval
- PAI indicators
- Historical data
- Climate data
- Search functionality
- Data quality metrics
- Performance under load
- Error handling
- Rate limiting

### Enhanced PAI Calculation Test

```bash
# Test enhanced PAI calculation engine
npm run test:enhanced
```

Tests include:
- Multi-source PAI calculation
- MSCI + ESG Enterprise + Measurabl integration
- PAI parity benchmarking
- Data quality validation
- Performance metrics

## 📈 Performance Metrics

### Key Performance Indicators

- **API Response Time**: Target < 2000ms
- **Success Rate**: Target > 99%
- **Data Coverage**: Target > 95%
- **Error Rate**: Target < 1%

### Monitoring Dashboard

Access monitoring dashboard at:
- **Grafana**: http://your-domain.com:3001
- **Prometheus**: http://your-domain.com:9090

## 🛠️ Troubleshooting

### Common Issues

1. **Container Startup Failures**
   ```bash
   # Check container logs
   docker-compose -f deployment/docker-compose.prod.yml logs sfdr-navigator
   
   # Restart containers
   docker-compose -f deployment/docker-compose.prod.yml restart
   ```

2. **Database Connection Issues**
   ```bash
   # Check database connectivity
   docker exec -it sfdr-postgres psql -U sfdr_user -d sfdr_navigator
   ```

3. **API Health Check Failures**
   ```bash
   # Check application logs
   docker logs sfdr-navigator-app
   
   # Verify environment variables
   docker exec sfdr-navigator-app env | grep SUPABASE
   ```

### Log Analysis

```bash
# View application logs
docker-compose -f deployment/docker-compose.prod.yml logs -f sfdr-navigator

# View monitoring logs
docker-compose -f deployment/docker-compose.prod.yml logs -f prometheus
```

## 🔒 Security Considerations

### SSL/TLS Configuration

```bash
# Generate SSL certificates
openssl req -x509 -nodes -days 365 -newkey rsa:2048 \
  -keyout deployment/ssl/private.key \
  -out deployment/ssl/certificate.crt
```

### Security Headers

The application includes:
- Content Security Policy (CSP)
- HTTP Strict Transport Security (HSTS)
- X-Frame-Options
- X-Content-Type-Options
- Referrer-Policy

## 📋 Post-Deployment Checklist

- [ ] All containers are running
- [ ] Health checks are passing
- [ ] API endpoints are responding
- [ ] MSCI integration is working
- [ ] Enhanced PAI calculation is functional
- [ ] Monitoring is active
- [ ] SSL certificates are valid
- [ ] Backup system is configured
- [ ] Alerting is set up
- [ ] Performance metrics are within targets

## 🔄 Rollback Procedure

```bash
# Stop current deployment
docker-compose -f deployment/docker-compose.prod.yml down

# Restore from backup
docker-compose -f deployment/docker-compose.prod.yml up -d postgres
docker exec -i sfdr-postgres psql -U sfdr_user -d sfdr_navigator < backup.sql

# Restart with previous version
docker-compose -f deployment/docker-compose.prod.yml up -d
```

## 📞 Support

For deployment issues:
1. Check the troubleshooting section
2. Review application logs
3. Verify environment configuration
4. Contact the development team

## 📚 Additional Resources

- [SFDR Navigator Documentation](./README.md)
- [API Documentation](./specs/api-llm-rag.md)
- [Architecture Overview](./archive/ARCHITECTURE.md)
- [MSCI Integration Guide](./doc/MSCI_INTEGRATION.md)
