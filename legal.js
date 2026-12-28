
(function(){
var VERSION='2026-12-28';
function consentObj(){try{var v=localStorage.getItem('osher-cookie-consent');if(v==='accepted')return{essential:true,analytics:true,marketing:true};if(v==='declined')return{essential:true,analytics:false,marketing:false};return JSON.parse(v||'null');}catch(e){return null;}}
window.__osherConsent=consentObj;
function saveConsent(a,m){try{localStorage.setItem('osher-cookie-consent',JSON.stringify({essential:true,analytics:!!a,marketing:!!m,version:VERSION,at:new Date().toISOString()}));}catch(e){} var b=document.getElementById('cookie-banner');if(b)b.classList.remove('show');}
function enhanceBanner(){var b=document.getElementById('cookie-banner');if(!b||b.dataset.legal)return;b.dataset.legal='1';
 var p=b.querySelector('p');if(p)p.textContent='אנו משתמשים בעוגיות חיוניות, ובהסכמתכם גם במדידת שימוש ובכלי פרסום. אפשר לבחור קטגוריות או לדחות ולהמשיך לגלוש.';
 var d=document.getElementById('cookie-details');if(d)d.innerHTML='<strong>קטגוריות:</strong><div class="cookie-cats"><label><input type="checkbox" checked disabled> חיוניות: שמירת בחירה ואבטחה. תמיד פעילות.</label><label><input type="checkbox" id="cookie-analytics"> מדידה: ספירת ביקורים ו-Google Analytics.</label><label><input type="checkbox" id="cookie-marketing"> שיווק: Tag Manager ו-Meta Pixel למדידת פרסום.</label></div><a href="privacy.html">מדיניות פרטיות</a>';
 var acc=document.getElementById('cookie-accept'),dec=document.getElementById('cookie-decline'),more=document.getElementById('cookie-more');
 if(acc){acc.textContent='אישור הכול';acc.onclick=function(){saveConsent(true,true);location.reload();};}
 if(dec){dec.textContent='דחיית לא חיוניות';dec.onclick=function(){saveConsent(false,false);};}
 if(more&&d){var save=document.createElement('button');save.type='button';save.textContent='שמירת בחירה';save.onclick=function(){var a=document.getElementById('cookie-analytics'),m=document.getElementById('cookie-marketing');saveConsent(a&&a.checked,m&&m.checked);if((a&&a.checked)||(m&&m.checked))location.reload();};more.parentNode.appendChild(save);}
}
function openSettings(){enhanceBanner();var b=document.getElementById('cookie-banner');if(!b){location.href='privacy.html';return;}var c=consentObj();var a=document.getElementById('cookie-analytics'),m=document.getElementById('cookie-marketing');if(a)a.checked=!!(c&&c.analytics);if(m)m.checked=!!(c&&c.marketing);var d=document.getElementById('cookie-details');if(d)d.style.display='block';b.classList.add('show');b.scrollIntoView({block:'end'});}
document.addEventListener('click',function(e){var t=e.target.closest&&e.target.closest('[data-cookie-settings]');if(t){e.preventDefault();openSettings();}});
function footer(){if(document.querySelector('.legal-footer-links'))return;var nav=document.createElement('nav');nav.className='legal-footer-links';nav.setAttribute('aria-label','מידע משפטי');
 nav.innerHTML='<a href="privacy.html">מדיניות פרטיות</a><a href="terms.html">תקנון ותנאי שימוש</a><a href="accessibility.html">הצהרת נגישות</a><a href="privacy-requests.html">בקשות מידע אישי</a><button type="button" data-cookie-settings>הגדרות עוגיות</button>';
 (document.querySelector('footer')||document.body).appendChild(nav);}
function labels(){document.querySelectorAll('input,select,textarea').forEach(function(el){if(el.type==='hidden'||el.getAttribute('aria-label')||el.id&&document.querySelector('label[for="'+el.id+'"]'))return;var ph=el.getAttribute('placeholder');if(ph)el.setAttribute('aria-label',ph);});}
function consents(){document.querySelectorAll('form').forEach(function(form){if(form.id==='privacyRequestForm'||form.classList.contains('faq-search')||form.id==='login-form'||form.querySelector('.legal-consents'))return;
 if(!form.querySelector('input[type="tel"],input[type="email"]'))return;
 var box=document.createElement('div');box.className='legal-consents';
 box.innerHTML='<p class="legal-notice">המידע שתמסרו ישמש לחזרה אליכם ולטיפול בפנייה, ויישמר במערכת ניהול הפניות. המסירה מרצונכם. פרטים ב<a href="privacy.html" target="_blank" rel="noopener">מדיניות הפרטיות</a>.</p><label><input type="checkbox" class="legal-required"> <span>אני מאשר או מאשרת את <a href="privacy.html" target="_blank" rel="noopener">מדיניות הפרטיות</a> ואת <a href="terms.html" target="_blank" rel="noopener">התקנון</a>, ומסכים או מסכימה שיחזרו אליי בנוגע לפנייה זו. חובה.</span></label><label><input type="checkbox" class="legal-marketing"> <span>אני מסכים או מסכימה לקבל גם דברי פרסומת ודיוור שיווקי במייל, ב-SMS או בוואטסאפ. לא חובה, ואפשר להסיר בכל עת.</span></label>';
 var btn=form.querySelector('button[type="submit"],button:not([type]),input[type="submit"]');if(btn&&btn.parentNode)btn.parentNode.insertBefore(box,btn);else form.appendChild(box);
 [['consent_privacy_terms',''],['consent_marketing','לא'],['consent_version',VERSION],['consent_at','']].forEach(function(x){var h=document.createElement('input');h.type='hidden';h.name=x[0];h.value=x[1];h.className='legal-hidden-'+x[0];form.appendChild(h);});
 form.addEventListener('submit',function(e){var req=box.querySelector('.legal-required'),mk=box.querySelector('.legal-marketing');
  var hp=form.querySelector('.legal-hidden-consent_privacy_terms'),hm=form.querySelector('.legal-hidden-consent_marketing'),ha=form.querySelector('.legal-hidden-consent_at');
  if(hp)hp.value=req.checked?'כן':'';if(hm)hm.value=mk.checked?'כן':'לא';if(ha)ha.value=new Date().toISOString();
  if(!req.checked){e.preventDefault();e.stopImmediatePropagation();req.focus();alert('יש לאשר את מדיניות הפרטיות והתקנון כדי לשלוח. הסכמה לדיוור שיווקי אינה חובה.');}},true);
});}
function init(){enhanceBanner();footer();labels();consents();}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();
