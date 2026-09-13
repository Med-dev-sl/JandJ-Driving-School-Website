(() => {
  const form = document.getElementById('registration-form');
  if (!form) return;

  const panels = [...form.querySelectorAll('[data-panel]')];
  const steps = [...form.querySelectorAll('.step')];
  const next = document.getElementById('next-button');
  const back = document.getElementById('back-button');
  const submit = document.getElementById('submit-button');
  const previewBtn = document.getElementById('preview-button');
  const status = document.getElementById('step-status');
  const alertBox = document.getElementById('form-alert');
  const successModal = document.getElementById('success-modal');
  const docModal = document.getElementById('doc-modal');
  const docCanvas = document.getElementById('doc-canvas');
  let current = 1;

  const FIELD_STEP = {
    surname: 1, other_names: 1, gender: 1, date_of_birth: 1, nationality: 1, birth_region: 1, birth_city: 1,
    marital_status: 1, address: 1, phone_numbers: 1, occupation: 1, passport_photo: 1,
    eye_problem: 2, mental_illness: 2, severe_illness: 2, temperament: 2, health_explanation: 2,
    invited_to_police: 2, arrested_by_police: 2, detained: 2, charged_with_offence: 2, jailed: 2,
    driven_before: 3, vehicle_class: 3, ready_to_start: 3, accepts_other_class: 3,
    training_type: 3, training_duration: 3, cost: 3, applicant_choice: 3,
  };

  const value = (name) => {
    const el = form.querySelector(`[name="${name}"]`);
    if (!el) return '';
    if (el.type === 'checkbox') return el.checked ? 'Yes' : 'No';
    if (el.tagName === 'SELECT') return el.selectedOptions[0]?.textContent || el.value;
    return el.value;
  };
  const rawValue = (name) => form.querySelector(`[name="${name}"]`)?.value || '';

  const esc = (str) => String(str == null ? '' : str)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');

  function showAlert(text) {
    alertBox.textContent = text || '';
    alertBox.hidden = !text;
  }
  function clearFieldErrors() {
    form.querySelectorAll('.input-error').forEach((el) => { el.classList.remove('input-error'); el.removeAttribute('aria-invalid'); });
    form.querySelectorAll('.field-error--js').forEach((el) => el.remove());
    clearPhotoError();
  }
  function markFieldError(name, message) {
    if (name === 'passport_photo') {
      showPhotoError(message);
      photoFrame.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }
    const input = form.querySelector(`[name="${name}"]`);
    if (!input) return;
    input.classList.add('input-error');
    input.setAttribute('aria-invalid', 'true');
    const parent = input.closest('.field, .check-row');
    if (parent && !parent.querySelector('.field-error--js')) {
      const small = document.createElement('small');
      small.className = 'field-error field-error--js';
      small.textContent = message;
      parent.appendChild(small);
    }
  }

  function updateReview() {
    const surname = rawValue('surname');
    const otherNames = rawValue('other_names');
    const name = `${surname}, ${otherNames}`.replace(/^, $/, '');
    document.getElementById('review-name').textContent = name || 'Not entered yet';
    document.getElementById('review-contact').textContent = `${value('phone_numbers')}${value('occupation') ? ` • ${value('occupation')}` : ''}`.trim() || 'Contact details will appear here.';
    const birthPart = [value('birth_region'), value('birth_city')].filter(Boolean).join(', ');
    document.getElementById('review-birth').textContent = `${value('date_of_birth') || 'Date not entered'}${value('nationality') ? ` • ${value('nationality')}` : ''}${birthPart ? ` • Born: ${birthPart}` : ''}`;
    document.getElementById('review-address').textContent = value('address') || 'Not entered';
    document.getElementById('review-training').textContent = `${value('training_type') || 'Training not selected'}${value('training_duration') ? ` • ${value('training_duration')}` : ''}`;
    document.getElementById('review-photo-state').textContent = photo.src ? 'Uploaded ✓' : 'Not uploaded';
    const initials = `${surname[0] || 'J'}${otherNames[0] || 'J'}`.toUpperCase();
    document.getElementById('review-initials').textContent = initials;
  }

  function show(stepNumber) {
    current = stepNumber;
    panels.forEach((panel) => panel.classList.toggle('active', Number(panel.dataset.panel) === current));
    steps.forEach((step) => step.classList.toggle('active', Number(step.dataset.step) === current));
    back.hidden = current === 1;
    next.hidden = current >= panels.length;
    previewBtn.hidden = current !== panels.length;
    submit.hidden = current !== panels.length;
    status.textContent = `Step ${current} of ${panels.length}`;
    if (current === panels.length) updateReview();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function validatePanel(stepNumber) {
    const panel = panels[stepNumber - 1];
    const required = [...panel.querySelectorAll('[required]')];
    let valid = true;
    required.forEach((field) => {
      field.removeAttribute('aria-invalid');
      field.classList.remove('input-error');
      if (!field.value.trim()) {
        valid = false;
        field.setAttribute('aria-invalid', 'true');
        field.classList.add('input-error');
      }
    });
    if (stepNumber === 1 && photoInput && !photoInput.files.length) {
      valid = false;
      showPhotoError('Upload the applicant\'s passport photo first to continue.');
      photoFrame.classList.add('error');
      photoInput.focus();
    }
    if (stepNumber === 1 && typeof currentCountry === 'function') {
      const found = currentCountry();
      const phoneEl = form.querySelector('[name="phone_numbers"]');
      if (found && phoneEl && phoneEl.value.trim()) {
        const digits = phoneEl.value.replace(/\D/g, '');
        const cc = (found.calling_code || '').replace(/\D/g, '');
        const local = digits.replace(new RegExp(`^${cc}`), '');
        const ok = local.length === found.national_digits || digits.length === cc.length + found.national_digits;
        if (!ok) {
          valid = false;
          phoneEl.setAttribute('aria-invalid', 'true');
          phoneEl.classList.add('input-error');
          showAlert(`Phone number for ${found.name} should have ${found.national_digits} local digits (${found.calling_code} + ${found.national_digits} digits).`);
          phoneEl.focus();
        }
      }
    }
    return valid;
  }

  function validateAll() {
    let invalid = [];
    panels.forEach((panel, i) => {
      panel.querySelectorAll('[required]').forEach((field) => {
        if (!field.value.trim()) invalid.push({ field, step: i + 1 });
      });
    });
    if (invalid.length) {
      show(Math.max(1, invalid[0].step));
      requestAnimationFrame(() => {
        const first = panels[invalid[0].step - 1].querySelector('[aria-invalid]');
        (invalid[0].field || first)?.focus();
      });
      return false;
    }
    return true;
  }

  next.addEventListener('click', () => { if (validatePanel(current)) show(current + 1); });
  back.addEventListener('click', () => show(current - 1));
  steps.forEach((step) => step.addEventListener('click', () => {
    const requested = Number(step.dataset.step);
    if (requested < current || (requested === current + 1 && validatePanel(current))) show(requested);
  }));

  const photo = document.getElementById('review-photo');
  const photoInput = form.querySelector('[name="passport_photo"]');
  const photoFrame = document.getElementById('photo-frame');
  const photoPlaceholder = document.getElementById('photo-placeholder');
  const photoError = document.getElementById('photo-error');
  const photoFileName = document.getElementById('photo-file-name');
  const photoRemove = document.getElementById('photo-remove');

  function showPhotoError(message) {
    photoError.textContent = message || '';
    photoError.hidden = !message;
    if (message) photoFrame.classList.add('error');
  }
  function clearPhotoError() {
    photoError.textContent = '';
    photoError.hidden = true;
    photoFrame.classList.remove('error');
  }

  function setPhotoPreview(file) {
    const url = URL.createObjectURL(file);
    document.getElementById('passport-preview').src = url;
    document.getElementById('passport-preview').hidden = false;
    photoPlaceholder.hidden = true;
    photo.src = url;
    photo.hidden = false;
    document.getElementById('review-initials').hidden = true;
    if (photoFileName) {
      photoFileName.textContent = file.name;
      photoFileName.hidden = false;
    }
    if (photoRemove) photoRemove.hidden = false;
  }

  function clearPhoto() {
    photoInput.value = '';
    const preview = document.getElementById('passport-preview');
    preview.removeAttribute('src');
    preview.hidden = true;
    photoPlaceholder.hidden = false;
    photo.src = '';
    photo.hidden = true;
    document.getElementById('review-initials').hidden = false;
    if (photoFileName) { photoFileName.textContent = ''; photoFileName.hidden = true; }
    if (photoRemove) photoRemove.hidden = true;
    clearPhotoError();
  }

  photoInput?.addEventListener('change', (event) => {
    const file = event.target.files[0];
    if (!file) return;
    const okType = /image\/(jpeg|png|webp|gif)/.test(file.type);
    const okSize = file.size <= 5 * 1024 * 1024;
    if (!okType || !okSize) {
      showPhotoError(okType ? 'Photo too large. Maximum 5 MB.' : 'Invalid photo type. Use JPG, PNG or WEBP.');
      photoInput.value = '';
      return;
    }
    clearPhotoError();
    setPhotoPreview(file);
  });
  photoRemove?.addEventListener('click', clearPhoto);

  // ---- Letterhead data for the live client document preview ----
  const script = document.getElementById('letterhead-data');
  let letterhead = {};
  if (script) { try { letterhead = JSON.parse(script.textContent); } catch (e) { letterhead = {}; } }

  // ---- Programs from the database: cascade duration + cost from the chosen program ----
  const coursesScript = document.getElementById('courses-data');
  let courses = [];
  if (coursesScript) { try { courses = JSON.parse(coursesScript.textContent); } catch (e) { courses = []; } }
  const trainingType = form.querySelector('[name="training_type"]');
  const trainingDurationEl = form.querySelector('[name="training_duration"]');
  const costSelect = form.querySelector('[name="cost"]');
  const programLock = document.getElementById('program-lock');

  function ensureOption(select, value, label) {
    if (!select || !value) return;
    if (![...select.options].some((o) => o.value === value)) {
      const opt = document.createElement('option');
      opt.value = value;
      opt.textContent = label;
      select.appendChild(opt);
    }
  }

  function updateProgram() {
    const choice = trainingType ? trainingType.value : '';
    const found = courses.find((c) => c.title === choice);
    if (found) {
      if (trainingDurationEl) {
        ensureOption(trainingDurationEl, found.duration, found.duration);
        trainingDurationEl.value = found.duration;
      }
      if (costSelect) {
        ensureOption(costSelect, found.price, `SLe ${found.price}`);
        costSelect.value = found.price;
      }
    }
    if (programLock) {
      if (found) {
        programLock.hidden = false;
        programLock.innerHTML = `Selected program: <b>${esc(found.title)}</b> &middot; Duration <b>${esc(found.duration || '—')}</b> &middot; Cost <b>SLe ${esc(found.price)}</b>${found.tag ? ` &middot; <i>${esc(found.tag)}</i>` : ''}`;
      } else {
        programLock.hidden = true;
      }
    }
  }
  trainingType?.addEventListener('change', updateProgram);
  updateProgram();

  // ---- Countries from the database: cascade flag + calling code + digit count into phone ----
  const countriesScript = document.getElementById('countries-data');
  let countries = [];
  if (countriesScript) { try { countries = JSON.parse(countriesScript.textContent); } catch (e) { countries = []; } }
  const nationalitySelect = form.querySelector('[name="nationality"]');
  const phoneInput = form.querySelector('[name="phone_numbers"]');
  const countryFlag = document.getElementById('country-flag');
  const phonePrefix = document.getElementById('phone-prefix');
  const phoneHint = document.getElementById('phone-hint');

  function currentCountry() {
    const name = nationalitySelect ? nationalitySelect.value : '';
    return countries.find((c) => c.name === name) || null;
  }

  function phoneDigits(value) {
    return (value || '').replace(/\D/g, '');
  }

  function updatePhoneHint() {
    if (!phoneHint) return;
    const found = currentCountry();
    const typed = phoneInput ? phoneDigits(phoneInput.value).length : 0;
    if (!found) {
      phoneHint.textContent = 'Select a nationality to load its calling code and expected digits.';
      return;
    }
    const ccDigits = (found.calling_code || '').replace(/\D/g, '').length;
    const expectedTotal = ccDigits + (found.national_digits || 0);
    phoneHint.textContent = `${found.flag} ${found.calling_code} — enter ${found.national_digits} local digits (${expectedTotal} digits incl. country code)${typed ? ` · typed: ${typed}` : ''}.`;
    if (phoneInput && typed && found.national_digits) {
      const local = phoneDigits(phoneInput.value).replace(new RegExp(`^${(found.calling_code || '').replace(/\D/g, '')}`), '');
      phoneHint.dataset.state = (local.length === found.national_digits || phoneDigits(phoneInput.value).length === expectedTotal) ? 'ok' : 'warn';
    } else {
      phoneHint.dataset.state = '';
    }
  }

  function updateCountry() {
    const found = currentCountry();
    if (countryFlag) countryFlag.textContent = found ? found.flag : '🌍';
    if (phonePrefix) {
      if (found) {
        phonePrefix.hidden = false;
        phonePrefix.textContent = found.calling_code;
      } else {
        phonePrefix.hidden = true;
        phonePrefix.textContent = '';
      }
    }
    if (phoneInput) {
      phoneInput.dataset.callingCode = found ? found.calling_code : '';
      phoneInput.dataset.nationalDigits = found ? String(found.national_digits || '') : '';
      if (found && !phoneInput.value) {
        phoneInput.placeholder = `e.g. ${found.calling_code.replace('+', '')} ${'0'.repeat(Math.min(found.national_digits || 8, 9))}`;
      }
    }
    updatePhoneHint();
    if (typeof updateReview === 'function' && current === panels.length) updateReview();
  }
  nationalitySelect?.addEventListener('change', updateCountry);
  phoneInput?.addEventListener('input', updatePhoneHint);
  updateCountry();

  // ---- Birth place cascade: nationality -> region -> city ----
  const regionsScript = document.getElementById('regions-data');
  const citiesScript = document.getElementById('cities-data');
  let regionsData = [];
  let citiesData = [];
  if (regionsScript) { try { regionsData = JSON.parse(regionsScript.textContent); } catch (e) { regionsData = []; } }
  if (citiesScript) { try { citiesData = JSON.parse(citiesScript.textContent); } catch (e) { citiesData = []; } }
  const birthRegionEl = form.querySelector('[name="birth_region"]');
  const birthCityEl = form.querySelector('[name="birth_city"]');

  function rebuildRegionOptions() {
    if (!birthRegionEl) return;
    const countryName = nationalitySelect ? nationalitySelect.value : '';
    const filtered = regionsData.filter((r) => r.country === countryName);
    const currentVal = birthRegionEl.value;
    birthRegionEl.innerHTML = '';
    const emptyOpt = document.createElement('option');
    emptyOpt.value = '';
    emptyOpt.textContent = '---------';
    birthRegionEl.appendChild(emptyOpt);
    filtered.forEach((r) => {
      const opt = document.createElement('option');
      opt.value = r.name;
      opt.textContent = r.name;
      birthRegionEl.appendChild(opt);
    });
    // Preserve previous value if still valid; otherwise clear
    if (currentVal && filtered.some((r) => r.name === currentVal)) {
      birthRegionEl.value = currentVal;
    } else if (currentVal && !filtered.length) {
      // No regions for country: keep custom value as option
      const opt = document.createElement('option');
      opt.value = currentVal;
      opt.textContent = currentVal;
      birthRegionEl.appendChild(opt);
      birthRegionEl.value = currentVal;
    } else {
      birthRegionEl.value = '';
    }
  }

  function rebuildCityOptions() {
    if (!birthCityEl) return;
    const countryName = nationalitySelect ? nationalitySelect.value : '';
    const regionName = birthRegionEl ? birthRegionEl.value : '';
    let filtered = citiesData.filter((ct) => ct.country === countryName);
    if (regionName) filtered = filtered.filter((ct) => ct.region === regionName);
    const currentVal = birthCityEl.value;
    birthCityEl.innerHTML = '';
    const emptyOpt = document.createElement('option');
    emptyOpt.value = '';
    emptyOpt.textContent = '---------';
    birthCityEl.appendChild(emptyOpt);
    filtered.forEach((ct) => {
      const opt = document.createElement('option');
      opt.value = ct.name;
      opt.textContent = ct.name;
      birthCityEl.appendChild(opt);
    });
    if (currentVal && filtered.some((ct) => ct.name === currentVal)) {
      birthCityEl.value = currentVal;
    } else if (currentVal && !filtered.length) {
      const opt = document.createElement('option');
      opt.value = currentVal;
      opt.textContent = currentVal;
      birthCityEl.appendChild(opt);
      birthCityEl.value = currentVal;
    } else {
      // Clear city if region changed and old city invalid
      if (currentVal && !filtered.some((ct) => ct.name === currentVal)) birthCityEl.value = '';
    }
  }

  function updateBirthPlace() {
    rebuildRegionOptions();
    rebuildCityOptions();
    if (typeof updateReview === 'function' && current === panels.length) updateReview();
  }

  // Wire nationality -> region cascade (extend existing updateCountry)
  const prevUpdateCountry = updateCountry;
  function wrappedUpdateCountry() {
    prevUpdateCountry();
    updateBirthPlace();
  }
  // Replace listener with wrapped version
  if (nationalitySelect) {
    nationalitySelect.removeEventListener('change', updateCountry);
    nationalitySelect.addEventListener('change', wrappedUpdateCountry);
  }
  birthRegionEl?.addEventListener('change', rebuildCityOptions);
  // Initial build (after countries loaded)
  updateBirthPlace();

  const YESNO = ['eye_problem', 'mental_illness', 'severe_illness', 'invited_to_police', 'arrested_by_police', 'detained', 'charged_with_offence', 'jailed', 'driven_before', 'ready_to_start', 'accepts_other_class'];
  const LABELS = {
    surname: 'Surname', other_names: 'Other names', gender: 'Gender', date_of_birth: 'Date of birth',
    nationality: 'Nationality', birth_region: 'Place of birth (Region)', birth_city: 'City of birth', marital_status: 'Marital status', address: 'Residential address', phone_numbers: 'Phone numbers', occupation: 'Occupation',
    eye_problem: 'Problems with eyesight', mental_illness: 'Mental illness', severe_illness: 'Severe physical illness',
    temperament: 'Temperament', health_explanation: 'Explanation',
    invited_to_police: 'Ever invited to a police station', arrested_by_police: 'Ever arrested by the police',
    detained: 'Ever detained', charged_with_offence: 'Ever charged with an offence', jailed: 'Ever imprisoned',
    driven_before: 'Has driven a vehicle before', vehicle_class: 'Vehicle class', ready_to_start: 'Ready to start classes now',
    accepts_other_class: 'Accepts other vehicle classes', training_type: 'Training type', training_duration: 'Duration',
    cost: 'Cost (SLe)', applicant_choice: "Applicant's choice",
  };

  function item(name, full) {
    const v = YESNO.includes(name) ? value(name) : (rawValue(name) || '—');
    return `<div class="doc-item${full ? ' full' : ''}"><span class="doc-label">${esc(LABELS[name])}</span><span class="doc-value${v === '—' || v === 'No' ? ' muted' : ''}">${esc(v)}</span></div>`;
  }

  function buildDoc() {
    const photoSrc = photo.src || '';
    return `
    <div class="doc-paper">
      <header class="doc-letterhead">
        ${letterhead.logo_url ? `<img class="doc-logo" src="${esc(letterhead.logo_url)}" alt="School logo">` : ''}
        <div><div class="doc-brand-name">${esc(letterhead.name)}</div>${letterhead.tagline ? `<div class="doc-brand-tagline">${esc(letterhead.tagline)}</div>` : ''}</div>
        <div class="doc-brand-contact">${esc(letterhead.address)}${letterhead.phone ? `\n${esc(letterhead.phone)}` : ''}${letterhead.email ? `\n${esc(letterhead.email)}` : ''}</div>
      </header>
      ${photoSrc ? `<img class="doc-photo" src="${photoSrc}" alt="Passport photograph">` : ''}
      <div class="doc-title">Student Registration Application</div>
      <p class="doc-ref"><b>Reference:</b> New application</p>
      <div class="doc-h2">Section 1 — Applicant's Personal Data</div>
      <div class="doc-grid">
        ${item('surname')}${item('other_names')}${item('gender')}
        ${item('date_of_birth')}${item('nationality')}${item('birth_region')}${item('birth_city')}${item('marital_status')}${item('phone_numbers')}
        ${item('occupation')}${item('address', true)}
      </div>
      <div class="doc-h2">Section 2 — Health Declaration</div>
      <div class="doc-grid">
        ${item('eye_problem')}${item('mental_illness')}${item('severe_illness')}${item('temperament')}
        ${rawValue('health_explanation') ? item('health_explanation', true) : ''}
      </div>
      <div class="doc-h2">Section 3 — Police / Character Record</div>
      <div class="doc-grid">
        ${item('invited_to_police')}${item('arrested_by_police')}${item('detained')}${item('charged_with_offence')}${item('jailed')}
      </div>
      <div class="doc-h2">Section 4 — Driving Experience</div>
      <div class="doc-grid">
        ${item('driven_before')}${item('vehicle_class')}${item('ready_to_start')}${item('accepts_other_class')}
      </div>
      <div class="doc-h2">Section 5 — Training Details</div>
      <div class="doc-grid">
        ${item('training_type')}${item('training_duration')}${item('cost')}${item('applicant_choice')}
      </div>
      <div class="doc-notice">Draft preview — submit the application to generate an official, numbered document with the current letterhead.</div>
      <div class="doc-sign"><div><div class="doc-sign-line"></div><div class="doc-sign-label">Applicant's signature</div></div><div><div class="doc-sign-line"></div><div class="doc-sign-label">Authorised registrar</div></div></div>
      <div class="clearfix"></div>
    </div>`;
  }

  // ---- Modals ----
  function openModal(modal) { modal.hidden = false; document.body.style.overflow = 'hidden'; }
  function closeModal(modal) { modal.hidden = true; document.body.style.overflow = ''; }
  document.querySelectorAll('[data-close-modal]').forEach((btn) =>
    btn.addEventListener('click', () => closeModal(btn.closest('.modal-overlay'))));
  document.querySelectorAll('.modal-overlay').forEach((overlay) =>
    overlay.addEventListener('click', (event) => { if (event.target === overlay) closeModal(overlay); }));
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      document.querySelectorAll('.modal-overlay:not([hidden])').forEach(closeModal);
    }
  });

  previewBtn.addEventListener('click', () => {
    docCanvas.innerHTML = buildDoc();
    openModal(docModal);
  });
  document.getElementById('doc-print').addEventListener('click', () => {
    document.body.classList.add('print-mode');
    window.print();
    document.body.classList.remove('print-mode');
  });

  // ---- Submit: AJAX with modal + inline errors ----
  function renderSubmitError(data) {
    clearFieldErrors();
    const text = (data.non_field && data.non_field.length) ? data.non_field[0] :
      (data.errors && Object.keys(data.errors).length) ? Object.values(data.errors)[0][0] : 'There was a problem saving this application.';
    showAlert(text);
    if (data.errors) {
      for (const [name, msgs] of Object.entries(data.errors)) {
        markFieldError(name, msgs[0]);
        const step = FIELD_STEP[name];
        if (step) show(step);
      }
    }
  }

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    clearFieldErrors();
    showAlert('');
    if (!validateAll()) return;
    submit.disabled = true;
    submit.textContent = 'Submitting…';
    fetch(form.getAttribute('action') || window.location.pathname, {
      method: 'POST',
      body: new FormData(form),
      headers: { 'X-Requested-With': 'XMLHttpRequest' },
    }).then(async (res) => {
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json.ok) {
        renderSubmitError(json);
        return;
      }
      document.getElementById('success-number').textContent = json.application_number;
      document.getElementById('success-applicant').textContent = json.applicant;
      const dl = document.getElementById('success-download');
      dl.href = json.download_url;
      const pv = document.getElementById('success-preview');
      pv.dataset.inlineLink = json.preview_url;
      openModal(successModal);
    }).catch(() => {
      renderSubmitError({ non_field: ['Network error. Please try again.'] });
    }).finally(() => {
      submit.disabled = false;
      submit.textContent = 'Submit application';
    });
  });

  document.getElementById('success-preview').addEventListener('click', () => {
    const url = document.getElementById('success-preview').dataset.inlineLink;
    if (url && url !== '#') window.open(url, '_blank', 'noopener');
  });
})();