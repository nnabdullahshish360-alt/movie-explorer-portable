require('dotenv').config();
const path = require('path');
const fs = require('fs');
const os = require('os');
const express = require('express');
const session = require('express-session');
const bcrypt = require('bcryptjs');
const multer = require('multer');
const { JSDOM } = require('jsdom');
const dbx = require('./lib/db');
const { sendOtp } = require('./services/mailer');
const { requireUser, requireAdmin } = require('./middleware/auth');

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const HOST = process.env.HOST || '0.0.0.0';
const uploadDir = path.join(__dirname, 'public', 'uploads');
fs.mkdirSync(uploadDir, { recursive:true });
dbx.ensure();

const storage = multer.diskStorage({
  destination: (_req,_file,cb)=>cb(null,uploadDir),
  filename: (_req,file,cb)=>cb(null,Date.now()+'-'+file.originalname.replace(/[^a-zA-Z0-9._-]/g,'_'))
});
const upload=multer({storage,limits:{fileSize:1024*1024*500}});

app.set('trust proxy', 1);
app.set('view engine','ejs');
app.set('views',path.join(__dirname,'views'));
app.use(express.urlencoded({extended:true,limit:'5mb'}));
app.use(express.json({limit:'5mb'}));
app.use(express.static(path.join(__dirname,'public')));
app.use(session({secret:process.env.SESSION_SECRET||'dev-secret-change-me',resave:false,saveUninitialized:false,proxy:true,cookie:{maxAge:1000*60*60*24*7,httpOnly:true,sameSite:'lax',secure:'auto'}}));

app.use((req,res,next)=>{
  res.locals.user=req.session.user||null;
  res.locals.path=req.path;
  res.locals.flash=req.session.flash||null;
  delete req.session.flash;
  next();
});

function flash(req,type,message){req.session.flash={type,message};}
function avgRating(db,movieId){const rs=db.ratings.filter(r=>r.movieId===movieId);return rs.length?rs.reduce((a,b)=>a+b.value,0)/rs.length:null;}
function enriched(db,m){return {...m,userRating:avgRating(db,m.id)};}
function slugify(s){return s.toLowerCase().trim().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');}
function sanitizeHtml(text){const dom=new JSDOM(`<body>${text||''}</body>`);return dom.window.document.body.textContent.trim();}
function canWatch(user,movie){if(!movie.premium)return true;return user&&['premium','ultimate'].includes(user.subscription);}
function otpCode(){return String(Math.floor(100000+Math.random()*900000));}

app.get('/',(req,res)=>{
  const db=dbx.read();
  const movies=db.movies.map(m=>enriched(db,m));
  const featured=movies.sort((a,b)=>b.worldwideRating-a.worldwideRating)[0];
  const continueWatching=req.session.user?db.watchProgress.filter(w=>w.userId===req.session.user.id).map(w=>({...w,movie:movies.find(m=>m.id===w.movieId)})).filter(x=>x.movie):[];
  res.render('home',{title:'Movie Explorer',movies,featured,continueWatching});
});

app.get('/browse',(req,res)=>{
  const db=dbx.read(); const {q='',category='',language='',sort='rating'}=req.query;
  let movies=db.movies.filter(m=>!q||(`${m.title} ${m.description} ${m.genres.join(' ')}`).toLowerCase().includes(q.toLowerCase()));
  if(category)movies=movies.filter(m=>m.category===category||m.genres.includes(category));
  if(language)movies=movies.filter(m=>m.language===language);
  movies=movies.map(m=>enriched(db,m));
  if(sort==='year')movies.sort((a,b)=>b.year-a.year);else if(sort==='title')movies.sort((a,b)=>a.title.localeCompare(b.title));else movies.sort((a,b)=>(b.userRating||b.worldwideRating)-(a.userRating||a.worldwideRating));
  res.render('browse',{title:'Browse',movies,q,category,language,sort,categories:[...new Set(db.movies.flatMap(m=>[m.category,...m.genres]))],languages:[...new Set(db.movies.map(m=>m.language))]});
});

app.get('/movie/:id',(req,res)=>{
  const db=dbx.read(); const m=db.movies.find(x=>x.id===req.params.id); if(!m)return res.status(404).render('error',{title:'Not found',message:'Movie not found.'});
  const comments=db.comments.filter(c=>c.movieId===m.id).sort((a,b)=>b.createdAt.localeCompare(a.createdAt)).map(c=>({...c,author:db.users.find(u=>u.id===c.userId)?.name||'User'}));
  const showtimes=db.showtimes.filter(s=>s.movieId===m.id);
  const favorite=req.session.user&&db.favorites.some(f=>f.userId===req.session.user.id&&f.movieId===m.id);
  const inCart=req.session.user&&db.cart.some(f=>f.userId===req.session.user.id&&f.movieId===m.id);
  res.render('movie',{title:m.title,movie:enriched(db,m),comments,showtimes,favorite,inCart,canWatch:canWatch(req.session.user,m)});
});

app.get('/watch/:id',requireUser,(req,res)=>{
  const db=dbx.read(); const m=db.movies.find(x=>x.id===req.params.id); if(!m)return res.status(404).render('error',{title:'Not found',message:'Movie not found.'});
  if(!canWatch(req.session.user,m))return res.redirect('/subscribe?movie='+m.id);
  if(m.ageRating==='18+'&&!req.session.user.ageVerified)return res.redirect('/age-check?next=/watch/'+m.id);
  res.render('watch',{title:'Watch '+m.title,movie:m});
});
app.post('/api/progress/:id',requireUser,(req,res)=>{
  dbx.update(db=>{let w=db.watchProgress.find(x=>x.userId===req.session.user.id&&x.movieId===req.params.id);if(!w){w={id:dbx.id(),userId:req.session.user.id,movieId:req.params.id,seconds:0,updatedAt:dbx.now()};db.watchProgress.push(w);}w.seconds=Number(req.body.seconds)||0;w.updatedAt=dbx.now();});res.json({ok:true});
});

app.get('/signup',(req,res)=>res.render('auth/signup',{title:'Create account'}));
app.post('/signup',async(req,res)=>{
  const {name,email,password}=req.body; if(!/@gmail\.com$/i.test(email||'')){flash(req,'error','Please register with a Gmail address.');return res.redirect('/signup');}
  const db=dbx.read(); if(db.users.some(u=>u.email===email.toLowerCase())){flash(req,'error','Account already exists.');return res.redirect('/login');}
  const user={id:dbx.id(),name:sanitizeHtml(name)||'Movie Fan',email:email.toLowerCase(),passwordHash:bcrypt.hashSync(password,10),role:'user',ageVerified:false,subscription:'free',createdAt:dbx.now()};
  db.users.push(user); dbx.write(db); req.session.user={id:user.id,name:user.name,email:user.email,role:user.role,ageVerified:false,subscription:'free'}; res.redirect('/');
});
app.get('/login',(req,res)=>res.render('auth/login',{title:'Log in',next:req.query.next||'/'}));
app.post('/login',(req,res)=>{
  const db=dbx.read(); const user=db.users.find(u=>u.email===String(req.body.email||'').toLowerCase()&&u.role==='user');
  if(!user||!bcrypt.compareSync(req.body.password||'',user.passwordHash)){flash(req,'error','Invalid user credentials.');return res.redirect('/login');}
  req.session.user={id:user.id,name:user.name,email:user.email,role:user.role,ageVerified:user.ageVerified,subscription:user.subscription};res.redirect(req.body.next||'/');
});
app.get('/admin/login',(req,res)=>res.render('auth/admin-login',{title:'Admin login'}));
app.post('/admin/login',(req,res)=>{
  const db=dbx.read(); const user=db.users.find(u=>u.email===String(req.body.email||'').toLowerCase()&&u.role==='admin');
  if(!user||!bcrypt.compareSync(req.body.password||'',user.passwordHash)){flash(req,'error','Invalid admin credentials.');return res.redirect('/admin/login');}
  req.session.user={id:user.id,name:user.name,email:user.email,role:user.role,ageVerified:true,subscription:'premium'};res.redirect('/admin');
});
app.post('/logout',(req,res)=>req.session.destroy(()=>res.redirect('/')));

app.get('/forgot-password',(req,res)=>res.render('auth/forgot',{title:'Reset password'}));
app.post('/forgot-password',async(req,res)=>{
  const email=String(req.body.email||'').toLowerCase();const db=dbx.read();const user=db.users.find(u=>u.email===email);if(!user){flash(req,'error','No account with that email.');return res.redirect('/forgot-password');}
  const code=otpCode();db.otp=db.otp.filter(o=>o.email!==email);db.otp.push({id:dbx.id(),email,code,expiresAt:Date.now()+10*60*1000});dbx.write(db);await sendOtp(email,code);req.session.resetEmail=email;flash(req,'success','Verification code sent. In development without SMTP, check the server console.');res.redirect('/verify-reset');
});
app.get('/verify-reset',(req,res)=>res.render('auth/verify-reset',{title:'Verify code'}));
app.post('/verify-reset',(req,res)=>{
  const email=req.session.resetEmail;const db=dbx.read();const o=db.otp.find(x=>x.email===email&&x.code===String(req.body.code||'')&&x.expiresAt>Date.now());if(!o){flash(req,'error','Invalid or expired code.');return res.redirect('/verify-reset');}
  req.session.resetVerified=true;res.redirect('/new-password');
});
app.get('/new-password',(req,res)=>{if(!req.session.resetVerified)return res.redirect('/forgot-password');res.render('auth/new-password',{title:'New password'});});
app.post('/new-password',(req,res)=>{
  if(!req.session.resetVerified)return res.redirect('/forgot-password');dbx.update(db=>{const u=db.users.find(x=>x.email===req.session.resetEmail);if(u)u.passwordHash=bcrypt.hashSync(req.body.password,10);db.otp=db.otp.filter(o=>o.email!==req.session.resetEmail);});req.session.resetEmail=null;req.session.resetVerified=false;flash(req,'success','Password changed. Please log in.');res.redirect('/login');
});

app.get('/age-check',requireUser,(req,res)=>res.render('age-check',{title:'Age verification',next:req.query.next||'/'}));
app.post('/age-check',requireUser,(req,res)=>{if(req.body.confirm==='yes'){dbx.update(db=>{const u=db.users.find(x=>x.id===req.session.user.id);u.ageVerified=true;});req.session.user.ageVerified=true;return res.redirect(req.body.next||'/');}res.redirect('/');});

app.post('/movie/:id/comment',requireUser,(req,res)=>{dbx.update(db=>db.comments.push({id:dbx.id(),movieId:req.params.id,userId:req.session.user.id,text:sanitizeHtml(req.body.text).slice(0,1000),createdAt:dbx.now()}));res.redirect('/movie/'+req.params.id+'#community');});
app.post('/movie/:id/rate',requireUser,(req,res)=>{const value=Math.max(1,Math.min(10,Number(req.body.value)||1));dbx.update(db=>{let r=db.ratings.find(x=>x.movieId===req.params.id&&x.userId===req.session.user.id);if(r)r.value=value;else db.ratings.push({id:dbx.id(),movieId:req.params.id,userId:req.session.user.id,value});});res.redirect('/movie/'+req.params.id);});
app.post('/movie/:id/favorite',requireUser,(req,res)=>{dbx.update(db=>{const i=db.favorites.findIndex(x=>x.movieId===req.params.id&&x.userId===req.session.user.id);if(i>=0)db.favorites.splice(i,1);else db.favorites.push({id:dbx.id(),movieId:req.params.id,userId:req.session.user.id});});res.redirect(req.get('referer')||'/');});
app.post('/movie/:id/cart',requireUser,(req,res)=>{dbx.update(db=>{if(!db.cart.some(x=>x.movieId===req.params.id&&x.userId===req.session.user.id))db.cart.push({id:dbx.id(),movieId:req.params.id,userId:req.session.user.id});});res.redirect('/library');});
app.get('/library',requireUser,(req,res)=>{const db=dbx.read();const fav=db.favorites.filter(x=>x.userId===req.session.user.id).map(x=>db.movies.find(m=>m.id===x.movieId)).filter(Boolean);const cart=db.cart.filter(x=>x.userId===req.session.user.id).map(x=>db.movies.find(m=>m.id===x.movieId)).filter(Boolean);res.render('library',{title:'My library',favorites:fav,cart});});

app.get('/subscribe',requireUser,(req,res)=>res.render('subscribe',{title:'Subscription'}));
app.post('/subscribe',requireUser,(req,res)=>{const plan=['free','premium','ultimate'].includes(req.body.plan)?req.body.plan:'free';dbx.update(db=>{const u=db.users.find(x=>x.id===req.session.user.id);u.subscription=plan;db.subscriptions.push({id:dbx.id(),userId:u.id,plan,status:'demo-paid',createdAt:dbx.now()});});req.session.user.subscription=plan;flash(req,'success',`Subscription changed to ${plan}. Demo checkout completed.`);res.redirect('/library');});

app.get('/tickets',requireUser,(req,res)=>{const db=dbx.read();const shows=db.showtimes.map(s=>({...s,movie:db.movies.find(m=>m.id===s.movieId)}));res.render('tickets',{title:'Cinema tickets',shows});});
app.post('/tickets/buy',requireUser,(req,res)=>{const qty=Math.max(1,Math.min(10,Number(req.body.qty)||1));const db=dbx.read();const show=db.showtimes.find(s=>s.id===req.body.showtimeId);if(!show){flash(req,'error','Showtime unavailable.');return res.redirect('/tickets');}db.tickets.push({id:dbx.id(),userId:req.session.user.id,showtimeId:show.id,qty,total:qty*show.price,status:'demo-paid',bookingCode:'MX-'+Math.random().toString(36).slice(2,8).toUpperCase(),createdAt:dbx.now()});dbx.write(db);flash(req,'success','Ticket booked. Demo payment successful.');res.redirect('/library');});
app.get('/download/:id',requireUser,(req,res)=>{const db=dbx.read();const m=db.movies.find(x=>x.id===req.params.id);if(!m||!m.downloadable||!canWatch(req.session.user,m))return res.status(403).render('error',{title:'Download unavailable',message:'This title is not licensed for download on your current plan.'});if(m.videoUrl.startsWith('/uploads/'))return res.download(path.join(__dirname,'public',m.videoUrl));res.redirect(m.videoUrl);});

app.get('/surprise',(req,res)=>{const db=dbx.read();const pool=db.movies.filter(m=>m.ageRating!=='18+'||(req.session.user&&req.session.user.ageVerified));const m=pool[Math.floor(Math.random()*pool.length)];res.redirect('/movie/'+m.id);});

app.get('/admin',requireAdmin,(req,res)=>{const db=dbx.read();res.render('admin/dashboard',{title:'Admin dashboard',db});});
app.get('/admin/movies/new',requireAdmin,(req,res)=>res.render('admin/movie-form',{title:'Add movie',movie:null}));
app.get('/admin/movies/:id/edit',requireAdmin,(req,res)=>{const db=dbx.read();res.render('admin/movie-form',{title:'Edit movie',movie:db.movies.find(m=>m.id===req.params.id)});});
app.post('/admin/movies/save',requireAdmin,upload.fields([{name:'posterFile',maxCount:1},{name:'videoFile',maxCount:1}]),(req,res)=>{
  dbx.update(db=>{let m=req.body.id?db.movies.find(x=>x.id===req.body.id):null;const data={title:sanitizeHtml(req.body.title),year:Number(req.body.year)||new Date().getFullYear(),category:sanitizeHtml(req.body.category),language:sanitizeHtml(req.body.language),ageRating:req.body.ageRating||'PG',worldwideRating:Number(req.body.worldwideRating)||0,quality:sanitizeHtml(req.body.quality),duration:sanitizeHtml(req.body.duration),premium:req.body.premium==='on',downloadable:req.body.downloadable==='on',isLive:req.body.isLive==='on',description:sanitizeHtml(req.body.description),subtitles:String(req.body.subtitles||'').split(',').map(x=>x.trim()).filter(Boolean),genres:String(req.body.genres||'').split(',').map(x=>x.trim()).filter(Boolean),poster:req.files?.posterFile?.[0]?'/uploads/'+req.files.posterFile[0].filename:(req.body.poster||m?.poster||''),backdrop:req.body.backdrop||m?.backdrop||req.body.poster||'',videoUrl:req.files?.videoFile?.[0]?'/uploads/'+req.files.videoFile[0].filename:(req.body.videoUrl||m?.videoUrl||''),trailerUrl:req.body.trailerUrl||m?.trailerUrl||''};if(m)Object.assign(m,data,{slug:slugify(data.title)});else db.movies.push({id:dbx.id(),slug:slugify(data.title),...data,createdAt:dbx.now()});});flash(req,'success','Movie saved.');res.redirect('/admin');
});
app.post('/admin/movies/:id/delete',requireAdmin,(req,res)=>{dbx.update(db=>{db.movies=db.movies.filter(m=>m.id!==req.params.id);['ratings','comments','favorites','cart','watchProgress','showtimes'].forEach(k=>db[k]=db[k].filter(x=>x.movieId!==req.params.id));});flash(req,'success','Movie deleted.');res.redirect('/admin');});
app.post('/admin/showtimes',requireAdmin,(req,res)=>{dbx.update(db=>db.showtimes.push({id:dbx.id(),movieId:req.body.movieId,cinema:sanitizeHtml(req.body.cinema),location:sanitizeHtml(req.body.location),startsAt:req.body.startsAt,price:Number(req.body.price)||0}));flash(req,'success','Showtime added.');res.redirect('/admin');});

app.get('/health', (_req, res) => res.status(200).json({ ok: true, service: 'movie-explorer' }));

app.use((req,res)=>res.status(404).render('error',{title:'404',message:'That page does not exist.'}));

const server = app.listen(PORT, HOST, () => {
  console.log('\n============================================');
  console.log(' Movie Explorer is running');
  console.log('============================================');
  console.log(`This PC:       http://localhost:${PORT}`);

  const addresses = new Set();
  for (const entries of Object.values(os.networkInterfaces())) {
    for (const info of entries || []) {
      if (info.family === 'IPv4' && !info.internal) addresses.add(info.address);
    }
  }
  for (const address of addresses) {
    console.log(`Other devices: http://${address}:${PORT}`);
  }

  if (!addresses.size) console.log('Other devices: connect this PC to Wi-Fi/LAN to get a network address.');
  if (process.env.PUBLIC_TUNNEL === '1') {
    console.log('\nPublic mode: waiting for the secure Internet URL...');
  } else {
    console.log('\nBoth devices must be on the same Wi-Fi/LAN for LAN access.');
    console.log('For worldwide access, run START_PUBLIC_WINDOWS.bat instead.');
  }
  console.log('If another LAN device cannot connect, allow TCP port ' + PORT + ' in the firewall.');
  console.log('Press Ctrl+C to stop the server.\n');
});

server.on('error', (err) => {
  if (err.code === 'EADDRINUSE') {
    console.error(`Port ${PORT} is already in use. Close the other app/server or change PORT in .env.`);
  } else if (err.code === 'EACCES') {
    console.error(`Permission denied while opening port ${PORT}. Try another port in .env.`);
  } else {
    console.error(err);
  }
  process.exit(1);
});
