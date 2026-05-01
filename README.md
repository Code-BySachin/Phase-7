# CollabSphere 🌐

A dynamic and intelligent platform designed to streamline developer collaboration and project management. CollabSphere is a mini-version of popular tools like GitHub (for project and code management) and Notion (for documentation and notes), supercharged with Google's Gemini AI.

## 🚀 Features

### Currently Implemented
- ✅ **User Authentication** - Secure JWT-based authentication with bcrypt password hashing
- ✅ **User Registration & Login** - Complete authentication flow
- ✅ **Protected Routes** - Middleware for securing API endpoints
- ✅ **Responsive UI** - Modern, mobile-friendly interface

### Coming Soon
- 📁 **Project Management** - Create and manage development projects
- 👥 **Team Collaboration** - Invite team members and collaborate
- 📝 **Markdown Notes** - Rich markdown support for documentation
- 💻 **Code Sharing** - Upload and share code snippets
- 🤖 **AI Features** - Google Gemini AI integration for:
  - Auto-generate documentation
  - Explain complex code segments
  - Create README files

## 🛠️ Tech Stack

### Frontend
- HTML5
- CSS3
- JavaScript (ES6+)
- Vanilla JS with DOM manipulation

### Backend
- **Node.js** - Runtime environment
- **Express.js** - Web application framework
- **MongoDB** - NoSQL database
- **Mongoose** - ODM for MongoDB
- **bcryptjs** - Password hashing
- **jsonwebtoken** - JWT authentication
- **express-validator** - Input validation
- **Multer** - File upload handling (ready for future features)

### AI Integration (Coming Soon)
- Google Gemini API

## 📋 Prerequisites

Before running this project, make sure you have:

- **Node.js** (v14 or higher)
- **MongoDB** (v4.4 or higher)
- **npm** or **yarn**

## 🔧 Installation & Setup

### 1. Clone the repository
```bash
git clone <repository-url>
cd CollabSphere
```

### 2. Install dependencies
```bash
npm install
```

### 3. Configure Environment Variables
The `.env` file has been created with default values. Update the following:

```env
# Server Configuration
PORT=5000
NODE_ENV=development

# MongoDB Configuration
MONGODB_URI=mongodb://localhost:27017/collabsphere

# JWT Configuration
JWT_SECRET=your_super_secret_jwt_key_change_this_in_production
JWT_EXPIRE=7d

# Google Gemini API (to be configured later)
GEMINI_API_KEY=your_gemini_api_key_here
```

**Important:** Change the `JWT_SECRET` to a strong, random string for production!

### 4. Start MongoDB
Make sure MongoDB is running on your system:

```bash
# On Windows (if MongoDB is installed as a service)
net start MongoDB

# On macOS/Linux
sudo systemctl start mongod
# or
mongod
```

### 5. Run the Application

**Development mode (with nodemon):**
```bash
npm run dev
```

**Production mode:**
```bash
npm start
```

The server will start on `http://localhost:5000`

## 📁 Project Structure

```
CollabSphere/
├── config/
│   └── db.js                 # Database configuration
├── controllers/
│   └── authController.js     # Authentication logic
├── middleware/
│   └── auth.js              # JWT authentication middleware
├── models/
│   └── User.js              # User schema and model
├── public/                   # Frontend files
│   ├── css/
│   │   └── style.css        # Styles
│   ├── js/
│   │   ├── auth.js          # Authentication utilities
│   │   ├── login.js         # Login page logic
│   │   ├── register.js      # Register page logic
│   │   └── main.js          # Main page logic
│   ├── pages/
│   │   ├── login.html       # Login page
│   │   └── register.html    # Registration page
│   └── index.html           # Home page
├── routes/
│   └── auth.js              # Authentication routes
├── .env                      # Environment variables
├── .gitignore               # Git ignore file
├── package.json             # Project dependencies
├── README.md                # Project documentation
└── server.js                # Application entry point
```

## 🔐 API Endpoints

### Authentication Routes

#### Register User
```http
POST /api/auth/register
Content-Type: application/json

{
  "username": "johndoe",
  "email": "john@example.com",
  "password": "password123",
  "fullName": "John Doe"
}
```

#### Login User
```http
POST /api/auth/login
Content-Type: application/json

{
  "email": "john@example.com",
  "password": "password123"
}
```

#### Get Current User
```http
GET /api/auth/me
Authorization: Bearer <token>
```

#### Update Profile
```http
PUT /api/auth/profile
Authorization: Bearer <token>
Content-Type: application/json

{
  "fullName": "John Updated Doe",
  "bio": "Full-stack developer"
}
```

## 🔒 Security Features

- **Password Hashing**: Bcrypt with salt rounds for secure password storage
- **JWT Authentication**: Secure token-based authentication
- **Input Validation**: Express-validator for request validation
- **Protected Routes**: Middleware to protect sensitive endpoints
- **CORS Enabled**: Cross-Origin Resource Sharing configured

## 🎨 Frontend Features

- **Responsive Design**: Mobile-first approach
- **Modern UI**: Clean and intuitive interface
- **Form Validation**: Client-side and server-side validation
- **Loading States**: User feedback during async operations
- **Alert Messages**: Success and error notifications
- **Local Storage**: JWT token and user data persistence

## 🧪 Testing

To test the authentication system:

1. Start the server
2. Open `http://localhost:5000` in your browser
3. Click "Sign Up" to create a new account
4. Fill in the registration form
5. After successful registration, you'll be redirected to the home page
6. Try logging out and logging in again

## 📝 Notes

- Make sure MongoDB is running before starting the server
- The JWT token expires after 7 days (configurable in .env)
- Passwords must be at least 6 characters long
- Usernames can only contain letters, numbers, and underscores

## 🚧 Development Roadmap

### Phase 1: User Authentication ✅
- [x] User registration
- [x] User login
- [x] JWT authentication
- [x] Password hashing
- [x] Protected routes

### Phase 2: Project Management (Coming Next)
- [ ] Create projects
- [ ] Project CRUD operations
- [ ] Project dashboard
- [ ] Team member management

### Phase 3: Collaboration Features
- [ ] Invite team members
- [ ] Real-time updates
- [ ] Activity feed
- [ ] Notifications

### Phase 4: Documentation & Notes
- [ ] Markdown editor
- [ ] Note creation and management
- [ ] Code snippet sharing
- [ ] File uploads

### Phase 5: AI Integration
- [ ] Google Gemini API setup
- [ ] Auto-generate documentation
- [ ] Code explanation
- [ ] README generation

## 🤝 Contributing

This is a learning project. Feel free to fork and experiment!

## 📄 License

ISC

## 👨‍💻 Author

Built with ❤️ as part of a full-stack development learning journey.

---

**Happy Coding!** 🚀
