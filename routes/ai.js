const express = require('express');
const router = express.Router();
const {
  explainContent,
  suggestImprovements,
  generateDocs,
  explainCode,
  generateReadme
} = require('../controllers/geminiController');
const { protect } = require('../middleware/auth');

// All routes require authentication
router.use(protect);

// Gemini AI routes
router.post('/explain', explainContent);        // Explain text/code/notes
router.post('/improve', suggestImprovements);   // Suggest improvements
router.post('/docs', generateDocs);             // Generate code documentation
router.post('/explain-code', explainCode);      // Explain code files
router.post('/readme', generateReadme);         // Generate README file

// Legacy route aliases for backward compatibility
router.post('/generate-docs', generateDocs);

module.exports = router;
