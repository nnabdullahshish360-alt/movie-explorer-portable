const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const root = path.join(__dirname, '..');
const envPath = path.join(root, '.env');

if (fs.existsSync(envPath)) {
  console.log('Using existing .env configuration.');
  process.exit(0);
}

const sessionSecret = crypto.randomBytes(48).toString('hex');
const adminPassword = `Mx!${crypto.randomBytes(9).toString('base64url')}9`;
const content = `# Generated automatically on first run\nHOST=0.0.0.0\nPORT=3000\nSESSION_SECRET=${sessionSecret}\nADMIN_EMAIL=admin@gmail.com\nADMIN_PASSWORD=${adminPassword}\n\n# Gmail SMTP / App Password (optional; required for real OTP email delivery)\nSMTP_USER=\nSMTP_PASS=\n`;
fs.writeFileSync(envPath, content, { encoding: 'utf8', mode: 0o600 });
console.log('\n======================================================');
console.log(' Movie Explorer first-time configuration created');
console.log('======================================================');
console.log('Admin email:    admin@gmail.com');
console.log(`Admin password: ${adminPassword}`);
console.log('These credentials are stored in the local .env file.');
console.log('Do not share your .env file.');
console.log('======================================================\n');
