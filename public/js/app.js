document.addEventListener('DOMContentLoaded',()=>{
  document.querySelectorAll('[data-age18]').forEach(el=>el.addEventListener('click',e=>{if(!confirm('This title is rated 18+. Continue only if you are 18 or older.'))e.preventDefault();}));
  const q=document.querySelector('[data-live-search]');if(q){q.addEventListener('input',()=>{const v=q.value.toLowerCase();document.querySelectorAll('[data-movie-card]').forEach(c=>c.hidden=!c.dataset.search.includes(v));});}
  const video=document.querySelector('video[data-progress]');if(video){let last=0;video.addEventListener('timeupdate',()=>{if(Date.now()-last>5000){last=Date.now();fetch('/api/progress/'+video.dataset.progress,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({seconds:video.currentTime})}).catch(()=>{});}});}
  const theme=document.querySelector('[data-theme-toggle]'); if(theme){theme.onclick=()=>{document.documentElement.classList.toggle('light');localStorage.setItem('mx-theme',document.documentElement.classList.contains('light')?'light':'dark');};if(localStorage.getItem('mx-theme')==='light')document.documentElement.classList.add('light');}
});
