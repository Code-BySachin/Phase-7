// Main page functionality
document.addEventListener('DOMContentLoaded', () => {
  initializeTheme();
  initializeNavigation();
  initializePageTabs();

  // Check authentication status and update UI
  if (typeof checkAuth === 'function') {
    checkAuth();
  }
  
  // Update hero buttons based on login status
  updateHeroButtons();

  // Smooth scroll for anchor links
  document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', function (e) {
      e.preventDefault();
      const target = document.querySelector(this.getAttribute('href'));
      if (target) {
        target.scrollIntoView({
          behavior: 'smooth',
          block: 'start'
        });
      }
    });
  });

  // Add animation to feature cards on scroll
  const observerOptions = {
    threshold: 0.1,
    rootMargin: '0px 0px -50px 0px'
  };

  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.style.opacity = '0';
        entry.target.style.transform = 'translateY(20px)';
        
        setTimeout(() => {
          entry.target.style.transition = 'opacity 0.6s ease, transform 0.6s ease';
          entry.target.style.opacity = '1';
          entry.target.style.transform = 'translateY(0)';
        }, 100);
        
        observer.unobserve(entry.target);
      }
    });
  }, observerOptions);

  // Observe all feature cards
  document.querySelectorAll('.feature-card').forEach(card => {
    observer.observe(card);
  });
});

const THEME_STORAGE_KEY = 'collabsphere-theme';

function initializeTheme() {
  const storedTheme = localStorage.getItem(THEME_STORAGE_KEY);
  const prefersLight = window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches;
  const theme = storedTheme || (prefersLight ? 'light' : 'dark');

  applyTheme(theme);
}

function applyTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme);
  localStorage.setItem(THEME_STORAGE_KEY, theme);

  const toggles = document.querySelectorAll('[data-theme-toggle]');
  toggles.forEach(toggle => {
    toggle.textContent = theme === 'dark' ? 'Light' : 'Dark';
    toggle.setAttribute('aria-label', theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme');
    toggle.setAttribute('title', theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme');
  });
}

function toggleTheme() {
  const currentTheme = document.documentElement.getAttribute('data-theme') || 'dark';
  applyTheme(currentTheme === 'dark' ? 'light' : 'dark');
}

function initializeNavigation() {
  const navbar = document.querySelector('.navbar .container');

  if (!navbar) {
    createFloatingThemeToggle();
    return;
  }

  const navLinks = document.getElementById('navLinks');
  const navUser = document.getElementById('navUser');

  const navControls = document.createElement('div');
  navControls.className = 'nav-controls';

  const themeToggle = document.createElement('button');
  themeToggle.type = 'button';
  themeToggle.className = 'theme-toggle';
  themeToggle.setAttribute('data-theme-toggle', 'true');
  themeToggle.addEventListener('click', toggleTheme);

  navControls.appendChild(themeToggle);

  if (navLinks || navUser) {
    const navToggle = document.createElement('button');
    navToggle.type = 'button';
    navToggle.className = 'nav-toggle';
    navToggle.setAttribute('aria-label', 'Toggle navigation menu');
    navToggle.innerHTML = '<span></span><span></span><span></span>';

    navToggle.addEventListener('click', () => {
      if (navLinks) navLinks.classList.toggle('is-open');
      if (navUser) navUser.classList.toggle('is-open');
    });

    navControls.appendChild(navToggle);
  }

  navbar.insertBefore(navControls, navUser || null);
  setActiveNavigationState();
  const currentTheme = document.documentElement.getAttribute('data-theme') || 'dark';
  applyTheme(currentTheme);
}

function initializePageTabs() {
  const currentGroup = getCurrentNavGroup();
  document.querySelectorAll('.page-tab[data-nav-group]').forEach(tab => {
    if (tab.dataset.navGroup === currentGroup) {
      tab.classList.add('is-active');
      tab.setAttribute('aria-current', 'page');
    }
  });
}

function setActiveNavigationState() {
  const currentGroup = getCurrentNavGroup();
  document.querySelectorAll('.nav-link[data-nav-group]').forEach(link => {
    if (link.dataset.navGroup === currentGroup) {
      link.classList.add('is-active');
      link.setAttribute('aria-current', 'page');
    }
  });
}

function getCurrentNavGroup() {
  const path = window.location.pathname.toLowerCase();

  if (path.includes('/pages/dashboard.html')) return 'dashboard';
  if (path.includes('/pages/projects.html')) return 'projects';
  if (path.includes('/pages/createproject.html')) return 'projects';
  if (path.includes('/pages/projectdetails.html')) return 'projects';
  if (path.includes('/pages/sharedproject.html')) return 'projects';
  if (path.includes('/pages/browseprojects.html')) return 'browse';
  if (path.includes('/pages/login.html')) return 'login';
  if (path.includes('/pages/register.html')) return 'register';

  return 'home';
}

function createFloatingThemeToggle() {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'theme-toggle floating-theme-toggle';
  button.setAttribute('data-theme-toggle', 'true');
  button.addEventListener('click', toggleTheme);

  document.body.appendChild(button);
  const currentTheme = document.documentElement.getAttribute('data-theme') || 'dark';
  applyTheme(currentTheme);
}

// Handle feature card clicks - check authentication
function handleFeatureClick(event, targetUrl) {
  // Check if user is authenticated
  const isAuthenticated = AuthService.isAuthenticated();
  
  if (!isAuthenticated) {
    // User is not logged in - show prompt and redirect to login
    event.preventDefault();
    
    // Store the intended destination
    localStorage.setItem('redirectAfterLogin', targetUrl);
    
    // Redirect to login with a message
    window.location.href = '/pages/login.html';
    return false;
  }
  
  // User is authenticated - allow normal navigation
  return true;
}

// Update hero buttons based on authentication status
function updateHeroButtons() {
  const heroButtons = document.getElementById('heroButtons');
  const heroButtonsLoggedIn = document.getElementById('heroButtonsLoggedIn');
  
  if (heroButtons && heroButtonsLoggedIn) {
    if (AuthService.isAuthenticated()) {
      heroButtons.style.display = 'none';
      heroButtonsLoggedIn.style.display = 'flex';
    } else {
      heroButtons.style.display = 'flex';
      heroButtonsLoggedIn.style.display = 'none';
    }
  }
}
