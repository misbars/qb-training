/* ================= لوحة مسؤول النظام: بحث وفلترة، استيراد من Excel، سجل مقروء، حماية التفريغ ================= */

/* ---------- حالة الشاشات ---------- */
S.uf = { q: '', dept: '', role: '', status: 'active' };
S.umenu = null;
S.imp = null;
S. af2 = null;
S.af2 = { cat: '', user: '', days: '30', logins: true };

/* ---------- ١) المستخدمون: بحث وفلترة وقائمة إجراءات مطويّة ---------- */
function admUserList() {
  const f = S.uf, q = f.q.trim().toLowerCase();
  return DB.users.slice()
    .sort((a, b) => a.name.localeCompare(b.name, 'ar'))
    .filter(u =>
      (!q || (u.name + ' ' + u.email + ' ' + (u.title || '')).toLowerCase().includes(q)) &&
      (!f.dept || u.deptId === f.dept) &&
      (!f.role || u.roles.includes(f.role)) &&
      (!f.status || (f.status === 'active') === (u.active !== false)));
}
VIEWS['adm-users'] = function () {
  const L = admUserList(), all = DB.users, nOn = all.filter(u => u.active !== false).length;
  const n = (x, one, two, few) => x === 1 ? one : x === 2 ? two : `${num(x)} ${few}`;
  const row = u => `<tr><td><b>${esc(u.name)}</b> ${demoTag(u)}<div class="small muted">${esc(u.title || '')}</div></td>
    <td class="num small">${esc(u.email)}<div class="small muted" style="font-size:11px">${u.phone ? esc(u.phone) : 'بلا جوال'}</div></td>
    <td class="small">${u.roles.map(r => ROLES[r]).join('، ')}${u.commApprover === true ? '<div><span class="tag">معتمد اتصال مؤسسي</span></div>' : ''}</td>
    <td class="small">${esc(deptName(u.deptId))}</td>
    <td class="small">${esc((U(u.managerId) || {}).name || '—')}</td>
    <td>${u.active === false ? '<span class="tag bad">موقوف</span>'
      : (S.noPw && S.noPw.has(u.id) && u.id !== S.me)
        ? `<span class="tag warn" title="لم تُصدَر له كلمة مرور بعد">${ico('lock')} بلا كلمة مرور</span>`
        : '<span class="tag ok">نشط</span>'}</td>
    <td style="white-space:nowrap;text-align:end;position:relative">
      <button data-act="edituser" data-id="${u.id}" class="btn ghost sm">تحرير</button>
      <button class="btn sec sm urow-b" data-act="urow" data-id="${u.id}" aria-label="إجراءات أخرى" aria-expanded="${S.umenu === u.id}">⋯</button>
      ${S.umenu === u.id ? `<div class="urow-menu">
        <button data-act="pw-reset" data-id="${u.id}">إصدار كلمة مرور مؤقتة</button>
        <button data-act="user-toggle" data-id="${u.id}">${u.active !== false ? 'إيقاف الحساب' : 'تفعيل الحساب'}</button>
        <button data-act="comm-toggle" data-id="${u.id}">${u.commApprover === true ? 'إلغاء اعتماد الاتصال المؤسسي' : 'تعيينه معتمد اتصال مؤسسي'}</button>
      </div>` : ''}</td></tr>`;
  return `${pg('المستخدمون والصلاحيات', 'كل حساب مرتبط ببريده الرسمي. الصفات تحدد ما يظهر للمستخدم من وظائف.', `<button class="btn" data-act="newuser">${ico('plus')}مستخدم جديد</button>`)}
  <div class="note" style="margin-bottom:14px">الصلاحيات تُطبَّق على الخادم: كل حساب يرى وينفّذ ما تسمح به صفته فقط.</div>
  ${admTempBroken()}${admNoPw()}${admNoMgr()}${admJobless()}
  <div class="adm-bar">
    <div class="adm-search">
      <input class="inp" id="uq" value="${esc(S.uf.q)}" placeholder="ابحث بالاسم أو البريد أو المسمى…" aria-label="بحث في المستخدمين">
    </div>
    <select class="inp" data-act="uf-set" data-k="dept" aria-label="القسم">${options(DB.depts.map(d => [d.id, (d.parent ? '— ' : '') + d.name]), S.uf.dept, 'كل الأقسام')}</select>
    <select class="inp" data-act="uf-set" data-k="role" aria-label="الصفة">${options(Object.entries(ROLES), S.uf.role, 'كل الصفات')}</select>
    <select class="inp" data-act="uf-set" data-k="status" aria-label="الحالة">${options([['active', 'النشطون'], ['off', 'الموقوفون']], S.uf.status, 'الكل')}</select>
    <button class="btn sec" data-act="imp-open">${ico('upload')}استيراد من Excel</button>
  </div>
  <div class="small muted" style="margin:10px 0 2px">${L.length === all.length
      ? `${n(all.length, 'حساب واحد', 'حسابان', 'حسابًا')} · ${n(nOn, 'نشط واحد', 'نشطان', 'نشطًا')} · ${n(all.length - nOn, 'موقوف واحد', 'موقوفان', 'موقوفًا')}`
      : `${n(L.length, 'نتيجة واحدة', 'نتيجتان', 'نتيجة')} من ${num(all.length)}`}</div>
  <div class="card tbl-wrap"><table class="sm-t"><thead><tr><th>المستخدم</th><th>البريد</th><th>الصفات</th><th>القسم</th><th>الرئيس</th><th>الحالة</th><th></th></tr></thead>
  <tbody>${L.map(row).join('') || '<tr><td colspan="7" class="muted" style="text-align:center;padding:26px">لا نتائج مطابقة</td></tr>'}</tbody></table></div>`;
};

/* ---------- ٢) الاستيراد من Excel ---------- */
const IMP_COLS = ['الاسم الكامل', 'البريد الرسمي', 'المسمى', 'الرقم الوظيفي', 'القسم', 'الوصف الوظيفي', 'الرئيس المباشر', 'الصفات'];
const roleKey = label => (Object.entries(ROLES).find(([, v]) => v === String(label).trim()) || [])[0];

async function impTemplate() {
  const dom = DB.settings.emailDomain || 'qb.org.sa';
  const example = ['محمد بن عبدالله الحربي', 'mohammed.alharbi@' + dom, 'منسق حلقات', '', (DB.depts[0] || {}).name || '', (DB.jobs[0] || {}).title || '', (DB.users.find(u => u.active !== false) || {}).name || '', ROLES.employee];
  await exportTable('نموذج-استيراد-الموظفين', [
    { name: 'الموظفون', rows: [IMP_COLS, example] },
    {
      name: 'القوائم المسموحة', rows: [['الأقسام والإدارات', 'الأوصاف الوظيفية', 'الرؤساء المتاحون', 'الصفات'],
      ...Array.from({ length: Math.max(DB.depts.length, DB.jobs.length, DB.users.length, Object.keys(ROLES).length) }, (_, i) => [
        (DB.depts[i] || {}).name || '', (DB.jobs[i] || {}).title || '',
        (DB.users.filter(u => u.active !== false)[i] || {}).name || '', Object.values(ROLES)[i] || ''])]
    },
    {
      name: 'التعليمات', rows: [['الحقل', 'إلزامي', 'ملاحظات'],
      ['الاسم الكامل', 'نعم', 'ثلاثة أحرف فأكثر'],
      ['البريد الرسمي', 'نعم', 'ينتهي بـ @' + dom + ' ولا يتكرر'],
      ['المسمى', 'لا', 'المسمى الوظيفي كما في العقد'],
      ['الرقم الوظيفي', 'لا', 'يُولَّد تلقائيًا إذا تُرك فارغًا'],
      ['القسم', 'لا', 'انسخه كما هو من ورقة «القوائم المسموحة»'],
      ['الوصف الوظيفي', 'لا', 'انسخه كما هو من ورقة «القوائم المسموحة»'],
      ['الرئيس المباشر', 'لا', 'اسم موظف موجود في المنصة'],
      ['الصفات', 'لا', 'افتراضيًا «موظف». للجمع بين صفتين افصل بفاصلة: موظف، رئيس مباشر'],
      [], ['احذف صف المثال قبل الرفع.'], ['لن يُنشأ أي حساب قبل تأكيدك في المنصة.']]
    }], 'xlsx');
}

function impParse(rows) {
  const dom = (DB.settings.emailDomain || '').toLowerCase();
  const deptBy = new Map(DB.depts.map(d => [d.name.trim(), d.id]));
  const jobBy = new Map(DB.jobs.map(j => [j.title.trim(), j.id]));
  const userBy = new Map(DB.users.map(u => [u.name.trim(), u.id]));
  const mailBy = new Map(DB.users.map(u => [u.email.toLowerCase(), u]));
  const seen = new Set(), out = { add: [], upd: [], bad: [] };
  rows.forEach((r, i) => {
    const line = i + 2, g = k => String(r[k] ?? '').trim();
    const name = g('الاسم الكامل'), email = g('البريد الرسمي').toLowerCase();
    if (!name && !email) return;
    const bad = m => out.bad.push({ line, name: name || email, msg: m });
    if (name.length < 3) return bad('الاسم ناقص أو أقل من ثلاثة أحرف');
    if (!emailOk(email)) return bad('البريد غير صالح');
    if (dom && !email.endsWith('@' + dom)) return bad('البريد خارج نطاق @' + dom);
    if (seen.has(email)) return bad('البريد مكرر داخل الملف نفسه');
    seen.add(email);
    const dName = g('القسم'), jName = g('الوصف الوظيفي'), mName = g('الرئيس المباشر');
    if (dName && !deptBy.has(dName)) return bad(`القسم «${dName}» غير موجود في الهيكل التنظيمي`);
    if (jName && !jobBy.has(jName)) return bad(`الوصف الوظيفي «${jName}» غير معرّف`);
    if (mName && !userBy.has(mName)) return bad(`الرئيس «${mName}» غير موجود في المنصة`);
    const rawRoles = g('الصفات').split(/[،,]/).map(x => x.trim()).filter(Boolean);
    const roles = rawRoles.map(roleKey);
    if (roles.some(x => !x)) return bad('صفة غير معروفة: ' + rawRoles[roles.findIndex(x => !x)]);
    const rec = {
      name, email, title: g('المسمى'), empNo: g('الرقم الوظيفي'),
      deptId: dName ? deptBy.get(dName) : null, jobId: jName ? jobBy.get(jName) : null,
      managerId: mName ? userBy.get(mName) : null, roles: roles.length ? roles : ['employee'], line
    };
    if (roles.includes('trainer')) return bad('صفة «مدرب» تحتاج ربط ملف مدرب — أضفه من المنصة');
    (mailBy.has(email) ? out.upd : out.add).push(rec);
  });
  return out;
}

function impBody() {
  const d = S.imp;
  if (!d || !d.parsed) return `<div class="m-b"><div class="ins" style="margin-bottom:14px">
      ارفع ملف Excel بأعمدة النموذج. لن يُنشأ أي حساب قبل مراجعتك للمعاينة وتأكيدك.</div>
    <div class="row wrap" style="gap:10px">
      <button class="btn sec" data-act="imp-tpl">${ico('download')}تنزيل النموذج</button>
      <label class="btn" style="cursor:pointer">اختيار ملف Excel<input type="file" id="imp_file" accept=".xlsx,.xls" style="display:none"></label>
    </div>
    <div class="small muted" style="margin-top:10px">النموذج يُبنى من بيانات منصتك: أقسامك وأوصافك الوظيفية ورؤساؤك مدرجة في ورقة «القوائم المسموحة» لتنسخ منها.</div></div>`;
  const { add, upd, bad } = d.parsed;
  const tile = (n, l, bg, fg) => `<div style="background:${bg};color:${fg};border-radius:10px;padding:11px 13px">
      <div style="font-size:21px;font-weight:700;line-height:1.2" class="num">${num(n)}</div><div style="font-size:12px">${l}</div></div>`;
  return `<div class="m-b">
    <div class="ins" style="display:flex;align-items:center;gap:10px;margin-bottom:14px">
      <b style="flex:1">${esc(d.fileName)}</b>
      <span class="small muted">${num(add.length + upd.length + bad.length)} صفًا</span>
      <button class="btn sec sm" data-act="imp-reset">تغيير الملف</button></div>
    <div class="grid g3" style="gap:10px;margin-bottom:14px">
      ${tile(add.length, 'جاهز للإضافة', 'var(--ok-bg,#DDF1E4)', '#17603A')}
      ${tile(upd.length, 'موجود مسبقًا — سيُحدَّث', '#FBEFD9', '#7A5410')}
      ${tile(bad.length, 'صف فيه خطأ', '#F7E1DE', '#8E2A1F')}</div>
    ${bad.length ? `<div class="card pad" style="margin-bottom:12px;max-height:190px;overflow:auto">
      ${bad.map(b => `<div class="small" style="color:#8E2A1F;padding:3px 0">الصف ${num(b.line)} — ${esc(b.name)}: ${esc(b.msg)}</div>`).join('')}</div>` : ''}
    <div class="small muted">بعد التأكيد تُصدَر كلمات المرور المؤقتة للحسابات الجديدة في ملف واحد.</div></div>`;
}
function impModal() {
  const d = S.imp, ready = d && d.parsed && d.parsed.add.length + d.parsed.upd.length > 0;
  mask(`${mHead('استيراد المستخدمين من Excel')}${impBody()}<div class="m-f">
    <button class="btn sec" data-act="close">إلغاء</button>
    ${ready ? `<button class="btn" data-act="imp-go">تأكيد الاستيراد · ${num(d.parsed.add.length + d.parsed.upd.length)} حساب</button>` : ''}
  </div>`, 'wide');
}

Object.assign(ACT, {
  'uf-set'(t) { S.uf[t.dataset.k] = t.value; S.umenu = null; draw() },
  'urow'(t) { S.umenu = S.umenu === t.dataset.id ? null : t.dataset.id; draw() },
  'umenu-close'() { if (S.umenu) { S.umenu = null; draw() } },
  'imp-open'() { if (!guard('user.write')) return; S.imp = {}; impModal() },
  'imp-reset'() { S.imp = {}; impModal() },
  async 'imp-tpl'() { try { await impTemplate(); toast('نُزّل النموذج') } catch (e) { toast('تعذّر توليد النموذج', errMsg(e,'تحقّق من اتصالك ثم أعد المحاولة')) } },
  async 'imp-go'() {
    if (!guard('user.write')) return;
    const { add, upd } = S.imp.parsed, created = [];
    upd.forEach(r => {
      const u = DB.users.find(x => x.email.toLowerCase() === r.email);
      Object.assign(u, { name: r.name, title: r.title || u.title, deptId: r.deptId || u.deptId, jobId: r.jobId || u.jobId, managerId: r.managerId || u.managerId, roles: r.roles });
    });
    add.forEach(r => {
      const u = { id: uid('u'), name: r.name, email: r.email, title: r.title, empNo: r.empNo || 'QB-' + (1001 + DB.users.length), deptId: r.deptId, jobId: r.jobId, managerId: r.managerId, roles: r.roles, active: true, demo: false };
      DB.users.push(u); created.push(u);
    });
    commit('users');
    audit('user.import', 'user', '', `${add.length} إضافة · ${upd.length} تحديث`);
    closeLayer(); S.imp = null; draw();
    toast(`تم الاستيراد`, `${num(add.length)} حساب جديد · ${num(upd.length)} محدَّث`);
    if (created.length) await impPasswords(created);
  },
});

/* كانت تُنزَّل في ملف إكسل واحد: ملفٌّ يفتح كل الحسابات، يبقى في
   التنزيلات ويُرسل ويُزامَن. صارت تُعرض على الشاشة مرةً واحدة، لكل
   واحدٍ رسالته وزرُّ واتسابه، ثم تُمحى بإغلاق النافذة. */
async function impPasswords(users) {
  const made = [], failed = [];
  for (const u of users) {
    try {
      const r = await api('/api/password/reset', { method: 'POST', body: JSON.stringify({ userId: u.id }) });
      made.push({ ...r, phone: (U(u.id) || {}).phone || '' });
    } catch (e) { failed.push(u.name) }
  }
  if (made.length) pwListModal(made);
  if (failed.length) toast('تعذّر إصدار كلمة المرور لـ ' + num(failed.length), failed.slice(0, 3).join('، '));
}

function pwListModal(items) {
  const rows = items.map((r, i) => {
    const msg = pwMsg(r.name, r.email, r.password), w = waNum(r.phone);
    return `<div class="pwrow">
      <div class="pwwho"><b>${esc(r.name)}</b><code dir="ltr">${esc(r.email)}</code></div>
      <code class="pwval" id="pwl_v${i}" dir="ltr">${esc(r.password)}</code>
      <textarea id="pwl_m${i}" readonly style="position:absolute;left:-9999px">${esc(msg)}</textarea>
      <div class="pwact">
        <button class="btn sec sm" data-act="copy-msg" data-t="pwl_m${i}">نسخ الرسالة</button>
        ${w ? `<a class="btn sm" href="https://wa.me/${w}?text=${encodeURIComponent(msg)}" target="_blank" rel="noopener">واتساب</a>` : ''}
      </div></div>`;
  }).join('');
  mask(`${mHead('كلمات المرور المؤقتة', `${num(items.length)} حسابًا — تُعرض الآن فقط`)}
    <div class="m-b">
      <div class="note warn">انسخ رسالة كلِّ واحدٍ وأرسلها له، ثم أغلق النافذة. لا تُصوَّر ولا تُحفظ في ملف — وكلٌّ منها تُجبَر على التغيير عند أول دخول. ولو فاتتك واحدة، أصدِر بديلها من شاشة المستخدمين.</div>
      <style>
        .pwrow{display:flex;gap:10px;align-items:center;flex-wrap:wrap;border:1px solid var(--line);border-radius:10px;padding:9px 12px;margin-top:8px}
        .pwwho{flex:1 1 220px;min-width:0;display:flex;flex-direction:column}
        .pwwho code{color:var(--muted);font-size:12px}
        .pwval{background:var(--sand,#ECE6DD);padding:3px 10px;border-radius:6px;letter-spacing:.05em}
        .pwact{display:flex;gap:6px}
      </style>
      ${rows}
    </div>
    <div class="m-f"><button class="btn" data-act="close">أغلق وامسح من الشاشة</button></div>`, 'wide');
}

/* ---------- ٣) سجل التدقيق: إخفاء الدخول، فلترة، أسماء عربية ---------- */
const AUD_ONE = {
  login: 'تسجيل دخول', logout: 'تسجيل خروج', 'login.fail': 'محاولة دخول فاشلة', denied: 'عملية مرفوضة',
  conflict: 'تعارض في الحفظ', backup: 'تنزيل نسخة احتياطية', restore: 'استعادة نسخة', export: 'تصدير تقرير',
  integrity: 'فحص سلامة البيانات', 'integrity.fix': 'إصلاح سجلات', 'reset.all': 'تفريغ كل البيانات',
  'load.demo': 'تحميل بيانات تجريبية', 'purge.demo': 'حذف البيانات التجريبية', 'demo.guest': 'إنشاء حساب تجربة',
  'password.reset': 'إصدار كلمة مرور مؤقتة', 'password.change': 'تغيير كلمة المرور', nudge: 'إرسال تذكير',
  'role.switch': 'تبديل الدور', 'seek.blocked': 'منع التقديم في الفيديو', 'user.import': 'استيراد مستخدمين',
  'settings.update': 'تعديل الإعدادات', 'enroll.promote': 'ترقية من قائمة الانتظار',
  /* سجل التدقيق هو ما تقرؤه الإدارة حين تسأل «من فعل هذا؟». وكان ما لا
     يجد له اسمًا عربيًّا يُعرض بمفتاحه الإنجليزي كما هو: عشرون إجراءً
     وسبعةَ عشر نوعًا من أصل ما يُسجَّل. والمِنخل لم يرَ إلا «session»
     لأن البذرة لا توقظ البقية. */
  'comm.delegate': 'تفويض اعتماد الزيارات', 'comm.delegate.clear': 'إلغاء تفويض اعتماد الزيارات',
  'lesson.dur.sync': 'تحديث مدة درس', 'lesson.yt.open': 'فتح درس في يوتيوب',
  'lib.split': 'تقسيم مادة إلى دروس', 'survey.submit': 'إرسال استبانة رضا',
  'test.score': 'تسجيل نتيجة اختبار', 'track.add': 'إضافة مسار لموظف',
  'track.request': 'طلب انضمام إلى مسار', 'track.rm': 'إلغاء مسار موظف',
  'trainer.create': 'إضافة مدرب', 'trainer.doc': 'إرفاق وثيقة مدرب',
  'trainer.rate': 'تقييم مدرب', 'trainer.status': 'تغيير حالة مدرب',
  'trainer.update': 'تعديل بيانات مدرب', 'visit.report': 'رفع تقرير زيارة',
  'visit.save': 'حفظ طلب زيارة', 'visit.submit': 'إرسال طلب زيارة',
  'visit.route': 'تحويل طلب زيارة إلى الرئيس المباشر',
  'assess.self': 'تقييم ذاتي للمهارات', 'assess.mgr': 'تقييم الرئيس لمهارات موظفه',
  'track.start': 'وقفة البداية في مسار', 'track.card': 'إرسال بطاقة تطبيق',
  'track.ack': 'اطّلاع الرئيس على بطاقة تطبيق', 'track.podcast': 'إتمام محاضرة في مسار',
  'track.bonus': 'بطاقة تجربة في مسار', 'track.final': 'إتمام مسار',
  'yt.embed.fail': 'تعذّر تضمين فيديو', 'yt.embed.ok': 'نجح تضمين فيديو'
};
const AUD_SUBJ = {
  user: 'حساب', dept: 'إدارة أو قسم', job: 'وصف وظيفي', comp: 'كفاية', course: 'دورة', lib: 'مادة في المكتبة',
  enroll: 'تسجيل', plan: 'خطة تدريبية', kpi: 'مؤشر', program: 'برنامج', reading: 'مادة قراءة', comment: 'تعليق',
  assess: 'تقييم مهارات', exam: 'اختبار', ext: 'طلب خارجي', retake: 'إعادة اختبار', lesson: 'درس',
  attend: 'حضور', pretest: 'اختبار قبلي', course_close: 'إغلاق دورة',
  attempt: 'محاولة اختبار', completion: 'شهادة', data: 'بيانات المنصة', eval: 'تقييم رئيس',
  extreq: 'طلب تدريب خارجي', libenr: 'تسجيل في مادة', permission: 'صلاحية',
  readprog: 'تقدّم قراءة', report: 'تقرير', session: 'جلسة', settings: 'الإعدادات',
  survey: 'استبانة', test: 'اختبار', tracks: 'المسارات', trainer: 'مدرب',
  users: 'المستخدمون', visit: 'زيارة ميدانية', trackprog: 'تقدّم المسار'
};
const AUD_VERB = {
  create: 'إنشاء', update: 'تعديل', delete: 'حذف', status: 'تغيير حالة', submit: 'إرسال', approve: 'اعتماد',
  complete: 'إكمال', request: 'طلب', register: 'تسجيل', open: 'فتح', measure: 'قياس', link: 'ربط',
  self: 'تقييم ذاتي', mgr: 'تقييم الرئيس', close: 'إغلاق', set: 'تسجيل', attest: 'إقرار', denied: 'رفض صلاحية',
  reply: 'رد', add: 'إضافة', quiz: 'اختبار قصير', sync: 'مزامنة', promote: 'ترقية'
};
function audAr(a) {
  if (AUD_ONE[a]) return AUD_ONE[a];
  const p = a.split('.');
  if (p.length >= 2 && AUD_SUBJ[p[0]] && AUD_VERB[p[1]]) return AUD_VERB[p[1]] + ' ' + AUD_SUBJ[p[0]];
  return a;
}
const AUD_CATS = [
  ['accounts', 'الحسابات والدخول', a => /^(user|password|login|logout|demo\.guest|role\.switch)/.test(a)],
  ['content', 'المحتوى التدريبي', a => /^(course|lib|reading|program|comp|job|dept|kpi)/.test(a)],
  ['enroll', 'التسجيلات والطلبات', a => /^(enroll|ext|retake|nudge|attend|plan)/.test(a)],
  ['assess', 'التقييم والاختبارات', a => /^(assess|exam|pretest|lesson|seek)/.test(a)],
  ['system', 'النظام والبيانات', a => /^(settings|backup|restore|reset|integrity|export|load\.demo|purge|denied|conflict)/.test(a)]
];
function audFiltered() {
  const f = S.af2, q = S.af.q.trim();
  const since = f.days ? Date.now() - (+f.days) * 86400e3 : 0;
  const cat = AUD_CATS.find(c => c[0] === f.cat);
  return DB.audit.slice().reverse().filter(a =>
    (f.logins || !/^(login|logout)/.test(a.action)) &&
    (!cat || cat[2](a.action)) &&
    (!f.user || a.by === f.user) &&
    (!since || new Date(a.at).getTime() >= since) &&
    (!q || (audAr(a.action) + a.action + a.byName + a.detail + a.type).includes(q)));
}
VIEWS['adm-audit'] = function () {
  const L = audFiltered(), f = S.af2;
  const who = [...new Map(DB.audit.map(a => [a.by, a.byName])).entries()].filter(([k, v]) => k && v);
  return `${pg('سجل التدقيق', `يسجّل العمليات المؤثرة: من فعل ماذا ومتى. السجل محدود بآخر ${N(3000)} عملية.`,
    `<button class="btn ghost sm" data-act="exp-audit" data-fmt="xlsx">تصدير Excel</button>`)}
  <div class="adm-bar">
    <div class="adm-search"><input class="inp" id="aq" value="${esc(S.af.q)}" placeholder="بحث في الإجراء أو المستخدم أو التفاصيل" aria-label="بحث"></div>
    <select class="inp" data-act="af2-set" data-k="cat" aria-label="نوع العملية">${options(AUD_CATS.map(c => [c[0], c[1]]), f.cat, 'كل أنواع العمليات')}</select>
    <select class="inp" data-act="af2-set" data-k="user" aria-label="المستخدم">${options(who, f.user, 'كل المستخدمين')}</select>
    <select class="inp" data-act="af2-set" data-k="days" aria-label="المدة">${options([['7', 'آخر 7 أيام'], ['30', 'آخر 30 يومًا'], ['90', 'آخر 3 أشهر']], f.days, 'كل المدة')}</select>
    <label class="chk" style="white-space:nowrap"><input type="checkbox" data-act="af2-logins" ${f.logins ? 'checked' : ''}> إظهار عمليات الدخول</label>
  </div>
  <div class="small muted" style="margin:10px 0 2px">${f.logins ? '' : 'عمليات الدخول والخروج مخفية · '}يُعرض ${num(Math.min(300, L.length))} من ${num(L.length)}</div>
  <div class="card tbl-wrap"><table class="sm-t"><thead><tr><th>الوقت</th><th>المستخدم</th><th>الإجراء</th><th>على</th><th>التفاصيل</th></tr></thead><tbody>${L.slice(0, 300).map(a => `<tr>
    <td class="small" style="white-space:nowrap">${esc(fmt(tLocal(a.at).slice(0, 10)))} · <bdi class="num">${esc(tLocal(a.at).slice(11))}</bdi></td>
    <td class="small">${esc(a.byName)}<div class="muted" style="font-size:11px">${esc(ROLES[a.role] || '')}</div></td>
    <td class="small"><span class="tag ${/denied|fail/.test(a.action) ? 'bad' : ''} mini">${esc(audAr(a.action))}</span></td>
    <td class="small muted">${esc(AUD_SUBJ[a.type] || a.type || '—')}</td>
    <td class="small">${esc(a.detail)}</td></tr>`).join('') || `<tr><td colspan="5" class="muted" style="text-align:center;padding:26px">لا عمليات مطابقة${!S.af2.logins && DB.audit.some(a => /^(login|logout)/.test(a.action)) ? ' — عمليات الدخول مخفية، فعّل الخيار أعلاه لعرضها' : ''}</td></tr>`}</tbody></table></div>`;
};
Object.assign(ACT, {
  'af2-set'(t) { S.af2[t.dataset.k] = t.value; draw() },
  'af2-logins'(t) { S.af2.logins = t.checked; draw() }
});

/* ---------- ٤) البيانات: أسماء عربية وحماية التفريغ ---------- */
const COL_AR = {
  users: 'المستخدمون', depts: 'الإدارات والأقسام', jobs: 'الأوصاف الوظيفية', comps: 'الكفايات', assess: 'تقييم المهارات',
  courses: 'الدورات', libs: 'المكتبة', enrolls: 'التسجيلات', completions: 'الشهادات', surveys: 'استبانات الرضا',
  attempts: 'محاولات الاختبار', progress: 'تقدّم المشاهدة', tests: 'الاختبارات', mgrEvals: 'تقييم الرؤساء',
  kpis: 'المؤشرات', kpiMeas: 'قياسات المؤشرات', kpiLinks: 'روابط المؤشرات', programs: 'البرامج', plans: 'الخطط',
  trainers: 'المدربون', mails: 'الرسائل', audit: 'سجل التدقيق', nominations: 'الترشيحات', libenr: 'تسجيلات المكتبة',
  readings: 'مواد القراءة', readprog: 'تقدّم القراءة', comments: 'التعليقات', extreq: 'الطلبات الخارجية',
  visits: 'الزيارات الميدانية', retakes: 'طلبات الإعادة', files: 'الملفات', tracks: 'المسارات',
  trackprog: 'تقدّم المسارات', settings: 'الإعدادات'
};
{
  const orig = VIEWS['adm-data'];
  VIEWS['adm-data'] = () => orig().replace(/<span class="small muted">([A-Za-z]+)<\/span>/g,
    (m, c) => COL_AR[c] ? `<span class="small muted">${COL_AR[c]}</span>` : m);
}
ACT['reset-all'] = function () {
  if (!guard('backup')) return;
  const tot = COLS.reduce((n, c) => n + DB[c].length, 0);
  const big = [['users', 'حسابًا'], ['courses', 'دورة'], ['completions', 'شهادة'], ['enrolls', 'تسجيلًا']]
    .filter(([c]) => DB[c].length).map(([c, w]) => `${num(DB[c].length)} ${w}`).join('، ');
  const last = lsGet('qb.lastBackup');
  const ago = last ? Math.round((Date.now() - +last) / 86400e3) : null;
  mask(`${mHead('تفريغ كل البيانات')}<div class="m-b">
   <div class="note warn" style="margin-bottom:12px">سيُحذف <b class="num">${num(tot)} سجلًا</b>: ${esc(big)}، وكل ما بُني عليها. لا يمكن التراجع عن هذه العملية إلا باستعادة نسخة احتياطية.</div>
   <div class="small muted" style="margin-bottom:12px">آخر نسخة احتياطية: <b>${last ? (ago === 0 ? 'اليوم' : ago === 1 ? 'أمس' : 'قبل ' + num(ago) + ' يومًا') : 'لا توجد نسخة من هذا المتصفح'}</b></div>
   <div class="field"><label for="rs_word">للتأكيد اكتب كلمة <b>تفريغ</b> في الحقل</label>
     <input class="inp" id="rs_word" autocomplete="off" placeholder="اكتب الكلمة هنا"></div></div>
   <div class="m-f"><button class="btn sec" data-act="close">إلغاء</button>
    <button class="btn" id="rs_go" data-act="reset-ok" disabled style="background:var(--bad,#C0392B);opacity:.45;pointer-events:none">تفريغ كل البيانات</button>
    <button class="btn sec" data-act="backup" style="margin-inline-start:auto">تنزيل نسخة احتياطية أولًا</button></div>`);
};
{
  const origBackup = ACT.backup;
  ACT.backup = function (t, e) { try { lsSet('qb.lastBackup', String(Date.now())) } catch (x) { } return origBackup.call(this, t, e) };
}

/* ---------- ربط حقول البحث والتأكيد ---------- */
document.addEventListener('input', e => {
  const t = e.target;
  if (t.id === 'uq') { S.uf.q = t.value; S.umenu = null; draw() }
  else if (t.id === 'rs_word') {
    const b = document.getElementById('rs_go'), ok = t.value.trim() === 'تفريغ';
    if (b) { b.disabled = !ok; b.style.opacity = ok ? '1' : '.45'; b.style.pointerEvents = ok ? '' : 'none' }
  }
});
document.addEventListener('change', e => {
  if (e.target.id === 'imp_file' && e.target.files[0]) {
    const f = e.target.files[0];
    (async () => {
      try {
        await loadScript(CDN.xlsx);
        const buf = await f.arrayBuffer();
        const wb = XLSX.read(new Uint8Array(buf), { type: 'array' });
        const ws = wb.Sheets['الموظفون'] || wb.Sheets[wb.SheetNames[0]];
        const rows = XLSX.utils.sheet_to_json(ws, { defval: '' });
        S.imp = { fileName: f.name, parsed: impParse(rows) };
        impModal();
      } catch (err) { toast('تعذّر قراءة الملف', errMsg(err,'تأكّد أن الملف سليم وبالصيغة المطلوبة')) }
    })();
  }
});


/* معتمد الاتصال المؤسسي: علمٌ يضعه مسؤول النظام على أي حساب، فلا يُمسّ جدول الأدوار */
ACT['comm-toggle'] = function (t) {
  if (!needRole('sysadmin')) return;
  const u = U(t.dataset.id); if (!u) return;
  if (u.active === false) { toast('الحساب موقوف', 'فعّله أولًا'); return }
  u.commApprover = u.commApprover === true ? false : true;
  S.umenu = null; commit('users');
  audit(u.commApprover ? 'user.comm.on' : 'user.comm.off', 'user', u.id, u.name);
  toast(u.commApprover ? `${u.name} صار معتمدًا للاتصال المؤسسي` : `أُلغي اعتماد ${u.name} للاتصال المؤسسي`);
  draw();
};


/* قائمة الصفّ (⋯) كانت لا تُغلق إلا بضغط النقاط الثلاث مرةً أخرى، فتبقى
   مفتوحةً فوق الجدول وتحجب ما تحتها. تُغلق الآن بأي ضغطٍ خارجها وبمفتاح
   الهروب. والمستمع في طور الصعود بعد موزّع الإجراءات، فيُنفَّذ ما ضُغط
   عليه أولًا ثم تُغلق القائمة. */
document.addEventListener('click', e => {
  if (!S.umenu) return;
  if (e.target.closest('[data-act="urow"]')) return;   // زرّ الفتح والإغلاق نفسه
  // واختيارُ بندٍ منها يُغلقها أيضًا: الموزّع نفّذ البند قبل هذا المستمع،
  // والنافذة المنبثقة في طبقةٍ أخرى لا يمسّها إعادةُ رسم الجدول
  S.umenu = null; draw();
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && S.umenu && !$('#layer').innerHTML) { S.umenu = null; draw() }
});


/* ================= موظفون بلا وصف وظيفي ================= */
// الوصف الوظيفي اختياريٌّ في نموذج المستخدم، ومن خلا منه يسقط عنه نصف
// ما في المنصة بلا أن يُنبَّه أحد: لا تقييم كفايات، ولا فجوات، ولا
// تحليل احتياج، ولا ترشيحٌ مبنيٌّ عليها. ولا يراه إلا مسؤول النظام
// لأنه وحده من يكتب في المستخدمين.
// الوصفُ المعلّق كالعدم: من يشير إلى وصفٍ محذوف لا كفاياتٍ له ولا
// فجوة، لكنه كان يسقط من هذه البطاقة لأن u.jobId ليس فارغًا.
const jobless = () => DB.users.filter(u => inc(u) && u.active !== false
  && (u.roles || []).includes('employee') && !(u.jobId && jobById(u.jobId)));

// وصفٌ مؤقّتٌ بلا كفايات يُسكِت الشاشة بدل أن يشتكي: من أُسنِد إليه
// يفتح «تقييم كفاياتي» فلا يجد ما يضغطه. فيُعرض هنا ومعه زرُّ إصلاح.
function admTempBroken() {
  const j = DB.jobs.find(x => x.id === JOB_TEMP_ID);
  if (!j || (j.comps || []).length) return '';
  const n = DB.users.filter(u => inc(u) && u.jobId === JOB_TEMP_ID).length;
  return `<div class="card pad" style="margin-bottom:14px;border-color:var(--clay,#C36F61)">
   <b style="color:var(--clay,#C36F61)">${ico('alert')} «الوصف العام المؤقّت» بلا كفايات</b>
   <div class="small muted" style="line-height:1.85;margin-top:4px">
    ${n ? `${num(n)} ${n === 1 ? 'موظف مُسنَدٌ إليه يفتح' : 'موظفين مُسنَدٌ إليهم يفتحون'} «تقييم كفاياتي»` : 'من يُسنَد إليه يفتح الشاشة'}
    فلا يجد كفايةً واحدة يقيّمها. وسببه أن كفاياته كانت موسومة «تجريبي» فذهبت مع حذف البيانات التجريبية.
   </div>
   <button class="btn" style="margin-top:10px" data-act="job-temp-fix">أعِد كفايات الوصف المؤقّت</button></div>`;
}
function admJobless() {
  const L = jobless(); if (!L.length) return '';
  return `<div class="card pad adm-jl" style="margin-bottom:14px">
   <div class="row between wrap" style="gap:10px;align-items:flex-start">
    <div style="flex:1;min-width:240px">
     <b style="color:var(--clay,#C36F61)">${ico('alert')} ${num(L.length)} ${L.length === 1 ? 'موظف' : L.length === 2 ? 'موظفان' : 'موظفين'} بلا وصف وظيفي</b>
     <div class="small muted" style="line-height:1.85;margin-top:4px">لا يرى الواحد منهم «تقييم مهاراتي»، ولا تُحسب له فجوة، ولا يصله ترشيحٌ مبنيّ على كفاياته. والوصف يُسنَد من تحرير المستخدم.</div>
    </div></div>
   <div class="row wrap" style="gap:6px;margin-top:10px">${L.map(u =>
    `<button class="tag" data-act="edituser" data-id="${u.id}">${esc(u.name)}${u.title ? ` <span class="small muted">${esc(u.title)}</span>` : ''}</button>`).join('')}</div>
   <div class="note" style="margin-top:12px">
    إن تأخّرت الأوصاف الوظيفية، أسنِد إليهم <b>وصفًا عامًّا مؤقّتًا</b> بأربع كفاياتٍ تخصّ كل موظف،
    فيبدؤون التقييم اليوم. وحين يصل وصف أحدهم الحقيقي تُبدّله، <b>وتنتقل تقييماته معه</b> —
    لأن التقييم محفوظٌ بالكفاية لا بالوصف.
   </div>
   <button class="btn sec" style="margin-top:10px" data-act="job-temp-all">أسنِد الوصف العام المؤقّت لهؤلاء</button></div>`;
}

/* الوصف العام المؤقّت: كفاياتٌ عامّة تخصّ كل موظف مهما كان قسمه */
const JOB_TEMP_ID = 'job_temp_general';
// كان الوصف المؤقّت يفترض أن كفايات بيانات التجربة موجودة، فيُرشّح
// عليها؛ وهي موسومة «تجريبي» فتذهب مع زرّ حذف البيانات التجريبية.
// فخرج الوصف بلا كفاية واحدة، وشاشة «تقييم كفاياتي» فارغة ليس فيها ما
// يُضغط. والوصف المؤقّت يجلب كفاياته معه الآن بدل أن يفترضها.
const JOB_TEMP_COMPS = [
  ['comm', 'التواصل الفعّال', 3, 4],
  ['plan', 'تنظيم العمل والتخطيط', 3, 3],
  ['digital', 'المهارات الرقمية', 3, 3],
  ['service', 'خدمة المستفيدين', 3, 4],
];
// معرّفٌ جديد لا تحمله صفوفٌ محذوفة: إحياء معرّفٍ مهجور يصطدم برقم
// نسخته الباقي على الخادم فيُرفض الحفظ.
function compEnsure(key, name) {
  const f = DB.comps.find(c => c.id === key || c.name === name);
  if (f) return f.id;
  const id = 'cg_' + key;
  if (!DB.comps.some(c => c.id === id)) DB.comps.push({ id, name });
  return id;
}
function jobTempComps() {
  const out = JOB_TEMP_COMPS.map(([k, name, req, imp]) => ({ compId: compEnsure(k, name), req, imp }));
  commit('comps');
  return out;
}
function jobTempEnsure() {
  let j = DB.jobs.find(x => x.id === JOB_TEMP_ID);
  if (j) { if (!(j.comps || []).length) { j.comps = jobTempComps(); commit('jobs') } return j }
  j = { id: JOB_TEMP_ID, title: 'وصف عام مؤقّت', temp: true,
    summary: 'كفاياتٌ عامّة تخصّ كل موظف. وصفٌ مؤقّت حتى يصل الوصف الوظيفي المعتمد.',
    comps: jobTempComps() };
  DB.jobs.push(j); commit('jobs'); audit('job.create', 'job', j.id, j.title);
  return j;
}
Object.assign(ACT, {
  'job-temp-fix'() {
    if (!guard('user.write')) return;
    const j = DB.jobs.find(x => x.id === JOB_TEMP_ID); if (!j) return;
    j.comps = jobTempComps(); commit('jobs');
    audit('job.update', 'job', j.id, 'إعادة كفايات الوصف المؤقّت');
    toast('رجعت الكفايات', `${num(j.comps.length)} كفايات — الشاشة صارت تقبل التقييم`);
    draw();
  },
  'job-temp-all'() {
    if (!guard('user.write')) return;
    const L = jobless(); if (!L.length) return;
    const j = jobTempEnsure();
    if (!j.comps.length) return toast('تعذّر', 'لا توجد كفايات عامة معرّفة بعد');
    L.forEach(u => { u.jobId = j.id });
    commit('users'); audit('user.update', 'users', '', `وصف عام مؤقّت لـ ${L.length}`);
    toast('أُسنِد الوصف العام المؤقّت', `${num(L.length)} ${L.length === 1 ? 'موظف يقدر يبدأ تقييمه' : 'موظفين يقدرون يبدؤون تقييمهم'}`);
    draw();
  }
});



/* حسابٌ بلا كلمة مرور يظهر في الجدول «نشط»، وصاحبه يُردّ عن الباب
   برسالة «لم تُفعَّل كلمة مرور لهذا الحساب بعد». فمسؤول النظام يرى كل
   شيءٍ جاهزًا، و350 موظفًا يقفون خارجه أول يوم. وauth ليست من صفوف
   المزامنة، فتُقرأ من مسارٍ خاص ثم تُحفظ في S. */
S.noPw = S.noPw || null;
async function noPwLoad(force) {
  if (S.noPw && !force) return S.noPw;
  try { const r = await api('/api/auth/pending'); S.noPw = new Set(r.ids || []) }
  catch (e) { S.noPw = new Set() }
  return S.noPw;
}
const noPwList = () => {
  if (!S.noPw) return [];
  return DB.users.filter(u => inc(u) && u.active !== false && u.id !== S.me && S.noPw.has(u.id));
};
function admNoPw() {
  if (!S.noPw) { noPwLoad().then(() => { try { draw() } catch (e) {} }); return '' }
  const L = noPwList(); if (!L.length) return '';
  return `<div class="card pad" style="margin-bottom:14px;border-color:var(--clay,#C36F61)">
   <div style="flex:1;min-width:240px">
    <b style="color:var(--clay,#C36F61)">${ico('lock')} ${num(L.length)} ${L.length === 1 ? 'حساب' : L.length === 2 ? 'حسابان' : 'حسابًا'} بلا كلمة مرور</b>
    <div class="small muted" style="line-height:1.85;margin-top:4px">يظهر في الجدول «نشط»، وصاحبه يُردّ عن الباب: «لم تُفعَّل كلمة مرور لهذا الحساب بعد». لا يدخل حتى تُصدَر له واحدة.</div>
   </div>
   <div class="row wrap" style="gap:6px;margin-top:10px">${L.slice(0, 40).map(u =>
    `<button class="tag" data-act="pw-reset" data-id="${u.id}">${esc(u.name)}</button>`).join('')}${
    L.length > 40 ? `<span class="tag">+${num(L.length - 40)}</span>` : ''}</div>
   <button class="btn" style="margin-top:10px" data-act="pw-all">أصدر كلمة مرور لهؤلاء جميعًا</button>
   <div class="small muted" style="margin-top:6px">تُعرض مرةً واحدة على الشاشة مع زرّ واتساب لكل واحد، ثم تُمحى بإغلاق النافذة.</div></div>`;
}
Object.assign(ACT, {
  async 'pw-all'() {
    if (!guard('user.write')) return;
    const L = noPwList(); if (!L.length) return;
    await impPasswords(L);
    await noPwLoad(true); draw();
  }
});

/* إضافةُ مستخدمٍ جديد تُنشئ له صفّ auth بلا بصمة، فيدخل قائمة «بلا
   كلمة مرور» — لكن القائمة محفوظةٌ في S فلا تعرف بالجديد حتى تُحدَّث.
   ولولا هذا لرآها مسؤول النظام صحيحةً مرةً واحدة ثم قديمةً بعدها. */
const _saveUserNoPw = typeof saveUser === 'function' ? saveUser : null;
if (_saveUserNoPw) saveUser = function () {
  const r = _saveUserNoPw.apply(this, arguments);
  setTimeout(() => { noPwLoad(true).then(() => { try { draw() } catch (e) {} }) }, 1200);
  return r;
};


/* من لا رئيس مباشر له ينتظر من لا وجود له: زيارته الميدانية تقف عند
   محطةٍ لا يبلغها أحد. والتسجيل محروسٌ أصلًا (lmApproval && managerId)،
   والفجوة ترجع إلى التقييم الذاتي حين لا يقيّم رئيس — فالضرر الحقيقي
   محصورٌ في الزيارة.
   ولا يُعرض إلا من وقع به الضرر: رؤساء الأقسام السبعة في بيانات
   التجربة بلا رئيس وحالهم صحيحة، وبطاقةٌ تُنذر سبعًا كاذبةً تُهمَل
   حين تصدق. */
const VS_WAIT_LM = ['submitted', 'pending_lm', 'reported'];
const noMgr = () => DB.users.filter(u => inc(u) && u.active !== false
  && (u.roles || []).includes('employee') && !u.managerId && u.id !== S.me
  && DB.visits.some(v => v.userId === u.id && inc(v) && VS_WAIT_LM.includes(v.status)));
function admNoMgr() {
  const L = noMgr(); if (!L.length) return '';
  return `<div class="card pad" style="margin-bottom:14px;border-color:var(--clay,#C36F61)">
   <b style="color:var(--clay,#C36F61)">${ico('alert')} ${num(L.length)} ${L.length === 1 ? 'زيارة' : L.length === 2 ? 'زيارتان' : 'زيارات'} تنتظر رئيسًا غير موجود</b>
   <div class="small muted" style="line-height:1.85;margin-top:4px">اعتماد الزيارة الميدانية للرئيس المباشر وحده، وهؤلاء بلا رئيس مباشر — فزيارتهم واقفةٌ عند محطةٍ لا يبلغها أحد. أسنِد إليهم رئيسًا من تحرير المستخدم.</div>
   <div class="row wrap" style="gap:6px;margin-top:10px">${L.slice(0, 40).map(u =>
    `<button class="tag" data-act="edituser" data-id="${u.id}">${esc(u.name)}</button>`).join('')}</div></div>`;
}

/* ===== قائمة إدارة التدريب: 14 بندًا مسطّحًا ← 6 =====
   الموظف نُظِّمت قائمته في خمس مجموعات، وإدارة التدريب — وهي من تفتح
   المنصة كل يوم — تُركت بأربعة عشر بندًا في عمودٍ واحد. والآلية هي
   آلية مجموعات الموظف نفسها، لا جديد فيها. */
const TM_GROUPS = {
  // «المدربون» و«الإشعارات» مشتركتان مع مجموعات الموظف، فتُترك
  // خارج التجميع لئلا تتداخل الطبقتان على شاشةٍ واحدة.
  tmcontent: { label: 'المحتوى', icon: 'layers', subs: [
    ['courses', 'الدورات والحضور'], ['libadmin', 'المكتبة الإلكترونية'],
    ['trackadm', 'المسارات التدريبية'], ['plans', 'الخطط والبرامج']] },
  tmpeople: { label: 'المتدربون', icon: 'users', subs: [
    ['trainees', 'إنجاز المتدربين'], ['needs', 'تحليل الاحتياج']] },
  tmreports: { label: 'التقارير', icon: 'chart', subs: [
    ['reports', 'التقارير والمؤشرات'], ['activities', 'الأنشطة والتطوير'], ['impact', 'قياس الأثر']] },
};
const TM_GROUP_OF = {};
Object.entries(TM_GROUPS).forEach(([g, o]) => o.subs.forEach(([v]) => TM_GROUP_OF[v] = g));
NAV.trainmgr = [
  ['dash', 'لوحة التحكم', 'chart'],
  ['requests', 'الطلبات والمتابعة', 'inbox'],
  ...Object.entries(TM_GROUPS).map(([g, o]) => [g, o.label, o.icon]),
  ['trainers', 'المدربون', 'users'],
  ['help', 'دليل التشغيل والحسابات', 'file'],
  ['inbox', 'الإشعارات', 'mail'],
];
S.tmLast = S.tmLast || {};
function tmGroupBar(g, cur) {
  const o = TM_GROUPS[g];
  return `<div class="emp-sub" role="tablist" aria-label="${esc(o.label)}">${o.subs.map(([v, l]) =>
    `<button role="tab" class="${v === cur ? 'on' : ''}" aria-selected="${v === cur}" data-act="go" data-v="${v}">${esc(l)}${
      navBadge('trainmgr', v) ? ` <span class="badge num">${navBadge('trainmgr', v)}</span>` : ''}</button>`).join('')}</div>`;
}
Object.entries(TM_GROUPS).forEach(([g, o]) => {
  VIEWS[g] = () => { const v = S.tmLast[g] || o.subs[0][0]; S.view = v; return VIEWS[v]() };
  o.subs.forEach(([v]) => { const orig = VIEWS[v]; if (!orig) return;
    VIEWS[v] = () => { if (S.role !== 'trainmgr') return orig(); S.tmLast[g] = v; return tmGroupBar(g, v) + orig() } });
});
// إبراز المجموعة في القائمة، وقبولُ شاشاتها الداخلية في موجّه الصفحات
const _navOnTm = navOn;
navOn = function (k) { if (S.role === 'trainmgr' && TM_GROUP_OF[S.view]) return TM_GROUP_OF[S.view] === k; return _navOnTm.apply(this, arguments) };
// الشريط يضيفه غلافُ VIEWS نفسه، فلا يضيفه هذا الغلاف مرّةً أخرى —
// مهمّته أن يمرّر شاشات المجموعات من فحص «هل هي في القائمة؟» لا غير.
const _viewTm = view;
/* وشاشات المجموعات تُرسم من هنا لا من view() الأصلي، فلا تمرّ بحمايته:
   صفٌّ تالفٌ واحد (تضمين فيديو بلا تاريخ مثلًا) كان يُسقط التبويب برسالةٍ
   إنجليزية بدل بطاقة «تعذّر عرض هذه الصفحة» ومعها باب العودة. */
view = function () {
  if (S.role === 'trainmgr' && TM_GROUP_OF[S.view]) {
    try { return VIEWS[S.view]() } catch (e) { console.error('[dal]', S.view, e);
      return `<div class="card empty">${ico('alert')}<div>تعذّر عرض هذه الصفحة.<div class="small muted" style="margin-top:6px">جرّب تحديث الصفحة. فإن تكرّر، أبلغ مسؤول النظام وأخبره أنك كنت في «${esc(NAV_LABEL(S.view))}».</div></div><button class="btn sec" style="margin-top:12px" data-act="go" data-v="${esc(HOME_OF[S.role] || 'home')}">العودة للرئيسية</button></div>` }
  }
  return _viewTm.apply(this, arguments);
};
