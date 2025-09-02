# ESGi API Integration Documentation

**Status:** 🔄 **IN PROGRESS** - API connectivity issues detected  
**Date:** September 2025  
**Version:** 1.0

## Overview

The ESGi API integration provides access to ESG evidence documents and data from the NayaOne ESGi platform. This integration is designed to support SFDR compliance by providing access to market data, annual revenue reports, and other ESG-related evidence documents.

## Current Status

### ⚠️ **API Connectivity Issues Detected**

During testing, the ESGi API returned the following errors:
- **Status 520**: "Unresolved request" - All endpoints tested
- **Status 400**: "request cannot have request body" - GET request with body

### **Possible Causes**
1. **API Endpoint Structure**: The URL structure might be different than expected
2. **Authentication**: The sandpit key might be expired or invalid
3. **API Availability**: The service might be temporarily unavailable
4. **Rate Limiting**: The API might be rate-limited or require different headers

## Architecture

### Service Layer
- **`services/esgi.ts`**: Core ESGi service with authentication, caching, and data transformation
- **`pages/api/esgi.ts`**: REST API endpoint with validation and audit logging
- **`scripts/test-esgi.js`**: Comprehensive test suite for validation

### Data Flow
```
Client Request → API Gateway → ESGi Service → ESGi API → Response Processing → Client
```

### Key Features
- **Sandpit Key Authentication**: Secure access to ESGi APIs
- **Evidence Document Retrieval**: PDF document access and processing
- **Audit Trail**: Complete logging of all API interactions
- **Error Handling**: Comprehensive error management with proper HTTP status codes

## API Endpoints

### Base URL
```
https://esgi.nayaone.com
```

### Authentication
```javascript
headers: {
  'sandpit-key': 'n1p.yVKljqrl.mA9wGMS1WxIpYG48zRVC6Cxq9bw'
}
```

### Evidence Document Endpoint
```
GET /evidence/{evidenceId}/{category}/{year}/{filename}
```

**Example:**
```
GET /evidence/IWUQB36BXD6OWD6X4T14/market-annual-revenue/2020/iwuqb36bxd6owd6x4t14_market-annual-revenue_2020.pdf
```

## API Operations

### 1. Get Evidence Document
```json
{
  "operation": "getEvidence",
  "evidenceId": "IWUQB36BXD6OWD6X4T14",
  "category": "market-annual-revenue",
  "year": "2020",
  "tenantId": "uuid",
  "userId": "uuid"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "id": "IWUQB36BXD6OWD6X4T14",
    "url": "https://esgi.nayaone.com/evidence/...",
    "category": "market-annual-revenue",
    "year": "2020",
    "format": "pdf",
    "content": "base64_encoded_pdf_content",
    "metadata": {
      "contentType": "application/pdf",
      "contentLength": "123456",
      "lastModified": "2025-09-02T10:30:00Z"
    },
    "lastUpdated": "2025-09-02T10:30:00Z",
    "dataSource": "ESGi"
  },
  "requestId": "uuid",
  "duration": 245
}
```

### 2. Get Evidence by URL
```json
{
  "operation": "getEvidenceByUrl",
  "url": "https://esgi.nayaone.com/evidence/IWUQB36BXD6OWD6X4T14/market-annual-revenue/2020/iwuqb36bxd6owd6x4t14_market-annual-revenue_2020.pdf",
  "tenantId": "uuid",
  "userId": "uuid"
}
```

### 3. Search Evidence
```json
{
  "operation": "searchEvidence",
  "query": "market revenue",
  "category": "market-annual-revenue",
  "year": "2020",
  "limit": 10,
  "offset": 0,
  "tenantId": "uuid",
  "userId": "uuid"
}
```

### 4. Health Check
```json
{
  "operation": "healthCheck",
  "tenantId": "uuid",
  "userId": "uuid"
}
```

## Integration with SFDR Navigator

### PAI Calculation Engine (FR-003)
The ESGi integration supports the PAI Calculation Engine by providing market data:

```typescript
import { esgiService } from '@/services/esgi';

// Get market annual revenue data for PAI calculations
const evidence = await esgiService.getEvidence({
  evidenceId: 'IWUQB36BXD6OWD6X4T14',
  category: 'market-annual-revenue',
  year: '2020'
}, {
  tenantId: 'your-tenant-id',
  userId: 'your-user-id'
});

// Use in PAI calculations
const marketData = {
  annualRevenue: evidence.data.content,
  dataSource: 'ESGi',
  confidence: 0.95
};
```

### XAI Provenance (FR-004)
ESGi data is integrated into the provenance chain:

```typescript
// Get evidence with provenance
const evidence = await esgiService.getEvidence(params, context);

// Add to provenance chain
const provenance = {
  source: 'ESGi',
  timestamp: evidence.data.lastUpdated,
  confidence: 0.95,
  dataQuality: 'high',
  methodology: 'ESGi Evidence Platform'
};
```

## Troubleshooting

### Common Issues

#### 1. Status 520 - "Unresolved request"
**Cause**: API endpoint not found or incorrect URL structure
**Solution**: 
- Verify the URL structure with ESGi documentation
- Check if the evidence ID exists
- Ensure the sandpit key is valid

#### 2. Status 400 - "request cannot have request body"
**Cause**: GET request with body data
**Solution**: Remove any request body from GET requests

#### 3. Authentication Errors
**Cause**: Invalid or expired sandpit key
**Solution**: 
- Contact NayaOne for new sandpit key
- Verify the key format and permissions

### Testing

#### Manual Testing
```bash
# Test basic connectivity
curl -H "sandpit-key: n1p.yVKljqrl.mA9wGMS1WxIpYG48zRVC6Cxq9bw" \
  https://esgi.nayaone.com/evidence/IWUQB36BXD6OWD6X4T14/market-annual-revenue/2020/iwuqb36bxd6owd6x4t14_market-annual-revenue_2020.pdf
```

#### Automated Testing
```bash
# Run the test suite
node scripts/test-esgi.js

# Test specific operations
curl -X POST http://localhost:3000/api/esgi \
  -H "Content-Type: application/json" \
  -d '{
    "operation": "getEvidence",
    "evidenceId": "IWUQB36BXD6OWD6X4T14",
    "category": "market-annual-revenue",
    "year": "2020",
    "tenantId": "test-tenant",
    "userId": "test-user"
  }'
```

## Next Steps

### Immediate Actions Required
1. **Contact NayaOne Support**: Verify API endpoint structure and sandpit key validity
2. **API Documentation**: Obtain official API documentation from ESGi
3. **Test Environment**: Set up proper test environment with valid credentials

### Future Enhancements
1. **Caching Layer**: Implement intelligent caching for evidence documents
2. **Bulk Operations**: Add support for bulk evidence retrieval
3. **Real-time Updates**: Implement webhook-based real-time updates
4. **Advanced Search**: Add semantic search capabilities for evidence documents

## Configuration

### Environment Variables
```bash
# ESGi API Configuration
ESGI_BASE_URL=https://esgi.nayaone.com
ESGI_SANDPIT_KEY=n1p.yVKljqrl.mA9wGMS1WxIpYG48zRVC6Cxq9bw
ESGI_TIMEOUT=30000
```

### Service Configuration
```typescript
const esgiConfig = {
  baseUrl: process.env.ESGI_BASE_URL || 'https://esgi.nayaone.com',
  sandpitKey: process.env.ESGI_SANDPIT_KEY || 'n1p.yVKljqrl.mA9wGMS1WxIpYG48zRVC6Cxq9bw',
  timeout: parseInt(process.env.ESGI_TIMEOUT || '30000'),
};
```

## Support

### Contact Information
- **NayaOne Support**: api-support@nayaone.com
- **ESGi Documentation**: https://esgi.nayaone.com/docs
- **API Status**: https://status.nayaone.com

### Error Codes
- **520**: Unresolved request - Endpoint not found
- **400**: Bad request - Invalid request format
- **401**: Unauthorized - Invalid sandpit key
- **403**: Forbidden - Insufficient permissions
- **429**: Too many requests - Rate limit exceeded
- **500**: Internal server error - Server-side issue

---

**Implementation Team:** SFDR Navigator Development Team  
**Last Updated:** September 2, 2025  
**Status:** 🔄 **IN PROGRESS - API CONNECTIVITY ISSUES**
