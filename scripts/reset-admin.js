require('dotenv').config();
const bcrypt = require('bcryptjs');
const dbx = require('../lib/db');

const email = String(process.env.ADMIN_EMAIL || 'admin@gmail.com').trim().toLowerCase();
const password = String(process.env.ADMIN_PASSWORD || 'Admin123!');
const db = dbx.read();
let admin = db.users.find(u => u.role === 'admin');
if (!admin) {
  admin = {
    id: dbx.id(),
    name: 'Movie Explorer Admin',
    email,
    passwordHash: bcrypt.hashSync(password, 10),
    role: 'admin',
    ageVerified: true,
    subscription: 'premium',
    createdAt: dbx.now()
  };
  db.users.push(admin);
} else {
  admin.email = email;
  admin.passwordHash = bcrypt.hashSync(password, 10);
  admin.ageVerified = true;
  admin.subscription = 'premium';
}
dbx.write(db);
console.log(`Admin credentials reset successfully: ${email}`);
