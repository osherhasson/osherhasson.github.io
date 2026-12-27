
(()=>{const bar=document.createElement('div');bar.id='mag-progress';document.body.appendChild(bar);
const upd=()=>{const h=document.documentElement;const max=h.scrollHeight-innerHeight;bar.style.transform=`scaleX(${max>0?Math.min(1,scrollY/max):0})`};
addEventListener('scroll',()=>requestAnimationFrame(upd),{passive:true});upd();
if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
const els=document.querySelectorAll('main img,main h2,.card,.post-card,.mag-card,blockquote');
els.forEach(e=>e.classList.add('mag-reveal'));
if(matchMedia('(prefers-reduced-motion: reduce)').matches){els.forEach(e=>e.classList.add('mag-in'));return}
const io=new IntersectionObserver(es=>es.forEach((e,i)=>{if(e.isIntersecting){e.target.style.transitionDelay=Math.min(i*70,280)+'ms';e.target.classList.add('mag-in');io.unobserve(e.target)}}),{threshold:.12,rootMargin:'0px 0px -6% 0px'});
els.forEach(e=>io.observe(e));})();
