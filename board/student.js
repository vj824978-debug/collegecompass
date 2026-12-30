/* CollegePIPE — Class 10 student sign-up gate.
   Usage: cpStudentGate(fn, {back:'url'})  → runs fn() at once if the student is already registered,
   otherwise asks: Google sign-in → name, stream, mobile → saves → runs fn().
   The mobile number is NEVER kept in the browser; it is sent once over HTTPS and stored
   encrypted in the Google Sheet by the Apps Script (see board_students.gs). */
(function(){
  var STUDENT_API = 'https://script.google.com/macros/s/AKfycbx02oyrzAdjZ0aQghuWJvpvH8BrBipuUcFN7SIQtqTx75HNXkceNFCisFnHSZ0mpX3D/exec';   // Apps Script /exec URL
  var CLIENT_ID   = '820315954425-5if3r5ea73q9m9nqrtegbt6ltnub4o3t.apps.googleusercontent.com';
  var KEY = 'cp_student', PENDING = 'cp_student_pending';

  function ev(n,p){ try{ window.cpEvt ? cpEvt(n,p) : (window.gtag && gtag('event',n,p||{})); }catch(e){} }
  function get(k){ try{ return JSON.parse(localStorage.getItem(k)||'null'); }catch(e){ return null; } }
  function set(k,v){ try{ v==null ? localStorage.removeItem(k) : localStorage.setItem(k,JSON.stringify(v)); }catch(e){} }
  function esc(s){ return String(s||'').replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];}); }
  function jwt(t){ try{ var p=t.split('.')[1].replace(/-/g,'+').replace(/_/g,'/'); return JSON.parse(decodeURIComponent(escape(atob(p)))); }catch(e){ return {}; } }
  function cleanPhone(s){ s=String(s||'').replace(/[\s\-()]/g,''); s=s.replace(/^(\+?91)(?=\d{10}$)/,'').replace(/^0(?=\d{10}$)/,''); return s; }

  function send(payload){
    return fetch(STUDENT_API,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify(payload)})
      .then(function(r){ return r.json(); });
  }

  /* if a previous save failed (network), retry quietly — Google tokens expire in 1 hour */
  (function retry(){
    var p=get(PENDING); if(!p) return;
    if(Date.now()-p.t > 55*60*1000){ set(PENDING,null); return; }
    send(p.body).then(function(r){ if(r&&r.ok) set(PENDING,null); }).catch(function(){});
  })();

  var css=''+
  '#cps-bg{position:fixed;inset:0;z-index:200;background:rgba(13,35,71,.62);backdrop-filter:blur(3px);display:flex;align-items:center;justify-content:center;padding:14px;font-family:"Segoe UI",system-ui,Roboto,Arial,sans-serif}'+
  '#cps{background:#fff;width:100%;max-width:400px;border-radius:18px;box-shadow:0 20px 50px rgba(0,0,0,.3);overflow:hidden;color:#101828;-webkit-user-select:text;user-select:text}'+
  '#cps .hd{background:#0d2347;color:#fff;padding:18px 20px 16px}'+
  '#cps .hd b{display:block;font-size:18px}#cps .hd span{font-size:13px;color:#b9c4d8;line-height:1.5;display:block;margin-top:4px}'+
  '#cps .st{display:flex;gap:6px;margin-top:12px;font-size:11.5px;font-weight:700}'+
  '#cps .st i{font-style:normal;flex:1;text-align:center;padding:5px 0;border-radius:20px;background:rgba(255,255,255,.1);color:#b9c4d8}'+
  '#cps .st i.on{background:#f59e0b;color:#0d2347}'+
  '#cps .bd{padding:18px 20px 20px}'+
  '#cps label{display:block;font-size:12.5px;font-weight:700;color:#344054;margin:12px 0 5px}'+
  '#cps input[type=text],#cps input[type=tel],#cps select{width:100%;font:inherit;font-size:15px;padding:11px 12px;border:1.5px solid #d0d5dd;border-radius:10px;background:#fff;color:#101828}'+
  '#cps input:focus,#cps select:focus{outline:none;border-color:#f59e0b}'+
  '#cps .ph{display:flex;gap:6px}#cps .ph span{flex:none;padding:11px 10px;border:1.5px solid #d0d5dd;border-radius:10px;background:#f2f4f7;font-weight:700;color:#475467}'+
  '#cps .em{font-size:13px;background:#f2f4f7;border-radius:10px;padding:9px 12px;color:#475467;word-break:break-all}'+
  '#cps .ck{display:flex;gap:8px;align-items:flex-start;font-size:12.5px;color:#475467;line-height:1.45;margin-top:14px;font-weight:400}'+
  '#cps .ck input{margin-top:3px;flex:none;width:16px;height:16px}'+
  '#cps .go{display:block;width:100%;margin-top:16px;background:#f59e0b;color:#0d2347;font:inherit;font-weight:800;font-size:16px;padding:13px;border:none;border-radius:12px;cursor:pointer}'+
  '#cps .go:disabled{opacity:.6;cursor:wait}'+
  '#cps .er{color:#b42318;font-size:12.5px;margin-top:8px;min-height:1em}'+
  '#cps .nt{font-size:11.5px;color:#667085;line-height:1.5;margin-top:12px;text-align:center}'+
  '#cps .x{display:block;text-align:center;margin-top:10px;font-size:13px;color:#667085;text-decoration:underline;cursor:pointer;background:none;border:none;width:100%;font-family:inherit}'+
  '#cps .gb{display:flex;justify-content:center;min-height:44px;margin:14px 0 6px}'+
  '#cps ul{margin:4px 0 0 18px;font-size:13.5px;color:#344054;line-height:1.7}';

  var queue=[], open=false, gsiLoaded=false, tok=null, prof={};

  function loadGsi(cb){
    if(window.google&&google.accounts&&google.accounts.id){ cb(); return; }
    var s=document.createElement('script'); s.src='https://accounts.google.com/gsi/client'; s.async=true;
    s.onload=cb; s.onerror=function(){ var e=document.getElementById('cps-er1'); if(e) e.textContent='Could not load Google sign-in. Check your internet and refresh.'; };
    document.head.appendChild(s);
  }

  function shell(step,body){
    return '<div id="cps" role="dialog" aria-modal="true"><div class="hd"><b>📘 Free Class 10 Board PYQs</b>'+
      '<span>One-time sign-up — then every chapter and answer is free, forever.</span>'+
      '<div class="st"><i class="'+(step===1?'on':'')+'">1 · Sign in</i><i class="'+(step===2?'on':'')+'">2 · Your details</i></div></div>'+
      '<div class="bd">'+body+'</div></div>';
  }

  function step1(opt){
    var bg=document.getElementById('cps-bg');
    bg.innerHTML=shell(1,
      '<ul><li>All chapter-wise PYQs with answers</li><li>Takes 20 seconds · no OTP</li></ul>'+
      '<div class="gb" id="cps-g"></div><div class="er" id="cps-er1"></div>'+
      '<div class="nt">We only use your Google name and email. No password is shared with us.</div>'+
      '<button class="x" id="cps-x">'+(opt.back?'← Back to chapters':'Not now')+'</button>');
    document.getElementById('cps-x').onclick=function(){ close(opt); };
    loadGsi(function(){
      google.accounts.id.initialize({client_id:CLIENT_ID,callback:function(r){
        tok=r.credential; prof=jwt(tok);
        if(!prof.email){ document.getElementById('cps-er1').textContent='Sign-in failed. Please try again.'; return; }
        ev('student_signin',{page:location.pathname}); step2(opt);
      },ux_mode:'popup',auto_select:false});
      google.accounts.id.renderButton(document.getElementById('cps-g'),{theme:'filled_blue',size:'large',text:'continue_with',shape:'pill',width:280});
    });
  }

  function step2(opt){
    var bg=document.getElementById('cps-bg');
    bg.innerHTML=shell(2,
      '<label>Email</label><div class="em">'+esc(prof.email)+'</div>'+
      '<label for="cps-n">Your name</label><input type="text" id="cps-n" maxlength="60" autocomplete="name" value="'+esc(prof.name||'')+'">'+
      '<label for="cps-s">Which stream are you interested in after Class 10?</label>'+
      '<select id="cps-s"><option value="">Select stream</option><option>Science</option><option>Commerce</option><option>Arts</option></select>'+
      '<label for="cps-p">Mobile number</label><div class="ph"><span>+91</span><input type="tel" id="cps-p" inputmode="numeric" maxlength="16" autocomplete="tel-national" placeholder="10-digit number"></div>'+
      '<label class="ck"><input type="checkbox" id="cps-c"><span>I am a student and my parent/guardian is okay with me sharing these details. CollegePIPE may contact me about study help.</span></label>'+
      '<div class="er" id="cps-er2"></div>'+
      '<button class="go" id="cps-go">Start studying →</button>'+
      '<div class="nt">🔒 Your mobile number is stored encrypted and is never shown publicly or sold.</div>');
    var go=document.getElementById('cps-go'), er=document.getElementById('cps-er2');
    go.onclick=function(){
      var name=document.getElementById('cps-n').value.trim(), stream=document.getElementById('cps-s').value,
          phone=cleanPhone(document.getElementById('cps-p').value), ok=document.getElementById('cps-c').checked;
      if(name.length<2){ er.textContent='Please enter your name.'; return; }
      if(!stream){ er.textContent='Please choose a stream.'; return; }
      if(!/^[6-9]\d{9}$/.test(phone)){ er.textContent='Please enter a valid 10-digit Indian mobile number.'; return; }
      if(!ok){ er.textContent='Please tick the box to continue.'; return; }
      er.textContent=''; go.disabled=true; go.textContent='Saving…';
      var body={action:'register',id_token:tok,name:name,stream:stream,phone:phone,cls:'10',consent:true,page:location.pathname+location.search};
      var done=function(){
        set(KEY,{email:prof.email,name:name,stream:stream,t:Date.now()});
        ev('student_registered',{stream:stream}); finish();
      };
      send(body).then(function(r){
        if(r&&r.ok){ done(); }
        else { go.disabled=false; go.textContent='Start studying →'; er.textContent=(r&&r.error==='bad_token')?'Your sign-in expired. Please refresh and sign in again.':'Could not save. Please try again.'; }
      }).catch(function(){
        /* network / server hiccup: don't block the student, retry on the next page */
        set(PENDING,{t:Date.now(),body:body}); done();
      });
    };
  }

  function close(opt){
    var bg=document.getElementById('cps-bg'); if(bg) bg.remove(); open=false; queue=[];
    document.documentElement.style.overflow='';
    ev('student_gate_close',{page:location.pathname});
    if(opt.back) location.href=opt.back;
  }
  function finish(){
    var bg=document.getElementById('cps-bg'); if(bg) bg.remove(); open=false;
    document.documentElement.style.overflow='';
    var q=queue; queue=[]; q.forEach(function(f){ try{ f(); }catch(e){} });
  }

  window.cpStudent=function(){ return get(KEY); };
  window.cpStudentGate=function(fn,opt){
    opt=opt||{};
    if(get(KEY)){ fn&&fn(); return; }
    if(fn) queue.push(fn);
    if(open) return; open=true;
    if(!document.getElementById('cps-css')){ var st=document.createElement('style'); st.id='cps-css'; st.textContent=css; document.head.appendChild(st); }
    var bg=document.createElement('div'); bg.id='cps-bg'; document.body.appendChild(bg);
    document.documentElement.style.overflow='hidden';
    ev('student_gate_view',{page:location.pathname});
    step1(opt);
  };
})();
