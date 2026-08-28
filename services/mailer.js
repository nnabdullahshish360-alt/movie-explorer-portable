const nodemailer = require('nodemailer');

async function sendOtp(to, code) {
  if (!process.env.SMTP_USER || !process.env.SMTP_PASS) {
    console.log(`\n[DEV OTP] ${to}: ${code}\n`);
    return { dev: true };
  }
  const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
  });
  await transporter.sendMail({
    from: `Movie Explorer <${process.env.SMTP_USER}>`, to,
    subject: 'Movie Explorer verification code',
    text: `Your verification code is ${code}. It expires in 10 minutes.`,
    html: `<div style="font-family:Arial"><h2>Movie Explorer</h2><p>Your verification code:</p><p style="font-size:28px;font-weight:700;letter-spacing:6px">${code}</p><p>Expires in 10 minutes.</p></div>`
  });
  return { dev: false };
}
module.exports={sendOtp};
