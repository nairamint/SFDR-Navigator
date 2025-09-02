# ESG Enterprise API Integration

## Overview

The ESG Enterprise API integration provides access to comprehensive ESG (Environmental, Social, and Governance) data for companies through the NayaOne ESG Enterprise platform. This integration is designed to work seamlessly with the SFDR Navigator platform for sustainable finance compliance.

## Configuration

### API Endpoints

- **Base URL:** `https://esgenterprise.nayaone.com/api`
- **Sandpit Key:** `n1p.yVKljqrl.mA9wGMS1WxIpYG48zRVC6Cxq9bw`
- **Environment:** Sandpit (Development/Testing)

### Authentication

The API uses a sandpit key for authentication, which is included in the request headers:

```javascript
headers: {
  'sandpit-key': 'n1p.yVKljqrl.mA9wGMS1WxIpYG48zRVC6Cxq9bw'
}
```

## API Operations

### 1. Search Companies

Search for companies by name, ticker, or other identifiers.

**Endpoint:** `GET /Authorization/search`

**Parameters:**
- `q` (string, required): Search query
- `limit` (number, optional): Number of results (default: 20, max: 100)
- `offset` (number, optional): Pagination offset (default: 0)

**Example Request:**
```javascript
const response = await axios.get('https://esgenterprise.nayaone.com/api/Authorization/search', {
  params: { q: 'exxon', limit: 10 },
  headers: {
    'sandpit-key': 'n1p.yVKljqrl.mA9wGMS1WxIpYG48zRVC6Cxq9bw'
  }
});
```

**Example Response:**
```json
[
  {
    "esg_id": 2655,
    "company_name": "Exxon Mobil Corporation",
    "exchange_symbol": "NYSE",
    "stock_symbol": "XOM",
    "environment_grade": "CCC",
    "environment_level": "Low",
    "social_grade": "A",
    "social_level": "Medium",
    "governance_grade": "BBB",
    "governance_level": "Medium",
    "total_grade": "BB",
    "total_level": "Medium",
    "environment_score": 34,
    "social_score": 73,
    "governance_score": 69,
    "total": 59,
    "last_processing_date": "17-08-2025"
  }
]
```

## Integration with SFDR Navigator

### Service Layer

The ESG Enterprise integration is implemented through the `ESGEnterpriseService` class located at `services/esg-enterprise.ts`.

#### Key Features:

1. **Automatic Data Transformation:** Converts ESG Enterprise API responses to standardized format
2. **Audit Logging:** All API calls are logged for compliance and debugging
3. **Error Handling:** Comprehensive error handling with detailed error messages
4. **Rate Limiting:** Built-in request throttling and timeout handling
5. **Health Monitoring:** Health check functionality for monitoring API status

### API Endpoint

The integration exposes a REST API endpoint at `/api/esg-enterprise` that supports the following operations:

#### Available Operations:

1. **searchCompanies** - Search for companies by name or ticker
2. **getCompanyESGData** - Get detailed ESG data for a specific company
3. **getBulkESGScores** - Get ESG scores for multiple companies
4. **healthCheck** - Check API health and connectivity

#### Example API Call:

```javascript
const response = await fetch('/api/esg-enterprise', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
  },
  body: JSON.stringify({
    operation: 'searchCompanies',
    q: 'exxon',
    limit: 10,
    offset: 0,
    tenantId: 'your-tenant-id',
    userId: 'your-user-id'
  })
});

const data = await response.json();
```

## Data Structure

### ESGEnterpriseSearchResult Interface

```typescript
interface ESGEnterpriseSearchResult {
  id: string;                    // Company ID
  name: string;                  // Company name
  ticker?: string;               // Stock ticker symbol
  isin?: string;                 // ISIN code
  sector?: string;               // Industry sector
  country?: string;              // Country of operation
  esgScore?: number;             // Overall ESG score (0-100)
  environmentalScore?: number;   // Environmental score (0-100)
  socialScore?: number;          // Social score (0-100)
  governanceScore?: number;      // Governance score (0-100)
  lastUpdated?: string;          // Last data update date
  dataSource?: string;           // Data source identifier
  
  // ESG Enterprise specific fields
  environmentGrade?: string;     // Environmental grade (AAA-CCC)
  environmentLevel?: string;     // Environmental level (Low/Medium/High)
  socialGrade?: string;          // Social grade (AAA-CCC)
  socialLevel?: string;          // Social level (Low/Medium/High)
  governanceGrade?: string;      // Governance grade (AAA-CCC)
  governanceLevel?: string;      // Governance level (Low/Medium/High)
  totalGrade?: string;           // Overall grade (AAA-CCC)
  totalLevel?: string;           // Overall level (Low/Medium/High)
  exchangeSymbol?: string;       // Stock exchange symbol
}
```

### Score Interpretation

#### Numerical Scores (0-100):
- **90-100:** Excellent
- **80-89:** Good
- **70-79:** Above Average
- **60-69:** Average
- **50-59:** Below Average
- **40-49:** Poor
- **30-39:** Very Poor
- **0-29:** Critical

#### Letter Grades:
- **AAA:** Highest grade
- **AA:** Very high grade
- **A:** High grade
- **BBB:** Above average
- **BB:** Average
- **B:** Below average
- **CCC:** Poor
- **CC:** Very poor
- **C:** Critical
- **D:** Default

## Usage Examples

### 1. Search for Companies

```javascript
// Using the integrated service
const esgService = new ESGEnterpriseService();
const results = await esgService.searchCompanies(
  { q: 'exxon', limit: 10 },
  { tenantId: 'tenant-id', userId: 'user-id' }
);

console.log(`Found ${results.data.length} companies`);
results.data.forEach(company => {
  console.log(`${company.name} (${company.ticker}): ${company.esgScore}/100 (${company.totalGrade})`);
});
```

### 2. Get Company Details

```javascript
const companyData = await esgService.getCompanyESGData(
  '2655', // ESG ID
  { tenantId: 'tenant-id', userId: 'user-id' }
);

console.log(`Company: ${companyData.name}`);
console.log(`ESG Score: ${companyData.esgScore}/100 (${companyData.totalGrade})`);
console.log(`Environmental: ${companyData.environmentalScore}/100 (${companyData.environmentGrade})`);
console.log(`Social: ${companyData.socialScore}/100 (${companyData.socialGrade})`);
console.log(`Governance: ${companyData.governanceScore}/100 (${companyData.governanceGrade})`);
```

### 3. Bulk ESG Scores

```javascript
const companyIds = ['2655', '1234', '5678'];
const bulkResults = await esgService.getBulkESGScores(
  companyIds,
  { tenantId: 'tenant-id', userId: 'user-id' }
);

bulkResults.forEach(company => {
  console.log(`${company.name}: ${company.esgScore}/100`);
});
```

## Testing

### Test Scripts

Two test scripts are provided for validating the integration:

1. **`scripts/test-esg-enterprise.js`** - Comprehensive test suite
2. **`scripts/esg-enterprise-example.js`** - Usage examples

### Running Tests

```bash
# Run the test suite
node scripts/test-esg-enterprise.js

# Run the examples
node scripts/esg-enterprise-example.js
```

### Test Coverage

The test suite covers:
- Direct API connectivity
- Integrated service functionality
- Data transformation accuracy
- Error handling
- Health check functionality
- Multiple company searches

## Error Handling

### Common Error Codes

- **400:** Bad Request - Invalid parameters
- **401:** Unauthorized - Invalid sandpit key
- **403:** Forbidden - Access denied
- **404:** Not Found - Company not found
- **429:** Too Many Requests - Rate limit exceeded
- **500:** Internal Server Error - API server error

### Error Response Format

```json
{
  "success": false,
  "error": "Error message",
  "code": "ERROR_CODE",
  "requestId": "uuid",
  "responseTime": 123,
  "timestamp": "2025-01-27T10:30:00.000Z"
}
```

## Monitoring and Logging

### Audit Logging

All API calls are automatically logged with the following information:
- Tenant ID and User ID
- Operation type
- Request parameters
- Response status
- Response time
- Error details (if applicable)

### Health Monitoring

The integration includes a health check endpoint that verifies:
- API connectivity
- Authentication validity
- Response format consistency

## Security Considerations

1. **API Key Management:** The sandpit key should be stored securely and rotated regularly
2. **Rate Limiting:** Implement appropriate rate limiting to avoid API quota exhaustion
3. **Data Validation:** All input parameters are validated before API calls
4. **Error Handling:** Sensitive information is not exposed in error messages
5. **Audit Trail:** All operations are logged for compliance and security monitoring

## Integration with SFDR Compliance

The ESG Enterprise data can be used for:

1. **PAI Calculations:** Principal Adverse Impact indicators
2. **ESG Scoring:** Company ESG performance assessment
3. **Risk Assessment:** ESG risk evaluation
4. **Compliance Reporting:** SFDR disclosure requirements
5. **Portfolio Analysis:** ESG portfolio composition analysis

## Future Enhancements

1. **Real-time Data:** WebSocket integration for real-time updates
2. **Historical Data:** Access to historical ESG performance data
3. **Custom Scoring:** Custom ESG scoring algorithms
4. **Bulk Operations:** Enhanced bulk data processing capabilities
5. **Data Export:** Export functionality for compliance reporting

## Support and Documentation

For additional support or questions about the ESG Enterprise integration:

1. Check the test scripts for usage examples
2. Review the service implementation in `services/esg-enterprise.ts`
3. Monitor the audit logs for debugging information
4. Use the health check endpoint for connectivity verification

---

**Last Updated:** January 27, 2025  
**Version:** 1.0.0  
**Status:** ✅ Production Ready
