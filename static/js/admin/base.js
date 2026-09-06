document.addEventListener('DOMContentLoaded', () => {
  initUserMenu();
  initSidebar();
  initTables();
  initForms();
});

function initUserMenu() {
  const trigger = document.querySelector('.user-menu-trigger');
  const menu = document.querySelector('.user-menu');

  if (trigger && menu) {
    trigger.addEventListener('click', (e) => {
      e.stopPropagation();
      const expanded = trigger.getAttribute('aria-expanded') === 'true';
      trigger.setAttribute('aria-expanded', !expanded);
    });

    document.addEventListener('click', (e) => {
      if (!menu.contains(e.target)) {
        trigger.setAttribute('aria-expanded', 'false');
      }
    });
  }
}

function initSidebar() {
  const sidebarLinks = document.querySelectorAll('.sidebar-nav a');
  sidebarLinks.forEach(link => {
    link.addEventListener('click', () => {
      if (window.innerWidth < 900) {
        document.querySelector('.admin-sidebar')?.classList.remove('open');
      }
    });
  });
  // Collapsible dropdowns (Governance, CMS, etc.)
  document.querySelectorAll('.nav-section.collapsible').forEach(sec => {
    const btn = sec.querySelector('.nav-section-toggle');
    if (!btn) return;
    const isActive = !!sec.querySelector('a.active');
    if (isActive) {
      sec.setAttribute('aria-expanded', 'true');
      btn.setAttribute('aria-expanded', 'true');
    }
    btn.addEventListener('click', () => {
      const expanded = sec.getAttribute('aria-expanded') === 'true';
      sec.setAttribute('aria-expanded', !expanded);
      btn.setAttribute('aria-expanded', !expanded);
    });
  });
}

function initTables() {
  const tables = document.querySelectorAll('.results-table');
  tables.forEach(table => {
    const rows = table.querySelectorAll('tbody tr');
    rows.forEach(row => {
      row.addEventListener('click', (e) => {
        if (e.target.tagName === 'A' || e.target.tagName === 'BUTTON') return;
        const link = row.querySelector('td:first-child a');
        if (link) {
          window.location.href = link.href;
        }
      });
      row.style.cursor = 'pointer';
    });
  });
}

function initForms() {
  const forms = document.querySelectorAll('form');
  forms.forEach(form => {
    const inputs = form.querySelectorAll('input, select, textarea');
    inputs.forEach(input => {
      input.addEventListener('focus', () => {
        input.parentElement.classList.add('focused');
      });
      input.addEventListener('blur', () => {
        input.parentElement.classList.remove('focused');
      });
    });
  });
}

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    const menu = document.querySelector('.user-menu');
    const trigger = document.querySelector('.user-menu-trigger');
    if (menu && trigger) {
      trigger.setAttribute('aria-expanded', 'false');
    }
  }
});