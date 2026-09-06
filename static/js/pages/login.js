import { initLoginForm } from '../components/login-form.js';

document.addEventListener('DOMContentLoaded', () => {
  initLoginTabs();
  initLoginForm('login-form', 'error-message', 'success-message');
  initLoginForm('student-login-form', 'student-error-message', 'student-success-message');
});

function initLoginTabs() {
  const tabs = document.querySelectorAll('.login-tab');
  const panels = document.querySelectorAll('.login-tab-panel');
  const tabsContainer = document.querySelector('.login-tabs');

  tabs.forEach(tab => {
    tab.addEventListener('click', () => {
      const targetTab = tab.dataset.tab;

      tabs.forEach(t => {
        t.classList.remove('active');
        t.setAttribute('aria-selected', 'false');
      });
      tab.classList.add('active');
      tab.setAttribute('aria-selected', 'true');

      if (tabsContainer) {
        tabsContainer.dataset.active = targetTab;
      }

      panels.forEach(panel => {
        if (panel.id === `${targetTab}-login-panel`) {
          panel.classList.add('active');
          panel.hidden = false;
          const firstInput = panel.querySelector('input');
          if (firstInput) firstInput.focus();
        } else {
          panel.classList.remove('active');
          panel.hidden = true;
        }
      });
    });

    tab.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        tab.click();
      }
    });
  });
}