import { verifySmtpConnection } from '../services/mail.js';

try {
  await verifySmtpConnection();
  console.log('SMTP TLS connection and authentication verified.');
} catch (error) {
  const code = error && typeof error === 'object' && 'code' in error && typeof error.code === 'string'
    ? error.code
    : 'SMTP_VERIFICATION_FAILED';
  console.error(`SMTP verification failed (${code}). Credentials and provider response details were suppressed.`);
  process.exitCode = 1;
}
