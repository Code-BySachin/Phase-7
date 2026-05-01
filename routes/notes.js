const express = require('express');
const router = express.Router({ mergeParams: true }); // mergeParams to access projectId from parent router
const { body } = require('express-validator');
const {
  createNote,
  getProjectNotes,
  getNote,
  updateNote,
  deleteNote
} = require('../controllers/noteController');
const { protect } = require('../middleware/auth');

// Validation rules
const noteValidation = [
  body('title')
    .trim()
    .isLength({ min: 1, max: 200 })
    .withMessage('Title is required and cannot exceed 200 characters'),
  body('content')
    .trim()
    .isLength({ min: 1 })
    .withMessage('Content is required')
];

// All routes require authentication
router.use(protect);

// Note routes for a specific project (nested under /api/projects/:projectId/notes)
router.post('/', noteValidation, createNote);
router.get('/', getProjectNotes);

module.exports = router;

// Separate router for individual note operations (mounted at /api/notes)
const individualNoteRouter = express.Router();
individualNoteRouter.use(protect);

// Individual note routes
individualNoteRouter.get('/:id', getNote);
individualNoteRouter.put('/:id', updateNote);
individualNoteRouter.delete('/:id', deleteNote);

module.exports.individualNoteRouter = individualNoteRouter;
