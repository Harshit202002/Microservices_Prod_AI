#!/usr/bin/env node

// verify-setup.js - Quick setup verification script

import { readdir, access } from 'fs/promises';
import { constants } from 'fs';

const requiredServices = [
  'api-gateway',
  'auth-service', 
  'tenant-service',
  'job-service',
  'application-service',
  'notification-service',
  'payment-service'
];

const requiredFiles = [
  'docker-compose.yml',
  '.env.example',
  'package.json',
  'README.md'
];

async function verifySetup() {
  console.log('🔍 Verifying RecruiterAI Platform Setup...\n');

  let allGood = true;

  // Check required files
  console.log('📄 Checking required files:');
  for (const file of requiredFiles) {
    try {
      await access(file, constants.F_OK);
      console.log(`  ✅ ${file}`);
    } catch {
      console.log(`  ❌ ${file} - MISSING`);
      allGood = false;
    }
  }

  // Check services directory
  console.log('\n🏗️  Checking microservices:');
  try {
    const services = await readdir('services');
    
    for (const service of requiredServices) {
      if (services.includes(service)) {
        // Check if service has required files
        try {
          await access(`services/${service}/package.json`, constants.F_OK);
          await access(`services/${service}/server.js`, constants.F_OK);
          await access(`services/${service}/Dockerfile`, constants.F_OK);
          console.log(`  ✅ ${service}`);
        } catch {
          console.log(`  ⚠️  ${service} - Missing required files`);
          allGood = false;
        }
      } else {
        console.log(`  ❌ ${service} - MISSING`);
        allGood = false;
      }
    }
  } catch {
    console.log('  ❌ services/ directory not found');
    allGood = false;
  }

  // Check shared resources
  console.log('\n🔗 Checking shared resources:');
  try {
    await access('shared/config/database.js', constants.F_OK);
    console.log('  ✅ Database configuration');
  } catch {
    console.log('  ❌ Database configuration - MISSING');
    allGood = false;
  }

  try {
    await access('shared/models/Tenant.js', constants.F_OK);
    console.log('  ✅ Tenant model');
  } catch {
    console.log('  ❌ Tenant model - MISSING');
    allGood = false;
  }

  // Final result
  console.log('\n' + '='.repeat(50));
  if (allGood) {
    console.log('🎉 Setup verification PASSED!');
    console.log('\n🚀 Ready to start:');
    console.log('   npm run dev     # Start all services');
    console.log('   npm run logs    # View logs');
    console.log('   npm run stop    # Stop all services');
  } else {
    console.log('❌ Setup verification FAILED!');
    console.log('\n🔧 Please fix the missing components above.');
  }
  console.log('='.repeat(50));

  process.exit(allGood ? 0 : 1);
}

verifySetup().catch(console.error);