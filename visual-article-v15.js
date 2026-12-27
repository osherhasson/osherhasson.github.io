/* v15: gentle hero parallax + identical share icon button on every article. */
(function(){
 var b=document.querySelector('.fp-bg img');
 if(b&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
  var cur=0,target=0,raf=null;
  function calc(){target=Math.min(1,Math.max(0,scrollY/Math.max(1,innerHeight)));}
  function frame(){cur+=(target-cur)*0.09;if(Math.abs(target-cur)<0.0004){cur=target;raf=null;}else raf=requestAnimationFrame(frame);b.style.setProperty('--fp-y',(-11*cur).toFixed(3)+'vh');}
  function kick(){calc();if(!raf)raf=requestAnimationFrame(frame);}
  addEventListener('scroll',kick,{passive:true});addEventListener('resize',kick,{passive:true});calc();cur=target;frame();
 }
 document.querySelectorAll('.share-btn').forEach(function(btn){
  btn.addEventListener('click',function(){
   var url=(document.querySelector('link[rel="canonical"]')||{}).href||location.href;
   var title=document.title;
   if(navigator.share){navigator.share({title:title,url:url}).catch(function(){});}
   else if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(url).then(function(){btn.setAttribute('aria-label','הקישור הועתק');setTimeout(function(){btn.setAttribute('aria-label','שיתוף המאמר');},2000);}).catch(function(){window.open('https://wa.me/?text='+encodeURIComponent(title+' '+url),'_blank');});}
   else{window.open('https://wa.me/?text='+encodeURIComponent(title+' '+url),'_blank');}
  });
 });
})();
