/* Home: "Talk to an expert" popup. Opens 5 seconds after the page loads, once per visit.
   There is no server yet, so the request is sent as a WhatsApp message the visitor presses Send on. */
(function(){
"use strict";
var WA='917347364522',DELAY=5000,HIDE_DAYS=30,SKEY='tw-lead-seen',LKEY='tw-lead-done';
function sGet(k){try{return sessionStorage.getItem(k)}catch(e){return null}}
function sSet(k,v){try{sessionStorage.setItem(k,v)}catch(e){}}
function lGet(k){try{return localStorage.getItem(k)}catch(e){return null}}
function lSet(k,v){try{localStorage.setItem(k,v)}catch(e){}}
if(sGet(SKEY))return;
var done=+lGet(LKEY)||0;if(done&&Date.now()-done<HIDE_DAYS*864e5)return;

var TOPICS=['GST','GSTR filing','TDS / TCS','Registration','Reconciliation','Notices','Consultation','NGO'];
var chk='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>';
var art='<svg class="lp-art" viewBox="0 0 320 230" fill="none" aria-hidden="true"><ellipse cx="150" cy="212" rx="120" ry="12" fill="currentColor" opacity=".08"/><path d="M52 190c-14-26-12-60 6-80 12 18 14 52-6 80zM60 190c6-30 24-52 46-60-4 30-20 52-46 60z" fill="#1a7f37" opacity=".85"/><rect x="38" y="178" width="34" height="30" rx="4" fill="var(--bg2)" stroke="var(--line)"/><rect x="84" y="40" width="170" height="118" rx="10" fill="#1f2937"/><rect x="92" y="48" width="154" height="102" rx="6" fill="var(--bg)"/><text x="169" y="82" text-anchor="middle" font-family="Bricolage Grotesque,sans-serif" font-weight="800" font-size="28" fill="#1f2937">TAX</text><g font-family="DM Sans,sans-serif" font-size="10" fill="#1f2937"><circle cx="110" cy="98" r="5" fill="#1a7f37"/><text x="120" y="102">GST filing</text><circle cx="110" cy="114" r="5" fill="#1a7f37"/><text x="120" y="118">TDS &amp; TCS</text><circle cx="110" cy="130" r="5" fill="#1a7f37"/><text x="120" y="134">Invoices</text></g><path d="M168 134l18-12 12 6 22-22" stroke="#1a7f37" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/><rect x="204" y="130" width="8" height="14" fill="var(--or)"/><rect x="216" y="120" width="8" height="24" fill="var(--or)"/><rect x="228" y="110" width="8" height="34" fill="var(--or)"/><path d="M70 160h196l-12 14H82z" fill="#cfd4da"/><rect x="226" y="150" width="62" height="68" rx="8" fill="#1f2937"/><rect x="234" y="158" width="46" height="14" rx="3" fill="#cfeee0"/><g fill="#475569"><rect x="234" y="180" width="12" height="9" rx="2"/><rect x="250" y="180" width="12" height="9" rx="2"/><rect x="266" y="180" width="12" height="9" rx="2"/><rect x="234" y="194" width="12" height="9" rx="2"/><rect x="250" y="194" width="12" height="9" rx="2"/></g><rect x="266" y="194" width="12" height="9" rx="2" fill="var(--or)"/></svg>';
var html='<div class="lp-d" role="dialog" aria-modal="true" aria-labelledby="lp-t" tabindex="-1">'+
'<button class="lp-x" type="button" aria-label="Close"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button>'+
'<div class="lp-top"><span class="lp-sh"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3 4 6v6c0 5 3.4 8 8 9 4.6-1 8-4 8-9V6z"/><path d="m8.5 12 2.5 2.5 4.5-5"/></svg></span><div><b>Tax experts</b><span>Free callback from a Tax Wrapper expert</span></div></div>'+
'<h2 class="lp-h" id="lp-t">Talk to an expert about your <u>tax needs</u></h2><p class="lp-sub">Free callback. No spam.</p>'+
'<div class="lp-g"><div class="lp-l">'+art+'<ul class="lp-ul"><li>GST returns and reconciliation</li><li>TDS and TCS on marketplace payouts</li><li>Invoices and expert consultation</li></ul></div>'+
'<div class="lp-r">'+
'<div class="lp-s" id="lp-s1"><div class="lp-pg"><i class="on"></i><i></i></div><p class="lp-st">Step 1 of 2</p>'+
'<label for="lp-ph">Mobile number</label><div class="lp-in"><span>+91</span><input id="lp-ph" type="tel" inputmode="numeric" autocomplete="tel-national" maxlength="10" placeholder="10-digit mobile number"></div>'+
'<p class="lp-ct" id="lp-ct">I need help with <small>(select all that apply)</small></p><div class="lp-ch" role="group" aria-labelledby="lp-ct">'+TOPICS.map(function(t){return '<button type="button" aria-pressed="false">'+t+'</button>'}).join('')+'</div>'+
'<p class="lp-err" id="lp-e1" role="alert"></p><button class="lp-btn" id="lp-c" type="button">Continue &rarr;</button></div>'+
'<div class="lp-s" id="lp-s2" hidden><div class="lp-pg"><i class="on"></i><i class="on"></i></div><p class="lp-st">Step 2 of 2</p>'+
'<div class="lp-fl"><label for="lp-nm">Your name</label><input class="lp-tx" id="lp-nm" maxlength="60" autocomplete="name" placeholder="Full name"></div>'+
'<div class="lp-fl"><label for="lp-nt">Anything we should know? <small style="color:var(--mute);font-weight:400">(optional)</small></label><textarea class="lp-tx" id="lp-nt" rows="2" maxlength="200" placeholder="For example: I sell on Amazon and Myntra"></textarea></div>'+
'<p class="lp-err" id="lp-e2" role="alert"></p><button class="lp-btn" id="lp-go" type="button">Request callback</button><button class="lp-bk" id="lp-bk" type="button">Back</button></div>'+
'<div class="lp-s lp-ok" id="lp-s3" hidden>'+chk+'<h3>Almost done</h3><p>WhatsApp should open with your request ready. Press <b>Send</b> there so our team gets it.</p><a class="lp-btn" id="lp-wa" target="_blank" rel="noopener noreferrer" href="#">Open WhatsApp again</a><button class="lp-bk" id="lp-cl" type="button">Close</button></div>'+
'<p class="lp-fn">Free callback. No spam. No sales pressure.</p></div></div></div>';

var ov,dlg,opener=null;
function $(id){return document.getElementById(id)}
function show(n){['lp-s1','lp-s2','lp-s3'].forEach(function(id,i){$(id).hidden=(i+1!==n)});}
function close(){
  if(!ov)return;ov.classList.remove('is-in');document.body.style.overflow=ov._ov||'';
  document.removeEventListener('keydown',key);
  setTimeout(function(){ov.hidden=true;ov.remove();ov=null},300);
  if(opener&&opener.focus)try{opener.focus()}catch(e){}
}
function key(e){
  if(e.key==='Escape'){close();return}
  if(e.key!=='Tab')return;
  var f=[].slice.call(dlg.querySelectorAll('button,input,textarea,a[href]')).filter(function(x){return x.offsetParent!==null&&!x.disabled});
  if(!f.length)return;var a=f[0],b=f[f.length-1];
  if(e.shiftKey&&(document.activeElement===a||document.activeElement===dlg)){e.preventDefault();b.focus()}
  else if(!e.shiftKey&&document.activeElement===b){e.preventDefault();a.focus()}
}
function open(){
  if(ov||sGet(SKEY))return;sSet(SKEY,'1');opener=document.activeElement;
  ov=document.createElement('div');ov.className='lp-ov';ov.innerHTML=html;document.body.appendChild(ov);
  dlg=ov.firstChild;ov._ov=document.body.style.overflow;document.body.style.overflow='hidden';
  requestAnimationFrame(function(){ov.classList.add('is-in')});
  dlg.focus();document.addEventListener('keydown',key);
  ov.addEventListener('mousedown',function(e){if(e.target===ov)close()});
  dlg.querySelector('.lp-x').addEventListener('click',close);
  $('lp-cl').addEventListener('click',close);
  [].forEach.call(dlg.querySelectorAll('.lp-ch button'),function(b){b.addEventListener('click',function(){b.setAttribute('aria-pressed',b.getAttribute('aria-pressed')==='true'?'false':'true')})});
  $('lp-ph').addEventListener('input',function(){this.value=this.value.replace(/\D/g,'').slice(0,10)});
  $('lp-c').addEventListener('click',function(){
    var v=$('lp-ph').value;
    if(!/^[6-9]\d{9}$/.test(v)){$('lp-e1').textContent='Enter a valid 10-digit Indian mobile number.';$('lp-ph').focus();return}
    $('lp-e1').textContent='';show(2);$('lp-nm').focus();
  });
  $('lp-bk').addEventListener('click',function(){show(1);$('lp-ph').focus()});
  $('lp-go').addEventListener('click',function(){
    var nm=$('lp-nm').value.trim();
    if(nm.length<2){$('lp-e2').textContent='Please enter your name.';$('lp-nm').focus();return}
    var topics=[].filter.call(dlg.querySelectorAll('.lp-ch button'),function(b){return b.getAttribute('aria-pressed')==='true'}).map(function(b){return b.textContent});
    var msg='Hi Tax Wrapper, please call me back.\nName: '+nm+'\nMobile: +91 '+$('lp-ph').value+'\nNeed help with: '+(topics.length?topics.join(', '):'Not selected')+($('lp-nt').value.trim()?'\nNote: '+$('lp-nt').value.trim():'');
    var url='https://wa.me/'+WA+'?text='+encodeURIComponent(msg);
    $('lp-wa').href=url;lSet(LKEY,String(Date.now()));show(3);$('lp-wa').focus();
    window.open(url,'_blank','noopener');
  });
}
setTimeout(open,DELAY);
})();
