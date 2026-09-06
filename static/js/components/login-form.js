export function initLoginForm(formId, errorId, successId) {
  const form = document.getElementById(formId);
  if (!form) return;
  const errorEl = document.getElementById(errorId);
  const successEl = document.getElementById(successId);
  form.addEventListener('submit', (e) => {
    // let Django handle POST; this is for client-side UX enhancement
    // clear previous messages
    if (errorEl) errorEl.textContent = '';
    if (successEl) successEl.textContent = '';
  });
  // auto-focus first input
  const firstInput = form.querySelector('input[type="text"]');
  if (firstInput) firstInput.focus();
}
