// Dashboard page functionality
let currentUserProfile = null;

document.addEventListener('DOMContentLoaded', async () => {
  // Protect this route - redirect to login if not authenticated
  protectRoute();

  // Check authentication and update navbar
  checkAuth();

  // Load user profile data
  await loadUserProfile();

  // Load projects data
  await loadDashboardProjects();

  // Set up profile editing
  setupProfileEdit();
});

async function loadUserProfile() {
  try {
    const user = await getCurrentUser();

    if (user) {
      currentUserProfile = user;
      renderUserProfile(user);
    }
  } catch (error) {
    console.error('Error loading user profile:', error);
    showAlert('Error loading profile data', 'error');
    
    // If token is invalid, redirect to login
    if (error.message.includes('token') || error.message.includes('401')) {
      AuthService.removeToken();
      window.location.href = '/pages/login.html';
    }
  }
}

function renderUserProfile(user) {
  const welcomeMessage = document.getElementById('welcomeMessage');
  if (welcomeMessage) {
    welcomeMessage.textContent = `Hello, ${user.fullName || user.username}! Here's an overview of your CollabSphere activity.`;
  }

  const profileUsername = document.getElementById('profileUsername');
  const profileEmail = document.getElementById('profileEmail');
  const profileFullName = document.getElementById('profileFullName');
  const profileBio = document.getElementById('profileBio');
  const profileCreatedAt = document.getElementById('profileCreatedAt');

  if (profileUsername) profileUsername.textContent = user.username || '-';
  if (profileEmail) profileEmail.textContent = user.email || '-';
  if (profileFullName) profileFullName.textContent = user.fullName || 'Not set';
  if (profileBio) profileBio.textContent = user.bio || 'Not set';

  if (profileCreatedAt && user.createdAt) {
    const date = new Date(user.createdAt);
    profileCreatedAt.textContent = date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  }
}

function setupProfileEdit() {
  const editProfileBtn = document.getElementById('editProfileBtn');
  const editProfileForm = document.getElementById('editProfileForm');

  if (editProfileBtn) {
    editProfileBtn.addEventListener('click', openEditProfileModal);
  }

  if (editProfileForm) {
    editProfileForm.addEventListener('submit', handleEditProfileSubmit);
  }

  const editProfileModal = document.getElementById('editProfileModal');
  if (editProfileModal) {
    editProfileModal.addEventListener('click', (event) => {
      if (event.target === editProfileModal) {
        closeEditProfileModal();
      }
    });
  }
}

function openEditProfileModal() {
  if (!currentUserProfile) return;

  document.getElementById('editProfileUsername').value = currentUserProfile.username || '';
  document.getElementById('editProfileFullName').value = currentUserProfile.fullName || '';
  document.getElementById('editProfileBio').value = currentUserProfile.bio || '';
  document.getElementById('editProfileModal').style.display = 'flex';
}

function closeEditProfileModal() {
  const modal = document.getElementById('editProfileModal');
  if (modal) {
    modal.style.display = 'none';
  }
}

async function handleEditProfileSubmit(event) {
  event.preventDefault();

  const payload = {
    username: document.getElementById('editProfileUsername').value.trim(),
    fullName: document.getElementById('editProfileFullName').value.trim(),
    bio: document.getElementById('editProfileBio').value.trim()
  };

  try {
    setButtonLoading('saveProfileBtn', true, 'Saving...');

    const response = await updateProfile(payload);
    currentUserProfile = response.user;

    renderUserProfile(currentUserProfile);
    checkAuth();
    closeEditProfileModal();
    showAlert('Profile updated successfully', 'success');
  } catch (error) {
    console.error('Error updating profile:', error);
    showAlert(error.message || 'Failed to update profile', 'error');
  } finally {
    setButtonLoading('saveProfileBtn', false);
  }
}

async function loadDashboardProjects() {
  const projectsList = document.getElementById('projectsList');
  const projectCount = document.getElementById('projectCount');
  const notesCount = document.getElementById('notesCount');
  const codeSnippetsCount = document.getElementById('codeSnippetsCount');
  const totalMembers = document.getElementById('totalMembers');

  try {
    // Import projects.js functions by loading it first
    const response = await fetch(`${API_URL}/projects`, {
      method: 'GET',
      headers: AuthService.getAuthHeaders()
    });

    const data = await response.json();
    
    if (!response.ok) {
      throw new Error(data.message || 'Failed to load projects');
    }

    const projects = data.projects || [];

    // Update project count
    if (projectCount) {
      projectCount.textContent = projects.length;
    }

    // Update note and code snippet counts across all projects
    const noteCounts = await Promise.all(
      projects.map((project) => getProjectNoteCount(project._id))
    );
    const totalNotes = noteCounts.reduce((sum, count) => sum + count, 0);

    const codeExtensions = new Set([
      'js', 'jsx', 'ts', 'tsx', 'py', 'java', 'c', 'cpp', 'cs', 'rb', 'php', 'go', 'rs',
      'swift', 'kt', 'html', 'css', 'json', 'xml', 'md', 'sql', 'sh', 'yml', 'yaml'
    ]);

    const totalCodeSnippets = projects.reduce((sum, project) => {
      if (!Array.isArray(project.files)) return sum;

      const codeFiles = project.files.filter((file) => {
        const format = typeof file.format === 'string' ? file.format.toLowerCase() : '';
        if (codeExtensions.has(format)) return true;

        const originalName = typeof file.originalName === 'string' ? file.originalName.toLowerCase() : '';
        const ext = originalName.includes('.') ? originalName.split('.').pop() : '';
        return codeExtensions.has(ext);
      });

      return sum + codeFiles.length;
    }, 0);

    if (notesCount) {
      notesCount.textContent = totalNotes;
    }

    if (codeSnippetsCount) {
      codeSnippetsCount.textContent = totalCodeSnippets;
    }

    // Calculate total unique team members across all projects
    if (totalMembers) {
      const allMemberIds = new Set();
      projects.forEach(project => {
        project.members.forEach(member => {
          allMemberIds.add(member.user._id || member.user);
        });
      });
      totalMembers.textContent = allMemberIds.size;
    }

    // Display projects
    if (projects.length === 0) {
      projectsList.innerHTML = `
        <div class="empty-state">
          <p>No projects yet</p>
          <a href="/pages/createProject.html" class="btn-primary">Create Your First Project</a>
        </div>
      `;
    } else {
      // Show recent 3 projects
      const recentProjects = projects.slice(0, 3);
      projectsList.innerHTML = `
        <div style="display: flex; flex-direction: column; gap: 1rem;">
          ${recentProjects.map(project => `
            <div style="padding: 1rem; background-color: var(--light-bg); border-radius: 0.5rem; cursor: pointer; transition: background-color 0.3s;" onclick="window.location.href='/pages/projectDetails.html?id=${project._id}'">
              <div style="display: flex; justify-content: space-between; align-items: start; margin-bottom: 0.5rem;">
                <h4 style="margin: 0; color: var(--text-dark);">${escapeHtml(project.name)}</h4>
                <span class="project-status ${getStatusClass(project.status)}" style="font-size: 0.75rem; padding: 0.2rem 0.6rem;">${getStatusLabel(project.status)}</span>
              </div>
              <p style="color: var(--text-light); font-size: 0.9rem; margin: 0.5rem 0;">${truncateText(project.description, 80)}</p>
              <div style="display: flex; gap: 1rem; font-size: 0.85rem; color: var(--text-light);">
                <span>👥 ${project.members.length} members</span>
                <span>•</span>
                <span>Updated ${formatDateShort(project.updatedAt)}</span>
              </div>
            </div>
          `).join('')}
        </div>
        ${projects.length > 3 ? `
          <a href="/pages/projects.html" style="display: block; text-align: center; margin-top: 1rem; color: var(--primary-color); text-decoration: none; font-weight: 600;">
            View all ${projects.length} projects →
          </a>
        ` : ''}
      `;
    }

  } catch (error) {
    console.error('Error loading projects:', error);

    if (projectCount) projectCount.textContent = '0';
    if (notesCount) notesCount.textContent = '0';
    if (codeSnippetsCount) codeSnippetsCount.textContent = '0';
    if (totalMembers) totalMembers.textContent = '0';

    projectsList.innerHTML = `
      <div style="text-align: center; padding: 1rem; color: var(--error);">
        <p>Failed to load projects</p>
        <button onclick="loadDashboardProjects()" class="btn-primary" style="margin-top: 0.5rem; padding: 0.5rem 1rem;">Retry</button>
      </div>
    `;
  }
}

async function getProjectNoteCount(projectId) {
  try {
    const response = await fetch(`${API_URL}/projects/${projectId}/notes`, {
      method: 'GET',
      headers: AuthService.getAuthHeaders()
    });

    const data = await response.json();

    if (!response.ok) {
      return 0;
    }

    if (typeof data.count === 'number') {
      return data.count;
    }

    return Array.isArray(data.notes) ? data.notes.length : 0;
  } catch (error) {
    console.error(`Error loading notes for project ${projectId}:`, error);
    return 0;
  }
}

// Helper functions
function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

function truncateText(text, maxLength) {
  if (text.length <= maxLength) return escapeHtml(text);
  return escapeHtml(text.substring(0, maxLength)) + '...';
}

function formatDateShort(dateString) {
  const date = new Date(dateString);
  const now = new Date();
  const diffTime = Math.abs(now - date);
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  
  if (diffDays === 0) return 'today';
  if (diffDays === 1) return 'yesterday';
  if (diffDays < 7) return `${diffDays} days ago`;
  if (diffDays < 30) return `${Math.floor(diffDays / 7)} weeks ago`;
  
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: date.getFullYear() !== now.getFullYear() ? 'numeric' : undefined
  });
}

function getStatusLabel(status) {
  const statusMap = {
    'planning': 'Planning',
    'in-progress': 'In Progress',
    'on-hold': 'On Hold',
    'completed': 'Completed',
    'archived': 'Archived'
  };
  return statusMap[status] || 'Unknown';
}

function getStatusClass(status) {
  return `status-${status}`;
}
