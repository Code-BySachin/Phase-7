# Quick Start Guide for CollabSphere

## Prerequisites Checklist
Before starting, ensure you have:

- [x] Node.js installed (v14 or higher)
- [x] MongoDB installed and running
- [x] npm installed

## Step-by-Step Setup

### 1. Verify MongoDB is Running

**Windows:**
```bash
# Check if MongoDB service is running
net start MongoDB

# Or start MongoDB manually
mongod
```

**macOS/Linux:**
```bash
# Check status
sudo systemctl status mongod

# Start MongoDB
sudo systemctl start mongod

# Or run manually
mongod
```

### 2. Configure Environment Variables

The `.env` file is already created with default values. For production, update these:

- `JWT_SECRET` - Change to a strong random string
- `MONGODB_URI` - Update if your MongoDB is on a different port/host

### 3. Install Dependencies

Dependencies have been installed. If you need to reinstall:

```bash
npm install
```

### 4. Start the Application

**Option A: Development Mode (with auto-restart)**
```bash
npm run dev
```

**Option B: Production Mode**
```bash
npm start
```

### 5. Access the Application

Open your browser and navigate to:
```
http://localhost:5000
```

## Testing the Authentication System

### Register a New User
1. Click "Sign Up" button in the navigation
2. Fill in the registration form:
   - Username (3-30 characters, letters/numbers/underscores only)
   - Email (valid email address)
   - Full Name (optional)
   - Password (minimum 6 characters)
   - Confirm Password
3. Click "Create Account"
4. You'll be redirected to home page upon success

### Login
1. Click "Login" button in the navigation
2. Enter your email and password
3. Click "Login"
4. You'll be redirected to home page upon success

### Test Protected Routes
You can test the API endpoints using tools like:
- Browser DevTools (Network tab)
- Postman
- cURL

Example API calls:

**Register:**
```bash
curl -X POST http://localhost:5000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "username": "testuser",
    "email": "test@example.com",
    "password": "password123",
    "fullName": "Test User"
  }'
```

**Login:**
```bash
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "password": "password123"
  }'
```

**Get Current User (replace TOKEN with actual token):**
```bash
curl -X GET http://localhost:5000/api/auth/me \
  -H "Authorization: Bearer YOUR_TOKEN_HERE"
```

## Common Issues & Solutions

### Issue: "Cannot connect to MongoDB"
**Solution:** 
- Make sure MongoDB is running
- Check if the port 27017 is available
- Verify MONGODB_URI in .env file

### Issue: "Port 5000 is already in use"
**Solution:**
- Change PORT in .env file to another port (e.g., 3000, 8080)
- Or kill the process using port 5000

**Windows:**
```bash
netstat -ano | findstr :5000
taskkill /PID <process_id> /F
```

**macOS/Linux:**
```bash
lsof -i :5000
kill -9 <process_id>
```

### Issue: "Module not found"
**Solution:**
```bash
# Clean install
rm -rf node_modules package-lock.json
npm install
```

## Project Structure Overview

```
├── config/          - Configuration files (database)
├── controllers/     - Business logic for routes
├── middleware/      - Custom middleware (JWT auth)
├── models/          - Database schemas (User model)
├── routes/          - API route definitions
├── public/          - Frontend files
│   ├── css/        - Stylesheets
│   ├── js/         - JavaScript files
│   └── pages/      - HTML pages
├── .env            - Environment variables
├── server.js       - Application entry point
└── package.json    - Dependencies and scripts
```

## What's Next?

Now that the authentication system is complete, the next phases include:

1. **Project Management** - Create and manage projects
2. **Team Collaboration** - Invite members, assign roles
3. **Markdown Notes** - Rich text documentation
4. **Code Sharing** - Upload and share code
5. **AI Integration** - Google Gemini API features

## Need Help?

- Check the [README.md](README.md) for detailed documentation
- Review the code comments in each file
- Check server logs for error messages
- Review MongoDB logs if database issues occur

## Happy Coding! 🚀
