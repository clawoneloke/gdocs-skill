# Google Docs Skill Quick Start

Get Google Docs working in 5 minutes.

## Prerequisites

- Node.js 18+
- Google account

## Setup

```bash
cd ~/.openclaw/workspace/skills/gdocs
npm install
```

### Get Google OAuth Credentials

1. Go to https://console.cloud.google.com/apis/credentials
2. Create OAuth 2.0 Client ID
3. Desktop app (not web)
4. Download JSON
5. Save to `~/.config/gdocs/credentials.json`

### Authenticate

```bash
node gdocs.js auth-url
# Opens Google login in browser

node gdocs.js complete-auth <code>
# Paste the code from browser
```

## Usage

```bash
# List your docs
node gdocs.js list-docs

# Read a doc
node gdocs.js read-doc <doc-id>

# Create new doc
node gdocs.js create-doc "My New Doc"

# Get doc info
node gdocs.js doc-info <doc-id>

# Download doc
node gdocs.js download <doc-id> [path]
```

## Run Tests

```bash
node test-gdocs.js
```

## Common Issues

| Error | Fix |
|-------|-----|
| "Credentials not found" | Set up OAuth in Google Cloud Console |
| "Token expired" | Run `complete-auth` again |
| "Permission denied" | Check doc sharing settings |

## Files

```
gdocs/
├── gdocs.js         # Main skill
├── test-gdocs.js    # Tests
├── README.md        # Full docs
├── SETUP_GUIDE.md   # Detailed setup
└── SKILL.md         # OpenClaw skill
```
