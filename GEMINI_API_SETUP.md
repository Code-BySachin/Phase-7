# 🤖 Gemini API Endpoints Documentation

## Overview
CollabSphere integrates Google's Gemini AI to provide intelligent code analysis, documentation generation, and content assistance. All endpoints are available at both `/api/gemini` and `/api/ai` (legacy) routes.

## 🔐 Authentication
All Gemini API endpoints require authentication. Include the JWT token in the Authorization header:
```
Authorization: Bearer <your-jwt-token>
```

---

## 📋 Available Endpoints

### 1. **Explain Content** 
**Endpoint:** `POST /api/gemini/explain`

Accepts any text (code snippets, notes, documentation) and returns a clear, structured explanation.

#### Request Body:
```json
{
  "content": "Your text, code, or notes here"
}
```

#### Response:
```json
{
  "success": true,
  "explanation": "Detailed explanation with:\n1. Main topic/purpose\n2. Key concepts\n3. Important details"
}
```

#### Use Cases:
- Explain complex code snippets
- Clarify technical notes
- Break down algorithms or logic
- Understand documentation

#### Example Usage (JavaScript):
```javascript
const response = await fetch('/api/gemini/explain', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${token}`
  },
  body: JSON.stringify({
    content: `
      function quickSort(arr) {
        if (arr.length <= 1) return arr;
        const pivot = arr[arr.length - 1];
        const left = arr.filter((x, i) => x <= pivot && i < arr.length - 1);
        const right = arr.filter(x => x > pivot);
        return [...quickSort(left), pivot, ...quickSort(right)];
      }
    `
  })
});

const data = await response.json();
console.log(data.explanation);
```

---

### 2. **Generate Documentation**
**Endpoint:** `POST /api/gemini/docs`

Automatically generates comprehensive documentation for code snippets.

#### Request Body:
```json
{
  "code": "Your code here",
  "language": "javascript"  // Optional: js, python, java, etc.
}
```

#### Response:
```json
{
  "success": true,
  "documentation": "# Documentation\n\n## Overview\n..."
}
```

#### Documentation Includes:
1. Overview/Purpose
2. Parameters/Inputs
3. Return values/Outputs
4. Usage examples
5. Important notes

#### Example Usage (JavaScript):
```javascript
const response = await fetch('/api/gemini/docs', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${token}`
  },
  body: JSON.stringify({
    code: `
      class UserService {
        async getUserById(userId) {
          const user = await db.users.findById(userId);
          if (!user) throw new Error('User not found');
          return user;
        }
      }
    `,
    language: 'javascript'
  })
});

const data = await response.json();
console.log(data.documentation);
```

---

### 3. **Generate README**
**Endpoint:** `POST /api/gemini/readme`

Creates a comprehensive, professional README.md file for your project.

#### Request Body:
```json
{
  "projectName": "MyAwesomeProject",
  "description": "Brief project description",
  "features": ["Feature 1", "Feature 2", "Feature 3"],
  "techStack": ["Node.js", "Express", "MongoDB"],
  "codeOverview": "Optional: Describe your codebase structure"
}
```

#### Response:
```json
{
  "success": true,
  "readme": "# MyAwesomeProject\n\n## Description\n..."
}
```

#### Generated README Includes:
1. ✨ Title and Description
2. 📋 Features list
3. 🛠️ Tech Stack
4. 📦 Installation instructions
5. 🚀 Usage examples
6. 📁 Project Structure
7. 🔌 API Documentation
8. ⚙️ Configuration
9. 🤝 Contributing guidelines
10. 📄 License suggestion
11. 📧 Contact/Authors section

#### Example Usage (JavaScript):
```javascript
const response = await fetch('/api/gemini/readme', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${token}`
  },
  body: JSON.stringify({
    projectName: 'CollabSphere',
    description: 'A real-time collaboration platform for developers',
    features: [
      'Real-time project collaboration',
      'AI-powered code assistance',
      'File upload and management',
      'Contribution analytics'
    ],
    techStack: [
      'Node.js',
      'Express',
      'MongoDB',
      'Google Gemini AI',
      'Cloudinary'
    ],
    codeOverview: 'MVC architecture with controllers, models, and routes'
  })
});

const data = await response.json();
console.log(data.readme);
```

---

### 4. **Explain Code File**
**Endpoint:** `POST /api/gemini/explain-code`

Provides in-depth analysis and explanation of code files with context about the programming language.

#### Request Body:
```json
{
  "code": "Your code content",
  "filename": "app.js"  // Used to detect language
}
```

#### Response:
```json
{
  "success": true,
  "explanation": "Comprehensive code explanation..."
}
```

#### Explanation Includes:
1. 📝 Overview of purpose
2. 🏗️ Structure breakdown
3. 🔄 Logic flow analysis
4. 💡 Key concepts
5. 📦 Dependencies
6. ✅ Best practices
7. 🎯 Use cases

#### Example Usage (JavaScript):
```javascript
const response = await fetch('/api/gemini/explain-code', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${token}`
  },
  body: JSON.stringify({
    code: fileContent,
    filename: 'server.js'
  })
});

const data = await response.json();
console.log(data.explanation);
```

---

### 5. **Suggest Improvements**
**Endpoint:** `POST /api/gemini/improve`

Analyzes content and provides specific, actionable suggestions for improvement.

#### Request Body:
```json
{
  "content": "Your text or code to improve"
}
```

#### Response:
```json
{
  "success": true,
  "suggestions": "• Improvement 1\n• Improvement 2\n..."
}
```

#### Suggestions Include:
1. Clarity and readability improvements
2. Better organization or structure
3. Missing information to add
4. Grammar, spelling, formatting
5. Professional enhancement tips

---

## 🎨 Frontend Integration Examples

### Using in Project Details Page
```javascript
// Explain a note
async function explainNoteContent() {
  const content = simpleMDE.value();
  const response = await fetch('/api/gemini/explain', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${localStorage.getItem('token')}`
    },
    body: JSON.stringify({ content })
  });
  
  const data = await response.json();
  displayAIResponse(data.explanation);
}

// Generate README for project
async function generateProjectReadme() {
  const response = await fetch('/api/gemini/readme', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${localStorage.getItem('token')}`
    },
    body: JSON.stringify({
      projectName: currentProject.name,
      description: currentProject.description,
      features: currentProject.tags,
      techStack: ['Node.js', 'Express', 'MongoDB']
    })
  });
  
  const data = await response.json();
  downloadReadme(data.readme);
}
```

---

## ⚙️ Configuration

Ensure the `GEMINI_API_KEY` is set in your `.env` file:
```env
GEMINI_API_KEY=your_gemini_api_key_here
```

Get your API key from: [Google AI Studio](https://makersuite.google.com/app/apikey)

---

## 🔍 Error Handling

All endpoints return consistent error responses:

### 400 Bad Request
```json
{
  "success": false,
  "message": "Content is required"
}
```

### 500 Server Error
```json
{
  "success": false,
  "message": "Error generating explanation",
  "error": "Detailed error message"
}
```

### API Key Not Configured
```json
{
  "success": false,
  "message": "Gemini API key is not configured"
}
```

---

## 🚀 Testing the Endpoints

### Using cURL:

#### Test Explain Endpoint:
```bash
curl -X POST http://localhost:5000/api/gemini/explain \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -d '{"content": "Explain async/await in JavaScript"}'
```

#### Test README Generation:
```bash
curl -X POST http://localhost:5000/api/gemini/readme \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -d '{
    "projectName": "Test Project",
    "description": "A test project",
    "features": ["Feature 1", "Feature 2"],
    "techStack": ["Node.js", "Express"]
  }'
```

---

## 📊 Rate Limits & Best Practices

1. **Token Limits**: Gemini has token limits per request (adjust content size accordingly)
2. **Rate Limiting**: Implement rate limiting on your frontend to avoid excessive API calls
3. **Caching**: Consider caching generated documentation for frequently accessed code
4. **Error Handling**: Always handle API errors gracefully with user-friendly messages
5. **Loading States**: Show loading indicators while waiting for AI responses

---

## 🎯 Use Cases in CollabSphere

### 1. **Code Review Assistance**
- Explain uploaded code files
- Generate documentation for shared code
- Suggest improvements to team's code

### 2. **Project Documentation**
- Auto-generate README files
- Create API documentation
- Generate project overviews

### 3. **Learning & Education**
- Explain complex algorithms
- Break down team member's code
- Provide educational content

### 4. **Collaboration Enhancement**
- Clarify notes for team members
- Generate documentation for discussions
- Improve communication clarity

---

## 🛠️ Model Information

- **Model**: `gemini-2.5-flash`
- **Provider**: Google Generative AI
- **Features**: Text generation, code analysis, documentation creation
- **Context Window**: Large context support for comprehensive analysis

---

## 📝 Notes

- All routes support both `/api/gemini` and `/api/ai` prefixes
- Authentication is required for all endpoints
- Responses are in Markdown format for easy rendering
- The AI is optimized for technical content and code-related tasks

---

## 🔗 Related Documentation

- [File Upload Setup](./FILE_UPLOAD_SETUP.md)
- [Contribution Analytics](./CONTRIBUTION_ANALYTICS.md)
- [Public Sharing](./PUBLIC_SHARING_SETUP.md)

---

**Last Updated**: March 9, 2026
