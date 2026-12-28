
(function(){var img=document.querySelector('.bfs-bg img');if(!img)return;
if(window.matchMedia('(prefers-reduced-motion: reduce)').matches)return;
var target=0,cur=0,raf=null;
function calc(){var max=document.documentElement.scrollHeight-window.innerHeight;var p=max>0?Math.min(1,Math.max(0,window.scrollY/max)):0;target=p;}
function tick(){cur+=(target-cur)*0.085;var vh=window.innerHeight/100;var y=(-17+34*cur)*vh;var sc=1.02+0.10*cur;img.style.transform='translate3d(0,'+y.toFixed(1)+'px,0) scale('+sc.toFixed(3)+')';if(Math.abs(target-cur)>0.0004){raf=requestAnimationFrame(tick)}else{raf=null}}
function onScroll(){calc();if(!raf)raf=requestAnimationFrame(tick)}
window.addEventListener('scroll',onScroll,{passive:true});window.addEventListener('resize',onScroll,{passive:true});onScroll();})();
