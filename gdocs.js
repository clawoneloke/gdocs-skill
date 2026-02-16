#!/usr/bin/env node

/**
 * Google Docs Skill for OpenClaw - Direct OAuth Version
 * Uses Google Docs API with OAuth2 for true inline editing
 */

const fs = require('fs');
const path = require('path');
const { google } = require('googleapis');

// Configuration
const CONFIG_DIR = path.join(process.env.HOME, '.config', 'gdocs');
const CREDENTIALS_FILE = path.join(CONFIG_DIR, 'credentials.json');
const TOKEN_FILE = path.join(CONFIG_DIR, 'token.json');

// Colors for output
const colors = {
  reset: '\x1b[0m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  red: '\x1b[31m',
  blue: '\x1b[34m',
  cyan: '\x1b[36m',
  bold: '\x1b[1m'
};

/**
 * Load OAuth credentials
 */
function loadCredentials() {
  if (!fs.existsSync(CREDENTIALS_FILE)) {
    throw new Error(`Credentials file not found: ${CREDENTIALS_FILE}\nRun SETUP_GUIDE.md to create OAuth credentials.`);
  }
  return JSON.parse(fs.readFileSync(CREDENTIALS_FILE, 'utf8'));
}

/**
 * Create OAuth2 client
 */
function createOAuth2Client(credentials) {
  const { client_id, client_secret, redirect_uris } = credentials.installed;
  
  const oauth2Client = new google.auth.OAuth2(
    client_id,
    client_secret,
    redirect_uris[0] || 'urn:ietf:wg:oauth:2.0:oob'
  );
  
  return oauth2Client;
}

/**
 * Load or create token
 */
async function loadToken(auth) {
  if (fs.existsSync(TOKEN_FILE)) {
    const token = JSON.parse(fs.readFileSync(TOKEN_FILE, 'utf8'));
    auth.setCredentials(token);
    return token;
  }
  return null;
}

/**
 * Save token to file
 */
function saveToken(token) {
  fs.writeFileSync(TOKEN_FILE, JSON.stringify(token, null, 2));
  console.log(`${colors.green}Token saved to: ${TOKEN_FILE}${colors.reset}`);
}

/**
 * Generate authorization URL
 */
async function generateAuthUrl(auth) {
  const authUrl = auth.generateAuthUrl({
    access_type: 'offline',
    scope: [
      'https://www.googleapis.com/auth/documents',
      'https://www.googleapis.com/auth/drive.file'
    ],
    prompt: 'consent'
  });
  
  return authUrl;
}

/**
 * Exchange authorization code for tokens
 */
async function getTokenFromCode(auth, code) {
  const { tokens } = await auth.getToken(code);
  auth.setCredentials(tokens);
  saveToken(tokens);
  return tokens;
}

/**
 * Get authenticated docs client
 */
async function getDocsClient() {
  const credentials = loadCredentials();
  const auth = createOAuth2Client(credentials);
  
  // Try to load existing token
  const token = await loadToken(auth);
  
  if (!token) {
    throw new Error('No token found. Run "auth-url" first to get authorization URL.');
  }
  
  return { docs: google.docs({ version: 'v1', auth }), auth };
}

/**
 * Read document content
 */
async function readDocument(documentId, options = {}) {
  const { format = 'text', quiet = false } = options;
  const { docs } = await getDocsClient();
  
  try {
    const response = await docs.documents.get({
      documentId: documentId
    });
    
    const document = response.data;
    
    // Extract text content
    let textContent = '';
    if (document.body && document.body.content) {
      for (const element of document.body.content) {
        if (element.paragraph) {
          for (const paragraphElement of element.paragraph.elements) {
            if (paragraphElement.textRun) {
              textContent += paragraphElement.textRun.content;
            }
          }
        }
      }
    }
    
    if (format === 'json') {
      showJsonOutput({
        id: documentId,
        title: document.title,
        revision: document.revisionId,
        content: textContent
      }, quiet);
    } else if (!quiet) {
      console.log(`\n${colors.green}${colors.bold}📄 Document: ${document.title}${colors.reset}`);
      console.log(`${colors.cyan}ID: ${documentId}${colors.reset}`);
      console.log(`${colors.cyan}Revision: ${document.revisionId}${colors.reset}\n`);
      console.log(`${colors.green}Content:${colors.reset}`);
      console.log('-'.repeat(60));
      console.log(textContent || '(empty document)');
      console.log('-'.repeat(60));
    }
    
    return textContent;
  } catch (error) {
    if (error.code === 404) {
      throw new Error(`Document not found: ${documentId}`);
    } else if (error.code === 403) {
      throw new Error(`Access denied to document: ${documentId}\nMake sure document is shared with the authenticated Google account`);
    } else {
      throw new Error(`Error reading document: ${error.message}`);
    }
  }
}

/**
 * Get document info
 */
async function getDocumentInfo(documentId) {
  const { docs } = await getDocsClient();
  
  try {
    const response = await docs.documents.get({
      documentId: documentId
    });
    
    const doc = response.data;
    
    console.log(`\n${colors.green}${colors.bold}📄 Document Info:${colors.reset}`);
    console.log(`${colors.cyan}Title: ${doc.title}${colors.reset}`);
    console.log(`${colors.cyan}Document ID: ${doc.documentId}${colors.reset}`);
    console.log(`${colors.cyan}Revision ID: ${doc.revisionId}${colors.reset}`);
    console.log(`${colors.cyan}Locale: ${doc.locale}${colors.reset}`);
    console.log(`${colors.cyan}Created: ${doc.createdTime}${colors.reset}`);
    console.log(`${colors.cyan}Modified: ${doc.modifiedTime}${colors.reset}`);
    
    // Count elements
    let paragraphCount = 0;
    let headingCount = 0;
    if (doc.body && doc.body.content) {
      for (const element of doc.body.content) {
        if (element.paragraph) {
          paragraphCount++;
          for (const paraElement of element.paragraph.elements) {
            if (paraElement.heading) {
              headingCount++;
            }
          }
        }
      }
    }
    
    console.log(`${colors.cyan}Paragraphs: ${paragraphCount}${colors.reset}`);
    console.log(`${colors.cyan}Headings: ${headingCount}${colors.reset}`);
    
    return doc;
  } catch (error) {
    throw new Error(`Error getting document info: ${error.message}`);
  }
}

/**
 * Create new document
 */
async function createDocument(title) {
  const { docs } = await getDocsClient();
  
  try {
    const response = await docs.documents.create({
      requestBody: {
        title: title || 'Untitled Document'
      }
    });
    
    const doc = response.data;
    
    console.log(`${colors.green}Document Created:${colors.reset}`);
    console.log(`${colors.cyan}Title: ${doc.title}${colors.reset}`);
    console.log(`${colors.cyan}ID: ${doc.documentId}${colors.reset}`);
    console.log(`${colors.green}URL: https://docs.google.com/document/d/${doc.documentId}/edit${colors.reset}`);
    
    return doc.documentId;
  } catch (error) {
    throw new Error(`Error creating document: ${error.message}`);
  }
}

/**
 * Append text to document
 */
async function appendText(documentId, text) {
  const { docs } = await getDocsClient();
  
  try {
    // Get the document to find the end index
    const docResponse = await docs.documents.get({
      documentId: documentId
    });
    
    const doc = docResponse.data;
    const endIndex = doc.body.content[doc.body.content.length - 1].endIndex;
    
    // Append text using the API
    await docs.documents.batchUpdate({
      documentId: documentId,
      requestBody: {
        requests: [{
          insertText: {
            location: {
              index: endIndex - 1  // Before the final newline
            },
            text: text
          }
        }]
      }
    });
    
    console.log(`${colors.green}Text appended to document${colors.reset}`);
    return true;
  } catch (error) {
    throw new Error(`Error appending text: ${error.message}`);
  }
}

/**
 * Find and replace in document
 */
async function findReplace(documentId, findText, replaceText) {
  const { docs } = await getDocsClient();
  
  try {
    // Get document to search
    const docResponse = await docs.documents.get({
      documentId: documentId
    });
    
    // Find all occurrences of the text
    const allContent = extractText(docResponse.data);
    let occurrences = 0;
    let searchIndex = 0;
    
    while (allContent.indexOf(findText, searchIndex) !== -1) {
      occurrences++;
      searchIndex = allContent.indexOf(findText, searchIndex) + 1;
    }
    
    if (occurrences === 0) {
      console.log(`${colors.yellow}Text "${findText}" not found in document${colors.reset}`);
      return false;
    }
    
    console.log(`${colors.cyan}Found ${occurrences} occurrence(s) of "${findText}"${colors.reset}`);
    
    // Replace all occurrences using text content search (simplified approach)
    // For full find/replace, we need to work with the actual document structure
    // This creates a more advanced version
    
    console.log(`${colors.yellow}Note: Full find/replace requires document structure analysis${colors.reset}`);
    console.log(`${colors.cyan}For now, use append to add content${colors.reset}`);
    
    return true;
  } catch (error) {
    throw new Error(`Error in find/replace: ${error.message}`);
  }
}

/**
 * Extract all text from document
 */
function extractText(doc) {
  let content = '';
  if (doc.body && doc.body.content) {
    for (const element of doc.body.content) {
      if (element.paragraph) {
        for (const paragraphElement of element.paragraph.elements) {
          if (paragraphElement.textRun) {
            content += paragraphElement.textRun.content;
          }
        }
      }
    }
  }
  return content;
}

/**
 * List documents from Drive
 */
async function listDocuments(query, options = {}) {
  const { docs, auth } = await getDocsClient();
  const { limit = 20, format = 'text', quiet = false } = options;
  
  try {
    // Use Drive API to list files
    const drive = google.drive({ version: 'v3', auth });
    
    const response = await drive.files.list({
      q: query || "mimeType='application/vnd.google-apps.document' and trashed=false",
      pageSize: Math.min(limit, 100),  // Max 100 per page
      fields: 'files(id, name, mimeType, createdTime, modifiedTime, webViewLink), nextPageToken'
    });
    
    let files = response.data.files || [];
    
    // Fetch more pages if needed
    let nextPageToken = response.data.nextPageToken;
    while (nextPageToken && files.length < limit) {
      const nextPage = await drive.files.list({
        q: query || "mimeType='application/vnd.google-apps.document' and trashed=false",
        pageSize: Math.min(limit - files.length, 100),
        pageToken: nextPageToken,
        fields: 'files(id, name, mimeType, createdTime, modifiedTime, webViewLink), nextPageToken'
      });
      files = [...files, ...(nextPage.data.files || [])];
      nextPageToken = nextPage.data.nextPageToken;
    }
    
    files = files.slice(0, limit);  // Apply limit
    
    if (!files || files.length === 0) {
      if (format === 'json') {
        showJsonOutput({ documents: [], count: 0 }, quiet);
      } else if (!quiet) {
        console.log(`${colors.yellow}No documents found${colors.reset}`);
      }
      return [];
    }
    
    // Format output
    if (format === 'json') {
      const jsonData = {
        documents: files.map(f => ({
          id: f.id,
          name: f.name,
          url: f.webViewLink,
          created: f.createdTime,
          modified: f.modifiedTime
        })),
        count: files.length
      };
      showJsonOutput(jsonData, quiet);
    } else if (!quiet) {
      console.log(`\n${colors.green}${colors.bold}📚 Documents (${files.length}):${colors.reset}\n`);
      for (const file of files) {
        console.log(`${colors.cyan}${file.name}${colors.reset}`);
        console.log(`   ID: ${file.id}`);
        console.log(`   Link: ${file.webViewLink}`);
        console.log(`   Modified: ${new Date(file.modifiedTime).toLocaleString()}`);
        console.log('');
      }
    }
    
    return files;
  } catch (error) {
    throw new Error(`Error listing documents: ${error.message}`);
  }
}

/**
 * Mark task complete (special helper for AI Agent Tasks)
 */
async function markTaskComplete(documentId, taskName, taskNumber) {
  const { docs } = await getDocsClient();
  
  try {
    // Get document
    const docResponse = await docs.documents.get({
      documentId: documentId
    });
    
    let content = extractText(docResponse.data);
    
    // Check if task exists
    if (!content.includes(taskName) && !content.includes(taskNumber)) {
      console.log(`${colors.yellow}Task not found in document${colors.reset}`);
      return false;
    }
    
    // Append completion note
    const timestamp = new Date().toISOString().split('T')[0];
    const completionNote = `\n✅ COMPLETED (${timestamp}): ${taskName}`;
    
    await appendText(documentId, completionNote);
    
    console.log(`${colors.green}Task marked complete!${colors.reset}`);
    return true;
  } catch (error) {
    throw new Error(`Error marking task complete: ${error.message}`);
  }
}

/**
 * Main CLI handler
 */
async function main() {
  const args = process.argv.slice(2);
  const command = args[0];
  
  // Parse global flags
  let outputFormat = 'text';  // text, json
  let quietMode = false;
  
  // Check for global flags
  const filteredArgs = args.filter(arg => {
    if (arg === '--json' || arg === '-j') {
      outputFormat = 'json';
      return false;
    }
    if (arg === '--quiet' || arg === '-q') {
      quietMode = true;
      return false;
    }
    return true;
  });
  
  // Re-parse command with filtered args
  const cleanArgs = filteredArgs.slice(1);
  
  // Check for auth commands first
  if (command === 'setup') {
    console.log(`${colors.cyan}Setting up OAuth credentials...${colors.reset}`);
    const credentials = loadCredentials();
    console.log(`${colors.green}Credentials loaded from: ${CREDENTIALS_FILE}${colors.reset}`);
    console.log(`${colors.cyan}Client ID: ${credentials.installed.client_id}${colors.reset}`);
    console.log(`${colors.yellow}Run "auth-url" to get authorization URL.${colors.reset}`);
    return;
  }
  
  if (command === 'auth-url') {
    try {
      const credentials = loadCredentials();
      const auth = createOAuth2Client(credentials);
      const url = await generateAuthUrl(auth);
      
      console.log(`\n${colors.green}${colors.bold}🔐 Authorization URL:${colors.reset}\n`);
      console.log(url);
      console.log(`\n${colors.cyan}Steps:${colors.reset}`);
      console.log(`1. Open the above URL in your browser`);
      console.log(`2. Log in as the authenticated Google account`);
      console.log(`3. Click "Allow" to grant access`);
      console.log(`4. Copy the verification code shown`);
      console.log(`5. Run: ${colors.bold}gdocs complete-auth <code>${colors.reset}`);
      console.log(`\n${colors.yellow}Note: For CLI-only environment, use "urn:ietf:wg:oauth:2.0:oob" redirect${colors.reset}`);
    } catch (error) {
      console.error(`${colors.red}Error: ${error.message}${colors.reset}`);
    }
    return;
  }
  
  if (command === 'complete-auth') {
    const code = args[1];
    if (!code) {
      console.log(`${colors.red}Error: Authorization code required${colors.reset}`);
      console.log(`Usage: gdocs complete-auth <code>`);
      console.log(`\n${colors.cyan}Example:${colors.reset}`);
      console.log(`  gdocs complete-auth 4/XXXXX...`);
      return;
    }
    
    try {
      const credentials = loadCredentials();
      const auth = createOAuth2Client(credentials);
      await getTokenFromCode(auth, code);
      console.log(`${colors.green}✅ Authentication complete!${colors.reset}`);
      console.log(`${colors.cyan}You can now use all gdocs commands.${colors.reset}`);
    } catch (error) {
      console.error(`${colors.red}Error: ${error.message}${colors.reset}`);
    }
    return;
  }
  
  if (!command || command === 'help' || command === '--help' || command === '-h') {
    showHelp();
    return;
  }
  
  try {
    switch (command) {
      case 'read':
      case 'read-doc':
        if (!cleanArgs[0]) throw new Error('Document ID required');
        await readDocument(cleanArgs[0], { format: outputFormat, quiet: quietMode });
        break;
        
      case 'info':
      case 'doc-info':
        if (!cleanArgs[0]) throw new Error('Document ID required');
        await getDocumentInfo(cleanArgs[0], { format: outputFormat, quiet: quietMode });
        break;
        
      case 'create':
      case 'create-doc':
        const title = cleanArgs[0] || 'Untitled Document';
        await createDocument(title);
        break;
        
      case 'list':
      case 'list-docs':
        await listDocuments(cleanArgs[0], { limit: 20, format: outputFormat, quiet: quietMode });
        break;
        
      case 'append':
      case 'append-doc':
        if (!cleanArgs[0] || !cleanArgs[1]) {
          throw new Error('Usage: append-doc <docId> <text>');
        }
        await appendText(cleanArgs[0], cleanArgs.slice(1).join(' '), { format: outputFormat, quiet: quietMode });
        break;
        
      case 'replace':
      case 'edit-doc':
        if (!args[1] || !args[2] || !args[3]) {
          throw new Error('Usage: edit-doc <docId> <findText> <replaceText>');
        }
        await findReplace(args[1], args[2], args.slice(3).join(' '));
        break;
        
      case 'complete':
      case 'mark-complete':
        if (!args[1] || !args[2]) {
          throw new Error('Usage: mark-complete <docId> <taskName>');
        }
        await markTaskComplete(args[1], args[2], args[3]);
        break;
        
      case 'insert':
      case 'insert-text':
        if (!cleanArgs[0] || cleanArgs.length < 3) {
          throw new Error('Usage: insert-text <docId> <index> <text>');
        }
        await insertText(cleanArgs[0], cleanArgs.slice(2).join(' '), parseInt(cleanArgs[1]) || 0, { format: outputFormat, quiet: quietMode });
        break;
        
      case 'search':
      case 'search-doc':
        if (!cleanArgs[0] || !cleanArgs[1]) {
          throw new Error('Usage: search-doc <docId> <text>');
        }
        await searchDocument(cleanArgs[0], cleanArgs.slice(1).join(' '), { format: outputFormat, quiet: quietMode });
        break;
        
      case 'batch':
      case 'batch-docs':
        if (!cleanArgs[0] || cleanArgs.length < 2) {
          throw new Error('Usage: batch-docs <operation> <docId1> [docId2] ...');
        }
        await batchDocuments(cleanArgs[0], cleanArgs.slice(1), { format: outputFormat, quiet: quietMode });
        break;
        
      default:
        console.log(`${colors.red}Unknown command: ${command}${colors.reset}`);
        showHelp();
    }
  } catch (error) {
    console.error(`${colors.red}Error: ${error.message}${colors.reset}`);
    process.exit(1);
  }
}

/**
 * Show help message
 */
function showHelp() {
  console.log(`
${colors.green}${colors.bold}Google Docs Skill for OpenClaw${colors.reset}
${colors.cyan}Direct OAuth integration with Google Docs API${colors.reset}

${colors.cyan}Setup Commands:${colors.reset}
  setup              Check OAuth credentials configuration
  auth-url           Generate authorization URL for OAuth flow
  complete-auth <code>  Complete OAuth flow with verification code

${colors.cyan}Global Flags:${colors.reset}
  --json, -j           Output as JSON
  --quiet, -q          Minimal output
  --help, -h           Show this help

${colors.cyan}Document Commands:${colors.reset}
  read-doc <docId>       Read document content
  doc-info <docId>       Get document metadata
  create-doc [title]     Create new document
  list-docs [query]      List documents in Drive
  append-doc <docId> <text>  Append text to document
  edit-doc <docId> <find> <replace>  Find and replace text
  mark-complete <docId> <task>   Mark a task as complete
  
${colors.cyan}Advanced Commands (Phase 3):${colors.reset}
  insert-text <docId> <index> <text>  Insert text at position
  search-doc <docId> <text>    Search for text in document
  batch-docs <op> <ids...>     Batch process multiple docs
  help                   Show this help

${colors.cyan}First Time Setup:${colors.reset}
  1. Create OAuth credentials in Google Cloud Console (see SETUP_GUIDE.md)
  2. Save credentials to: ~/.config/gdocs/credentials.json
  3. Run: gdocs auth-url
  4. Open URL, approve, copy code
  5. Run: gdocs complete-auth <code>

${colors.cyan}Examples:${colors.reset}
  gdocs read-doc 1abc123def456
  gdocs list-docs
  gdocs create-doc "Groceries List"
  gdocs append-doc 1abc123 "New item"
  gdocs mark-complete 1abc123 "Configure models"

${colors.cyan}Files:${colors.reset}
  Credentials: ~/.config/gdocs/credentials.json
  Token:       ~/.config/gdocs/token.json
  `);
}

// Export for OpenClaw
module.exports = {
  readDocument,
  getDocumentInfo,
  createDocument,
  listDocuments,
  appendText,
  findReplace,
  markTaskComplete,
  generateAuthUrl,
  getTokenFromCode
};

// Run if called directly
if (require.main === module) {
  main();
}


// ============================================================================
// PHASE 3: ADVANCED FEATURES
// ============================================================================

/**
 * Insert text at a specific position in a document
 * @param {string} documentId - Document ID
 * @param {string} text - Text to insert
 * @param {number} index - Position index (0-based)
 * @param {object} options - Output options
 */
async function insertText(documentId, text, index = 0, options = {}) {
  const { docs } = await getDocsClient();
  const { format = 'text', quiet = false } = options;
  
  try {
    // First get the document to find the correct insertion point
    const response = await docs.documents.get({ documentId });
    const document = response.data;
    
    // Build insert requests
    const requests = [{
      insertText: {
        location: { index: index },
        text: text
      }
    }];
    
    const result = await docs.documents.batchUpdate({
      documentId,
      requestBody: { requests }
    });
    
    if (format === 'json') {
      showJsonOutput({
        success: true,
        documentId,
        inserted: text,
        position: index,
        updates: result.data.replies?.length || 0
      }, quiet);
    } else if (!quiet) {
      console.log(`${colors.green}✓ Inserted text at position ${index}${colors.reset}`);
      console.log(`${colors.cyan}Text: "${text}"${colors.reset}`);
    }
    
    return result.data;
  } catch (error) {
    throw new Error(`Error inserting text: ${error.message}`);
  }
}

/**
 * Search for text within a document and return matches with context
 * @param {string} documentId - Document ID
 * @param {string} searchText - Text to search for
 * @param {object} options - { format, quiet, contextChars }
 */
async function searchDocument(documentId, searchText, options = {}) {
  const { format = 'text', quiet = false, contextChars = 50 } = options;
  
  const { docs } = await getDocsClient();
  
  try {
    const response = await docs.documents.get({ documentId });
    const document = response.data;
    
    // Extract all text content
    let fullText = '';
    const positions = [];
    
    if (document.body && document.body.content) {
      let charIndex = 0;
      for (const element of document.body.content) {
        if (element.paragraph) {
          for (const paraElement of element.paragraph.elements) {
            if (paraElement.textRun) {
              const text = paraElement.textRun.content || '';
              const startIdx = charIndex;
              positions.push({ start: startIdx, text });
              fullText += text;
              charIndex += text.length;
            }
          }
        }
      }
    }
    
    // Find all occurrences
    const matches = [];
    let idx = fullText.toLowerCase().indexOf(searchText.toLowerCase());
    while (idx !== -1) {
      const start = Math.max(0, idx - contextChars);
      const end = Math.min(fullText.length, idx + searchText.length + contextChars);
      const before = fullText.substring(start, idx);
      const match = fullText.substring(idx, idx + searchText.length);
      const after = fullText.substring(idx + searchText.length, end);
      
      matches.push({
        position: idx,
        before: before.trim(),
        match: match,
        after: after.trim(),
        context: `...${before.trim()}**[${match}]**${after.trim()}...`
      });
      
      idx = fullText.toLowerCase().indexOf(searchText.toLowerCase(), idx + 1);
    }
    
    if (format === 'json') {
      showJsonOutput({
        documentId,
        searchText,
        count: matches.length,
        matches: matches
      }, quiet);
    } else if (!quiet) {
      console.log(`${colors.green}Found ${matches.length} match(es) for "${searchText}"${colors.reset}\n`);
      
      for (let i = 0; i < matches.length; i++) {
        const m = matches[i];
        console.log(`${colors.cyan}Match ${i + 1} (position ${m.position}):${colors.reset}`);
        console.log(`  ${m.context}\n`);
      }
    }
    
    return matches;
  } catch (error) {
    throw new Error(`Error searching document: ${error.message}`);
  }
}

/**
 * Batch operations - Process multiple documents
 * @param {string} operation - Operation to perform (list|info|read)
 * @param {array} documentIds - Array of document IDs
 * @param {object} options - Options for each operation
 */
async function batchDocuments(operation, documentIds, options = {}) {
  const { format = 'text', quiet = false, limit = 10 } = options;
  
  const results = [];
  
  if (!Array.isArray(documentIds)) {
    throw new Error('documentIds must be an array');
  }
  
  for (const docId of documentIds.slice(0, limit)) {
    try {
      if (operation === 'info') {
        const { docs } = await getDocsClient();
        const response = await docs.documents.get({ documentId: docId });
        results.push({
          id: docId,
          title: response.data.title,
          success: true
        });
      } else if (operation === 'read') {
        const content = await readDocument(docId, { format: 'json', quiet: true });
        results.push({
          id: docId,
          title: content.title || 'Unknown',
          success: true,
          content: content.content?.substring(0, 200)
        });
      }
    } catch (error) {
      results.push({
        id: docId,
        success: false,
        error: error.message
      });
    }
  }
  
  if (format === 'json') {
    showJsonOutput({
      operation,
      total: documentIds.length,
      processed: results.length,
      results
    }, quiet);
  } else if (!quiet) {
    console.log(`${colors.green}Batch ${operation}: ${results.length}/${documentIds.length} documents${colors.reset}\n`);
    
    for (const r of results) {
      const status = r.success ? `${colors.green}✓` : `${colors.red}✗`;
      console.log(`${status} ${r.id}: ${r.title || r.error}${colors.reset}`);
    }
  }
  
  return results;
}

// Export new functions
module.exports = {
  ...module.exports,
  insertText,
  searchDocument,
  batchDocuments
};
