#!/usr/bin/env node

/**
 * MotionGuardian Setup Verification Script
 *
 * Run this before the demo to ensure all services are configured
 */

require('dotenv').config();

const CHECKS = {
  env: [
    'ANTHROPIC_API_KEY',
    'POSTMAN_WEBHOOK',
    'REDIS_URL'
  ]
};

console.log('\n' + '='.repeat(60));
console.log('🔍 MotionGuardian Setup Verification');
console.log('='.repeat(60) + '\n');

let allPassed = true;

// Check environment variables
console.log('📋 Checking Environment Variables...\n');

CHECKS.env.forEach(key => {
  const value = process.env[key];
  if (!value || value.includes('your-') || value.includes('xxxxx')) {
    console.log(`  ❌ ${key}: NOT CONFIGURED`);
    allPassed = false;
  } else {
    // Show partial value for security
    const display = key === 'ANTHROPIC_API_KEY'
      ? value.substring(0, 10) + '...'
      : key === 'REDIS_URL'
      ? 'rediss://***@' + value.split('@')[1]?.substring(0, 20) + '...'
      : value.substring(0, 30) + '...';
    console.log(`  ✅ ${key}: ${display}`);
  }
});

// Check Node.js version
console.log('\n📦 Checking Node.js Version...\n');
const nodeVersion = process.version;
const majorVersion = parseInt(nodeVersion.split('.')[0].substring(1));

if (majorVersion >= 18) {
  console.log(`  ✅ Node.js: ${nodeVersion}`);
} else {
  console.log(`  ⚠️  Node.js: ${nodeVersion} (recommend v18+)`);
}

// Check dependencies
console.log('\n📦 Checking Dependencies...\n');
try {
  require('@anthropic-ai/sdk');
  console.log('  ✅ @anthropic-ai/sdk');
} catch (e) {
  console.log('  ❌ @anthropic-ai/sdk: NOT INSTALLED');
  allPassed = false;
}

try {
  require('express');
  console.log('  ✅ express');
} catch (e) {
  console.log('  ❌ express: NOT INSTALLED');
  allPassed = false;
}

try {
  require('redis');
  console.log('  ✅ redis');
} catch (e) {
  console.log('  ❌ redis: NOT INSTALLED');
  allPassed = false;
}

try {
  require('dotenv');
  console.log('  ✅ dotenv');
} catch (e) {
  console.log('  ❌ dotenv: NOT INSTALLED');
  allPassed = false;
}

// Test Redis connection
console.log('\n🔌 Testing Redis Connection...\n');
const Redis = require('redis');

(async () => {
  try {
    const redis = Redis.createClient({
      url: process.env.REDIS_URL,
      socket: {
        tls: true,
        rejectUnauthorized: false
      }
    });

    redis.on('error', () => {
      // Silent - handled below
    });

    await redis.connect();
    await redis.ping();
    console.log('  ✅ Redis: Connected successfully');
    await redis.quit();
  } catch (err) {
    console.log(`  ❌ Redis: Connection failed`);
    console.log(`     Error: ${err.message}`);
    allPassed = false;
  }

  // Test Anthropic API key
  console.log('\n🤖 Testing Anthropic API...\n');
  const Anthropic = require('@anthropic-ai/sdk');

  try {
    const anthropic = new Anthropic({
      apiKey: process.env.ANTHROPIC_API_KEY
    });

    // Simple test - just check if key is formatted correctly
    if (process.env.ANTHROPIC_API_KEY.startsWith('sk-ant-')) {
      console.log('  ✅ Anthropic: API key format valid');
    } else {
      console.log('  ⚠️  Anthropic: API key format unusual (may still work)');
    }
  } catch (err) {
    console.log(`  ❌ Anthropic: Configuration error`);
    console.log(`     Error: ${err.message}`);
    allPassed = false;
  }

  // Summary
  console.log('\n' + '='.repeat(60));
  if (allPassed) {
    console.log('✅ ALL CHECKS PASSED - Ready for demo!');
    console.log('\nStart the server with:');
    console.log('  npm start');
    console.log('\nThen open:');
    console.log('  http://localhost:3000');
  } else {
    console.log('❌ SOME CHECKS FAILED - Please fix issues above');
    console.log('\nCommon fixes:');
    console.log('  • Run: npm install');
    console.log('  • Check .env file has correct values');
    console.log('  • Verify Redis URL from Upstash dashboard');
    console.log('  • Verify Anthropic API key from console');
  }
  console.log('='.repeat(60) + '\n');

  process.exit(allPassed ? 0 : 1);
})();
