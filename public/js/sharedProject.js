// Shared Project View (Public Access)
let sharedProject = null;
let activeSharedProjectTab = 'code';

const SHARED_TAB_SECTIONS = {
  code: ['files', 'details'],
  documentation: ['notes'],
  analysis: ['analytics'],
  members: ['members'],
  settings: ['details']
};

document.addEventListener('DOMContentLoaded', async () => {
  // Get share token from URL
  const urlParams = new URLSearchParams(window.location.search);
  const token = urlParams.get('token');

  if (!token) {
    showError('Invalid share link. No token provided.');
    return;
  }

  // Load shared project
  await loadSharedProject(token);
});

async function loadSharedProject(token) {
  try {
    const response = await fetch(`/api/projects/shared/${token}`);
    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || 'Failed to load shared project');
    }

    sharedProject = data.project;

    // Hide loading, show content
    document.getElementById('loadingContainer').style.display = 'none';
    document.getElementById('projectContent').style.display = 'block';

    // Display project content based on allowed sections
    displayProjectHeader(sharedProject);
    displayStats(sharedProject);
    
    if (sharedProject.shareSettings.allowedSections.overview) {
      displayProjectOverview(sharedProject);
    }
    
    if (sharedProject.shareSettings.allowedSections.members) {
      displayTeamMembers(sharedProject);
    }
    
    if (sharedProject.shareSettings.allowedSections.notes) {
      displayNotes(sharedProject.notes || []);
    }
    
    if (sharedProject.shareSettings.allowedSections.files) {
      displayFiles(sharedProject.files || []);
    }

    const sectionAvailability = {
      details: !!sharedProject.shareSettings.allowedSections.overview,
      members: !!sharedProject.shareSettings.allowedSections.members,
      notes: !!sharedProject.shareSettings.allowedSections.notes,
      files: !!sharedProject.shareSettings.allowedSections.files,
      analytics: true
    };

    document.querySelectorAll('#sharedProjectContentGrid [data-project-section]').forEach(section => {
      const key = section.dataset.projectSection;
      section.dataset.sharedAvailable = sectionAvailability[key] ? 'true' : 'false';
    });

    setupSharedProjectTabs();
    switchSharedProjectTab('code');

  } catch (error) {
    console.error('Load shared project error:', error);
    showError(error.message || 'Failed to load shared project');
  }
}

function setupSharedProjectTabs() {
  document.querySelectorAll('#sharedProjectNavTabs .project-nav-tab').forEach(tab => {
    tab.addEventListener('click', () => {
      const tabKey = tab.dataset.projectTab;
      switchSharedProjectTab(tabKey);
    });
  });
}

function switchSharedProjectTab(tabKey) {
  const grid = document.getElementById('sharedProjectContentGrid');
  const allowedSections = SHARED_TAB_SECTIONS[tabKey] || SHARED_TAB_SECTIONS.code;

  activeSharedProjectTab = tabKey;

  document.querySelectorAll('#sharedProjectNavTabs .project-nav-tab').forEach(tab => {
    const isActive = tab.dataset.projectTab === tabKey;
    tab.classList.toggle('is-active', isActive);
    tab.setAttribute('aria-selected', isActive ? 'true' : 'false');

    const sectionMap = SHARED_TAB_SECTIONS[tab.dataset.projectTab] || [];
    const hasVisibleSection = sectionMap.some(section => {
      const card = document.querySelector(`[data-project-section="${section}"]`);
      return card && card.dataset.sharedAvailable === 'true';
    });

    tab.style.display = hasVisibleSection ? '' : 'none';
  });

  document.querySelectorAll('#sharedProjectContentGrid [data-project-section]').forEach(section => {
    const sectionKey = section.dataset.projectSection;
    const isAvailable = section.dataset.sharedAvailable === 'true';
    const isAllowed = allowedSections.includes(sectionKey);
    section.style.display = isAllowed && isAvailable ? '' : 'none';
  });

  if (grid) {
    grid.classList.toggle('project-code-layout', tabKey === 'code');
  }
}

function displayProjectHeader(project) {
  const headerContainer = document.getElementById('projectHeader');
  
  headerContainer.innerHTML = `
    <div class="project-detail-header">
      <div style="display: flex; justify-content: space-between; align-items: start; flex-wrap: wrap; gap: 1rem;">
        <div>
          <h1 class="project-detail-title">${escapeHtml(project.name)}</h1>
          <div class="project-detail-meta">
            <span>👤 Owner: ${escapeHtml(project.owner.username)}</span>
            <span>•</span>
            <span>📅 Created: ${formatDateShort(project.createdAt)}</span>
            <span>•</span>
            <span>🔄 Updated: ${formatDateShort(project.updatedAt)}</span>
          </div>
          <div style="margin-top: 0.75rem; padding: 0.5rem 1rem; background: #fef3c7; border-left: 4px solid #f59e0b; border-radius: 0.25rem;">
            <p style="margin: 0; color: #92400e; font-size: 0.9rem;">
              📖 <strong>Read-Only View</strong> - This is a publicly shared project. 
              <a href="/pages/register.html" style="color: #b45309; text-decoration: underline;">Sign up</a> to create your own projects.
            </p>
          </div>
        </div>
        ${project.status ? `<div>${getStatusBadge(project.status)}</div>` : ''}
      </div>
    </div>
  `;
}

function displayProjectOverview(project) {
  const card = document.getElementById('overviewCard');
  const container = document.getElementById('projectOverview');
  
  card.style.display = 'block';
  
  container.innerHTML = `
    ${project.description ? `
      <div class="detail-row">
        <span class="detail-label">Description</span>
      </div>
      <p style="color: var(--text-light); line-height: 1.6; margin-bottom: 1rem;">${escapeHtml(project.description)}</p>
    ` : ''}
    
    ${project.status ? `
      <div class="detail-row">
        <span class="detail-label">Status</span>
        <span class="detail-value">${getStatusLabel(project.status)}</span>
      </div>
    ` : ''}
    
    ${project.tags && project.tags.length > 0 ? `
      <div class="detail-row">
        <span class="detail-label">Tags</span>
      </div>
      <div class="tags-container">
        ${project.tags.map(tag => `<span class="tag">${escapeHtml(tag)}</span>`).join('')}
      </div>
    ` : ''}
  `;
}

function displayTeamMembers(project) {
  const card = document.getElementById('membersCard');
  const container = document.getElementById('teamMembers');
  
  card.style.display = 'block';
  
  if (!project.members || project.members.length === 0) {
    container.innerHTML = '<p style="text-align: center; color: var(--text-light); padding: 1rem;">No team members information available</p>';
    return;
  }

  container.innerHTML = `
    <div class="members-list">
      ${project.members.map(member => `
        <div class="member-item">
          <div class="member-avatar">${getInitials(member.user.fullName || member.user.username)}</div>
          <div class="member-info">
            <div class="member-name">${escapeHtml(member.user.fullName || member.user.username)}</div>
            <div class="member-email">@${escapeHtml(member.user.username)}</div>
          </div>
          <span class="member-role ${member.role}">${member.role}</span>
        </div>
      `).join('')}
    </div>
  `;
}

function displayStats(project) {
  const memberCount = project.members ? project.members.length : 0;
  const noteCount = project.notes ? project.notes.length : 0;
  const fileCount = project.files ? project.files.length : 0;
  const daysActive = Math.floor((Date.now() - new Date(project.createdAt).getTime()) / (1000 * 60 * 60 * 24));

  document.getElementById('memberCount').textContent = memberCount;
  document.getElementById('noteCount').textContent = noteCount;
  document.getElementById('fileCount').textContent = fileCount;
  document.getElementById('daysActive').textContent = daysActive;
}

function displayNotes(notes) {
  const card = document.getElementById('notesCard');
  const container = document.getElementById('notesContainer');
  
  card.style.display = 'block';
  
  if (notes.length === 0) {
    container.innerHTML = '<p style="text-align: center; color: var(--text-light); padding: 2rem;">No notes available</p>';
    return;
  }

  container.innerHTML = `
    <div style="display: grid; gap: 1rem;">
      ${notes.map(note => `
        <div class="note-card" style="border: 2px solid var(--border-color); border-radius: 0.5rem; padding: 1.5rem; background: white; position: relative;">
          ${note.isPinned ? '<span style="position: absolute; top: 1rem; right: 1rem; font-size: 1.25rem;">📌</span>' : ''}
          <h3 style="margin: 0 0 0.5rem 0; color: var(--text-dark); font-size: 1.1rem;">${escapeHtml(note.title)}</h3>
          <div style="font-size: 0.85rem; color: var(--text-light); margin-bottom: 1rem;">
            By ${escapeHtml(note.author.fullName || note.author.username)} • ${formatDateShort(note.createdAt)}
          </div>
          <div style="color: var(--text-light); line-height: 1.6; white-space: pre-wrap;">${escapeHtml(note.content.substring(0, 300))}${note.content.length > 300 ? '...' : ''}</div>
          ${note.tags && note.tags.length > 0 ? `
            <div class="tags-container" style="margin-top: 1rem;">
              ${note.tags.map(tag => `<span class="tag">${escapeHtml(tag)}</span>`).join('')}
            </div>
          ` : ''}
        </div>
      `).join('')}
    </div>
  `;
}

function displayFiles(files) {
  const card = document.getElementById('filesCard');
  const container = document.getElementById('filesContainer');
  
  card.style.display = 'block';
  
  if (files.length === 0) {
    container.innerHTML = '<div class="repo-empty">No files available</div>';
    return;
  }

  const sortedFiles = [...files].sort((a, b) => new Date(b.uploadedAt) - new Date(a.uploadedAt));

  container.innerHTML = `
    <div class="repo-code-shell">
      <div class="repo-code-toolbar">
        <div class="repo-toolbar-left">
          <button type="button" class="repo-chip">main</button>
          <span class="repo-toolbar-meta">${sortedFiles.length} files</span>
        </div>
      </div>

      <div class="repo-breadcrumb">main /</div>

      <div class="repo-file-table">
        ${sortedFiles.map(file => `
          <div class="repo-file-row">
            <div class="repo-file-name-cell">
              <span class="repo-file-icon">${getFileIcon(file.originalName)}</span>
              <span class="repo-file-name" title="${escapeHtml(file.originalName)}">${escapeHtml(file.originalName)}</span>
            </div>
            <div class="repo-file-message">Upload ${escapeHtml(file.originalName)}</div>
            <div class="repo-file-author">@${escapeHtml(file.uploadedBy?.username || 'unknown')}</div>
            <div class="repo-file-time">${formatDateShort(file.uploadedAt)}</div>
            <div class="repo-file-actions">
              <a href="${file.path}" target="_blank" class="repo-link-btn">Download</a>
            </div>
          </div>
        `).join('')}
      </div>
    </div>
  `;
}

// Utility Functions
function showError(message) {
  document.getElementById('loadingContainer').innerHTML = `
    <div style="text-align: center; padding: 3rem;">
      <div style="font-size: 4rem; margin-bottom: 1rem;">❌</div>
      <h2 style="color: var(--text-dark); margin-bottom: 0.5rem;">Unable to Load Project</h2>
      <p style="color: var(--text-light); margin-bottom: 2rem;">${escapeHtml(message)}</p>
      <a href="/" class="btn-primary">Go to Home</a>
    </div>
  `;
}

function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

function formatDateShort(dateString) {
  const date = new Date(dateString);
  return date.toLocaleDateString('en-US', { 
    year: 'numeric', 
    month: 'short', 
    day: 'numeric' 
  });
}

function getInitials(name) {
  return name
    .split(' ')
    .map(word => word[0])
    .join('')
    .toUpperCase()
    .substring(0, 2);
}

function getStatusBadge(status) {
  const badges = {
    'planning': '<span class="status-badge planning">Planning</span>',
    'in-progress': '<span class="status-badge in-progress">In Progress</span>',
    'on-hold': '<span class="status-badge on-hold">On Hold</span>',
    'completed': '<span class="status-badge completed">Completed</span>',
    'archived': '<span class="status-badge archived">Archived</span>'
  };
  return badges[status] || status;
}

function getStatusLabel(status) {
  const labels = {
    'planning': 'Planning',
    'in-progress': 'In Progress',
    'on-hold': 'On Hold',
    'completed': 'Completed',
    'archived': 'Archived'
  };
  return labels[status] || status;
}

function getFileIcon(filename) {
  const ext = filename.split('.').pop().toLowerCase();
  const iconMap = {
    'jpg': '🖼️', 'jpeg': '🖼️', 'png': '🖼️', 'gif': '🖼️',
    'pdf': '📄',
    'doc': '📝', 'docx': '📝',
    'txt': '📃',
    'js': '📜', 'jsx': '📜', 'ts': '📜', 'tsx': '📜',
    'py': '🐍',
    'java': '☕',
    'cpp': '⚙️', 'c': '⚙️', 'cs': '⚙️',
    'html': '🌐', 'css': '🎨',
    'json': '📋', 'xml': '📋',
    'md': '📝',
    'zip': '🗜️', 'rar': '🗜️'
  };
  return iconMap[ext] || '📎';
}

function formatFileSize(bytes) {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + ' ' + sizes[i];
}
