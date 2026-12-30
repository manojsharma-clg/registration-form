(() => {
  'use strict';

  const html = document.documentElement;
  const form = document.getElementById('registrationForm');
  const formCard = document.getElementById('formCard');
  const successCard = document.getElementById('successCard');
  const formAlert = document.getElementById('formAlert');

  const step1El = document.getElementById('step1');
  const step2El = document.getElementById('step2');
  const stepTab1 = document.getElementById('stepTab1');
  const stepTab2 = document.getElementById('stepTab2');
  const stepProgressFill = document.getElementById('stepProgressFill');
  const nextStepBtn = document.getElementById('nextStepBtn');
  const prevStepBtn = document.getElementById('prevStepBtn');
  const submitBtn = document.getElementById('submitBtn');
  const btnLabel = submitBtn.querySelector('.btn-label');
  const spinner = submitBtn.querySelector('.spinner');

  const fullNameInput = document.getElementById('fullName');
  const emailInput = document.getElementById('email');
  const phoneInput = document.getElementById('phone');
  const dobInput = document.getElementById('dateOfBirth');
  const usernameInput = document.getElementById('username');
  const passwordInput = document.getElementById('password');
  const confirmPasswordInput = document.getElementById('confirmPassword');
  const termsInput = document.getElementById('termsAccepted');
  const newsletterInput = document.getElementById('newsletter');
  const usernameStatus = document.getElementById('usernameStatus');

  const memberCountLabel = document.getElementById('memberCountLabel');
  const heroTotalMembers = document.getElementById('heroTotalMembers');
  const membersBadge = document.getElementById('membersBadge');

  const themeToggle = document.getElementById('themeToggle');
  const openMembersBtn = document.getElementById('openMembersBtn');
  const closeMembersBtn = document.getElementById('closeMembersBtn');
  const membersDrawer = document.getElementById('membersDrawer');
  const drawerBackdrop = document.getElementById('drawerBackdrop');
  const membersList = document.getElementById('membersList');

  const infoModal = document.getElementById('infoModal');
  const infoModalBackdrop = document.getElementById('infoModalBackdrop');
  const infoModalTitle = document.getElementById('infoModalTitle');
  const infoModalBody = document.getElementById('infoModalBody');
  const closeInfoModal = document.getElementById('closeInfoModal');

  let currentStep = 1;
  let usernameTimer = null;
  let usernameCheckSeq = 0;

  // Theme setup
  const savedTheme = localStorage.getItem('aura-theme');
  if (savedTheme === 'dark' || savedTheme === 'light') {
    applyTheme(savedTheme);
  } else if (window.matchMedia('(prefers-color-scheme: dark)').matches) {
    applyTheme('dark');
  }

  function applyTheme(theme) {
    html.setAttribute('data-theme', theme);
    themeToggle.setAttribute(
      'aria-label',
      theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'
    );
    localStorage.setItem('aura-theme', theme);
  }

  themeToggle.addEventListener('click', () => {
    const next = html.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    applyTheme(next);
  });

  // Error helpers
  const errorMap = {
    fullName: 'fullNameError',
    email: 'emailError',
    phone: 'phoneError',
    dateOfBirth: 'dateOfBirthError',
    role: 'roleError',
    username: 'usernameError',
    password: 'passwordError',
    confirmPassword: 'confirmPasswordError',
    termsAccepted: 'termsError',
  };

  function setFieldError(field, message) {
    const errorEl = document.getElementById(errorMap[field]);
    if (errorEl) errorEl.textContent = message || '';
    const input = form.elements[field];
    if (input && input.setAttribute) {
      input.setAttribute('aria-invalid', message ? 'true' : 'false');
      if (field !== 'termsAccepted') input.classList.add('touched');
    }
  }

  function clearAlert() {
    formAlert.textContent = '';
    formAlert.classList.add('hidden');
  }

  function showAlert(message) {
    formAlert.textContent = message;
    formAlert.classList.remove('hidden');
  }

  function getSelectedRole() {
    const checked = form.querySelector('input[name="role"]:checked');
    return checked ? checked.value : '';
  }

  function getSelectedInterests() {
    return Array.from(form.querySelectorAll('input[name="interests"]:checked')).map((el) => el.value);
  }

  // Validators
  function validateStep1() {
    let valid = true;
    clearAlert();

    const name = fullNameInput.value.trim();
    if (name.length < 2 || name.length > 80) {
      setFieldError('fullName', 'Please enter your full name (2–80 characters).');
      valid = false;
    } else {
      setFieldError('fullName', '');
    }

    const email = emailInput.value.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
      setFieldError('email', 'Please enter a valid email address.');
      valid = false;
    } else {
      setFieldError('email', '');
    }

    const phone = phoneInput.value.trim();
    if (phone && !/^[+\d\s\-()]{7,22}$/.test(phone)) {
      setFieldError('phone', 'Please enter a valid phone number.');
      valid = false;
    } else {
      setFieldError('phone', '');
    }

    const dob = dobInput.value.trim();
    if (dob) {
      const ts = Date.parse(dob);
      if (Number.isNaN(ts) || ts > Date.now()) {
        setFieldError('dateOfBirth', 'Date of birth must be in the past.');
        valid = false;
      } else {
        setFieldError('dateOfBirth', '');
      }
    } else {
      setFieldError('dateOfBirth', '');
    }

    if (!getSelectedRole()) {
      setFieldError('role', 'Please select a role.');
      valid = false;
    } else {
      setFieldError('role', '');
    }

    return valid;
  }

  function validateStep2() {
    let valid = true;
    clearAlert();

    const username = usernameInput.value.trim().toLowerCase();
    if (!/^[a-z0-9._-]{3,24}$/.test(username)) {
      setFieldError('username', 'Use 3–24 letters, numbers, dots, underscores, or hyphens.');
      valid = false;
    } else {
      setFieldError('username', '');
    }

    const password = passwordInput.value;
    if (password.length < 8) {
      setFieldError('password', 'Password must be at least 8 characters.');
      valid = false;
    } else if (!/[A-Z]/.test(password) || !/[a-z]/.test(password) || !/\d/.test(password)) {
      setFieldError('password', 'Include uppercase, lowercase, and a number.');
      valid = false;
    } else {
      setFieldError('password', '');
    }

    if (confirmPasswordInput.value !== password || !confirmPasswordInput.value) {
      setFieldError('confirmPassword', 'Passwords do not match.');
      valid = false;
    } else {
      setFieldError('confirmPassword', '');
    }

    if (!termsInput.checked) {
      setFieldError('termsAccepted', 'Please accept the terms to continue.');
      valid = false;
    } else {
      setFieldError('termsAccepted', '');
    }

    return valid;
  }

  // Step Navigation
  function goToStep(step) {
    currentStep = step;
    clearAlert();
    if (step === 1) {
      step1El.classList.add('active');
      step2El.classList.remove('active');
      stepTab1.classList.add('active');
      stepTab1.classList.remove('done');
      stepTab1.setAttribute('aria-selected', 'true');
      stepTab2.classList.remove('active');
      stepTab2.setAttribute('aria-selected', 'false');
      stepProgressFill.style.width = '50%';
    } else {
      step1El.classList.remove('active');
      step2El.classList.add('active');
      stepTab1.classList.remove('active');
      stepTab1.classList.add('done');
      stepTab1.setAttribute('aria-selected', 'false');
      stepTab2.classList.add('active');
      stepTab2.setAttribute('aria-selected', 'true');
      stepProgressFill.style.width = '100%';
      setTimeout(() => usernameInput.focus({ preventScroll: true }), 80);
    }
  }

  nextStepBtn.addEventListener('click', () => {
    if (validateStep1()) {
      // Suggest a username if empty
      if (!usernameInput.value.trim() && fullNameInput.value.trim()) {
        const suggested = fullNameInput.value
          .trim()
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '.')
          .replace(/^\.+|\.+$/g, '')
          .slice(0, 20);
        if (suggested.length >= 3) {
          usernameInput.value = suggested;
          scheduleUsernameCheck(suggested);
        }
      }
      goToStep(2);
    }
  });

  prevStepBtn.addEventListener('click', () => goToStep(1));
  stepTab1.addEventListener('click', () => goToStep(1));
  stepTab2.addEventListener('click', () => {
    if (validateStep1()) goToStep(2);
  });

  // Live password strength meter
  const sBars = [1, 2, 3, 4].map((n) => document.getElementById(`sBar${n}`));
  const strengthLabel = document.getElementById('strengthLabel');
  const reqLen = document.getElementById('reqLen');
  const reqUpper = document.getElementById('reqUpper');
  const reqLower = document.getElementById('reqLower');
  const reqNum = document.getElementById('reqNum');

  function updateStrength() {
    const pw = passwordInput.value;
    const hasLen = pw.length >= 8;
    const hasUpper = /[A-Z]/.test(pw);
    const hasLower = /[a-z]/.test(pw);
    const hasNum = /\d/.test(pw);
    const hasSym = /[^A-Za-z0-9]/.test(pw);

    reqLen.classList.toggle('met', hasLen);
    reqUpper.classList.toggle('met', hasUpper);
    reqLower.classList.toggle('met', hasLower);
    reqNum.classList.toggle('met', hasNum);

    let score = 0;
    if (hasLen) score++;
    if (hasUpper && hasLower) score++;
    if (hasNum) score++;
    if (hasSym || pw.length >= 12) score++;

    const cls = ['', 'weak', 'fair', 'good', 'strong'][score];
    const label = ['Password strength', 'Weak password', 'Fair password', 'Good password', 'Strong password'][pw ? score : 0];
    strengthLabel.textContent = label;

    sBars.forEach((bar, i) => {
      bar.className = 's-bar';
      if (pw && i < score) bar.classList.add(cls);
    });
  }

  passwordInput.addEventListener('input', () => {
    updateStrength();
    if (passwordInput.classList.contains('touched')) {
      const pw = passwordInput.value;
      if (pw.length >= 8 && /[A-Z]/.test(pw) && /[a-z]/.test(pw) && /\d/.test(pw)) {
        setFieldError('password', '');
      }
    }
    if (confirmPasswordInput.value) {
      setFieldError(
        'confirmPassword',
        confirmPasswordInput.value === passwordInput.value ? '' : 'Passwords do not match.'
      );
    }
  });

  confirmPasswordInput.addEventListener('input', () => {
    if (!confirmPasswordInput.value) return;
    setFieldError(
      'confirmPassword',
      confirmPasswordInput.value === passwordInput.value ? '' : 'Passwords do not match.'
    );
  });

  // Live password visibility toggles
  document.querySelectorAll('.toggle-pw').forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = document.getElementById(btn.dataset.target);
      if (!target) return;
      const isHidden = target.type === 'password';
      target.type = isHidden ? 'text' : 'password';
      btn.setAttribute('aria-label', isHidden ? 'Hide password' : 'Show password');
    });
  });

  // Live username availability check
  function scheduleUsernameCheck(raw) {
    clearTimeout(usernameTimer);
    const val = raw.trim().toLowerCase();
    if (!val) {
      usernameStatus.textContent = '';
      usernameStatus.className = 'username-status';
      return;
    }
    if (!/^[a-z0-9._-]{3,24}$/.test(val)) {
      usernameStatus.textContent = 'Invalid format';
      usernameStatus.className = 'username-status bad';
      return;
    }
    usernameStatus.textContent = 'Checking…';
    usernameStatus.className = 'username-status checking';
    const seq = ++usernameCheckSeq;
    usernameTimer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/check-username?username=${encodeURIComponent(val)}`);
        const data = await res.json();
        if (seq !== usernameCheckSeq) return;
        if (data.available) {
          usernameStatus.textContent = 'Available';
          usernameStatus.className = 'username-status ok';
          setFieldError('username', '');
        } else {
          usernameStatus.textContent = 'Already taken';
          usernameStatus.className = 'username-status bad';
        }
      } catch {
        if (seq !== usernameCheckSeq) return;
        usernameStatus.textContent = '';
      }
    }, 320);
  }

  usernameInput.addEventListener('input', (e) => {
    scheduleUsernameCheck(e.target.value);
  });

  // Clear field errors on input
  fullNameInput.addEventListener('input', () => {
    if (fullNameInput.value.trim().length >= 2) setFieldError('fullName', '');
  });
  emailInput.addEventListener('input', () => {
    if (/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(emailInput.value.trim())) setFieldError('email', '');
  });
  termsInput.addEventListener('change', () => {
    if (termsInput.checked) setFieldError('termsAccepted', '');
  });

  // Allow Enter key on Step 1 to advance smoothly
  step1El.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && e.target.tagName === 'INPUT') {
      e.preventDefault();
      nextStepBtn.click();
    }
  });

  // Submit Registration
  function setSubmitting(loading) {
    submitBtn.disabled = loading;
    btnLabel.textContent = loading ? 'Creating account…' : 'Complete Registration';
    spinner.classList.toggle('hidden', !loading);
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!validateStep1()) {
      goToStep(1);
      return;
    }
    if (!validateStep2()) return;

    const payload = {
      fullName: fullNameInput.value.trim(),
      email: emailInput.value.trim(),
      phone: phoneInput.value.trim(),
      dateOfBirth: dobInput.value.trim(),
      role: getSelectedRole(),
      username: usernameInput.value.trim().toLowerCase(),
      password: passwordInput.value,
      confirmPassword: confirmPasswordInput.value,
      interests: getSelectedInterests(),
      termsAccepted: termsInput.checked,
      newsletter: newsletterInput.checked,
    };

    setSubmitting(true);
    clearAlert();

    try {
      const res = await fetch('/api/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();

      if (!res.ok) {
        if (data.errors) {
          let jumpTo1 = false;
          for (const [key, msg] of Object.entries(data.errors)) {
            setFieldError(key, msg);
            if (['fullName', 'email', 'phone', 'dateOfBirth', 'role'].includes(key)) {
              jumpTo1 = true;
            }
          }
          if (jumpTo1) goToStep(1);
        }
        showAlert(data.message || 'Could not complete registration. Please try again.');
        return;
      }

      renderSuccessPass(data.registration);
      updateCounts(data.totalCount);
      formCard.classList.add('hidden');
      successCard.classList.remove('hidden');
      launchConfetti();
    } catch {
      showAlert('Network error. Please check that the server is running and try again.');
    } finally {
      setSubmitting(false);
    }
  });

  function renderSuccessPass(record) {
    document.getElementById('passId').textContent = record.id;
    document.getElementById('passAvatar').textContent = (record.fullName[0] || 'A').toUpperCase();
    document.getElementById('passName').textContent = record.fullName;
    document.getElementById('passUsername').textContent = `@${record.username}`;
    document.getElementById('passRole').textContent = record.role;
    document.getElementById('passEmail').textContent = record.email;
    const issued = new Date(record.createdAt).toLocaleDateString(undefined, {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
    document.getElementById('passDate').textContent = issued;

    const tagsEl = document.getElementById('passInterests');
    tagsEl.replaceChildren();
    (record.interests || []).forEach((interest) => {
      const span = document.createElement('span');
      span.className = 'pass-tag';
      span.textContent = interest;
      tagsEl.appendChild(span);
    });
  }

  document.getElementById('printPassBtn').addEventListener('click', () => window.print());

  document.getElementById('registerAnotherBtn').addEventListener('click', () => {
    form.reset();
    Object.keys(errorMap).forEach((k) => setFieldError(k, ''));
    document.querySelectorAll('.touched').forEach((el) => el.classList.remove('touched'));
    usernameStatus.textContent = '';
    usernameStatus.className = 'username-status';
    updateStrength();
    goToStep(1);
    successCard.classList.add('hidden');
    formCard.classList.remove('hidden');
    fullNameInput.focus();
  });

  // Confetti burst
  function launchConfetti() {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const canvas = document.getElementById('confettiCanvas');
    const ctx = canvas.getContext('2d');
    const rect = successCard.getBoundingClientRect();
    canvas.width = rect.width;
    canvas.height = rect.height;

    const colors = ['#ff6b4a', '#2dd4bf', '#f59e0b', '#6366f1', '#10b981', '#fb7185'];
    const particles = Array.from({ length: 70 }, () => ({
      x: canvas.width / 2,
      y: 78,
      vx: (Math.random() - 0.5) * 11,
      vy: Math.random() * -8 - 2,
      size: Math.random() * 6 + 3,
      color: colors[Math.floor(Math.random() * colors.length)],
      rotation: Math.random() * Math.PI * 2,
      vRot: (Math.random() - 0.5) * 0.25,
      alpha: 1,
    }));

    let frame = 0;
    function tick() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      particles.forEach((p) => {
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.24;
        p.vx *= 0.99;
        p.rotation += p.vRot;
        p.alpha = Math.max(0, 1 - frame / 95);
        ctx.save();
        ctx.globalAlpha = p.alpha;
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotation);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.6);
        ctx.restore();
      });
      frame++;
      if (frame < 96) {
        requestAnimationFrame(tick);
      } else {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
      }
    }
    requestAnimationFrame(tick);
  }

  // Counts & Members Drawer
  function updateCounts(count) {
    const n = Number(count) || 0;
    membersBadge.textContent = String(n);
    heroTotalMembers.textContent = String(n);
    memberCountLabel.textContent = n > 0 ? `${n} ${n === 1 ? 'member' : 'members'} joined` : 'Open Registration';
  }

  async function refreshMembers(renderList = false) {
    try {
      const res = await fetch('/api/registrations');
      if (!res.ok) return;
      const data = await res.json();
      updateCounts(data.count);
      if (renderList) renderMembersList(data.registrations || []);
    } catch {
      if (renderList) {
        membersList.replaceChildren();
        const empty = document.createElement('div');
        empty.className = 'empty-state';
        empty.textContent = 'Could not load members right now.';
        membersList.appendChild(empty);
      }
    }
  }

  function renderMembersList(items) {
    membersList.replaceChildren();
    if (!items.length) {
      const empty = document.createElement('div');
      empty.className = 'empty-state';
      empty.textContent = 'No registrations yet. Submit the form to become the first Aura member!';
      membersList.appendChild(empty);
      return;
    }

    items.forEach((m) => {
      const row = document.createElement('div');
      row.className = 'member-item';

      const avatar = document.createElement('div');
      avatar.className = 'member-avatar';
      avatar.textContent = (m.fullName[0] || 'A').toUpperCase();

      const info = document.createElement('div');
      info.className = 'member-info';
      const name = document.createElement('strong');
      name.textContent = m.fullName;
      const meta = document.createElement('span');
      meta.textContent = `@${m.username} · ${m.email}`;
      info.append(name, meta);

      const right = document.createElement('div');
      right.className = 'member-right';
      const role = document.createElement('span');
      role.className = 'member-role-tag';
      role.textContent = m.role;
      const id = document.createElement('span');
      id.className = 'member-id';
      id.textContent = m.id;
      right.append(role, id);

      row.append(avatar, info, right);
      membersList.appendChild(row);
    });
  }

  function openDrawer() {
    membersDrawer.classList.remove('hidden');
    drawerBackdrop.classList.remove('hidden');
    refreshMembers(true);
  }

  function closeDrawer() {
    membersDrawer.classList.add('hidden');
    drawerBackdrop.classList.add('hidden');
  }

  openMembersBtn.addEventListener('click', openDrawer);
  closeMembersBtn.addEventListener('click', closeDrawer);
  drawerBackdrop.addEventListener('click', closeDrawer);

  // Terms / Privacy Modal
  function openModal(title, body) {
    infoModalTitle.textContent = title;
    infoModalBody.textContent = body;
    infoModal.classList.remove('hidden');
    infoModalBackdrop.classList.remove('hidden');
  }

  function closeModal() {
    infoModal.classList.add('hidden');
    infoModalBackdrop.classList.add('hidden');
  }

  document.getElementById('termsLink').addEventListener('click', (e) => {
    e.preventDefault();
    openModal(
      'Terms of Service',
      'By registering with Aura, you agree to provide accurate details and use the platform responsibly. This demo stores registrations on the application server for demonstration purposes.'
    );
  });

  document.getElementById('privacyLink').addEventListener('click', (e) => {
    e.preventDefault();
    openModal(
      'Privacy Policy',
      'Passwords are never stored in plain text — they are hashed using Node.js crypto.scrypt with a unique random salt per user. Registered emails and usernames are displayed in the demo members drawer; disable or protect that endpoint before collecting real production data.'
    );
  });

  closeInfoModal.addEventListener('click', closeModal);
  infoModalBackdrop.addEventListener('click', closeModal);

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closeDrawer();
      closeModal();
    }
  });

  // Initial count load
  refreshMembers(false);
})();
