/* =============================================
   Emi Amorosi — Portfolio
   Main JavaScript
   ============================================= */

(function () {
  'use strict';

  // ---- DOM References ----
  const html = document.documentElement;
  const header = document.getElementById('header');
  const heroSection = document.getElementById('hero');
  const themeToggle = document.getElementById('themeToggle');
  const themeToggleMobile = document.getElementById('themeToggleMobile');
  const langToggle = document.getElementById('langToggle');
  const langToggleMobile = document.getElementById('langToggleMobile');
  const menuToggle = document.getElementById('menuToggle');
  const mobileNav = document.getElementById('mobileNav');
  const sunIcon = document.getElementById('themeIcon-sun');
  const moonIcon = document.getElementById('themeIcon-moon');
  const projectTabs = document.querySelectorAll('.projects__tab');
  const projectCards = document.querySelectorAll('.project-card');

  // ---- State ----
  let currentLang = localStorage.getItem('portfolio-lang') || 'es';
  let currentTheme = localStorage.getItem('portfolio-theme') || getSystemTheme();
  let mobileMenuOpen = false;

  // ---- Initialize ----
  function init() {
    applyTheme(currentTheme);
    applyLanguage(currentLang);
    setupScrollObserver();
    setupHeaderScroll();
    setupProjectFilter();
    bindEvents();
  }

  // =============================================
  // THEME (Dark / Light Mode)
  // =============================================
  function getSystemTheme() {
    if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
      return 'dark';
    }
    return 'light';
  }

  function applyTheme(theme) {
    currentTheme = theme;
    html.setAttribute('data-theme', theme);
    localStorage.setItem('portfolio-theme', theme);
    updateThemeIcons(theme);
  }

  function toggleTheme() {
    const newTheme = currentTheme === 'light' ? 'dark' : 'light';
    applyTheme(newTheme);
  }

  function updateThemeIcons(theme) {
    if (sunIcon && moonIcon) {
      if (theme === 'dark') {
        sunIcon.style.display = 'none';
        moonIcon.style.display = 'block';
      } else {
        sunIcon.style.display = 'block';
        moonIcon.style.display = 'none';
      }
    }
  }

  // =============================================
  // LANGUAGE SWITCHER
  // =============================================
  function applyLanguage(lang) {
    currentLang = lang;
    localStorage.setItem('portfolio-lang', lang);
    html.setAttribute('lang', lang);

    // Update page title
    if (lang === 'en') {
      document.title = 'Emi Amorosi — Documenting real stories';
    } else {
      document.title = 'Emi Amorosi — Documentando historias reales';
    }

    // Update all translatable elements
    const elements = document.querySelectorAll('[data-es][data-en]');
    elements.forEach(function (el) {
      const text = el.getAttribute('data-' + lang);
      if (text) {
        el.textContent = text;
      }
    });
  }

  function toggleLanguage() {
    const newLang = currentLang === 'es' ? 'en' : 'es';
    applyLanguage(newLang);
  }

  // =============================================
  // HEADER SCROLL BEHAVIOR
  // =============================================
  function setupHeaderScroll() {
    if (!header || !heroSection) return;

    const heroObserver = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            header.classList.add('is-hero-visible');
            header.classList.remove('is-scrolled');
          } else {
            header.classList.remove('is-hero-visible');
            header.classList.add('is-scrolled');
          }
        });
      },
      {
        threshold: 0.1,
      }
    );

    heroObserver.observe(heroSection);
  }

  // =============================================
  // SCROLL REVEAL ANIMATIONS
  // =============================================
  function setupScrollObserver() {
    const revealElements = document.querySelectorAll('.reveal');

    if (!revealElements.length) return;

    const observer = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      },
      {
        threshold: 0.08,
        rootMargin: '0px 0px -40px 0px',
      }
    );

    revealElements.forEach(function (el) {
      observer.observe(el);
    });
  }

  // =============================================
  // PROJECT FILTER TABS
  // =============================================
  function setupProjectFilter() {
    if (!projectTabs.length || !projectCards.length) return;

    projectTabs.forEach(function (tab) {
      tab.addEventListener('click', function () {
        const filter = this.getAttribute('data-filter');

        // Update active tab
        projectTabs.forEach(function (t) {
          t.classList.remove('is-active');
        });
        this.classList.add('is-active');

        // Filter cards
        projectCards.forEach(function (card) {
          const category = card.getAttribute('data-category');
          if (filter === 'all' || category === filter) {
            card.style.display = '';
            // Re-trigger animation
            card.classList.remove('is-visible');
            void card.offsetWidth; // force reflow
            card.classList.add('is-visible');
          } else {
            card.style.display = 'none';
          }
        });
      });
    });
  }

  // =============================================
  // MOBILE MENU
  // =============================================
  function toggleMobileMenu() {
    mobileMenuOpen = !mobileMenuOpen;
    menuToggle.classList.toggle('is-open', mobileMenuOpen);
    mobileNav.classList.toggle('is-open', mobileMenuOpen);
    document.body.style.overflow = mobileMenuOpen ? 'hidden' : '';
  }

  function closeMobileMenu() {
    if (mobileMenuOpen) {
      mobileMenuOpen = false;
      menuToggle.classList.remove('is-open');
      mobileNav.classList.remove('is-open');
      document.body.style.overflow = '';
    }
  }

  // =============================================
  // SMOOTH SCROLL
  // =============================================
  function handleSmoothScroll(e) {
    const href = e.currentTarget.getAttribute('href');
    if (href && href.startsWith('#')) {
      e.preventDefault();
      const target = document.querySelector(href);
      if (target) {
        target.scrollIntoView({ behavior: 'smooth' });
        closeMobileMenu();
      }
    }
  }

  // =============================================
  // EVENT BINDINGS
  // =============================================
  function bindEvents() {
    // Theme toggles
    if (themeToggle) {
      themeToggle.addEventListener('click', toggleTheme);
    }
    if (themeToggleMobile) {
      themeToggleMobile.addEventListener('click', toggleTheme);
    }

    // Language toggles
    if (langToggle) {
      langToggle.addEventListener('click', toggleLanguage);
    }
    if (langToggleMobile) {
      langToggleMobile.addEventListener('click', toggleLanguage);
    }

    // Mobile menu
    if (menuToggle) {
      menuToggle.addEventListener('click', toggleMobileMenu);
    }

    // Smooth scroll for all internal links
    document.querySelectorAll('a[href^="#"]').forEach(function (link) {
      link.addEventListener('click', handleSmoothScroll);
    });

    // Close mobile nav on link click
    document.querySelectorAll('.mobile-nav__link').forEach(function (link) {
      link.addEventListener('click', function () {
        closeMobileMenu();
      });
    });

    // System theme change listener
    if (window.matchMedia) {
      window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', function (e) {
        // Only auto-switch if user hasn't manually set a preference
        if (!localStorage.getItem('portfolio-theme')) {
          applyTheme(e.matches ? 'dark' : 'light');
        }
      });
    }

    // Keyboard accessibility - close mobile menu on Escape
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && mobileMenuOpen) {
        closeMobileMenu();
      }
    });
  }

  // ---- Boot ----
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
