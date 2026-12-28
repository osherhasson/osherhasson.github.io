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

/* Adaptive transparent hamburger: white lines on dark, black on light,
   according to what is actually beneath the button on screen. */
(function(){
 var btn=document.getElementById('burger-btn');if(!btn)return;
 var header=btn.closest?btn.closest('header'):null;if(!header)return;
 var last=null,lastName=null,cache={};
 function lum(r,g,b){return (0.2126*r+0.7152*g+0.0722*b)/255;}
 function parseBg(el,prev){
  try{
   var c=getComputedStyle(el).backgroundColor||'';
   var m=c.match(/rgba?\(([^)]+)\)/);if(!m)return null;
   var p=m[1].split(',').map(function(x){return parseFloat(x);});
   if(p.length>3&&p[3]<0.35)return null;
   return lum(p[0],p[1],p[2])<(prev?0.62:0.42);
  }catch(e){return null;}
 }
 function knownDark(el){
  return el.classList&&(el.classList.contains('cine-band')||el.classList.contains('final')||el.classList.contains('escape-room')||el.classList.contains('growth-cta')||el.classList.contains('wa-channel')||el.classList.contains('call-offer')||el.classList.contains('visual-band'));
 }
 function sampleImage(x,y,img,shade,prev){
  img=img||document.querySelector('.fp-bg img,.bfs-bg img');
  if(!img||!img.naturalWidth)return null;
  var r=img.getBoundingClientRect();var ow=img.offsetWidth,oh=img.offsetHeight;
  if(x<r.left||x>r.right||y<r.top||y>r.bottom)return null;
  try{
   var src=img.currentSrc||img.src;
   if(/\.svg(\?|$)/.test(src)){
    var jpg=src.replace(/-600\.svg/,'.jpg').replace(/\.svg/,'.jpg');
    var simg=cache['img:'+jpg];
    if(!simg){simg=new Image();simg.onload=function(){check();};simg.src=jpg;cache['img:'+jpg]=simg;}
    if(!simg.complete||!simg.naturalWidth)return null;
    img=simg;src=jpg;
   }
   var cv=cache[src];
   if(!cv){
    cv=document.createElement('canvas');
    var sc=Math.min(1,360/img.naturalWidth);
    cv.width=Math.max(1,Math.round(img.naturalWidth*sc));
    cv.height=Math.max(1,Math.round(img.naturalHeight*sc));
    cv.getContext('2d').drawImage(img,0,0,cv.width,cv.height);
    cache[src]=cv;
   }
   var bw=ow||r.width,bh=oh||r.height;
   var lx=(x-r.left)/r.width*bw,ly=(y-r.top)/r.height*bh;
   var scale=Math.max(bw/img.naturalWidth,bh/img.naturalHeight);
   var dw=img.naturalWidth*scale,dh=img.naturalHeight*scale;
   var pos=(getComputedStyle(img).objectPosition||'50% 50%').split(/\s+/);
   var px=parseFloat(pos[0])/100,py=parseFloat(pos[1]||'50%')/100;
   if(isNaN(px))px=0.5;if(isNaN(py))py=0.5;
   var ix=(lx-(bw-dw)*px)/scale;
   var iy=(ly-(bh-dh)*py)/scale;
   var cx=ix/img.naturalWidth*cv.width,cy=iy/img.naturalHeight*cv.height;
   var rad=28;
   var sx=Math.max(0,Math.round(cx-rad)),sy=Math.max(0,Math.round(cy-rad));
   var sw=Math.min(cv.width-sx,rad*2),sh=Math.min(cv.height-sy,rad*2);
   if(sw<1||sh<1)return null;
   var d=cv.getContext('2d').getImageData(sx,sy,sw,sh).data;
   var sum=0,n=0;
   for(var i=0;i<d.length;i+=16){sum+=lum(d[i],d[i+1],d[i+2]);n++;}
   /* fp-shade overlay darkens the image by about 18% */
   return (sum/n)*(shade||0.82)<(prev?0.62:0.42);
  }catch(e){return null;}
 }
 function darkAt(x,y,prev){
   var dark=null;
   if(document.body&&document.body.classList.contains('fp-uniform')){
    dark=sampleImage(x,y,null,null,prev);
    if(dark===null)dark=true;
   }else{
    var bimg=document.querySelectorAll('.cine-band-img,.visual-band img,.hero img');
    for(var j=0;j<bimg.length;j++){
     var br=bimg[j].getBoundingClientRect();
     if(x>=br.left&&x<=br.right&&y>=br.top&&y<=br.bottom){
      var bd=sampleImage(x,y,bimg[j],0.88,prev);
      if(bd!==null)return bd;
     }
    }
    var els=document.querySelectorAll('.cine-band,.final,.escape-room,.growth-cta,.wa-channel,.call-offer,.visual-band,section,footer,.hero,main,body');
    var best=null,bestArea=1e18;
    for(var i=0;i<els.length;i++){
     var el=els[i];if(header.contains(el))continue;
     var z=el.getBoundingClientRect();
     if(!z.height||y<z.top||y>z.bottom||x<z.left||x>z.right)continue;
     var d=knownDark(el)?true:parseBg(el,prev);
     if(d===null)continue;
     var area=z.width*z.height;
     if(area<bestArea){bestArea=area;best=d;}
    }
    dark=best===null?false:best;
   }
   return dark;
 }
 function check(){
  try{
   var r=btn.getBoundingClientRect();
   if(!r.width)return;
   var x=r.left+r.width/2,y=r.top+r.height/2;
   var dark=darkAt(x,y,last===null?(document.body&&document.body.classList.contains('fp-uniform')):last);
   if(dark!==last){
    last=dark;
    if(dark){btn.classList.add('burger-on-dark');header.classList.add('hdr-on-dark');}else{btn.classList.remove('burger-on-dark');header.classList.remove('hdr-on-dark');}
    header.setAttribute('data-hdr-theme',dark?'dark':'light');
   }
   var nameEl=header.querySelector('.name');
   var nx=nameEl?nameEl.getBoundingClientRect().left+nameEl.getBoundingClientRect().width/2:x;
   var ndark=darkAt(nx,y,lastName===null?(document.body&&document.body.classList.contains('fp-uniform')):lastName);
   if(ndark!==null&&ndark!==lastName){
    lastName=ndark;
    if(ndark)header.classList.add('hdr-name-dark');else header.classList.remove('hdr-name-dark');
   }
  }catch(e){}
 }
 var ticking=false;
 function req(){
  if(ticking)return;ticking=true;
  if(window.requestAnimationFrame){window.requestAnimationFrame(function(){ticking=false;check();});}
  else{ticking=false;check();}
 }
 window.addEventListener('scroll',req,{passive:true});
 document.addEventListener('scroll',req,{passive:true});
 window.addEventListener('touchmove',req,{passive:true});
 window.addEventListener('resize',req);
 window.addEventListener('orientationchange',function(){setTimeout(req,300);});
 window.addEventListener('pageshow',req);
 window.addEventListener('load',req);
 check();setTimeout(check,400);setTimeout(check,1200);setTimeout(check,2500);
 setInterval(check,500);
})();

/* One clean head field: wrap kicker/breadcrumbs + h1 + lead/meta into one field.
   Homepage Hero and system pages untouched. Content preserved as-is. */
(function(){
 var path=location.pathname;
 if(path==='/'||/index\.html$/.test(path))return;
 var main=document.querySelector('main');if(!main)return;
 var h1=main.querySelector('h1');if(!h1||h1.closest('.page-head'))return;
 var wrap=h1.parentElement;
 var nodes=[],el=h1.previousElementSibling,pre=[];
 while(el&&(el.classList.contains('kicker')||el.classList.contains('breadcrumbs')||(el.tagName==='P'&&el.querySelector('a[href="index.html"]')))){pre.unshift(el);el=el.previousElementSibling;}
 nodes=nodes.concat(pre,[h1]);
 var hasDesc=false,n=h1.nextElementSibling,guard=0;
 while(n&&guard++<6){
  if(n.classList.contains('share-btn')||n.classList.contains('article-hero')){nodes.push(n);n=n.nextElementSibling;continue;}
  if(n.classList.contains('lead')||n.classList.contains('meta')||n.classList.contains('muted')){nodes.push(n);hasDesc=true;n=n.nextElementSibling;continue;}
  if(n.tagName==='P'&&n.children.length===1&&n.querySelector('a[href="magazin.html"]')){nodes.push(n);n=n.nextElementSibling;continue;}
  break;
 }
 if(!pre.length&&!hasDesc)return;
 var box=document.createElement('div');box.className='page-head';
 wrap.insertBefore(box,nodes[0]);
 nodes.forEach(function(x){box.appendChild(x);});
})();

/* One clean body field per article/blog 2026-12-28: everything after the
   page-head field, up to related cards, becomes a single field.
   Headings, lists, FAQ and CTA live inside it. Content preserved as-is.
   Service/landing pages (livuy, mentor) untouched. */
(function(){
 var path=location.pathname;
 if(/\/(livuy-ishi|mentor-[^/]*)\.html$/.test(path))return;
 if(!document.querySelector('.share-btn'))return;
 var head=document.querySelector('main .page-head');if(!head||document.querySelector('.article-body'))return;
 var nodes=[],n=head.nextElementSibling;
 while(n&&!n.classList.contains('related')&&!n.classList.contains('growth-cta')){
  nodes.push(n);n=n.nextElementSibling;
 }
 if(nodes.length<2)return;
 var box=document.createElement('div');box.className='article-body';
 head.parentElement.insertBefore(box,nodes[0]);
 nodes.forEach(function(x){box.appendChild(x);});
})();
