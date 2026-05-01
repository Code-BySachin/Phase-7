# Markdown Notes with Gemini AI - Setup Guide

## Overview
CollabSphere now includes powerful markdown note-taking capabilities with AI-powered features using Google's Gemini AI.

## Features Implemented

### 📝 Markdown Notes
- **Rich Text Editor**: SimpleMDE markdown editor with live preview
- **Note Management**: Create, edit, delete, and pin notes
- **Organization**: Add tags to categorize notes
- **Permissions**: 
  - All project members can create notes
  - Note authors and project admins can edit/delete notes
  - Pinned notes appear at the top

### 🤖 Gemini AI Integration
- **Explain Content**: AI explains your note content in a clear, structured way
- **Suggest Improvements**: AI provides actionable suggestions to improve your notes
- **Generate Documentation**: AI can generate docs from code (future feature)

## Setup Instructions

### 1. Get Your Gemini API Key

1. Visit [Google AI Studio](https://makersuite.google.com/app/apikey)
2. Sign in with your Google account
3. Click "Create API Key"
4. Copy the generated API key

### 2. Configure Environment Variables

Open your `.env` file and add your Gemini API key:

```env
# Google Gemini AI Configuration
GEMINI_API_KEY=your_actual_api_key_here
```

**Example:**
```env
GEMINI_API_KEY=AIzaSyD1234567890abcdefghijklmnopqrstuvw
```

### 3. Install Dependencies

Dependencies are already installed when you ran:
```bash
npm install
```

The following packages were added:
- `@google/generative-ai` - Google Gemini AI SDK
- `simplemde` - Markdown editor

### 4. Start the Server

```bash
npm start
```

## How to Use

### Creating a Note

1. Navigate to any project details page
2. Click **"+ Add Note"** button (visible in Quick Actions or Notes section)
3. Fill in:
   - **Title**: Give your note a descriptive title
   - **Content**: Write in Markdown (supports formatting, code blocks, lists, etc.)
   - **Tags**: Add comma-separated tags (optional)
   - **Pin Note**: Check to pin important notes to the top
4. Click **"Save Note"**

### Using AI Features

While creating or editing a note:

1. **Explain Content**:
   - Write your note content
   - Click **"🤖 Explain Content"** button
   - AI will provide a clear explanation of your content
   - Use this to verify your documentation is clear

2. **Suggest Improvements**:
   - Write your note content
   - Click **"✨ Suggest Improvements"** button
   - AI will provide specific suggestions:
     - Clarity improvements
     - Better organization
     - Missing information
     - Grammar and formatting tips

### Markdown Syntax Examples

```markdown
# Heading 1
## Heading 2

**Bold text** and *italic text*

- Bullet point 1
- Bullet point 2

1. Numbered item
2. Another item

`inline code` or:

\`\`\`javascript
// Code block
function hello() {
  console.log("Hello!");
}
\`\`\`

[Link text](https://example.com)

![Image](image-url.jpg)
```

### Editing and Deleting Notes

- **Edit**: Click the ✏️ Edit button on any note you created
- **Delete**: Click the 🗑️ button (confirmation required)
- **Permissions**:
  - Note authors can edit/delete their own notes
  - Project owners and admins can edit/delete any note

## API Endpoints

### Notes
- `POST /api/projects/:projectId/notes` - Create note
- `GET /api/projects/:projectId/notes` - Get all notes for project
- `GET /api/notes/:id` - Get single note
- `PUT /api/notes/:id` - Update note
- `DELETE /api/notes/:id` - Delete note

### AI
- `POST /api/ai/explain` - Explain content
- `POST /api/ai/improve` - Suggest improvements
- `POST /api/ai/generate-docs` - Generate documentation (future)

## Troubleshooting

### "Gemini API key is not configured"
- Make sure you added `GEMINI_API_KEY` to your `.env` file
- Restart the server after adding the key

### SimpleMDE not loading
- Check browser console for errors
- Ensure CDN link is accessible:
  - `https://cdn.jsdelivr.net/simplemde/latest/simplemde.min.css`
  - `https://cdn.jsdelivr.net/simplemde/latest/simplemde.min.js`

### Notes not saving
- Check server console for database errors
- Ensure MongoDB is running
- Verify project exists and you're a member

### AI features slow
- Gemini API can take 2-5 seconds to respond
- This is normal for AI processing
- Check your internet connection

## Features in Development

- 📎 File uploads and code sharing
- 🔍 Full-text search across all notes
- 📋 Note templates
- 🔗 Link notes to specific code files
- 📊 Note analytics and insights

## Security Notes

- API keys are server-side only (never exposed to frontend)
- Notes respect project visibility settings
- Only authenticated users can access notes
- Authors and admins control note permissions

## Support

For issues or questions:
1. Check the troubleshooting section above
2. Review server logs for error messages
3. Ensure all dependencies are installed
4. Verify your Gemini API key is valid

## Additional Resources

- [SimpleMDE Documentation](https://github.com/sparksuite/simplemde-markdown-editor)
- [Markdown Guide](https://www.markdownguide.org/)
- [Google Gemini AI](https://ai.google.dev/)
- [Gemini API Documentation](https://ai.google.dev/docs)

---

**Happy Note-Taking! 📝✨**
