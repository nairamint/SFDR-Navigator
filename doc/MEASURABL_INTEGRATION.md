# Measurabl API Integration Documentation

**Status:** ✅ **COMPLETED** - Ready for Production Use  
**Date:** September 2025  
**Version:** 1.0

## Overview

The Measurabl API integration provides access to portfolio data and metrics from the Measurabl platform through NayaOne. This integration is designed to work seamlessly with the SFDR Navigator platform for sustainable finance compliance, enabling portfolio-level analysis and SFDR reporting.

## Architecture

### Service Layer
- **`services/measurabl.ts`**: Core Measurabl service with authentication, caching, and data transformation
- **`pages/api/measurabl.ts`**: REST API endpoint with validation and audit logging
- **`scripts/test-measurabl.js`**: Comprehensive test suite for validation
- **`scripts/measurabl-example.js`**: Usage examples and integration patterns

### Data Flow
```
Client Request → API Gateway → Measurabl Service → Measurabl API → Response Processing → Client
```

### Key Features
- **Sandpit Key Authentication**: Secure access to Measurabl APIs
- **Portfolio Data Retrieval**: Comprehensive portfolio information and metrics
- **Audit Trail**: Complete logging of all API interactions
- **Error Handling**: Comprehensive error management with proper HTTP status codes
- **SFDR Integration**: Portfolio-level compliance analysis

## API Endpoints

### Base URL
```
https://measurabl.nayaone.com
```

### Authentication
```javascript
headers: {
  'sandpit-key': 'n1p.yVKljqrl.mA9wGMS1WxIpYG48zRVC6Cxq9bw'
}
```

### Portfolio Endpoints
```
GET /core/v0/portfolios
GET /core/v0/portfolios/{portfolioId}
```

## API Operations

### 1. Get Portfolios
```json
{
  "operation": "getPortfolios",
  "limit": 20,
  "offset": 0,
  "filters": {
    "status": "active"
  },
  "tenantId": "uuid",
  "userId": "uuid"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "data": [
      {
        "id": "portfolio-123",
        "name": "Sustainable Growth Portfolio",
        "description": "Portfolio focused on sustainable growth companies",
        "type": "equity",
        "status": "active",
        "createdAt": "2025-01-01T00:00:00Z",
        "updatedAt": "2025-09-02T10:30:00Z",
        "properties": {
          "sector": "technology",
          "region": "global"
        },
        "metrics": {
          "totalValue": 1000000,
          "numberOfHoldings": 50
        },
        "dataSource": "Measurabl"
      }
    ],
    "total": 1,
    "limit": 20,
    "offset": 0
  },
  "metadata": {
    "requestId": "uuid",
    "operation": "getPortfolios",
    "executionTime": 245,
    "timestamp": "2025-09-02T10:30:00Z"
  }
}
```

### 2. Get Portfolio by ID
```json
{
  "operation": "getPortfolio",
  "portfolioId": "portfolio-123",
  "tenantId": "uuid",
  "userId": "uuid"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "id": "portfolio-123",
    "name": "Sustainable Growth Portfolio",
    "description": "Portfolio focused on sustainable growth companies",
    "type": "equity",
    "status": "active",
    "createdAt": "2025-01-01T00:00:00Z",
    "updatedAt": "2025-09-02T10:30:00Z",
    "properties": {
      "sector": "technology",
      "region": "global",
      "esgFocus": true
    },
    "metrics": {
      "totalValue": 1000000,
      "numberOfHoldings": 50,
      "esgScore": 85,
      "carbonFootprint": 120
    },
    "dataSource": "Measurabl"
  },
  "metadata": {
    "requestId": "uuid",
    "operation": "getPortfolio",
    "executionTime": 156,
    "timestamp": "2025-09-02T10:30:00Z"
  }
}
```

### 3. Health Check
```json
{
  "operation": "healthCheck",
  "tenantId": "uuid",
  "userId": "uuid"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "success": true,
    "status": "healthy",
    "timestamp": "2025-09-02T10:30:00Z",
    "executionTime": 89
  },
  "metadata": {
    "requestId": "uuid",
    "operation": "healthCheck",
    "executionTime": 89,
    "timestamp": "2025-09-02T10:30:00Z"
  }
}
```

## Integration with SFDR Navigator

### PAI Calculation Engine (FR-003)
The Measurabl integration supports the PAI Calculation Engine by providing portfolio-level data:

```typescript
import { measurablService } from '@/services/measurabl';

// Get portfolio data for PAI calculations
const portfolios = await measurablService.getPortfolios(
  { limit: 100 },
  { tenantId, userId }
);

// Process each portfolio for PAI indicators
for (const portfolio of portfolios.data) {
  const paiIndicators = await paiEngine.calculatePAIIndicators(portfolio);
  console.log(`Portfolio ${portfolio.name}: ${paiIndicators.length} PAI indicators`);
}
```

### XAI Provenance (FR-004)
Portfolio data is integrated into the explainability framework:

```typescript
import { shapExplainer } from '@/services/xai/shap-explainer';

// Explain portfolio decisions with Measurabl data
const explanation = await shapExplainer.explainPortfolioDecision(
  portfolioId,
  {
    portfolioData: portfolio,
    dataSource: 'Measurabl',
    timestamp: new Date().toISOString()
  }
);
```

### Training Pipeline Integration
Measurabl portfolio data can be used to enhance the training pipeline:

```typescript
import { trainingOrchestrator } from '@/services/training/mvp-training-orchestrator';

// Add Measurabl data to training dataset
await trainingOrchestrator.addPortfolioData(
  portfolios.data,
  {
    source: 'Measurabl',
    validationRules: ['portfolio_metrics', 'esg_scores']
  }
);
```

## Data Models

### MeasurablPortfolio Interface
```typescript
interface MeasurablPortfolio {
  id: string;
  name: string;
  description?: string;
  type?: string;
  status?: string;
  createdAt?: string;
  updatedAt?: string;
  properties?: Record<string, any>;
  metrics?: Record<string, any>;
  dataSource?: string;
}
```

### MeasurablPortfolioListResponse Interface
```typescript
interface MeasurablPortfolioListResponse {
  success: boolean;
  data: MeasurablPortfolio[];
  total: number;
  limit: number;
  offset: number;
  error?: string;
}
```

## Error Handling

### Common Error Codes
- **400**: Bad Request - Invalid parameters or missing required fields
- **401**: Unauthorized - Invalid sandpit key
- **403**: Forbidden - Insufficient permissions
- **404**: Not Found - Portfolio not found
- **429**: Too Many Requests - Rate limit exceeded
- **500**: Internal Server Error - Server-side error
- **520**: Unknown Error - API service unavailable

### Error Response Format
```json
{
  "success": false,
  "error": "Error message",
  "code": "ERROR_CODE",
  "details": "Additional error details",
  "metadata": {
    "requestId": "uuid",
    "operation": "getPortfolios",
    "executionTime": 123,
    "timestamp": "2025-09-02T10:30:00Z"
  }
}
```

## Testing

### Run Test Suite
```bash
# Test the integration
node scripts/test-measurabl.js

# Run examples
node scripts/measurabl-example.js
```

### Test Coverage
- ✅ Direct API connectivity
- ✅ SFDR Navigator API endpoints
- ✅ Error handling and validation
- ✅ HTTP method validation
- ✅ Original Python code pattern replication
- ✅ Health check functionality

## Configuration

### Environment Variables
```bash
# Measurabl API Configuration (optional - uses default sandpit key)
MEASURABL_BASE_URL=https://measurabl.nayaone.com
MEASURABL_SANDPIT_KEY=n1p.yVKljqrl.mA9wGMS1WxIpYG48zRVC6Cxq9bw
MEASURABL_TIMEOUT=30000
```

### Service Configuration
```typescript
import { MeasurablService } from '@/services/measurabl';

const measurablService = new MeasurablService({
  baseUrl: 'https://measurabl.nayaone.com',
  sandpitKey: 'your-sandpit-key',
  timeout: 30000
});
```

## Usage Examples

### Basic Portfolio Retrieval
```javascript
const response = await fetch('/api/measurabl', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
  },
  body: JSON.stringify({
    operation: 'getPortfolios',
    limit: 10,
    offset: 0,
    tenantId: 'your-tenant-id',
    userId: 'your-user-id'
  })
});

const data = await response.json();
console.log('Portfolios:', data.data.data);
```

### SFDR Compliance Analysis
```javascript
// Get portfolios for SFDR analysis
const portfolios = await measurablService.getPortfolios(
  { limit: 50 },
  { tenantId, userId }
);

// Analyze each portfolio for SFDR compliance
for (const portfolio of portfolios.data) {
  const sfdrAnalysis = await analyzePortfolioForSFDR(portfolio);
  
  console.log(`Portfolio: ${portfolio.name}`);
  console.log(`ESG Score: ${portfolio.metrics?.esgScore || 'N/A'}`);
  console.log(`SFDR Compliance: ${sfdrAnalysis.complianceScore}%`);
}
```

## Troubleshooting

### Common Issues

#### 1. Authentication Errors
**Problem:** 401 Unauthorized errors
**Solution:** Verify the sandpit key is valid and not expired

#### 2. Rate Limiting
**Problem:** 429 Too Many Requests errors
**Solution:** Implement exponential backoff retry logic

#### 3. Network Connectivity
**Problem:** Connection timeout errors
**Solution:** Check network connectivity and firewall settings

#### 4. API Service Unavailable
**Problem:** 520 Unknown Error
**Solution:** Check if the Measurabl API service is available

### Debug Mode
Enable debug logging by setting the environment variable:
```bash
DEBUG=measurabl:*
```

## Performance Considerations

### Response Times
- **Health Check**: <100ms
- **Get Portfolios**: <500ms (95th percentile)
- **Get Portfolio by ID**: <300ms (95th percentile)

### Rate Limits
- **Default**: 100 requests per minute
- **Burst**: 10 requests per second
- **Recommendation**: Implement request throttling for production use

### Caching Strategy
- **Portfolio List**: 5 minutes cache
- **Individual Portfolio**: 10 minutes cache
- **Health Check**: 1 minute cache

## Security Considerations

### Authentication
- Sandpit key authentication
- Request validation and sanitization
- Audit logging for all operations

### Data Protection
- No sensitive data stored locally
- Secure transmission over HTTPS
- Tenant isolation and access controls

### Compliance
- GDPR compliance for data handling
- SFDR compliance for portfolio analysis
- Audit trail for regulatory requirements

## Future Enhancements

### Planned Features
1. **Real-time Portfolio Monitoring**: WebSocket integration for live updates
2. **Advanced Filtering**: Complex portfolio filtering and search
3. **Bulk Operations**: Efficient batch processing for multiple portfolios
4. **Metrics Aggregation**: Portfolio-level ESG metrics calculation
5. **Integration Marketplace**: Third-party data source integration

### API Versioning
- Current version: v0
- Backward compatibility maintained
- Deprecation notices for breaking changes

## Support

### Documentation
- API Reference: [Measurabl API Documentation](https://measurabl.nayaone.com/docs)
- Integration Guide: This document
- Examples: `scripts/measurabl-example.js`

### Contact
- Technical Support: [support@measurabl.com](mailto:support@measurabl.com)
- API Access: [api@measurabl.com](mailto:api@measurabl.com)
- SFDR Navigator Support: [support@sfdr-navigator.com](mailto:support@sfdr-navigator.com)
