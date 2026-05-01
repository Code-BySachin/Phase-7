const express = require('express');
const router = express.Router();
const { body } = require('express-validator');
const {
  createProject,
  getMyProjects,
  getPublicProjects,
  getProject,
  updateProject,
  deleteProject,
  addMember,
  removeMember,
  updateMemberRole,
  searchUsers,
  uploadFile,
  getFiles,
  deleteFile,
  getFileContent,
  getProjectAnalytics,
  enableSharing,
  disableSharing,
  getSharedProject,
  updateShareSettings
} = require('../controllers/projectController');
const { protect } = require('../middleware/auth');
const { upload } = require('../config/cloudinary');

// Validation rules
const projectValidation = [
  body('name')
    .trim()
    .isLength({ min: 3, max: 100 })
    .withMessage('Project name must be between 3 and 100 characters'),
  body('description')
    .trim()
    .isLength({ min: 1, max: 1000 })
    .withMessage('Description is required and cannot exceed 1000 characters')
];

// Public routes (no auth required) - MUST be before protect middleware
router.get('/shared/:token', getSharedProject);

// All other routes require authentication
router.use(protect);

// Project CRUD routes
router.post('/', projectValidation, createProject);
router.get('/', getMyProjects);
router.get('/public/all', getPublicProjects); // Must be before /:id
router.get('/:id', getProject);
router.put('/:id', updateProject);
router.delete('/:id', deleteProject);

// Member management routes
router.post('/:id/members', addMember);
router.delete('/:id/members/:userId', removeMember);
router.put('/:id/members/:userId', updateMemberRole);

// File management routes
router.post('/:id/files', upload.single('file'), uploadFile);
router.get('/:id/files', getFiles);
router.delete('/:id/files/:fileId', deleteFile);
router.get('/:id/files/:fileId/content', getFileContent);

// Analytics route
router.get('/:id/analytics', getProjectAnalytics);

// Sharing routes
router.post('/:id/share', enableSharing);
router.delete('/:id/share', disableSharing);
router.put('/:id/share/settings', updateShareSettings);

// Search users
router.get('/search/users', searchUsers);

module.exports = router;
