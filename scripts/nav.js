/* ================= قائمة موحّدة حسب الصلاحيات (بدون تبديل يدوي بين الأدوار) ================= */
// كل مستخدم يشوف قائمة وحدة: أقسام الموظف، وتنضاف لها أقسام القيادة أو إدارة التدريب أو إدارة النظام حسب صفاته.
// الخادم ما تغيّر: كل طلب يحمل الدور المناسب للصفحة المفتوحة، فالصلاحيات تُفحص كما هي.
const ROLE_ORDER = ['employee', 'linemgr', 'trainmgr', 'gm', 'sysadmin', 'trainer'];
function navSections(u) {
  const R = (u && u.roles) || [], emp = R.includes('employee'), out = [];
  const noInbox = items => emp ? items.filter(x => x[0] !== 'inbox') : items;
  if (emp) out.push({ h: '', role: 'employee', items: NAV.employee });
  if (R.includes('linemgr')) out.push({ h: 'فريقي', role: 'linemgr', items: [['team', 'فريقي', 'users'], ['lmvisits', 'اعتماد الزيارات', 'pin'], ['track', 'بطاقات فريقي', 'flag'], ['reports', 'تقارير إدارتي', 'file']] });
  // القائمة تُبنى من NAV[role] الخام، فكان بند معتمد الاتصال المؤسسي يسقط
  // ولا يبلغ الشاشة إلا من إشعار. العلم ليس صفة، فله قسمه الخاص.
  if (typeof isCommApprover === 'function' && isCommApprover(u && u.id))
    out.push({ h: 'الاتصال المؤسسي', role: 'commvisits', items: [['commvisits', 'الاعتماد المبدئي للزيارات', 'pin']] });
  if (R.includes('trainmgr')) out.push({ h: 'إدارة التدريب', role: 'trainmgr', items: noInbox(NAV.trainmgr) });
  /* مدير الجمعية يطّلع على شاشات إدارة التدريب ولا يكتب فيها. ومن جمع
     الصفتين فقسمُ إدارة التدريب يغنيه، فلا يُعرض له القسمان. */
  if (R.includes('gm') && !R.includes('trainmgr')) out.push({ h: 'مدير الجمعية', role: 'gm', items: noInbox(NAV.gm) });
  if (R.includes('sysadmin')) out.push({ h: 'إدارة النظام', role: 'sysadmin', items: noInbox(NAV.sysadmin) });
  if (R.includes('trainer')) out.push({ h: emp ? 'المدرب' : '', role: 'trainer', items: noInbox(NAV.trainer) });
  return out;
}
function viewsOfRole(r) {
  const v = (NAV[r] || []).map(x => x[0]);
  if (r === 'employee') v.push('player', 'reader', ...Object.keys(EMP_GROUP_OF));
  if (r === 'linemgr') v.push('track', 'reports');
  /* شاشات إدارة التدريب مجموعةٌ في admplus، فلا يجدها الانتقال بأسمائها
     المفردة («libadmin»، «trackadm») ويعرض لمن جمع صفتين الرئيسيةَ بدلها. */
  if (r === 'trainmgr' && typeof TM_GROUP_OF === 'object') v.push(...Object.keys(TM_GROUP_OF));
  return v;
}
/* هل يبلغ هذا المستخدمُ هذه الشاشة أصلًا؟ يُسأل قبل عرض زرٍّ يقود
   إليها، فزرٌّ يردّه الحارسُ بصمتٍ أسوأُ من زرٍّ لا يُعرض. وشاشاتُ
   مدير التدريب مجموعةٌ في admplus، فلا تظهر في NAV باسمها المفرد. */
function canView(v) {
  const R = ((ME() || {}).roles) || [];
  // معتمد الاتصال علمٌ لا صفة، فشاشته لا تقع في قائمة صفةٍ من صفاته
  if (v === 'commvisits') return typeof isCommApprover === 'function' && !!isCommApprover(S.me);
  return R.some(r => viewsOfRole(r).includes(v));
}
function roleForView(v) {
  const u = ME(); if (!u) return S.role;
  if (viewsOfRole(S.role).includes(v)) return S.role;
  return ROLE_ORDER.find(r => u.roles.includes(r) && viewsOfRole(r).includes(v)) || S.role;
}
// الانتقال: يغيّر الدور بصمت إذا الصفحة تتبع صفة ثانية للمستخدم (يدعم أيضًا "دور:صفحة" في الإشعارات)
const _goBase = go;
go = function (v) {
  if (typeof v === 'string' && v.includes(':')) { const [r, x] = v.split(':'); if ((ME() || { roles: [] }).roles.includes(r)) setRole(r); v = x }
  const r = roleForView(v); if (r !== S.role) setRole(r);
  return _goBase(v);
};
function setRole(r) { if (S.role === r) return; try { detachPlayer() } catch (e) { } S.role = r }

// شارات الأعداد على عناصر القائمة
function navBadge(role, k) {
  const me = S.me;
  if (role === 'employee' && k === 'account') return unreadN();
  // «فريقي» كانت تعدّ طلبات التسجيل وحدها، فمن قيّم نفسه ينتظر رئيسًا لا
  // يرى أنه ينتظره: الإشعار يصل مرّة، وإن فات فلا شيء يذكّره بعدها.
  if (role === 'linemgr' && k === 'team') {
    const req = DB.enrolls.filter(e => e.status === 'pending_lm' && (U(e.userId) || {}).managerId === me).length;
    const wait = (typeof directs === 'function' ? directs(me) : []).filter(u => inc(u)
      && (typeof gapsOfEmp === 'function' ? gapsOfEmp(u) : []).some(g => g.a && g.a.self != null && g.a.mgr == null)).length;
    return req + wait;
  }
  if (role === 'linemgr' && k === 'lmvisits') return DB.visits.filter(v => v.status === 'submitted' && (U(v.userId) || {}).managerId === me).length;
  if (role === 'linemgr' && k === 'track') return trTeamCards().filter(x => !x.ack).length;
  if (role === 'trainmgr' && k === 'requests') return DB.extreq.filter(x => inc(x) && x.status === 'pending').length + DB.retakes.filter(x => inc(x) && x.status === 'pending').length;
  if (k === 'inbox') return unreadN();
  return 0;
}
function unifiedNavHtml() {
  const u = ME();
  return `<nav class="nav" aria-label="القائمة الرئيسية">${navSections(u).map(sec => `${sec.h ? `<div class="nav-h">${sec.h}</div>` : ''}${sec.items.map(([k, l, i]) => {
    const on = S.role === sec.role && navOn(k), b = navBadge(sec.role, k);
    return `<button data-act="nav" data-r="${sec.role}" data-v="${k}" class="${on ? 'on' : ''}" ${on ? 'aria-current="page"' : ''}>${ico(i)}<span>${l}</span>${b ? `<span class="badge num">${b}</span>` : ''}</button>`;
  }).join('')}`).join('')}</nav>`;
}
// شريط الجوال: أقسام الموظف الأربعة، ويُضاف «فريقي» لمن عنده فريق
function empTabsHtml() {
  const u = ME(); if (!u || !u.roles.includes('employee')) return '';
  const items = NAV.employee.map(([k, l]) => ['employee', k, l]);
  if (u.roles.includes('linemgr')) items.push(['linemgr', 'team', 'فريقي']);
  return `<nav class="emp-tabs" aria-label="الأقسام" style="grid-template-columns:repeat(${items.length},minmax(0,1fr))">${items.map(([r, k, l]) => {
    const on = (r === 'linemgr' ? S.role === 'linemgr' : S.role === 'employee' && navOn(k)), b = navBadge(r, k === 'account' ? 'account' : k);
    return `<button data-act="nav" data-r="${r}" data-v="${k}" class="${on ? 'on' : ''}" ${on ? 'aria-current="page"' : ''}>${l}${b ? ` <span class="badge num">${b}</span>` : ''}</button>`;
  }).join('')}</nav>`;
}
ACT.nav = function (t) { const r = t.dataset.r, v = t.dataset.v; setRole(r); S.nav = false; if (v === 'track' && r === 'employee') S.trackAxis = null; _goBase(v) };

// عند الدخول: من له صفة موظف يبدأ من «الرئيسية»
const _doLoginBase = doLogin;
doLogin = function (id) { _doLoginBase(id); const u = ME(); if (u && u.roles.includes('employee') && S.role !== 'employee') { S.role = 'employee'; S.view = 'home'; draw() } };

// مهام القيادة وإدارة التدريب تظهر في الرئيسية مع مهام الموظف
TASK_ICON.mgr = ['inbox', '#FBEFD9', '#8A5C12'];
const _empTasksNav = empTasks;
empTasks = function (u) {
  const T = _empTasksNav(u), add = [];
  const n = (x, f) => arCount(x, f, String);
  if (u.roles.includes('linemgr')) {
    /* شارة «فريقي» تجمع طلبات التسجيل ومن قيّم نفسه، وكانت البطاقة تسمّي
       الكلَّ طلبات تسجيل وتفتح تبويبًا يقول «لا طلبات». فصارتا بطاقتين. */
    const en = DB.enrolls.filter(e => e.status === 'pending_lm' && (U(e.userId) || {}).managerId === u.id).length,
      sa = navBadge('linemgr', 'team') - en, vs = navBadge('linemgr', 'lmvisits'), cd = navBadge('linemgr', 'track');
    if (en) add.push({ kind: 'mgr', title: n(en, ['طلب تسجيل من فريقك ينتظر موافقتك', 'طلبا تسجيل من فريقك ينتظران موافقتك', 'طلبات تسجيل من فريقك تنتظر موافقتك', 'طلبَ تسجيل من فريقك تنتظر موافقتك', 'طلب تسجيل من فريقك تنتظر موافقتك']), sub: 'دورات طلبها موظفوك', btn: 'راجع', primary: true, act: 'navteam', v: 'req' });
    if (sa > 0) add.push({ kind: 'mgr', title: n(sa, ['موظف واحد قيّم نفسه وينتظر تقييمك', 'موظفان قيّما أنفسهما وينتظران تقييمك', 'موظفين قيّموا أنفسهم وينتظرون تقييمك', 'موظفًا قيّموا أنفسهم وينتظرون تقييمك', 'موظف قيّموا أنفسهم وينتظرون تقييمك']), sub: 'تقييم الكفايات في وصفهم الوظيفي', btn: 'قيّم', primary: true, act: 'navteam', v: 'assess' });
    if (vs) add.push({ kind: 'mgr', title: `${n(vs, ['زيارة ميدانية تنتظر', 'زيارتان ميدانيتان تنتظران', 'زيارات ميدانية تنتظر', 'زيارةً ميدانية تنتظر', 'زيارة ميدانية تنتظر'])} اعتمادك`, sub: 'زيارات أرسلها موظفوك', btn: 'راجع', primary: true, act: 'navgo', v: 'linemgr:lmvisits' });
    if (cd) add.push({ kind: 'mgr', title: `${n(cd, ['بطاقة تطبيق جديدة', 'بطاقتا تطبيق جديدتان', 'بطاقات تطبيق جديدة', 'بطاقةَ تطبيق جديدة', 'بطاقة تطبيق جديدة'])} من فريقك`, sub: 'بطاقة من مسار فريقك', btn: 'اطّلع', act: 'navgo', v: 'linemgr:track' });
  }
  if (u.roles.includes('trainmgr')) {
    const rq = navBadge('trainmgr', 'requests');
    if (rq) add.push({ kind: 'mgr', title: `${n(rq, ['طلب ينتظر قرارك', 'طلبان ينتظران قرارك', 'طلبات تنتظر قرارك', 'طلبًا ينتظر قرارك', 'طلب ينتظر قرارك'])}`, sub: 'دورات خارجية وشهادات مسار وطلبات إعادة', btn: 'راجع', primary: true, act: 'navgo', v: 'trainmgr:requests' });
  }
  return add.concat(T);
};
ACT.navgo = function (t) { go(t.dataset.v) };
ACT.navteam = function (t) { S.tab.team = t.dataset.v; go('linemgr:team') };
// صفحة «بطاقات مسار القيادات» للرئيس: بطاقات فريقه فقط (مساره هو في «تعلّم»)
{ const orig = VIEWS.track; VIEWS.track = () => S.role === 'linemgr' ? vTrackTeam() : orig() }
