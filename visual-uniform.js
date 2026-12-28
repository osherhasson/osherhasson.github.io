/* Articles Full-Page Parallax: background moves 34vh across whole scroll + gentle zoom. Share icon identical on every article. */
(function(){
 var img=document.querySelector('.fp-bg img');
 var refl=null;
 if(img&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
  var target=0,cur=0,raf=null;
  function calc(){var max=document.documentElement.scrollHeight-innerHeight;target=max>0?Math.min(1,Math.max(0,scrollY/max)):0;}
  function tick(){cur+=(target-cur)*0.085;var vh=innerHeight/100;var y=(-3+6*cur)*vh;var sc=1+0.02*cur;img.style.transform='translate3d(0,'+y.toFixed(1)+'px,0) scale('+sc.toFixed(3)+')';if(refl)refl.style.transform='translate3d(0,'+y.toFixed(1)+'px,0) scale('+sc.toFixed(3)+',-'+sc.toFixed(3)+')';if(Math.abs(target-cur)>0.0004){raf=requestAnimationFrame(tick)}else{raf=null}}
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

/* Whole card / image click opens the article */
(function(){document.querySelectorAll('.post-card,.card,.cat-card,.tool-card,.price-card').forEach(function(c){var a=c.querySelector('h2 a,h3 a')||c.querySelector('a.more')||c.querySelector('a[href$=".html"]');if(!a)return;c.style.cursor='pointer';c.addEventListener('click',function(e){if(e.target.closest('a,button,input,select,textarea,label'))return;location.href=a.href;});});})();
