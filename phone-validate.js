/* ולידציית טלפון נייד ישראלי משותפת לכל טפסי הלידים */
(function(){
  function normalize(v){
    var s=String(v||'').trim();
    if(!s || /[^0-9+\s\-().]/.test(s)) return '';
    if((s.match(/\+/g)||[]).length>1 || (s.indexOf('+')>0)) return '';
    var d=s.replace(/\D/g,'');
    if(d.indexOf('00972')===0) d='0'+d.slice(5);
    else if(d.indexOf('972')===0) d='0'+d.slice(3);
    return d;
  }
  function isValidMobile(v){ return /^05\d{8}$/.test(normalize(v)); }
  window.OsherPhone={normalize:normalize,isValidMobile:isValidMobile};
})();
