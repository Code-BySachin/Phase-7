// Browse Public Projects page functionality
let allProjects = [];
let filteredProjects = [];

document.addEventListener('DOMContentLoaded', async () => {
  // Protect this route
  protectRoute();
  checkAuth();

  // Load public projects
  await loadPublicProjects();

  // Set up search and filter
  const searchInput = document.getElementById('searchInput');
  const filterStatus = document.getElementById('filterStatus');

  searchInput.addEventListener('input', applyFilters);
  filterStatus.addEventListener('change', applyFilters);
});

async function loadPublicProjects() {
  try {
    const response = await getPublicProjects();
    allProjects = response.projects || [];
    filteredProjects = [...allProjects];
    displayProjects();
  } catch (error) {
    console.error('Load public projects error:', error);
    showAlert(error.message || 'Failed to load public projects', 'error');
    document.getElementById('projectsContainer').innerHTML = `
      <div style="text-align: center; padding: 3rem;">
        <p style="color: var(--error); font-size: 1.1rem;">❌ ${error.message || 'Failed to load projects'}</p>
        <button onclick="loadPublicProjects()" class="btn-primary" style="margin-top: 1rem;">Try Again</button>
      </div>
    `;
  }
}

function applyFilters() {
  const searchQuery = document.getElementById('searchInput').value.toLowerCase();
  const statusFilter = document.getElementById('filterStatus').value;

  filteredProjects = allProjects.filter(project => {
    // Search filter
    const matchesSearch = !searchQuery || 
      project.name.toLowerCase().includes(searchQuery) ||
      project.description.toLowerCase().includes(searchQuery) ||
      (project.tags && project.tags.some(tag => tag.toLowerCase().includes(searchQuery)));

    // Status filter
    const matchesStatus = !statusFilter || project.status === statusFilter;

    return matchesSearch && matchesStatus;
  });

  displayProjects();
}

function displayProjects() {
  const container = document.getElementById('projectsContainer');

  if (filteredProjects.length === 0) {
    container.innerHTML = `
      <div style="text-align: center; padding: 3rem;">
        <div style="font-size: 4rem; margin-bottom: 1rem;">🔍</div>
        <h2 style="color: var(--text-light); margin-bottom: 0.5rem;">No public projects found</h2>
        <p style="color: var(--text-light);">Try adjusting your search or filters</p>
      </div>
    `;
    return;
  }

  container.innerHTML = `
    <div class="projects-grid">
      ${filteredProjects.map(project => createProjectCard(project)).join('')}
    </div>
  `;
}

function createProjectCard(project) {
  const currentUser = AuthService.getUser();
  const projectMembers = Array.isArray(project.members) ? project.members : [];
  const isMember = projectMembers.some(m => m.user && m.user._id === currentUser.id);
  const isOwner = project.owner && project.owner._id === currentUser.id;
  const ownerName = project.owner ? (project.owner.fullName || project.owner.username || 'Unknown owner') : 'Unknown owner';

  return `
    <div class="project-card">
      <div class="project-card-header">
        <div class="project-card-title-row">
          <h3 class="project-card-title">
            <a href="/pages/projectDetails.html?id=${project._id}" style="text-decoration: none; color: inherit;">
              ${escapeHtml(project.name || 'Untitled Project')}
            </a>
          </h3>
          ${getStatusBadge(project.status)}
        </div>
      </div>

      <div class="project-card-body">
        <p class="project-description">${escapeHtml(project.description || '')}</p>

        <div class="project-meta-row">
          <span>👤 ${escapeHtml(ownerName)}</span>
          <span>👥 ${projectMembers.length} member${projectMembers.length !== 1 ? 's' : ''}</span>
          <span>🌐 ${escapeHtml(project.visibility || 'Public')}</span>
        </div>

        ${project.tags && project.tags.length > 0 ? `
          <div class="project-tags">
            ${project.tags.slice(0, 3).map(tag => `<span class="project-tag">${escapeHtml(tag)}</span>`).join('')}
            ${project.tags.length > 3 ? `<span class="project-tag">+${project.tags.length - 3}</span>` : ''}
          </div>
        ` : ''}

        <div class="project-footer">
          <a href="/pages/projectDetails.html?id=${project._id}" class="btn-primary" style="text-decoration: none;">
            ${isMember ? 'View Project' : 'View Details'}
          </a>
          <div class="project-members">
            ${isMember ? `<span class="project-membership-badge">✓ ${isOwner ? 'Owner' : 'Member'}</span>` : ''}
          </div>
        </div>
      </div>
    </div>
  `;
}

function getStatusBadge(status) {
  const statusConfig = {
    planning: { label: 'Planning', className: 'status-planning' },
    'in-progress': { label: 'In Progress', className: 'status-in-progress' },
    'on-hold': { label: 'On Hold', className: 'status-on-hold' },
    completed: { label: 'Completed', className: 'status-completed' },
    archived: { label: 'Archived', className: 'status-archived' }
  };

  const config = statusConfig[status] || { label: 'Unknown', className: 'status-archived' };

  return `<span class="project-status ${config.className}">${config.label}</span>`;
}

function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}
