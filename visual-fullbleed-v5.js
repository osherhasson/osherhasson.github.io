/* v5: parallax for mid-article full-bleed + related cards, reveal. Transform-only, rAF, passive. */
(()=>{const mids=[...document.querySelectorAll('.fb-mid')];
const cards=[...document.querySelectorAll('.related-card')];
if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;/* no parallax/reveal at all */
mids.forEach(e=>e.classList.add('cine-reveal'));/* related cards: no reveal/clip, links always clickable */
const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('cine-in');io.unobserve(e.target)}}),{threshold:.08,rootMargin:'0px 0px -6% 0px'});
mids.forEach(e=>io.observe(e));
const mobile=innerWidth<760;
const layers=[...mids.map(f=>{const whole=f.classList.contains('whole-img');return{img:f.querySelector('img'),fig:whole?f:null,amp:whole?(mobile?12:18):(mobile?34:60),scale:whole?1:1.18}}).filter(x=>x.img)];/* related imgs: no parallax crop */
let tick=false;
function upd(){tick=false;const vh=innerHeight;
 for(const L of layers){const r=L.img.getBoundingClientRect();
  if(r.bottom<-80||r.top>vh+80){L.img.classList.remove('cine-live');continue}
  L.img.classList.add('cine-live');
  const p=(r.top+r.height/2-vh/2)/vh;
  const ty=-p*L.amp;L.img.style.transform=`scale(${L.scale}) translateY(${ty.toFixed(1)}px)`;if(L.fig)L.fig.style.setProperty('--whole-par',(-ty*1.6).toFixed(1)+'px')}}
addEventListener('scroll',()=>{if(!tick){tick=true;requestAnimationFrame(upd)}},{passive:true});
addEventListener('resize',upd,{passive:true});upd();setTimeout(upd,350);})();
