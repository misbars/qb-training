import re, sys, os
src, dst = sys.argv[1], sys.argv[2]
h = open(src, encoding='utf-8').read()

# 1) طبقة الحفظ: الخادم بدل التخزين المحلي
a = h.index('/* ================= الاستمرارية')
b = h.index('/* ================= التدقيق والصلاحيات')
PERSIST = r"""/* ================= الاستمرارية: الخادم (حفظ على مستوى السجل + كشف التعارض + مزامنة حية) ================= */
const P={mode:'server',msg:'متصل بالخادم',dirty:new Set(),t:null,busy:false,failed:false,base:{},vers:{},seq:0,online:true};
const lsGet=k=>{try{return localStorage.getItem(k)}catch(e){return null}};
const lsSet=(k,v)=>{try{localStorage.setItem(k,v);return true}catch(e){return false}};
async function api(path,opts={}){
  /* الصلاحية تُرسَل بأعلى صفة يملكها المستخدم لا بالصفة المعروضة.
     القائمة صارت موحّدة بلا مبدّل صفة، وnav.js يُنزل S.role إلى 'employee'
     لكل من يملكها — فكانت كتابات مديرة التدريب ورئيس القسم تُرفض في
     الخادم بينما الواجهة تعرض لهم شاشاتهم. S.role للعرض، وهذه للصلاحية. */
  const _pri=['sysadmin','trainmgr','linemgr','trainer','employee'];
  const _me=(typeof ME==='function'?ME():null);
  const _auth=(_me&&_me.roles&&_pri.find(r=>_me.roles.includes(r)))||S.role||'';
  const r=await fetch(path,{credentials:'same-origin',...opts,headers:{'Content-Type':'application/json','X-Role':_auth,...(opts.headers||{})}});
  const j=await r.json().catch(()=>({}));
  if(r.status===401&&!['/api/login','/api/me'].includes(path)&&S.me){S.me=null;S.role=null;closeLayer();draw();toast('انتهت الجلسة','سجّل الدخول من جديد')}
  if(!r.ok)throw Object.assign(new Error(j.error||('HTTP '+r.status)),{status:r.status,body:j});
  return j;
}
async function persistInit(){}
const rowsOf=c=>c==='settings'?[{...DB.settings,id:'settings'}]:DB[c];
const ALLC=()=>[...COLS,'settings'];
function setBase(c,id,obj,ver){(P.base[c]||(P.base[c]={}))[id]=obj?JSON.stringify(obj):null;(P.vers[c]||(P.vers[c]={}))[id]=ver}
async function loadAll(){
  const d=await api('/api/data');
  P.base={};P.vers=d.vers||{};
  for(const c of COLS){DB[c]=d[c]||[];P.base[c]={};for(const r of DB[c])P.base[c][r.id]=JSON.stringify(r)}
  const st=d.settings||{};delete st.id;
  for(const k of Object.keys(DB.settings))delete DB.settings[k];
  Object.assign(DB.settings,clone(SETTINGS_DEFAULT),st);
  P.base.settings={settings:JSON.stringify(st&&Object.keys(st).length?{...st,id:'settings'}:null)};
  P.base.settings.settings=JSON.stringify({...DB.settings,id:'settings'});
  P.seq=d.seq;P.loaded=true;return false;
}
function diffCol(c){
  const ops=[],base=P.base[c]||{},vers=P.vers[c]||{},seen=new Set();
  for(const r of rowsOf(c)){if(!r||!r.id)continue;seen.add(r.id);const s=JSON.stringify(r);if(base[r.id]!==s)ops.push({col:c,id:r.id,base:vers[r.id]||0,data:JSON.parse(s)})}
  for(const id in base){if(base[id]!=null&&!seen.has(id))ops.push({col:c,id,base:vers[id]||0,delete:true})}
  return ops;
}
function applyServerRow(c,id,data,ver,deleted){
  if(c==='settings'){if(data){const st={...data};delete st.id;Object.assign(DB.settings,st)}setBase(c,id,data?{...DB.settings,id:'settings'}:null,ver);return}
  const arr=DB[c];const i=arr.findIndex(r=>r&&r.id===id);
  if(deleted||!data){if(i>=0)arr.splice(i,1);setBase(c,id,null,ver);return}
  if(i>=0)arr[i]=data;else arr.push(data);setBase(c,id,data,ver);
}
function commit(...cols){cols.forEach(c=>P.dirty.add(c));clearTimeout(P.t);P.t=setTimeout(flush,250)}
async function flush(){
  if(!S.me||!P.loaded)return;
  if(P.busy){clearTimeout(P.t);P.t=setTimeout(flush,250);return}
  P.busy=true;P.dirty.clear();
  let reverted=[],sent=0;
  try{
    const all=ALLC().flatMap(diffCol);
    if(!all.length)return;
    sent=all.length;
    /* الخادم يعالج 500 عملية في الطلب الواحد ويُسقط ما زاد بلا خطأ، فكان
       الحذف الجماعي يبدو ناجحًا ثم تعود البقية مع أول إعادة تحميل.
       تُرسَل الآن دفعاتٍ حتى تنتهي. */
    for(let b=0;b<all.length;b+=500){
      const ops=all.slice(b,b+500);
      const r=await api('/api/sync',{method:'POST',body:JSON.stringify({ops})});
      r.results.forEach((x,i)=>{
        const op=ops[i];
        if(x.ok)setBase(op.col,op.id,op.delete?null:op.data,x.ver);
        else{applyServerRow(op.col,op.id,x.data,x.ver,x.deleted||!x.data);if(op.col!=='audit')reverted.push(x)}
      });
    }
    P.failed=false;P.online=true;P.msg='محفوظ في الخادم · '+new Date().toLocaleTimeString('ar-SA-u-nu-latn',{hour:'2-digit',minute:'2-digit'});
  }catch(e){
    /* كانت رسالة المحرّك تُلصق بالنصّ، فيقرأ المستخدم على جوّاله
       «(Failed to fetch)». وهي أشيعُ ما يظهر — كلُّ انقطاعٍ للشبكة —
       ولا تعني له شيئًا. تبقى في الـ console لمن يصلح. */
    console.warn('[dal] flush', e);
    P.failed=true;P.online=false;
    P.msg = (typeof navigator!=='undefined' && navigator.onLine===false)
      ? 'لا اتصال بالإنترنت — عملك محفوظٌ هنا وسيُرسَل حين يعود'
      : 'تعذّر الحفظ في الخادم — سيُعاد المحاولة تلقائيًّا';
    clearTimeout(P.t);P.t=setTimeout(flush,3000);
  }finally{P.busy=false}
  const el=$('#savest');if(el)el.innerHTML=saveStHtml();
  if(reverted.length){
    const c=reverted.find(x=>x.conflict),d=reverted.find(x=>x.denied);
    if(c)toast('تعارض في الحفظ',c.reason+'. عُرضت أحدث نسخة.');
    if(d)toast('رفض الخادم الحفظ',d.reason);
    if(!$('#layer').innerHTML)draw();
  }
}
async function poll(){
  if(!S.me||!P.loaded||P.busy)return;
  try{
    const r=await api('/api/changes?since='+P.seq);
    let n=0;
    for(const x of r.rows){
      const known=(P.vers[x.col]||{})[x.id];
      if(known===x.ver)continue;
      const local=x.col==='settings'?JSON.stringify({...DB.settings,id:'settings'}):JSON.stringify((DB[x.col]||[]).find(o=>o&&o.id===x.id)||null);
      const base=(P.base[x.col]||{})[x.id];
      if(base!==undefined&&base!==null&&local!==base)continue; // تعديل محلي معلّق: يُحسم عند الحفظ
      applyServerRow(x.col,x.id,x.data,x.ver,x.deleted);if(x.col!=='audit')n++;
    }
    P.seq=r.seq;
    if(!P.online){P.online=true;P.failed=false;P.msg='متصل بالخادم';const el=$('#savest');if(el)el.innerHTML=saveStHtml()}
    const ae=document.activeElement,typing=ae&&ae.matches&&ae.matches('input,textarea,select');
    if(n&&!$('#layer').innerHTML&&!typing&&S.view!=='player'&&S.view!=='reader'){const y=window.scrollY;draw();window.scrollTo(0,y)}
  }catch(e){if(P.online){P.online=false;P.msg='انقطع الاتصال بالخادم';const el=$('#savest');if(el)el.innerHTML=saveStHtml()}}
}
const saveStHtml=()=>`<i class="${P.failed||!P.online?'b':''}"></i>${esc(P.msg)}`;
const saveAll=()=>{commit('settings',...COLS)};

"""
h = h[:a] + PERSIST + h[b:]

# 2) الدخول الحقيقي + الخروج + الإقلاع
OVR = r"""
/* ================= الدخول الحقيقي (خادم) ================= */
function loginView(){
  if(S.booting)return `<div class="lg-boot"><div class="d"><i></i><i></i><i></i></div><div>جارٍ الاتصال بالخادم…</div></div>`;
  const trainer=S.portal==='trainer';
  let hij='';
  try{hij=new Intl.DateTimeFormat('ar-SA-u-ca-islamic-umalqura-nu-latn',{weekday:'long',day:'numeric',month:'long',year:'numeric'}).format(new Date())}catch(e){}
  return `<div class="login lg2">
 <div class="lg-bg">
  <span class="lg-aur a"></span><span class="lg-aur b"></span>
  <span class="lg-mesh"></span>
  <span class="lg-rose two"></span>
  <span class="lg-grain"></span><span class="lg-band"></span>
 </div>
 <main class="lg-wrap">
  <header class="lg-head">
   <div class="lg-logo">
    <img src="/dal.svg?v=2" alt="شعار منصة دال">
    <h1 class="dal-w"><b>منصة دال</b> <span>تعلّم مستمر</span></h1>
   </div>
   ${hij?`<span class="lg-date"><i></i>${esc(hij)}</span>`:''}
  </header>

  <form class="lg-card" id="lg_form" novalidate>
   <div class="field"><label for="lg_email">البريد الرسمي</label><input class="inp" id="lg_email" type="email" dir="ltr" inputmode="email" autocapitalize="none" autocorrect="off" spellcheck="false" enterkeyhint="next" placeholder="name@qb.org.sa" autocomplete="username"></div>
   <div class="field"><label for="lg_pw">كلمة المرور</label><div class="pw-wrap"><input class="inp" id="lg_pw" type="password" dir="ltr" enterkeyhint="go" autocomplete="current-password"><button type="button" class="pw-eye" data-act="pw-eye" aria-label="إظهار كلمة المرور" aria-pressed="false">${ico('eye')}<svg class="i eye-off" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 3l18 18"/><path d="M10.6 5.2A9.6 9.6 0 0 1 12 5c5 0 9 4.5 10 7-.4 1-1.5 2.6-3.1 4M6.1 6.3C4 7.8 2.4 9.9 2 12c1 2.5 5 7 10 7 1.7 0 3.2-.5 4.5-1.2"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/></svg></button></div></div>
   <p class="lg-err" id="lg_err" role="alert"></p>
   <button class="lg-go" type="submit" id="lg_btn"><span class="t">تسجيل الدخول</span><svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12H5"/><path d="m11 18-6-6 6-6"/></svg></button>
   <button type="button" class="lg-help" data-act="lg-help">نسيت كلمة المرور؟</button>
   <p class="lg-hint">الموظفون والمدربون يدخلون من هنا بالبريد الرسمي نفسه.</p>
  </form>

  <footer class="lg-foot"><b>الجمعية الخيرية لتحفيظ القرآن الكريم ببريدة</b>إدارة التطوير والتدريب · جميع الحقوق محفوظة ${new Date().getFullYear()}<span class="sig">Powered by Abdulrahman Alomar</span></footer>
 </main></div>`;
}
Object.assign(ACT,{
  async 'login-email'(){
    const em=fieldVal('lg_email').toLowerCase(),pw=($('#lg_pw')||{}).value||'',err=$('#lg_err'),btn=$('#lg_btn');
    if(!btn||btn.disabled)return;
    const fail=m=>{
      err.textContent=m;err.classList.remove('on');err.offsetWidth;err.classList.add('on');
      const f=!pw?$('#lg_pw'):$('#lg_email');
      if(f){f.classList.add('bad');setTimeout(()=>f.classList.remove('bad'),1400);f.focus()}
    };
    err.classList.remove('on');
    if(!emailOk(em)){fail('أدخل بريدًا صالحًا');return}
    if(!pw){fail('أدخل كلمة المرور');return}
    const lab=btn.querySelector('.t')||btn;const lab0=lab.textContent;btn.disabled=true;lab.textContent='جارٍ التحقق…';
    try{
      const r=await api('/api/login',{method:'POST',body:JSON.stringify({email:em,password:pw})});
      if(S.portal==='trainer'&&!r.user.roles.includes('trainer')){await api('/api/logout');fail('هذه البوابة للمدربين فقط');btn.disabled=false;lab.textContent=lab0;return}
      S.role=ROLE_PRI.find(x=>r.user.roles.includes(x));
      S.mustChange=!!r.mustChange;await loadAll();
      const lg=document.querySelector('.lg2');
      if(lg&&!matchMedia('(prefers-reduced-motion: reduce)').matches){lg.classList.add('out');await new Promise(r2=>setTimeout(r2,240))}
      doLogin(r.user.id);if(S.mustChange)askPwChange(true);
    // شاشة الدخول أول ما يُرى، فلا يصحّ أن يقف من انقطعت شبكته أمام
    // «Failed to fetch» ولا يدري أهو أخطأ كلمته أم الشبكة.
    }catch(e){fail(errMsg(e,'تعذّر الاتصال بالخادم — تحقّق من اتصالك ثم أعد المحاولة'));btn.disabled=false;lab.textContent=lab0}
  },
  'pw-eye'(t){
    const w=t.closest('.pw-wrap'),i=w.querySelector('input'),on=i.type==='password';
    i.type=on?'text':'password';w.classList.toggle('show',on);
    t.setAttribute('aria-pressed',on?'true':'false');
    t.setAttribute('aria-label',on?'إخفاء كلمة المرور':'إظهار كلمة المرور');
    i.focus();try{i.setSelectionRange(i.value.length,i.value.length)}catch(e){}
  },
  // لا يُرسل هذا الزرّ طلبًا، فلا يَعِد بإرساله. وكان دليل الأسئلة
  // يقول إن الضغط يُوصل الطلب إلى إدارة التدريب — ولا يصل، وإدارة
  // التدريب لا تملك user.write أصلًا فلا تستطيع إصدار كلمة مرور.
  'lg-help'(){toast('كلمة المرور يصدرها مسؤول النظام','راسله على admin@qb.org.sa من بريدك الرسمي — هذا الزرّ لا يرسل طلبًا نيابةً عنك')},
  login(){},
  async logout(){audit('logout','session','');detachPlayer();await flush();try{await api('/api/logout')}catch(e){}S.me=null;S.role=null;P.loaded=false;COLS.forEach(c=>DB[c]=[]);draw()},
});
document.addEventListener('submit',e=>{if(e.target&&e.target.id==='lg_form'){e.preventDefault();ACT['login-email']()}});
"""+"".join(open(os.path.join(os.path.dirname(__file__),n),encoding="utf-8").read()+"\n" for n in ("client-extra.js","reports.js","employee.js","guides.js","quran.js","tracks.js","nav.js","navpill.js","admplus.js","tour.js","mine.js","selfcard.js","design.js"))+r"""
"""
boot_a = h.index('(async function boot(){')
boot_b = h.index('})();', boot_a) + len('})();')
BOOT = r"""(async function boot(){
  if(location.hash==='#trainers'){S.portal='trainer';S.gate='login'}
  if(location.hash==='#login')S.gate='login';
  S.booting=true;draw();
  try{const m=await api('/api/me');S.role=m.role;S.mustChange=!!m.mustChange;await loadAll();S.booting=false;doLogin(m.user.id);if(S.mustChange)askPwChange(true)}
  catch(e){S.booting=false;draw()}
  setInterval(poll,3000);
  window.addEventListener('beforeunload',()=>{if(ALLC().some(c=>diffCol(c).length))flush()});
})();"""
h = h[:boot_a] + OVR + BOOT + h[boot_b:]
h = h.replace(' (Copy)</title>', '</title>')
# 3) نصوص وأزرار تتوافق مع الخادم الحقيقي
REPL = [
 ("${P.mode==='db'?'قاعدة بيانات مشتركة':'تخزين محلي في هذا المتصفح'}", "${P.mode!=='local'?'قاعدة بيانات الخادم (مشتركة)':'تخزين محلي في هذا المتصفح'}"),
 ("${P.mode!=='db'?'<div class=\"note warn\"", "${P.mode==='local'?'<div class=\"note warn\""),
 ("قاعدة بيانات المنصة المشتركة عند توفرها لحسابك، وإلا التخزين المحلي للمتصفح. الحالة تظهر أسفل الشاشة.", "قاعدة بيانات الخادم المشتركة. حالة الحفظ تظهر أسفل القائمة الجانبية."),
 ("الدخول بالبريد فقط (لا كلمة مرور، انظر حدود الأمان أدناه).", "الدخول بالبريد وكلمة المرور. يصدر مسؤول النظام كلمة مرور مؤقتة لكل حساب جديد."),
 ("<td>تُطبَّق داخل الواجهة؛ الدخول بالبريد دون كلمة مرور</td><td>ربط Microsoft Entra ID وطبقة خادم (API) تتحقق من الدور في كل طلب.</td>", "<td>الخادم يتحقق من الدور في كل طلب؛ الدخول بالبريد وكلمة المرور</td><td>ربط Microsoft Entra ID للدخول الموحّد (اختياري).</td>"),
 ('<button class="btn ghost sm" data-act="edituser" data-id="${u.id}">تحرير</button>', '<button class="btn ghost sm" data-act="pw-reset" data-id="${u.id}">كلمة المرور</button> <button class="btn ghost sm" data-act="edituser" data-id="${u.id}">تحرير</button>'),
]

# 4) مزامنة مدة فيديو يوتيوب: تُحفظ في الدورة لمدير التدريب فقط، وللموظف في تقدّمه
_a="les.dur=d;PL.p.dur=d;commit('libs');commit('progress');"
assert _a in h; h=h.replace(_a,"PL.p.dur=d;commit('progress');if(S.role==='trainmgr'){les.dur=d;commit('libs')}")

# 5) فحص التضمين يحدّث مدة درس يوتيوب الفعلية (لمدير التدريب)
_b="events:{onReady:()=>{if(!settled){settled=true;clearTimeout(to);fin(true)}}"
assert _b in h
h=h.replace(_b,"events:{onReady:ev=>{if(!settled){settled=true;clearTimeout(to);const sync=()=>{try{const d=Math.ceil(ev.target.getDuration()||0);if(d>0&&Math.abs(d-les.dur)>1){const old=les.dur;les.dur=d;commit('libs');audit('lesson.dur.sync','lesson',les.id,'المدة من '+old+' إلى '+d+' ث وفق فحص التضمين');toast('حُدّثت مدة الدرس','وفق يوتيوب: '+mmss(d));return true}}catch(e){}return false};if(!sync()){try{ev.target.mute();ev.target.playVideo()}catch(e){}let k=0;const iv=setInterval(()=>{if(sync()||++k>16){clearInterval(iv);try{ev.target.stopVideo()}catch(e){}fin(true)}},500);return}fin(true)}}")
h=h.replace("const fin=(ok,msg,code)=>{try{box.remove()}catch(e){}","const fin=(ok,msg,code)=>{if(box._done)return;box._done=1;try{box.remove()}catch(e){}",1)

# 6) قاعدة الساعات المعتمدة للدورات المسجلة (معتمدة 2026-11-09)
_c='<label>الساعات المعتمدة عند الإتمام</label><input class="inp" type="number" min="0" step="0.5" data-num data-ed="creditHours" value="${e.creditHours}"></div>'
assert _c in h
h=h.replace(_c,'<label>الساعات المعتمدة عند الإتمام</label><input class="inp" type="number" min="0" step="0.5" data-num data-ed="creditHours" value="${e.creditHours}"><span class="ins">القاعدة المعتمدة: المدة الفعلية للدورة مقرّبة لأقرب نصف ساعة للأسفل، ولا تُحتسب إلا بعد اجتياز الاختبار النهائي.</span></div>')

# 7) تنبيه واضح: المشاهدة تُحتسب داخل المنصة فقط
_d="function ytPrivacyNote(){return `"
assert _d in h
h=h.replace(_d,"function ytPrivacyNote(){return `<div class=\"note warn\" style=\"margin-top:10px\"><b>شاهد الفيديو هنا داخل المنصة.</b> لا تُحتسب إلا المشاهدة في هذه الصفحة. الضغط على شعار يوتيوب أو عنوان الفيديو يفتحه في موقع يوتيوب، وما تشاهده هناك لا يُضاف لتقدّمك.</div>",1)

# 8) خطُّ الهوية: itf Huwiya Display في كل الواجهة، ووزنٌ أثقل للعناوين
#    الكبيرة والأرقام البارزة. حلّ محلّ خط ثمانية الذي كان يُشحن
#    base64 في app-fonts.js (١.٣ م.ب) — وأوزانُ الهوية السبعة مجتمعةً
#    ٢٢٥ ك.ب تُحمَّل عند الحاجة من /font.
_css='td.num,th.num{display:table-cell;text-align:right}'
assert _css in h
h=h.replace(_css,_css+"""
/* ===== خط الهوية ===== */
:root{--font:"Huwiya","IBM Plex Sans Arabic",system-ui,-apple-system,"Segoe UI",Tahoma,sans-serif;--display:"Huwiya","IBM Plex Sans Arabic",system-ui,sans-serif}
body{font-feature-settings:"kern" 1}
.page-h h1,.hero h1,.login-art h1,.login-box h2,.login-art .brand-l b,.m-h h3,.kpi .v,.kpi-c .v,.ring b,.stats-row b{font-family:var(--display);font-weight:800;letter-spacing:0}
.page-h h1{font-size:30px}.hero h1{font-size:30px}
""",1)

# 9) توازن الخطوط (مراجعة الطباعة): الأرقام والوحدات والاتجاه والالتفاف والأحجام
R9=[
 # بطاقات كيركباتريك في لوحة التحكم: فصل العنوان عن القيمة، وحدة بخط عادي، رقم بخط العرض
 ("['1','رد الفعل',K.sat,k=>num(k.v,0)+'%'],['2','التعلّم',K.learn,k=>(k.v>=0?'+':'')+num(k.v,1)+' نقطة'],['3','السلوك',K.apply,k=>num(k.v,0)+'% تطبيق جيد'],['4','النتائج',null,null]",
  "['1','رد الفعل',K.sat,k=>'<bdi class=\"num\">'+num(k.v,0)+'%</bdi>'],['2','التعلّم',K.learn,k=>'<bdi class=\"num\">'+(k.v>=0?'+':'')+num(k.v,1)+'</bdi> <small class=\"unit\">نقطة</small>'],['3','السلوك',K.apply,k=>'<bdi class=\"num\">'+num(k.v,0)+'%</bdi> <small class=\"unit\">تطبيق جيد</small>'],['4','النتائج',null,null]"),
 ("<b style=\"color:var(--navy);font-weight:600\">${t}</b><div style=\"font-size:${ok?22:15}px;font-weight:600;color:${ok?'var(--teal)':'var(--ink-3)'};margin:6px 0\" class=\"num\">${ok?(n==='4'?l4+' مؤشر مرتبط':f(k)):'بيانات غير كافية'}</div>",
  "<b style=\"display:block;color:var(--navy);font-weight:700\">${t}</b><div class=\"kv-val\" style=\"font-size:${ok?26:15}px;font-weight:700;font-family:${ok?'var(--display)':'var(--font)'};color:${ok?'var(--navy)':'var(--ink-3)'};margin:6px 0\">${ok?(n==='4'?'<bdi class=\"num\">'+l4+'</bdi> <small class=\"unit\">مؤشر مرتبط</small>':f(k)):'بيانات غير كافية'}</div>"),
 # بطاقات مستويات الأثر: نفس أسلوب المؤشرات
 ("${ok?`<span class=\"num\" style=\"font-size:28px;font-weight:600;color:var(--teal)\">${val}</span>`:insufficient('')}",
  "${ok?`<span class=\"kv-val\" style=\"font-size:30px;font-weight:700;font-family:var(--display);color:var(--navy)\">${val}</span>`:insufficient('')}"),
 ("num(avg(s1.map(surveyPct)),0)+'%',`${N(s1.length)} استبيانًا", "'<bdi class=\"num\">'+num(avg(s1.map(surveyPct)),0)+'%</bdi>',`${N(s1.length)} استبيانًا"),
 ("(avg(pairs.map(p=>p.gain))>=0?'+':'')+num(avg(pairs.map(p=>p.gain)),1)+' نقطة',", "'<bdi class=\"num\">'+(avg(pairs.map(p=>p.gain))>=0?'+':'')+num(avg(pairs.map(p=>p.gain)),1)+'</bdi> <small class=\"unit\">نقطة</small>',"),
 ("num(l3.avg,1)+' / 5',", "'<bdi class=\"num\">'+num(l3.avg,1)+'</bdi> <small class=\"unit\">من 5</small>',"),
 ("N(links.length)+' مؤشر',", "'<bdi class=\"num\">'+N(links.length)+'</bdi> <small class=\"unit\">مؤشر</small>',"),
 # صيغة قيم المؤشرات: الوحدة خارج اتجاه الرقم
 ("const kpiFmt=k=>k.unit==='%'?num(k.v,0)+'%':k.unit==='ر.س'?num(k.v,0)+' <small>ر.س</small>':k.unit==='نقطة'?(k.v>=0?'+':'')+num(k.v,1)+' <small>نقطة</small>':num(k.v,1)+' <small>'+k.unit+'</small>';",
  "const kpiFmt=k=>k.unit==='%'?'<bdi class=\"num\">'+num(k.v,0)+'%</bdi>':k.unit==='ر.س'?'<bdi class=\"num\">'+num(k.v,0)+'</bdi> <small class=\"unit\">ر.س</small>':k.unit==='نقطة'?'<bdi class=\"num\">'+(k.v>=0?'+':'')+num(k.v,1)+'</bdi> <small class=\"unit\">نقطة</small>':'<bdi class=\"num\">'+num(k.v,1)+'</bdi> <small class=\"unit\">'+k.unit+'</small>';"),
 ("<span class=\"v num\">${kpiFmt(k)}</span>", "<span class=\"v\">${kpiFmt(k)}</span>"),
 # جدول التحسن والاختبار والحجم
 ("<td><b class=\"num\">${r.gain>=0?'+':''}${num(r.gain,1)}</b> نقطة</td>", "<td style=\"white-space:nowrap\"><bdi class=\"num\"><b>${r.gain>=0?'+':''}${num(r.gain,1)}</b></bdi> نقطة</td>"),
 ("`<b class=\"num\">${r.best}%</b> <span class=\"small muted\">(${r.att} محاولة)</span>`", "`<span style=\"white-space:nowrap\"><b class=\"num\">${r.best}%</b> <span class=\"small muted\">(${r.att} ${r.att===1?'محاولة':r.att===2?'محاولتان':'محاولات'})</span></span>`"),
 ("<dd class=\"num\">${num(tot/1024,1)} ك.بايت</dd>", "<dd><bdi class=\"num\">${num(tot/1024,1)}</bdi> ك.بايت</dd>"),
]
for a_,b_ in R9:
    assert a_ in h, 'R9 missing: '+a_[:70]
    h=h.replace(a_,b_)
_css9='/* ===== خط الهوية ===== */'
h=h.replace(_css9,_css9+"""
.kpi .v small,.kpi-c .v small,.kv-val small,.v .unit,.kv-val .unit{font-family:var(--font);font-weight:500;font-size:.48em;color:var(--ink-3);margin-inline-start:4px;letter-spacing:0}
.kpi .v small{font-size:.5em}
.tag,.pill,.rec,.badge{white-space:nowrap;line-height:1.5}
td .tag{margin-inline-start:6px}td .tag:first-child{margin-inline-start:0}
td b{font-weight:600}
.tbl-wrap td:first-child{min-width:170px}
td.small.num,td .small.num{white-space:nowrap}
.nav-h,.switch-l,.save-st{font-size:12.5px}
.ring span{font-size:12px;line-height:1.3;display:block;max-width:84px;margin-inline:auto}
.chart text{font-size:13px}
.mini{font-size:12px}
.tabs{position:relative}.tabs button{position:relative;z-index:1}.tabs button.on{border-bottom-color:transparent}.tabs>.ui-pill{height:3px;background:var(--teal);border-radius:3px 3px 0 0}.tabs{scrollbar-width:thin;-webkit-mask-image:linear-gradient(to left,#000 92%,transparent);mask-image:linear-gradient(to left,#000 92%,transparent)}
@media(max-width:900px){.tbl-wrap table{min-width:680px}.tbl-wrap td{min-width:110px}.tabs button{padding:10px 12px;font-size:14px}.ring{width:104px;height:104px}.ring div{width:82px;height:82px}.ring b{font-size:22px}}
""",1)

# 10) أرقام لاتينية موحّدة في تبويبات مستويات الأثر
for _a,_b in (("'١ · ","'1 · "),("'٢ · ","'2 · "),("'٣ · ","'3 · "),("'٤ · ","'4 · ")):
    h=h.replace(_a,_b)

# 11) شاشة الموظف المبسّطة
R11=[
 ("class=\"${S.view===k||(k==='library'&&S.view==='player')?'on':''}\" ${S.view===k?'aria-current=\"page\"':''}","class=\"${navOn(k)?'on':''}\" ${navOn(k)?'aria-current=\"page\"':''}"),
 ("  if((f.desc||'').trim().length<10)e.push('الوصف المختصر مطلوب (10 أحرف على الأقل)');\n  if((f.skills||'').trim().length<5)e.push('اذكر المهارات أو المعارف المكتسبة');\n",""),
 ("${a&&a.mgr!=null?`<div class=\"small\" style=\"color:var(--teal)\">تقييم رئيسك:","${a&&a.mgr!=null&&a.self!=null?`<div class=\"small\" style=\"color:var(--teal)\">تقييم رئيسك:"),
 ("'<div class=\"small muted\">لم يقيّمك رئيسك بعد</div>'}","(a&&a.mgr!=null?'<div class=\"small muted\">يظهر تقييم رئيسك بعد ما تحفظ تقييمك</div>':'<div class=\"small muted\">لم يقيّمك رئيسك بعد</div>')}"),
 ("  </header><main class=\"content\" id=\"view\">","  </header>${empTabsHtml()}<main class=\"content\" id=\"view\">"),
 ("<button class=\"hamb\" data-act=\"navopen\" aria-label=\"القائمة\">","<button class=\"icon-btn side-toggle\" data-act=\"sidetoggle\" aria-label=\"طيّ القائمة الجانبية\" title=\"طيّ القائمة الجانبية\">${ico('menu')}</button><button class=\"hamb\" data-act=\"navopen\" aria-label=\"القائمة\">"),
 ('<div class="note warn" style="margin-bottom:14px">تنبيه: الصلاحيات هنا تُطبَّق داخل الواجهة فقط. لا يوجد خادم مصادقة؛ فالفصل الأمني الحقيقي بين الأدوار يتطلب ربطًا بـ Microsoft Entra ID وطبقة خادم.</div>','<div class="note" style="margin-bottom:14px">الصلاحيات تُطبَّق على الخادم: كل حساب يرى وينفّذ ما تسمح به صفته فقط. لإصدار كلمة مرور مؤقتة لأي مستخدم استخدم زر «كلمة المرور».</div>'),
 ("'extreq','visits','retakes','files'];","'extreq','visits','retakes','files','tracks','trackprog'];"),
 ('وصف مختصر *</label>','وصف مختصر <span class="muted">(اختياري)</span></label>'),
 ('المهارات أو المعارف المكتسبة *</label>','المهارات المكتسبة <span class="muted">(اختياري)</span></label>'),
 ("قيّم مستواك الحالي بصدق في كل كفاية. تقييمك الذاتي يُقارَن بتقييم رئيسك المباشر، والفجوة تحدد احتياجك التدريبي.","اختر مستواك الحالي في كل مهارة بصدق. نقارنه بتقييم رئيسك، ومنه نقترح لك الدورات المناسبة."),
 ("  }else if(status==='pending_lm'&&u.managerId){\n","  }else if(status==='pending_lm'&&u.managerId){\n    notify(userId,`استلمنا طلبك: ${c.title}`,'ننتظر موافقة رئيسك',`<p>وصل طلب تسجيلك في دورة <b>${esc(c.title)}</b> إلى <b>${esc((U(u.managerId)||{}).name||'رئيسك')}</b>. بيوصلك إشعار أول ما يعتمده.</p>`,'عرض دوراتي','my-learning');\n"),

 (".pattern{position:absolute;inset:0;opacity:.13;background-image:url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='72' height='72' viewBox='0 0 60 60' fill='none' stroke='%239DDAE5' stroke-width='1'%3E%3Crect x='10' y='10' width='40' height='40'/%3E%3Cpath d='M30 1.7L58.3 30 30 58.3 1.7 30z'/%3E%3Ccircle cx='30' cy='30' r='9'/%3E%3Ccircle cx='30' cy='30' r='3'/%3E%3C/svg%3E\");}",
  ".pattern{position:absolute;inset:0;opacity:.13;background-image:url(\"/brand-pattern.svg\");background-size:142px}"),
 (".side .pattern{opacity:.07;background-size:72px;", ".side .pattern{opacity:.1;background-size:132px;"),
 (".opp .top-s .pattern{opacity:.18;background-size:56px}", ".opp .top-s .pattern{opacity:.2;background-size:104px}"),
]
for a_,b_ in R11:
    assert a_ in h, 'R11 missing: '+a_[:80]
    h=h.replace(a_,b_,1)
h=h.replace("${pg('تقييم كفاياتي',","${pg('تقييم مهاراتي',")

# ===== الشهادة: تصميم على دليل الهوية =====
import re as _re
_cert_old = _re.search(r"^  mask\(`\$\{mHead\('شهادة إتمام تدريبي'\)\}.*$", h, _re.M)
assert _cert_old, 'cert line not found'
_CERT = r"""  const line=[`بواقع <b style="color:var(--navy);font-weight:600">${num(x.hours)} ساعات تدريبية</b>`,
              `بتاريخ <b style="color:var(--navy);font-weight:600">${fmt(x.date)}</b>`]
             .concat(t?[`بإشراف <b style="color:var(--navy);font-weight:600">${esc(t.name)}</b>`]:[]).join('<span style="color:var(--sand);margin:0 9px">◆</span>');
  mask(`${mHead('شهادة إتمام تدريبي')}<div class="m-b" style="background:var(--sand)">
   <div id="certbox" style="width:100%;max-width:780px;margin:0 auto;aspect-ratio:297/210;display:flex;flex-direction:column;background:var(--paper);border:1px solid var(--sand);border-radius:12px;overflow:hidden">
    <div style="height:13px;flex:none;background:var(--navy);background-image:url('/brand-pattern.svg');background-size:48px"></div>
    <div style="position:relative;flex:1;min-height:0;overflow:hidden;padding:20px 38px 18px;display:flex;flex-direction:column">
     <div style="position:absolute;inset:0;background-image:url('/brand-pattern.svg');background-size:180px;opacity:.05"></div>
     <div style="position:absolute;top:18px;inset-inline-start:30px;text-align:center">
      <div id="certqr" style="width:54px;height:54px"></div>
      <div class="num" style="font-size:8.5px;color:var(--ink-3);letter-spacing:.03em;margin-top:4px;line-height:1.2">${esc(x.cert)}</div>
     </div>
     <div style="position:relative;flex:1;min-height:0;display:flex;flex-direction:column;text-align:center">
      <img src="${LOGO}" alt="" style="height:58px;width:auto;align-self:center;flex:none">
      <div style="margin-top:6px;font-size:13px;color:var(--ink-2);flex:none">الجمعية الخيرية لتحفيظ القرآن الكريم ببريدة</div>
      <div style="font-size:14.5px;font-weight:600;color:var(--navy);margin-top:12px;flex:none">شهادة إتمام تدريبي</div>
      <div style="display:flex;align-items:center;gap:9px;margin:9px auto 0;max-width:360px;width:100%;flex:none">
       <i style="flex:1;height:1px;background:var(--sand)"></i>
       <i style="width:6px;height:6px;background:var(--teal);transform:rotate(45deg)"></i>
       <i style="flex:1;height:1px;background:var(--sand)"></i>
      </div>
      <div style="flex:1;min-height:0;display:flex;flex-direction:column;justify-content:center;padding:6px 0">
       <div style="font-size:14px;color:var(--teal)">تشهد الجمعية بأن</div>
       <div style="font-size:42px;font-weight:600;color:var(--navy);margin:10px 0;line-height:1.3">${esc(u.name)}</div>
       <div style="font-size:14px;color:var(--ink-2)">قد أتمّ بنجاح متطلبات</div>
       <div style="font-size:27px;font-weight:600;color:var(--teal);margin:9px 0 16px;line-height:1.45">${esc(titleOf(x.kind,x.refId))}</div>
       <div style="font-size:13.5px;color:var(--ink-2);line-height:2">${line}</div>
      </div>
      <div style="flex:none;display:flex;justify-content:space-between;align-items:flex-end;gap:30px">
       ${['مدير التدريب','ختم الجمعية'].map(l=>`<div style="width:170px"><i style="display:block;height:1px;background:var(--navy);opacity:.28;margin-bottom:7px"></i><span style="font-size:11px;color:var(--ink-3)">${l}</span></div>`).join('')}
      </div>
     </div>
     ${x.demo?`<div style="position:absolute;top:22px;inset-inline-end:30px;font-size:10px;color:#7A5410;background:#FBEFD9;border-radius:99px;padding:3px 11px">شهادة تجريبية</div>`:''}
    </div>
    <div style="height:13px;flex:none;background:var(--navy);background-image:url('/brand-pattern.svg');background-size:48px"></div>
   </div></div>
   <div class="m-f"><button class="btn sec" data-act="close">إغلاق</button><button class="btn" data-act="cert-pdf" data-id="${x.id}">تنزيل PDF</button></div>`,'wide');
  certQr(x.id);"""
h = h[:_cert_old.start()] + _CERT + h[_cert_old.end():]
_qa = "pdfjs:'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js'"
assert _qa in h, 'CDN list not found'
h = h.replace(_qa, "qr:'https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js'," + _qa, 1)

h=h.replace('/* ===== خط الهوية ===== */','/* ===== خط الهوية ===== */'+"""
/* ===== شاشة الموظف ===== */
/* زرّ «⋯» بابُ أفعال المستخدم كلها — ومنها إصدار كلمة المرور. وكان
   ارتفاعه دون 32px، وهو ما لا يصيبه الإبهام على الجوّال. */
.urow-b{padding:5px 10px;line-height:1;min-width:34px;min-height:34px;display:inline-flex;align-items:center;justify-content:center}
@media(max-width:760px){.urow-b{min-width:40px;min-height:40px;font-size:17px}}
.adm-bar{display:flex;gap:10px;flex-wrap:wrap;align-items:center;margin:14px 0 2px}.adm-bar .inp{width:auto;min-width:140px}.adm-search{position:relative;flex:1;min-width:230px}.adm-search .inp{width:100%}.urow-menu{position:absolute;inset-inline-end:0;top:calc(100% - 4px);z-index:40;background:#fff;border:1px solid var(--line);border-radius:10px;box-shadow:0 12px 30px rgba(7,44,73,.16);padding:5px;display:flex;flex-direction:column;min-width:190px;text-align:start}.urow-menu button{padding:9px 12px;border-radius:7px;font-size:13.5px;color:var(--navy);text-align:start;white-space:nowrap}.urow-menu button:hover{background:var(--sand-2)}@media(max-width:700px){.adm-bar .inp,.adm-search{width:100%;flex:1 1 100%}}.ui-pill{position:absolute;left:0;top:0;pointer-events:none;z-index:0;transition:transform .34s cubic-bezier(.4,0,.2,1),height .34s cubic-bezier(.4,0,.2,1),width .34s cubic-bezier(.4,0,.2,1)}.nav>.ui-pill{border-radius:10px;background:rgba(157,218,229,.16)}.nav>.ui-pill:before{content:"";position:absolute;inset-inline-start:-12px;top:10px;bottom:10px;width:4px;background:var(--sky);border-radius:4px}.nav button{z-index:1}.nav button.on{background:transparent}.nav button.on:before{display:none}@media(prefers-reduced-motion:reduce){.ui-pill{transition:none}}@property --p{syntax:"<number>";inherits:false;initial-value:0}@keyframes inUp{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:none}}.in-up{animation:inUp .4s cubic-bezier(.22,.8,.3,1) both;animation-delay:var(--d,0ms)}.ring{transition:--p .9s cubic-bezier(.22,.8,.3,1) .15s}.side-toggle{display:none}@media(min-width:901px){.app{grid-template-columns:var(--sidew,268px) 1fr;transition:grid-template-columns .3s cubic-bezier(.4,0,.2,1)}.side-toggle{display:grid}html.side-off{--sidew:76px}html.side-off .brand{padding:22px 0 16px;justify-content:center}html.side-off .brand img{height:40px}html.side-off .brand div,html.side-off .nav-h,html.side-off .nav button span,html.side-off .save-st,html.side-off .switch-l,html.side-off .switch{display:none}html.side-off .nav{padding:8px 14px}html.side-off .nav button{justify-content:center;padding:11px 0}html.side-off .nav .badge{position:absolute;top:5px;inset-inline-end:7px;min-width:8px;width:8px;height:8px;padding:0;border-radius:50%;font-size:0;overflow:hidden}html.side-off .nav>.ui-pill:before{display:none}html.side-off .side-foot{padding:10px 14px}html.side-off .ev-btn{font-size:0;gap:0;padding:11px 0}}@media(prefers-reduced-motion:reduce){.in-up{animation:none}.app,.ring,.pbar i{transition:none}}.emp-tabs{display:none}
@media(max-width:900px){.emp-tabs{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));background:var(--navy);padding:0 8px;position:sticky;top:0;z-index:20}.emp-tabs button{min-height:46px;color:#CFE0EA;font-size:14.5px;font-weight:500;border-bottom:3px solid transparent}.emp-tabs button.on{color:#fff;font-weight:700;border-bottom-color:transparent}.emp-tabs button{position:relative;z-index:1}.emp-tabs .badge{display:inline-grid;margin-inline-start:5px;vertical-align:middle;min-width:20px;height:20px;border-radius:10px;font-size:11.5px}.emp-tabs>.ui-pill{height:3px;background:var(--sky);border-radius:3px 3px 0 0}}
.emp-sub{display:flex;gap:6px;flex-wrap:wrap;margin:-6px 0 18px}
.emp-sub button{min-height:40px;padding:0 16px;border-radius:99px;border:1.5px solid var(--line);background:#fff;color:var(--ink-2);font-weight:500;font-size:14px}
.emp-sub button.on{background:transparent;border-color:transparent;color:#fff;font-weight:600}.emp-sub{position:relative}.emp-sub button{position:relative;z-index:1}.emp-sub>.ui-pill{border-radius:99px;background:var(--navy)}
.eh-hero{position:relative;overflow:hidden;border-radius:28px;margin-bottom:18px;padding:28px 30px 26px;
 background:linear-gradient(170deg,#0C3A5E,#072C49);color:#fff;box-shadow:0 14px 38px rgba(7,44,73,.22)}
.eh-pat{opacity:.07;background-size:72px;-webkit-mask-image:linear-gradient(90deg,#000,transparent 72%);mask-image:linear-gradient(90deg,#000,transparent 72%)}
.eh-glow{position:absolute;inset-inline-start:-80px;top:-120px;width:420px;height:420px;border-radius:50%;pointer-events:none;
 background:radial-gradient(circle,rgba(222,164,112,.26),rgba(222,164,112,0) 68%)}
.eh-orn{position:absolute;inset-inline-end:-54px;bottom:-66px;width:290px;pointer-events:none;opacity:.14;
 filter:brightness(0) invert(1)}
.eh-in{position:relative;display:flex;align-items:center;justify-content:space-between;gap:28px;flex-wrap:wrap;max-width:940px;margin-inline:auto}
.eh-txt{flex:1 1 300px;min-width:240px;max-width:620px}
.eh-day{display:block;font-size:12.5px;color:var(--sky);opacity:.85;margin-bottom:8px}
.eh-hero h1{font-family:var(--display);font-size:38px;line-height:1.25;color:#fff;margin:0}
.eh-hero p{font-size:15.5px;line-height:1.95;color:#C9DEEA;margin-top:6px;max-width:46ch}
.eh-stats{display:flex;flex-wrap:wrap;margin-top:16px}
.eh-stats span{display:flex;align-items:baseline;gap:6px;font-size:13px;color:#A8C6D8;padding:0 16px;
 border-inline-start:1px solid rgba(157,218,229,.22)}
.eh-stats span:first-child{padding-inline-start:0;border:0}
.eh-stats b{font-size:19px;font-weight:700;color:var(--gold)}
.eh-num{flex:0 0 auto;display:flex;flex-direction:column;align-items:center;gap:9px;text-align:center}
.eh-ring{position:relative;width:148px;height:148px;display:grid;place-items:center}
.eh-num svg{position:absolute;inset:0;width:100%;height:100%;transform:rotate(-90deg)}
.eh-trk{fill:none;stroke:rgba(157,218,229,.16);stroke-width:6}
.eh-arc{fill:none;stroke:var(--gold);stroke-width:6;stroke-linecap:round;
 transition:stroke-dashoffset 1.1s cubic-bezier(.22,1,.36,1)}
.eh-num b{font-size:46px;font-weight:700;color:var(--gold);line-height:1;font-family:var(--display)}
.eh-num>span{font-size:12.5px;color:#A8C6D8;white-space:nowrap}
.eh-ring b{position:relative}
.eh-steps{position:relative;list-style:none;display:flex;flex-wrap:wrap;gap:10px 26px;margin-top:16px;padding:0}
.eh-steps li{display:flex;align-items:flex-start;gap:9px;max-width:200px}
.eh-steps b{flex:0 0 auto;width:23px;height:23px;display:grid;place-items:center;border-radius:50%;
 background:rgba(222,164,112,.18);color:var(--gold);font-size:12.5px;font-weight:700}
.eh-steps span{font-size:11.5px;line-height:1.7;color:#8FAFC4}
.eh-steps em{display:block;font-style:normal;font-size:13.5px;font-weight:700;color:#fff}
.eh-seal{flex:0 0 auto;width:150px;height:150px;display:grid;place-items:center;position:relative}
.eh-seal:before{content:"";position:absolute;inset:-14px;border-radius:50%;
 background:radial-gradient(circle,rgba(222,164,112,.22),rgba(222,164,112,0) 68%)}
.eh-seal img{position:relative;width:128px;filter:brightness(0) saturate(100%) invert(74%) sepia(22%) saturate(788%) hue-rotate(336deg) brightness(94%) contrast(89%);
 opacity:.92}

.eh-start{margin-bottom:14px}
.eh-start-i{display:flex;align-items:center;gap:12px;width:100%;text-align:start;padding:11px 12px;
 border-radius:14px;border:1px solid var(--line);background:#fff;margin-bottom:8px;cursor:pointer;
 transition:border-color .18s,background .18s}
.eh-start-i:last-child{margin-bottom:0}
.eh-start-i:hover{border-color:var(--gold);background:var(--paper-3,#F7F3ED)}
.eh-start-ic{flex:0 0 auto;display:grid;place-items:center;width:38px;height:38px;border-radius:11px;
 background:#EAF6F9;color:var(--teal)}
.eh-start-ic svg{width:17px;height:17px}
.eh-start-t{flex:1;min-width:0}
.eh-start-t b{display:block;font-size:14.5px;font-weight:700;color:var(--navy);line-height:1.5}
.eh-start-t em{display:block;font-style:normal;font-size:12px;color:var(--ink-2);margin-top:1px}
@media(max-width:760px){
 .eh-seal{width:118px;height:118px;order:-1;margin-inline:auto}
 .eh-seal img{width:100px}
 .eh-steps{gap:10px 16px}
 .eh-steps li{max-width:none;flex:1 1 100%}
}
.eh-cta{position:relative;display:flex;align-items:center;gap:16px;flex-wrap:wrap;margin-top:18px}
.eh-go1{background:var(--gold);color:#2A1A0C;font-weight:700}
.eh-go1:hover{background:#E9B687}
.eh-go1 svg{stroke:#2A1A0C}
.eh-add{color:var(--sky);font-size:13.5px}
.eh-add:hover{color:#fff}
.eh-sec{margin:0 2px 10px!important}

.eh-say{display:flex;align-items:center;gap:16px;margin:0 6px 20px}
.eh-say span{flex:1;height:1px;background:linear-gradient(90deg,transparent,var(--line),transparent)}
.eh-say p{flex:0 1 auto;position:relative;text-align:center;font-size:15px;line-height:1.9;color:var(--navy);
 font-weight:600;padding:0 6px}
.eh-say p:before,.eh-say p:after{content:"";position:absolute;top:50%;width:6px;height:6px;margin-top:-3px;
 background:var(--gold);transform:rotate(45deg);opacity:.75}
.eh-say p:before{inset-inline-start:-14px}
.eh-say p:after{inset-inline-end:-14px}
@media(max-width:760px){.eh-say{gap:10px;margin-bottom:16px}.eh-say p{font-size:13.5px}
 .eh-say p:before{inset-inline-start:-11px}.eh-say p:after{inset-inline-end:-11px}}
.eh-next{display:flex;align-items:center;gap:16px;width:100%;text-align:start;margin-bottom:20px;
 background:#fff;border:1px solid var(--line);border-radius:22px;padding:14px;cursor:pointer;
 box-shadow:0 6px 20px rgba(7,44,73,.06);transition:box-shadow .2s,transform .2s}
.eh-next:hover{box-shadow:0 12px 30px rgba(7,44,73,.12);transform:translateY(-2px)}
.eh-thumb{flex:0 0 auto;position:relative;width:148px;height:92px;border-radius:14px;overflow:hidden;
 background:linear-gradient(150deg,#0C3A5E,#072C49);display:grid;place-items:center}
.eh-thumb img{position:absolute;width:132px;opacity:.3;filter:brightness(0) invert(1);
 inset-inline-end:-26px;bottom:-26px}
.eh-thumb i{display:grid;place-items:center;width:38px;height:38px;border-radius:50%;
 background:rgba(7,44,73,.72);backdrop-filter:blur(2px)}
.eh-thumb i svg{width:16px;height:16px;stroke:#fff;fill:#fff;margin-inline-start:2px}
.eh-nt{flex:1;min-width:0}
.eh-nt em{display:block;font-style:normal;font-size:11.5px;font-weight:700;color:var(--gold-d)}
.eh-nt b{display:block;font-size:16px;font-weight:700;color:var(--navy);margin-top:2px;
 overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.eh-nm{display:block;font-size:12.5px;color:var(--ink-2);margin-top:2px}
.eh-next .pbar{display:block;margin-top:8px}
.eh-go{flex:0 0 auto;display:grid;place-items:center;width:40px;height:40px;border-radius:50%;
 background:var(--teal)}
.eh-go svg{width:16px;height:16px;stroke:#fff;fill:#fff;margin-inline-start:2px}

@media(max-width:760px){
 .eh-hero{border-radius:22px;padding:22px 20px 20px;margin-bottom:14px}
 .eh-in{gap:18px}
 .eh-hero h1{font-size:29px}
 .eh-hero p{font-size:14.5px}
 .eh-num{order:-1;margin-inline:auto}
 .eh-ring{width:116px;height:116px}
 .eh-num b{font-size:36px}
 .eh-stats span{padding:0 12px;font-size:12.5px}
 .eh-cta{gap:10px}
 .eh-go1{width:100%;justify-content:center}
 .eh-orn{width:200px;inset-inline-end:-46px;bottom:-54px;opacity:.11}
 .eh-thumb{width:108px;height:66px}
 .eh-nt b{font-size:14.5px}
}
@media(prefers-reduced-motion:reduce){.eh-arc{transition:none}}
.emp-head{display:flex;flex-wrap:wrap;align-items:flex-end;justify-content:space-between;gap:12px;margin-bottom:18px}
.emp-head h1{font-family:var(--display);font-size:30px;color:var(--navy);line-height:1.3}
.emp-head p{color:var(--ink-2);font-size:16px;margin-top:2px}.emp-head p b{color:var(--navy)}
.emp-cols{display:flex;flex-wrap:wrap;gap:20px;align-items:flex-start}
.emp-tasks{flex:999 1 520px;min-width:0;display:flex;flex-direction:column;gap:12px}
.emp-side{flex:1 1 300px;min-width:0;display:flex;flex-direction:column;gap:16px}
.emp-h2{font-size:15px;color:var(--ink-2);font-weight:600;margin:10px 2px 0}
.tk{display:flex;align-items:center;gap:14px;padding:16px 18px;flex-wrap:wrap}
.tk-alert{border-color:#E9B8AC}.tk-wait{background:var(--paper);box-shadow:none}
.tk-ic,.tk-date{width:52px;height:52px;border-radius:13px;display:grid;place-items:center;flex:none}
.tk-ic .i{width:24px;height:24px}
.tk-date{display:flex;flex-direction:column;align-items:center;justify-content:center;line-height:1.15}.tk-date span{font-size:11.5px;opacity:.85}.tk-date b{font-size:20px;font-family:var(--display)}
.tk-body{flex:1 1 220px;min-width:0;display:flex;flex-direction:column;gap:3px}
.tk-body b{font-size:16px;color:var(--navy);font-weight:700}.tk-body>span{font-size:14px;color:var(--ink-2)}
.tk-bar{height:8px;border-radius:6px;background:var(--sand);overflow:hidden;max-width:320px;margin-top:4px}.tk-bar i{display:block;height:100%;background:var(--teal)}
.tk-btn{min-height:44px;padding:0 20px}
.emp-prog{background:var(--navy);color:#fff;border:0;padding:20px;display:flex;align-items:center;gap:18px}
.emp-prog .ring div{background:var(--navy)}
.emp-prog-t{display:block;font-size:16px;font-weight:700}.emp-prog span{display:block;font-size:13.5px;color:#C4D8E5;margin-top:2px}
.linkbtn{color:var(--sky);font-size:14px;font-weight:600;padding:6px 0;text-decoration:underline;text-underline-offset:3px}
.emp-rec .linkbtn{color:var(--teal)}
.emp-rec-i{display:flex;flex-direction:column;gap:2px;text-align:start;width:100%;padding:10px 12px;border-radius:12px;background:var(--sand-2);margin-bottom:8px}
.emp-rec-i b{font-size:14.5px;color:var(--navy)}.emp-rec-i span{font-size:13px;color:var(--ink-2)}
.emp-choice{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}
.emp-choice button{display:flex;flex-direction:column;align-items:flex-start;gap:6px;text-align:start;padding:18px;border:1.5px solid var(--line);border-radius:14px;background:#fff}
.emp-choice button:hover{border-color:var(--teal)}.emp-choice .i{width:28px;height:28px;color:var(--teal)}.emp-choice b{font-size:16px;color:var(--navy)}.emp-choice span{font-size:13.5px;color:var(--ink-2)}
@media(max-width:620px){.emp-choice{grid-template-columns:1fr}.emp-head h1{font-size:26px}.tk{padding:14px}.tk-btn{width:100%}}
""",1)

# 13) الجوال: إلغاء التقريب بالضغطتين، حجم الحقول، المنطقة الآمنة، أيقونة الشاشة الرئيسية
_vp='<meta name="viewport" content="width=device-width, initial-scale=1">'
assert _vp in h, 'viewport meta not found'
h=h.replace(_vp,r"""<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="#F6F3EE">
<meta name="color-scheme" content="light">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-status-bar-style" content="default">
<meta name="apple-mobile-web-app-title" content="دال">
<link rel="apple-touch-icon" href="/icon-180.png">
<link rel="icon" type="image/svg+xml" href="/icon.svg">
<link rel="icon" type="image/png" sizes="64x64" href="/favicon.png">
<link rel="manifest" href="/manifest.webmanifest">""",1)

# ارتفاع الشاشة الحقيقي على iOS: شريط سفاري يتحرك، فـ dvh بدل vh مع إبقاء البديل
h=h.replace('min-height:100vh','min-height:100vh;min-height:100dvh')

_m13='/* ===== شاشة الموظف ===== */'
assert _m13 in h
h=h.replace(_m13,r"""/* ===== الجوال ===== */
/* الضغطتان كانتا تقرّبان الصفحة؛ manipulation تلغي إيماءة التقريب وتبقي التكبير بالأصبعين */
html{touch-action:manipulation;-webkit-text-size-adjust:100%}
/* سفاري يقرّب الصفحة تلقائيًا عند الكتابة في حقل أصغر من 16px */
@media(max-width:900px){.inp,input,select,textarea,.gsearch input{font-size:16px}}
body .content{padding-bottom:calc(34px + env(safe-area-inset-bottom,0px))}
body .login-card{padding-bottom:calc(36px + env(safe-area-inset-bottom,0px))}
/* ===== شاشة الدخول ===== */
.pw-wrap{position:relative}
.pw-wrap .inp{padding-inline-end:48px}
.pw-eye{position:absolute;right:5px;top:50%;transform:translateY(-50%);width:40px;height:40px;display:grid;place-items:center;color:var(--ink-3);border-radius:9px}
.pw-eye:hover{color:var(--teal);background:var(--sand-2)}
.pw-eye .eye-off{display:none}
.pw-wrap.show .pw-eye{color:var(--teal)}
.pw-wrap.show .pw-eye .i:not(.eye-off){display:none}
.pw-wrap.show .pw-eye .eye-off{display:block}
.lg-err{display:none;margin:0 0 12px;font-size:13.5px;line-height:1.6;color:#8E2A1F;background:#FBEAE6;border-radius:10px;padding:10px 13px}
.lg-err.on{display:block}
.lg-help{display:block;margin:16px auto 0;font-size:13.5px;color:var(--teal);font-weight:500;text-decoration:underline;text-underline-offset:3px}
@media(max-width:900px){
 .login-art{padding:18px 20px 22px;gap:12px}
 .login-art .brand-l{gap:8px!important}
 .login-art .brand-l img{height:54px!important}
 .login-art .brand-l b{font-size:21px!important;line-height:1.35!important}
 .login-art .brand-l span{font-size:12px!important}
 .login-art h1{font-size:15.5px;line-height:1.65}
 .login-card{padding-top:22px;border-radius:22px 22px 0 0;margin-top:-10px}
 .login-box h2{font-size:22px}
 .login-box .sub{margin-bottom:16px;font-size:14px}
 .login-box .field{margin-bottom:12px}
 .login-box .btn{min-height:50px}
}
@media(max-width:900px) and (max-height:700px){.login-art h1{display:none}.login-art .brand-l img{height:46px!important}}
/* ===== حركة شاشة الدخول ===== */
/* الخلفية الكحلية تمتد تحت شريط سفاري أيضًا */
html:has(.login),body:has(.login){background:var(--sand-2)}
.login-art::before,.login-art::after{content:"";position:absolute;border-radius:50%;pointer-events:none;filter:blur(64px)}
.login-art::before{width:52vmin;height:52vmin;background:#0E7C9B;opacity:.55;top:-14%;inset-inline-start:-14%}
.login-art::after{width:44vmin;height:44vmin;background:var(--sky);opacity:.2;bottom:-16%;inset-inline-end:-12%}
.login-art .brand-l{position:relative}
.login-box .inp{transition:border-color .2s,box-shadow .25s}
.login-box .inp:focus{outline:2px solid transparent;outline-offset:0;border-color:var(--teal);box-shadow:0 0 0 4px rgba(0,116,151,.14)}
.login-box .field:focus-within label{color:var(--teal)}
.login-box .field label{transition:color .2s}
.login-box .btn{transition:transform .14s cubic-bezier(.4,0,.2,1),box-shadow .22s,filter .2s}
.login-box .btn:active{transform:scale(.985)}
.login-box .btn:not(.sec):not(.sec):hover{box-shadow:0 10px 24px -10px rgba(0,116,151,.7)}
.login-box .btn[disabled]{position:relative;overflow:hidden;opacity:1}
.pw-eye{transition:color .18s,background .18s,transform .18s}
.pw-eye:active{transform:translateY(-50%) scale(.9)}
.lg-help{transition:color .18s,opacity .18s}
.lg-help:active{opacity:.6}
.inp.bad{border-color:#C36F61!important;box-shadow:0 0 0 4px rgba(195,111,97,.16)!important}

@media(prefers-reduced-motion:no-preference){
 @keyframes lgPop{from{opacity:0;transform:scale(.84)}to{opacity:1;transform:scale(1)}}
 @keyframes lgUp{from{opacity:0;transform:translateY(16px)}to{opacity:1;transform:none}}
 @keyframes lgSheet{from{opacity:0;transform:translateY(46px)}to{opacity:1;transform:none}}
 @keyframes lgSide{from{opacity:0;transform:translateX(22px)}to{opacity:1;transform:none}}
 @keyframes lgDrift{from{background-position:0 0}to{background-position:142px 82px}}
 @keyframes lgAur1{0%{transform:translate3d(0,0,0) scale(1)}100%{transform:translate3d(14%,12%,0) scale(1.18)}}
 @keyframes lgAur2{0%{transform:translate3d(0,0,0) scale(1.1)}100%{transform:translate3d(-12%,-14%,0) scale(1)}}
 @keyframes lgFloat{0%,100%{transform:translateY(0)}50%{transform:translateY(-6px)}}
 @keyframes lgSheen{0%{transform:translateX(-130%);opacity:1}92%{opacity:1}100%{transform:translateX(130%);opacity:0}}
 @keyframes lgSweep{0%{transform:translateX(-100%)}100%{transform:translateX(100%)}}
 @keyframes lgErr{0%{opacity:0;transform:translateY(-8px)}60%{opacity:1;transform:translateY(0)}70%{transform:translateX(5px)}80%{transform:translateX(-4px)}90%{transform:translateX(2px)}100%{transform:none}}

 /* الزخرفة تنساب ببطء، والهالتان تتنفّسان */
 .login-art .pattern{animation:lgDrift 64s linear infinite}
 .login-art::before{animation:lgAur1 19s ease-in-out infinite alternate}
 .login-art::after{animation:lgAur2 24s ease-in-out infinite alternate}

 /* دخول المشهد: الشعار ثم الاسم ثم الجملة، والبطاقة تطلع من تحت */
 .login-art .brand-l img{animation:lgPop .72s cubic-bezier(.2,.9,.3,1.25) both,lgFloat 7s ease-in-out 1.2s infinite}
 .login-art .brand-l>div{animation:lgUp .6s cubic-bezier(.22,.8,.3,1) .14s both}
 .login-art h1{animation:lgUp .7s cubic-bezier(.22,.8,.3,1) .26s both}
 .login-art p{animation:lgUp .7s cubic-bezier(.22,.8,.3,1) .36s both}
 .login-art .stats-row{animation:lgUp .7s cubic-bezier(.22,.8,.3,1) .44s both}
 /* لمعة تمرّ على الشعار مرة واحدة */
 .login-art .brand-l::after{content:"";position:absolute;inset:-6% -14%;background:linear-gradient(100deg,transparent 40%,rgba(255,255,255,.22) 50%,transparent 60%);animation:lgSheen 1.45s cubic-bezier(.4,0,.2,1) .55s 1 both;pointer-events:none}
 .login-card{animation:lgSide .66s cubic-bezier(.2,.8,.25,1) .1s both}
 @media(max-width:900px){.login-card{animation-name:lgSheet;animation-delay:.18s}}
 /* عناصر النموذج واحدة ورا الثانية */
 .login-box>*{animation:lgUp .52s cubic-bezier(.22,.8,.3,1) both}
 .login-box>*:nth-child(1){animation-delay:.30s}
 .login-box>*:nth-child(2){animation-delay:.37s}
 .login-box>*:nth-child(3){animation-delay:.42s}
 .login-box>*:nth-child(4){animation-delay:.47s}
 .login-box>*:nth-child(5){animation-delay:.52s}
 .login-box>*:nth-child(6){animation-delay:.52s}
 .login-box>*:nth-child(7){animation-delay:.57s}
 .login-box>*:nth-child(8){animation-delay:.62s}
 .lg-err{animation:none}
 .lg-err.on{animation:lgErr .52s cubic-bezier(.3,.8,.3,1) both}
 /* شريط ضوئي يمرّ على الزر أثناء التحقق */
 .login-box .btn[disabled]::after{content:"";position:absolute;inset:0;background:linear-gradient(90deg,transparent,rgba(255,255,255,.3),transparent);animation:lgSweep 1.05s linear infinite}
 /* نجاح الدخول: المشهد ينسحب قبل ما تُرسم المنصة */
 .login.out .login-card{opacity:0;transform:translateY(16px);transition:opacity .26s ease-in,transform .26s ease-in}
 .login.out .login-art{opacity:.45;transition:opacity .26s ease-in}
 .login.out .login-art .brand-l img{transform:scale(.94);transition:transform .26s ease-in}
}
/* ===== شاشة الدخول: نهار، وزخرفة الهوية =====
   الألوان من دليل الهوية ص١٤: نيلي #072C49 · غامق #007497 · فاتح #9DDAE5 · بني #ECE6DD */
.lg2{
 --lg-ink:#072C49; --lg-mut:#6D8394; --lg-acc:#007497; --lg-acc-2:#005B78; --lg-acc-3:#9DDAE5;
 --lg-edge:rgba(7,44,73,.1);
 position:relative;min-height:100vh;min-height:100dvh;overflow:hidden;color:var(--lg-ink);
 background:var(--sand-2);
 display:flex;flex-direction:column;
}
.lg-bg{position:absolute;inset:0;pointer-events:none;overflow:hidden}
.lg-bg::before{content:"";position:absolute;inset:0;
 background:radial-gradient(130% 78% at 50% -8%,#FFFFFF 0%,#FBF9F5 32%,#F4EFE7 66%,#ECE6DD 100%)}
/* هالتان ضوئيتان */
.lg-aur{position:absolute;border-radius:50%;filter:blur(70px)}
.lg-aur.a{width:62vmin;height:62vmin;background:var(--sky);opacity:.45;top:-18%;inset-inline-start:-18%}
.lg-aur.b{width:46vmin;height:46vmin;background:var(--sand);opacity:.6;bottom:-14%;inset-inline-end:-16%}
/* زخرفة الهوية: واحدة كبيرة خلف الشعار، وشبكة خافتة تغطي الخلفية */
.lg-rose{position:absolute;background:url("/brand-motif-l.svg") center/contain no-repeat;opacity:.1}
.lg-rose.two{width:min(66vw,300px);aspect-ratio:84/96;bottom:-12%;inset-inline-start:-18%;opacity:.055}
.lg-mesh{position:absolute;inset:0;background:url("/brand-mesh-l.svg") 0 0/172px;opacity:.06}
.lg-bg::after{content:"";position:absolute;inset:0;background:radial-gradient(124% 82% at 50% 36%,transparent 54%,rgba(7,44,73,.09) 100%)}
/* حُبيبات تكسر نعومة التدرّج */
.lg-grain{position:absolute;inset:0;opacity:.035;mix-blend-mode:multiply;
 background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='3'/%3E%3C/filter%3E%3Crect width='160' height='160' filter='url(%23n)'/%3E%3C/svg%3E")}
/* شريط زخرفي أعلى الصفحة */
.lg-band{position:absolute;top:0;inset-inline:0;height:40px;
 background:url("/brand-band-l.svg") center/auto 40px repeat-x;opacity:.26;
 border-bottom:1px solid rgba(7,44,73,.07);
 -webkit-mask-image:linear-gradient(to left,transparent,#000 14%,#000 86%,transparent);
 mask-image:linear-gradient(to left,transparent,#000 14%,#000 86%,transparent)}

.lg-wrap{position:relative;z-index:1;flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:clamp(18px,4vh,34px);
 width:100%;max-width:440px;margin:0 auto;
 padding:calc(40px + env(safe-area-inset-top,0px)) max(20px,env(safe-area-inset-left,0px)) calc(26px + env(safe-area-inset-bottom,0px)) max(20px,env(safe-area-inset-right,0px))}

/* ===== الترويسة ===== */
.lg-head{text-align:center;display:flex;flex-direction:column;align-items:center}
.dal-w{display:flex;flex-direction:column;align-items:flex-start;gap:2px;margin:0}
.dal-w b{font-family:'Noto Kufi Arabic','Readex Pro',Tahoma,sans-serif;font-size:40px;font-weight:700;line-height:1;color:#007497;letter-spacing:-1px;white-space:nowrap}
.dal-w span{font-family:'Noto Kufi Arabic','Readex Pro',Tahoma,sans-serif;font-size:14px;font-weight:400;color:#007497;letter-spacing:.5px}
.lg-logo{position:relative;display:flex;flex-direction:row;align-items:center;gap:16px;margin-bottom:6px}
.lg-logo img{height:76px;width:auto;transform:translateY(-9.8%)}
/* شعار الجمعية في الرأسين الداكنين: العلامة بيضاء بحجم مناسب */
.logo-w.dal{height:30px!important;width:auto}
.lg-date{margin-top:18px;display:inline-flex;align-items:center;gap:7px;font-size:12.5px;color:var(--lg-mut);
 border:1px solid rgba(0,116,151,.22);border-radius:99px;padding:5px 14px;background:rgba(255,255,255,.65)}
.lg-date i{width:5px;height:5px;background:var(--lg-acc);transform:rotate(45deg);flex:none}

/* ===== البطاقة الزجاجية ===== */
.lg-card{position:relative;width:100%;border-radius:20px;padding:18px;overflow:hidden;
 background:linear-gradient(165deg,rgba(255,255,255,.95),rgba(255,255,255,.8));
 border:1px solid var(--lg-edge);
 box-shadow:0 22px 52px -34px rgba(7,44,73,.42),inset 0 1px 0 rgba(255,255,255,.9);
 -webkit-backdrop-filter:blur(14px) saturate(130%);backdrop-filter:blur(14px) saturate(130%)}
.lg-card::before{content:"";position:absolute;inset:0;border-radius:20px;pointer-events:none;
 background:linear-gradient(140deg,rgba(255,255,255,.8),transparent 44%)}
.lg-card>*{position:relative}

/* مفتاح البوابة */

.lg-card .field{display:grid;gap:7px;margin-bottom:13px}
.lg-card .field label{font-size:13px;font-weight:600;color:var(--lg-mut);transition:color .2s}
.lg-card .field:focus-within label{color:var(--lg-acc)}
.lg-card .inp{width:100%;min-height:50px;padding:10px 14px;border-radius:12px;color:var(--lg-ink);
 background:#fff;border:1px solid rgba(7,44,73,.14);
 transition:border-color .2s,box-shadow .25s,background .2s}
.lg-card .inp::placeholder{color:rgba(109,131,148,.6)}
.lg-card .inp:focus{outline:2px solid transparent;border-color:var(--lg-acc);
 box-shadow:0 0 0 4px rgba(0,116,151,.13)}
.lg-card .inp.bad{border-color:#C36F61!important;box-shadow:0 0 0 4px rgba(195,111,97,.16)!important}
.lg-card .inp:-webkit-autofill{-webkit-text-fill-color:var(--lg-ink);-webkit-box-shadow:0 0 0 1000px #fff inset;caret-color:var(--lg-ink)}
.lg-card .pw-eye{color:var(--lg-mut)}
.lg-card .pw-eye:hover,.lg-card .pw-wrap.show .pw-eye{color:var(--lg-acc);background:rgba(7,44,73,.05)}

.lg-err{display:none;margin:0 0 12px;font-size:13.5px;line-height:1.6;color:#A4473A;
 background:rgba(195,111,97,.1);border:1px solid rgba(195,111,97,.32);border-radius:11px;padding:10px 13px}
.lg-err.on{display:block}

.lg-go{position:relative;width:100%;min-height:52px;border-radius:13px;overflow:hidden;
 display:flex;align-items:center;justify-content:center;gap:10px;
 font-size:16px;font-weight:700;color:#fff;
 background:linear-gradient(135deg,#0E8FB5 0%,var(--lg-acc) 52%,var(--lg-acc-2) 100%);
 box-shadow:inset 0 1px 0 rgba(255,255,255,.22);
 transition:transform .14s cubic-bezier(.4,0,.2,1),filter .2s}
.lg-go:hover{filter:brightness(1.06)}
.lg-go:active{transform:scale(.985)}
.lg-go .i{width:19px;height:19px;stroke-width:2.1}
.lg-go[disabled]{opacity:1}

.lg-hint{margin:14px 0 0;text-align:center;font-size:12px;line-height:1.7;color:var(--ink-3)}
.lg-help{display:block;margin:15px auto 2px;font-size:13.5px;color:var(--lg-mut);font-weight:500;
 text-decoration:underline;text-underline-offset:4px;text-decoration-color:rgba(0,116,151,.35);transition:color .2s}
.lg-help:hover{color:var(--lg-acc)}

.lg-foot{text-align:center;font-size:11.5px;line-height:1.9;color:var(--ink-3)}
/* التوقيع في سطر الحقوق وحده: لاتينيٌّ فيُعزل اتجاهه، وأخفتُ من اسم
   الجمعية فلا ينازعه */
.sig{display:block;direction:ltr;unicode-bidi:isolate;margin-top:3px;font-size:10.5px;letter-spacing:.02em;opacity:.72}
.lg-foot b{display:block;font-weight:600;color:var(--ink-2);font-size:12.5px}

/* شاشة الإقلاع بنفس الجو */
.lg-boot{min-height:100vh;min-height:100dvh;display:grid;place-items:center;background:var(--sand-2);color:var(--ink-3);gap:14px}
.lg-boot .d{display:flex;gap:6px}
.lg-boot .d i{width:7px;height:7px;border-radius:50%;background:var(--teal,#007497);opacity:.4}

/* شاشات أقصر: نختصر الترويسة */
@media(max-height:760px){
 .lg-wrap{gap:16px;padding-top:calc(26px + env(safe-area-inset-top,0px))}
 .lg-logo{gap:12px}.lg-logo img{height:62px}.dal-w b{font-size:30px}.dal-w span{font-size:12px}
 .lg-date{margin-top:10px}
}
@media(max-height:680px){
 .lg-date{display:none}
 .lg-foot{font-size:11px;line-height:1.75}.lg-foot b{font-size:11.5px}
 .lg-logo{gap:10px}.lg-logo img{height:54px}.dal-w b{font-size:27px}.dal-w span{font-size:11px}
}
@media(max-height:620px){
 .lg-wrap{gap:12px;padding-top:calc(16px + env(safe-area-inset-top,0px))}
 .lg-logo{gap:9px}.lg-logo img{height:46px}.dal-w b{font-size:23px}.dal-w span{font-size:10px}
 .lg-card{padding:15px}
 .lg-card .field{margin-bottom:11px;gap:5px}
 .lg-card .inp{min-height:46px}
 .lg-go{min-height:48px}.lg-help{margin-top:11px}
}
@media(min-width:901px){
 .lg-wrap{max-width:470px;gap:30px}
 .lg-card{padding:24px}
 }

@media(prefers-reduced-motion:no-preference){
 @keyframes lgRose{from{transform:rotate(0)}to{transform:rotate(360deg)}}
 @keyframes lgRose2{from{transform:rotate(360deg)}to{transform:rotate(0)}}
 @keyframes lgMesh{from{background-position:0 0}to{background-position:168px 97px}}
 @keyframes lgAurA{0%{transform:translate3d(0,0,0) scale(1)}100%{transform:translate3d(16%,13%,0) scale(1.2)}}
 @keyframes lgAurB{0%{transform:translate3d(0,0,0) scale(1.12)}100%{transform:translate3d(-14%,-16%,0) scale(1)}}
 @keyframes lgSpin{from{transform:rotate(0)}to{transform:rotate(360deg)}}
 @keyframes lgDraw{from{stroke-dashoffset:470}to{stroke-dashoffset:0}}
 @keyframes lgPop{from{opacity:0;transform:scale(.8)}to{opacity:1;transform:scale(1)}}
 @keyframes lgUp{from{opacity:0;transform:translateY(18px)}to{opacity:1;transform:none}}
 @keyframes lgCard{from{opacity:0;transform:translateY(34px) scale(.98)}to{opacity:1;transform:none}}
 @keyframes lgSheen{0%{transform:translateX(-130%);opacity:1}92%{opacity:1}100%{transform:translateX(130%);opacity:0}}
 @keyframes lgSweep{0%{transform:translateX(-100%)}100%{transform:translateX(100%)}}
 @keyframes lgErr{0%{opacity:0;transform:translateY(-8px)}60%{opacity:1;transform:translateY(0)}70%{transform:translateX(5px)}80%{transform:translateX(-4px)}90%{transform:translateX(2px)}100%{transform:none}}
 @keyframes lgDot{0%,80%,100%{opacity:.25;transform:translateY(0)}40%{opacity:1;transform:translateY(-5px)}}

  .lg-rose.two{animation:lgRose2 190s linear infinite}
 .lg-mesh{animation:lgMesh 70s linear infinite}
 .lg-aur.a{animation:lgAurA 20s ease-in-out infinite alternate}
 .lg-aur.b{animation:lgAurB 26s ease-in-out infinite alternate}

 .lg-logo{animation:lgPop .8s cubic-bezier(.2,.9,.3,1.25) both}
 .lg-date{animation:lgUp .7s cubic-bezier(.22,.8,.3,1) .22s both}
 .lg-card{animation:lgCard .74s cubic-bezier(.2,.8,.25,1) .42s both}
 .lg-foot{animation:lgUp .7s cubic-bezier(.22,.8,.3,1) .5s both}
 .lg-card .field,.lg-go,.lg-help{animation:lgUp .5s cubic-bezier(.22,.8,.3,1) both}
 .lg-card .field:nth-of-type(1){animation-delay:.64s}
 .lg-card .field:nth-of-type(2){animation-delay:.7s}
 .lg-go{animation-delay:.76s}
 .lg-help{animation-delay:.82s}
 .lg-err.on{animation:lgErr .52s cubic-bezier(.3,.8,.3,1) both}
 /* بريق يمرّ على البطاقة مرة */
 .lg-card::after{content:"";position:absolute;inset:0;border-radius:20px;overflow:hidden;pointer-events:none;
  background:linear-gradient(104deg,transparent 42%,rgba(157,218,229,.3) 50%,transparent 58%);
  animation:lgSheen 1.9s cubic-bezier(.4,0,.2,1) 1s 1 both}
 .lg-go[disabled]::after{content:"";position:absolute;inset:0;
  background:linear-gradient(90deg,transparent,rgba(255,255,255,.55),transparent);animation:lgSweep 1s linear infinite}
 .lg-boot .d i{animation:lgDot 1.1s ease-in-out infinite}
 .lg-boot .d i:nth-child(2){animation-delay:.14s}
 .lg-boot .d i:nth-child(3){animation-delay:.28s}
 /* انسحاب المشهد عند النجاح */
 .lg2.out .lg-card{opacity:0;transform:translateY(20px) scale(.985);transition:opacity .3s ease-in,transform .3s ease-in}
 .lg2.out .lg-head{opacity:0;transform:translateY(-14px);transition:opacity .3s ease-in .04s,transform .3s ease-in .04s}
 .lg2.out .lg-bg{opacity:.5;transition:opacity .3s ease-in}
}
/* ===== شاشة الموظف ===== */""",1)

# 12) قائمة موحّدة حسب الصلاحيات
_s=h.index('<nav class="nav" aria-label="القائمة الرئيسية">');_e=h.index('</nav>',_s)+len('</nav>')
h=h[:_s]+'${unifiedNavHtml()}'+h[_e:]
_a="""    ${u.roles.length>1?`<div class="switch-l">الصفة الحالية</div><div class="switch" style="flex-wrap:wrap">${u.roles.map(r=>`<button data-act="role" data-role="${r}" class="${S.role===r?'on':''}">${ROLES[r]}</button>`).join('')}</div>`:''}\n"""
# صار تبديل الصفة في قائمة الحساب أعلى الصفحة، فحُذف من المصدر نفسه
if _a in h: h=h.replace(_a,'',1)

# 14) الشاشة الرئيسية العامة: بوابة أمام الدخول، فيها رحلة «خطوتك القادمة» وأرقام المنصة
_lv='function loginView(){'
assert _lv in h, 'loginView'
h=h.replace(_lv, r"""S.gate='home';
/* أرقام عامة مجمّعة فقط (لا بيانات شخصية)، تُجلب مرة واحدة ويخزّنها طرف كلاودفلير */
async function loadPublicStats(){
  if(S._pubTried)return; S._pubTried=true;
  try{const r=await fetch('/api/public/stats',{headers:{'Accept':'application/json'}});
      if(r.ok){S.pub=await r.json(); draw()}}catch(e){}
}
const HM_STEPS=[
 ['مسارك','اختر المسار الذي يناسب وظيفتك، أو ابدأ من المسار الذي رُشِّحت له.',
  '<svg class="hm-ic" aria-hidden="true" viewBox="0 0 40 41" fill="currentColor"><path d="M38.95 10.77C38.95 10.2 38.69 9.67 38.24 9.32C38.24 9.32 32.94 5.14 32.94 5.14C32.61 4.88 32.19 4.73 31.77 4.73C31.77 4.73 22.05 4.73 22.05 4.73C22.05 4.73 22.05 3.24 22.05 3.24C22.05 2.22 21.21 1.39 20.17 1.39C19.13 1.39 18.29 2.22 18.29 3.24C18.29 3.24 18.29 16.67 18.29 16.67C18.29 16.67 8.58 16.67 8.58 16.67C8.15 16.67 7.74 16.81 7.4 17.07C7.4 17.07 2.1 21.25 2.1 21.25C1.65 21.6 1.39 22.14 1.39 22.7C1.39 23.27 1.65 23.8 2.1 24.15C2.1 24.15 7.4 28.33 7.4 28.33C7.74 28.59 8.15 28.73 8.58 28.73C8.58 28.73 18.29 28.73 18.29 28.73C18.29 28.73 18.29 36.04 18.29 36.04C18.29 36.04 15.83 36.04 15.83 36.04C14.79 36.04 13.94 36.87 13.94 37.89C13.94 38.92 14.79 39.75 15.83 39.75C15.83 39.75 24.52 39.75 24.52 39.75C25.56 39.75 26.4 38.92 26.4 37.89C26.4 36.87 25.56 36.04 24.52 36.04C24.52 36.04 22.05 36.04 22.05 36.04C22.05 36.04 22.05 16.8 22.05 16.8C22.05 16.8 31.77 16.8 31.77 16.8C32.19 16.8 32.61 16.66 32.94 16.39C32.94 16.39 38.24 12.22 38.24 12.22C38.69 11.87 38.95 11.33 38.95 10.77ZM18.29 25.02C18.29 25.02 9.23 25.02 9.23 25.02C9.23 25.02 6.29 22.7 6.29 22.7C6.29 22.7 9.23 20.38 9.23 20.38C9.23 20.38 18.29 20.38 18.29 20.38C18.29 20.38 18.29 25.02 18.29 25.02ZM31.11 13.09C31.11 13.09 22.05 13.09 22.05 13.09C22.05 13.09 22.05 8.45 22.05 8.45C22.05 8.45 31.11 8.45 31.11 8.45C31.11 8.45 34.06 10.77 34.06 10.77C34.06 10.77 31.11 13.09 31.11 13.09Z"/></svg>'],
 ['دوراتك','دورات حضورية ومسجّلة ومواد للقراءة، تتابعها متى ما توفّر وقتك.',
  '<svg class="hm-ic" aria-hidden="true" viewBox="0 0 40 44" fill="currentColor"><path d="M36.97 23.03C36.97 23.03 31.42 23.03 31.42 23.03C31.01 19.41 27.93 16.58 24.2 16.58C24.2 16.58 16.14 16.58 16.14 16.58C12.41 16.58 9.33 19.41 8.92 23.03C8.92 23.03 3.37 23.03 3.37 23.03C2.28 23.03 1.39 23.92 1.39 25.02C1.39 26.11 2.28 27 3.37 27C3.37 27 4.96 27 4.96 27C4.96 27 4.96 40.08 4.96 40.08C4.96 41.17 5.85 42.06 6.95 42.06C6.95 42.06 33.39 42.06 33.39 42.06C34.49 42.06 35.38 41.17 35.38 40.08C35.38 40.08 35.38 27 35.38 27C35.38 27 36.97 27 36.97 27C38.06 27 38.95 26.11 38.95 25.02C38.95 23.92 38.06 23.03 36.97 23.03ZM16.14 20.55C16.14 20.55 24.2 20.55 24.2 20.55C25.74 20.55 27.03 21.61 27.4 23.03C27.4 23.03 12.94 23.03 12.94 23.03C13.31 21.61 14.61 20.55 16.14 20.55ZM31.41 38.09C31.41 38.09 8.93 38.09 8.93 38.09C8.93 38.09 8.93 27 8.93 27C8.93 27 31.41 27 31.41 27C31.41 27 31.41 38.09 31.41 38.09Z"/><path d="M20.17 15.84C23.79 15.84 26.73 12.89 26.73 9.28C26.73 9.28 26.73 7.63 26.73 7.63C26.73 4.01 23.79 1.07 20.17 1.07C16.55 1.07 13.61 4.01 13.61 7.63C13.61 7.63 13.61 9.28 13.61 9.28C13.61 12.89 16.55 15.84 20.17 15.84ZM17.57 7.63C17.57 6.2 18.74 5.04 20.17 5.04C21.6 5.04 22.77 6.2 22.77 7.63C22.77 7.63 22.77 9.28 22.77 9.28C22.77 10.71 21.6 11.87 20.17 11.87C18.74 11.87 17.57 10.71 17.57 9.28C17.57 9.28 17.57 7.63 17.57 7.63Z"/><path d="M26.86 30.56C26.86 30.56 13.48 30.56 13.48 30.56C12.38 30.56 11.49 31.45 11.49 32.55C11.49 33.64 12.38 34.53 13.48 34.53C13.48 34.53 26.86 34.53 26.86 34.53C27.96 34.53 28.85 33.64 28.85 32.55C28.85 31.45 27.96 30.56 26.86 30.56Z"/></svg>'],
 ['اختبارك','اختبار قبلي وبعدي يقيس ما استفدته فعلًا، لا ما حضرته فقط.',
  '<svg class="hm-ic" aria-hidden="true" viewBox="0 0 36 51" fill="currentColor"><path d="M29.67 1.97C29.67 1.97 6.67 1.97 6.67 1.97C3.73 1.97 1.34 4.36 1.34 7.3C1.34 7.3 1.34 43.83 1.34 43.83C1.34 46.77 3.73 49.16 6.67 49.16C6.67 49.16 29.67 49.16 29.67 49.16C32.61 49.16 35 46.77 35 43.83C35 43.83 35 7.3 35 7.3C35 4.36 32.61 1.97 29.67 1.97ZM30.43 43.83C30.43 44.25 30.09 44.59 29.67 44.59C29.67 44.59 6.67 44.59 6.67 44.59C6.25 44.59 5.91 44.25 5.91 43.83C5.91 43.83 5.91 7.3 5.91 7.3C5.91 6.88 6.25 6.54 6.67 6.54C6.67 6.54 29.67 6.54 29.67 6.54C30.09 6.54 30.43 6.88 30.43 7.3C30.43 7.3 30.43 43.83 30.43 43.83Z"/><path d="M25.78 9.68C25.78 9.68 10.56 9.68 10.56 9.68C9.3 9.68 8.28 10.7 8.28 11.96C8.28 13.22 9.3 14.24 10.56 14.24C10.56 14.24 25.78 14.24 25.78 14.24C27.04 14.24 28.06 13.22 28.06 11.96C28.06 10.7 27.04 9.68 25.78 9.68Z"/><path d="M25.78 18.75C25.78 18.75 10.56 18.75 10.56 18.75C9.3 18.75 8.28 19.77 8.28 21.03C8.28 22.29 9.3 23.31 10.56 23.31C10.56 23.31 25.78 23.31 25.78 23.31C27.04 23.31 28.06 22.29 28.06 21.03C28.06 19.77 27.04 18.75 25.78 18.75Z"/><path d="M25.78 27.82C25.78 27.82 10.56 27.82 10.56 27.82C9.3 27.82 8.28 28.84 8.28 30.1C8.28 31.36 9.3 32.38 10.56 32.38C10.56 32.38 25.78 32.38 25.78 32.38C27.04 32.38 28.06 31.36 28.06 30.1C28.06 28.84 27.04 27.82 25.78 27.82Z"/><path d="M25.78 36.89C25.78 36.89 10.56 36.89 10.56 36.89C9.3 36.89 8.28 37.91 8.28 39.17C8.28 40.43 9.3 41.46 10.56 41.46C10.56 41.46 25.78 41.46 25.78 41.46C27.04 41.46 28.06 40.43 28.06 39.17C28.06 37.91 27.04 36.89 25.78 36.89Z"/></svg>'],
 ['شهاداتك','تُصدر باسمك وبرقم يمكن التحقق منه، وتُضاف إلى سجل ساعاتك.',
  '<svg class="hm-ic" aria-hidden="true" viewBox="0 0 40 28" fill="currentColor"><path d="M37.77 7.47C37.77 7.47 20.8 1.16 20.8 1.16C20.39 1.01 19.95 1.01 19.54 1.16C19.54 1.16 2.57 7.47 2.57 7.47C1.87 7.73 1.4 8.4 1.39 9.14C1.38 9.89 1.82 10.57 2.51 10.86C2.51 10.86 8.48 13.32 8.48 13.32C8.48 13.32 8.48 21.62 8.48 21.62C8.48 22.31 8.87 22.94 9.48 23.25C9.48 23.25 10.69 23.86 10.69 23.86C13.66 25.34 16.92 26.08 20.17 26.08C23.42 26.08 26.68 25.34 29.65 23.86C29.65 23.86 30.86 23.25 30.86 23.25C31.47 22.94 31.86 22.31 31.86 21.62C31.86 21.62 31.86 13.32 31.86 13.32C31.86 13.32 34.06 12.42 34.06 12.42C34.06 12.42 34.06 19.46 34.06 19.46C34.06 20.46 34.87 21.27 35.87 21.27C36.88 21.27 37.69 20.46 37.69 19.46C37.69 19.46 37.69 10.91 37.69 10.91C37.69 10.91 37.83 10.86 37.83 10.86C38.52 10.57 38.96 9.89 38.95 9.14C38.94 8.4 38.47 7.73 37.77 7.47ZM28.23 20.5C28.23 20.5 28.02 20.6 28.02 20.6C23.11 23.06 17.24 23.06 12.32 20.6C12.32 20.6 12.11 20.5 12.11 20.5C12.11 20.5 12.11 14.82 12.11 14.82C12.11 14.82 19.48 17.87 19.48 17.87C19.7 17.96 19.93 18 20.17 18C20.41 18 20.64 17.96 20.86 17.87C20.86 17.87 28.23 14.82 28.23 14.82C28.23 14.82 28.23 20.5 28.23 20.5ZM20.17 14.22C20.17 14.22 8.18 9.27 8.18 9.27C8.18 9.27 20.17 4.81 20.17 4.81C20.17 4.81 32.16 9.27 32.16 9.27C32.16 9.27 20.17 14.22 20.17 14.22Z"/></svg>']
];
/* أيقونةُ الصفات في التصميم واحدةٌ للأربع */
const HM_WHO_SVG='<svg class="hm-ic" aria-hidden="true" viewBox="0 0 25 26" fill="currentColor"><path d="M22.92 23C22.92 23 19.21 23 19.21 23C19.17 23 19.13 22.99 19.1 22.97C19.07 22.96 19.04 22.93 19.02 22.9C19 22.87 18.99 22.83 18.99 22.79C18.99 22.76 19 22.72 19.02 22.69C19.02 22.69 20.28 17.69 20.28 17.69C20.32 17.55 20.32 17.41 20.29 17.27C20.26 17.13 20.2 17.01 20.11 16.9C20.02 16.78 19.9 16.69 19.77 16.63C19.65 16.57 19.5 16.54 19.36 16.54C19.36 16.54 5.67 16.54 5.67 16.54C5.53 16.54 5.38 16.57 5.25 16.63C5.13 16.69 5.01 16.78 4.92 16.9C4.83 17.01 4.77 17.13 4.74 17.27C4.71 17.41 4.71 17.55 4.75 17.69C4.75 17.69 6.01 22.69 6.01 22.69C6.03 22.72 6.04 22.76 6.04 22.79C6.04 22.83 6.03 22.87 6.01 22.9C5.99 22.94 5.96 22.97 5.92 22.98C5.88 23 5.83 23.01 5.79 23C5.79 23 2.08 23 2.08 23C1.83 23 1.59 23.1 1.41 23.29C1.23 23.48 1.12 23.73 1.12 24C1.12 24.26 1.23 24.52 1.41 24.71C1.59 24.89 1.83 25 2.08 25C2.08 25 22.92 25 22.92 25C23.17 25 23.42 24.89 23.6 24.71C23.77 24.52 23.88 24.26 23.88 24C23.88 23.73 23.77 23.48 23.6 23.29C23.42 23.1 23.17 23 22.92 23ZM12.5 19C12.74 19 12.97 19.07 13.16 19.2C13.36 19.34 13.51 19.53 13.61 19.76C13.7 19.98 13.72 20.23 13.68 20.47C13.63 20.72 13.52 20.94 13.35 21.11C13.19 21.29 12.98 21.41 12.75 21.45C12.51 21.5 12.28 21.48 12.06 21.39C11.84 21.29 11.65 21.13 11.52 20.93C11.39 20.72 11.32 20.48 11.32 20.24C11.32 20.08 11.35 19.92 11.41 19.77C11.47 19.61 11.55 19.48 11.66 19.36C11.77 19.25 11.9 19.16 12.05 19.09C12.19 19.03 12.34 19 12.5 19Z"/><path d="M7.02 14.57C7.02 14.7 7.08 14.82 7.17 14.91C7.26 15 7.37 15.05 7.5 15.05C7.5 15.05 17.5 15.05 17.5 15.05C17.63 15.05 17.75 15 17.84 14.91C17.93 14.81 17.98 14.69 17.98 14.56C17.98 13.49 17.7 12.44 17.15 11.53C16.61 10.62 15.84 9.89 14.92 9.42C14.88 9.4 14.85 9.37 14.83 9.33C14.81 9.29 14.8 9.25 14.8 9.21C14.8 9.17 14.81 9.12 14.83 9.09C14.85 9.05 14.88 9.02 14.92 9C15.64 8.46 16.19 7.69 16.47 6.81C16.75 5.93 16.76 4.97 16.48 4.09C16.21 3.2 15.68 2.42 14.96 1.88C14.24 1.33 13.37 1.03 12.48 1.03C11.59 1.03 10.72 1.33 10 1.88C9.28 2.42 8.74 3.2 8.47 4.09C8.2 4.97 8.2 5.93 8.49 6.81C8.77 7.69 9.31 8.46 10.04 9C10.07 9.03 10.1 9.06 10.12 9.1C10.14 9.14 10.14 9.18 10.14 9.23C10.14 9.27 10.12 9.31 10.1 9.35C10.08 9.38 10.05 9.41 10.01 9.43C9.1 9.91 8.35 10.65 7.82 11.56C7.29 12.46 7.01 13.51 7.02 14.57ZM12.5 10.67C12.69 10.67 12.87 10.75 13 10.88C13.14 11.02 13.21 11.21 13.21 11.41C13.21 11.41 13.21 12.63 13.21 12.63C13.21 12.82 13.14 13.01 13 13.15C12.87 13.29 12.69 13.37 12.5 13.37C12.31 13.37 12.13 13.29 12 13.15C11.87 13.01 11.79 12.82 11.79 12.63C11.79 12.63 11.79 11.41 11.79 11.41C11.79 11.21 11.87 11.02 12 10.88C12.13 10.75 12.31 10.67 12.5 10.67ZM10.25 4.67C10.26 4.63 10.28 4.6 10.31 4.57C10.34 4.55 10.37 4.53 10.4 4.52C10.43 4.5 10.47 4.49 10.5 4.49C10.54 4.49 10.57 4.5 10.6 4.52C11.46 5.1 12.46 5.41 13.48 5.42C13.84 5.41 14.21 5.37 14.56 5.3C14.58 5.29 14.59 5.29 14.61 5.29C14.63 5.29 14.64 5.29 14.66 5.3C14.67 5.31 14.68 5.33 14.69 5.34C14.7 5.36 14.7 5.38 14.71 5.4C14.71 5.75 14.64 6.1 14.5 6.41C14.36 6.73 14.15 7.02 13.89 7.24C13.64 7.47 13.34 7.64 13.02 7.73C12.69 7.82 12.35 7.84 12.02 7.79C11.69 7.73 11.37 7.6 11.1 7.4C10.82 7.2 10.59 6.95 10.41 6.65C10.24 6.35 10.13 6.01 10.1 5.66C10.06 5.31 10.1 4.96 10.21 4.63C10.21 4.63 10.25 4.67 10.25 4.67Z"/></svg>';
const HM_FEAT=[
 ['مسارات تدريبية','مسار مرتّب لكل وظيفة: تعرف ما تدرسه أولًا وما يليه، بدل أن تختار على عمياء.',
  '<path d="M4 7h16M4 12h10M4 17h7"/>'],
 ['دورات حضورية','تُعلَن مقاعدها، وترشَّح لها أو تسجّل بنفسك، ويصلك إشعار بموعدها ومكانها.',
  '<path d="M8 2v4M16 2v4M3 10h18"/><rect x="3" y="5" width="18" height="16" rx="2"/>'],
 ['مكتبة مسجّلة','دروس مصوّرة ومواد للقراءة، تتابعها متى ما توفّر وقتك، ويُحفظ موضعك.',
  '<path d="M3 5.5A2.5 2.5 0 0 1 5.5 3H11v18H5.5A2.5 2.5 0 0 1 3 18.5z"/><path d="M21 5.5A2.5 2.5 0 0 0 18.5 3H13v18h5.5a2.5 2.5 0 0 0 2.5-2.5z"/>'],
 ['قياس الأثر','اختبار قبلي وبعدي، واستبانة رضا، وتقييم رئيسك بعد مدة — فيُعرف أثر التدريب لا حضوره.',
  '<path d="M3 3v18h18"/><path d="m7 15 4-5 3 3 4-6"/>'],
 ['سجل ساعاتك','كل ساعة اعتُمدت لك محفوظة في مكان واحد، مع شهاداتها، جاهزة للطباعة.',
  '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/>'],
 ['شهادات موثّقة','لكل شهادة رقم ورابط تحقّق، فيستطيع من يطلبها التثبّت منها بنفسه.',
  '<circle cx="12" cy="9" r="5"/><path d="M8.5 13.5 7 21l5-2.2L17 21l-1.5-7.5"/>']
];
const HM_WHO=[
 ['الموظف','يرى ما يخصّه: دوراته وساعاته وشهاداته، ومهاراته وأين ينقصه تدريب.','user'],
 ['الرئيس المباشر','يرشّح فريقه، ويعتمد طلباتهم، ويقيّم أثر التدريب على أدائهم.','users'],
 ['المدرب','يبني محتواه وأسئلته، ويتابع من أكمل دوراته ونتائجهم.','mic'],
 ['إدارة التدريب','تخطّط وتقيس: الخطة السنوية، والمؤشرات، والتقارير، واعتماد الساعات.','chart']
];
const HM_WHO_IC={
 user:'<circle cx="12" cy="8" r="4"/><path d="M4.5 21a7.5 7.5 0 0 1 15 0"/>',
 users:'<circle cx="9" cy="8" r="3.4"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><path d="M16 5.2a3.4 3.4 0 0 1 0 5.6"/><path d="M18 14.4A6.5 6.5 0 0 1 21.5 20"/>',
 mic:'<rect x="9" y="2" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0"/><path d="M12 18v4"/>',
 chart:'<path d="M3 3v18h18"/><rect x="7" y="11" width="3" height="6"/><rect x="12.5" y="7" width="3" height="10"/><rect x="18" y="13" width="3" height="4"/>'
};
const HM_FAQ=[
 ['كيف أدخل إلى المنصة؟','ببريدك الرسمي في الجمعية (‎@qb.org.sa‎) وكلمة المرور التي زوّدك بها مسؤول النظام. والموظفون والمدربون يدخلون من الباب نفسه.'],
 ['نسيت كلمة المرور، ماذا أفعل؟','راسل مسؤول النظام على admin@qb.org.sa من بريدك الرسمي، فيصدر لك كلمة مؤقتة تغيّرها عند أول دخول. والزرّ في شاشة الدخول يذكّرك بالعنوان، ولا يرسل طلبًا نيابةً عنك.'],
 ['هل الساعات التي أسجّلها معتمدة؟','نعم. الساعة تُحتسب بعد إكمال متطلبات الدورة واجتياز اختبارها، وتُضاف إلى سجلك باعتماد إدارة التدريب.'],
 ['هل تُحتسب المشاهدة خارج المنصة؟','لا. مشاهدة الدرس تُحتسب داخل المنصة فقط، لأن التقدّم يُقاس من المشغّل نفسه.'],
 ['دخلت دورة خارج الجمعية، هل أوثّقها هنا؟','نعم، من «الدورات الخارجية» ترفع شهادتك ويعتمدها رئيسك المباشر ثم إدارة التدريب.']
];
function hmNum(v){
  if(v==null)return '<span class="hm-sk"></span>';
  try{return new Intl.NumberFormat('ar-SA-u-nu-latn').format(v)}catch(e){return String(v)}
}
/* الأقسام تظهر حين تصل إليها، لا كلها دفعة واحدة عند التحميل */
/* الأرقامُ تعدُّ من الصفر مرّةً واحدة حين تصل، لا في كل إعادة رسم */
function hmCount(){
  if(S._hmCnt)return;
  const bs=[...document.querySelectorAll('.hm-stat b[data-n]')].filter(b=>b.dataset.n!=='');
  if(!bs.length)return; S._hmCnt=1;
  if(matchMedia('(prefers-reduced-motion:reduce)').matches)return;
  bs.forEach(b=>{const n=+b.dataset.n;if(!n)return;const t0=performance.now(),D=1500;
    const f=t=>{const k=Math.min(1,(t-t0)/D),e=1-Math.pow(1-k,3);
      b.textContent=hmNum(Math.round(n*e));if(k<1)requestAnimationFrame(f)};
    b.textContent=hmNum(0);requestAnimationFrame(f)});
}
/* الأسئلة تنفتح وتنطوي بانسياب بدل القفز: نحرّك ارتفاع الصندوق بين حاليه */
function hmAcc(){
  document.querySelectorAll('.hm-acc details').forEach(d=>{
    if(d._acc)return;d._acc=1;
    const s=d.querySelector('summary'),p=d.querySelector('p');
    s.addEventListener('click',e=>{
      if(matchMedia('(prefers-reduced-motion:reduce)').matches)return;
      e.preventDefault();
      const from=d.offsetHeight,opening=!d.open||d._shut;
      if(d._an){d._an.cancel();d._an=null}
      if(d._fd){d._fd.cancel();d._fd=null}
      d._shut=!opening;d.classList.toggle('shut',!opening);
      if(opening)d.open=true;
      const to=opening?d.offsetHeight:s.offsetHeight+(d.offsetHeight-d.clientHeight);
      const an=d.animate({height:[from+'px',to+'px']},{duration:opening?320:260,easing:'cubic-bezier(.4,0,.2,1)'});
      d._fd=p.animate({opacity:opening?[0,1]:[1,0],transform:opening?['translateY(-6px)','none']:['none','translateY(-4px)']},
        {duration:opening?300:180,delay:opening?60:0,easing:'ease-out',fill:'both'});
      d._an=an;
      an.onfinish=()=>{d._an=null;if(d._fd){d._fd.cancel();d._fd=null}
        if(!opening){d.open=false;d._shut=false;d.classList.remove('shut')}};
    });
  });
}
function attachHome(){
  hmCount();hmAcc();
  if(HMIO){HMIO.disconnect();HMIO=null}
  const els=document.querySelectorAll('.hm-rv');
  if(!els.length)return;
  if(!('IntersectionObserver' in window)||matchMedia('(prefers-reduced-motion:reduce)').matches){
    els.forEach(e=>e.classList.add('in'));return;
  }
  HMIO=new IntersectionObserver((rows,o)=>{
    rows.forEach(r=>{if(r.isIntersecting){r.target.classList.add('in');o.unobserve(r.target)}})
  },{rootMargin:'0px 0px -12% 0px',threshold:.08});
  els.forEach(e=>HMIO.observe(e));
}
let HMIO=null;
function homeView(){
  const st=S.pub||{};
  const ALL=[['courses','دورة ومادة تدريبية'],['tracks','مسار تدريبي'],
             ['hours','ساعة تدريبية'],['certs','شهادة صادرة']];
  // قبل وصول الأرقام نعرض الأربع كهياكل؛ بعد وصولها نُسقط ما قيمته صفر
  const cards=S.pub?ALL.filter(([k])=>+st[k]>0):ALL;
  return `<div class="hm${cards.length?'':' hm-bare'}">
 <span class="hm-pat" aria-hidden="true"></span>
 <header class="hm-top">
  <button class="hm-brand" type="button" data-act="to-home" aria-label="منصة دال — الرئيسية">
   <img src="/dal.svg?v=2" alt=""><b>منصة دال</b></button>
  <nav class="hm-nav" aria-label="أقسام الصفحة">
   <a href="#hm-steps">الخطوات</a><a href="#hm-feat">ما تجده</a>
   <a href="#hm-who">لمن المنصة</a><a href="#hm-faq">أسئلة</a>
  </nav>
  <button class="hm-login" data-act="to-login">تسجيل الدخول
   <svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12H5"/><path d="m11 18-6-6 6-6"/></svg></button>
 </header>

 <section class="hm-hero">
  <div class="hm-hbg"><span class="hm-mesh"></span><span class="hm-glow a"></span><span class="hm-glow b"></span></div>
  <div class="hm-in hm-hwrap">
   <div class="hm-copy">
    <span class="hm-eye"><i></i>الجمعية الخيرية لتحفيظ القرآن الكريم ببريدة</span>
    <h1><span class="hm-chip"><span class="hm-cd">خطوتك <br>القادمــة</span><span class="hm-cm">خطوتك القادمة</span></span><em>تبدأ هنا</em></h1>
    <p>استعرض المسارات والدورات، وتابع ساعاتك وشهاداتك، من مكان واحد.</p>
    <button class="hm-cta" data-act="to-login">ابدأ الآن
     <svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12H5"/><path d="m11 18-6-6 6-6"/></svg></button>
   </div>
   <div class="hm-shot"><img class="ph" src="/img/hero-stairs.jpg" alt="درجٌ يصعد إلى باب مضيء" loading="eager" fetchpriority="high" width="1100" height="1554"></div>
  </div>
 </section>

 ${cards.length?`<section class="hm-in hm-stats" style="--n:${cards.length}" aria-label="أرقام المنصة">
  ${cards.map(([k,l],i)=>`<div class="hm-stat" style="--d:${i*70}ms"><b data-n="${S.pub?(+st[k]||0):''}">${hmNum(st[k])}</b><span>${l}</span></div>`).join('')}
 </section>`:''}

 <section class="hm-in hm-gal" aria-label="من حلقات الجمعية">
  ${[['gal-5',0,'50% 45%'],['gal-4',1,'60% 50%'],['gal-3',2,'34% 50%'],['gal-2',1,'40% 50%'],['gal-1',0,'45% 60%']].map(([f,o,pos],i)=>
    `<figure class="hm-g o${o}" style="--d:${i*80}ms"><img src="/img/${f}.jpg" alt="" loading="lazy" style="object-position:${pos}"></figure>`).join('')}
 </section>

 ${(st.honors||[]).length?`<section class="hm-in hm-honors" id="hm-honors" aria-label="أتمّوا مؤخرًا">
  <h2 class="hm-rv">أتمّوا مؤخرًا</h2>
  <div class="hm-hrow">${st.honors.map((h,i)=>`<article class="hm-honor" style="--d:${i*60}ms">
   <span class="hm-hi" aria-hidden="true"><svg viewBox="0 0 24 24"><circle cx="12" cy="9" r="5"/><path d="M8.5 13.5 7 21l5-2.2L17 21l-1.5-7.5"/></svg></span>
   <b>${esc(h.name)}</b><span>${esc(h.what)}</span></article>`).join('')}</div>
 </section>`:''}

 <section class="hm-in hm-steps" id="hm-steps">
  <h2 class="hm-rv">أربع خطوات، لا أكثر</h2>
  <div class="hm-grid">
   ${HM_STEPS.map(([t,d,ic],i)=>`<article class="hm-step"><span class="hm-badge2">${ic}</span>
    <h3>${t}</h3><p>${d}</p></article>`).join('')}
  </div>
 </section>

 <section class="hm-band" id="hm-feat">
  <div class="hm-in">
   <h2 class="hm-rv">ما الذي تجده في المنصة</h2>
   <p class="hm-lede hm-rv">ليست مكتبة دورات فحسب؛ هي دورة كاملة من اختيار ما تحتاجه إلى إثبات أنك أتقنته.</p>
   <div class="hm-grid3">
    ${HM_FEAT.map(([t,d,ic],i)=>`<article class="hm-card hm-rv" style="--d:${i*60}ms">
      <h3><b class="hm-no">${String(i+1).padStart(2,'0')}</b>${t}</h3><p>${d}</p></article>`).join('')}
   </div>
  </div>
 </section>

 <section class="hm-in hm-who" id="hm-who">
  <div class="hm-who-art" aria-hidden="true"><span class="q">؟</span>
   <span class="o a"></span><span class="o b"></span></div>
  <div class="hm-who-main">
   <h2 class="hm-rv"><span>لمن هذه<br>المنصــة</span></h2>
   <p class="hm-lede hm-rv">لكل صفة بابها وصلاحيتها؛<br>لا يرى أحد ما لا يخصّـــه.</p>
   <div class="hm-grid4">
    ${HM_WHO.map(([t,d,k],i)=>`<article class="hm-who-c hm-rv" style="--d:${i*60}ms">
      <h3>${HM_WHO_SVG}<span>${t}</span></h3><p>${d}</p></article>`).join('')}
   </div>
  </div>
 </section>

 <section class="hm-band alt" id="hm-faq">
  <div class="hm-in hm-faq">
   <h2 class="hm-rv">أسئلة متكرّرة</h2>
   <div class="hm-acc">
    ${HM_FAQ.map(([q,a],i)=>`<details class="hm-rv" style="--d:${i*45}ms"><summary>${q}
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg></summary><p>${a}</p></details>`).join('')}
   </div>
  </div>
 </section>

 <section class="hm-cta-band">
  <span class="hm-orn s"></span><span class="hm-orn e"></span>
  <div class="hm-in hm-rv">
   <h2>خطوتك القادمة على بُعد تسجيل دخول</h2>
   <p>ادخل ببريدك الرسمي، وابدأ من حيث توقّفت.</p>
   <button class="hm-cta" data-act="to-login">تسجيل الدخول
    <svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12H5"/><path d="m11 18-6-6 6-6"/></svg></button>
  </div>
 </section>

 <footer class="hm-foot">
  <div class="hm-soc" aria-label="حسابات الجمعية">
   ${[['تيك توك','M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.15 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07z','https://www.tiktok.com/@tqb_org'],
      ['إكس','M18.901 1.153h3.68l-8.04 9.19L24 22.846h-7.406l-5.8-7.584-6.638 7.584H.474l8.6-9.83L0 1.154h7.594l5.243 6.932ZM17.61 20.644h2.039L6.486 3.24H4.298Z','https://x.com/tqb_org'],
      ['إنستغرام','M8 2h8a6 6 0 0 1 6 6v8a6 6 0 0 1-6 6H8a6 6 0 0 1-6-6V8a6 6 0 0 1 6-6zM8 4.1A3.9 3.9 0 0 0 4.1 8v8A3.9 3.9 0 0 0 8 19.9h8a3.9 3.9 0 0 0 3.9-3.9V8A3.9 3.9 0 0 0 16 4.1zM12 6.9a5.1 5.1 0 1 1 0 10.2 5.1 5.1 0 0 1 0-10.2zm0 2.1a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM17.4 5.3a1.35 1.35 0 1 1 0 2.7 1.35 1.35 0 0 1 0-2.7z','https://www.instagram.com/tqb_org'],
      ['يوتيوب','M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z','https://www.youtube.com/@thfezQuran'],
      ['سناب شات','M12.206.793c.99 0 4.347.276 5.93 3.821.529 1.193.403 3.219.299 4.847l-.003.06c-.012.18-.022.345-.03.51.075.045.203.09.401.09.3-.016.659-.12 1.033-.301.165-.088.344-.104.464-.104.182 0 .359.029.509.09.45.149.734.479.734.838.015.449-.39.839-1.213 1.168-.089.029-.209.075-.344.119-.45.135-1.139.36-1.333.81-.09.224-.061.524.12.868l.015.015c.06.136 1.526 3.475 4.791 4.014.255.044.435.27.42.509 0 .075-.015.149-.045.225-.24.569-1.273.988-3.146 1.271-.059.091-.12.375-.164.57-.029.179-.074.36-.134.553-.076.271-.27.405-.555.405h-.03c-.135 0-.313-.031-.538-.074-.36-.075-.765-.135-1.273-.135-.3 0-.599.015-.913.074-.6.104-1.123.464-1.723.884-.853.599-1.826 1.288-3.294 1.288-.06 0-.119-.015-.18-.015h-.149c-1.468 0-2.427-.675-3.279-1.288-.599-.42-1.107-.779-1.707-.884-.314-.045-.629-.074-.928-.074-.54 0-.958.089-1.272.149-.211.043-.391.074-.54.074-.374 0-.523-.224-.583-.42-.061-.192-.09-.389-.135-.567-.046-.181-.105-.494-.166-.57-1.918-.222-2.95-.642-3.189-1.226-.031-.063-.052-.15-.055-.225-.015-.243.165-.465.42-.509 3.264-.54 4.73-3.879 4.791-4.02l.016-.029c.18-.345.224-.645.119-.869-.195-.434-.884-.658-1.332-.809-.121-.029-.24-.074-.346-.119-1.107-.435-1.257-.93-1.197-1.273.09-.479.674-.793 1.168-.793.146 0 .27.029.383.074.42.194.789.3 1.104.3.234 0 .384-.06.465-.105l-.046-.569c-.098-1.626-.225-3.651.307-4.837C7.392 1.077 10.739.807 11.727.807l.419-.015h.06z','https://snapchat.com/t/aKnYILbl']]
     .map(([n,d,u],i)=>`<a class="hm-s hm-s${i}" href="${u}" target="_blank" rel="noopener noreferrer" title="${n}" aria-label="حساب الجمعية في ${n}"><svg viewBox="0 0 24 24" aria-hidden="true"><path fill-rule="evenodd" d="${d}"/></svg></a>`).join('')}
  </div>
  <span class="hm-fn">منصة دال</span>
  <b>الجمعية الخيرية لتحفيظ القرآن الكريم ببريدة</b>
  <span class="hm-fc">إدارة التطوير والتدريب · جميع الحقوق محفوظة ${new Date().getFullYear()}</span>
  <span class="sig">Powered by Abdulrahman Alomar</span>
 </footer>
</div>`;
}
/* الجوال: الرحلة نفسها أفقية — الرأسية تأكل 354px من شاشة 844px */
function hmPathRow(){
  const D='M295 36C268 36 239 48 212 48 185 48 156 36 129 36 102 36 73 48 46 48';
  const N=[[295,36,'المسار'],[212,48,'الدورة'],[129,36,'الاختبار'],[46,48,'الشهادة']];
  return `<svg class="hm-journey row" viewBox="0 0 340 104" role="img" aria-label="رحلة المتدرّب: المسار ثم الدورة ثم الاختبار ثم الشهادة">
  <path id="hmTrackR" d="${D}" fill="none" stroke="rgba(255,255,255,.22)" stroke-width="2" stroke-linecap="round"/>
  <path class="hm-draw" d="${D}" pathLength="1" fill="none" stroke="rgba(255,255,255,.75)" stroke-width="2" stroke-linecap="round"/>
  <circle class="hm-spark" r="4" fill="#9DDAE5">
   <animateMotion dur="9s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1" keyTimes="0;1"><mpath href="#hmTrackR" xlink:href="#hmTrackR"/></animateMotion>
  </circle>
  ${N.map(([x,y,l],i)=>`<g class="hm-node" style="--d:${700+i*220}ms">
    <circle cx="${x}" cy="${y}" r="23" fill="#fff"/>
    <g transform="translate(${x-9.5} ${y-9.5}) scale(.79)" fill="none" stroke="#007497" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${HM_PICS[i]}</g>
    <text x="${x}" y="${y+40}" text-anchor="middle">${l}</text></g>`).join('')}
 </svg>`;
}
const HM_PICS=['<path d="M4 7h16M4 12h10M4 17h7"/>',
  '<path d="M3 5.5A2.5 2.5 0 0 1 5.5 3H11v18H5.5A2.5 2.5 0 0 1 3 18.5z"/><path d="M21 5.5A2.5 2.5 0 0 0 18.5 3H13v18h5.5a2.5 2.5 0 0 0 2.5-2.5z"/>',
  '<path d="M9 11l2.5 2.5L16 9"/><path d="M5 4h14v16l-7-3-7 3z"/>',
  '<circle cx="12" cy="9" r="5"/><path d="M8.5 13.5 7 21l5-2.2L17 21l-1.5-7.5"/>'];
/* رحلة المتدرّب: مسار واحد يُرسم، وأربع محطات تظهر تباعًا، ونقطة تسير عليه */
function hmPath(){
  const D='M62 52C146 52 236 80 236 140 236 204 78 188 78 252 78 312 168 302 232 356';
  const N=[[62,52,'المسار'],[236,140,'الدورة'],[78,252,'الاختبار'],[232,356,'الشهادة']];
  const IC=['<path d="M4 7h16M4 12h10M4 17h7"/>',
            '<path d="M3 5.5A2.5 2.5 0 0 1 5.5 3H11v18H5.5A2.5 2.5 0 0 1 3 18.5z"/><path d="M21 5.5A2.5 2.5 0 0 0 18.5 3H13v18h5.5a2.5 2.5 0 0 0 2.5-2.5z"/>',
            '<path d="M9 11l2.5 2.5L16 9"/><path d="M5 4h14v16l-7-3-7 3z"/>',
            '<circle cx="12" cy="9" r="5"/><path d="M8.5 13.5 7 21l5-2.2L17 21l-1.5-7.5"/>'];
  return `<svg class="hm-journey" viewBox="0 0 330 432" role="img" aria-label="رحلة المتدرّب: المسار ثم الدورة ثم الاختبار ثم الشهادة">
  <path id="hmTrack" d="${D}" fill="none" stroke="rgba(255,255,255,.22)" stroke-width="2" stroke-linecap="round"/>
  <path class="hm-draw" d="${D}" pathLength="1" fill="none" stroke="rgba(255,255,255,.75)" stroke-width="2" stroke-linecap="round"/>
  <circle class="hm-spark" r="4.5" fill="#9DDAE5">
   <animateMotion dur="9s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1" keyTimes="0;1"><mpath href="#hmTrack" xlink:href="#hmTrack"/></animateMotion>
  </circle>
  ${N.map(([x,y,l],i)=>`<g class="hm-node" style="--d:${900+i*260}ms">
    <circle cx="${x}" cy="${y}" r="30" fill="#fff"/>
    <g transform="translate(${x-11} ${y-11}) scale(.92)" fill="none" stroke="#007497" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${IC[i]}</g>
    <text x="${x}" y="${y+48}" text-anchor="middle">${l}</text></g>`).join('')}
 </svg>`;
}
"""+_lv,1)

# زرّ الرجوع من الدخول إلى الرئيسية
_lgw='<main class="lg-wrap">'
assert _lgw in h
h=h.replace(_lgw,r"""<button class="lg-back" data-act="to-home"><svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14"/><path d="m13 6 6 6-6 6"/></svg>الرئيسية</button>
 """+_lgw,1)

# البوّابة: الرئيسية قبل الدخول
_dr="$('#root').innerHTML=S.me&&U(S.me)?shell():loginView();"
assert _dr in h, 'draw root'
h=h.replace(_dr,"$('#root').innerHTML=S.me&&U(S.me)?shell():(S.gate==='login'?loginView():homeView());\n  if(!S.me&&S.gate!=='login')attachHome();",1)

# إجراءات التنقّل بين البوّابة والدخول
_pact=" portal(t){S.portal=t.dataset.p;draw()},"
assert _pact in h, 'portal act'
h=h.replace(_pact,_pact+r"""
 'to-login'(){S.gate='login';draw();window.scrollTo({top:0})},
 'to-home'(){S.gate='home';draw();window.scrollTo({top:0})},""",1)

# الإقلاع: زائر بلا جلسة يرى الرئيسية ويُجلب لها أرقامها
_boot="catch(e){S.booting=false;draw()}"
assert _boot in h, 'boot catch'
h=h.replace(_boot,"catch(e){S.booting=false;draw();loadPublicStats()}",1)

# رابط مباشر للدخول

# 14ب) تنسيق الشاشة الرئيسية
_m14='/* ===== شاشة الدخول ===== */'
assert _m14 in h, 'marker 14'
h=h.replace(_m14,r"""/* ===== الشاشة الرئيسية العامة ===== */
.hm{min-height:100vh;min-height:100dvh;display:flex;flex-direction:column;background:var(--paper);color:var(--ink)}
.hm-in{width:100%;max-width:1320px;margin-inline:auto;
 padding-inline:max(20px,env(safe-area-inset-left,0px)) max(20px,env(safe-area-inset-right,0px))}

/* الشريط العلوي */
.hm-top{position:sticky;top:0;z-index:20;display:flex;align-items:center;justify-content:space-between;gap:12px;
 padding:10px max(16px,env(safe-area-inset-right,0px)) 10px max(16px,env(safe-area-inset-left,0px));
 padding-top:calc(10px + env(safe-area-inset-top,0px));
 background:rgba(251,250,247,.86);-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px);
 border-bottom:1px solid rgba(7,44,73,.08)}
.hm-brand{display:flex;flex-direction:row;align-items:center;gap:9px;text-decoration:none;color:var(--navy)}
.hm-brand img{height:34px;width:auto}
.hm-brand b{font-family:'Noto Kufi Arabic','Readex Pro',Tahoma,sans-serif;font-size:19px;color:var(--teal);white-space:nowrap}
.hm-login{display:inline-flex;align-items:center;gap:8px;min-height:42px;padding:0 18px;border-radius:11px;
 background:var(--teal);color:#fff;font-weight:700;font-size:14.5px;box-shadow:0 2px 10px rgba(0,116,151,.26);
 transition:background .18s ease,transform .18s ease,box-shadow .18s ease}
.hm-login:hover{background:var(--teal-d);transform:translateY(-1px);box-shadow:0 6px 18px rgba(0,116,151,.3)}
.hm-login .i{width:17px;height:17px;stroke:currentColor;fill:none;stroke-width:2.1;stroke-linecap:round;stroke-linejoin:round}

/* البطل */
.hm-hero{position:relative;overflow:hidden;color:#fff;
 background:linear-gradient(155deg,#0B3A5E 0%,var(--navy) 46%,#04223A 100%)}
.hm-hbg{position:absolute;inset:0;pointer-events:none;overflow:hidden}
.hm-mesh{position:absolute;inset:0;background:url("/brand-mesh-l.svg") 0 0/210px;opacity:.045;filter:invert(1)}
.hm-glow{position:absolute;border-radius:50%;filter:blur(90px)}
.hm-glow.a{width:58vmin;height:58vmin;background:#0E6E90;opacity:.5;top:-22%;inset-inline-end:-14%}
.hm-glow.b{width:40vmin;height:40vmin;background:#9DDAE5;opacity:.14;bottom:-20%;inset-inline-start:-10%}
.hm-hwrap{position:relative;z-index:1;display:grid;grid-template-columns:1fr .92fr;align-items:center;gap:28px;
 padding-block:clamp(36px,6vw,70px) clamp(76px,9vw,104px)}
.hm-bare .hm-hwrap{padding-bottom:clamp(40px,6vw,72px)}
.hm-eye{display:inline-flex;align-items:center;gap:10px;font-size:13px;color:var(--sky);letter-spacing:.02em}
.hm-eye i{display:block;width:26px;height:1.5px;background:var(--sky);opacity:.8}
.hm-copy h1{font-family:var(--display);font-size:clamp(32px,6vw,52px);font-weight:700;line-height:1.28;margin:14px 0 0;
 text-wrap:balance}
.hm-copy h1 em{font-style:normal;color:var(--sky)}
.hm-copy p{margin:14px 0 0;font-size:clamp(15px,1.7vw,17px);line-height:1.8;color:rgba(255,255,255,.82);max-width:46ch}
.hm-cta{display:inline-flex;align-items:center;gap:10px;margin-top:26px;min-height:50px;padding:0 24px;border-radius:13px;
 background:#fff;color:var(--navy);font-weight:700;font-size:15.5px;box-shadow:0 10px 26px rgba(0,0,0,.2);
 transition:transform .2s cubic-bezier(.2,.8,.3,1),box-shadow .2s ease}
.hm-cta:hover{transform:translateY(-2px);box-shadow:0 16px 34px rgba(0,0,0,.26)}
.hm-cta .i{width:18px;height:18px;stroke:currentColor;fill:none;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round}

/* الرحلة */
.hm-journey{width:100%;max-width:340px;justify-self:center;height:auto;overflow:visible}
.hm-journey text{font-family:var(--font);font-size:13.5px;font-weight:600;fill:rgba(255,255,255,.9)}
.hm-node circle{filter:drop-shadow(0 6px 14px rgba(0,0,0,.22))}

/* الأرقام */
.hm-stats{display:grid;grid-template-columns:repeat(var(--n,4),minmax(0,1fr));gap:14px;margin-top:clamp(-64px,-6vw,-48px);
 position:relative;z-index:2}
.hm-stat{background:#fff;border:1px solid rgba(7,44,73,.07);border-radius:16px;padding:18px 16px;text-align:center;
 box-shadow:0 8px 28px rgba(7,44,73,.08)}
.hm-stat b{display:block;font-family:var(--display);font-size:clamp(24px,3.4vw,34px);font-weight:700;color:var(--navy);line-height:1.2}
.hm-stat span{display:block;margin-top:5px;font-size:12.5px;color:var(--ink-3)}
.hm-sk{display:inline-block;width:52px;height:.82em;border-radius:5px;vertical-align:-.05em;
 background:linear-gradient(90deg,var(--sand) 25%,var(--sand-2) 50%,var(--sand) 75%) 0 0/240% 100%;
 animation:hmSk 1.3s linear infinite}
@keyframes hmSk{to{background-position:-240% 0}}

/* الخطوات */
.hm-steps{padding-block:clamp(44px,6vw,70px)}
.hm-steps h2{font-family:var(--display);font-size:clamp(24px,3.9vw,42px);font-weight:700;color:var(--navy);
 text-align:center;margin:0 0 clamp(22px,3vw,34px)}
.hm-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:16px}
.hm-step{position:relative;background:var(--sand-2);border:1px solid rgba(7,44,73,.06);border-radius:16px;padding:22px 18px 20px;
 transition:transform .22s cubic-bezier(.2,.8,.3,1),box-shadow .22s ease,background .22s ease}
.hm-step:hover{transform:translateY(-3px);background:#fff;box-shadow:0 12px 30px rgba(7,44,73,.09)}
.hm-n{position:absolute;top:14px;inset-inline-end:16px;font-family:var(--display);font-size:30px;font-weight:700;
 color:var(--sky);opacity:.5;line-height:1}
.hm-ic{width:26px;height:26px;stroke:var(--teal);fill:none;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
.hm-step h3{margin:12px 0 6px;font-size:16px;font-weight:700;color:var(--navy)}
.hm-step p{margin:0;font-size:13.5px;line-height:1.75;color:var(--ink-2)}

.hm-foot{margin-top:auto;text-align:center;font-size:11.5px;line-height:1.9;color:var(--ink-3);
 border-top:1px solid rgba(7,44,73,.07);
 padding:20px max(20px,env(safe-area-inset-right,0px)) calc(20px + env(safe-area-inset-bottom,0px)) max(20px,env(safe-area-inset-left,0px))}
.hm-foot b{display:block;font-weight:600;color:var(--ink-2);font-size:12.5px}

/* ===== تصميم الاتصال المؤسسي للصفحة العامة ===== */
/* البطل: صورةُ الدرج داخل البطاقة، والعنوانُ شارةٌ فوق كلمةٍ كبيرة */
.hm-chip{display:inline-block;background:var(--teal);color:#fff;border-radius:14px;
 padding:.12em .44em .2em;font-size:.46em;font-weight:600;line-height:1.35;margin-bottom:.12em}
.hm-copy h1{display:flex;flex-direction:column;align-items:flex-start;gap:2px}
.hm-copy h1 em{font-size:1.18em;line-height:1.05}
/* البطلُ بطاقةٌ مستديرة داخل الصفحة، والصورةُ تملأ نصفها من حافةٍ إلى
   حافة كما في التصميم — لا إطارًا صغيرًا يطفو داخلها. */
/* البطاقةُ تحاذي بقيةَ الأقسام: نفسُ العرض الأقصى ونفسُ الهوامش،
   فلا تمتدُّ عريضةً فوق محتوًى ضيّقٍ على الشاشات الكبيرة. */
.hm-hero{max-width:1320px;width:calc(100% - 2*clamp(14px,2.4vw,30px));
 margin:14px auto 0;border-radius:clamp(18px,2.4vw,26px)}
.hm-hwrap{display:block;position:relative;padding:0;max-width:none;
 min-height:clamp(340px,47vw,690px)}
.hm-shot{position:absolute;left:0;top:0;bottom:0;width:45%;max-width:none;
 border-radius:0;overflow:hidden;box-shadow:none;aspect-ratio:auto}
.hm-shot img{display:block;width:100%;height:100%;object-fit:cover;object-position:50% 62%}
/* حافةُ الصورة تذوب في البطاقة بدل أن تُقطع قطعًا */
.hm-shot::after{background:linear-gradient(90deg,rgba(7,44,73,0) 62%,rgba(10,42,70,.92) 100%)}
/* في RTL تبدأ الكتلةُ من اليمين وحدها؛ ولا هامشَ تلقائيّ، وإلا دُفعت
   يسارًا فوق الصورة. وارتفاعها من min-height الصريح لا من inherit. */
.hm-hwrap>.hm-copy{position:relative;z-index:2;width:55%;margin:0;
 min-height:clamp(340px,47vw,690px);display:flex;flex-direction:column;
 align-items:flex-start;justify-content:center;
 padding:clamp(26px,3.4vw,46px) clamp(24px,3.3vw,48px)}
.hm-hwrap .hm-eye{display:none}
.hm-copy h1{gap:0;margin:0}
.hm-chip{font-size:clamp(18px,2.6vw,38px);border-radius:clamp(10px,1.5vw,22px);
 padding:.32em .54em .4em;line-height:1.3;max-width:5.6em;text-align:start;
 align-self:flex-start}
.hm-copy h1 em{font-size:clamp(46px,10.4vw,150px);line-height:.98;margin-top:-.04em;
 margin-inline-start:-.03em}
.hm-copy p{margin-top:clamp(12px,1.6vw,24px);max-width:none;
 font-size:clamp(14px,1.26vw,18px)}
.hm-cta{margin-top:clamp(16px,2vw,28px)}
.hm-shot::after{content:"";position:absolute;inset:0;
 background:linear-gradient(180deg,rgba(7,44,73,0) 55%,rgba(7,44,73,.42) 100%)}

/* شريط الأرقام: لوحٌ ورقيٌّ واحد بفواصل رفيعة، يتداخل مع البطل */
.hm-stats{background:var(--sand);border-radius:20px;gap:0;margin-top:clamp(-74px,-5.4vw,-52px);
 box-shadow:0 18px 44px -26px rgba(7,44,73,.45);position:relative;z-index:3;max-width:1230px;
 padding:clamp(14px,2vw,22px) clamp(8px,2vw,18px);border:1px solid rgba(7,44,73,.06)}
.hm-stat{background:transparent;border:0;border-radius:0;box-shadow:none;padding:6px 10px;
 position:relative}
.hm-stat+.hm-stat::before{content:"";position:absolute;inset-inline-start:0;top:12%;bottom:12%;
 width:1px;background:rgba(7,44,73,.16)}
.hm-stat:hover{transform:none;box-shadow:none}
.hm-stat b{color:var(--teal)}
.hm-stat span{color:var(--ink-2);font-size:13px}

/* معرض الصور: ارتفاعاتٌ متدرّجة كما في التصميم */
.hm-gal{display:grid;grid-template-columns:repeat(5,minmax(0,clamp(96px,12vw,172px)));
 justify-content:center;gap:clamp(10px,1.4vw,20px);align-items:start;
 margin-top:clamp(40px,5.4vw,64px)}
.hm-g{margin:0;border-radius:16px;overflow:hidden;aspect-ratio:3/4;
 box-shadow:0 10px 26px -14px rgba(7,44,73,.4)}
.hm-g.o1{margin-top:-26px}
.hm-g.o2{margin-top:-52px}
.hm-g img{width:100%;height:100%;object-fit:cover;display:block}

/* الخطوات الأربع: إزاحةٌ متناوبة كما في التصميم */
.hm-grid>.hm-step:nth-child(2n){margin-top:30px}
/* الخطواتُ الأربع: بطاقةٌ بيضاء وشارةٌ فيروزيةٌ معلّقةٌ على حافتها،
   ورقمُ الخطوة كان سماويًّا على ورقيّ — تباينُه ١.٤، أي لا يُرى. */
.hm-step{background:var(--sand-2);border-color:rgba(7,44,73,.07);padding:36px 20px 24px;
 box-shadow:0 10px 26px -20px rgba(7,44,73,.35);overflow:visible}
.hm-step .hm-ic{display:grid;place-items:center;position:absolute;top:-23px;
 inset-inline-end:18px;width:50px;height:50px;padding:12px;border-radius:15px;
 background:var(--sky);stroke:var(--teal);box-sizing:border-box;
 box-shadow:0 8px 18px -10px rgba(7,44,73,.45)}
/* الشارةُ على اليمين كما في التصميم، ولا رقمَ في بطاقة الخطوة */
.hm-step .hm-ic{inset-inline-start:18px;inset-inline-end:auto}
.hm-n{display:none}
.hm-step h3{margin-top:6px}
/* وأرقامُ «ما الذي تجده» قبل العنوان، فيروزيةً كما في التصميم */
.hm-card h3{display:flex;align-items:baseline;gap:9px}
.hm-no{color:var(--teal);font-weight:700;font-size:16px;letter-spacing:0}
/* الخطُّ خطُّ عرضٍ رفيعُ الحَرف، فالوزنُ ٤٠٠ في ١٣٫٥px يُقرأ باهتًا
   وإن كان تباينُه نظاميًّا. يُرفَع الوزنُ والحجمُ قليلًا. */
.hm-step p,.hm-card p,.hm-who-c p,.hm-lede,.hm-stat span{font-weight:500}
.hm-step p,.hm-card p,.hm-who-c p{font-size:14.5px;line-height:1.8;color:#3C4B5A}
.hm-lede{font-size:15.5px;color:#3C4B5A}
.hm-stat span{font-size:13.5px;color:#3C4B5A}
.hm-step h3,.hm-card h3,.hm-who-c h3{font-size:17px;font-weight:700}

/* «لمن هذه المنصة»: لوحٌ متدرّجٌ للعنوان، وعلامةُ استفهامٍ كبيرةٌ
   مصمتة، ومعينٌ فيروزيٌّ وزخرفتان — كما في تصميم الاتصال المؤسسي.
   والاستفهامُ في عمود البداية (يمين) والمحتوى في عمود النهاية. */
.hm-who{position:relative;display:grid;grid-template-columns:.78fr 1fr;
 align-items:center;gap:clamp(20px,3vw,46px)}
.hm-who-art{position:relative;min-height:clamp(240px,27vw,390px);display:grid;place-items:center}
.hm-who-art .q{font-family:var(--display);font-weight:700;color:var(--teal);
 font-size:clamp(190px,25vw,350px);line-height:.72;user-select:none}
.hm-who-art .o{position:absolute;width:clamp(46px,5.6vw,82px);aspect-ratio:1;
 background:url("/brand-motif-l.svg") center/contain no-repeat;opacity:.3}
.hm-who-art .o.a{top:6%;inset-inline-start:10%}
.hm-who-art .o.b{bottom:8%;inset-inline-end:8%}
.hm-who-main{min-width:0}
.hm-who h2{position:relative;display:block;text-align:start;margin:0;
 font-size:clamp(26px,4.4vw,58px);line-height:1.22;color:#fff;
 border-radius:clamp(12px,1.6vw,22px);padding:clamp(14px,1.8vw,26px) clamp(18px,2.4vw,34px);
 background:linear-gradient(to left,var(--teal) 38%,#A9D7E3 72%,rgba(169,215,227,0) 100%)}
.hm-who .hm-lede{margin:clamp(14px,2vw,24px) 0 0;max-width:none;text-align:start;
 font-size:clamp(16px,1.9vw,25px);line-height:1.6;color:var(--navy);font-weight:600}
.hm-who .hm-grid4{grid-template-columns:repeat(2,1fr);margin-top:clamp(18px,2.4vw,30px)}
@media(max-width:860px){
 .hm-who{grid-template-columns:1fr}
 .hm-who-art{display:none}
 .hm-who h2{text-align:center;background:var(--teal)}
 .hm-who h2 br,.hm-who .hm-lede br{display:none}
 .hm-who .hm-lede{text-align:center}
}
@media(max-width:520px){.hm-who .hm-grid4{grid-template-columns:1fr}}

/* زخرفتا نداء الختام */
.hm-cta-band{position:relative;overflow:hidden}
.hm-orn{position:absolute;top:50%;transform:translateY(-50%);width:132px;height:152px;
 background:url("/brand-motif.svg") center/contain no-repeat;opacity:.22;pointer-events:none}
.hm-orn.s{inset-inline-start:7%}
.hm-orn.e{inset-inline-end:7%}

/* أيقونات التواصل في التذييل */
.hm-soc{display:flex;justify-content:center;gap:10px;margin-bottom:14px}
.hm-s{display:grid;place-items:center;width:34px;height:34px;border-radius:50%;
 background:var(--navy);color:#fff}
/* شعاراتٌ مملوءةٌ لا مرسومةٌ بالخط: الخطُّ يحوّل شعار X إلى علامة إغلاق */
.hm-s svg{width:16px;height:16px;fill:currentColor;stroke:none}
.hm-s{text-decoration:none;transition:transform .16s ease,background .16s ease}
.hm-s:hover{background:var(--teal);transform:translateY(-2px)}

@media(max-width:860px){
 .hm-hwrap{min-height:0;padding-block:30px 86px}
 .hm-hwrap>.hm-copy{position:static;width:100%;align-items:center;text-align:center;
  padding:0 18px}
 .hm-copy h1{align-items:center}
 .hm-chip{max-width:none}
 .hm-shot{position:relative;left:auto;width:min(300px,78%);margin:18px auto 0;
  aspect-ratio:4/5;border-radius:18px}
 .hm-shot::after{background:linear-gradient(180deg,rgba(7,44,73,0) 60%,rgba(7,44,73,.4) 100%)}
 .hm-gal{grid-template-columns:repeat(3,1fr)}
 .hm-gal .hm-g:nth-child(n+4){display:none}
 .hm-grid>.hm-step:nth-child(2n){margin-top:0}
 .hm-orn{display:none}
}
@media(max-width:520px){
 .hm-gal{grid-template-columns:repeat(2,1fr)}
 .hm-gal .hm-g:nth-child(n+3){display:none}
 .hm-g.o1,.hm-g.o2{margin-top:0}
 .hm-stats{padding:12px 4px;grid-template-columns:repeat(var(--n,3),minmax(0,1fr))}
 .hm-stat{padding:6px 4px}
 .hm-stat span{font-size:11px}
}

/* رجوع من الدخول */
.lg-back{position:absolute;z-index:3;top:calc(14px + env(safe-area-inset-top,0px));
 inset-inline-start:max(14px,env(safe-area-inset-left,0px));
 display:inline-flex;align-items:center;gap:7px;min-height:38px;padding:0 13px;border-radius:10px;
 font-size:13.5px;font-weight:600;color:var(--lg-acc,#007497);background:rgba(255,255,255,.72);
 border:1px solid rgba(7,44,73,.09);-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px)}
.lg-back:hover{background:#fff}
.lg-back .i{width:15px;height:15px;stroke:currentColor;fill:none;stroke-width:2.1;stroke-linecap:round;stroke-linejoin:round}

@media(max-width:860px){
 .hm-hwrap{grid-template-columns:1fr;gap:10px;text-align:center;padding-block:34px 84px}
 .hm-copy p{margin-inline:auto}
 .hm-eye{justify-content:center}
 .hm-journey{max-width:270px;margin-top:10px}
 .hm-stats{grid-template-columns:repeat(var(--n,3),minmax(0,1fr))}
 .hm-nav{display:none}
 .hm-grid3,.hm-grid4{grid-template-columns:repeat(2,1fr)}
 .hm-grid{grid-template-columns:repeat(2,1fr)}
}
@media(max-width:520px){
 .hm-brand b{font-size:17px}.hm-brand img{height:30px}
 .hm-login{padding:0 14px;font-size:14px}
 .hm-grid,.hm-grid3,.hm-grid4{grid-template-columns:1fr}
 .hm-step{padding:18px 16px}
}

/* قائمة الشريط */
.hm-nav{display:flex;align-items:center;gap:4px;margin-inline-start:auto;margin-inline-end:10px}
.hm-nav a{padding:7px 11px;border-radius:9px;font-size:14px;font-weight:600;color:var(--ink-2);text-decoration:none;
 transition:color .16s ease,background .16s ease}
.hm-nav a:hover{color:var(--teal);background:var(--sand-2)}

/* أشرطة الأقسام */
.hm-band{background:var(--sand-2);border-block:1px solid rgba(7,44,73,.06)}
.hm-band.alt{background:var(--paper);border-bottom:0}
.hm-band>.hm-in{padding-block:clamp(44px,6vw,72px)}
.hm-band h2,.hm-faq h2{font-family:var(--display);font-size:clamp(24px,3.9vw,42px);font-weight:700;
 color:var(--navy);text-align:center;margin:0}
/* عنوانُ «لمن هذه المنصة» أبيضُ على لوحه الفيروزي، وكان يُغلَب إذ
   جمعته قاعدةٌ لاحقةٌ مع عناوين الأقسام فصبغته كحليًّا على كحليّ. */
.hm-who h2{font-family:var(--display);font-weight:700;margin:0}
.hm-lede{margin:10px auto 0;max-width:56ch;text-align:center;font-size:14.5px;line-height:1.85;color:var(--ink-2)}
.hm-band .hm-grid3,.hm-who .hm-grid4{margin-top:clamp(24px,3.4vw,38px)}
.hm-grid3{display:grid;grid-template-columns:repeat(3,1fr);gap:16px}
.hm-grid4{display:grid;grid-template-columns:repeat(4,1fr);gap:16px}

.hm-card{background:#fff;border:1px solid rgba(7,44,73,.07);border-radius:16px;padding:22px 20px;
 transition:transform .22s cubic-bezier(.2,.8,.3,1),box-shadow .22s ease}
.hm-card:hover{transform:translateY(-3px);box-shadow:0 14px 32px rgba(7,44,73,.1)}
.hm-badge{display:grid;place-items:center;width:42px;height:42px;border-radius:12px;background:var(--sky-3)}
.hm-badge svg{width:21px;height:21px;stroke:var(--teal);fill:none;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
.hm-card h3{margin:13px 0 6px;font-size:16px;font-weight:700;color:var(--navy)}
.hm-card p{margin:0;font-size:13.5px;line-height:1.8;color:var(--ink-2)}

.hm-who{padding-block:clamp(44px,6vw,72px)}
.hm-who-c{border:1px solid rgba(7,44,73,.09);border-radius:16px;padding:20px 18px;background:var(--paper);
 border-top:3px solid var(--teal)}
.hm-who-c h3{margin:11px 0 6px;font-size:15.5px;font-weight:700;color:var(--navy)}
.hm-who-c p{margin:0;font-size:13px;line-height:1.8;color:var(--ink-2)}

/* أسئلة */
.hm-faq{max-width:780px}
.hm-acc{margin-top:clamp(20px,3vw,30px);display:flex;flex-direction:column;gap:10px}
.hm-acc details{background:var(--sand-2);border:1px solid rgba(7,44,73,.07);border-radius:13px;overflow:hidden}
.hm-acc summary{display:flex;align-items:center;justify-content:space-between;gap:12px;cursor:pointer;
 padding:15px 17px;font-size:14.5px;font-weight:600;color:var(--navy);list-style:none}
.hm-acc summary::-webkit-details-marker{display:none}
.hm-acc summary svg{flex:none;width:18px;height:18px;stroke:var(--teal);fill:none;stroke-width:2.1;
 stroke-linecap:round;stroke-linejoin:round;transition:transform .22s ease}
.hm-acc details[open] summary svg{transform:rotate(180deg)}
.hm-acc details.shut summary svg{transform:none}
.hm-acc details[open] summary{background:#fff}
.hm-acc p{margin:0;padding:0 17px 16px;font-size:13.5px;line-height:1.85;color:var(--ink-2);background:#fff}

/* شريط ختامي */
.hm-cta-band{background:linear-gradient(135deg,#0B3A5E,var(--navy));color:#fff;text-align:center}
.hm-cta-band>.hm-in{padding-block:clamp(40px,5.4vw,64px)}
.hm-cta-band h2{font-family:var(--display);font-size:clamp(20px,3vw,27px);font-weight:700;margin:0}
.hm-cta-band p{margin:10px 0 0;font-size:14.5px;color:rgba(255,255,255,.8)}
.hm-cta-band .hm-cta{margin-top:22px}

html{scroll-behavior:smooth}
section[id]{scroll-margin-top:72px}

/* الحركة */
.hm-rv{opacity:0;transform:translateY(18px)}
.hm-rv.in{opacity:1;transform:none;transition:opacity .62s cubic-bezier(.22,.8,.3,1) var(--d,0ms),transform .62s cubic-bezier(.22,.8,.3,1) var(--d,0ms)}
@media(prefers-reduced-motion:reduce){.hm-rv{opacity:1;transform:none}html{scroll-behavior:auto}}
/* ===== إصلاح النسب ===== */
/* الرحلة: رأسية على الحاسب، أفقية على الجوال */
.hm-journey.row{display:none}
/* متى ما تكدّس العمودان صارت الرأسية هدرًا للارتفاع */
@media(max-width:860px){
 .hm-journey{display:none}
 .hm-journey.row{display:block;max-width:380px;margin-top:4px}
}
@media(max-width:560px){
 .hm-journey.row{max-width:330px;margin-top:2px}
 .hm-journey.row text{font-size:11px}
 .hm-hwrap{padding-block:26px 74px}
 .hm-copy h1{font-size:30px}
 .hm-copy p{font-size:14.5px}
}
/* بطاقتا الأرقام كانتا تُمدّان على العرض كله: رقم واحد في 530px */
.hm-stats{max-width:calc(var(--n,4) * 300px);margin-inline:auto}
.hm-honors{padding-block:clamp(34px,5vw,56px)}
.hm-hrow{display:flex;flex-wrap:wrap;gap:10px;justify-content:center}
.hm-honor{display:flex;align-items:center;gap:10px;background:#fff;border:1px solid #E3DCD1;border-radius:999px;
 padding:9px 16px 9px 12px;box-shadow:0 1px 3px rgba(7,44,73,.06);opacity:0;transform:translateY(8px);
 animation:hmUp .5s var(--d,0ms) both}
.hm-honor b{font-size:14px;color:var(--navy);font-weight:700}
.hm-honor span{font-size:12.5px;color:#6B7A85;max-width:230px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.hm-hi{width:26px;height:26px;border-radius:50%;display:grid;place-items:center;background:rgba(222,164,112,.18);flex:0 0 auto}
.hm-hi svg{width:15px;height:15px;fill:none;stroke:#B9773F;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
@keyframes hmUp{to{opacity:1;transform:none}}
@media(prefers-reduced-motion:reduce){.hm-honor{animation:none;opacity:1;transform:none}}
/* البطل: كان عمودين متباعدين فحُصر عرضه؛ وصار بطاقةً تملؤها الصورة
   نصفًا والنصُّ نصفًا، فيأخذ عرض البطاقة كاملًا. */
.hm-hwrap{max-width:none;margin-inline:0}

/* نقش الهوية «النموذج الأول» ساكنًا خلف الأقسام، كما في شاشة الدخول */
.hm-pat{position:absolute;inset:0;pointer-events:none;z-index:0;
 background:url("/brand-mesh-l.svg") 0 0/172px;opacity:.06}
.hm{position:relative}
/* المحتوى فوق النقش، وأرضيات الأقسام تمرّره بدل أن تحجبه */
.hm-top,.hm-hero,.hm-stats,.hm-steps,.hm-band,.hm-who,.hm-cta-band,.hm-foot{position:relative;z-index:1}
.hm-band{background:rgba(236,230,221,.5)}
.hm-band.alt{background:transparent}

/* تُكتب بعد القواعد الأساسية لأن المتأخر يغلب عند تساوي الأولوية */
@media(max-width:860px){
 .hm-nav{display:none}
 .hm-grid3,.hm-grid4{grid-template-columns:repeat(2,minmax(0,1fr))}
}
@media(max-width:560px){
 .hm-grid3,.hm-grid4{grid-template-columns:minmax(0,1fr)}
}
@media(prefers-reduced-motion:no-preference){
 .hm-copy>*{animation:hmUp .7s cubic-bezier(.22,.8,.3,1) both}
 .hm-eye{animation-delay:.05s}.hm-copy h1{animation-delay:.14s}
 .hm-copy p{animation-delay:.24s}.hm-cta{animation-delay:.34s}
 .hm-draw{stroke-dasharray:1;stroke-dashoffset:1;animation:hmDraw 1.9s cubic-bezier(.4,0,.2,1) .25s forwards}
 .hm-node{opacity:0;transform-box:fill-box;transform-origin:center;animation:hmPop .62s cubic-bezier(.2,.9,.3,1.3) var(--d,0ms) both}
 .hm-stat{animation:hmUp .7s cubic-bezier(.22,.8,.3,1) var(--d,0ms) both}
 .hm-step{animation:hmUp .7s cubic-bezier(.22,.8,.3,1) both}
 .hm-step:nth-child(2){animation-delay:.08s}.hm-step:nth-child(3){animation-delay:.16s}
 .hm-step:nth-child(4){animation-delay:.24s}
}
@media(prefers-reduced-motion:reduce){.hm-spark{display:none}}
@keyframes hmUp{from{opacity:0;transform:translateY(16px)}to{opacity:1;transform:none}}
@keyframes hmFadeIn{from{opacity:0}to{opacity:1}}
@keyframes hmDraw{to{stroke-dashoffset:0}}
@keyframes hmPop{from{opacity:0;transform:scale(.6)}to{opacity:1;transform:scale(1)}}

/* ======================================================================
   مطابقة ملف التصميم (PSD) — الصفحة العامة
   المقاسات مأخوذة من طبقات الملف نفسه بعرض 1440. وحدةُ --u بكسلٌ من
   بكسلات التصميم: تساوي 1px على 1440 فأعرض، وتصغر معه على الأضيق، فتبقى
   النِّسب كما رسمها المصمّم. والنصوص لها حدٌّ أدنى كي لا تصغر حتى تُقرأ بمشقّة.
   ====================================================================== */
@font-face{font-family:"Zunburk";src:url(/font/zunburk-900.woff2) format("woff2");font-weight:900;font-style:normal;font-display:swap}
.hm{--u:clamp(.56px,calc(100vw / 1440),1px);--hd:"Zunburk","Huwiya",system-ui,sans-serif;
 --tl:#007A97;--nv:#072C49;--sk:#9DDAE5;--sd:#ECE6DD;background:#fff;color:var(--nv)}
.hm-pat{display:none}
.hm{overflow-x:clip}
.hm-in{width:calc(1228 * var(--u));max-width:calc(100% - 32px);margin-inline:auto;padding-inline:0}

/* الترويسة: الشعار يمينًا، والقائمة وزرّ الدخول يسارًا */
.hm-top{position:relative;background:transparent;border:0;-webkit-backdrop-filter:none;backdrop-filter:none;
 width:calc(1324 * var(--u));max-width:calc(100% - 28px);margin:0 auto;padding:calc(59 * var(--u)) 0 0;
 padding-top:max(14px,calc(59 * var(--u)),env(safe-area-inset-top,0px));min-height:0}
.hm-brand{gap:calc(12 * var(--u))}
.hm-brand img{height:max(34px,calc(59 * var(--u)))}
.hm-brand b{font-family:var(--font);font-weight:800;font-size:max(20px,calc(40 * var(--u)));color:var(--tl);line-height:1}
.hm-nav{gap:max(14px,calc(36 * var(--u)));margin-inline-end:max(14px,calc(35 * var(--u)))}
.hm-nav a{padding:6px 0;font-size:max(14px,calc(18.5 * var(--u)));font-weight:600;color:var(--nv);background:none!important}
.hm-nav a:hover{color:var(--tl)}
.hm-login{min-height:max(42px,calc(54 * var(--u)));min-width:max(0px,calc(200 * var(--u)));justify-content:center;
 padding:0 max(16px,calc(28 * var(--u)));border-radius:max(11px,calc(14 * var(--u)));background:var(--tl);
 font-size:max(15px,calc(26 * var(--u)));font-weight:600;box-shadow:none}
.hm-login .i{display:none}

/* البطل */
.hm-hero{width:calc(1323 * var(--u));max-width:calc(100% - 28px);margin:calc(26 * var(--u)) auto 0;
 border-radius:max(16px,calc(22 * var(--u)));background:var(--nv)}
.hm-hbg{display:none}
.hm-hwrap{min-height:0;height:calc(714 * var(--u))}
.hm-hero>.hm-hwrap{margin:0;width:100%;max-width:none}
.hm-shot{width:52%;border-radius:0;background:var(--nv)}
/* صورةٌ واحدة تُقَصّ ولا تُمَطّ: الباب قرب أعلاها والدرج يبلغ أسفل البطاقة */
.hm-shot img.ph{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:50% 57%}
.hm-shot::after{z-index:2;background:linear-gradient(90deg,rgba(7,44,73,0) 84%,#072C49 100%)}
.hm-hwrap>.hm-copy{position:absolute;z-index:3;top:0;inset-inline-start:calc(82 * var(--u));width:auto;min-height:0;
 padding:calc(103 * var(--u)) 0 0;align-items:flex-start;justify-content:flex-start}
.hm-copy h1{flex-direction:row;align-items:flex-start;gap:0;font-family:var(--hd)}
.hm-chip{flex:none;width:calc(161 * var(--u));height:calc(249 * var(--u));max-width:none;margin:0;
 padding:calc(10 * var(--u)) calc(12 * var(--u)) 0;border-radius:calc(20 * var(--u));
 background:linear-gradient(180deg,rgba(0,122,151,.92) 0%,rgba(0,122,151,.45) 45%,rgba(0,122,151,0) 100%);
 font-family:var(--hd);font-weight:900;font-size:calc(49 * var(--u));line-height:1.3;color:#fff;text-align:center}
.hm-copy h1 em{font-family:var(--hd);font-weight:900;font-size:calc(221 * var(--u));line-height:1;color:var(--sk);
 margin:calc(46 * var(--u)) 0 calc(-8 * var(--u));white-space:nowrap}
.hm-copy p{margin:calc(11 * var(--u)) 0 0;font-size:max(14px,calc(23.84 * var(--u)));font-weight:400;color:#fff;line-height:1.55}
.hm-copy .hm-cta,.hm-cta-band .hm-cta{margin-top:calc(30 * var(--u));}
.hm-copy .hm-cta{margin-top:calc(38 * var(--u))}
.hm-copy .hm-cta,.hm-cta-band .hm-cta{min-height:max(44px,calc(54 * var(--u)));
 padding:0 max(14px,calc(16 * var(--u)));gap:max(8px,calc(12 * var(--u)));border-radius:max(11px,calc(14 * var(--u)));
 background:#fff;color:var(--tl);font-size:max(15px,calc(26 * var(--u)));font-weight:600;box-shadow:0 14px 30px -18px rgba(0,0,0,.5)}
.hm-cta .i{width:max(18px,calc(27 * var(--u)));height:max(18px,calc(27 * var(--u)))}

/* الأرقام: لوحٌ ورقيٌّ يتداخل مع ذيل البطل، بلا فواصل */
.hm-stats{width:calc(1130 * var(--u));max-width:calc(100% - 48px);margin:calc(-90 * var(--u)) auto 0;
 min-height:calc(200 * var(--u));padding:0 calc(66 * var(--u));align-content:center;
 background:var(--sd);border:1px solid rgba(7,44,73,.07);border-radius:max(14px,calc(18 * var(--u)));
 box-shadow:0 calc(22 * var(--u)) calc(48 * var(--u)) rgba(7,44,73,.14),0 2px 6px rgba(7,44,73,.05)}
/* فواصل بين الأرقام: كلُّ رقمٍ في خانته، لا أرقامٌ سابحة في لوحة */
.hm-stat{padding:0;position:relative}
.hm-stat+.hm-stat::before{display:block;content:"";position:absolute;inset-inline-start:0;top:14%;bottom:14%;
 width:1px;background:rgba(7,44,73,.16)}
.hm-stat b{font-family:var(--font);font-weight:900;font-size:max(26px,calc(64 * var(--u)));line-height:1.05;color:var(--tl)}
.hm-stat span{margin-top:calc(14 * var(--u));font-size:max(13px,calc(23.84 * var(--u)));font-weight:400;color:var(--nv)}

/* المعرض: خمس صور، أعلاها في الوسط وأقصرها على الطرفين */
.hm-gal{grid-template-columns:repeat(5,calc(220 * var(--u)));gap:calc(32 * var(--u));align-items:end;
 margin-top:calc(81 * var(--u))}
.hm-g{aspect-ratio:auto;height:calc(240 * var(--u));margin:0 0 calc(76 * var(--u))!important;
 border-radius:max(12px,calc(14 * var(--u)));box-shadow:none}
.hm-g.o1{height:calc(431 * var(--u))}
.hm-g.o2{height:calc(581 * var(--u));margin-bottom:0!important}
.hm-g img{transition:transform 1.2s cubic-bezier(.2,.7,.2,1)}
.hm-g:hover img{transform:scale(1.05)}

/* عناوين الأقسام بخط العرض */
.hm-steps h2,.hm-band h2,.hm-faq h2,.hm-cta-band h2{font-family:var(--hd);font-weight:900;color:var(--nv);
 font-size:max(28px,calc(72 * var(--u)));line-height:1.25}

/* الخطوات الأربع: شارةٌ معلّقة، والوسطيان أخفض */
.hm-steps{padding:calc(73 * var(--u)) 0 0}
.hm-steps h2{margin:0}
.hm-grid{grid-template-columns:repeat(4,calc(279 * var(--u)));gap:calc(32 * var(--u));justify-content:center;
 margin-top:calc(-51 * var(--u));padding-top:calc(41 * var(--u));align-items:start}
.hm-grid>.hm-step:nth-child(2n){margin-top:0}
.hm-grid>.hm-step:nth-child(2),.hm-grid>.hm-step:nth-child(3){margin-top:calc(98 * var(--u))}
.hm-step{min-height:calc(241 * var(--u));padding:calc(49 * var(--u)) calc(18 * var(--u)) calc(20 * var(--u));text-align:center;
 background:linear-gradient(180deg,#ECE6DD 0%,#FEF9F0 100%);border:0;border-radius:max(12px,calc(16 * var(--u)));box-shadow:none}
.hm-step:hover{background:linear-gradient(180deg,#ECE6DD 0%,#FEF9F0 100%);box-shadow:0 18px 36px -24px rgba(7,44,73,.45)}
.hm-badge2{position:absolute;top:calc(-41 * var(--u));left:50%;transform:translateX(-50%);display:grid;place-items:center;
 width:max(46px,calc(70 * var(--u)));height:max(46px,calc(70 * var(--u)));border-radius:max(12px,calc(16 * var(--u)));background:var(--sk)}
.hm-step .hm-badge2 .hm-ic{position:static;display:block;inset:auto;top:auto;padding:0;margin:0;background:none;box-shadow:none;border-radius:0;
 width:57%;height:57%;fill:var(--tl);stroke:none}
.hm-step h3{margin:0;font-size:max(17px,calc(29 * var(--u)));font-weight:700;color:var(--nv)}
.hm-step p{margin:calc(20 * var(--u)) 0 0;font-size:max(14px,calc(25 * var(--u)));font-weight:400;line-height:1.4;color:var(--nv)}

/* ما الذي تجده */
.hm-band{background:transparent;border:0}
.hm-band>.hm-in{padding-block:calc(73 * var(--u)) 0}
#hm-feat .hm-lede{margin:calc(22 * var(--u)) auto 0;max-width:none;font-size:max(15px,calc(23.84 * var(--u)));font-weight:400;color:var(--nv)}
.hm-band .hm-grid3{grid-template-columns:repeat(3,calc(379 * var(--u)));justify-content:center;
 column-gap:calc(29 * var(--u));row-gap:calc(40 * var(--u));margin-top:calc(41 * var(--u))}
.hm-card{min-height:calc(185 * var(--u));padding:calc(38 * var(--u)) calc(25 * var(--u)) calc(24 * var(--u)) calc(16 * var(--u));
 border:1px solid #F0F0F0;border-radius:max(14px,calc(18 * var(--u)));box-shadow:0 8px 20px -14px rgba(7,44,73,.28)}
.hm-card h3{gap:calc(12 * var(--u));margin:0;font-size:max(17px,calc(29 * var(--u)));font-weight:700;color:var(--nv)}
.hm-no{font-size:1em;font-weight:700;color:var(--tl)}
.hm-card p{margin:calc(14 * var(--u)) 0 0;font-size:max(14px,calc(20 * var(--u)));font-weight:400;line-height:1.55;color:var(--nv)}

/* لمن هذه المنصة */
.hm-who{grid-template-columns:calc(510 * var(--u)) calc(689 * var(--u));justify-content:space-between;align-items:start;
 gap:0 calc(29 * var(--u));padding:calc(200 * var(--u)) 0 0}
.hm-who-art{min-height:0;height:calc(846 * var(--u));display:block;overflow:visible}
.hm-who-art .q{position:absolute;inset:0;display:flex;align-items:flex-start;justify-content:center;
 font-family:var(--hd);font-weight:900;color:var(--tl);font-size:calc(1311 * var(--u));line-height:.645}
.hm-who-art .o{width:calc(153 * var(--u));background:url("/brand-motif.svg") center/contain no-repeat;opacity:1;
 -webkit-mask-image:linear-gradient(135deg,#000 38%,rgba(0,0,0,.18) 72%,transparent 92%);
 mask-image:linear-gradient(135deg,#000 38%,rgba(0,0,0,.18) 72%,transparent 92%)}
.hm-who-art .o.a{top:calc(-12 * var(--u));inset-inline-start:calc(-14 * var(--u));bottom:auto;inset-inline-end:auto}
.hm-who-art .o.b{top:calc(653 * var(--u));inset-inline-start:calc(183 * var(--u));bottom:auto;inset-inline-end:auto}
.hm-who h2{margin:0 0 0 calc(-1 * (100vw - 1228 * var(--u)) / 2);padding:calc(10 * var(--u)) calc(44 * var(--u)) calc(12 * var(--u));
 border-radius:0 max(14px,calc(20 * var(--u))) max(14px,calc(20 * var(--u))) 0;
 background:linear-gradient(to left,#007A97 0%,rgba(0,122,151,.08) 100%);
 font-family:var(--hd);font-weight:900;font-size:calc(165 * var(--u));line-height:.9;color:#fff}
.hm-who h2 span{display:block}
.hm-who .hm-lede{margin:calc(45 * var(--u)) 0 0;padding-inline-start:calc(29 * var(--u));
 font-size:max(18px,calc(43.84 * var(--u)));font-weight:400;line-height:1.22;color:var(--nv)}
.hm-who .hm-grid4{grid-template-columns:repeat(2,calc(331 * var(--u)));justify-content:start;
 column-gap:calc(27 * var(--u));row-gap:calc(30 * var(--u));margin-top:calc(31 * var(--u))}
.hm-who-c{min-height:calc(162 * var(--u));padding:calc(34 * var(--u)) calc(21 * var(--u)) calc(16 * var(--u)) calc(11 * var(--u));
 background:#fff;border:1px solid #E5E5E5;border-top:1px solid #E5E5E5;border-radius:max(12px,calc(15 * var(--u)));
 box-shadow:0 3px 5px -1px rgba(0,0,0,.2)}
.hm-who-c h3{display:flex;align-items:center;gap:calc(8 * var(--u));margin:0;font-size:max(16px,calc(25.34 * var(--u)));font-weight:700;color:var(--nv)}
.hm-who-c h3 .hm-ic{flex:none;width:max(18px,calc(25 * var(--u)));height:max(18px,calc(26 * var(--u)));fill:var(--tl);stroke:none}
.hm-who-c p{margin:calc(12 * var(--u)) 0 0;font-size:max(13px,calc(17.45 * var(--u)));font-weight:400;line-height:1.5;color:var(--nv)}

/* أسئلة متكرّرة */
.hm-band.alt>.hm-in{padding-block:calc(88 * var(--u)) 0}
.hm-faq{width:calc(993 * var(--u));max-width:calc(100% - 32px)}
.hm-acc{margin-top:calc(24 * var(--u));gap:calc(17 * var(--u))}
.hm-acc details{background:var(--sd);border:0;border-radius:max(11px,calc(14 * var(--u)))}
.hm-acc summary{min-height:calc(85 * var(--u));padding:max(14px,calc(14 * var(--u))) calc(33 * var(--u));
 font-size:max(15px,calc(27.92 * var(--u)));font-weight:700;color:var(--nv)}
.hm-acc summary svg{width:max(16px,calc(24 * var(--u)));height:max(16px,calc(24 * var(--u)));stroke:var(--tl);opacity:.7}
.hm-acc details[open] summary{background:transparent}
.hm-acc p{padding:0 calc(33 * var(--u)) calc(24 * var(--u));background:transparent;font-size:max(14px,calc(21 * var(--u)));
 font-weight:400;color:var(--nv)}

/* نداء الختام */
.hm-cta-band{margin-top:calc(96 * var(--u));background:var(--nv)}
.hm-cta-band>.hm-in{min-height:calc(365 * var(--u));padding-block:calc(59 * var(--u)) calc(40 * var(--u));box-sizing:border-box}
.hm-cta-band h2{color:#fff}
.hm-cta-band p{margin:calc(20 * var(--u)) 0 0;font-size:max(15px,calc(23.84 * var(--u)));color:#fff}
.hm-cta-band .hm-cta{margin-top:calc(18 * var(--u))}
.hm-orn{top:calc(136 * var(--u));transform:none;width:calc(129 * var(--u));height:calc(141 * var(--u));opacity:1;
 -webkit-mask-image:linear-gradient(240deg,#000 40%,rgba(0,0,0,.2) 72%,transparent 92%);
 mask-image:linear-gradient(240deg,#000 40%,rgba(0,0,0,.2) 72%,transparent 92%)}
.hm-orn.s{inset-inline-start:calc(113 * var(--u))}
.hm-orn.e{inset-inline-end:calc(112 * var(--u));transform:scaleX(-1)}

/* التذييل: سطرٌ واحد فوق خطٍّ رفيع */
.hm-foot{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px 24px;
 width:calc(1221 * var(--u));max-width:calc(100% - 32px);margin:calc(131 * var(--u)) auto 0;
 padding:0 0 max(18px,calc(36 * var(--u)),env(safe-area-inset-bottom,0px));border:0;text-align:start;
 font-size:max(13px,calc(18 * var(--u)));line-height:1.6;color:var(--nv)}
.hm-foot b{display:inline;font-weight:400;font-size:inherit;color:inherit}
.hm-soc{margin:0;gap:calc(11 * var(--u))}
.hm-s{width:max(30px,calc(33 * var(--u)));height:max(30px,calc(33 * var(--u)));background:var(--nv)}
.hm-s svg{width:50%;height:50%;display:block;overflow:visible}
/* موازنة بصرية: الأيقونات لا تتساوى حجمًا بالأرقام بل بالعين */
.hm-s0 svg{width:46%;height:46%}.hm-s1 svg{width:44%;height:44%}.hm-s2 svg{width:50%;height:50%}.hm-s3 svg{width:54%;height:54%}.hm-s4 svg{width:56%;height:56%}
.hm-foot::after{content:"";order:5;flex:0 0 100%;height:2px;background:var(--nv);margin-top:calc(12 * var(--u))}
.hm-foot .sig{order:6;flex:0 0 100%;text-align:center;font-size:11px;color:#8A97A3;margin-top:4px}

/* حركةٌ هادئة عند الوصول */
@media(prefers-reduced-motion:no-preference){
 .hm-shot img.ph{animation:hmFadeIn 1.1s ease-out both}
 .hm-chip{animation:hmUp .8s cubic-bezier(.22,.8,.3,1) .15s both}
 .hm-copy h1 em{animation:hmUp .9s cubic-bezier(.22,.8,.3,1) .28s both}
 .hm-g{animation:hmUp .9s cubic-bezier(.22,.8,.3,1) var(--d,0ms) both}
}
@keyframes hmRise{from{opacity:0;transform:translateY(28px)}to{opacity:1;transform:none}}
@keyframes hmGlow{0%,100%{opacity:1}50%{opacity:.55}}

/* ============ اللوح (أضيق من 900) والجوال ============ */
@media(max-width:899px){
 .hm{--u:1px}
 .hm-top{padding-top:max(14px,env(safe-area-inset-top,0px));max-width:calc(100% - 28px)}
 .hm-brand img{height:36px}.hm-brand b{font-size:21px}
 .hm-login{min-width:0;min-height:42px;font-size:15px;padding:0 18px}
 .hm-hero{margin-top:14px;max-width:calc(100% - 24px)}
 .hm-hwrap{height:auto;display:flex;flex-direction:column}
 .hm-hwrap>.hm-copy{position:relative;inset:auto;width:100%;align-items:center;text-align:center;
  padding:30px 20px 0}
 .hm-copy h1{flex-direction:column;align-items:center}
 .hm-chip{width:auto;height:auto;padding:8px 18px 9px;border-radius:12px;background:var(--tl);
  font-size:clamp(19px,5vw,26px);line-height:1.3}
 .hm-chip br{display:none}
 .hm-copy h1 em{font-size:clamp(76px,22vw,150px);margin-top:.2em;line-height:1.02}
 .hm-copy p{font-size:clamp(15px,3.9vw,18px);max-width:34ch;margin:10px auto 0}
 .hm-copy .hm-cta{margin-top:20px;font-size:16px;min-height:48px;padding:0 20px}
 .hm-shot{position:relative;left:auto;width:100%;max-width:520px;margin:6px auto 0;aspect-ratio:700/600;
  height:auto;border-radius:0;overflow:hidden}
 .hm-shot::after{background:linear-gradient(180deg,#072C49 0%,rgba(7,44,73,0) 30%,rgba(7,44,73,0) 70%,rgba(7,44,73,.55) 100%)}
 /* الصورة تذوب في البطاقة: لا حوافّ مستطيلة، ولا يظهر طرفُ الدرج المقصوص أسفلها */
 .hm-shot{max-width:none;width:calc(100% + 24px);margin:0 -12px -44px;aspect-ratio:700/560;
  -webkit-mask-image:linear-gradient(90deg,transparent 0,#000 16%,#000 84%,transparent 100%),linear-gradient(180deg,transparent 0,#000 14%,#000 66%,transparent 90%);
  -webkit-mask-composite:source-in;
  mask-image:linear-gradient(90deg,transparent 0,#000 16%,#000 84%,transparent 100%),linear-gradient(180deg,transparent 0,#000 14%,#000 66%,transparent 90%);
  mask-composite:intersect}
 .hm-shot::after{display:none}
 .hm-stats{grid-template-columns:repeat(2,minmax(0,1fr));gap:18px 8px;max-width:calc(100% - 44px);
  margin-top:-48px;padding:20px 12px;min-height:0}
 .hm-stat b{font-size:clamp(30px,8vw,44px)}
 .hm-stat span{font-size:14px;margin-top:6px}
 .hm-gal{grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;max-width:calc(100% - 32px);margin-top:36px}
 .hm-gal .hm-g:nth-child(n){display:block}
 .hm-gal .hm-g:nth-child(1),.hm-gal .hm-g:nth-child(5){display:none!important}
 .hm-g{height:auto;aspect-ratio:3/4.4;margin-bottom:28px!important}
 .hm-g.o1{height:auto;aspect-ratio:3/4.4}
 .hm-g.o2{height:auto;aspect-ratio:3/5.4}
 .hm-steps{padding-top:44px}
 .hm-steps h2,.hm-band h2,.hm-faq h2,.hm-cta-band h2{font-size:clamp(28px,7.4vw,44px)}
 .hm-grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:44px 12px;margin-top:0;padding-top:34px}
 .hm-grid>.hm-step:nth-child(2),.hm-grid>.hm-step:nth-child(3){margin-top:0}
 .hm-grid>.hm-step:nth-child(2n){margin-top:22px}
 .hm-step{min-height:0;padding:38px 12px 18px}
 .hm-badge2{top:-26px;width:52px;height:52px}
 .hm-step h3{font-size:18px}.hm-step p{font-size:14.5px;margin-top:8px;line-height:1.55}
 .hm-band>.hm-in{padding-top:52px}
 #hm-feat .hm-lede{font-size:15.5px;max-width:40ch}
 .hm-band .hm-grid3{grid-template-columns:repeat(2,minmax(0,1fr));gap:14px;margin-top:26px}
 .hm-card{min-height:0;padding:22px 18px 20px}
 .hm-card h3{font-size:18px}.hm-card p{font-size:14.5px}
 .hm-who{grid-template-columns:1fr;padding-top:64px;position:relative}
 .hm-who-art{position:absolute;top:30px;inset-inline-end:-6px;width:150px;height:200px;pointer-events:none;opacity:.14}
 .hm-who-art .q{font-size:250px;line-height:.75}
 .hm-who-art .o{display:none}
 .hm-who h2{margin:0;margin-inline-end:-16px;padding:16px 22px 18px;font-size:clamp(46px,13vw,80px);
  border-radius:0 16px 16px 0;background:linear-gradient(to left,#007A97 0%,rgba(0,122,151,.12) 100%)}
 .hm-who .hm-lede{font-size:clamp(19px,5.2vw,26px);padding-inline-start:4px;margin-top:20px}
 .hm-who .hm-lede br{display:inline}
 .hm-who h2 br{display:inline}
 .hm-who .hm-grid4{grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;margin-top:20px}
 .hm-who-c{min-height:0;padding:20px 16px}
 .hm-who-c h3{font-size:17px}.hm-who-c p{font-size:14px}
 .hm-band.alt>.hm-in{padding-top:56px}
 .hm-acc summary{min-height:64px;padding:14px 18px;font-size:16px}
 .hm-acc p{padding:0 18px 18px;font-size:14.5px}
 .hm-cta-band{margin-top:56px}
 .hm-cta-band>.hm-in{min-height:0;padding-block:44px}
 .hm-cta-band p{font-size:15.5px}
 .hm-orn{display:block;top:auto;bottom:16px;width:72px;height:80px;opacity:.6}
 .hm-orn.s{inset-inline-start:14px}.hm-orn.e{inset-inline-end:14px}
 .hm-foot{flex-direction:column;justify-content:center;text-align:center;gap:6px;margin-top:40px}
 .hm-soc{order:-1;margin-bottom:8px}
 .hm-foot::after{width:100%;height:1px;margin-top:10px;opacity:.25}
}
.hm-chip .hm-cm{display:none}
@media(min-width:900px) and (max-width:1199px){.hm-copy h1{gap:14px}}
html:has(.hm),body:has(.hm){background:#fff}
@media(max-width:899px){
 .hm-chip{align-self:center;margin-inline:auto}
 .hm-cta-band .hm-cta{font-size:16px;min-height:48px;padding:0 22px;border-radius:14px}
 .hm-s{width:42px;height:42px}
 /* صورة البطل في الجوال: الصورة الكاملة بالباب المضيء، تملأ عرض البطاقة وتنزل تحتها الأرقام */
 .hm-hero .hm-hwrap{margin:0;padding:26px 0 0;width:100%;max-width:none}
 .hm-shot{width:100%;max-width:none;margin:22px 0 0;aspect-ratio:4/5;border-radius:0;
  background:#06243d;-webkit-mask-image:none;mask-image:none}
 .hm-shot img.ph{object-position:50% 68%;transform:scale(1.2);transform-origin:50% 68%}
 .hm-shot::after{display:block;background:linear-gradient(180deg,#072C49 0%,rgba(7,44,73,0) 16%,rgba(7,44,73,0) 50%,rgba(7,44,73,.82) 80%,#072C49 100%)}
 .hm-hero,.hm-hwrap{overflow:hidden}
 /* الأرقام صفٌّ واحد بفواصل، داخل البطاقة الكحلية أسفل الصورة لا في لوحةٍ تحتها */
 .hm-stats{grid-template-columns:none;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);gap:0;
  margin-top:-64px;padding:20px 6px 18px;max-width:calc(100% - 44px)}
 .hm-stats>.hm-stat{position:relative;padding:0 6px}
 .hm-stats>.hm-stat+.hm-stat::before{display:block;content:"";position:absolute;inset-inline-start:0;top:8%;bottom:8%;
  width:1px;background:rgba(7,44,73,.22)}
 .hm-stat b{font-size:clamp(28px,8.6vw,42px);line-height:1.1}
 .hm-stat span{font-size:clamp(12.5px,3.4vw,15px);line-height:1.35;margin-top:4px}
 .hm-stats{position:relative;z-index:3;margin-top:-112px;background:transparent;box-shadow:none;border:0;
  max-width:calc(100% - 24px);padding:12px 4px 24px}
 .hm-stats .hm-stat b{color:var(--sk)}
 .hm-stats .hm-stat span{color:rgba(255,255,255,.88)}
 .hm-stats>.hm-stat+.hm-stat::before{background:rgba(255,255,255,.22)}
 .hm-gal{margin-top:40px}
 /* الشارة: سطرٌ واحد بلا تطويل */
 .hm-chip .hm-cd{display:none}
 .hm-chip .hm-cm{display:inline}
 /* المسافات: فراغٌ أقل فوق الشارة، ونفَسٌ بين العنوان والفقرة */
 .hm-hwrap>.hm-copy{padding-top:22px;position:relative;z-index:3}
 .hm-copy p{margin-top:18px}
 /* الكلام فوق الصورة: الصورة تصعد تحت النص، وأعلاها الكحلي يذوب في البطاقة،
    فيظهر الباب المضيء تحت الزر مباشرة في مشهدٍ واحد */
 .hm-shot{position:relative;z-index:1;margin-top:-96px;aspect-ratio:3/4}
 .hm-shot img.ph{transform:none;object-position:50% 34%}
 .hm-shot::after{background:linear-gradient(180deg,#072C49 0%,rgba(7,44,73,.55) 22%,rgba(7,44,73,0) 38%,rgba(7,44,73,0) 56%,rgba(7,44,73,.82) 82%,#072C49 100%)}
}
@media(max-width:560px){
 .hm-nav{display:none}
 .hm-band .hm-grid3,.hm-who .hm-grid4{grid-template-columns:minmax(0,1fr)}
 .hm-gal{gap:8px}
}
@media(max-width:380px){
 .hm-brand b{font-size:18px}.hm-brand img{height:32px}
 .hm-login{padding:0 13px;font-size:14px}
 .hm-grid{gap:40px 10px}.hm-step p{font-size:13.5px}
}
"""+_m14,1)

for a_, b_ in REPL:
    assert a_ in h, 'missing: ' + a_[:60]
    h = h.replace(a_, b_)

# فحصٌ نحويّ قبل الكتابة: قالبٌ مكسورٌ في ملفٍ واحد يُسقط الحزمة كلها،
# فلا تظهر حتى شاشة الدخول. وكان البناء يكتبه ويرفعه بلا شكوى — وقع
# ذلك مرّةً، فظننتُ العطب في بيئة الفحص حتى فحصت الحزمة بـ node --check.
import re as _re, subprocess as _sp, tempfile as _tmp, os as _os, shutil as _sh, sys as _sys
_parts = _re.findall(r'<script(?![^>]*src=)[^>]*>([\s\S]*?)</script>', h)
if _parts and _sh.which('node'):
    _js = max(_parts, key=len)
    with _tmp.NamedTemporaryFile('w', suffix='.js', delete=False, encoding='utf-8') as _f:
        _f.write(_js); _tmpn = _f.name
    _r = _sp.run(['node', '--check', _tmpn], capture_output=True, text=True)
    _os.unlink(_tmpn)
    if _r.returncode:
        _sys.stderr.write('\n✗ خطأ نحويّ في الحزمة — لم يُكتب شيء:\n' + (_r.stderr or '')[:1400] + '\n')
        _sys.exit(1)

# أساس التصميم المشترك (محادثة التصميم): آخر الصفحة ليعلو كل ما قبله،
# بما فيه الأنماط التي تُضاف إلى <head> وقت التشغيل.
_dcss = open(os.path.join(os.path.dirname(__file__), 'design.css'), encoding='utf-8').read()
_bi = h.rfind('</body>'); assert _bi > 0, 'design.css: </body>'
h = h[:_bi] + '<style id="dal-design">\n' + _dcss + '</style>\n' + h[_bi:]

open(dst, 'w', encoding='utf-8').write(h)
print('ok', len(h))
