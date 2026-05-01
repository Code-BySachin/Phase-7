// Projects List page functionality
let allProjects = [];

document.addEventListener('DOMContentLoaded', async () => {
  // Protect this route
  protectRoute();
  checkAuth();

  // Load projects
  await loadProjects();

  // Set up search and filter
  const searchInput = document.getElementById('searchInput');
  const filterStatus = document.getElementById('filterStatus');

  searchInput.addEventListener('input', filterProjects);
  filterStatus.addEventListener('change', filterProjects);
});

async function loadProjects() {
  const container = document.getElementById('projectsContainer');

  try {
    const response = await getMyProjects();
    allProjects = response.projects || [];

    displayProjects(allProjects);

  } catch (error) {
    console.error('Load projects error:', error);
    container.innerHTML = `
      <div class="empty-state">
        <div class="empty-state-icon">⚠️</div>
        <p>Failed to load projects</p>
        <p style="font-size: 0.9rem; color: var(--error);">${error.message}</p>
        <button onclick="loadProjects()" class="btn-primary">Retry</button>
      </div>
    `;
  }
}

function displayProjects(projects) {
  const container = document.getElementById('projectsContainer');

  if (projects.length === 0) {
    container.innerHTML = `
      <div class="empty-state">
        <div class="empty-state-icon">📁</div>
        <p>No projects found</p>
        <p>Get started by creating your first project!</p>
        <a href="/pages/createProject.html" class="btn-primary">Create New Project</a>
      </div>
    `;
    return;
  }

  const projectsHTML = projects.map(project => {
    const role = project.members.find(m => m.user._id === AuthService.getUser()?.id)?.role || 'member';
    const memberCount = project.members.length;
    
    return `
      <div class="project-card" onclick="viewProject('${project._id}')">
        <div class="project-card-header">
          <h3 class="project-card-title">${escapeHtml(project.name)}</h3>
          <div class="project-card-meta">
            <span>Owner: ${escapeHtml(project.owner.username)}</span>
            <span>•</span>
            <span>Updated: ${formatDateShort(project.updatedAt)}</span>
          </div>
        </div>
        <div class="project-card-body">
          <p class="project-description">${escapeHtml(project.description)}</p>
          
          ${project.tags && project.tags.length > 0 ? `
            <div class="project-tags">
              ${project.tags.slice(0, 3).map(tag => `
                <span class="project-tag">${escapeHtml(tag)}</span>
              `).join('')}
              ${project.tags.length > 3 ? `<span class="project-tag">+${project.tags.length - 3}</span>` : ''}
            </div>
          ` : ''}
          
          <div class="project-footer">
            <div class="project-members">
              <span>👥</span>
              <span>${memberCount} member${memberCount !== 1 ? 's' : ''}</span>
            </div>
            ${getStatusBadge(project.status)}
          </div>
        </div>
      </div>
    `;
  }).join('');

  container.innerHTML = `<div class="projects-grid">${projectsHTML}</div>`;
}

function filterProjects() {
  const searchQuery = document.getElementById('searchInput').value.toLowerCase();
  const statusFilter = document.getElementById('filterStatus').value;

  let filtered = allProjects;

  // Filter by search query
  if (searchQuery) {
    filtered = filtered.filter(project => 
      project.name.toLowerCase().includes(searchQuery) ||
      project.description.toLowerCase().includes(searchQuery) ||
      (project.tags && project.tags.some(tag => tag.toLowerCase().includes(searchQuery)))
    );
  }

  // Filter by status
  if (statusFilter) {
    filtered = filtered.filter(project => project.status === statusFilter);
  }

  displayProjects(filtered);
}

function viewProject(projectId) {
  window.location.href = `/pages/projectDetails.html?id=${projectId}`;
}

function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}
