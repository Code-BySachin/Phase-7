# Quick Fix: File Upload Error

## Problem
The file upload is failing because Cloudinary credentials are not configured.

## Solution

### Step 1: Sign up for Cloudinary (FREE)
1. Go to: **https://cloudinary.com/**
2. Click "Sign Up" (it's completely FREE for development)
3. Create your account

### Step 2: Get Your Credentials
1. After signing up, you'll be on the **Dashboard**
2. You'll see a section called "Account Details" or "Product Environment Credentials"
3. Copy these three values:
   - **Cloud Name**
   - **API Key**
   - **API Secret**

### Step 3: Update Your .env File
Open your `.env` file and replace the placeholder values:

```env
CLOUDINARY_CLOUD_NAME=your_actual_cloud_name
CLOUDINARY_API_KEY=your_actual_api_key
CLOUDINARY_API_SECRET=your_actual_api_secret
```

**Example (with fake values):**
```env
CLOUDINARY_CLOUD_NAME=dxyz123abc
CLOUDINARY_API_KEY=123456789012345
CLOUDINARY_API_SECRET=abcdefghijklmnopqrstuvwxyz123456
```

### Step 4: Restart Your Server
1. Stop your server (if running)
2. Run: `npm start`
3. Try uploading a file again

## Why Cloudinary?
- **FREE**: 25GB storage + 25GB bandwidth per month
- **Reliable**: Industry-standard cloud storage
- **Fast**: CDN for quick file delivery
- **Easy**: Simple API integration

## Alternative: Local Storage
If you prefer to store files locally instead of Cloudinary, let me know and I can implement a local file storage solution.

## Still Having Issues?
Make sure:
- ✅ You've saved the .env file
- ✅ You've restarted the server after updating .env
- ✅ Your Cloudinary credentials are correct (no extra spaces)
- ✅ Your internet connection is working

The error message will now show:
**"Cloudinary is not configured. Please add CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET to your .env file."**

This makes it clear what's missing!
