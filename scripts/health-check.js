const { createClient } = require('@supabase/supabase-js');
const Redis = require('ioredis');

// Load environment variables
require('dotenv').config({ path: '.env.local' });

async function healthCheck() {
  console.log('🏥 Performing health check...');
  
  const checks = [];
  
  // Check Supabase connection
  try {
    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL,
      process.env.SUPABASE_SERVICE_ROLE_KEY
    );
    
    const { data, error } = await supabase
      .from('funds')
      .select('count')
      .limit(1);
    
    if (error) throw error;
    
    // Get fund count
    const { count } = await supabase
      .from('funds')
      .select('*', { count: 'exact', head: true });
    
    checks.push({ 
      service: 'Supabase', 
      status: '✅ Healthy',
      details: `${count} funds in database`
    });
  } catch (error) {
    checks.push({ 
      service: 'Supabase', 
      status: '❌ Unhealthy', 
      error: error.message 
    });
  }
  
  // Check Redis connection
  try {
    const redis = new Redis({
      host: 'localhost',
      port: 6379,
      password: process.env.REDIS_PASSWORD,
      retryDelayOnFailover: 100,
      maxRetriesPerRequest: 3
    });
    
    await redis.ping();
    await redis.disconnect();
    
    checks.push({ service: 'Redis', status: '✅ Healthy' });
  } catch (error) {
    checks.push({ 
      service: 'Redis', 
      status: '❌ Unhealthy', 
      error: error.message 
    });
  }
  
  // Check PostgreSQL connection
  try {
    const { Client } = require('pg');
    const client = new Client({
      host: 'localhost',
      port: 5432,
      database: 'sfdr_navigator_dev',
      user: 'sfdr_user',
      password: process.env.POSTGRES_PASSWORD
    });
    
    await client.connect();
    await client.query('SELECT 1');
    await client.end();
    
    checks.push({ service: 'PostgreSQL', status: '✅ Healthy' });
  } catch (error) {
    checks.push({ 
      service: 'PostgreSQL', 
      status: '❌ Unhealthy', 
      error: error.message 
    });
  }
  
  // Check Event Store connection
  try {
    const { Client } = require('pg');
    const client = new Client({
      host: 'localhost',
      port: 5433,
      database: 'sfdr_eventstore',
      user: 'eventstore_user',
      password: process.env.EVENTSTORE_PASSWORD || 'dev_eventstore_password'
    });
    
    await client.connect();
    const result = await client.query('SELECT COUNT(*) FROM events');
    await client.end();
    
    checks.push({ 
      service: 'Event Store', 
      status: '✅ Healthy',
      details: `${result.rows[0].count} events stored`
    });
  } catch (error) {
    checks.push({ 
      service: 'Event Store', 
      status: '❌ Unhealthy', 
      error: error.message 
    });
  }
  
  // Check Docker containers
  try {
    const { execSync } = require('child_process');
    const containers = execSync('docker ps --format "table {{.Names}}\t{{.Status}}"', { encoding: 'utf8' });
    
    const requiredContainers = [
      'sfdr-postgres-dev',
      'sfdr-redis-dev', 
      'sfdr-eventstore-dev'
    ];
    
    const runningContainers = requiredContainers.filter(container => 
      containers.includes(container)
    );
    
    if (runningContainers.length === requiredContainers.length) {
      checks.push({ 
        service: 'Docker Containers', 
        status: '✅ Healthy',
        details: `${runningContainers.length}/${requiredContainers.length} containers running`
      });
    } else {
      checks.push({ 
        service: 'Docker Containers', 
        status: '⚠️  Partial',
        details: `${runningContainers.length}/${requiredContainers.length} containers running`
      });
    }
  } catch (error) {
    checks.push({ 
      service: 'Docker Containers', 
      status: '❌ Unhealthy', 
      error: error.message 
    });
  }
  
  // Display results
  console.log('\nHealth Check Results:');
  console.log('====================');
  
  checks.forEach(check => {
    console.log(`${check.service}: ${check.status}`);
    if (check.details) {
      console.log(`  Details: ${check.details}`);
    }
    if (check.error) {
      console.log(`  Error: ${check.error}`);
    }
  });
  
  const healthyCount = checks.filter(c => c.status.includes('✅')).length;
  const totalCount = checks.length;
  
  console.log(`\nOverall Status: ${healthyCount}/${totalCount} services healthy`);
  
  if (healthyCount === totalCount) {
    console.log('🎉 All services are healthy!');
    process.exit(0);
  } else {
    console.log('⚠️  Some services are unhealthy');
    process.exit(1);
  }
}

healthCheck();
