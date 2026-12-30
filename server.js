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
const MAX_BODY_BYTES = 64 * 1024;

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
};

const ALLOWED_ROLES = new Set(['Developer', 'Designer', 'Student', 'Founder', 'Other']);
const ALLOWED_INTERESTS = new Set([
  'Web Dev',
  'UI/UX Design',
  'AI & ML',
  'Cloud',
  'Mobile Apps',
  'Open Source',
  'Product',
  'Security',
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

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

function generateRegistrationId() {
  const bytes = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `AUR-${bytes}`;
}

function sanitizeRecord(record) {
  return {
    id: record.id,
    fullName: record.fullName,
    email: record.email,
    phone: record.phone || '',
    dateOfBirth: record.dateOfBirth || '',
    role: record.role,
    username: record.username,
    interests: Array.isArray(record.interests) ? record.interests : [],
    newsletter: Boolean(record.newsletter),
    createdAt: record.createdAt,
  };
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

function validateRegistration(input, existingRecords) {
  const errors = {};

  const fullName = typeof input.fullName === 'string' ? input.fullName.trim() : '';
  const email = typeof input.email === 'string' ? input.email.trim().toLowerCase() : '';
  const phone = typeof input.phone === 'string' ? input.phone.trim() : '';
  const dateOfBirth = typeof input.dateOfBirth === 'string' ? input.dateOfBirth.trim() : '';
  const role = typeof input.role === 'string' ? input.role.trim() : '';
  const username = typeof input.username === 'string' ? input.username.trim().toLowerCase() : '';
  const password = typeof input.password === 'string' ? input.password : '';
  const confirmPassword = typeof input.confirmPassword === 'string' ? input.confirmPassword : '';
  const interests = Array.isArray(input.interests)
    ? [...new Set(input.interests.filter((item) => typeof item === 'string' && ALLOWED_INTERESTS.has(item)))]
    : [];
  const termsAccepted = input.termsAccepted === true;
  const newsletter = input.newsletter === true;

  if (fullName.length < 2 || fullName.length > 80) {
    errors.fullName = 'Please enter your full name (2–80 characters).';
  }

  const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  if (!emailPattern.test(email) || email.length > 120) {
    errors.email = 'Please enter a valid email address.';
  } else if (existingRecords.some((r) => r.email === email)) {
    errors.email = 'An account with this email is already registered.';
  }

  if (phone && !/^[+\d\s\-()]{7,22}$/.test(phone)) {
    errors.phone = 'Please enter a valid phone number.';
  }

  if (dateOfBirth) {
    const parsedDate = Date.parse(dateOfBirth);
    if (Number.isNaN(parsedDate) || parsedDate > Date.now()) {
      errors.dateOfBirth = 'Please enter a valid past date of birth.';
    }
  }

  if (!ALLOWED_ROLES.has(role)) {
    errors.role = 'Please select a role.';
  }

  const usernamePattern = /^[a-z0-9._-]{3,24}$/;
  if (!usernamePattern.test(username)) {
    errors.username = 'Username must be 3–24 characters (letters, numbers, ., _, -).';
  } else if (existingRecords.some((r) => r.username === username)) {
    errors.username = 'That username is already taken.';
  }

  if (password.length < 8) {
    errors.password = 'Password must be at least 8 characters.';
  } else if (!/[A-Z]/.test(password) || !/[a-z]/.test(password) || !/\d/.test(password)) {
    errors.password = 'Password must include uppercase, lowercase, and a number.';
  }

  if (password !== confirmPassword) {
    errors.confirmPassword = 'Passwords do not match.';
  }

  if (!termsAccepted) {
    errors.termsAccepted = 'You must accept the terms to register.';
  }

  return {
    errors,
    data: {
      fullName,
      email,
      phone,
      dateOfBirth,
      role,
      username,
      password,
      interests,
      newsletter,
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
  const cacheControl = ext === '.html' ? 'no-cache' : 'public, max-age=3600';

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
      'Cache-Control': cacheControl,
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

  if (pathname === '/api/check-username' && req.method === 'GET') {
    const raw = (url.searchParams.get('username') || '').trim().toLowerCase();
    if (!/^[a-z0-9._-]{3,24}$/.test(raw)) {
      return sendJson(res, 200, { available: false, valid: false });
    }
    const records = loadRegistrations();
    const taken = records.some((r) => r.username === raw);
    return sendJson(res, 200, { available: !taken, valid: true });
  }

  if (pathname === '/api/registrations' && req.method === 'GET') {
    const records = loadRegistrations();
    const items = records.slice().reverse().map(sanitizeRecord);
    return sendJson(res, 200, { count: items.length, registrations: items });
  }

  if (pathname === '/api/register' && req.method === 'POST') {
    try {
      const body = await readJsonBody(req);
      const records = loadRegistrations();
      const { errors, data } = validateRegistration(body, records);

      if (Object.keys(errors).length > 0) {
        return sendJson(res, 400, {
          message: 'Please fix the highlighted fields.',
          errors,
        });
      }

      const newRecord = {
        id: generateRegistrationId(),
        fullName: data.fullName,
        email: data.email,
        phone: data.phone,
        dateOfBirth: data.dateOfBirth,
        role: data.role,
        username: data.username,
        passwordHash: hashPassword(data.password),
        interests: data.interests,
        newsletter: data.newsletter,
        createdAt: new Date().toISOString(),
      };

      records.push(newRecord);
      saveRegistrations(records);

      return sendJson(res, 201, {
        message: 'Registration successful!',
        registration: sanitizeRecord(newRecord),
        totalCount: records.length,
      });
    } catch (err) {
      const status = err.statusCode || 500;
      return sendJson(res, status, {
        message: status === 500 ? 'Something went wrong on the server.' : err.message,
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
  console.log(`Aura Registration server running at http://localhost:${PORT}`);
});
