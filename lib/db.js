const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const bcrypt = require('bcryptjs');

const dataDir = path.join(__dirname, '..', 'data');
const dbFile = path.join(dataDir, 'db.json');

function id() { return crypto.randomUUID(); }
function now() { return new Date().toISOString(); }

function initialDb() {
  const adminEmail = process.env.ADMIN_EMAIL || 'admin@gmail.com';
  const adminPassword = process.env.ADMIN_PASSWORD || 'Admin123!';
  return {
    users: [{
      id: id(), name: 'Movie Explorer Admin', email: adminEmail.toLowerCase(),
      passwordHash: bcrypt.hashSync(adminPassword, 10), role: 'admin', ageVerified: true,
      subscription: 'premium', createdAt: now()
    }],
    movies: [
      {
        id: id(), title: 'Neon Horizon', slug: 'neon-horizon', year: 2026, category: 'Sci-Fi', language: 'English',
        ageRating: '13+', worldwideRating: 8.7, quality: '4K UHD', duration: '2h 08m', premium: true,
        downloadable: true, isLive: false, poster: 'https://images.unsplash.com/photo-1440404653325-ab127d49abc1?auto=format&fit=crop&w=900&q=85',
        backdrop: 'https://images.unsplash.com/photo-1485846234645-a62644f84728?auto=format&fit=crop&w=1600&q=85',
        videoUrl: 'https://www.w3schools.com/html/mov_bbb.mp4', trailerUrl: 'https://www.w3schools.com/html/mov_bbb.mp4',
        description: 'A rescue pilot crosses a collapsing orbital network to recover a signal that could rewrite Earth’s future.',
        subtitles: ['English','Bangla','Spanish'], genres: ['Sci-Fi','Adventure'], createdAt: now()
      },
      {
        id: id(), title: 'Dhaka After Dark', slug: 'dhaka-after-dark', year: 2026, category: 'Thriller', language: 'Bangla',
        ageRating: '18+', worldwideRating: 8.1, quality: '1080p', duration: '1h 49m', premium: false,
        downloadable: false, isLive: false, poster: 'https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?auto=format&fit=crop&w=900&q=85',
        backdrop: 'https://images.unsplash.com/photo-1517604931442-7e0c8ed2963c?auto=format&fit=crop&w=1600&q=85',
        videoUrl: 'https://www.w3schools.com/html/movie.mp4', trailerUrl: 'https://www.w3schools.com/html/movie.mp4',
        description: 'A late-night radio producer follows a cryptic caller into a citywide conspiracy.',
        subtitles: ['Bangla','English'], genres: ['Thriller','Mystery'], createdAt: now()
      },
      {
        id: id(), title: 'World Premiere Live', slug: 'world-premiere-live', year: 2026, category: 'Live', language: 'English',
        ageRating: 'PG', worldwideRating: 9.0, quality: 'Live HD', duration: 'Live', premium: true,
        downloadable: false, isLive: true, poster: 'https://images.unsplash.com/photo-1485095329183-d0797cdc5676?auto=format&fit=crop&w=900&q=85',
        backdrop: 'https://images.unsplash.com/photo-1492684223066-81342ee5ff30?auto=format&fit=crop&w=1600&q=85',
        videoUrl: 'https://www.w3schools.com/html/mov_bbb.mp4', trailerUrl: '',
        description: 'Demo live-premiere channel with synchronized community chat.',
        subtitles: ['English'], genres: ['Live','Event'], createdAt: now()
      }
    ],
    ratings: [], comments: [], favorites: [], cart: [], watchProgress: [],
    tickets: [], showtimes: [], subscriptions: [], otp: []
  };
}

function ensure() {
  fs.mkdirSync(dataDir, { recursive: true });
  if (!fs.existsSync(dbFile)) fs.writeFileSync(dbFile, JSON.stringify(initialDb(), null, 2));
}
function read() { ensure(); return JSON.parse(fs.readFileSync(dbFile, 'utf8')); }
function write(db) { fs.mkdirSync(dataDir,{recursive:true}); fs.writeFileSync(dbFile, JSON.stringify(db, null, 2)); return db; }
function update(fn) { const db=read(); const result=fn(db); write(db); return result; }
module.exports={read,write,update,id,now,ensure,dbFile};
