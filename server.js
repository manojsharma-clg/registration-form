'use strict';

const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const PORT = Number(process.env.PORT) || 3000;
const HOST = process.env.HOST || '0.0.0.0';
const PUBLIC_DIR = path.join(__dirname, 'public');
const DATA_DIR = path.join(__dirname, 'data');
const DATA_FILE = path.join(DATA_DIR, 'registrations.json');
const MAX_BODY_BYTES = 128 * 1024;

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.ico': 'image/x-icon',
};

const ALLOWED_GENDERS = new Set(['Male', 'Female', 'Other', 'Prefer not to say']);
const ALLOWED_BLOOD = new Set(['', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-']);
const ALLOWED_CATEGORIES = new Set(['General', 'OBC', 'SC', 'ST', 'EWS', 'Other']);
const ALLOWED_COURSES = new Set([
  'B.Tech',
  'BCA',
  'B.Sc',
  'BBA',
  'B.Com',
  'B.A',
  'M.Tech',
  'MCA',
  'M.Sc',
  'MBA',
  'Diploma',
  'Other',
]);
const ALLOWED_SEMESTERS = new Set([
  '1st Semester',
  '2nd Semester',
  '3rd Semester',
  '4th Semester',
  '5th Semester',
  '6th Semester',
  '7th Semester',
  '8th Semester',
]);
const ALLOWED_ADMISSION_MODES = new Set([
  'Regular',
  'Lateral Entry',
  'Transfer',
  'Management',
  'Scholarship',
]);
const ALLOWED_ACCOMMODATION = new Set(['Day Scholar', 'Hostel']);
const ALLOWED_TRANSPORT = new Set(['No', 'Yes']);
const ALLOWED_ACTIVITIES = new Set([
  'Coding Club',
  'Sports',
  'Music & Dance',
  'Debate',
  'Robotics',
  'Photography',
  'NSS / Volunteering',
  'Drama',
]);

function ensureDataStore() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(DATA_FILE)) {
    fs.writeFileSync(DATA_FILE, '[]', 'utf8');
  }
}

function loadRegistrations() {
  ensureDataStore();
  try {
    const raw = fs.readFileSync(DATA_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveRegistrations(records) {
  ensureDataStore();
  const tempFile = `${DATA_FILE}.${process.pid}.${Date.now()}.tmp`;
  fs.writeFileSync(tempFile, JSON.stringify(records, null, 2), 'utf8');
  fs.renameSync(tempFile, DATA_FILE);
}

function generateApplicationId() {
  const year = new Date().getFullYear();
  const num = crypto.randomInt(1000, 9999);
  return `STU-${year}-${num}`;
}

function str(value, maxLen = 200) {
  return typeof value === 'string' ? value.trim().slice(0, maxLen) : '';
}

function setSecurityHeaders(res) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
}

function sendJson(res, statusCode, payload) {
  const body = JSON.stringify(payload);
  setSecurityHeaders(res);
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(body),
    'Cache-Control': 'no-store',
  });
  res.end(body);
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let total = 0;
    const chunks = [];

    req.on('data', (chunk) => {
      total += chunk.length;
      if (total > MAX_BODY_BYTES) {
        req.destroy();
        reject(Object.assign(new Error('Request body too large.'), { statusCode: 413 }));
        return;
      }
      chunks.push(chunk);
    });

    req.on('end', () => {
      try {
        const text = Buffer.concat(chunks).toString('utf8');
        if (!text.trim()) {
          reject(Object.assign(new Error('Empty request body.'), { statusCode: 400 }));
          return;
        }
        resolve(JSON.parse(text));
      } catch {
        reject(Object.assign(new Error('Invalid JSON payload.'), { statusCode: 400 }));
      }
    });

    req.on('error', (err) => reject(err));
  });
}

function validateStudent(input, existingRecords) {
  const errors = {};

  // Personal
  const firstName = str(input.firstName, 50);
  const middleName = str(input.middleName, 50);
  const lastName = str(input.lastName, 50);
  const dob = str(input.dob, 20);
  const gender = str(input.gender, 30);
  const bloodGroup = str(input.bloodGroup, 10);
  const category = str(input.category, 20);
  const nationality = str(input.nationality, 50);
  const idNumber = str(input.idNumber, 30);

  // Contact & Address
  const email = str(input.email, 120).toLowerCase();
  const phone = str(input.phone, 20);
  const altPhone = str(input.altPhone, 20);
  const address = str(input.address, 250);
  const city = str(input.city, 60);
  const state = str(input.state, 60);
  const pinCode = str(input.pinCode, 12);

  // Academic
  const institute = str(input.institute, 120);
  const course = str(input.course, 30);
  const branch = str(input.branch, 80);
  const semester = str(input.semester, 25);
  const rollNumber = str(input.rollNumber, 40).toUpperCase();
  const admissionMode = str(input.admissionMode, 30);
  const tenthBoard = str(input.tenthBoard, 60);
  const tenthScore = str(input.tenthScore, 15);
  const twelfthBoard = str(input.twelfthBoard, 60);
  const twelfthScore = str(input.twelfthScore, 15);
  const passingYear = str(input.passingYear, 6);

  // Guardian
  const guardianName = str(input.guardianName, 80);
  const guardianOccupation = str(input.guardianOccupation, 60);
  const motherName = str(input.motherName, 80);
  const guardianPhone = str(input.guardianPhone, 20);
  const guardianEmail = str(input.guardianEmail, 120).toLowerCase();

  // Campus Preferences
  const accommodation = str(input.accommodation, 20);
  const transport = str(input.transport, 10);
  const activities = Array.isArray(input.activities)
    ? [...new Set(input.activities.filter((a) => typeof a === 'string' && ALLOWED_ACTIVITIES.has(a)))]
    : [];
  const medicalNotes = str(input.medicalNotes, 300);
  const bio = str(input.bio, 400);
  const declaration = input.declaration === true;

  const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  const phoneRe = /^[+\d\s\-()]{7,18}$/;

  if (firstName.length < 2) errors.firstName = 'Enter first name.';
  if (lastName.length < 1) errors.lastName = 'Enter last name.';

  if (!dob) {
    errors.dob = 'Select date of birth.';
  } else {
    const ts = Date.parse(dob);
    if (Number.isNaN(ts) || ts > Date.now()) errors.dob = 'Enter a valid past date.';
  }

  if (!ALLOWED_GENDERS.has(gender)) errors.gender = 'Select gender.';
  if (!ALLOWED_BLOOD.has(bloodGroup)) errors.bloodGroup = 'Select a valid blood group.';
  if (!ALLOWED_CATEGORIES.has(category)) errors.category = 'Select category.';
  if (nationality.length < 2) errors.nationality = 'Enter nationality.';

  if (!emailRe.test(email)) {
    errors.email = 'Enter a valid email address.';
  } else if (existingRecords.some((r) => r.email === email)) {
    errors.email = 'This email is already registered.';
  }

  if (!phoneRe.test(phone)) errors.phone = 'Enter a valid mobile number.';
  if (altPhone && !phoneRe.test(altPhone)) errors.altPhone = 'Enter a valid phone number.';
  if (address.length < 5) errors.address = 'Enter full street address.';
  if (city.length < 2) errors.city = 'Enter city.';
  if (state.length < 2) errors.state = 'Enter state.';
  if (!/^\d{4,10}$/.test(pinCode)) errors.pinCode = 'Enter a valid PIN / postal code.';

  if (institute.length < 2) errors.institute = 'Enter college / university name.';
  if (!ALLOWED_COURSES.has(course)) errors.course = 'Select a course.';
  if (branch.length < 2) errors.branch = 'Enter branch or specialization.';
  if (!ALLOWED_SEMESTERS.has(semester)) errors.semester = 'Select semester.';
  if (rollNumber && existingRecords.some((r) => r.rollNumber && r.rollNumber === rollNumber)) {
    errors.rollNumber = 'This roll number is already registered.';
  }
  if (!ALLOWED_ADMISSION_MODES.has(admissionMode)) errors.admissionMode = 'Select admission mode.';
  if (!tenthBoard) errors.tenthBoard = 'Enter 10th board name.';
  if (!tenthScore) errors.tenthScore = 'Enter 10th % or CGPA.';
  if (!twelfthBoard) errors.twelfthBoard = 'Enter 12th / diploma board.';
  if (!twelfthScore) errors.twelfthScore = 'Enter 12th / diploma % or CGPA.';
  if (!/^(20\d{2}|19\d{2})$/.test(passingYear)) errors.passingYear = 'Enter valid 4-digit year.';

  if (guardianName.length < 2) errors.guardianName = "Enter father's / guardian's name.";
  if (!phoneRe.test(guardianPhone)) errors.guardianPhone = 'Enter a valid guardian phone number.';
  if (guardianEmail && !emailRe.test(guardianEmail)) errors.guardianEmail = 'Enter a valid email.';

  if (!ALLOWED_ACCOMMODATION.has(accommodation)) errors.accommodation = 'Select accommodation type.';
  if (!ALLOWED_TRANSPORT.has(transport)) errors.transport = 'Select transport option.';

  if (!declaration) errors.declaration = 'Please confirm the declaration before submitting.';

  const fullName = [firstName, middleName, lastName].filter(Boolean).join(' ');

  return {
    errors,
    data: {
      firstName,
      middleName,
      lastName,
      fullName,
      dob,
      gender,
      bloodGroup,
      category,
      nationality,
      idNumber,
      email,
      phone,
      altPhone,
      address,
      city,
      state,
      pinCode,
      institute,
      course,
      branch,
      semester,
      rollNumber,
      admissionMode,
      tenthBoard,
      tenthScore,
      twelfthBoard,
      twelfthScore,
      passingYear,
      guardianName,
      guardianOccupation,
      motherName,
      guardianPhone,
      guardianEmail,
      accommodation,
      transport,
      activities,
      medicalNotes,
      bio,
    },
  };
}

function serveStaticFile(req, res, pathname) {
  let relativePath = pathname === '/' ? '/index.html' : pathname;
  try {
    relativePath = decodeURIComponent(relativePath);
  } catch {
    res.writeHead(400);
    res.end('Bad Request');
    return;
  }

  const resolvedPath = path.normalize(path.join(PUBLIC_DIR, relativePath));
  if (!resolvedPath.startsWith(PUBLIC_DIR + path.sep) && resolvedPath !== PUBLIC_DIR) {
    res.writeHead(403);
    res.end('Forbidden');
    return;
  }

  let filePath = resolvedPath;
  if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    if (!path.extname(relativePath)) {
      filePath = path.join(PUBLIC_DIR, 'index.html');
    } else {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Not Found');
      return;
    }
  }

  const ext = path.extname(filePath).toLowerCase();
  const contentType = MIME_TYPES[ext] || 'application/octet-stream';

  fs.readFile(filePath, (err, data) => {
    if (err) {
      res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Internal Server Error');
      return;
    }
    setSecurityHeaders(res);
    res.writeHead(200, {
      'Content-Type': contentType,
      'Content-Length': data.length,
      'Cache-Control': ext === '.html' ? 'no-cache' : 'public, max-age=3600',
    });
    if (req.method === 'HEAD') {
      res.end();
      return;
    }
    res.end(data);
  });
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
  const pathname = url.pathname;

  if (pathname === '/healthz' && (req.method === 'GET' || req.method === 'HEAD')) {
    const records = loadRegistrations();
    return sendJson(res, 200, {
      status: 'ok',
      uptimeSeconds: Math.round(process.uptime()),
      registrationsCount: records.length,
    });
  }

  if (pathname === '/api/registrations' && req.method === 'GET') {
    const records = loadRegistrations();
    return sendJson(res, 200, {
      count: records.length,
      registrations: records.slice().reverse(),
    });
  }

  if (pathname === '/api/register' && req.method === 'POST') {
    try {
      const body = await readJsonBody(req);
      const records = loadRegistrations();
      const { errors, data } = validateStudent(body, records);

      if (Object.keys(errors).length > 0) {
        return sendJson(res, 400, {
          message: 'Please check the highlighted fields and try again.',
          errors,
        });
      }

      let id = generateApplicationId();
      while (records.some((r) => r.id === id)) {
        id = generateApplicationId();
      }

      const record = {
        id,
        ...data,
        submittedAt: new Date().toISOString(),
      };

      records.push(record);
      saveRegistrations(records);

      return sendJson(res, 201, {
        message: 'Student registration submitted successfully.',
        registration: record,
        totalCount: records.length,
      });
    } catch (err) {
      const status = err.statusCode || 500;
      return sendJson(res, status, {
        message: status === 500 ? 'Server error. Please try again.' : err.message,
      });
    }
  }

  if (pathname.startsWith('/api/')) {
    return sendJson(res, 404, { message: 'API route not found.' });
  }

  if (req.method !== 'GET' && req.method !== 'HEAD') {
    return sendJson(res, 405, { message: 'Method not allowed.' });
  }

  return serveStaticFile(req, res, pathname);
});

ensureDataStore();

server.listen(PORT, HOST, () => {
  console.log(`Student Registration Portal running at http://localhost:${PORT}`);
});
