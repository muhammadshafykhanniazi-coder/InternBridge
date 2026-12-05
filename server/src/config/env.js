// Reads settings from environment variables (the .env file in development)
// and fails fast with a clear message if something important is missing.
require('dotenv').config({ quiet: true });

const isTest = process.env.NODE_ENV === 'test';

function required(name, fallbackForTests) {
  const value = process.env[name];
  if (value) return value;
  if (isTest && fallbackForTests !== undefined) return fallbackForTests;
  throw new Error(`Missing environment variable ${name}. Copy .env.example to .env and set it.`);
}

const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  isTest,
  port: Number(process.env.PORT) || 5000,
  mongoUri: required('MONGODB_URI', 'mongodb://127.0.0.1:27017/internbridge-test'),
  jwtSecret: required('JWT_SECRET', 'test-secret-that-is-long-enough-for-tests'),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '8h',
  // Where uploaded files are stored. Never served as a static folder: downloads go through a checked route.
  uploadDir: process.env.UPLOAD_DIR || require('path').join(__dirname, '..', '..', 'uploads'),
  maxUploadMb: Number(process.env.MAX_UPLOAD_MB) || 10,
  siteLinkDays: Number(process.env.SITE_LINK_DAYS) || 14,
  // Failed logins allowed per IP before a short lock, and how long the lock lasts.
  loginMaxAttempts: Number(process.env.LOGIN_MAX_ATTEMPTS) || 5,
  loginLockMinutes: Number(process.env.LOGIN_LOCK_MINUTES) || 2,
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
  studentEmailDomains: (process.env.STUDENT_EMAIL_DOMAINS || 'isbstudent.comsats.edu.pk')
    .split(',')
    .map((d) => d.trim().toLowerCase())
    .filter(Boolean),
  // Domain used for staff accounts in the demo data (staff emails are not domain-checked).
  staffEmailDomain: (process.env.STAFF_EMAIL_DOMAIN || 'comsats.edu.pk').trim().toLowerCase(),
};

if (!isTest && env.jwtSecret.length < 32) {
  throw new Error('JWT_SECRET must be at least 32 characters long.');
}

module.exports = env;
