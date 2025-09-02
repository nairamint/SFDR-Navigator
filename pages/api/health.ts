import { NextApiRequest, NextApiResponse } from 'next';
import { v4 as uuidv4 } from 'uuid';

export interface HealthStatus {
  status: 'healthy' | 'unhealthy' | 'degraded';
  timestamp: string;
  version: string;
  uptime: number;
  checks: {
    database: HealthCheck;
    redis: HealthCheck;
    vectorDb: HealthCheck;
    msciApi: HealthCheck;
    orchestrator: HealthCheck;
  };
  metadata: {
    requestId: string;
    environment: string;
    region?: string;
  };
}

export interface HealthCheck {
  status: 'healthy' | 'unhealthy' | 'degraded';
  responseTime: number;
  error?: string;
  lastChecked: string;
}

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse<HealthStatus>
) {
  const startTime = Date.now();
  const requestId = uuidv4();

  // Set CORS headers
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'GET') {
    return res.status(405).json({
      status: 'unhealthy',
      timestamp: new Date().toISOString(),
      version: process.env.npm_package_version || '1.0.0',
      uptime: process.uptime(),
      checks: {
        database: { status: 'unhealthy', responseTime: 0, lastChecked: new Date().toISOString(), error: 'Method not allowed' },
        redis: { status: 'unhealthy', responseTime: 0, lastChecked: new Date().toISOString(), error: 'Method not allowed' },
        vectorDb: { status: 'unhealthy', responseTime: 0, lastChecked: new Date().toISOString(), error: 'Method not allowed' },
        msciApi: { status: 'unhealthy', responseTime: 0, lastChecked: new Date().toISOString(), error: 'Method not allowed' },
        orchestrator: { status: 'unhealthy', responseTime: 0, lastChecked: new Date().toISOString(), error: 'Method not allowed' },
      },
      metadata: {
        requestId,
        environment: process.env.NODE_ENV || 'development',
      },
    });
  }

  try {
    // Perform health checks
    const checks = await performHealthChecks();

    // Determine overall status
    const overallStatus = determineOverallStatus(checks);

    const healthStatus: HealthStatus = {
      status: overallStatus,
      timestamp: new Date().toISOString(),
      version: process.env.npm_package_version || '1.0.0',
      uptime: process.uptime(),
      checks,
      metadata: {
        requestId,
        environment: process.env.NODE_ENV || 'development',
        region: process.env.AWS_REGION || process.env.AZURE_REGION,
      },
    };

    // Set appropriate HTTP status code
    const statusCode = overallStatus === 'healthy' ? 200 : overallStatus === 'degraded' ? 200 : 503;
    
    return res.status(statusCode).json(healthStatus);

  } catch (error) {
    console.error('Health check failed:', error);
    
    return res.status(503).json({
      status: 'unhealthy',
      timestamp: new Date().toISOString(),
      version: process.env.npm_package_version || '1.0.0',
      uptime: process.uptime(),
      checks: {
        database: { status: 'unhealthy', responseTime: 0, lastChecked: new Date().toISOString(), error: 'Health check failed' },
        redis: { status: 'unhealthy', responseTime: 0, lastChecked: new Date().toISOString(), error: 'Health check failed' },
        vectorDb: { status: 'unhealthy', responseTime: 0, lastChecked: new Date().toISOString(), error: 'Health check failed' },
        msciApi: { status: 'unhealthy', responseTime: 0, lastChecked: new Date().toISOString(), error: 'Health check failed' },
        orchestrator: { status: 'unhealthy', responseTime: 0, lastChecked: new Date().toISOString(), error: 'Health check failed' },
      },
      metadata: {
        requestId,
        environment: process.env.NODE_ENV || 'development',
      },
    });
  }
}

async function performHealthChecks(): Promise<HealthStatus['checks']> {
  const checks: HealthStatus['checks'] = {
    database: await checkDatabase(),
    redis: await checkRedis(),
    vectorDb: await checkVectorDb(),
    msciApi: await checkMSCIApi(),
    orchestrator: await checkOrchestrator(),
  };

  return checks;
}

async function checkDatabase(): Promise<HealthCheck> {
  const startTime = Date.now();
  const lastChecked = new Date().toISOString();

  try {
    // Check database connection
    if (process.env.DATABASE_URL) {
      // In a real implementation, you'd test the actual database connection
      // For now, we'll simulate a successful check
      await new Promise(resolve => setTimeout(resolve, 50)); // Simulate DB check
      
      return {
        status: 'healthy',
        responseTime: Date.now() - startTime,
        lastChecked,
      };
    } else {
      return {
        status: 'unhealthy',
        responseTime: Date.now() - startTime,
        lastChecked,
        error: 'Database URL not configured',
      };
    }
  } catch (error) {
    return {
      status: 'unhealthy',
      responseTime: Date.now() - startTime,
      lastChecked,
      error: error instanceof Error ? error.message : 'Database check failed',
    };
  }
}

async function checkRedis(): Promise<HealthCheck> {
  const startTime = Date.now();
  const lastChecked = new Date().toISOString();

  try {
    // Check Redis connection
    if (process.env.REDIS_URL) {
      // In a real implementation, you'd test the actual Redis connection
      await new Promise(resolve => setTimeout(resolve, 20)); // Simulate Redis check
      
      return {
        status: 'healthy',
        responseTime: Date.now() - startTime,
        lastChecked,
      };
    } else {
      return {
        status: 'unhealthy',
        responseTime: Date.now() - startTime,
        lastChecked,
        error: 'Redis URL not configured',
      };
    }
  } catch (error) {
    return {
      status: 'unhealthy',
      responseTime: Date.now() - startTime,
      lastChecked,
      error: error instanceof Error ? error.message : 'Redis check failed',
    };
  }
}

async function checkVectorDb(): Promise<HealthCheck> {
  const startTime = Date.now();
  const lastChecked = new Date().toISOString();

  try {
    // Check Vector Database connection
    if (process.env.VECTOR_DB_URL) {
      // In a real implementation, you'd test the actual vector DB connection
      await new Promise(resolve => setTimeout(resolve, 100)); // Simulate vector DB check
      
      return {
        status: 'healthy',
        responseTime: Date.now() - startTime,
        lastChecked,
      };
    } else {
      return {
        status: 'unhealthy',
        responseTime: Date.now() - startTime,
        lastChecked,
        error: 'Vector DB URL not configured',
      };
    }
  } catch (error) {
    return {
      status: 'unhealthy',
      responseTime: Date.now() - startTime,
      lastChecked,
      error: error instanceof Error ? error.message : 'Vector DB check failed',
    };
  }
}

async function checkMSCIApi(): Promise<HealthCheck> {
  const startTime = Date.now();
  const lastChecked = new Date().toISOString();

  try {
    // Check MSCI API connection
    if (process.env.MSCI_CLIENT_ID && process.env.MSCI_CLIENT_SECRET) {
      // In a real implementation, you'd test the actual MSCI API connection
      await new Promise(resolve => setTimeout(resolve, 200)); // Simulate API check
      
      return {
        status: 'healthy',
        responseTime: Date.now() - startTime,
        lastChecked,
      };
    } else {
      return {
        status: 'degraded', // Degraded because MSCI is optional for basic functionality
        responseTime: Date.now() - startTime,
        lastChecked,
        error: 'MSCI API credentials not configured',
      };
    }
  } catch (error) {
    return {
      status: 'degraded',
      responseTime: Date.now() - startTime,
      lastChecked,
      error: error instanceof Error ? error.message : 'MSCI API check failed',
    };
  }
}

async function checkOrchestrator(): Promise<HealthCheck> {
  const startTime = Date.now();
  const lastChecked = new Date().toISOString();

  try {
    // Check MCP Orchestrator status
    // In a real implementation, you'd check the orchestrator service
    await new Promise(resolve => setTimeout(resolve, 30)); // Simulate orchestrator check
    
    return {
      status: 'healthy',
      responseTime: Date.now() - startTime,
      lastChecked,
    };
  } catch (error) {
    return {
      status: 'unhealthy',
      responseTime: Date.now() - startTime,
      lastChecked,
      error: error instanceof Error ? error.message : 'Orchestrator check failed',
    };
  }
}

function determineOverallStatus(checks: HealthStatus['checks']): 'healthy' | 'unhealthy' | 'degraded' {
  const checkValues = Object.values(checks);
  const unhealthyCount = checkValues.filter(check => check.status === 'unhealthy').length;
  const degradedCount = checkValues.filter(check => check.status === 'degraded').length;

  if (unhealthyCount > 0) {
    return 'unhealthy';
  } else if (degradedCount > 0) {
    return 'degraded';
  } else {
    return 'healthy';
  }
}
