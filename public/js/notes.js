// Notes API utility functions

// Create a new note
async function createNote(projectId, noteData) {
  const data = await apiRequest(`${API_URL}/projects/${projectId}/notes`, {
    method: 'POST',
    headers: AuthService.getAuthHeaders(),
    body: JSON.stringify(noteData)
  });
  return data;
}

// Get all notes for a project
async function getProjectNotes(projectId) {
  const data = await apiRequest(`${API_URL}/projects/${projectId}/notes`, {
    method: 'GET',
    headers: AuthService.getAuthHeaders()
  });
  return data;
}

// Get a single note by ID
async function getNote(noteId) {
  const data = await apiRequest(`${API_URL}/notes/${noteId}`, {
    method: 'GET',
    headers: AuthService.getAuthHeaders()
  });
  return data;
}

// Update a note
async function updateNote(noteId, noteData) {
  const data = await apiRequest(`${API_URL}/notes/${noteId}`, {
    method: 'PUT',
    headers: AuthService.getAuthHeaders(),
    body: JSON.stringify(noteData)
  });
  return data;
}

// Delete a note
async function deleteNote(noteId) {
  const data = await apiRequest(`${API_URL}/notes/${noteId}`, {
    method: 'DELETE',
    headers: AuthService.getAuthHeaders()
  });
  return data;
}

// AI Functions
async function explainContent(content) {
  const data = await apiRequest(`${API_URL}/ai/explain`, {
    method: 'POST',
    headers: AuthService.getAuthHeaders(),
    body: JSON.stringify({ content })
  });
  return data;
}

async function improveContent(content) {
  const data = await apiRequest(`${API_URL}/ai/improve`, {
    method: 'POST',
    headers: AuthService.getAuthHeaders(),
    body: JSON.stringify({ content })
  });
  return data;
}

async function generateDocumentation(code, language) {
  const data = await apiRequest(`${API_URL}/ai/generate-docs`, {
    method: 'POST',
    headers: AuthService.getAuthHeaders(),
    body: JSON.stringify({ code, language })
  });
  return data;
}
