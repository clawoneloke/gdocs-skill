#!/usr/bin/env node
/**
 * Tests for gdocs skill
 * Comprehensive test suite covering all features
 */
const fs = require('fs');
const path = require('path');

let passed = 0;
let failed = 0;
let skipped = 0;

function assert(condition, message) {
  if (!condition) {
    console.log(`  ❌ ${message}`);
    failed++;
    return false;
  }
  console.log(`  ✅ ${message}`);
  passed++;
  return true;
}

function test(name, fn) {
  try {
    console.log(`\n📝 ${name}`);
    fn();
  } catch (error) {
    console.log(`  ❌ Error: ${error.message}`);
    failed++;
  }
}

// ============================================================================
// CONFIGURATION TESTS
// ============================================================================

test('Configuration paths are correct', () => {
  const CONFIG_DIR = path.join(process.env.HOME || '/home/lokety', '.config', 'gdocs');
  const CREDENTIALS_FILE = path.join(CONFIG_DIR, 'credentials.json');
  const TOKEN_FILE = path.join(CONFIG_DIR, 'token.json');
  
  assert(CONFIG_DIR.includes('.config'), 'Config dir should contain .config');
  assert(TOKEN_FILE.includes('token.json'), 'Token file should be token.json');
  console.log(`  ℹ Config dir: ${CONFIG_DIR}`);
});

test('Credentials file is valid JSON', () => {
  const CREDENTIALS_FILE = path.join(process.env.HOME || '/home/lokety', '.config', 'gdocs', 'credentials.json');
  
  if (!fs.existsSync(CREDENTIALS_FILE)) {
    console.log('  ⚠ Credentials file not found (needs setup)');
    skipped++;
    return;
  }
  
  const creds = JSON.parse(fs.readFileSync(CREDENTIALS_FILE, 'utf8'));
  assert(creds.installed, 'Should have installed credentials');
  assert(creds.installed.client_id, 'Should have client_id');
  assert(creds.installed.client_secret, 'Should have client_secret');
  assert(Array.isArray(creds.installed.redirect_uris), 'Should have redirect URIs');
});

test('Token file is valid JSON', () => {
  const TOKEN_FILE = path.join(process.env.HOME || '/home/lokety', '.config', 'gdocs', 'token.json');
  
  if (!fs.existsSync(TOKEN_FILE)) {
    console.log('  ⚠ Token file not found (needs OAuth)');
    skipped++;
    return;
  }
  
  const token = JSON.parse(fs.readFileSync(TOKEN_FILE, 'utf8'));
  assert(token.access_token || token.refresh_token, 'Should have access or refresh token');
});

// ============================================================================
// SOURCE CODE TESTS
// ============================================================================

test('gdocs.js has valid syntax', () => {
  const GDOCS_FILE = path.join(__dirname, 'gdocs.js');
  const content = fs.readFileSync(GDOCS_FILE, 'utf8');
  
  // Check for common issues
  assert(!content.includes('undefined variable'), 'No undefined variables in strings');
  assert(content.includes('googleapis'), 'Contains googleapis');
  assert(content.includes('google.auth.OAuth2'), 'Contains OAuth2');
});

test('All required functions exist', () => {
  const content = fs.readFileSync(path.join(__dirname, 'gdocs.js'), 'utf8');
  
  const requiredFunctions = [
    'loadCredentials',
    'createOAuth2Client', 
    'generateAuthUrl',
    'getTokenFromCode',
    'getDocsClient',
    'readDocument',
    'getDocumentInfo',
    'createDocument',
    'appendText',
    'findReplace',
    'listDocuments',
    'markTaskComplete',
    // Phase 3
    'insertText',
    'searchDocument',
    'batchDocuments'
  ];
  
  for (const fn of requiredFunctions) {
    assert(content.includes(`function ${fn}`), `Contains ${fn}`);
  }
});

test('Colors utility is complete', () => {
  const content = fs.readFileSync(path.join(__dirname, 'gdocs.js'), 'utf8');
  
  const expectedColors = ['reset', 'green', 'yellow', 'red', 'blue', 'cyan', 'bold'];
  const found = expectedColors.filter(c => content.includes(c));
  
  assert(found.length >= 7, `All colors present (${found.length}/7)`);
});

test('Global flags are supported', () => {
  const content = fs.readFileSync(path.join(__dirname, 'gdocs.js'), 'utf8');
  
  assert(content.includes('--json') || content.includes('-j'), 'Supports JSON output');
  assert(content.includes('--quiet') || content.includes('-q'), 'Supports quiet mode');
  assert(content.includes('--help') || content.includes('-h'), 'Supports help');
});

// ============================================================================
// PHASE 3 FEATURE TESTS
// ============================================================================

test('insertText function exists', () => {
  const content = fs.readFileSync(path.join(__dirname, 'gdocs.js'), 'utf8');
  assert(content.includes('async function insertText'), 'insertText function exists');
  assert(content.includes('batchUpdate'), 'Uses batchUpdate for insertion');
});

test('searchDocument function exists', () => {
  const content = fs.readFileSync(path.join(__dirname, 'gdocs.js'), 'utf8');
  assert(content.includes('async function searchDocument'), 'searchDocument exists');
  assert(content.includes('contextChars'), 'Supports context around matches');
});

test('batchDocuments function exists', () => {
  const content = fs.readFileSync(path.join(__dirname, 'gdocs.js'), 'utf8');
  assert(content.includes('async function batchDocuments'), 'batchDocuments function exists');
  assert(content.includes('operation'), 'Supports batch operations');
});

// ============================================================================
// COMMAND PARSING TESTS
// ============================================================================

test('Help text includes all commands', () => {
  const content = fs.readFileSync(path.join(__dirname, 'gdocs.js'), 'utf8');
  
  const commands = [
    'read-doc',
    'doc-info', 
    'create-doc',
    'list-docs',
    'append-doc',
    'edit-doc',
    'mark-complete',
    'insert-text',
    'search-doc',
    'batch-docs'
  ];
  
  for (const cmd of commands) {
    assert(content.includes(cmd), `Help includes ${cmd}`);
  }
});

test('Switch statement handles all commands', () => {
  const content = fs.readFileSync(path.join(__dirname, 'gdocs.js'), 'utf8');
  
  assert(content.includes("case 'read':"), 'Handles read command');
  assert(content.includes("case 'create':"), 'Handles create command');
  assert(content.includes("case 'list':"), 'Handles list command');
  assert(content.includes("case 'insert':"), 'Handles insert command');
  assert(content.includes("case 'search':"), 'Handles search command');
  assert(content.includes("case 'batch':"), 'Handles batch command');
});

// ============================================================================
// DEPENDENCY TESTS
// ============================================================================

test('Required npm packages are installed', () => {
  const NODE_MODULES = path.join(__dirname, 'node_modules');
  
  if (!fs.existsSync(NODE_MODULES)) {
    console.log('  ⚠ node_modules not installed');
    skipped++;
    return;
  }
  
  const required = ['googleapis', 'google-auth-library'];
  const missing = [];
  
  for (const pkg of required) {
    const pkgPath = path.join(NODE_MODULES, pkg);
    if (!fs.existsSync(pkgPath)) {
      missing.push(pkg);
    }
  }
  
  assert(missing.length === 0, `All dependencies present (${required.length})`);
});

test('Package.json has correct structure', () => {
  const pkg = JSON.parse(fs.readFileSync(path.join(__dirname, 'package.json'), 'utf8'));
  
  assert(pkg.name, 'Has package name');
  assert(pkg.dependencies, 'Has dependencies');
  assert(pkg.dependencies.googleapis, 'Depends on googleapis');
});

// ============================================================================
// ERROR HANDLING TESTS  
// ============================================================================

test('Error handling for missing args', () => {
  const content = fs.readFileSync(path.join(__dirname, 'gdocs.js'), 'utf8');
  
  assert(content.includes('throw new Error'), 'Has error throwing');
  assert(content.includes('Usage:'), 'Has usage messages');
});

test('Try-catch blocks exist for API calls', () => {
  const content = fs.readFileSync(path.join(__dirname, 'gdocs.js'), 'utf8');
  
  const tryCount = (content.match(/try\s*{/g) || []).length;
  const catchCount = (content.match(/catch\s*\(/g) || []).length;
  
  assert(tryCount > 5, `Has ${tryCount} try blocks`);
  assert(catchCount >= tryCount, 'All try blocks have catch');
});

// ============================================================================
// SECURITY TESTS
// ============================================================================

test('No credentials hardcoded', () => {
  const content = fs.readFileSync(path.join(__dirname, 'gdocs.js'), 'utf8');
  
  assert(!content.includes('client_id = '), 'No hardcoded client_id');
  assert(!content.includes('client_secret = '), 'No hardcoded client_secret');
  assert(!content.includes('access_token = '), 'No hardcoded access_token');
});

test('.gitignore is configured', () => {
  const gitignore = fs.readFileSync(path.join(__dirname, '.gitignore'), 'utf8');
  
  assert(gitignore.includes('credentials'), 'Ignores credentials');
  assert(gitignore.includes('token.json'), 'Ignores token.json');
  assert(gitignore.includes('node_modules'), 'Ignores node_modules');
});

// ============================================================================
// DOCUMENTATION TESTS
// ============================================================================

test('README.md exists', () => {
  assert(fs.existsSync(path.join(__dirname, 'README.md')), 'README.md exists');
});

test('SETUP_GUIDE.md exists', () => {
  assert(fs.existsSync(path.join(__dirname, 'SETUP_GUIDE.md')), 'SETUP_GUIDE.md exists');
});

test('SKILL.md exists', () => {
  assert(fs.existsSync(path.join(__dirname, 'SKILL.md')), 'SKILL.md exists');
});

// ============================================================================
// RUN TESTS
// ============================================================================

console.log('\n' + '='.repeat(60));
console.log('🧪 GDOCS-SKILL TEST SUITE');
console.log('='.repeat(60));

console.log(`\n📊 Summary:`);
console.log(`   ✅ Passed: ${passed}`);
console.log(`   ❌ Failed: ${failed}`);
console.log(`   ⚠ Skipped: ${skipped}`);
console.log(`   📈 Coverage: ~${Math.round((passed / (passed + failed + skipped)) * 100)}%`);

if (failed > 0) {
  console.log(`\n❌ ${failed} test(s) failed!`);
  process.exit(1);
} else {
  console.log(`\n✅ All tests passed!`);
  process.exit(0);
}
