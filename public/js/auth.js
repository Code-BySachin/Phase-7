// API Base URL
const API_URL = window.location.origin + '/api';

// Auth utility functions
const AuthService = {
  // Save token to localStorage
  saveToken(token) {
    localStorage.setItem('token', token);
  },

  // Get token from localStorage
  getToken() {
    return localStorage.getItem('token');
  },

  // Remove token from localStorage
  removeToken() {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
  },

  // Save user data to localStorage
  saveUser(user) {
    localStorage.setItem('user', JSON.stringify(user));
  },

  // Get user data from localStorage
  getUser() {
    const user = localStorage.getItem('user');
    return user ? JSON.parse(user) : null;
  },

  // Check if user is authenticated
  isAuthenticated() {
    return !!this.getToken();
  },

  // Get authorization headers
  getAuthHeaders() {
    const token = this.getToken();
    return {
      'Content-Type': 'application/json',
      'Authorization': token ? `Bearer ${token}` : ''
    };
  }
};

// API request helper
async function apiRequest(url, options = {}) {
  try {
    const response = await fetch(url, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...options.headers
      }
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || 'Something went wrong');
    }

    return data;
  } catch (error) {
    throw error;
  }
}

// Register user
async function register(userData) {
  const data = await apiRequest(`${API_URL}/auth/register`, {
    method: 'POST',
    body: JSON.stringify(userData)
  });

  if (data.token) {
    AuthService.saveToken(data.token);
    AuthService.saveUser(data.user);
  }

  return data;
}

// Login user
async function login(credentials) {
  const data = await apiRequest(`${API_URL}/auth/login`, {
    method: 'POST',
    body: JSON.stringify(credentials)
  });

  if (data.token) {
    AuthService.saveToken(data.token);
    AuthService.saveUser(data.user);
  }

  return data;
}

// Logout user
function logout() {
  AuthService.removeToken();
  window.location.href = '/';
}

// Get current user
async function getCurrentUser() {
  const data = await apiRequest(`${API_URL}/auth/me`, {
    method: 'GET',
    headers: AuthService.getAuthHeaders()
  });

  if (data.user) {
    AuthService.saveUser(data.user);
  }

  return data.user;
}

// Update user profile
async function updateProfile(profileData) {
  const data = await apiRequest(`${API_URL}/auth/profile`, {
    method: 'PUT',
    headers: AuthService.getAuthHeaders(),
    body: JSON.stringify(profileData)
  });

  if (data.user) {
    AuthService.saveUser(data.user);
  }

  return data;
}

// UI Helper functions
function showAlert(message, type = 'error') {
  const alertDiv = document.getElementById('alertMessage');
  if (alertDiv) {
    alertDiv.innerHTML = `
      <div class="alert alert-${type}">
        ${message}
      </div>
    `;

    // Auto-hide after 5 seconds
    setTimeout(() => {
      alertDiv.innerHTML = '';
    }, 5000);
  }
}

function setButtonLoading(buttonId, isLoading, loadingText = 'Loading...') {
  const button = document.getElementById(buttonId);
  if (button) {
    if (isLoading) {
      button.disabled = true;
      button.dataset.originalText = button.textContent;
      button.innerHTML = `<span class="loading"></span> ${loadingText}`;
    } else {
      button.disabled = false;
      button.textContent = button.dataset.originalText || 'Submit';
    }
  }
}

// Check authentication on page load
function checkAuth() {
  const navLinks = document.getElementById('navLinks');
  const navUser = document.getElementById('navUser');
  
  if (AuthService.isAuthenticated()) {
    const user = AuthService.getUser();
    
    if (navLinks) navLinks.style.display = 'none';
    if (navUser) {
      navUser.style.display = 'flex';
      const greeting = document.getElementById('userGreeting');
      if (greeting && user) {
        greeting.textContent = `Hello, ${user.username || user.email}!`;
      }
    }
  } else {
    if (navLinks) navLinks.style.display = 'flex';
    if (navUser) navUser.style.display = 'none';
  }
}

// Protect routes (redirect to login if not authenticated)
function protectRoute() {
  if (!AuthService.isAuthenticated()) {
    window.location.href = '/pages/login.html';
  }
}

// Redirect if already authenticated
function redirectIfAuthenticated() {
  if (AuthService.isAuthenticated()) {
    window.location.href = '/';
  }
}
