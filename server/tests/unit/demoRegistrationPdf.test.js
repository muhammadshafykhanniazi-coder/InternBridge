// The demo registration forms carry a real PDF, so the Internship Incharge has a file to read.
const fs = require('fs');
const os = require('os');
const path = require('path');

process.env.UPLOAD_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'ib-pdf-'));

const env = require('../../src/config/env');
const { registrationPdf } = require('../../src/seed/demoActivity');

test('registrationPdf writes a PDF that lists the form details', () => {
  const file = registrationPdf({
    companyName: 'Example Mobile (demo)',
    companyAddress: 'Plot 12, Islamabad',
    jobTitle: 'Android Intern',
    startDate: new Date('2026-11-01'),
    endDate: new Date('2027-01-31'),
    siteSupervisorName: 'Site Supervisor',
    siteSupervisorEmail: 'site@example.com',
  });
  expect(file.mimeType).toBe('application/pdf');
  const text = fs.readFileSync(path.join(env.uploadDir, file.key), 'latin1');
  expect(text.startsWith('%PDF-1.4')).toBe(true);
  expect(text).toContain('Company: Example Mobile demo'); // brackets are removed, they would break the PDF text
  expect(text).toContain('Job title: Android Intern');
  const length = Number(text.match(/\/Length (\d+)/)[1]);
  const stream = text.split('stream\n')[1].split('\nendstream')[0];
  expect(stream.length).toBe(length);
});
