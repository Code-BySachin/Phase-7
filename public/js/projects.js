// Project API utility functions

// Create a new project
async function createProject(projectData) {
  const data = await apiRequest(`${API_URL}/projects`, {
    method: 'POST',
    headers: AuthService.getAuthHeaders(),
    body: JSON.stringify(projectData)
  });
  return data;
}

// Get all user's projects
async function getMyProjects() {
  const data = await apiRequest(`${API_URL}/projects`, {
    method: 'GET',
    headers: AuthService.getAuthHeaders()
  });
  return data;
}

// Get all public projects
async function getPublicProjects() {
  const data = await apiRequest(`${API_URL}/projects/public/all`, {
    method: 'GET',
    headers: AuthService.getAuthHeaders()
  });
  return data;
}

// Get a single project by ID
async function getProject(projectId) {
  const data = await apiRequest(`${API_URL}/projects/${projectId}`, {
    method: 'GET',
    headers: AuthService.getAuthHeaders()
  });
  return data;
}

// Update a project
async function updateProject(projectId, projectData) {
  const data = await apiRequest(`${API_URL}/projects/${projectId}`, {
    method: 'PUT',
    headers: AuthService.getAuthHeaders(),
    body: JSON.stringify(projectData)
  });
  return data;
}

// Delete a project
async function deleteProject(projectId) {
  const data = await apiRequest(`${API_URL}/projects/${projectId}`, {
    method: 'DELETE',
    headers: AuthService.getAuthHeaders()
  });
  return data;
}

// Add a member to a project
async function addProjectMember(projectId, userId, role = 'member') {
  const data = await apiRequest(`${API_URL}/projects/${projectId}/members`, {
    method: 'POST',
    headers: AuthService.getAuthHeaders(),
    body: JSON.stringify({ userId, role })
  });
  return data;
}

// Remove a member from a project
async function removeProjectMember(projectId, userId) {
  const data = await apiRequest(`${API_URL}/projects/${projectId}/members/${userId}`, {
    method: 'DELETE',
    headers: AuthService.getAuthHeaders()
  });
  return data;
}

// Update member role
async function updateMemberRole(projectId, userId, role) {
  const data = await apiRequest(`${API_URL}/projects/${projectId}/members/${userId}`, {
    method: 'PUT',
    headers: AuthService.getAuthHeaders(),
    body: JSON.stringify({ role })
  });
  return data;
}

// Search users
async function searchUsers(query) {
  const data = await apiRequest(`${API_URL}/projects/search/users?q=${encodeURIComponent(query)}`, {
    method: 'GET',
    headers: AuthService.getAuthHeaders()
  });
  return data;
}

// Helper functions for project UI
function getStatusBadge(status) {
  const statusMap = {
    'planning': { class: 'status-planning', label: 'Planning' },
    'in-progress': { class: 'status-in-progress', label: 'In Progress' },
    'on-hold': { class: 'status-on-hold', label: 'On Hold' },
    'completed': { class: 'status-completed', label: 'Completed' },
    'archived': { class: 'status-archived', label: 'Archived' }
  };
  
  const statusInfo = statusMap[status] || statusMap['planning'];
  return `<span class="project-status ${statusInfo.class}">${statusInfo.label}</span>`;
}

function getRoleBadge(role) {
  const roleMap = {
    'owner': { class: 'role-owner', label: 'Owner' },
    'admin': { class: 'role-admin', label: 'Admin' },
    'member': { class: 'role-member', label: 'Member' },
    'viewer': { class: 'role-viewer', label: 'Viewer' }
  };
  
  const roleInfo = roleMap[role] || roleMap['member'];
  return `<span class="member-role ${roleInfo.class}">${roleInfo.label}</span>`;
}

function formatDate(dateString) {
  const date = new Date(dateString);
  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });
}

function formatDateShort(dateString) {
  const date = new Date(dateString);
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  });
}

function getInitials(name) {
  if (!name) return '?';
  const parts = name.split(' ');
  if (parts.length >= 2) {
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }
  return name.substring(0, 2).toUpperCase();
}

function truncateText(text, maxLength) {
  if (text.length <= maxLength) return text;
  return text.substring(0, maxLength) + '...';
}

function calculateDaysActive(createdAt) {
  const created = new Date(createdAt);
  const now = new Date();
  const diffTime = Math.abs(now - created);
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  return diffDays;
}
