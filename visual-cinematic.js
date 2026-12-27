/* cinematic v2: hero + card-image parallax, staggered reveal. Transform-only, rAF, passive. */
(()=>{if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
const mobile=innerWidth<760;
const heroes=[...document.querySelectorAll('.article-hero img,.page-hero img,.hero-img')];
const cardImgs=[...document.querySelectorAll('img.card-img,.visual-strip img')];
const bands=[...document.querySelectorAll('.cine-band')];
const cards=[...document.querySelectorAll('.card,.post-card,.visual-card')];
const heads=[...document.querySelectorAll('main h2,section h2')].slice(0,40);
/* stagger siblings */
cards.forEach((e,i)=>{e.classList.add('cine-reveal');e.style.setProperty('--cine-delay',((i%3)*90)+'ms')});
heads.forEach(e=>e.classList.add('cine-reveal'));
const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('cine-in');io.unobserve(e.target)}}),{threshold:.1,rootMargin:'0px 0px -6% 0px'});
[...cards,...heads,...bands].forEach(e=>io.observe(e));
/* parallax: hero stronger, cards subtle. scale headroom prevents edge gaps. */
const layers=[
 ...heroes.map(img=>{const fig=img.closest('.whole-img');return{img,fig,amp:fig?(mobile?12:18):(mobile?18:34),scale:fig?1:1.18}}),
 ...bands.map(b=>({img:b.querySelector('.cine-band-img'),fig:b,amp:mobile?12:18,scale:1})).filter(x=>x.img),
 /* cards: no parallax crop, whole image */
];
let tick=false;
function upd(){tick=false;const vh=innerHeight;
 for(const L of layers){const r=L.img.getBoundingClientRect();
  if(r.bottom<-80||r.top>vh+80){L.img.classList.remove('cine-live');continue}
  L.img.classList.add('cine-live');
  const p=(r.top+r.height/2-vh/2)/vh; /* -~0.7..0.7 while visible */
  const ty=-p*L.amp;L.img.style.transform=`scale(${L.scale}) translateY(${ty.toFixed(1)}px)`;if(L.fig)L.fig.style.setProperty('--whole-par',(-ty*1.6).toFixed(1)+'px')}}
addEventListener('scroll',()=>{if(!tick){tick=true;requestAnimationFrame(upd)}},{passive:true});
addEventListener('resize',upd,{passive:true});upd();setTimeout(upd,350);})();
