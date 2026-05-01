const Note = require('../models/Note');
const Project = require('../models/Project');
const { validationResult } = require('express-validator');

const README_NOTE_TITLE = 'README.md';

// @desc    Create a new note
// @route   POST /api/projects/:projectId/notes
// @access  Private
exports.createNote = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ 
        success: false, 
        errors: errors.array() 
      });
    }

    const { projectId } = req.params;
    const { content, tags, isPinned } = req.body;

    // Check if project exists
    const project = await Project.findById(projectId);
    if (!project) {
      return res.status(404).json({ 
        success: false, 
        message: 'Project not found' 
      });
    }

    // Check if user is a member
    const isOwner = project.owner.toString() === req.user.id.toString();
    const isMember = project.isMember(req.user.id);
    
    if (!isOwner && !isMember) {
      return res.status(403).json({ 
        success: false, 
        message: 'You must be a member to create notes in this project' 
      });
    }

    const existingNote = await Note.findOne({ project: projectId });
    if (existingNote) {
      return res.status(400).json({
        success: false,
        message: 'Only one README.md note is allowed per project'
      });
    }

    // Create note
    const note = await Note.create({
      title: README_NOTE_TITLE,
      content,
      project: projectId,
      author: req.user.id,
      tags: tags || [],
      isPinned: isPinned || false
    });

    await note.populate('author', 'username email fullName');

    res.status(201).json({
      success: true,
      message: 'Note created successfully',
      note
    });
  } catch (error) {
    console.error('Create note error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Error creating note',
      error: error.message 
    });
  }
};

// @desc    Get all notes for a project
// @route   GET /api/projects/:projectId/notes
// @access  Private
exports.getProjectNotes = async (req, res) => {
  try {
    const { projectId } = req.params;

    // Check if project exists and user has access
    const project = await Project.findById(projectId);
    if (!project) {
      return res.status(404).json({ 
        success: false, 
        message: 'Project not found' 
      });
    }

    const isOwner = project.owner.toString() === req.user.id.toString();
    const isMember = project.isMember(req.user.id);
    const isPublic = project.visibility === 'public';
    
    if (!isOwner && !isMember && !isPublic) {
      return res.status(403).json({ 
        success: false, 
        message: 'You do not have access to this project' 
      });
    }

    // Get all notes for the project
    const notes = await Note.find({ project: projectId })
      .populate('author', 'username email fullName')
      .sort({ isPinned: -1, updatedAt: -1 });

    res.status(200).json({
      success: true,
      count: notes.length,
      notes
    });
  } catch (error) {
    console.error('Get notes error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Error fetching notes',
      error: error.message 
    });
  }
};

// @desc    Get a single note by ID
// @route   GET /api/notes/:id
// @access  Private
exports.getNote = async (req, res) => {
  try {
    const note = await Note.findById(req.params.id)
      .populate('author', 'username email fullName')
      .populate('project', 'name owner members');

    if (!note) {
      return res.status(404).json({ 
        success: false, 
        message: 'Note not found' 
      });
    }

    // Check if user has access to the project
    const project = note.project;
    const isOwner = project.owner.toString() === req.user.id.toString();
    const isMember = project.members.some(m => {
      const memberId = m.user._id ? m.user._id.toString() : m.user.toString();
      return memberId === req.user.id.toString();
    });
    const isPublic = project.visibility === 'public';
    
    if (!isOwner && !isMember && !isPublic) {
      return res.status(403).json({ 
        success: false, 
        message: 'You do not have access to this note' 
      });
    }

    res.status(200).json({
      success: true,
      note
    });
  } catch (error) {
    console.error('Get note error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Error fetching note',
      error: error.message 
    });
  }
};

// @desc    Update a note
// @route   PUT /api/notes/:id
// @access  Private
exports.updateNote = async (req, res) => {
  try {
    const note = await Note.findById(req.params.id).populate('project');

    if (!note) {
      return res.status(404).json({ 
        success: false, 
        message: 'Note not found' 
      });
    }

    // Check if user is author or project admin/owner
    const isAuthor = note.author.toString() === req.user.id.toString();
    const canManage = note.project.canManage(req.user.id);
    
    if (!isAuthor && !canManage) {
      return res.status(403).json({ 
        success: false, 
        message: 'You do not have permission to update this note' 
      });
    }

    const { title, content, tags, isPinned } = req.body;

    if (title !== undefined) {
      if (title.trim().toLowerCase() !== README_NOTE_TITLE.toLowerCase()) {
        return res.status(400).json({
          success: false,
          message: 'Note title must remain README.md'
        });
      }
      note.title = README_NOTE_TITLE;
    }

    // Update fields
    if (content !== undefined) note.content = content;
    if (tags !== undefined) note.tags = tags;
    if (isPinned !== undefined) note.isPinned = isPinned;

    await note.save();
    await note.populate('author', 'username email fullName');

    res.status(200).json({
      success: true,
      message: 'Note updated successfully',
      note
    });
  } catch (error) {
    console.error('Update note error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Error updating note',
      error: error.message 
    });
  }
};

// @desc    Delete a note
// @route   DELETE /api/notes/:id
// @access  Private
exports.deleteNote = async (req, res) => {
  try {
    const note = await Note.findById(req.params.id).populate('project');

    if (!note) {
      return res.status(404).json({ 
        success: false, 
        message: 'Note not found' 
      });
    }

    // Check if user is author or project admin/owner
    const isAuthor = note.author.toString() === req.user.id.toString();
    const canManage = note.project.canManage(req.user.id);
    
    if (!isAuthor && !canManage) {
      return res.status(403).json({ 
        success: false, 
        message: 'You do not have permission to delete this note' 
      });
    }

    await Note.findByIdAndDelete(req.params.id);

    res.status(200).json({
      success: true,
      message: 'Note deleted successfully'
    });
  } catch (error) {
    console.error('Delete note error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Error deleting note',
      error: error.message 
    });
  }
};
