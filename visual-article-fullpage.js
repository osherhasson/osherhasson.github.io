/* Articles Full-Page Parallax: background moves 34vh across whole scroll + gentle zoom. Share icon identical on every article. */
(function(){
 var img=document.querySelector('.fp-bg img');
 if(img&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
  var target=0,cur=0,raf=null;
  function calc(){var max=document.documentElement.scrollHeight-innerHeight;target=max>0?Math.min(1,Math.max(0,scrollY/max)):0;}
  function tick(){cur+=(target-cur)*0.085;var vh=innerHeight/100;var y=(-17+34*cur)*vh;var sc=1.02+0.10*cur;img.style.transform='translate3d(0,'+y.toFixed(1)+'px,0) scale('+sc.toFixed(3)+')';if(Math.abs(target-cur)>0.0004){raf=requestAnimationFrame(tick)}else{raf=null}}
  function onScroll(){calc();if(!raf)raf=requestAnimationFrame(tick)}
  addEventListener('scroll',onScroll,{passive:true});addEventListener('resize',onScroll,{passive:true});onScroll();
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
