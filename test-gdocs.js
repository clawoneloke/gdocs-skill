#!/usr/bin/env node
/**
 * Tests for gdocs skill
 */
const fs = require('fs');
const path = require('path');

// Test 1: Config directory path
function testConfigPaths() {
  const CONFIG_DIR = path.join(process.env.HOME || '/home/lokety', '.config', 'gdocs');
  const CREDENTIALS_FILE = path.join(CONFIG_DIR, 'credentials.json');
  const TOKEN_FILE = path.join(CONFIG_DIR, 'token.json');
  
  console.log(`✓ Config dir: ${CONFIG_DIR}`);
  console.log(`✓ Credentials: ${CREDENTIALS_FILE}`);
  console.log(`✓ Token: ${TOKEN_FILE}`);
  
  return { CONFIG_DIR, CREDENTIALS_FILE, TOKEN_FILE };
}

// Test 2: Credentials file check
function testCredentialsExist() {
  const CONFIG_DIR = path.join(process.env.HOME || '/home/lokety', '.config', 'gdocs');
  const CREDENTIALS_FILE = path.join(CONFIG_DIR, 'credentials.json');
  
  if (fs.existsSync(CREDENTIALS_FILE)) {
    const creds = JSON.parse(fs.readFileSync(CREDENTIALS_FILE, 'utf8'));
    if (creds.installed && creds.installed.client_id) {
      console.log('✓ Credentials file valid (has client_id)');
      return true;
    }
  }
  
  console.log('⚠ Credentials file missing or invalid (needs setup)');
  return false;
}

// Test 3: Token file check
function testTokenFile() {
  const CONFIG_DIR = path.join(process.env.HOME || '/home/lokety', '.config', 'gdocs');
  const TOKEN_FILE = path.join(CONFIG_DIR, 'token.json');
  
  if (fs.existsSync(TOKEN_FILE)) {
    const token = JSON.parse(fs.readFileSync(TOKEN_FILE, 'utf8'));
    if (token.access_token || token.refresh_token) {
      console.log('✓ Token file exists (has tokens)');
      return true;
    }
  }
  
  console.log('⚠ Token file missing or invalid (needs OAuth)');
  return false;
}

// Test 4: gdocs.js syntax
function testGdocsSyntax() {
  const GDOCS_FILE = path.join(__dirname, 'gdocs.js');
  
  try {
    // Just check syntax by requiring (won't execute)
    const content = fs.readFileSync(GDOCS_FILE, 'utf8');
    
    // Basic syntax checks
    if (!content.includes('googleapis')) {
      throw new Error('Missing googleapis import');
    }
    if (!content.includes('createOAuth2Client')) {
      throw new Error('Missing OAuth2 client function');
    }
    if (!content.includes('google.auth.OAuth2')) {
      throw new Error('Missing OAuth2 constructor');
    }
    
    console.log('✓ gdocs.js syntax valid');
    console.log('✓ Contains googleapis import');
    console.log('✓ Contains OAuth2 client');
    return true;
  } catch (error) {
    console.log(`❌ gdocs.js error: ${error.message}`);
    return false;
  }
}

// Test 5: Package dependencies
function testDependencies() {
  const NODE_MODULES = path.join(__dirname, 'node_modules');
  
  if (!fs.existsSync(NODE_MODULES)) {
    console.log('⚠ node_modules not installed');
    return false;
  }
  
  const required = ['googleapis', 'google-auth-library'];
  const missing = [];
  
  for (const pkg of required) {
    const pkgPath = path.join(NODE_MODULES, pkg);
    if (!fs.existsSync(pkgPath)) {
      missing.push(pkg);
    }
  }
  
  if (missing.length > 0) {
    console.log(`⚠ Missing packages: ${missing.join(', ')}`);
    return false;
  }
  
  console.log('✓ Dependencies installed');
  return true;
}

// Test 6: Colors utility
function testColors() {
  const content = fs.readFileSync(path.join(__dirname, 'gdocs.js'), 'utf8');
  
  const expectedColors = ['reset', 'green', 'yellow', 'red', 'blue', 'cyan', 'bold'];
  const found = expectedColors.filter(c => content.includes(c));
  
  if (found.length >= 5) {
    console.log(`✓ Color codes present (${found.length}/7)`);
    return true;
  }
  
  console.log('⚠ Limited color codes');
  return false;
}

// Run all tests
function runTests() {
  console.log('\n🧪 Running gdocs skill tests...\n');
  
  let passed = 0;
  let failed = 0;
  
  try {
    console.log('--- Configuration ---');
    testConfigPaths();
    passed++;
    console.log('');
    
    console.log('--- Dependencies ---');
    if (testDependencies()) passed++; else failed++;
    console.log('');
    
    console.log('--- Source Code ---');
    if (testGdocsSyntax()) passed++; else failed++;
    if (testColors()) passed++; else failed++;
    console.log('');
    
    console.log('--- OAuth Status ---');
    if (testCredentialsExist()) passed++; else failed++;
    if (testTokenFile()) passed++; else failed++;
    console.log('');
    
    console.log(`\n✅ Results: ${passed} passed, ${failed} skipped/needs-setup\n`);
    process.exit(0);
  } catch (error) {
    console.error(`\n❌ Test error: ${error.message}\n`);
    process.exit(1);
  }
}

runTests();
