/* Full-Page Parallax v9: clear movement — background travels 34vh over the article
   (was 10vh, imperceptible) plus gentle zoom 1.02->1.12, lerp-smoothed for fluid motion. */
(function(){
 if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 var b=document.querySelector('.fp-bg img'); if(!b)return;
 var cur=0,target=0,raf=null;
 function calc(){
   var max=document.documentElement.scrollHeight-innerHeight;
   target=max>0?Math.min(1,Math.max(0,scrollY/max)):0;
 }
 function frame(){
   cur+=(target-cur)*0.085;               /* smoothing: fluid, no jumps */
   if(Math.abs(target-cur)<0.0004){cur=target;raf=null;}
   else raf=requestAnimationFrame(frame);
   b.style.setProperty('--fp-y',(-34*cur).toFixed(3)+'vh');
   b.style.setProperty('--fp-s',(1.02+0.10*cur).toFixed(4));
 }
 function kick(){calc(); if(!raf)raf=requestAnimationFrame(frame);}
 addEventListener('scroll',kick,{passive:true});
 addEventListener('resize',kick,{passive:true});
 calc(); cur=target; frame();
})();
