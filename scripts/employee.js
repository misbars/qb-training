/* ================= شاشة الموظف المبسّطة: 4 أقسام + الرئيسية قائمة مهام ================= */
// الأقسام: الرئيسية · تعلّم · سجلي · حسابي. الصفحات القديمة تبقى، وتُعرض داخل قسمها مع شريط تبويب.
const EMP_GROUPS={
  learn:{label:'تعلّم',icon:'book',subs:[['library','الدورات المسجّلة والمواد'],['my-learning','دوراتي'],['opportunities','الدورات الحضورية']]},
  myrec:{label:'سجلي',icon:'award',subs:[['record','ساعاتي وشهاداتي'],['devp','الدورات الخارجية والزيارات']]},
  account:{label:'حسابي',icon:'user',subs:[['profile','ملفي'],['selfassess','مهاراتي'],['ideas','منجم الأفكار'],['inbox','الإشعارات'],['trainers','المدربون']]}
};
const EMP_GROUP_OF={};Object.entries(EMP_GROUPS).forEach(([g,o])=>o.subs.forEach(([v])=>EMP_GROUP_OF[v]=g));EMP_GROUP_OF.player='learn';EMP_GROUP_OF.reader='learn';
NAV.employee=[['home','الرئيسية','home'],['learn','تعلّم','book'],['myrec','سجلي','award'],['account','حسابي','user']];
NAV_TITLE.employee='';

function navOn(k){
  if(S.view===k)return true;
  if(S.role==='employee')return EMP_GROUP_OF[S.view]===k;
  return k==='library'&&S.view==='player';
}
// موجّه الصفحات: يسمح للموظف بصفحات أقسامه الداخلية
function view(){
  const ok=navOf().map(x=>x[0]);
  if(S.role==='employee'){ok.push('player','reader');Object.keys(EMP_GROUP_OF).forEach(v=>ok.push(v))}
  if(!ok.includes(S.view))S.view=HOME_OF[S.role];
  // رسالة المحرّك إنجليزية ومن لغة البرمجة: لا يفهمها المستخدم ولا
  // ينبغي أن يراها. تبقى في الـ console لمن يصلح، ويرى هو عربيةً تقول
  // ما يفعل، ومعها بابٌ يخرج منه بدل أن يقف أمام شاشةٍ ميتة.
  try{return VIEWS[S.view]()}catch(e){console.error('[dal]',S.view,e);
   return `<div class="card empty">${ico('alert')}<div>تعذّر عرض هذه الصفحة.<div class="small muted" style="margin-top:6px">جرّب تحديث الصفحة. فإن تكرّر، أبلغ مسؤول النظام وأخبره أنك كنت في «${esc(NAV_LABEL(S.view))}».</div></div><button class="btn sec" style="margin-top:12px" data-act="go" data-v="${esc(HOME_OF[S.role]||'home')}">العودة للرئيسية</button></div>`}
}
S.empLast=S.empLast||{};
function empGroupBar(g,cur){
  const o=EMP_GROUPS[g];
  return `<div class="emp-sub" role="tablist" aria-label="${esc(o.label)}">${o.subs.map(([v,l])=>`<button role="tab" class="${v===cur?'on':''}" aria-selected="${v===cur}" data-act="go" data-v="${v}">${l}${v==='inbox'&&unreadN()?` <span class="badge" style="display:inline-grid;margin-inline-start:6px">${unreadN()}</span>`:''}</button>`).join('')}</div>`;
}
Object.entries(EMP_GROUPS).forEach(([g,o])=>{
  VIEWS[g]=()=>{const v=S.empLast[g]||o.subs[0][0];S.view=v;return VIEWS[v]()};
  o.subs.forEach(([v])=>{const orig=VIEWS[v];if(!orig)return;VIEWS[v]=()=>{if(S.role!=='employee')return orig();S.empLast[g]=v;return empGroupBar(g,v)+orig()}});
});

/* ---------- الرئيسية: وش المطلوب منك الحين ---------- */
const relDay=d=>{const t=new Date(TODAY()+'T00:00:00'),x=new Date(d+'T00:00:00');const n=Math.round((x-t)/864e5);return n===0?'اليوم':n===1?'بكرة':n===2?'بعد بكرة':n<=10?`بعد ${n} أيام`:`بعد ${n} يومًا`};
function empTasks(u){
  const T=[];
  // دورات قريبة (خلال 7 أيام)
  DB.enrolls.filter(e=>e.userId===u.id&&e.status==='registered').map(e=>({e,c:courseById(e.courseId)})).filter(x=>x.c&&x.c.date>=TODAY()&&x.c.fmt!=='ذاتي'&&(new Date(x.c.date)-new Date(TODAY()))/864e5<=7).sort((a,b)=>a.c.date.localeCompare(b.c.date))
    .forEach(({c})=>T.push({kind:'course',date:c.date,title:c.title,sub:`${dow(c.date)} ${fmt(c.date)}${c.time?' · '+c.time:''}${c.loc?' · '+c.loc:''}`,btn:'التفاصيل',act:'go',v:'my-learning'}));
  // طلبات ردّها الرئيس أو مدير التدريب
  DB.visits.filter(v=>v.userId===u.id&&v.status==='returned'&&inc(v)).forEach(v=>T.push({kind:'returned',title:`${(U(u.managerId)||{name:'رئيسك'}).name.split(' ')[0]} رجّع زيارتك`,sub:v.mgrNote?`«${v.mgrNote}»`:'افتحها وعدّلها حسب الملاحظة',btn:'عدّلها',act:'emp-visit',id:v.id}));
  DB.extreq.filter(x=>x.userId===u.id&&x.status==='returned'&&inc(x)).forEach(x=>T.push({kind:'returned',title:'رجّعت إدارة التدريب دورتك الخارجية',sub:x.title,btn:'عدّلها',act:'go',v:'devp'}));
  // كمّل دورة مسجّلة
  DB.libs.filter(l=>l.status==='published'&&inc(l)&&DB.progress.some(p=>p.userId===u.id&&allLessons(l).some(x=>x.id===p.lessonId))&&!libPassed(u.id,l.id)).forEach(l=>{
    const pc=libPct(u.id,l);const att=attemptsOf(u.id,l.id,'post').length,max=(l.settings||{}).maxAttempts||3;
    const pendRetake=DB.retakes.some(r=>r.userId===u.id&&r.libId===l.id&&['pending','pending_tm'].includes(r.status));
    if(pc>=100&&att>=max){T.push({kind:'retake',title:`خلصت محاولات اختبار «${l.title}»`,sub:pendRetake?'طلب الإعادة عند إدارة التدريب، وبيوصلك إشعار بالقرار':'تقدر تطلب إعادة الدورة',btn:pendRetake?null:'اطلب إعادة',act:'openlib',id:l.id})}
    else if(pc>=100){T.push({kind:'exam',title:`لم يبقَ إلا اختبار «${l.title}»`,sub:`أنهيت الدروس كلها، والشهادة خلف هذا الاختبار (${max-att} ${max-att===1?'محاولة متبقية':'محاولات متبقية'})`,btn:'اختبرني',act:'openlib',id:l.id,primary:true})}
    else T.push({kind:'continue',title:`${pc>=70?'اقتربت من إتمام':'أنت في منتصف'} «${l.title}»`,sub:pc>=70?`قطعت ${pctT(pc)} — ما بقي إلا القليل، وأنت أقرب مما تظنّ`:`قطعت ${pctT(pc)}، وكل درسٍ تُنهيه يقرّبك من شهادتك`,pct:pc,btn:pc>=70?'أنهِها':'أكمِل',act:'openlib',id:l.id,primary:true});
  });
  // تقييم الدورات المكتملة
  DB.completions.filter(c=>c.userId===u.id&&!surveyOf(u.id,c.kind,c.refId)).slice(0,2).forEach(c=>T.push({kind:'survey',title:`رأيك في «${titleOf(c.kind,c.refId)}»`,sub:'دقيقتان منك تصنعان دورةً أفضل لمن بعدك',btn:'شارك رأيك',act:'rate',dkind:c.kind,id:c.refId}));
  // تقييم المهارات
  const nGap=gapsOfEmp(u).filter(g=>g.state==='unrated'||(g.a&&g.a.self==null)).length;
  if(nGap)T.push({kind:'skills',title:'اعرف أين أنت',sub:`${nGap} ${nGap===1?'مهارة':nGap===2?'مهارتان':nGap<=10?'مهارات':'مهارة'} لم تقِسها بعد — وحين تقيسها نقترح عليك ما يسدّ نقصك بالضبط`,btn:'قِس مهاراتك',act:'go',v:'selfassess'});
  // طلبات تنتظر غيرك (للعلم فقط)
  DB.enrolls.filter(e=>e.userId===u.id&&['pending_lm','pending_tm'].includes(e.status)).forEach(e=>{const c=courseById(e.courseId);if(!c)return;const who=e.status==='pending_lm'?(U(u.managerId)||{name:'رئيسك'}).name.split(' ')[0]:'إدارة التدريب';T.push({kind:'wait',title:`ننتظر موافقة ${who}`,sub:`على تسجيلك في «${c.title}»`,trk:enrollTrack(e)})});
  DB.extreq.filter(x=>x.userId===u.id&&['pending','submitted'].includes(x.status)&&inc(x)).forEach(x=>T.push({kind:'wait',title:'ننتظر اعتماد إدارة التدريب',sub:`لدورتك الخارجية «${x.title}»`,trk:extTrack(x)}));
  DB.retakes.filter(r=>r.userId===u.id&&['pending','pending_tm'].includes(r.status)&&inc(r)).forEach(r=>T.push({kind:'wait',title:'ننتظر قرار إدارة التدريب',sub:`على طلب إعادة «${titleOf('l',r.libId)||'دورة'}»`,trk:retakeTrack(r)}));
  // الزيارة: طلبها ثم تنفيذها ثم تقريرها — ثلاث حالات يراها الموظف
  DB.visits.filter(v=>v.userId===u.id&&['pending','pending_comm','pending_lm','submitted','reported'].includes(v.status)&&inc(v)).forEach(v=>{
    const who=v.status==='pending_comm'?'إدارة الاتصال المؤسسي':v.status==='reported'?`${(U(u.managerId)||{name:'رئيسك'}).name.split(' ')[0]} على تقريرك`:(U(u.managerId)||{name:'رئيسك'}).name.split(' ')[0];
    T.push({kind:'wait',title:`ننتظر موافقة ${who}`,sub:`على زيارتك لـ «${v.org||'جهة'}»`,trk:visitTrack(v)})});
  DB.visits.filter(v=>v.userId===u.id&&v.status==='approved'&&inc(v)).forEach(v=>T.push({
    kind:v.date<=TODAY()?'returned':'wait',
    title:v.date<=TODAY()?`أغلق زيارتك لـ «${v.org}»`:`صُرِّح لك بزيارة «${v.org}»`,
    sub:v.date<=TODAY()?'ارفع التقرير والشاهد ليعتمدهما رئيسك':`موعدها ${fmt(v.date)}، وبعدها ترفع التقرير والشاهد`,
    btn:v.date<=TODAY()?'ارفع التقرير':null,act:'visit-report',id:v.id,trk:visitTrack(v)}));
  return T;
}
const TASK_ICON={course:['cal','#072C49','#fff'],returned:['rotate','#F8E4DF','#8F3B2B'],continue:['play','#D3EEF3','#007497'],exam:['check','#D3EEF3','#007497'],retake:['rotate','#FBEFD9','#8A5C12'],survey:['smile','#F7E7D4','#7A4A18'],skills:['target','#EAF6F9','#007497'],wait:['clock','#F0ECE4','#47596A']};
function taskCard(t){
  const [ic,bg,fg]=TASK_ICON[t.kind]||TASK_ICON.wait;
  const badge=t.kind==='course'?`<div class="tk-date" style="background:${bg};color:${fg}"><span>${relDay(t.date)}</span><b class="num">${+t.date.slice(8,10)}</b></div>`:`<div class="tk-ic" style="background:${bg};color:${fg}">${ico(ic)}</div>`;
  const btn=t.btn?`<button class="btn ${t.primary?'':'ghost'} tk-btn" data-act="${t.act}"${t.v?` data-v="${t.v}"`:''}${t.id?` data-id="${t.id}"`:''}${t.dkind?` data-kind="${t.dkind}"`:''}>${t.btn}</button>`:'';
  return `<article class="card tk ${t.kind==='returned'?'tk-alert':''} ${t.kind==='wait'?'tk-wait':''}">${badge}<div class="tk-body"><b>${esc(t.title)}</b><span>${esc(t.sub||'')}</span>${t.pct!=null?`<div class="tk-bar"><i style="width:${t.pct}%"></i></div>`:''}${t.trk||''}</div>${btn}</article>`;
}
VIEWS.home=function(){
  const u=ME();if(!u)return '';
  const h=hoursOf(u.id,TODAY().slice(0,4)+'-01-01'),p=Math.round(h/TARGET_H*100);
  const nx=ehNextPick(u);
  const T=empTasks(u),wait=T.filter(t=>t.kind==='wait');
  const act=T.filter(t=>t.kind!=='wait'&&!(nx&&t.kind==='continue'&&t.id===nx.l.id));
  const rec=recommendedFor(u).slice(0,3);
  const certs=DB.completions.filter(c=>c.userId===u.id&&inc(c)).length;
  const n=act.length;
  return `<div class="emp-home">
  ${ehHero(u,h,p,certs,n)}
  ${ehNextCard(nx)}
  <div class="emp-cols">
   <section class="emp-tasks" aria-label="المطلوب منك">
    ${ehFresh(u,h,certs)?ehStart(u):''}
    ${act.length?`<h2 class="emp-h2 eh-sec">المطلوب منك</h2>${act.map(taskCard).join('')}`:`<div class="card empty" style="padding:32px">${ico('check')}<div><b style="color:var(--navy)">كل شي تمام</b><div class="small muted" style="margin-top:4px">ما عليك شي مطلوب اليوم. وأحسن وقتٍ تتقدّم فيه هو الوقت الذي ما أحد يطلبك فيه.</div></div><button class="btn" style="margin-top:12px" data-act="go" data-v="opportunities">تصفح الدورات</button></div>`}
    ${wait.length?`<h2 class="emp-h2">ننتظر غيرك</h2>${wait.map(taskCard).join('')}`:''}
   </section>
   <aside class="emp-side">
    ${empHonors()}
    ${rec.length&&!ehFresh(u,h,certs)?`<section class="card pad emp-rec"><h2 class="emp-h2" style="margin:0 0 8px">مقترح لك</h2>${rec.map(({c})=>`<button class="emp-rec-i" data-act="go" data-v="opportunities"><b>${esc(c.title)}</b><span>${dow(c.date)} ${fmt(c.date)} · ${esc(c.fmt||'')} · ${arCount(c.hours,['ساعة واحدة','ساعتان','ساعات','ساعة'],v=>`<bdi class="num">${num(v)}</bdi>`)}</span></button>`).join('')}<button class="linkbtn" data-act="go" data-v="opportunities">كل الدورات</button></section>`:''}
   </aside>
  </div></div>`;
};

/* ---------- أضف إنجاز: يختار النوع ثم النموذج ---------- */
ACT['emp-add']=function(){
  miniModal('أضف إنجاز',`<p class="muted" style="margin-bottom:14px">وش تبي تضيف؟</p><div class="emp-choice"><button data-act="emp-add-go" data-k="ext">${ico('award')}<b>دورة خارجية</b><span>حضرتها خارج الجمعية وعندك شهادتها</span></button><button data-act="emp-add-go" data-k="visit">${ico('pin')}<b>زيارة ميدانية</b><span>زرت جمعية أو جهة واستفدت منها</span></button></div>`,'<button class="btn sec" data-act="mm-close">إلغاء</button>');
};
ACT['emp-add-go']=function(t){closeLayer();S.tab.devp=t.dataset.k==='ext'?'ext':'visits';go('devp');setTimeout(()=>{const a=ACT[t.dataset.k==='ext'?'ext-new':'visit-new'];if(a)a(t)},60)};

/* ---------- كلام أبسط للحالات ---------- */
STATUS_AR.pending_lm='ننتظر موافقة رئيسك';STATUS_AR.pending_tm='ننتظر موافقة إدارة التدريب';STATUS_AR.waitlist='في قائمة الانتظار';

ACT['emp-visit']=function(t){S.tab.devp='visits';go('devp');setTimeout(()=>visitModal(t.dataset.id),50)};

/* الأفكار: تعليقٌ نوعه «فكرة» على هدفٍ عام، لا جدول جديد. تصل إدارة
   التدريب وتُجاب كما تُجاب الاستفسارات. والشاشة في scripts/mine.js */

/* «أتمّوا مؤخرًا»: طلبت الجمعية أن تظهر أسماء المنجزين. ومصدرها نقطة
   الأرقام العامة نفسها، لأن الموظف لا يقرأ سجلّات غيره — فمصدرٌ واحد
   للداخل والخارج، ويُطفئه مسؤول النظام من الإعدادات. ولا ترتيب فيه:
   حركةٌ حول الموظف لا مسابقةٌ بينه وبين زملائه. */
function empHonors(){
  if(typeof loadPublicStats==='function')loadPublicStats();
  const H=((S.pub||{}).honors)||[];
  if(!H.length)return '';
  return `<section class="card pad emp-hon" aria-label="أتمّوا مؤخرًا">
   <h2 class="emp-h2" style="margin:0 0 8px">أتمّوا مؤخرًا</h2>
   ${H.slice(0,5).map(h=>`<div class="emp-hon-i"><span class="emp-hon-d" aria-hidden="true"></span><div><b>${esc(h.name)}</b><span>${esc(h.what)}</span></div></div>`).join('')}
  </section>`;
}

/* ================= صدر الرئيسية ================= */
// «أبغى أول شي يشوفه يكون جميل». وكان أول ما يراه أربعة صناديق بيضاء
// متطابقة تقول «قيّم… قيّم…» — قائمةَ مطالبات لا بابَ منصة. والهوية
// تقول: عنصرٌ بطلٌ واحد، رقمٌ ضخم بمعنى، والباقي يخدمه.

const ehFresh = (u, h, certs) => h <= 0 && certs === 0;
const EH_STEPS = [['اختر دورة', 'من المكتبة أو ممّا يُقترح لك'],
  ['أكملها', 'وتُحتسب دقائقك وأنت تشاهد'],
  ['خذ شهادتك', 'برقمٍ يُتحقّق منه']];
const EH_MON = ['محرّم','صفر','ربيع الأول','ربيع الآخر','جمادى الأولى','جمادى الآخرة',
  'رجب','شعبان','رمضان','شوّال','ذو القعدة','ذو الحجة'];
function ehDate() {
  const d = new Date();
  let hij = '';
  try {
    const f = new Intl.DateTimeFormat('ar-SA-u-ca-islamic-umalqura-nu-latn',
      { day: 'numeric', month: 'numeric', year: 'numeric' }).formatToParts(d);
    const g = k => (f.find(x => x.type === k) || {}).value;
    hij = `${num(+g('day'))} ${EH_MON[+g('month') - 1] || ''} ${g('year')}\u00A0هـ`;
  } catch (e) { }
  // تقويمٌ واحد لا اثنان. والهجريّ أليق بصدر منصةٍ لجمعية تحفيظ، وهذا
  // سطر تحيّةٍ لا موعدَ عمل — ومواعيد الدورات تبقى ميلادية كما هي.
  const mi = ['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];
  return `${dow(nowISO().slice(0, 10))} · ${hij || `${num(d.getDate())} ${mi[d.getMonth()]} ${d.getFullYear()}`}`;
}

/* سطرٌ يقول له أين هو، لا ماذا عليه */
function ehLine(u, h, n) {
  if (h <= 0) return 'أهلًا بك. هنا دوراتك وساعاتك وشهاداتك في مكانٍ واحد — ويبدأ كلُّ ذلك بخطوة.';
  if (h >= TARGET_H) return 'تجاوزت مستهدف العام. وما بعد المستهدف يُحسب لك لا عليك.';
  if (n) return `مشيت ${arCount(h, ['ساعة واحدة', 'ساعتين', 'ساعات', 'ساعة'], num)} هذا العام. و${n === 1 ? 'شيءٌ واحد ينتظرك' : 'أشياءُ قليلة تنتظرك'} تحت.`;
  return 'ما عليك شيءٌ مطلوب اليوم — وأحسن وقتٍ تتقدّم فيه هو الذي لا أحد يطلبك فيه.';
}

const EH_SAY = [
  'ساعةٌ تتعلّمها اليوم، ينتفع بها طلابك عشر سنين.',
  'أفضل المعلّمين من بقي متعلّمًا.',
  'التقدّم خطوةٌ صغيرة تتكرّر، لا قفزةٌ تُنتظَر.',
  'ليس المهمّ كم ساعةً حضرت، بل ما الذي تغيّر في حلقتك بعدها.',
  'خمس عشرة دقيقة اليوم خيرٌ من ساعتين بعد شهر.',
  'كلّ خبرةٍ لا تُكتب تضيع بصاحبها.',
  'ما تتقنه أنت يصير عادةً عند من تعلّمه.',
  'من علّم غيره ما تعلّم ثبت عنده.',
  'ابدأ بالذي تستطيعه الآن، فالباقي يسهل بعده.',
  'الإتقان صنعةٌ تُتعلَّم، كما يُتعلَّم كلّ شيء.',
  'أثرك في طالبٍ واحد يمتدّ إلى من لا تعرفهم.',
  'الدرس الذي تؤجّله اليوم تحتاجه غدًا.',
  'من سأل تعلّم، ومن استحيا بقي حيث هو.',
  'ما أُتقن عملٌ إلا بمراجعته.'
];
function ehSay() {
  const d = new Date(), day = Math.floor((d - new Date(d.getFullYear(), 0, 0)) / 864e5);
  return `<div class="eh-say"><span aria-hidden="true"></span>
   <p>${EH_SAY[day % EH_SAY.length]}</p><span aria-hidden="true"></span></div>`;
}

// الحساب الجديد لا يُستقبَل بلوحة أصفار: صفرٌ في الحلقة وثلاثةٌ تحته
// لا تقول «أين أنت» بل «كم تأخّرت»، وهي أوّل ما يراه من لم يبدأ بعد.
// فتحلّ محلّها زخرفةُ الهوية وثلاثُ خطواتٍ تقول له كيف يبدأ.
function ehHero(u, h, p, certs, n) {
  const fresh = ehFresh(u, h, certs);
  const ideas = (typeof mineIdeas === 'function' ? mineIdeas().filter(c => c.userId === u.id).length : 0);
  const pc = Math.min(100, Math.max(0, p)), R = 52, C = 2 * Math.PI * R;
  const stats = [
    [certs, certs === 1 ? 'شهادة' : certs === 2 ? 'شهادتان' : certs <= 10 ? 'شهادات' : 'شهادة'],
    [ideas, ideas === 1 ? 'فكرة في المنجم' : ideas === 2 ? 'فكرتان في المنجم' : 'أفكار في المنجم'],
    // النسبة الحقيقية ولو تجاوزت المئة، والحلقة وحدها تقف عند اكتمالها
    [Math.max(0, p) + '٪', 'من مستهدفك']
  ];
  return `<header class="eh-hero">
   <span class="pattern eh-pat" aria-hidden="true"></span><span class="eh-glow" aria-hidden="true"></span>
   <img class="eh-orn" src="/brand-mesh-l.svg" alt="" aria-hidden="true">
   <div class="eh-in">
    <div class="eh-txt">
     <span class="eh-day">${esc(ehDate())}</span>
     <h1>هلا ${esc(u.name.split(' ')[0])}</h1>
     <p>${ehLine(u, h, n)}</p>
     ${fresh ? `<ol class="eh-steps">${EH_STEPS.map(([t, d], i) =>
      `<li><b>${num(i + 1)}</b><span><em>${t}</em>${d}</span></li>`).join('')}</ol>`
      : `<div class="eh-stats">${stats.map(([v, l]) =>
      `<span><b class="num">${typeof v === 'number' ? num(v) : v}</b>${esc(l)}</span>`).join('')}</div>`}
     <div class="eh-cta">
      <button class="btn eh-go1" data-act="go" data-v="library">${ico('book')}${h > 0 ? 'ادخل دورة جديدة' : 'ابدأ أول دورة'}</button>
      <button class="linkbtn eh-add" data-act="emp-add">أو سجّل إنجازًا خارجيًّا</button>
     </div>
    </div>
    ${fresh ? `<div class="eh-seal" aria-hidden="true"><img src="/brand-motif.svg" alt=""></div>`
     : `<div class="eh-num" role="img" aria-label="${num(h)} ساعة تدريب هذا العام">
     <div class="eh-ring">
      <svg viewBox="0 0 120 120" aria-hidden="true">
       <circle cx="60" cy="60" r="${R}" class="eh-trk"/>
       <circle cx="60" cy="60" r="${R}" class="eh-arc" style="stroke-dasharray:${C};stroke-dashoffset:${C * (1 - pc / 100)}"/>
      </svg><b class="num">${num(h)}</b></div>
     <span>${h === 1 ? 'ساعة' : h === 2 ? 'ساعتان' : Number.isInteger(h) && h % 100 >= 3 && h % 100 <= 10 ? 'ساعات' : 'ساعة'} هذا العام</span>
    </div>`}
   </div>
  </header>
  ${ehSay()}`;
}

/* ---------- واصل من حيث وقفت ---------- */
// الشيء غير المكتمل أقوى جاذبٍ نفسيّ، والمنصة تعرف أين وقف بالثانية.
// والصورة من يوتيوب نفسه: لا رفعَ ولا تخزينَ ولا كلفة، وهي صورة محتواكم
// لا صورةٌ مزاجية من الإنترنت.
function ehNextPick(u) {
  const libs = DB.libs.filter(l => l.status === 'published' && inc(l)
    && !libPassed(u.id, l.id) && allLessons(l).some(x => getProg(u.id, x.id)));
  if (!libs.length) return null;
  let best = null;
  libs.forEach(l => allLessons(l).forEach(les => {
    const pr = getProg(u.id, les.id); if (!pr) return;
    if (lessonDone(u.id, l, les)) return;
    const t = String(pr.at || pr.updatedAt || '');
    if (!best || t > best.t) best = { l, les, pr, t };
  }));
  if (!best) { // كل ما بدأه تمّ، فالتالي درسٌ لم يُفتح بعد
    // eslint-disable-next-line
    for (const l of libs) { const x = allLessons(l).find(z => !getProg(u.id, z.id)); if (x) { best = { l, les: x, pr: null, t: '' }; break } }
  }
  return best;
}

function ehNextCard(best) {
  if (!best) return '';
  const { l, les, pr } = best;
  const pct = Math.round(lessonPct(pr, les.dur));
  const left = Math.max(1, Math.ceil((les.dur - (pr ? coveredSec(pr) : 0)) / 60));
  return `<button class="eh-next" data-act="openlib" data-id="${l.id}">
   <span class="eh-thumb"><img src="/brand-motif.svg" alt="" aria-hidden="true">
    <i aria-hidden="true">${ico('play')}</i></span>
   <span class="eh-nt">
    <em>${pr ? 'واصل من حيث وقفت' : 'الدرس التالي لك'}</em>
    <b>${esc(les.title || 'الدرس')}</b>
    <span class="eh-nm">${esc(l.title)} · <span class="eh-left">باقٍ <bdi class="num">${num(left)}</bdi> ${left === 1 ? 'دقيقة' : left === 2 ? 'دقيقتان' : left <= 10 ? 'دقائق' : 'دقيقة'}</span></span>
    <span class="pbar"><i style="width:${pct}%"></i></span>
   </span>
   <span class="eh-go" aria-hidden="true">${ico('play')}</span></button>`;
}


/* «ابدأ من هنا»: الحساب الجديد يرى دوراتٍ يفتحها، لا عمودًا فارغًا */
function ehStart(u) {
  const r = (typeof recommendedFor === 'function' ? recommendedFor(u) : []).slice(0, 3);
  if (!r.length) return '';
  return `<section class="card pad eh-start">
   <h2 class="emp-h2" style="margin:0 0 3px">ابدأ بواحدةٍ من هذي</h2>
   <p class="small muted" style="margin-bottom:12px">مقترحةٌ على مسمّاك الوظيفي وما ينقصك.</p>
   ${r.map(({ c }) => `<button class="eh-start-i" data-act="go" data-v="opportunities">
    <span class="eh-start-ic">${ico('book')}</span>
    <span class="eh-start-t"><b>${esc(c.title)}</b><em>${dow(c.date)} ${fmt(c.date)} · ${esc(c.fmt || '')} · ${arCount(c.hours, ['ساعة واحدة', 'ساعتان', 'ساعات', 'ساعة'], v => `<bdi class="num">${num(v)}</bdi>`)}</em></span>
   </button>`).join('')}</section>`;
}
