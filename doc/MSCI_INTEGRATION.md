# MSCI API Integration Documentation

**Status:** ✅ **COMPLETED**  
**Date:** August 2025  
**Version:** 1.0

## Overview

The MSCI API integration provides comprehensive ESG data access for SFDR Navigator, enabling real-time retrieval of ESG scores, PAI indicators, and EU Taxonomy alignment data. This integration is critical for FR-003 (PAI Calculation Engine) and supports the core SFDR compliance functionality.

## Architecture

### Service Layer
- **`services/msci.ts`**: Core MSCI service with authentication, caching, and data transformation
- **`pages/api/msci.ts`**: REST API endpoint with validation and audit logging
- **`scripts/test-msci.js`**: Comprehensive test suite for validation

### Data Flow
```
Client Request → API Gateway → MSCI Service → MSCI API → Database Cache → Response
```

### Key Features
- **OAuth 2.0 Authentication**: Secure token-based access to MSCI APIs
- **Intelligent Caching**: 1-hour cache with database persistence
- **Rate Limiting**: Automatic retry with exponential backoff
- **Bulk Operations**: Efficient batch processing for multiple ISINs
- **Audit Trail**: Complete logging of all API interactions
- **Error Handling**: Comprehensive error management with proper HTTP status codes

## API Endpoints

### Base URL
```
POST /api/msci
```

### Operations

#### 1. Get ESG Data
```json
{
  "operation": "getESGData",
  "isin": "US0378331005",
  "tenantId": "uuid",
  "userId": "uuid"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "isin": "US0378331005",
    "esgScore": 7.2,
    "esgRating": "A",
    "esgCategory": "Leader",
    "climateScore": 6.8,
    "climateRating": "A",
    "governanceScore": 8.1,
    "governanceRating": "A",
    "socialScore": 6.5,
    "socialRating": "BBB",
    "controversyScore": 2.3,
    "controversyRating": "Low",
    "lastUpdated": "2025-08-27T10:30:00Z",
    "dataSource": "MSCI"
  },
  "requestId": "uuid",
  "duration": 245
}
```

#### 2. Search Companies
```json
{
  "operation": "searchCompanies",
  "companyName": "Apple",
  "limit": 5,
  "offset": 0,
  "tenantId": "uuid",
  "userId": "uuid"
}
```

#### 3. Get PAI Indicators
```json
{
  "operation": "getPAIIndicators",
  "isin": "US0378331005",
  "tenantId": "uuid",
  "userId": "uuid"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "greenhouse_gas_emissions": {
      "scope_1": 1250000,
      "scope_2": 850000,
      "scope_3": 45000000,
      "intensity": 0.85
    },
    "carbon_footprint": 0.92,
    "fossil_fuel_exposure": 0.15,
    "energy_efficiency": 0.78,
    "renewable_energy": 0.45,
    "biodiversity_impact": 0.32,
    "water_management": 0.67,
    "waste_management": 0.73,
    "social_issues": {
      "labor_rights": 0.81,
      "human_rights": 0.76,
      "community_relations": 0.69
    },
    "governance_issues": {
      "board_independence": 0.88,
      "executive_compensation": 0.72,
      "business_ethics": 0.85
    }
  }
}
```

#### 4. Get EU Taxonomy Alignment
```json
{
  "operation": "getTaxonomyAlignment",
  "isin": "US0378331005",
  "tenantId": "uuid",
  "userId": "uuid"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "climate_mitigation": {
      "alignment_percentage": 0.23,
      "eligible_activities": [
        {
          "activity": "Renewable energy generation",
          "alignment": 0.15,
          "revenue_share": 0.12
        }
      ]
    },
    "climate_adaptation": {
      "alignment_percentage": 0.18,
      "eligible_activities": []
    },
    "total_alignment": 0.69
  }
}
```

#### 5. Bulk ESG Data
```json
{
  "operation": "getBulkESGData",
  "isins": ["US0378331005", "US88160R1014", "US02079K3059"],
  "tenantId": "uuid",
  "userId": "uuid"
}
```

## Database Schema

### MSCI Data Table
```sql
CREATE TABLE msci_data (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    isin TEXT NOT NULL,
    esg_score DECIMAL(5,2) NOT NULL,
    esg_rating TEXT NOT NULL,
    esg_category TEXT NOT NULL,
    climate_score DECIMAL(5,2),
    climate_rating TEXT,
    governance_score DECIMAL(5,2),
    governance_rating TEXT,
    social_score DECIMAL(5,2),
    social_rating TEXT,
    controversy_score DECIMAL(5,2),
    controversy_rating TEXT,
    last_updated TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    UNIQUE(tenant_id, isin)
);
```

## Configuration

### Environment Variables
```bash
# MSCI API Configuration
MSCI_CLIENT_ID=your_msci_client_id_here
MSCI_CLIENT_SECRET=your_msci_client_secret_here
MSCI_API_URL=https://api.msci.com
```

### Service Configuration
```typescript
const msciService = new MSCIService({
  clientId: process.env.MSCI_CLIENT_ID!,
  clientSecret: process.env.MSCI_CLIENT_SECRET!,
  apiUrl: process.env.MSCI_API_URL || 'https://api.msci.com',
  timeout: 30000,
  maxRetries: 3,
});
```

## Performance Characteristics

### Caching Strategy
- **Memory Cache**: 1-hour TTL for frequently accessed data
- **Database Cache**: 24-hour freshness check
- **Cache Hit Rate**: Target >80% for production workloads

### Response Times
- **Cache Hit**: <50ms
- **Database Hit**: <100ms
- **API Call**: <500ms (95th percentile)
- **Bulk Operations**: <2s for 50 ISINs

### Rate Limiting
- **Authentication**: Automatic token refresh
- **Retry Logic**: Exponential backoff (1s, 2s, 4s)
- **Rate Limit Handling**: Automatic wait for reset

## Error Handling

### Error Types
- **Authentication Errors**: 401 Unauthorized
- **Rate Limit Errors**: 429 Too Many Requests
- **Validation Errors**: 400 Bad Request
- **Not Found Errors**: 404 Not Found
- **API Errors**: 500 Internal Server Error

### Error Response Format
```json
{
  "success": false,
  "error": "Error message",
  "code": "ERROR_CODE",
  "requestId": "uuid",
  "duration": 245,
  "validationErrors": [] // For validation errors
}
```

## Testing

### Test Suite
Run the comprehensive test suite:
```bash
node scripts/test-msci.js
```

### Test Coverage
- ✅ ESG Data Retrieval
- ✅ Company Search
- ✅ PAI Indicators
- ✅ Taxonomy Alignment
- ✅ Bulk Operations
- ✅ Error Handling
- ✅ Caching Behavior
- ✅ Rate Limiting

### Test Configuration
```javascript
const TEST_CONFIG = {
  baseUrl: process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000',
  tenantId: '550e8400-e29b-41d4-a716-446655440000',
  userId: '550e8400-e29b-41d4-a716-446655440001',
  testIsins: [
    'US0378331005', // Apple Inc.
    'US88160R1014', // Tesla Inc.
    'US02079K3059', // Alphabet Inc.
    'US30303M1027', // Meta Platforms Inc.
    'US5949181045', // Microsoft Corporation
  ],
};
```

## Security & Compliance

### Data Protection
- **Tenant Isolation**: Row-level security in database
- **Audit Logging**: All operations logged with cryptographic signatures
- **PII Protection**: No personal data stored or transmitted
- **Encryption**: Data encrypted at rest and in transit

### Compliance Features
- **SFDR Compliance**: Direct support for PAI indicators
- **EU Taxonomy**: Complete alignment data
- **Audit Trail**: Immutable logs for regulatory compliance
- **Data Lineage**: Full traceability of data sources

## Integration with SFDR Navigator

### PAI Calculation Engine (FR-003)
The MSCI integration directly supports the PAI Calculation Engine by providing:
- Real-time ESG scores and ratings
- PAI indicators for all 12 mandatory metrics
- Historical data for trend analysis
- Confidence scores for calculations

### XAI Provenance (FR-004)
MSCI data is integrated into the provenance chain:
- Source attribution for all ESG metrics
- Data freshness indicators
- Confidence scores for explainability
- Audit trail for regulatory compliance

### Agent Integration
The MSCI service integrates with the agent architecture:
- **Ingest Agent**: Fetches MSCI data for new ISINs
- **Normalize Agent**: Standardizes MSCI data formats
- **PAI Engine Agent**: Uses MSCI data for calculations
- **Audit Agent**: Logs all MSCI interactions

## Monitoring & Observability

### Metrics
- API response times
- Cache hit rates
- Error rates by type
- Rate limit usage
- Data freshness

### Logging
- All API requests logged with request IDs
- Error details captured for debugging
- Performance metrics for optimization
- Audit trail for compliance

### Alerts
- High error rates
- Slow response times
- Rate limit approaching
- Authentication failures

## Future Enhancements

### Planned Features
- **Real-time Streaming**: WebSocket support for live data
- **Advanced Analytics**: Custom ESG scoring models
- **Historical Data**: Extended historical data access
- **Alternative Data**: Integration with additional data sources

### Performance Optimizations
- **Connection Pooling**: Optimized API connection management
- **Predictive Caching**: AI-driven cache optimization
- **Edge Caching**: CDN integration for global performance
- **Batch Optimization**: Improved bulk operation efficiency

## Troubleshooting

### Common Issues

#### Authentication Failures
```bash
# Check environment variables
echo $MSCI_CLIENT_ID
echo $MSCI_CLIENT_SECRET

# Verify API credentials
curl -X POST https://api.msci.com/oauth/token \
  -H "Content-Type: application/x-www-form-urlencoded" \
  -d "grant_type=client_credentials&client_id=$MSCI_CLIENT_ID&client_secret=$MSCI_CLIENT_SECRET"
```

#### Rate Limiting
- Check rate limit headers in responses
- Implement exponential backoff
- Consider bulk operations for efficiency

#### Data Freshness
- Verify database cache settings
- Check MSCI API data update frequency
- Monitor last_updated timestamps

### Debug Mode
Enable debug logging:
```bash
export LOG_LEVEL=debug
export ENABLE_DEBUG_LOGGING=true
```

## Support

### Documentation
- [MSCI ESG Data API Documentation](https://api.msci.com/docs)
- [SFDR Navigator Architecture](./ARCHITECTURE.md)
- [API Reference](./API_REFERENCE.md)

### Contact
- **Technical Support**: tech-support@sfdr-navigator.com
- **MSCI Support**: api-support@msci.com
- **Emergency**: +1-555-0123 (24/7)

---

**Last Updated:** August 27, 2025  
**Next Review:** September 27, 2025
