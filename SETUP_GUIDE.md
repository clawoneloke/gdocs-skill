# Google Docs OAuth Setup Guide (CLI-Only Environment)

**IMPORTANT**: Use **your-google-account@gmail.com** for all OAuth setup steps!

## Overview

To enable true inline editing of Google Docs in a CLI-only Ubuntu environment, we'll use Google's **OAuth 2.0 with Device Code Flow** - designed for headless/CLI applications.

## Step 1: Access Google Cloud Console

1. Go to: **https://console.cloud.google.com/**
2. **Sign in with: your-google-account@gmail.com**
3. Create a **new project**:
   - Click "Select Project" dropdown at top
   - Click "New Project"
   - Name: `OpenClaw Docs`
   - Click "Create"

## Step 2: Enable Google Docs API

1. In the left menu, go to **APIs & Services** → **Library**
2. Search for "**Google Docs API**"
3. Click on "**Google Docs API**"
4. Click "**Enable**"

## Step 3: Configure OAuth Consent Screen

1. Go to **APIs & Services** → **OAuth consent screen**
2. Choose "**External**" (for personal use)
3. Fill in required fields:
   - **App name**: `OpenClaw Docs`
   - **User support email**: `your-google-account@gmail.com`
   - **Email addresses**: Add `your-google-account@gmail.com`
4. Click "**Save and Continue**"
5. Add test user: `your-google-account@gmail.com`
6. Click "**Save and Continue**"

## Step 4: Create OAuth 2.0 Credentials

1. Go to **APIs & Services** → **Credentials**
2. Click "**+ Create Credentials**" → "**OAuth client ID**"
3. Configure:
   - **Application type**: "**Desktop app**"
   - **Name**: `OpenClaw Docs Desktop`
4. Click "**Create**"
5. **Copy and save**:
   - **Client ID**
   - **Client Secret**
6. Click "**OK**"

## Step 5: Download Credentials

1. On the Credentials page, find your OAuth 2.0 Client ID
2. Click the download icon (⬇) next to it
3. Save as: `gdocs_credentials.json`

## Step 6: Configure Redirect URIs

**Important for CLI-only environment!**

After creating credentials, you need to add the device code redirect URIs:

1. Go to **APIs & Services** → **Credentials**
2. Click on your OAuth 2.0 Client ID ("OpenClaw Docs Desktop")
3. Scroll to "**Authorized redirect URIs**"
4. Add these URIs:
   ```
   http://localhost:8080/callback
   urn:ietf:wg:oauth:2.0:oob
   urn:ietf:wg:oauth:2.0:oob:auto
   ```
5. Click "**Save**"

## Step 7: Create Credentials File

Save the credentials to:
```
~/.config/gdocs/credentials.json
```

**Manual format with Device Code Flow support:**

```json
{
  "installed": {
    "client_id": "YOUR_CLIENT_ID.apps.googleusercontent.com",
    "project_id": "your-project-id",
    "auth_uri": "https://accounts.google.com/o/oauth2/auth",
    "token_uri": "https://oauth2.googleapis.com/token",
    "auth_provider_x509_cert_url": "https://www.googleapis.com/oauth2/v1/certs",
    "client_secret": "YOUR_CLIENT_SECRET",
    "redirect_uris": [
      "http://localhost:8080/callback",
      "urn:ietf:wg:oauth:2.0:oob",
      "urn:ietf:wg:oauth:2.0:oob:auto"
    ]
  }
}
```

**Replace:**
- `YOUR_CLIENT_ID` with your actual Client ID
- `YOUR_CLIENT_SECRET` with your actual Client Secret
- `your-project-id` with your project ID

## Step 8: Complete OAuth Flow (CLI Commands)

Now you're ready to complete the OAuth setup using the CLI!

### 8a. Check Credentials

```bash
cd ~/.openclaw/skills/gdocs && node gdocs.js setup
```

You should see:
```
Credentials loaded from: /home/lokety/.config/gdocs/credentials.json
Client ID: YOUR_CLIENT_ID.apps.googleusercontent.com
Run "auth-url" to get authorization URL.
```

### 8b. Generate Authorization URL

```bash
cd ~/.openclaw/skills/gdocs && node gdocs.js auth-url
```

**Output:**
```
🔐 Authorization URL:

https://accounts.google.com/o/oauth2/v2/auth?client_id=YOUR_CLIENT_ID&redirect_uri=urn%3Aietf%3Awg%3Aoauth%3A2.0%3Aoob&response_type=code&scope=https%3A%2F%2Fwww.googleapis.com%2Fauth%2Fdocuments&access_type=offline

Steps:
1. Open the above URL in your browser
2. Log in as your-google-account@gmail.com
3. Click "Allow" to grant access
4. Copy the verification code shown
5. Run: gdocs complete-auth <code>
```

### 8c. Complete Authentication

1. **Open the URL** on your phone/desktop browser
2. **Log in as your-google-account@gmail.com**
3. **Click "Allow"** to grant access
4. **Copy the verification code** (it looks like `4/XXXX...`)
5. **Run:**
   ```bash
   cd ~/.openclaw/skills/gdocs && node gdocs.js complete-auth 4/XXXX...
   ```

**Expected output:**
```
✅ Authentication complete!
You can now use all gdocs commands.
```

## Step 9: Test the Integration

Test with a simple command:

```bash
cd ~/.openclaw/skills/gdocs && node gdocs.js read-doc 10pZY3iPEBy2l_19mYmvu6L1tb72EJbmKvYaGI5FpnjE
```

Or list all your documents:

```bash
cd ~/.openclaw/skills/gdocs && node gdocs.js list-docs
```

## Files Created

After setup, you should have:
- `~/.config/gdocs/credentials.json` - OAuth client credentials
- `~/.config/gdocs/token.json` - Access/refresh tokens (auto-created)

## Troubleshooting CLI OAuth

### If device code flow doesn't work:

**Option A: Use manual code entry**
1. Change redirect URI to just `urn:ietf:wg:oauth:2.0:oob` (without `:auto`)
2. After clicking Allow, you'll get a verification code
3. Copy that code and paste into Ubuntu CLI

**Option B: Copy tokens from GUI machine**
1. Set up OAuth on a machine with browser (browser flow works normally)
2. Copy `~/.config/gdocs/token.json` to Ubuntu
3. Tokens will refresh automatically

### Error: "access_denied"
- Check that you added your-google-account@gmail.com as a test user
- Go to OAuth consent screen → Test users → Add your-google-account@gmail.com

### Error: "invalid_client"
- Verify Client ID and Client Secret are correct
- Ensure redirect URIs are saved in Google Cloud Console

### Error: "No token found"
- Run `gdocs auth-url` first to get authorization URL
- Complete with `gdocs complete-auth <code>`

## Command Reference

| Command | Description |
|---------|-------------|
| `gdocs setup` | Check OAuth credentials |
| `gdocs auth-url` | Generate authorization URL |
| `gdocs complete-auth <code>` | Complete OAuth flow |
| `gdocs read-doc <id>` | Read document content |
| `gdocs doc-info <id>` | Get document metadata |
| `gdocs create-doc [title]` | Create new document |
| `gdocs list-docs [query]` | List documents |
| `gdocs append-doc <id> <text>` | Append text |
| `gdocs edit-doc <id> <find> <replace>` | Find and replace |
| `gdocs mark-complete <id> <task>` | Mark task complete |

## Important Notes

✅ **Use your-google-account@gmail.com** for all Google Cloud steps
✅ **Enable Google Docs API** (not just Drive)
✅ **Desktop app** type for credentials
✅ **Add redirect URIs**: `urn:ietf:wg:oauth:2.0:oob:auto`
✅ Documents must be shared with your-google-account@gmail.com
✅ **Test user**: Add your-google-account@gmail.com to OAuth consent screen

❌ Don't use your-email@gmail.com for OAuth setup
❌ Don't use existing credentials from gogcli

## URLs

- **Google Cloud Console**: https://console.cloud.google.com/
- **OAuth 2.0 Device Flow**: https://developers.google.com/identity/protocols/oauth2/limited-input-device
- **Google Docs API**: https://developers.google.com/docs/api
