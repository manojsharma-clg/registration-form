(() => {
  'use strict';

  const form = document.getElementById('studentForm');
  const formSection = document.getElementById('formSection');
  const receiptSection = document.getElementById('receiptSection');
  const receiptTableBody = document.querySelector('#receiptTable tbody');
  const formAlert = document.getElementById('formAlert');
  const submitBtn = document.getElementById('submitBtn');
  const recordsCountEl = document.getElementById('recordsCount');

  const openRecordsBtn = document.getElementById('openRecordsBtn');
  const closeRecordsBtn = document.getElementById('closeRecordsBtn');
  const recordsModal = document.getElementById('recordsModal');
  const recordsBackdrop = document.getElementById('recordsBackdrop');
  const recordsBody = document.getElementById('recordsBody');
  const searchInput = document.getElementById('searchInput');

  let cachedRecords = [];

  function setError(field, message) {
    const errEl = document.getElementById(`err-${field}`);
    if (errEl) errEl.textContent = message || '';
    const el = form.elements[field];
    if (el && el.classList) {
      el.classList.toggle('invalid', Boolean(message));
    }
  }

  function clearErrors() {
    document.querySelectorAll('.err').forEach((el) => {
      el.textContent = '';
    });
    document.querySelectorAll('.invalid').forEach((el) => {
      el.classList.remove('invalid');
    });
    formAlert.textContent = '';
    formAlert.classList.add('hidden');
  }

  function showAlert(msg) {
    formAlert.textContent = msg;
    formAlert.classList.remove('hidden');
    formAlert.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  function getPayload() {
    const data = new FormData(form);
    const activities = data.getAll('activities');
    return {
      firstName: (data.get('firstName') || '').trim(),
      middleName: (data.get('middleName') || '').trim(),
      lastName: (data.get('lastName') || '').trim(),
      dob: (data.get('dob') || '').trim(),
      gender: (data.get('gender') || '').trim(),
      bloodGroup: (data.get('bloodGroup') || '').trim(),
      category: (data.get('category') || '').trim(),
      nationality: (data.get('nationality') || '').trim(),
      idNumber: (data.get('idNumber') || '').trim(),
      email: (data.get('email') || '').trim(),
      phone: (data.get('phone') || '').trim(),
      altPhone: (data.get('altPhone') || '').trim(),
      address: (data.get('address') || '').trim(),
      city: (data.get('city') || '').trim(),
      state: (data.get('state') || '').trim(),
      pinCode: (data.get('pinCode') || '').trim(),
      institute: (data.get('institute') || '').trim(),
      course: (data.get('course') || '').trim(),
      branch: (data.get('branch') || '').trim(),
      semester: (data.get('semester') || '').trim(),
      rollNumber: (data.get('rollNumber') || '').trim(),
      admissionMode: (data.get('admissionMode') || '').trim(),
      tenthBoard: (data.get('tenthBoard') || '').trim(),
      tenthScore: (data.get('tenthScore') || '').trim(),
      twelfthBoard: (data.get('twelfthBoard') || '').trim(),
      twelfthScore: (data.get('twelfthScore') || '').trim(),
      passingYear: (data.get('passingYear') || '').trim(),
      guardianName: (data.get('guardianName') || '').trim(),
      guardianOccupation: (data.get('guardianOccupation') || '').trim(),
      motherName: (data.get('motherName') || '').trim(),
      guardianPhone: (data.get('guardianPhone') || '').trim(),
      guardianEmail: (data.get('guardianEmail') || '').trim(),
      accommodation: (data.get('accommodation') || '').trim(),
      transport: (data.get('transport') || '').trim(),
      activities,
      medicalNotes: (data.get('medicalNotes') || '').trim(),
      bio: (data.get('bio') || '').trim(),
      declaration: form.elements.declaration.checked,
    };
  }

  function validateClient(p) {
    const errors = {};
    const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
    const phoneRe = /^[+\d\s\-()]{7,18}$/;

    if (p.firstName.length < 2) errors.firstName = 'Enter first name.';
    if (p.lastName.length < 1) errors.lastName = 'Enter last name.';
    if (!p.dob || Date.parse(p.dob) > Date.now()) errors.dob = 'Enter a valid past date.';
    if (!p.gender) errors.gender = 'Select gender.';
    if (!p.nationality) errors.nationality = 'Enter nationality.';

    if (!emailRe.test(p.email)) errors.email = 'Enter a valid email address.';
    if (!phoneRe.test(p.phone)) errors.phone = 'Enter a valid mobile number.';
    if (p.altPhone && !phoneRe.test(p.altPhone)) errors.altPhone = 'Enter a valid phone number.';
    if (p.address.length < 5) errors.address = 'Enter full residential address.';
    if (p.city.length < 2) errors.city = 'Enter city.';
    if (p.state.length < 2) errors.state = 'Enter state.';
    if (!/^\d{4,10}$/.test(p.pinCode)) errors.pinCode = 'Enter valid PIN / postal code.';

    if (p.institute.length < 2) errors.institute = 'Enter college / school name.';
    if (!p.course) errors.course = 'Select course.';
    if (p.branch.length < 2) errors.branch = 'Enter branch / specialization.';
    if (!p.semester) errors.semester = 'Select semester.';
    if (!p.tenthBoard) errors.tenthBoard = 'Enter 10th board.';
    if (!p.tenthScore) errors.tenthScore = 'Enter 10th % or CGPA.';
    if (!p.twelfthBoard) errors.twelfthBoard = 'Enter 12th / diploma board.';
    if (!p.twelfthScore) errors.twelfthScore = 'Enter 12th / diploma % or CGPA.';
    if (!/^(20\d{2}|19\d{2})$/.test(p.passingYear)) errors.passingYear = 'Enter 4-digit year.';

    if (p.guardianName.length < 2) errors.guardianName = "Enter father's / guardian's name.";
    if (!phoneRe.test(p.guardianPhone)) errors.guardianPhone = 'Enter valid guardian phone.';
    if (p.guardianEmail && !emailRe.test(p.guardianEmail)) errors.guardianEmail = 'Enter valid email.';

    if (!p.declaration) errors.declaration = 'Please confirm the declaration before submitting.';
    return errors;
  }

  function applyErrors(errors) {
    let firstEl = null;
    for (const [key, msg] of Object.entries(errors)) {
      setError(key, msg);
      if (!firstEl && form.elements[key]) firstEl = form.elements[key];
    }
    if (firstEl && typeof firstEl.focus === 'function') {
      firstEl.focus();
    }
  }

  function addGroupRow(title) {
    const tr = document.createElement('tr');
    tr.className = 'group-row';
    const th = document.createElement('th');
    th.colSpan = 2;
    th.textContent = title;
    tr.appendChild(th);
    receiptTableBody.appendChild(tr);
  }

  function addDataRow(label, value) {
    const tr = document.createElement('tr');
    const th = document.createElement('th');
    th.textContent = label;
    const td = document.createElement('td');
    td.textContent = value || '—';
    tr.append(th, td);
    receiptTableBody.appendChild(tr);
  }

  function renderReceipt(r) {
    document.getElementById('rec-id').textContent = r.id;
    document.getElementById('rec-date').textContent = new Date(r.submittedAt).toLocaleString();
    receiptTableBody.replaceChildren();

    addGroupRow('Personal Details');
    addDataRow('Full Name', r.fullName);
    addDataRow('Date of Birth', r.dob);
    addDataRow('Gender', r.gender);
    addDataRow('Blood Group', r.bloodGroup);
    addDataRow('Category', r.category);
    addDataRow('Nationality', r.nationality);
    if (r.idNumber) addDataRow('Govt. ID No.', r.idNumber);

    addGroupRow('Contact & Address');
    addDataRow('Email', r.email);
    addDataRow('Mobile Number', r.phone);
    if (r.altPhone) addDataRow('Alternate Phone', r.altPhone);
    addDataRow('Address', `${r.address}, ${r.city}, ${r.state} - ${r.pinCode}`);

    addGroupRow('Academic Information');
    addDataRow('Institute', r.institute);
    addDataRow('Course & Branch', `${r.course} — ${r.branch}`);
    addDataRow('Current Semester', r.semester);
    if (r.rollNumber) addDataRow('Roll / Enrollment No.', r.rollNumber);
    addDataRow('Admission Mode', r.admissionMode);
    addDataRow('10th Details', `${r.tenthBoard} (${r.tenthScore})`);
    addDataRow('12th / Diploma Details', `${r.twelfthBoard} (${r.twelfthScore}) · ${r.passingYear}`);

    addGroupRow('Parent / Guardian Details');
    addDataRow("Father's / Guardian's Name", r.guardianName);
    if (r.guardianOccupation) addDataRow('Occupation', r.guardianOccupation);
    if (r.motherName) addDataRow("Mother's Name", r.motherName);
    addDataRow('Emergency / Guardian Phone', r.guardianPhone);
    if (r.guardianEmail) addDataRow('Guardian Email', r.guardianEmail);

    addGroupRow('Campus Preferences');
    addDataRow('Accommodation', r.accommodation);
    addDataRow('Transport Needed', r.transport);
    addDataRow('Activities / Clubs', r.activities && r.activities.length ? r.activities.join(', ') : 'None');
    if (r.medicalNotes) addDataRow('Medical Notes', r.medicalNotes);
    if (r.bio) addDataRow('Introduction / Goal', r.bio);
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    clearErrors();
    const payload = getPayload();
    const clientErrors = validateClient(payload);

    if (Object.keys(clientErrors).length > 0) {
      applyErrors(clientErrors);
      showAlert('Please fill in or correct the highlighted fields below.');
      return;
    }

    submitBtn.disabled = true;
    submitBtn.textContent = 'Submitting...';

    try {
      const res = await fetch('/api/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const result = await res.json();

      if (!res.ok) {
        if (result.errors) applyErrors(result.errors);
        showAlert(result.message || 'Could not submit the form. Please try again.');
        return;
      }

      recordsCountEl.textContent = String(result.totalCount);
      renderReceipt(result.registration);
      formSection.classList.add('hidden');
      receiptSection.classList.remove('hidden');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch {
      showAlert('Network error. Please check your connection and try again.');
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = 'Submit Registration';
    }
  });

  form.addEventListener('input', (e) => {
    if (e.target && e.target.name) {
      setError(e.target.name, '');
    }
  });

  form.addEventListener('reset', () => {
    setTimeout(clearErrors, 0);
  });

  document.getElementById('printBtn').addEventListener('click', () => window.print());

  document.getElementById('newFormBtn').addEventListener('click', () => {
    form.reset();
    clearErrors();
    receiptSection.classList.add('hidden');
    formSection.classList.remove('hidden');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });

  // Submitted Forms Modal
  function renderRecordsTable(items) {
    recordsBody.replaceChildren();
    if (!items.length) {
      const tr = document.createElement('tr');
      const td = document.createElement('td');
      td.colSpan = 6;
      td.className = 'empty-cell';
      td.textContent = 'No student registrations found.';
      tr.appendChild(td);
      recordsBody.appendChild(tr);
      return;
    }

    items.forEach((r) => {
      const tr = document.createElement('tr');
      const cells = [
        r.id,
        r.fullName,
        `${r.course} (${r.branch})`,
        r.semester,
        `${r.email} / ${r.phone}`,
        r.city,
      ];
      cells.forEach((val) => {
        const td = document.createElement('td');
        td.textContent = val;
        tr.appendChild(td);
      });
      recordsBody.appendChild(tr);
    });
  }

  async function loadRecords(openAfter = false) {
    try {
      const res = await fetch('/api/registrations');
      if (!res.ok) return;
      const data = await res.json();
      cachedRecords = data.registrations || [];
      recordsCountEl.textContent = String(data.count || 0);
      if (openAfter) {
        searchInput.value = '';
        renderRecordsTable(cachedRecords);
      }
    } catch {
      if (openAfter) renderRecordsTable([]);
    }
  }

  searchInput.addEventListener('input', () => {
    const q = searchInput.value.trim().toLowerCase();
    if (!q) {
      renderRecordsTable(cachedRecords);
      return;
    }
    const filtered = cachedRecords.filter((r) =>
      [r.id, r.fullName, r.email, r.phone, r.rollNumber, r.course, r.branch, r.city]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(q))
    );
    renderRecordsTable(filtered);
  });

  function openModal() {
    recordsModal.classList.remove('hidden');
    recordsBackdrop.classList.remove('hidden');
    loadRecords(true);
  }

  function closeModal() {
    recordsModal.classList.add('hidden');
    recordsBackdrop.classList.add('hidden');
  }

  openRecordsBtn.addEventListener('click', openModal);
  closeRecordsBtn.addEventListener('click', closeModal);
  recordsBackdrop.addEventListener('click', closeModal);

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeModal();
  });

  loadRecords(false);
})();
