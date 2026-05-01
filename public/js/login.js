// Login page functionality
document.addEventListener('DOMContentLoaded', () => {
  // Redirect if already logged in
  redirectIfAuthenticated();

  const loginForm = document.getElementById('loginForm');

  loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();

    const email = document.getElementById('email').value.trim();
    const password = document.getElementById('password').value;

    // Basic validation
    if (!email || !password) {
      showAlert('Please fill in all fields', 'error');
      return;
    }

    try {
      setButtonLoading('submitBtn', true, 'Logging in...');

      const response = await login({ email, password });

      showAlert(response.message || 'Login successful!', 'success');

      // Check if there's a redirect URL stored
      const redirectUrl = localStorage.getItem('redirectAfterLogin');
      
      // Clear the stored redirect URL
      localStorage.removeItem('redirectAfterLogin');

      // Redirect to the intended page or dashboard
      setTimeout(() => {
        window.location.href = redirectUrl || '/pages/dashboard.html';
      }, 1000);

    } catch (error) {
      console.error('Login error:', error);
      showAlert(error.message || 'Login failed. Please try again.', 'error');
      setButtonLoading('submitBtn', false);
    }
  });

  // Add enter key support
  document.getElementById('password').addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
      loginForm.dispatchEvent(new Event('submit'));
    }
  });
});
