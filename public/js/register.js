// Register page functionality
document.addEventListener('DOMContentLoaded', () => {
  // Redirect if already logged in
  redirectIfAuthenticated();

  const registerForm = document.getElementById('registerForm');

  registerForm.addEventListener('submit', async (e) => {
    e.preventDefault();

    const username = document.getElementById('username').value.trim();
    const email = document.getElementById('email').value.trim();
    const fullName = document.getElementById('fullName').value.trim();
    const password = document.getElementById('password').value;
    const confirmPassword = document.getElementById('confirmPassword').value;

    // Basic validation
    if (!username || !email || !password || !confirmPassword) {
      showAlert('Please fill in all required fields', 'error');
      return;
    }

    // Username validation
    const usernameRegex = /^[a-zA-Z0-9_]+$/;
    if (!usernameRegex.test(username)) {
      showAlert('Username can only contain letters, numbers, and underscores', 'error');
      return;
    }

    if (username.length < 3 || username.length > 30) {
      showAlert('Username must be between 3 and 30 characters', 'error');
      return;
    }

    // Email validation
    const emailRegex = /^\w+([\.-]?\w+)*@\w+([\.-]?\w+)*(\.\w{2,3})+$/;
    if (!emailRegex.test(email)) {
      showAlert('Please enter a valid email address', 'error');
      return;
    }

    // Password validation
    if (password.length < 6) {
      showAlert('Password must be at least 6 characters long', 'error');
      return;
    }

    if (password !== confirmPassword) {
      showAlert('Passwords do not match', 'error');
      return;
    }

    try {
      setButtonLoading('submitBtn', true, 'Creating account...');

      const response = await register({
        username,
        email,
        password,
        fullName
      });

      showAlert('Account created successfully! Redirecting...', 'success');

      // Redirect to dashboard after successful registration
      setTimeout(() => {
        window.location.href = '/pages/dashboard.html';
      }, 1500);

    } catch (error) {
      console.error('Registration error:', error);
      showAlert(error.message || 'Registration failed. Please try again.', 'error');
      setButtonLoading('submitBtn', false);
    }
  });

  // Password match validation on blur
  document.getElementById('confirmPassword').addEventListener('blur', () => {
    const password = document.getElementById('password').value;
    const confirmPassword = document.getElementById('confirmPassword').value;

    if (confirmPassword && password !== confirmPassword) {
      showAlert('Passwords do not match', 'error');
    }
  });
});
