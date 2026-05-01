// Create Project page functionality
document.addEventListener('DOMContentLoaded', () => {
  // Protect this route
  protectRoute();
  checkAuth();

  const form = document.getElementById('createProjectForm');
  const descriptionField = document.getElementById('description');
  const charCount = document.getElementById('charCount');

  // Character counter for description
  descriptionField.addEventListener('input', () => {
    charCount.textContent = descriptionField.value.length;
  });

  // Form submission
  form.addEventListener('submit', async (e) => {
    e.preventDefault();

    const name = document.getElementById('name').value.trim();
    const description = document.getElementById('description').value.trim();
    const status = document.getElementById('status').value;
    const visibility = document.getElementById('visibility').value;
    const tagsInput = document.getElementById('tags').value.trim();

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
      setButtonLoading('submitBtn', true, 'Creating project...');

      const response = await createProject({
        name,
        description,
        status,
        visibility,
        tags
      });

      showAlert('Project created successfully!', 'success');

      // Redirect to project details page
      setTimeout(() => {
        window.location.href = `/pages/projectDetails.html?id=${response.project._id}`;
      }, 1000);

    } catch (error) {
      console.error('Create project error:', error);
      showAlert(error.message || 'Failed to create project. Please try again.', 'error');
      setButtonLoading('submitBtn', false);
    }
  });
});
