const os = require('os');
const path = require('path');

process.env.NODE_ENV = 'test';
process.env.STUDENT_EMAIL_DOMAINS = 'university.edu.pk';
process.env.STAFF_EMAIL_DOMAIN = 'university.edu.pk';
// Uploaded test files go to a temporary folder, one per test worker.
process.env.UPLOAD_DIR = path.join(os.tmpdir(), `internbridge-test-uploads-${process.pid}`);
