const Project = require('../models/Project');
const User = require('../models/User');
const Note = require('../models/Note');
const { validationResult } = require('express-validator');
const { uploadToCloudinary, cloudinary } = require('../config/cloudinary');
const crypto = require('crypto');

// @desc    Create a new project
// @route   POST /api/projects
// @access  Private
exports.createProject = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ 
        success: false, 
        errors: errors.array() 
      });
    }

    const { name, description, tags, visibility, status } = req.body;

    // Create project with owner as first member
    const project = await Project.create({
      name,
      description,
      owner: req.user.id,
      members: [{
        user: req.user.id,
        role: 'owner',
        addedAt: new Date()
      }],
      tags: tags || [],
      visibility: visibility || 'private',
      status: status || 'planning'
    });

    // Populate owner information
    await project.populate('owner', 'username email fullName');
    await project.populate('members.user', 'username email fullName');

    res.status(201).json({
      success: true,
      message: 'Project created successfully',
      project
    });
  } catch (error) {
    console.error('Create project error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Error creating project',
      error: error.message 
    });
  }
};

// @desc    Get all projects for the logged-in user
// @route   GET /api/projects
// @access  Private
exports.getMyProjects = async (req, res) => {
  try {
    // Find projects where user is owner or member
    const projects = await Project.find({
      $or: [
        { owner: req.user.id },
        { 'members.user': req.user.id }
      ]
    })
    .populate('owner', 'username email fullName')
    .populate('members.user', 'username email fullName')
    .sort({ updatedAt: -1 });

    res.status(200).json({
      success: true,
      count: projects.length,
      projects
    });
  } catch (error) {
    console.error('Get projects error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Error fetching projects',
      error: error.message 
    });
  }
};

// @desc    Get all public projects
// @route   GET /api/projects/public/all
// @access  Private (but shows all public projects)
exports.getPublicProjects = async (req, res) => {
  try {
    // Find all projects with public visibility
    const projects = await Project.find({
      visibility: 'public'
    })
    .populate('owner', 'username email fullName')
    .populate('members.user', 'username email fullName')
    .sort({ updatedAt: -1 });

    res.status(200).json({
      success: true,
      count: projects.length,
      projects
    });
  } catch (error) {
    console.error('Get public projects error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Error fetching public projects',
      error: error.message 
    });
  }
};

// @desc    Get a single project by ID
// @route   GET /api/projects/:id
// @access  Private
exports.getProject = async (req, res) => {
  try {
    const project = await Project.findById(req.params.id)
      .populate('owner', 'username email fullName avatar')
      .populate('members.user', 'username email fullName avatar')
      .populate('files.uploadedBy', 'username email');

    if (!project) {
      return res.status(404).json({ 
        success: false, 
        message: 'Project not found' 
      });
    }

    // Check if user has access to the project
    const isOwner = project.owner._id.toString() === req.user.id.toString();
    const isMember = project.isMember(req.user.id);
    const isPublic = project.visibility === 'public';
    
    // Allow access if: owner, member, or project is public
    if (!isOwner && !isMember && !isPublic) {
      return res.status(403).json({ 
        success: false, 
        message: 'You do not have access to this project' 
      });
    }

    res.status(200).json({
      success: true,
      project
    });
  } catch (error) {
    console.error('Get project error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Error fetching project',
      error: error.message 
    });
  }
};

// @desc    Update a project
// @route   PUT /api/projects/:id
// @access  Private
exports.updateProject = async (req, res) => {
  try {
    const project = await Project.findById(req.params.id);

    if (!project) {
      return res.status(404).json({ 
        success: false, 
        message: 'Project not found' 
      });
    }

    // Check if user can manage the project
    if (!project.canManage(req.user.id)) {
      return res.status(403).json({ 
        success: false, 
        message: 'You do not have permission to update this project' 
      });
    }

    const { name, description, status, visibility, tags } = req.body;

    // Update fields
    if (name) project.name = name;
    if (description) project.description = description;
    if (status) project.status = status;
    if (visibility) project.visibility = visibility;
    if (tags) project.tags = tags;

    await project.save();

    await project.populate('owner', 'username email fullName');
    await project.populate('members.user', 'username email fullName');

    res.status(200).json({
      success: true,
      message: 'Project updated successfully',
      project
    });
  } catch (error) {
    console.error('Update project error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Error updating project',
      error: error.message 
    });
  }
};

// @desc    Delete a project
// @route   DELETE /api/projects/:id
// @access  Private
exports.deleteProject = async (req, res) => {
  try {
    const project = await Project.findById(req.params.id);

    if (!project) {
      return res.status(404).json({ 
        success: false, 
        message: 'Project not found' 
      });
    }

    // Only owner can delete project
    if (project.owner.toString() !== req.user.id) {
      return res.status(403).json({ 
        success: false, 
        message: 'Only the project owner can delete this project' 
      });
    }

    await Project.findByIdAndDelete(req.params.id);

    res.status(200).json({
      success: true,
      message: 'Project deleted successfully'
    });
  } catch (error) {
    console.error('Delete project error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Error deleting project',
      error: error.message 
    });
  }
};

// @desc    Add a member to a project
// @route   POST /api/projects/:id/members
// @access  Private
exports.addMember = async (req, res) => {
  try {
    const { userId, role } = req.body;

    if (!userId) {
      return res.status(400).json({ 
        success: false, 
        message: 'User ID is required' 
      });
    }

    const project = await Project.findById(req.params.id);

    if (!project) {
      return res.status(404).json({ 
        success: false, 
        message: 'Project not found' 
      });
    }

    // Check if user can manage the project
    if (!project.canManage(req.user.id)) {
      return res.status(403).json({ 
        success: false, 
        message: 'You do not have permission to add members to this project' 
      });
    }

    // Check if user to be added exists
    const userToAdd = await User.findById(userId);
    if (!userToAdd) {
      return res.status(404).json({ 
        success: false, 
        message: 'User not found' 
      });
    }

    // Check if user is already a member
    if (project.isMember(userId)) {
      return res.status(400).json({ 
        success: false, 
        message: 'User is already a member of this project' 
      });
    }

    // Add member
    project.members.push({
      user: userId,
      role: role || 'member',
      addedAt: new Date()
    });

    await project.save();
    await project.populate('members.user', 'username email fullName avatar');

    res.status(200).json({
      success: true,
      message: 'Member added successfully',
      project
    });
  } catch (error) {
    console.error('Add member error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Error adding member',
      error: error.message 
    });
  }
};

// @desc    Remove a member from a project
// @route   DELETE /api/projects/:id/members/:userId
// @access  Private
exports.removeMember = async (req, res) => {
  try {
    const project = await Project.findById(req.params.id);

    if (!project) {
      return res.status(404).json({ 
        success: false, 
        message: 'Project not found' 
      });
    }

    // Check if user can manage the project
    if (!project.canManage(req.user.id)) {
      return res.status(403).json({ 
        success: false, 
        message: 'You do not have permission to remove members from this project' 
      });
    }

    // Cannot remove the owner
    if (project.owner.toString() === req.params.userId) {
      return res.status(400).json({ 
        success: false, 
        message: 'Cannot remove the project owner' 
      });
    }

    // Remove member
    project.members = project.members.filter(
      member => member.user.toString() !== req.params.userId
    );

    await project.save();
    await project.populate('members.user', 'username email fullName');

    res.status(200).json({
      success: true,
      message: 'Member removed successfully',
      project
    });
  } catch (error) {
    console.error('Remove member error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Error removing member',
      error: error.message 
    });
  }
};

// @desc    Update member role
// @route   PUT /api/projects/:id/members/:userId
// @access  Private
exports.updateMemberRole = async (req, res) => {
  try {
    const { role } = req.body;

    if (!role) {
      return res.status(400).json({ 
        success: false, 
        message: 'Role is required' 
      });
    }

    const project = await Project.findById(req.params.id);

    if (!project) {
      return res.status(404).json({ 
        success: false, 
        message: 'Project not found' 
      });
    }

    // Only owner can update roles
    if (project.owner.toString() !== req.user.id) {
      return res.status(403).json({ 
        success: false, 
        message: 'Only the project owner can update member roles' 
      });
    }

    // Cannot change owner role
    if (project.owner.toString() === req.params.userId) {
      return res.status(400).json({ 
        success: false, 
        message: 'Cannot change the project owner role' 
      });
    }

    // Find and update member
    const member = project.members.find(
      m => m.user.toString() === req.params.userId
    );

    if (!member) {
      return res.status(404).json({ 
        success: false, 
        message: 'Member not found in this project' 
      });
    }

    member.role = role;
    await project.save();
    await project.populate('members.user', 'username email fullName');

    res.status(200).json({
      success: true,
      message: 'Member role updated successfully',
      project
    });
  } catch (error) {
    console.error('Update member role error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Error updating member role',
      error: error.message 
    });
  }
};

// @desc    Search users to add to project
// @route   GET /api/projects/search/users?q=searchQuery
// @access  Private
exports.searchUsers = async (req, res) => {
  try {
    const { q } = req.query;

    if (!q || q.trim().length < 2) {
      return res.status(400).json({ 
        success: false, 
        message: 'Search query must be at least 2 characters' 
      });
    }

    const users = await User.find({
      $or: [
        { username: { $regex: q, $options: 'i' } },
        { email: { $regex: q, $options: 'i' } },
        { fullName: { $regex: q, $options: 'i' } }
      ],
      _id: { $ne: req.user.id } // Exclude current user
    })
    .select('username email fullName avatar')
    .limit(10);

    res.status(200).json({
      success: true,
      count: users.length,
      users
    });
  } catch (error) {
    console.error('Search users error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Error searching users',
      error: error.message 
    });
  }
};

// @desc    Upload file to project
// @route   POST /api/projects/:id/files
// @access  Private
exports.uploadFile = async (req, res) => {
  try {
    // Check if Cloudinary is configured
    if (!process.env.CLOUDINARY_CLOUD_NAME || !process.env.CLOUDINARY_API_KEY || !process.env.CLOUDINARY_API_SECRET) {
      return res.status(500).json({ 
        success: false, 
        message: 'Cloudinary is not configured. Please add CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET to your .env file.' 
      });
    }

    const project = await Project.findById(req.params.id);

    if (!project) {
      return res.status(404).json({ 
        success: false, 
        message: 'Project not found' 
      });
    }

    // Check if user is a member
    if (!project.isMember(req.user.id)) {
      return res.status(403).json({ 
        success: false, 
        message: 'You do not have access to this project' 
      });
    }

    if (!req.file) {
      return res.status(400).json({ 
        success: false, 
        message: 'No file uploaded' 
      });
    }

    // Upload to Cloudinary
    const result = await uploadToCloudinary(req.file.buffer, req.file.originalname);

    // Add file info to project
    const fileData = {
      filename: result.public_id,
      originalName: req.file.originalname,
      path: result.secure_url,
      size: result.bytes,
      fileType: result.resource_type,
      format: result.format,
      uploadedBy: req.user.id,
      uploadedAt: new Date()
    };

    project.files.push(fileData);
    await project.save();
    await project.populate('files.uploadedBy', 'username email');

    res.status(201).json({
      success: true,
      message: 'File uploaded successfully',
      file: project.files[project.files.length - 1]
    });
  } catch (error) {
    console.error('Upload file error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Error uploading file',
      error: error.message 
    });
  }
};

// @desc    Get all files in a project
// @route   GET /api/projects/:id/files
// @access  Private
exports.getFiles = async (req, res) => {
  try {
    const project = await Project.findById(req.params.id)
      .populate('files.uploadedBy', 'username email');

    if (!project) {
      return res.status(404).json({ 
        success: false, 
        message: 'Project not found' 
      });
    }

    // Check if user has access
    const isMember = project.isMember(req.user.id);
    const isPublic = project.visibility === 'public';
    
    if (!isMember && !isPublic) {
      return res.status(403).json({ 
        success: false, 
        message: 'You do not have access to this project' 
      });
    }

    res.status(200).json({
      success: true,
      count: project.files.length,
      files: project.files
    });
  } catch (error) {
    console.error('Get files error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Error fetching files',
      error: error.message 
    });
  }
};

// @desc    Delete file from project
// @route   DELETE /api/projects/:id/files/:fileId
// @access  Private
exports.deleteFile = async (req, res) => {
  try {
    const project = await Project.findById(req.params.id);

    if (!project) {
      return res.status(404).json({ 
        success: false, 
        message: 'Project not found' 
      });
    }

    const file = project.files.id(req.params.fileId);

    if (!file) {
      return res.status(404).json({ 
        success: false, 
        message: 'File not found' 
      });
    }

    // Only file uploader or project managers can delete
    const canManage = project.canManage(req.user.id);
    const isUploader = file.uploadedBy.toString() === req.user.id;

    if (!canManage && !isUploader) {
      return res.status(403).json({ 
        success: false, 
        message: 'You do not have permission to delete this file' 
      });
    }

    // Delete from Cloudinary
    try {
      await cloudinary.uploader.destroy(file.filename);
    } catch (cloudError) {
      console.error('Cloudinary delete error:', cloudError);
      // Continue even if Cloudinary delete fails
    }

    // Remove file from project
    project.files.pull(req.params.fileId);
    await project.save();

    res.status(200).json({
      success: true,
      message: 'File deleted successfully'
    });
  } catch (error) {
    console.error('Delete file error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Error deleting file',
      error: error.message 
    });
  }
};

// @desc    Get file content for preview (text files)
// @route   GET /api/projects/:id/files/:fileId/content
// @access  Private
exports.getFileContent = async (req, res) => {
  try {
    const project = await Project.findById(req.params.id);

    if (!project) {
      return res.status(404).json({ 
        success: false, 
        message: 'Project not found' 
      });
    }

    // Check if user has access
    const isMember = project.isMember(req.user.id);
    const isPublic = project.visibility === 'public';
    
    if (!isMember && !isPublic) {
      return res.status(403).json({ 
        success: false, 
        message: 'You do not have access to this project' 
      });
    }

    const file = project.files.id(req.params.fileId);

    if (!file) {
      return res.status(404).json({ 
        success: false, 
        message: 'File not found' 
      });
    }

    // Fetch file content from Cloudinary
    const response = await fetch(file.path);
    const content = await response.text();

    res.status(200).json({
      success: true,
      content,
      filename: file.originalName
    });
  } catch (error) {
    console.error('Get file content error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Error fetching file content',
      error: error.message 
    });
  }
};

// @desc    Get project contribution analytics
// @route   GET /api/projects/:id/analytics
// @access  Private
exports.getProjectAnalytics = async (req, res) => {
  try {
    const project = await Project.findById(req.params.id)
      .populate('members.user', 'username email fullName avatar');

    if (!project) {
      return res.status(404).json({ 
        success: false, 
        message: 'Project not found' 
      });
    }

    // Check if user has access
    const isMember = project.isMember(req.user.id);
    const isPublic = project.visibility === 'public';
    
    if (!isMember && !isPublic) {
      return res.status(403).json({ 
        success: false, 
        message: 'You do not have access to this project' 
      });
    }

    // Get all notes for this project
    const notes = await Note.find({ project: req.params.id })
      .populate('author', 'username email fullName');

    // Calculate contribution statistics
    const contributionStats = await calculateContributionStats(project, notes);

    res.status(200).json({
      success: true,
      analytics: contributionStats
    });
  } catch (error) {
    console.error('Get analytics error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Error fetching analytics',
      error: error.message 
    });
  }
};

// Helper function to calculate contribution statistics
async function calculateContributionStats(project, notes) {
  const stats = {
    overview: {
      totalMembers: project.members.length,
      totalNotes: notes.length,
      totalFiles: project.files.length,
      projectAge: Math.floor((Date.now() - new Date(project.createdAt).getTime()) / (1000 * 60 * 60 * 24))
    },
    memberContributions: [],
    activityTimeline: {
      lastWeek: 0,
      lastMonth: 0,
      allTime: 0
    },
    topContributors: []
  };

  // Calculate per-member contributions
  const memberStatsMap = new Map();

  project.members.forEach(member => {
    memberStatsMap.set(member.user._id.toString(), {
      user: {
        id: member.user._id,
        username: member.user.username,
        email: member.user.email,
        fullName: member.user.fullName,
        avatar: member.user.avatar
      },
      role: member.role,
      notesCreated: 0,
      filesUploaded: 0,
      totalContributions: 0,
      joinedAt: member.addedAt
    });
  });

  // Count notes per member
  notes.forEach(note => {
    if (note.author && note.author._id) {
      const authorId = note.author._id.toString();
      if (memberStatsMap.has(authorId)) {
        memberStatsMap.get(authorId).notesCreated++;
        memberStatsMap.get(authorId).totalContributions++;
      }
    }
  });

  // Count files per member
  project.files.forEach(file => {
    if (file.uploadedBy) {
      const uploaderId = file.uploadedBy.toString();
      if (memberStatsMap.has(uploaderId)) {
        memberStatsMap.get(uploaderId).filesUploaded++;
        memberStatsMap.get(uploaderId).totalContributions++;
      }
    }
  });

  // Convert map to array and sort by total contributions
  stats.memberContributions = Array.from(memberStatsMap.values())
    .sort((a, b) => b.totalContributions - a.totalContributions);

  // Get top 3 contributors
  stats.topContributors = stats.memberContributions
    .filter(member => member.totalContributions > 0)
    .slice(0, 3)
    .map(member => ({
      username: member.user.username,
      fullName: member.user.fullName,
      contributions: member.totalContributions,
      breakdown: {
        notes: member.notesCreated,
        files: member.filesUploaded
      }
    }));

  // Calculate activity timeline
  const now = Date.now();
  const oneWeekAgo = now - (7 * 24 * 60 * 60 * 1000);
  const oneMonthAgo = now - (30 * 24 * 60 * 60 * 1000);

  notes.forEach(note => {
    const noteTime = new Date(note.createdAt).getTime();
    stats.activityTimeline.allTime++;
    if (noteTime >= oneWeekAgo) stats.activityTimeline.lastWeek++;
    if (noteTime >= oneMonthAgo) stats.activityTimeline.lastMonth++;
  });

  project.files.forEach(file => {
    const fileTime = new Date(file.uploadedAt).getTime();
    stats.activityTimeline.allTime++;
    if (fileTime >= oneWeekAgo) stats.activityTimeline.lastWeek++;
    if (fileTime >= oneMonthAgo) stats.activityTimeline.lastMonth++;
  });

  return stats;
}

// @desc    Enable public sharing for a project
// @route   POST /api/projects/:id/share
// @access  Private (Owner/Admin only)
exports.enableSharing = async (req, res) => {
  try {
    const project = await Project.findById(req.params.id);

    if (!project) {
      return res.status(404).json({ 
        success: false, 
        message: 'Project not found' 
      });
    }

    // Only owner or admin can enable sharing
    if (!project.canManage(req.user.id)) {
      return res.status(403).json({ 
        success: false, 
        message: 'You do not have permission to share this project' 
      });
    }

    // Generate unique share token if not exists
    if (!project.shareToken) {
      project.shareToken = crypto.randomBytes(32).toString('hex');
    }

    // Update share settings
    const { shareExpiresAt, allowedSections } = req.body;
    
    project.shareSettings.isPubliclyShared = true;
    project.shareSettings.sharedAt = new Date();
    
    if (shareExpiresAt) {
      project.shareSettings.shareExpiresAt = new Date(shareExpiresAt);
    } else {
      project.shareSettings.shareExpiresAt = null; // No expiry
    }

    // Update allowed sections if provided
    if (allowedSections) {
      Object.assign(project.shareSettings.allowedSections, allowedSections);
    }

    await project.save();

    // Populate project before sending response
    await project.populate('owner', 'username email fullName avatar');
    await project.populate('members.user', 'username email fullName avatar');

    res.status(200).json({
      success: true,
      message: 'Project sharing enabled successfully',
      project: project,
      shareToken: project.shareToken,
      shareUrl: `${req.protocol}://${req.get('host')}/pages/sharedProject.html?token=${project.shareToken}`
    });
  } catch (error) {
    console.error('Enable sharing error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Error enabling project sharing',
      error: error.message 
    });
  }
};

// @desc    Disable public sharing for a project
// @route   DELETE /api/projects/:id/share
// @access  Private (Owner/Admin only)
exports.disableSharing = async (req, res) => {
  try {
    const project = await Project.findById(req.params.id);

    if (!project) {
      return res.status(404).json({ 
        success: false, 
        message: 'Project not found' 
      });
    }

    // Only owner or admin can disable sharing
    if (!project.canManage(req.user.id)) {
      return res.status(403).json({ 
        success: false, 
        message: 'You do not have permission to manage sharing' 
      });
    }

    project.shareSettings.isPubliclyShared = false;
    await project.save();

    // Populate project before sending response
    await project.populate('owner', 'username email fullName avatar');
    await project.populate('members.user', 'username email fullName avatar');

    res.status(200).json({
      success: true,
      message: 'Project sharing disabled successfully',
      project: project
    });
  } catch (error) {
    console.error('Disable sharing error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Error disabling project sharing',
      error: error.message 
    });
  }
};

// @desc    Get shared project by token (public access, no auth)
// @route   GET /api/projects/shared/:token
// @access  Public
exports.getSharedProject = async (req, res) => {
  try {
    const project = await Project.findOne({ shareToken: req.params.token })
      .populate('owner', 'username email fullName avatar')
      .populate('members.user', 'username fullName avatar')
      .populate('files.uploadedBy', 'username');

    if (!project) {
      return res.status(404).json({ 
        success: false, 
        message: 'Shared project not found or link is invalid' 
      });
    }

    // Check if sharing is enabled
    if (!project.shareSettings.isPubliclyShared) {
      return res.status(403).json({ 
        success: false, 
        message: 'This project is no longer publicly shared' 
      });
    }

    // Check if share link has expired
    if (project.shareSettings.shareExpiresAt && new Date() > project.shareSettings.shareExpiresAt) {
      return res.status(403).json({ 
        success: false, 
        message: 'This share link has expired' 
      });
    }

    // Get notes if allowed
    let notes = [];
    if (project.shareSettings.allowedSections.notes) {
      notes = await Note.find({ project: project._id })
        .populate('author', 'username fullName')
        .sort({ isPinned: -1, createdAt: -1 });
    }

    // Filter data based on allowed sections
    const sharedData = {
      _id: project._id,
      name: project.name,
      owner: project.owner,
      createdAt: project.createdAt,
      updatedAt: project.updatedAt
    };

    if (project.shareSettings.allowedSections.overview) {
      sharedData.description = project.description;
      sharedData.status = project.status;
      sharedData.tags = project.tags;
    }

    if (project.shareSettings.allowedSections.members) {
      sharedData.members = project.members;
    }

    if (project.shareSettings.allowedSections.notes) {
      sharedData.notes = notes;
    }

    if (project.shareSettings.allowedSections.files) {
      sharedData.files = project.files;
    }

    sharedData.shareSettings = {
      allowedSections: project.shareSettings.allowedSections,
      sharedAt: project.shareSettings.sharedAt
    };

    res.status(200).json({
      success: true,
      project: sharedData,
      isSharedView: true
    });
  } catch (error) {
    console.error('Get shared project error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Error fetching shared project',
      error: error.message 
    });
  }
};

// @desc    Update share settings
// @route   PUT /api/projects/:id/share/settings
// @access  Private (Owner/Admin only)
exports.updateShareSettings = async (req, res) => {
  try {
    const project = await Project.findById(req.params.id);

    if (!project) {
      return res.status(404).json({ 
        success: false, 
        message: 'Project not found' 
      });
    }

    // Only owner or admin can update share settings
    if (!project.canManage(req.user.id)) {
      return res.status(403).json({ 
        success: false, 
        message: 'You do not have permission to manage sharing' 
      });
    }

    const { shareExpiresAt, allowedSections } = req.body;

    // Update expiry
    if (shareExpiresAt !== undefined) {
      if (shareExpiresAt === null) {
        project.shareSettings.shareExpiresAt = null;
      } else {
        project.shareSettings.shareExpiresAt = new Date(shareExpiresAt);
      }
    }

    // Update allowed sections
    if (allowedSections) {
      Object.assign(project.shareSettings.allowedSections, allowedSections);
    }

    await project.save();

    // Populate project before sending response
    await project.populate('owner', 'username email fullName avatar');
    await project.populate('members.user', 'username email fullName avatar');

    res.status(200).json({
      success: true,
      message: 'Share settings updated successfully',
      project: project
    });
  } catch (error) {
    console.error('Update share settings error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Error updating share settings',
      error: error.message 
    });
  }
};
