# Google Docs (gdocs) Skill

Co-edit Google Docs directly from OpenClaw using gogcli as a wrapper.

## Setup

### Prerequisites
- Node.js 18+ and npm
- gogcli installed and configured with Google credentials
- OAuth credentials in `~/.config/gogcli/credentials.json`

### Installation
```bash
# The skill is pre-installed in ~/.openclaw/skills/gdocs/
# No additional setup required

# Test the skill
cd ~/.openclaw/skills/gdocs
node gdocs.js help
```

### Authentication
The skill reuses existing gogcli OAuth credentials:
- Requires `GOG_KEYRING_PASSWORD` environment variable
- Uses `~/.config/gogcli/keyring/` for token storage
- Falls back to gogcli's internal authentication

Set the password in your shell profile:
```bash
export GOG_KEYRING_PASSWORD='your-keyring-password-here'
```

## Usage

### Read a Document
```
@openclaw read-doc 1gBnUjqmmuwlJGxSFwTg8raPqSkJ_qMpf8aciW2Y9Du0
```
Reads and displays the content of a Google Doc.

### List Documents
```
@openclaw list-docs
```
Lists documents from Google Drive.

### Create Document
```
@openclaw create-doc "Document Title"
```
Creates a new Google Doc.

### Get Document Metadata
```
@openclaw doc-info 1gBnUjqmmuwlJGxSFwTg8raPqSkJ_qMpf8aciW2Y9Du0
```
Gets metadata (title, size, last modified, permissions).

### Download Document
```
@openclaw download 1gBnUjqmmuwlJGxSFwTg8raPqSkJ_qMpf8aciW2Y9Du0 [path]
```
Downloads a document to local path.

### Edit Document (Workaround)
```
@openclaw edit-doc 1gBnUjqmmuwlJGxSFwTg8raPqSkJ_qMpf8aciW2Y9Du0 "old text" "new text"
```
Finds and replaces text. Creates a new document with the updated content.

### Mark Task Complete
```
@openclaw mark-complete 1gBnUjqmmuwlJGxSFwTg8raPqSkJ_qMpf8aciW2Y9Du0 "Task name"
```
Marks a task as complete by appending a completion note.

## Configuration

### Environment Variables
- `GOG_KEYRING_PASSWORD`: Password for gogcli keyring
- `GOG_PATH`: Path to gogcli binary (default: `~/.openclaw/workspace/gogcli/bin/gog`)

### Workflow for Document Editing

Since gogcli doesn't support inline Google Docs editing, the workflow is:

1. **Download** document using gogcli
2. **Edit** content locally
3. **Upload** modified content as new document
4. **Share** new document with collaborators
5. **Copy** content back to original if needed

This is a limitation of gogcli's current capabilities. For full Google Docs API access with inline editing, a separate OAuth setup would be required.

## Examples

### Update AI Agent Tasks Document
```bash
# Mark task as complete
gdocs mark-complete 1gBnUjqmmuwlJGxSFwTg8raPqSkJ_qMpf8aciW2Y9Du0 "Configure models by use case"

# The tool will:
# 1. Download the document
# 2. Append completion note
# 3. Upload as new document
# 4. Share with your-email@gmail.com
```

### Create Groceries List
```bash
gdocs create-doc "Groceries List"
```

## Document Sharing

Documents created by your-google-account@gmail.com should be shared with:
- **your-email@gmail.com** - Owner (for editing)
- **Writer access** recommended for collaboration

## Limitations

- Editing creates new documents (workaround for OAuth token access)
- For proper Google Docs editing with full formatting support, the Google Docs API would be required with direct OAuth token access
- Content is preserved as plain text
- Formatting may be lost in the download/upload cycle

## Future Improvements

To enable true inline editing, consider:
1. Setting up separate Google Cloud OAuth credentials for the skill
2. Implementing proper OAuth2 flow with refresh tokens
3. Using the Google Docs API directly
4. This would require additional security configuration
