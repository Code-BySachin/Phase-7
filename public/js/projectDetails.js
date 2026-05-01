// Project Details page functionality
let currentProject = null;
let currentUser = null;
let currentNoteId = null;
let simpleMDE = null;
let projectNotes = [];
let projectFiles = [];
let currentFileForPreview = null;
let activeProjectTab = 'code';

const PROJECT_TAB_SECTIONS = {
  code: ['files', 'details'],
  documentation: ['notes'],
  analysis: ['analytics'],
  members: ['members'],
  settings: ['details', 'actions']
};

document.addEventListener('DOMContentLoaded', async () => {
  // Protect this route
  protectRoute();
  checkAuth();

  // Get project ID from URL
  const urlParams = new URLSearchParams(window.location.search);
  const projectId = urlParams.get('id');

  if (!projectId) {
    showAlert('Project ID is missing', 'error');
    setTimeout(() => {
      window.location.href = '/pages/projects.html';
    }, 2000);
    return;
  }

  // Get current user
  currentUser = AuthService.getUser();

  // Load project details
  await loadProjectDetails(projectId);

  // Set up event listeners
  setupEventListeners();
  setupProjectTabs();
  switchProjectTab('code');
});

async function loadProjectDetails(projectId) {
  try {
    const response = await getProject(projectId);
    currentProject = response.project;

    displayProjectHeader(currentProject);
    displayProjectDetails(currentProject);
    displayTeamMembers(currentProject);
    displayStats(currentProject);
    setupActionButtons(currentProject);
    
    // Load notes for the project
    await loadProjectNotes(projectId);
    
    // Load files for the project
    await loadProjectFiles(projectId);
    
    // Load contribution analytics
    await loadProjectAnalytics(projectId);

    // Reapply active tab after content refreshes
    if (document.getElementById('projectContentGrid')) {
      switchProjectTab(activeProjectTab);
    }

  } catch (error) {
    console.error('Load project error:', error);
    showAlert(error.message || 'Failed to load project details', 'error');
    setTimeout(() => {
      window.location.href = '/pages/projects.html';
    }, 2000);
  }
}

function displayProjectHeader(project) {
  const headerContainer = document.getElementById('projectHeader');
  const role = getUserRole(project, currentUser.id);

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
            <span>•</span>
            <span>${getRoleBadge(role)}</span>
          </div>
        </div>
        <div>
          ${getStatusBadge(project.status)}
        </div>
      </div>
    </div>
  `;
}

function displayProjectDetails(project) {
  const detailsContainer = document.getElementById('projectDetails');

  detailsContainer.innerHTML = `
    <div class="detail-row">
      <span class="detail-label">Description</span>
    </div>
    <p style="color: var(--text-light); line-height: 1.6; margin-bottom: 1rem;">${escapeHtml(project.description)}</p>
    
    <div class="detail-row">
      <span class="detail-label">Status</span>
      <span class="detail-value">${getStatusLabel(project.status)}</span>
    </div>
    
    <div class="detail-row">
      <span class="detail-label">Visibility</span>
      <span class="detail-value">${getVisibilityLabel(project.visibility)}</span>
    </div>
    
    ${project.tags && project.tags.length > 0 ? `
      <div class="detail-row">
        <span class="detail-label">Tags</span>
      </div>
      <div class="project-tags" style="margin-top: 0.5rem;">
        ${project.tags.map(tag => `<span class="project-tag">${escapeHtml(tag)}</span>`).join('')}
      </div>
    ` : ''}
  `;
}

function displayTeamMembers(project) {
  const membersContainer = document.getElementById('teamMembers');
  const members = project.members || [];

  membersContainer.innerHTML = `
    <div class="member-list">
      ${members.map(member => `
        <div class="member-item">
          <div class="member-info">
            <div class="member-avatar">${getInitials(member.user.fullName || member.user.username)}</div>
            <div class="member-details">
              <div class="member-name">${escapeHtml(member.user.fullName || member.user.username)}</div>
              <div class="member-email">${escapeHtml(member.user.email)}</div>
            </div>
          </div>
          ${getRoleBadge(member.role)}
          ${canManageMembers(project, currentUser.id) && member.role !== 'owner' ? `
            <div class="member-actions">
              <button class="btn-icon danger" onclick="confirmRemoveMember('${member.user._id}', '${escapeHtml(member.user.username)}')" title="Remove member">
                🗑️
              </button>
            </div>
          ` : ''}
        </div>
      `).join('')}
    </div>
  `;
}

function displayStats(project) {
  document.getElementById('memberCount').textContent = project.members.length;
  document.getElementById('noteCount').textContent = projectNotes.length;
  document.getElementById('fileCount').textContent = project.files ? project.files.length : 0;
  document.getElementById('daysActive').textContent = calculateDaysActive(project.createdAt);
}

function setupActionButtons(project) {
  const canManage = canManageProject(project, currentUser.id);
  const isOwner = project.owner._id === currentUser.id;

  // Show/hide buttons based on permissions
  const editBtn = document.getElementById('editProjectBtn');
  const deleteBtn = document.getElementById('deleteProjectBtn');
  const addMemberBtn = document.getElementById('addMemberBtn');
  const shareBtn = document.getElementById('shareProjectBtn');

  if (canManage) {
    editBtn.style.display = 'flex';
    addMemberBtn.style.display = 'block';
    shareBtn.style.display = 'flex'; // Managers can share projects
  }

  if (isOwner) {
    deleteBtn.style.display = 'flex';
  }
  
  // Show add note buttons for all members
  const isMember = isProjectMember(project, currentUser.id);
  if (isMember) {
    const addNoteBtn2 = document.getElementById('addNoteBtn2');
    if (addNoteBtn2) {
      addNoteBtn2.style.display = 'block';
      addNoteBtn2.textContent = '+ Add README';
    }
    
    // Show upload file buttons for all members
    const uploadFileBtn2 = document.getElementById('uploadFileBtn2');
    if (uploadFileBtn2) uploadFileBtn2.style.display = 'block';
  }
}

function setupEventListeners() {
  // Add member button
  const addMemberBtn = document.getElementById('addMemberBtn');
  if (addMemberBtn) {
    addMemberBtn.addEventListener('click', openAddMemberModal);
  }

  // Edit project button
  const editBtn = document.getElementById('editProjectBtn');
  if (editBtn) {
    editBtn.addEventListener('click', openEditProjectModal);
  }

  // Edit project form
  const editForm = document.getElementById('editProjectForm');
  if (editForm) {
    editForm.addEventListener('submit', handleEditProjectSubmit);
  }

  // Edit description character counter
  const editDesc = document.getElementById('editDescription');
  if (editDesc) {
    editDesc.addEventListener('input', () => {
      document.getElementById('editCharCount').textContent = editDesc.value.length;
    });
  }

  // Delete project button
  const deleteBtn = document.getElementById('deleteProjectBtn');
  if (deleteBtn) {
    deleteBtn.addEventListener('click', confirmDeleteProject);
  }

  // User search input
  const userSearch = document.getElementById('userSearch');
  if (userSearch) {
    let searchTimeout;
    userSearch.addEventListener('input', (e) => {
      clearTimeout(searchTimeout);
      searchTimeout = setTimeout(() => {
        handleUserSearch(e.target.value);
      }, 500);
    });
  }
  
  // Notes action button (Notes tab header)
  const addNoteBtn2 = document.getElementById('addNoteBtn2');
  if (addNoteBtn2) {
    addNoteBtn2.addEventListener('click', openNoteModal);
  }
  
  // Note form submission
  const noteForm = document.getElementById('noteForm');
  if (noteForm) {
    noteForm.addEventListener('submit', handleNoteSubmit);
  }
  
  // File action button (Files tab header)
  const uploadFileBtn2 = document.getElementById('uploadFileBtn2');
  if (uploadFileBtn2) {
    uploadFileBtn2.addEventListener('click', openUploadFileModal);
  }
  
  // File upload form submission
  const uploadFileForm = document.getElementById('uploadFileForm');
  if (uploadFileForm) {
    uploadFileForm.addEventListener('submit', handleFileUpload);
  }
  
  // Explain code button
  const explainCodeBtn = document.getElementById('explainCodeBtn');
  if (explainCodeBtn) {
    explainCodeBtn.addEventListener('click', explainFileCode);
  }
  
  // Share project button
  const shareProjectBtn = document.getElementById('shareProjectBtn');
  if (shareProjectBtn) {
    shareProjectBtn.addEventListener('click', openShareModal);
  }
  
  // Share settings form
  const shareSettingsForm = document.getElementById('shareSettingsForm');
  if (shareSettingsForm) {
    shareSettingsForm.addEventListener('submit', handleShareSettingsSubmit);
  }
}

function setupProjectTabs() {
  const tabs = document.querySelectorAll('.project-nav-tab');
  tabs.forEach(tab => {
    tab.addEventListener('click', () => {
      const tabKey = tab.dataset.projectTab;
      switchProjectTab(tabKey);
    });
  });
}

function switchProjectTab(tabKey) {
  const allowedSections = PROJECT_TAB_SECTIONS[tabKey] || PROJECT_TAB_SECTIONS.code;
  const grid = document.getElementById('projectContentGrid');

  activeProjectTab = tabKey;

  document.querySelectorAll('.project-nav-tab').forEach(tab => {
    const isActive = tab.dataset.projectTab === tabKey;
    tab.classList.toggle('is-active', isActive);
    tab.setAttribute('aria-selected', isActive ? 'true' : 'false');
  });

  document.querySelectorAll('[data-project-section]').forEach(section => {
    const sectionKey = section.dataset.projectSection;
    section.style.display = allowedSections.includes(sectionKey) ? '' : 'none';
  });

  if (grid) {
    grid.classList.toggle('project-code-layout', tabKey === 'code');
  }
}

async function openAddMemberModal() {
  const modal = document.getElementById('addMemberModal');
  modal.style.display = 'flex';
  document.getElementById('userSearch').value = '';
  document.getElementById('searchResults').innerHTML = '<p style="color: var(--text-light); text-align: center;">Start typing to search for users...</p>';
}

function closeAddMemberModal() {
  const modal = document.getElementById('addMemberModal');
  modal.style.display = 'none';
}

async function handleUserSearch(query) {
  const resultsContainer = document.getElementById('searchResults');

  if (!query || query.trim().length < 2) {
    resultsContainer.innerHTML = '<p style="color: var(--text-light); text-align: center;">Type at least 2 characters to search...</p>';
    return;
  }

  try {
    resultsContainer.innerHTML = '<p style="color: var(--text-light); text-align: center;">Searching...</p>';
    
    const response = await searchUsers(query);
    const users = response.users || [];

    // Filter out users who are already members
    const existingMemberIds = currentProject.members.map(m => m.user._id);
    const availableUsers = users.filter(user => !existingMemberIds.includes(user._id));

    if (availableUsers.length === 0) {
      resultsContainer.innerHTML = '<p style="color: var(--text-light); text-align: center;">No users found or all found users are already members.</p>';
      return;
    }

    resultsContainer.innerHTML = availableUsers.map(user => `
      <div class="search-result-item">
        <div class="member-info">
          <div class="member-avatar">${getInitials(user.fullName || user.username)}</div>
          <div class="member-details">
            <div class="member-name">${escapeHtml(user.fullName || user.username)}</div>
            <div class="member-email">${escapeHtml(user.email)}</div>
          </div>
        </div>
        <button class="btn-primary" onclick="addMemberToProject('${user._id}', '${escapeHtml(user.username)}')" style="padding: 0.5rem 1rem;">
          Add
        </button>
      </div>
    `).join('');

  } catch (error) {
    console.error('Search users error:', error);
    resultsContainer.innerHTML = `<p style="color: var(--error); text-align: center;">${error.message}</p>`;
  }
}

async function addMemberToProject(userId, username) {
  try {
    showAlert('Adding member...', 'success');
    
    await addProjectMember(currentProject._id, userId, 'member');
    
    showAlert(`Successfully added ${username} to the project!`, 'success');
    closeAddMemberModal();
    
    // Reload project details
    await loadProjectDetails(currentProject._id);

  } catch (error) {
    console.error('Add member error:', error);
    showAlert(error.message || 'Failed to add member', 'error');
  }
}

async function confirmRemoveMember(userId, username) {
  if (confirm(`Are you sure you want to remove ${username} from this project?`)) {
    try {
      await removeProjectMember(currentProject._id, userId);
      showAlert(`Successfully removed ${username} from the project`, 'success');
      
      // Reload project details
      await loadProjectDetails(currentProject._id);

    } catch (error) {
      console.error('Remove member error:', error);
      showAlert(error.message || 'Failed to remove member', 'error');
    }
  }
}

function openEditProjectModal() {
  // Populate form with current project data
  document.getElementById('editName').value = currentProject.name;
  document.getElementById('editDescription').value = currentProject.description;
  document.getElementById('editStatus').value = currentProject.status;
  document.getElementById('editVisibility').value = currentProject.visibility;
  document.getElementById('editTags').value = currentProject.tags ? currentProject.tags.join(', ') : '';
  document.getElementById('editCharCount').textContent = currentProject.description.length;

  // Show modal
  const modal = document.getElementById('editProjectModal');
  modal.style.display = 'flex';
}

function closeEditProjectModal() {
  const modal = document.getElementById('editProjectModal');
  modal.style.display = 'none';
}

async function handleEditProjectSubmit(e) {
  e.preventDefault();

  const name = document.getElementById('editName').value.trim();
  const description = document.getElementById('editDescription').value.trim();
  const status = document.getElementById('editStatus').value;
  const visibility = document.getElementById('editVisibility').value;
  const tagsInput = document.getElementById('editTags').value.trim();

  // Parse tags
  const tags = tagsInput
    ? tagsInput.split(',').map(tag => tag.trim()).filter(tag => tag.length > 0)
    : [];

  // Validation
  if (!name || name.length < 3) {
    showAlert('Project name must be at least 3 characters long', 'error');
    return;
  }

  if (!description || description.length < 1) {
    showAlert('Please provide a project description', 'error');
    return;
  }

  try {
    setButtonLoading('updateProjectBtn', true, 'Updating...');

    const response = await updateProject(currentProject._id, {
      name,
      description,
      status,
      visibility,
      tags
    });

    showAlert('Project updated successfully!', 'success');
    closeEditProjectModal();

    // Reload project details
    await loadProjectDetails(currentProject._id);

  } catch (error) {
    console.error('Update project error:', error);
    showAlert(error.message || 'Failed to update project. Please try again.', 'error');
    setButtonLoading('updateProjectBtn', false);
  }
}

async function confirmDeleteProject() {
  if (confirm('Are you sure you want to delete this project? This action cannot be undone.')) {
    try {
      await deleteProject(currentProject._id);
      showAlert('Project deleted successfully', 'success');
      
      setTimeout(() => {
        window.location.href = '/pages/projects.html';
      }, 1500);

    } catch (error) {
      console.error('Delete project error:', error);
      showAlert(error.message || 'Failed to delete project', 'error');
    }
  }
}

// Helper functions
function getUserRole(project, userId) {
  const member = project.members.find(m => m.user._id === userId);
  return member ? member.role : 'viewer';
}

function canManageProject(project, userId) {
  const member = project.members.find(m => m.user._id === userId);
  return member && (member.role === 'owner' || member.role === 'admin');
}

function canManageMembers(project, userId) {
  return canManageProject(project, userId);
}

function isProjectMember(project, userId) {
  return project.members.some(m => m.user._id === userId) || project.owner._id === userId;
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

function getVisibilityLabel(visibility) {
  const visibilityMap = {
    'private': 'Private (Only members)',
    'team': 'Team (All team members)',
    'public': 'Public (Everyone)'
  };
  return visibilityMap[visibility] || 'Unknown';
}

function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

function formatAIResponseContent(content) {
  const safeContent = escapeHtml(String(content || '')).replace(/\r\n/g, '\n');
  const codeBlocks = [];
  const fence = String.fromCharCode(96).repeat(3);
  const inlineTick = String.fromCharCode(96);

  const codeFencePattern = new RegExp(
    fence + '([A-Za-z0-9_-]+)?\\n([\\s\\S]*?)' + fence,
    'g'
  );

  let text = safeContent.replace(codeFencePattern, (_, lang, code) => {
    const token = '__AI_CODE_BLOCK_' + codeBlocks.length + '__';
    const className = lang ? ' class="language-' + lang + '"' : '';
    codeBlocks.push('<pre><code' + className + '>' + code.replace(/\n+$/, '') + '</code></pre>');
    return token;
  });

  const applyInlineFormatting = (value) => {
    const inlineCodePattern = new RegExp(inlineTick + '([^' + inlineTick + ']+)' + inlineTick, 'g');
    return value
      .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
      .replace(inlineCodePattern, '<code>$1</code>');
  };

  const lines = text.split('\n');
  const blocks = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    if (!trimmed) {
      i += 1;
      continue;
    }

    if (/^__AI_CODE_BLOCK_\d+__$/.test(trimmed)) {
      blocks.push(trimmed);
      i += 1;
      continue;
    }

    const headingMatch = trimmed.match(/^(#{1,6})\s+(.+)$/);
    if (headingMatch) {
      const level = headingMatch[1].length;
      blocks.push('<h' + level + '>' + applyInlineFormatting(headingMatch[2]) + '</h' + level + '>');
      i += 1;
      continue;
    }

    if (/^(-{3,}|\*{3,}|_{3,})$/.test(trimmed)) {
      blocks.push('<hr>');
      i += 1;
      continue;
    }

    if (/^\s*[-*]\s+/.test(line)) {
      const items = [];
      while (i < lines.length && /^\s*[-*]\s+/.test(lines[i])) {
        items.push(lines[i].replace(/^\s*[-*]\s+/, '').trim());
        i += 1;
      }
      blocks.push('<ul>' + items.map(item => '<li>' + applyInlineFormatting(item) + '</li>').join('') + '</ul>');
      continue;
    }

    if (/^\s*\d+\.\s+/.test(line)) {
      const items = [];
      while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i])) {
        items.push(lines[i].replace(/^\s*\d+\.\s+/, '').trim());
        i += 1;
      }
      blocks.push('<ol>' + items.map(item => '<li>' + applyInlineFormatting(item) + '</li>').join('') + '</ol>');
      continue;
    }

    const paragraphLines = [];
    while (i < lines.length) {
      const current = lines[i];
      const currentTrimmed = current.trim();

      if (
        !currentTrimmed ||
        /^__AI_CODE_BLOCK_\d+__$/.test(currentTrimmed) ||
        /^(#{1,6})\s+(.+)$/.test(currentTrimmed) ||
        /^(-{3,}|\*{3,}|_{3,})$/.test(currentTrimmed) ||
        /^\s*[-*]\s+/.test(current) ||
        /^\s*\d+\.\s+/.test(current)
      ) {
        break;
      }

      paragraphLines.push(current);
      i += 1;
    }

    const paragraphHtml = applyInlineFormatting(paragraphLines.join('\n')).replace(/\n/g, '<br>');
    blocks.push('<p>' + paragraphHtml + '</p>');
  }

  let html = blocks.join('');
  html = html.replace(/__AI_CODE_BLOCK_(\d+)__/g, (_, index) => codeBlocks[Number(index)] || '');
  return html;
}

// ===== NOTES MANAGEMENT =====

async function loadProjectNotes(projectId) {
  try {
    const response = await getProjectNotes(projectId);
    projectNotes = response.notes || [];
    displayNotes();
    // Update stats after loading notes
    if (currentProject) {
      displayStats(currentProject);
    }
  } catch (error) {
    console.error('Load notes error:', error);
    document.getElementById('notesContainer').innerHTML = `
      <p style="color: var(--text-light); text-align: center; padding: 2rem;">
        ${error.message || 'Failed to load notes'}
      </p>
    `;
  }
}

function updateReadmeButtonVisibility() {
  const addNoteBtn2 = document.getElementById('addNoteBtn2');
  if (!addNoteBtn2 || !currentProject || !currentUser) return;

  const isMember = isProjectMember(currentProject, currentUser.id);
  if (!isMember) {
    addNoteBtn2.style.display = 'none';
    return;
  }

  addNoteBtn2.textContent = '+ Add README';
  addNoteBtn2.style.display = projectNotes.length === 0 ? 'block' : 'none';
}

function displayNotes() {
  const container = document.getElementById('notesContainer');
  
  if (projectNotes.length === 0) {
    updateReadmeButtonVisibility();
    container.innerHTML = `
      <div style="text-align: center; padding: 2rem;">
        <div style="font-size: 3rem; margin-bottom: 1rem;">📝</div>
        <p style="color: var(--text-light);">No README.md yet. Click "Add README" to create one.</p>
      </div>
    `;
    return;
  }
  
  container.innerHTML = `
    <div style="display: grid; gap: 1rem;">
      ${projectNotes.map(note => `
        <div class="note-card" style="border: 1px solid var(--border-color); border-radius: 0.5rem; padding: 1.5rem; background: var(--card-bg); ${note.isPinned ? 'border-left: 4px solid var(--primary-color);' : ''}">
          <div style="display: flex; justify-content: space-between; align-items: start; margin-bottom: 0.75rem;">
            <div style="flex: 1;">
              <h4 style="margin: 0 0 0.5rem 0; display: flex; align-items: center; gap: 0.5rem;">
                ${note.isPinned ? '<span style="color: var(--primary-color);">📌</span>' : ''}
                ${escapeHtml(note.title)}
              </h4>
              <div style="font-size: 0.875rem; color: var(--text-light);">
                <span>By ${escapeHtml(note.author.fullName || note.author.username)}</span>
                <span style="margin: 0 0.5rem;">•</span>
                <span>${new Date(note.updatedAt).toLocaleDateString()}</span>
              </div>
            </div>
            <div style="display: flex; gap: 0.5rem;">
              ${canEditNote(note) ? `
                <button onclick="editNote('${note._id}')" class="btn-small" style="padding: 0.25rem 0.75rem;">✏️ Edit</button>
                <button onclick="confirmDeleteNote('${note._id}')" class="btn-small" style="padding: 0.25rem 0.75rem; background: #fee2e2; color: #ef4444;">🗑️</button>
              ` : ''}
            </div>
          </div>
          
          <div class="note-preview-content">
            ${escapeHtml(note.content)}
          </div>
          
          ${note.tags && note.tags.length > 0 ? `
            <div style="display: flex; gap: 0.5rem; flex-wrap: wrap;">
              ${note.tags.map(tag => `<span class="tag">${escapeHtml(tag)}</span>`).join('')}
            </div>
          ` : ''}
        </div>
      `).join('')}
    </div>
  `;

  updateReadmeButtonVisibility();
}

function canEditNote(note) {
  if (!currentUser || !currentProject) return false;
  const isAuthor = note.author._id === currentUser.id;
  const canManage = canManageProject(currentProject, currentUser.id);
  return isAuthor || canManage;
}

function openNoteModal() {
  if (projectNotes.length > 0) {
    showAlert('README.md already exists for this project', 'error');
    return;
  }

  currentNoteId = null;
  document.getElementById('noteModalTitle').textContent = 'Create README.md';
  const noteTitle = document.getElementById('noteTitle');
  noteTitle.value = 'README.md';
  noteTitle.readOnly = true;
  document.getElementById('noteTags').value = '';
  document.getElementById('notePinned').checked = false;
  
  // Initialize SimpleMDE if not already initialized
  if (!simpleMDE) {
    simpleMDE = new SimpleMDE({
      element: document.getElementById('noteContent'),
      spellChecker: false,
      placeholder: 'Write your note content in Markdown...',
      status: false,
      toolbar: [
        'bold', 'italic', 'heading', '|',
        'quote', 'unordered-list', 'ordered-list', '|',
        'link', 'image', '|',
        'preview', 'side-by-side', 'fullscreen', '|',
        'guide'
      ]
    });
  }
  
  simpleMDE.value('');
  
  const modal = document.getElementById('noteModal');
  modal.style.display = 'flex';
}

function closeNoteModal() {
  const modal = document.getElementById('noteModal');
  modal.style.display = 'none';
}

async function editNote(noteId) {
  try {
    const response = await getNote(noteId);
    const note = response.note;
    
    currentNoteId = noteId;
    document.getElementById('noteModalTitle').textContent = 'Edit README.md';
    const noteTitle = document.getElementById('noteTitle');
    noteTitle.value = note.title || 'README.md';
    noteTitle.readOnly = true;
    document.getElementById('noteTags').value = note.tags ? note.tags.join(', ') : '';
    document.getElementById('notePinned').checked = note.isPinned || false;
    
    // Initialize SimpleMDE if needed
    if (!simpleMDE) {
      simpleMDE = new SimpleMDE({
        element: document.getElementById('noteContent'),
        spellChecker: false,
        placeholder: 'Write your note content in Markdown...',
        status: false
      });
    }
    
    simpleMDE.value(note.content);
    
    const modal = document.getElementById('noteModal');
    modal.style.display = 'flex';
  } catch (error) {
    console.error('Edit note error:', error);
    showAlert(error.message || 'Failed to load note', 'error');
  }
}

async function handleNoteSubmit(e) {
  e.preventDefault();
  
  const title = 'README.md';
  const content = simpleMDE.value().trim();
  const tagsInput = document.getElementById('noteTags').value.trim();
  const isPinned = document.getElementById('notePinned').checked;
  
  const tags = tagsInput
    ? tagsInput.split(',').map(tag => tag.trim()).filter(tag => tag.length > 0)
    : [];
  
  if (!content) {
    showAlert('Content is required', 'error');
    return;
  }
  
  try {
    setButtonLoading('saveNoteBtn', true, currentNoteId ? 'Updating...' : 'Creating...');
    
    const noteData = { title, content, tags, isPinned };
    
    if (currentNoteId) {
      await updateNote(currentNoteId, noteData);
      showAlert('Note updated successfully!', 'success');
    } else {
      await createNote(currentProject._id, noteData);
      showAlert('Note created successfully!', 'success');
    }
    
    closeNoteModal();
    await loadProjectNotes(currentProject._id);
    
  } catch (error) {
    console.error('Save note error:', error);
    showAlert(error.message || 'Failed to save note', 'error');
    setButtonLoading('saveNoteBtn', false);
  }
}

async function confirmDeleteNote(noteId) {
  if (!confirm('Are you sure you want to delete this note? This action cannot be undone.')) {
    return;
  }
  
  try {
    await deleteNote(noteId);
    showAlert('Note deleted successfully', 'success');
    await loadProjectNotes(currentProject._id);
  } catch (error) {
    console.error('Delete note error:', error);
    showAlert(error.message || 'Failed to delete note', 'error');
  }
}

// AI Functions
function getAIRequestErrorMessage(error, action) {
  const raw = (error && error.message ? error.message : '').toLowerCase();

  if (raw.includes('gemini api key is not configured')) {
    return 'AI feature is not configured yet. Please contact the admin.';
  }
  if (raw.includes('quota') || raw.includes('rate') || raw.includes('429')) {
    return 'Rate limit reached. Please wait for the limit window to expire before retrying.\n\nImportant:\n- Your note content is safe; nothing was lost.\n- Wait 1-3 minutes, then try again.\n- If this repeats, reduce request frequency or check Gemini quota/billing settings.';
  }
  if (raw.includes('401') || raw.includes('unauthorized') || raw.includes('token')) {
    return 'Your session expired. Please login again.';
  }
  if (raw.includes('403') || raw.includes('permission')) {
    return 'You do not have permission to use this AI action.';
  }
  if (raw.includes('failed to fetch') || raw.includes('network') || raw.includes('timeout')) {
    return 'Network issue while contacting AI service. Please check your connection and retry.';
  }
  if (raw.includes('500') || raw.includes('error generating')) {
    return `Unable to ${action} right now. Please try again in a moment.`;
  }

  return `Unable to ${action}. Please try again.`;
}

async function explainNoteContent() {
  const content = simpleMDE.value().trim();
  
  if (!content) {
    showAlert('Please write some content first', 'error');
    return;
  }

  const improveBtn = document.getElementById('improveContentBtn');
  
  try {
    setButtonLoading('explainContentBtn', true, 'Explaining...');
    if (improveBtn) improveBtn.disabled = true;

    const response = await explainContent(content);
    
    document.getElementById('aiModalTitle').textContent = '🤖 AI Explanation';
    document.getElementById('aiResponse').innerHTML = formatAIResponseContent(response.explanation);
    
    const modal = document.getElementById('aiModal');
    modal.style.display = 'flex';
  } catch (error) {
    console.error('Explain error:', error);
    const message = getAIRequestErrorMessage(error, 'explain content');
    showAlert(message, 'error');

    document.getElementById('aiModalTitle').textContent = 'AI Explanation Error';
    document.getElementById('aiResponse').innerHTML = formatAIResponseContent(message);
    document.getElementById('aiModal').style.display = 'flex';
  } finally {
    setButtonLoading('explainContentBtn', false);
    if (improveBtn) improveBtn.disabled = false;
  }
}

async function improveNoteContent() {
  const content = simpleMDE.value().trim();
  
  if (!content) {
    showAlert('Please write some content first', 'error');
    return;
  }

  const explainBtn = document.getElementById('explainContentBtn');
  
  try {
    setButtonLoading('improveContentBtn', true, 'Improving...');
    if (explainBtn) explainBtn.disabled = true;

    const response = await improveContent(content);
    
    document.getElementById('aiModalTitle').textContent = '✨ AI Suggestions';
    document.getElementById('aiResponse').innerHTML = formatAIResponseContent(response.suggestions);
    
    const modal = document.getElementById('aiModal');
    modal.style.display = 'flex';
  } catch (error) {
    console.error('Improve error:', error);
    const message = getAIRequestErrorMessage(error, 'suggest improvements');
    showAlert(message, 'error');

    document.getElementById('aiModalTitle').textContent = 'AI Suggestion Error';
    document.getElementById('aiResponse').innerHTML = formatAIResponseContent(message);
    document.getElementById('aiModal').style.display = 'flex';
  } finally {
    setButtonLoading('improveContentBtn', false);
    if (explainBtn) explainBtn.disabled = false;
  }
}

function closeAIModal() {
  const modal = document.getElementById('aiModal');
  modal.style.display = 'none';
}

// Close modal when clicking outside
window.onclick = function(event) {
  const addMemberModal = document.getElementById('addMemberModal');
  const editProjectModal = document.getElementById('editProjectModal');
  const noteModal = document.getElementById('noteModal');
  const aiModal = document.getElementById('aiModal');
  const uploadFileModal = document.getElementById('uploadFileModal');
  const filePreviewModal = document.getElementById('filePreviewModal');
  
  if (event.target === addMemberModal) {
    closeAddMemberModal();
  }
  
  if (event.target === editProjectModal) {
    closeEditProjectModal();
  }
  
  if (event.target === noteModal) {
    closeNoteModal();
  }
  
  if (event.target === aiModal) {
    closeAIModal();
  }
  
  if (event.target === uploadFileModal) {
    closeUploadFileModal();
  }
  
  if (event.target === filePreviewModal) {
    closeFilePreviewModal();
  }
};

// ========================
// FILE UPLOAD & PREVIEW
// ========================

async function loadProjectFiles(projectId) {
  try {
    const token = localStorage.getItem('token');
    const response = await fetch(`/api/projects/${projectId}/files`, {
      headers: {
        'Authorization': `Bearer ${token}`
      }
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || 'Failed to load files');
    }

    projectFiles = data.files || [];
    displayFiles(projectFiles);
    
    // Update file count in stats
    document.getElementById('fileCount').textContent = projectFiles.length;
  } catch (error) {
    console.error('Load files error:', error);
    document.getElementById('filesContainer').innerHTML = '<p style="text-align: center; color: var(--text-light);">Failed to load files</p>';
  }
}

function displayFiles(files) {
  const container = document.getElementById('filesContainer');
  
  if (files.length === 0) {
    container.innerHTML = `
      <div class="repo-code-shell">
        <div class="repo-code-toolbar">
          <div class="repo-toolbar-left">
            <button type="button" class="repo-chip">main</button>
            <span class="repo-toolbar-meta">0 files</span>
          </div>
        </div>
        <div class="repo-breadcrumb">main /</div>
        <div class="repo-empty">No files uploaded yet</div>
      </div>
    `;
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
          <div class="repo-file-row" onclick="previewFile('${file._id}')">
            <div class="repo-file-name-cell">
              <span class="repo-file-icon">${getFileIcon(file.originalName)}</span>
              <span class="repo-file-name" title="${escapeHtml(file.originalName)}">${escapeHtml(file.originalName)}</span>
            </div>
            <div class="repo-file-message">${escapeHtml(getUploadMessage(file.originalName))}</div>
            <div class="repo-file-author">@${escapeHtml(file.uploadedBy?.username || 'unknown')}</div>
            <div class="repo-file-time" title="${escapeHtml(formatUploadDate(file.uploadedAt))}">${escapeHtml(formatUploadTime(file.uploadedAt))}</div>
            <div class="repo-file-actions">
              <button onclick="event.stopPropagation(); downloadFileById('${file._id}')" class="repo-link-btn">Download</button>
              ${canDeleteFile(file) ? `<button onclick="event.stopPropagation(); deleteFileById('${file._id}')" class="repo-link-btn danger">Delete</button>` : ''}
            </div>
          </div>
        `).join('')}
      </div>
    </div>
  `;
}

function getUploadMessage(filename) {
  return `Upload ${filename}`;
}

function formatRelativeTime(dateString) {
  if (!dateString) return 'recently';

  const now = Date.now();
  const time = new Date(dateString).getTime();
  const diffMinutes = Math.floor((now - time) / (1000 * 60));
  const diffHours = Math.floor(diffMinutes / 60);
  const diffDays = Math.floor(diffHours / 24);

  if (diffMinutes < 1) return 'just now';
  if (diffMinutes < 60) return `${diffMinutes} minute${diffMinutes === 1 ? '' : 's'} ago`;
  if (diffHours < 24) return `${diffHours} hour${diffHours === 1 ? '' : 's'} ago`;
  if (diffDays === 1) return '1 day ago';
  if (diffDays < 30) return `${diffDays} days ago`;

  const diffMonths = Math.floor(diffDays / 30);
  if (diffMonths < 12) return `${diffMonths} month${diffMonths === 1 ? '' : 's'} ago`;

  const diffYears = Math.floor(diffMonths / 12);
  return `${diffYears} year${diffYears === 1 ? '' : 's'} ago`;
}

function formatUploadTime(dateString) {
  const relativeTime = formatRelativeTime(dateString);
  return relativeTime === 'recently' ? 'Uploaded recently' : `Uploaded ${relativeTime}`;
}

function formatUploadDate(dateString) {
  if (!dateString) return 'Unknown upload time';

  const date = new Date(dateString);
  return date.toLocaleString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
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

function canDeleteFile(file) {
  if (!currentProject || !currentUser) return false;
  const isUploader = file.uploadedBy._id === currentUser.id;
  const canManage = currentProject.owner._id === currentUser.id || 
                    currentProject.members.some(m => 
                      m.user._id === currentUser.id && (m.role === 'owner' || m.role === 'admin')
                    );
  return isUploader || canManage;
}

function openUploadFileModal() {
  const modal = document.getElementById('uploadFileModal');
  modal.style.display = 'flex';
  
  // Reset form
  document.getElementById('uploadFileForm').reset();
  document.getElementById('filePreviewContainer').style.display = 'none';
  
  // Add file input listener for preview
  const fileInput = document.getElementById('fileInput');
  fileInput.addEventListener('change', previewSelectedFile);
}

function closeUploadFileModal() {
  const modal = document.getElementById('uploadFileModal');
  modal.style.display = 'none';
}

function previewSelectedFile() {
  const fileInput = document.getElementById('fileInput');
  const file = fileInput.files[0];
  
  if (!file) {
    document.getElementById('filePreviewContainer').style.display = 'none';
    return;
  }
  
  const previewContainer = document.getElementById('filePreviewContainer');
  const preview = document.getElementById('filePreview');
  
  preview.innerHTML = `
    <div style="display: flex; align-items: center; gap: 0.75rem;">
      <span style="font-size: 2rem;">${getFileIcon(file.name)}</span>
      <div>
        <strong>${escapeHtml(file.name)}</strong><br>
        <small>${formatFileSize(file.size)}</small>
      </div>
    </div>
  `;
  
  previewContainer.style.display = 'block';
}

async function handleFileUpload(event) {
  event.preventDefault();
  
  const fileInput = document.getElementById('fileInput');
  const file = fileInput.files[0];
  
  if (!file) {
    showAlert('Please select a file', 'error');
    return;
  }
  
  if (file.size > 10 * 1024 * 1024) {
    showAlert('File size must be less than 10MB', 'error');
    return;
  }
  
  const formData = new FormData();
  formData.append('file', file);
  
  const uploadBtn = document.getElementById('uploadFileSubmitBtn');
  uploadBtn.disabled = true;
  uploadBtn.textContent = 'Uploading...';
  
  try {
    const token = localStorage.getItem('token');
    const response = await fetch(`/api/projects/${currentProject._id}/files`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`
      },
      body: formData
    });
    
    const data = await response.json();
    
    if (!response.ok) {
      throw new Error(data.message || 'Failed to upload file');
    }
    
    showAlert('File uploaded successfully', 'success');
    closeUploadFileModal();
    await loadProjectFiles(currentProject._id);
  } catch (error) {
    console.error('Upload error:', error);
    showAlert(error.message || 'Failed to upload file', 'error');
  } finally {
    uploadBtn.disabled = false;
    uploadBtn.textContent = 'Upload File';
  }
}

async function previewFile(fileId) {
  const file = projectFiles.find(f => f._id === fileId);
  if (!file) return;
  
  currentFileForPreview = file;
  
  const modal = document.getElementById('filePreviewModal');
  const title = document.getElementById('filePreviewTitle');
  const content = document.getElementById('filePreviewContent');
  const explainBtn = document.getElementById('explainCodeBtn');
  
  title.textContent = file.originalName;
  content.innerHTML = '<div style="text-align: center; padding: 2rem;"><div class="loading"></div><p>Loading preview...</p></div>';
  
  // Show/hide explain code button based on file type
  const codeExtensions = ['js', 'jsx', 'ts', 'tsx', 'py', 'java', 'cpp', 'c', 'cs', 'rb', 'php', 'go', 'rs', 'swift', 'kt'];
  const ext = file.originalName.split('.').pop().toLowerCase();
  explainBtn.style.display = codeExtensions.includes(ext) ? 'block' : 'none';
  
  modal.style.display = 'flex';
  
  // Load preview based on file type
  if (file.fileType === 'image') {
    content.innerHTML = `<img class="file-preview-image" src="${file.path}" alt="${escapeHtml(file.originalName)}">`;
  } else if (codeExtensions.includes(ext) || ext === 'txt' || ext === 'md' || ext === 'json' || ext === 'xml' || ext === 'html' || ext === 'css') {
    // Load text content
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`/api/projects/${currentProject._id}/files/${fileId}/content`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      
      const data = await response.json();
      
      if (!response.ok) {
        throw new Error(data.message || 'Failed to load file content');
      }
      
      content.innerHTML = `<pre class="file-preview-code"><code>${escapeHtml(data.content)}</code></pre>`;
    } catch (error) {
      console.error('Load content error:', error);
      content.innerHTML = '<div class="file-preview-empty file-preview-error">Failed to load file content. <a href="' + file.path + '" target="_blank">Open in new tab</a></div>';
    }
  } else if (file.format === 'pdf') {
    content.innerHTML = `<iframe class="file-preview-iframe" src="${file.path}"></iframe>`;
  } else {
    content.innerHTML = `
      <div class="file-preview-empty">
        <p style="margin-bottom: 1rem;">Preview not available for this file type.</p>
        <a href="${file.path}" target="_blank" class="btn-primary">Open in New Tab</a>
      </div>
    `;
  }
}

function closeFilePreviewModal() {
  const modal = document.getElementById('filePreviewModal');
  modal.style.display = 'none';
  currentFileForPreview = null;
}

async function explainFileCode() {
  if (!currentFileForPreview) return;
  
  try {
    showAlert('Asking AI to explain the code...', 'success');
    
    // Get file content
    const token = localStorage.getItem('token');
    const response = await fetch(`/api/projects/${currentProject._id}/files/${currentFileForPreview._id}/content`, {
      headers: {
        'Authorization': `Bearer ${token}`
      }
    });
    
    const data = await response.json();
    
    if (!response.ok) {
      throw new Error(data.message || 'Failed to load file content');
    }
    
    // Send to AI for explanation
    const aiResponse = await fetch('/api/ai/explain-code', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({
        code: data.content,
        filename: currentFileForPreview.originalName
      })
    });
    
    const aiData = await aiResponse.json();
    
    if (!aiResponse.ok) {
      throw new Error(aiData.message || 'Failed to get AI explanation');
    }
    
    // Show explanation in AI modal
    document.getElementById('aiModalTitle').textContent = '🤖 Code Explanation';
    document.getElementById('aiResponse').textContent = aiData.explanation;
    
    const aiModal = document.getElementById('aiModal');
    aiModal.style.display = 'flex';
  } catch (error) {
    console.error('Explain code error:', error);
    showAlert(error.message || 'Failed to explain code. Make sure GEMINI_API_KEY is configured.', 'error');
  }
}

function downloadFile() {
  if (currentFileForPreview) {
    window.open(currentFileForPreview.path, '_blank');
  }
}

function downloadFileById(fileId) {
  const file = projectFiles.find(f => f._id === fileId);
  if (file) {
    window.open(file.path, '_blank');
  }
}

async function deleteFileById(fileId) {
  if (!confirm('Are you sure you want to delete this file? This action cannot be undone.')) {
    return;
  }
  
  try {
    const token = localStorage.getItem('token');
    const response = await fetch(`/api/projects/${currentProject._id}/files/${fileId}`, {
      method: 'DELETE',
      headers: {
        'Authorization': `Bearer ${token}`
      }
    });
    
    const data = await response.json();
    
    if (!response.ok) {
      throw new Error(data.message || 'Failed to delete file');
    }
    
    showAlert('File deleted successfully', 'success');
    await loadProjectFiles(currentProject._id);
  } catch (error) {
    console.error('Delete file error:', error);
    showAlert(error.message || 'Failed to delete file', 'error');
  }
}

// ========================
// CONTRIBUTION ANALYTICS
// ========================

async function loadProjectAnalytics(projectId) {
  try {
    const token = localStorage.getItem('token');
    const response = await fetch(`/api/projects/${projectId}/analytics`, {
      headers: {
        'Authorization': `Bearer ${token}`
      }
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || 'Failed to load analytics');
    }

    displayAnalytics(data.analytics);
  } catch (error) {
    console.error('Load analytics error:', error);
    document.getElementById('analyticsContainer').innerHTML = '<p style="text-align: center; color: var(--text-light);">Failed to load analytics</p>';
  }
}

function displayAnalytics(analytics) {
  const container = document.getElementById('analyticsContainer');
  
  if (!analytics) {
    container.innerHTML = '<p style="text-align: center; color: var(--text-light);">No analytics data available</p>';
    return;
  }

  const { overview, memberContributions, topContributors, activityTimeline } = analytics;

  container.innerHTML = `
    <!-- Analytics Overview -->
    <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 1rem; margin-bottom: 2rem;">
      <div style="background: var(--bg-elevated); border: 1px solid var(--border-color); color: var(--text-primary); padding: 1.5rem; border-radius: 0.5rem; box-shadow: var(--shadow);">
        <div style="font-size: 2rem; font-weight: bold; margin-bottom: 0.5rem; color: var(--accent);">${overview.totalMembers}</div>
        <div style="color: var(--text-secondary);">Team Members</div>
      </div>
      <div style="background: var(--bg-elevated); border: 1px solid var(--border-color); color: var(--text-primary); padding: 1.5rem; border-radius: 0.5rem; box-shadow: var(--shadow);">
        <div style="font-size: 2rem; font-weight: bold; margin-bottom: 0.5rem; color: var(--warning-text);">${overview.totalNotes}</div>
        <div style="color: var(--text-secondary);">Notes Created</div>
      </div>
      <div style="background: var(--bg-elevated); border: 1px solid var(--border-color); color: var(--text-primary); padding: 1.5rem; border-radius: 0.5rem; box-shadow: var(--shadow);">
        <div style="font-size: 2rem; font-weight: bold; margin-bottom: 0.5rem; color: var(--secondary-color);">${overview.totalFiles}</div>
        <div style="color: var(--text-secondary);">Files Uploaded</div>
      </div>
      <div style="background: var(--bg-elevated); border: 1px solid var(--border-color); color: var(--text-primary); padding: 1.5rem; border-radius: 0.5rem; box-shadow: var(--shadow);">
        <div style="font-size: 2rem; font-weight: bold; margin-bottom: 0.5rem; color: var(--success);">${overview.projectAge}</div>
        <div style="color: var(--text-secondary);">Days Active</div>
      </div>
    </div>

    <!-- Activity Timeline -->
    <div style="background: var(--bg-subtle); border: 2px solid var(--border-color); border-radius: 0.5rem; padding: 1.5rem; margin-bottom: 2rem;">
      <h4 style="margin: 0 0 1rem 0; color: var(--text-primary);">📅 Activity Timeline</h4>
      <div style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 1rem;">
        <div>
          <div style="font-size: 1.5rem; font-weight: bold; color: var(--success);">${activityTimeline.lastWeek}</div>
          <div style="font-size: 0.9rem; color: var(--text-secondary);">Last 7 Days</div>
        </div>
        <div>
          <div style="font-size: 1.5rem; font-weight: bold; color: var(--accent);">${activityTimeline.lastMonth}</div>
          <div style="font-size: 0.9rem; color: var(--text-secondary);">Last 30 Days</div>
        </div>
        <div>
          <div style="font-size: 1.5rem; font-weight: bold; color: var(--warning-text);">${activityTimeline.allTime}</div>
          <div style="font-size: 0.9rem; color: var(--text-secondary);">All Time</div>
        </div>
      </div>
    </div>

    <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 2rem;">
      <!-- Top Contributors -->
      <div style="background: var(--bg-subtle); border: 2px solid var(--border-color); border-radius: 0.5rem; padding: 1.5rem;">
        <h4 style="margin: 0 0 1rem 0; color: var(--text-primary);">🏆 Top Contributors</h4>
        ${topContributors.length > 0 ? `
          <div style="display: flex; flex-direction: column; gap: 1rem;">
            ${topContributors.map((contributor, index) => `
              <div style="display: flex; align-items: center; gap: 1rem; padding: 0.75rem; background: var(--bg-elevated); border-radius: 0.5rem; border: 1px solid var(--border-muted); ${index === 0 ? 'border-color: var(--warning-text);' : ''}">
                <div style="font-size: 1.5rem;">${index === 0 ? '🥇' : index === 1 ? '🥈' : '🥉'}</div>
                <div style="flex: 1;">
                  <div style="font-weight: 600; color: var(--text-primary);">${escapeHtml(contributor.fullName || contributor.username)}</div>
                  <div style="font-size: 0.85rem; color: var(--text-secondary);">
                    ${contributor.breakdown.notes} notes, ${contributor.breakdown.files} files
                  </div>
                </div>
                <div style="font-size: 1.25rem; font-weight: bold; color: var(--primary-color);">${contributor.contributions}</div>
              </div>
            `).join('')}
          </div>
        ` : '<p style="text-align: center; color: var(--text-light); padding: 2rem;">No contributions yet</p>'}
      </div>

      <!-- Member Contributions Table -->
      <div style="background: var(--bg-subtle); border: 2px solid var(--border-color); border-radius: 0.5rem; padding: 1.5rem;">
        <h4 style="margin: 0 0 1rem 0; color: var(--text-primary);">👥 All Members</h4>
        <div style="max-height: 300px; overflow-y: auto;">
          ${memberContributions.length > 0 ? `
            <table style="width: 100%; border-collapse: collapse;">
              <thead style="background: var(--bg-elevated); position: sticky; top: 0;">
                <tr>
                  <th style="padding: 0.5rem; text-align: left; border-bottom: 2px solid var(--border-color); font-size: 0.85rem; color: var(--text-secondary);">Member</th>
                  <th style="padding: 0.5rem; text-align: center; border-bottom: 2px solid var(--border-color); font-size: 0.85rem; color: var(--text-secondary);">Notes</th>
                  <th style="padding: 0.5rem; text-align: center; border-bottom: 2px solid var(--border-color); font-size: 0.85rem; color: var(--text-secondary);">Files</th>
                  <th style="padding: 0.5rem; text-align: center; border-bottom: 2px solid var(--border-color); font-size: 0.85rem; color: var(--text-secondary);">Total</th>
                </tr>
              </thead>
              <tbody>
                ${memberContributions.map(member => `
                  <tr style="border-bottom: 1px solid var(--border-color);">
                    <td style="padding: 0.5rem;">
                      <div style="font-weight: 500; font-size: 0.9rem; color: var(--text-primary);">${escapeHtml(member.user.username)}</div>
                      <div style="font-size: 0.75rem; color: var(--text-secondary);">${member.role}</div>
                    </td>
                    <td style="padding: 0.5rem; text-align: center; color: var(--text-primary);">${member.notesCreated}</td>
                    <td style="padding: 0.5rem; text-align: center; color: var(--text-primary);">${member.filesUploaded}</td>
                    <td style="padding: 0.5rem; text-align: center; font-weight: bold; color: var(--primary-color);">${member.totalContributions}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          ` : '<p style="text-align: center; color: var(--text-light); padding: 2rem;">No member data available</p>'}
        </div>
      </div>
    </div>
  `;
}

// ============================================
// SHARING FUNCTIONS
// ============================================

async function openShareModal() {
  const modal = document.getElementById('shareProjectModal');
  modal.style.display = 'flex';
  
  // Check if project is already shared
  if (currentProject.shareSettings && currentProject.shareSettings.isPubliclyShared) {
    await loadShareSettings();
  } else {
    // Hide share status, show form to enable sharing
    document.getElementById('shareStatusInfo').style.display = 'none';
    document.getElementById('enableShareBtn').textContent = 'Enable Sharing';
    
    // Reset form
    document.getElementById('shareOverview').checked = true;
    document.getElementById('shareMembers').checked = true;
    document.getElementById('shareNotes').checked = true;
    document.getElementById('shareFiles').checked = true;
    document.getElementById('shareExpiry').value = '';
  }
}

function closeShareModal() {
  const modal = document.getElementById('shareProjectModal');
  modal.style.display = 'none';
}

async function loadShareSettings() {
  const shareStatusInfo = document.getElementById('shareStatusInfo');
  const shareLink = document.getElementById('shareLink');
  const enableShareBtn = document.getElementById('enableShareBtn');
  const shareCreatedDate = document.getElementById('shareCreatedDate');
  
  // Check if project has sharing enabled
  if (!currentProject || !currentProject.shareToken || !currentProject.shareSettings) {
    console.error('Share settings not available');
    return;
  }
  
  // Show share status section
  shareStatusInfo.style.display = 'block';
  enableShareBtn.textContent = 'Update Settings';
  
  // Set share link
  const baseUrl = window.location.origin;
  shareLink.value = `${baseUrl}/pages/sharedProject.html?token=${currentProject.shareToken}`;
  
  // Set created date
  if (currentProject.shareSettings.sharedAt) {
    const sharedAt = new Date(currentProject.shareSettings.sharedAt);
    shareCreatedDate.textContent = `Shared on ${sharedAt.toLocaleDateString('en-US', { 
      year: 'numeric', 
      month: 'long', 
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })}`;
  }
  
  // Load current settings with defaults
  const allowedSections = currentProject.shareSettings.allowedSections || {};
  document.getElementById('shareOverview').checked = allowedSections.overview !== false;
  document.getElementById('shareMembers').checked = allowedSections.members !== false;
  document.getElementById('shareNotes').checked = allowedSections.notes !== false;
  document.getElementById('shareFiles').checked = allowedSections.files !== false;
  
  // Set expiry if exists
  if (currentProject.shareSettings.shareExpiresAt) {
    const expiryDate = new Date(currentProject.shareSettings.shareExpiresAt);
    const localDatetime = new Date(expiryDate.getTime() - (expiryDate.getTimezoneOffset() * 60000))
      .toISOString()
      .slice(0, 16);
    document.getElementById('shareExpiry').value = localDatetime;
  } else {
    document.getElementById('shareExpiry').value = '';
  }
}

async function handleShareSettingsSubmit(e) {
  e.preventDefault();
  
  const allowedSections = {
    overview: document.getElementById('shareOverview').checked,
    members: document.getElementById('shareMembers').checked,
    notes: document.getElementById('shareNotes').checked,
    files: document.getElementById('shareFiles').checked
  };
  
  const expiryValue = document.getElementById('shareExpiry').value;
  const shareExpiresAt = expiryValue ? new Date(expiryValue).toISOString() : null;
  
  // Check if at least one section is selected
  const hasAnySection = Object.values(allowedSections).some(val => val === true);
  if (!hasAnySection) {
    showAlert('Please select at least one section to share', 'error');
    return;
  }
  
  try {
    const token = localStorage.getItem('token');
    
    // If project is not shared yet, enable sharing first
    if (!currentProject.shareSettings || !currentProject.shareSettings.isPubliclyShared) {
      const enableResponse = await fetch(`/api/projects/${currentProject._id}/share`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          allowedSections,
          shareExpiresAt
        })
      });
      
      if (!enableResponse.ok) {
        const error = await enableResponse.json();
        throw new Error(error.message || 'Failed to enable sharing');
      }
      
      const enableData = await enableResponse.json();
      currentProject = enableData.project;
      
      showAlert('Project sharing enabled successfully!', 'success');
    } else {
      // Update existing share settings
      const updateResponse = await fetch(`/api/projects/${currentProject._id}/share/settings`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          allowedSections,
          shareExpiresAt
        })
      });
      
      if (!updateResponse.ok) {
        const error = await updateResponse.json();
        throw new Error(error.message || 'Failed to update share settings');
      }
      
      const updateData = await updateResponse.json();
      currentProject = updateData.project;
      
      showAlert('Share settings updated successfully!', 'success');
    }
    
    // Reload share settings in the modal
    await loadShareSettings();
    
  } catch (error) {
    console.error('Share settings error:', error);
    showAlert(error.message || 'Failed to save share settings', 'error');
  }
}

async function disableProjectSharing() {
  if (!confirm('Are you sure you want to disable sharing? The current share link will stop working.')) {
    return;
  }
  
  try {
    const token = localStorage.getItem('token');
    const response = await fetch(`/api/projects/${currentProject._id}/share`, {
      method: 'DELETE',
      headers: {
        'Authorization': `Bearer ${token}`
      }
    });
    
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || 'Failed to disable sharing');
    }
    
    const data = await response.json();
    currentProject = data.project;
    
    showAlert('Project sharing disabled successfully', 'success');
    closeShareModal();
    
  } catch (error) {
    console.error('Disable sharing error:', error);
    showAlert(error.message || 'Failed to disable sharing', 'error');
  }
}

function copyShareLink() {
  const shareLinkInput = document.getElementById('shareLink');
  shareLinkInput.select();
  shareLinkInput.setSelectionRange(0, 99999); // For mobile devices
  
  // Copy to clipboard
  navigator.clipboard.writeText(shareLinkInput.value).then(() => {
    showAlert('Share link copied to clipboard!', 'success');
  }).catch(err => {
    console.error('Failed to copy:', err);
    showAlert('Failed to copy link', 'error');
  });
}

