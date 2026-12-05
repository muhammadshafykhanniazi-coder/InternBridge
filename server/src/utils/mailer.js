// Placeholder mailer. In development it prints the email to the terminal.
// A later step replaces this with Nodemailer and a real SMTP account.
const env = require('../config/env');

async function sendMail({ to, subject, text }) {
  if (env.isTest) return { queued: true };
  // eslint-disable-next-line no-console
  console.log(`\n--- EMAIL (dev) ---\nTo: ${to}\nSubject: ${subject}\n\n${text}\n-------------------\n`);
  return { queued: true };
}

module.exports = { sendMail };
