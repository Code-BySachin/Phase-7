# File Upload & Preview Feature

This document explains the file upload, preview, and AI code explanation features implemented in CollabSphere.

## Features Implemented

### 1. File Upload
- Upload files to projects (code files, images, PDFs, documents, archives)
- Files are stored on Cloudinary for reliable cloud storage
- Max file size: 10MB
- Supported file types:
  - **Images**: jpg, jpeg, png, gif
  - **Documents**: pdf, doc, docx, txt
  - **Code Files**: js, jsx, ts, tsx, py, java, cpp, c, cs, rb, php, swift, go, rs, html, css, json, xml, md
  - **Archives**: zip, rar

### 2. File Preview
- **Images**: Display directly in preview modal
- **Code Files**: Syntax-highlighted preview with scroll
- **Text Files**: Plain text preview
- **PDF Files**: Embedded PDF viewer
- **Other Files**: Download option available

### 3. AI Code Explanation
- For code files (.js, .py, .java, etc.), a "🤖 Explain This Code" button appears
- Uses Google Gemini AI to provide comprehensive code explanations including:
  - Overview and purpose
  - Code structure and components
  - Logic flow
  - Key programming concepts
  - Dependencies
  - Best practices and improvements
  - Use cases

### 4. File Management
- View all uploaded files in a project
- Download files
- Delete files (only file uploader or project managers)
- See file metadata (size, uploader, upload date)

## Setup Instructions

### 1. Cloudinary Configuration

To enable file uploads, you need to set up a Cloudinary account and configure the environment variables:

1. **Sign up for Cloudinary** (if you don't have an account):
   - Visit: https://cloudinary.com/
   - Click "Sign Up" and create a free account

2. **Get your Cloudinary credentials**:
   - Log in to your Cloudinary dashboard
   - Go to the Dashboard (home page)
   - You'll see your credentials:
     - Cloud Name
     - API Key
     - API Secret

3. **Configure environment variables**:
   
   Create or update your `.env` file with the following:
   
   ```env
   # Cloudinary Configuration
   CLOUDINARY_CLOUD_NAME=your_cloud_name_here
   CLOUDINARY_API_KEY=your_api_key_here
   CLOUDINARY_API_SECRET=your_api_secret_here
   ```

4. **Replace the values** with your actual Cloudinary credentials

### 2. Google Gemini API (for Code Explanation)

To enable AI code explanations, you need a Gemini API key:

1. Visit: https://makersuite.google.com/app/apikey
2. Create an API key
3. Add it to your `.env` file:
   
   ```env
   GEMINI_API_KEY=your_gemini_api_key_here
   ```

## Usage Guide

### Uploading Files

1. Open a project details page
2. Click the "📎 Upload File" button (in Quick Actions or at the top of Files section)
3. Choose a file from your computer
4. See a preview of the selected file
5. Click "Upload File"
6. Wait for the upload to complete

### Viewing Files

1. All uploaded files appear in the "📁 Files" section at the bottom of the project page
2. Each file card shows:
   - File icon (based on file type)
   - File name
   - File size
   - Uploader name
   - Upload date
   - Action buttons (Download, Delete)

### Previewing Files

1. Click on any file card to open the preview modal
2. For code files, you'll see:
   - The full code with syntax formatting
   - A "🤖 Explain This Code" button
3. Click "Download" to download the file
4. Click "Close" to exit the preview

### Explaining Code

1. Open a code file preview
2. Click the "🤖 Explain This Code" button
3. Wait for AI to analyze the code
4. Read the comprehensive explanation in the modal
5. Click "Close" when done

### Deleting Files

1. Find the file you want to delete
2. Click the "Delete" button on the file card
3. Confirm the deletion
4. The file will be removed from both the project and Cloudinary

## File Storage Structure

Files are stored in Cloudinary with the following structure:
- Folder: `collabsphere-files/`
- Filename format: `{timestamp}-{original_filename}`
- Resource type: Auto-detected (image, raw, video, etc.)

## Security Features

- All file operations require authentication
- Only project members can upload files
- Only file uploaders or project managers can delete files
- File type validation on both frontend and backend
- File size limit enforced (10MB)

## API Endpoints

### File Upload
```
POST /api/projects/:projectId/files
Headers: Authorization: Bearer {token}
Body: multipart/form-data with 'file' field
```

### Get All Files
```
GET /api/projects/:projectId/files
Headers: Authorization: Bearer {token}
```

### Get File Content
```
GET /api/projects/:projectId/files/:fileId/content
Headers: Authorization: Bearer {token}
```

### Delete File
```
DELETE /api/projects/:projectId/files/:fileId
Headers: Authorization: Bearer {token}
```

### Explain Code
```
POST /api/ai/explain-code
Headers: Authorization: Bearer {token}
Content-Type: application/json
Body: {
  "code": "...",
  "filename": "example.js"
}
```

## Troubleshooting

### File Upload Fails
- Check if Cloudinary credentials are correctly set in `.env`
- Verify file size is under 10MB
- Ensure file type is supported
- Check server logs for specific errors

### Code Explanation Fails
- Verify GEMINI_API_KEY is set in `.env`
- Check if you have API quota remaining
- Ensure the file is a valid code file
- Check server logs for API errors

### Preview Not Working
- For images: Check if the Cloudinary URL is accessible
- For code files: Verify the file content can be fetched
- For PDFs: Some browsers may block iframe embedding

## Dependencies

The following npm packages are used:
- `cloudinary` (^2.9.0) - Cloudinary SDK for Node.js
- `multer` (^1.4.5-lts.1) - Middleware for handling file uploads
- `@google/generative-ai` (^0.24.1) - Google Gemini AI SDK

All dependencies are already included in `package.json`.

## Notes

- Files are stored indefinitely on Cloudinary unless manually deleted
- Cloudinary free tier includes 25 GB storage and 25 GB bandwidth per month
- For production use, consider implementing:
  - File compression
  - Image optimization
  - Virus scanning
  - More granular access controls
  - File versioning
  - Audit logging

## Support

For issues or questions:
1. Check server logs for detailed error messages
2. Verify all environment variables are set correctly
3. Ensure Cloudinary account is active and has available storage
4. Test with small files first before uploading larger ones
