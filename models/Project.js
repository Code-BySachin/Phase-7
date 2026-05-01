const mongoose = require('mongoose');

const projectSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Please provide a project name'],
    trim: true,
    minlength: [3, 'Project name must be at least 3 characters long'],
    maxlength: [100, 'Project name cannot exceed 100 characters']
  },
  description: {
    type: String,
    required: [true, 'Please provide a project description'],
    trim: true,
    maxlength: [1000, 'Description cannot exceed 1000 characters']
  },
  owner: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  members: [{
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    role: {
      type: String,
      enum: ['owner', 'admin', 'member', 'viewer'],
      default: 'member'
    },
    addedAt: {
      type: Date,
      default: Date.now
    }
  }],
  status: {
    type: String,
    enum: ['planning', 'in-progress', 'on-hold', 'completed', 'archived'],
    default: 'planning'
  },
  visibility: {
    type: String,
    enum: ['private', 'team', 'public'],
    default: 'private'
  },
  tags: [{
    type: String,
    trim: true,
    maxlength: 30
  }],
  notes: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Note'
  }],
  files: [{
    filename: String,
    originalName: String,
    path: String,
    size: Number,
    fileType: String,  // resource_type from Cloudinary (image, video, raw, etc.)
    format: String,    // file format/extension
    uploadedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    uploadedAt: {
      type: Date,
      default: Date.now
    }
  }],
  shareToken: {
    type: String,
    unique: true,
    sparse: true,  // Allows multiple documents without this field
    default: null
  },
  shareSettings: {
    isPubliclyShared: {
      type: Boolean,
      default: false
    },
    sharedAt: {
      type: Date,
      default: null
    },
    shareExpiresAt: {
      type: Date,
      default: null
    },
    allowedSections: {
      overview: { type: Boolean, default: true },
      members: { type: Boolean, default: true },
      notes: { type: Boolean, default: true },
      files: { type: Boolean, default: true },
      analytics: { type: Boolean, default: false }
    }
  },
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
});

// Update the updatedAt field before saving
projectSchema.pre('save', function(next) {
  this.updatedAt = Date.now();
  next();
});

// Add owner as a member with 'owner' role when project is created
projectSchema.pre('save', function(next) {
  if (this.isNew) {
    // Check if owner is not already in members
    const ownerExists = this.members.some(
      member => member.user.toString() === this.owner.toString()
    );
    
    if (!ownerExists) {
      this.members.push({
        user: this.owner,
        role: 'owner',
        addedAt: new Date()
      });
    }
  }
  next();
});

// Method to check if a user is a member of the project
projectSchema.methods.isMember = function(userId) {
  return this.members.some(member => {
    // Handle both populated and unpopulated user references
    const memberId = member.user._id ? member.user._id.toString() : member.user.toString();
    return memberId === userId.toString();
  });
};

// Method to check if a user is owner or admin
projectSchema.methods.canManage = function(userId) {
  const member = this.members.find(m => {
    // Handle both populated and unpopulated user references
    const memberId = m.user._id ? m.user._id.toString() : m.user.toString();
    return memberId === userId.toString();
  });
  return member && (member.role === 'owner' || member.role === 'admin');
};

// Method to get member role
projectSchema.methods.getMemberRole = function(userId) {
  const member = this.members.find(m => {
    // Handle both populated and unpopulated user references
    const memberId = m.user._id ? m.user._id.toString() : m.user.toString();
    return memberId === userId.toString();
  });
  return member ? member.role : null;
};

module.exports = mongoose.model('Project', projectSchema);
