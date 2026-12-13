// قواعد الصلاحيات في الخادم — مشتركة
const OWNER = { users: 'id', assess: 'empId', enrolls: 'userId', completions: 'userId', surveys: 'userId', attempts: 'userId', progress: 'userId', tests: 'userId', libenr: 'userId', readprog: 'userId', comments: 'userId', extreq: 'userId', visits: 'userId', retakes: 'userId', files: 'by', mgrEvals: 'by', mails: 'to', trackprog: 'userId', nominations: 'empId' };
const TM_COLS = ['jobs','comps','courses','libs','programs','plans','trainers','kpis','kpiMeas','kpiLinks','readings','enrolls','completions','surveys','attempts','progress','tests','mgrEvals','nominations','libenr','readprog','comments','extreq','visits','retakes','files','assess','tracks','trackprog'];
const ADM_COLS = ['users','depts','jobs','comps'];
const ID_OF = { assess: o => `as_${o.empId}_${o.compId}`, progress: o => `${o.userId}|${o.lessonId}`,
  readprog: o => `${o.userId}|${o.readingId}`, trackprog: o => `tp_${o.userId}_${o.track}` };
// تسجيلٌ جديد بلا حضورٍ ولا درجات: هذه يسجّلها مدير التدريب وحده
const ENR_FRESH = o => o.att !== true && o.pre == null && o.post == null;
export const changed = (a, b) => { const ks = new Set([...Object.keys(a || {}), ...Object.keys(b || {})]); return [...ks].filter(k => JSON.stringify((a || {})[k]) !== JSON.stringify((b || {})[k])) };

/* ===== مسار اعتماد الزيارة الميدانية =====
   الزيارة تُطلب قبل تنفيذها: الاتصال المؤسسي ← الرئيس المباشر ← تنفيذ ←
   تقرير وشاهد ← اعتماد الرئيس. العميل يرسم المسار، والخادم هو الذي يُلزِم به:
   لولا ذلك لأمكن لموظف أن يرسل صفًّا حالته 'closed' فتُحتسب له زيارة لم تقع. */
// «reqAt» ليس منها: هو ختم إرسال الموظف طلبه، وغيابه يجعل «approved» زيارةً
// منفَّذة في صفوف ما قبل المسار. فلا يحذفه قرار، ولا يُرسَل طلبٌ بدونه.
const VS_DECIDE = ['status','decisions','decidedAt','decidedBy','mgrNote','statusLog','lmAt','okAt','closedAt','repAt'];
const VS_REPORT = ['status','decisions','repAt','people','start','end','durMin','topics','results','recs','attach'];
const VS_FROM = { // من أي حالة إلى أي حالة، ومن يملك النقل
  pending_comm: { who: 'comm', to: ['pending_lm','returned','rejected'] },
  pending_lm:   { who: 'lm',   to: ['approved','returned','rejected'] },
  submitted:    { who: 'lm',   to: ['approved','returned','rejected'] }, // صفوف ما قبل المسار الجديد
  reported:     { who: 'lm',   to: ['closed','returned','rejected'] }
};
/* نوع الزيارة: جهةٌ تُزار، أو خبيرٌ يُقابَل. يُشترط عند الإرسال، والمسوّدة
   تُحفظ بدونه. وصفوف ما قبل الحقل تبقى بلا نوع ولا تُرفض. */
const VS_KINDS = ['org', 'expert'];
const vsKindBad = (o, st) => {
  if (o.kind != null && !VS_KINDS.includes(o.kind)) return 'نوع الزيارة: «زيارة جهة» أو «زيارة خبير»';
  if (st !== 'draft' && !VS_KINDS.includes(o.kind)) return 'اختر نوع الزيارة قبل إرسالها';
  return null;
};
function visitRule(ses, oldO, newO, del, ctx, diff, only) {
  const me = ses.user.id, role = ses.role;
  const isComm = ctx.isComm ? ctx.isComm() === true : (ses.user.commApprover === true && ses.user.active !== false);
  const owner = (newO || oldO || {}).userId;
  const oldSt = oldO && oldO.status, newSt = newO && newO.status;

  if (del) return oldO && owner === me && oldSt === 'draft' ? true : 'لا تُحذف الزيارة بعد إرسالها';

  // إنشاء: الموظف لنفسه فقط، وبحالة غير محسومة
  if (!oldO) {
    if (owner !== me) return 'لا يُنشئ أحد طلب زيارة باسم غيره';
    const start = (ctx.commOnFor ? ctx.commOnFor(owner) : (ctx.commOn && ctx.commOn())) ? ['draft','pending_comm'] : ['draft','pending_comm','pending_lm'];
    if (!start.includes(newSt)) return `لا يبدأ طلب الزيارة بحالة «${newSt}»`;
    const kb = vsKindBad(newO, newSt); if (kb) return kb;
    if (newSt !== 'draft' && !newO.reqAt) return 'طلب الزيارة يُرسل بتاريخ إرساله';
    if (newO.durMin || (newO.attach || []).length || newO.closedAt || newO.okAt) return 'بيانات التنفيذ تُرفع بعد التصريح بالزيارة';
    if ((newO.decisions || []).some(d => d && d.action !== 'submit')) return 'لا يعتمد الموظف طلبه بنفسه';
    return true;
  }

  // صاحب الطلب: إعادة إرسال بعد تعديل، أو رفع التقرير بعد التصريح
  if (owner === me) {
    if (['draft','returned'].includes(oldSt)) {
      const start = (ctx.commOnFor ? ctx.commOnFor(owner) : (ctx.commOn && ctx.commOn())) ? ['draft','pending_comm'] : ['draft','pending_comm','pending_lm'];
      if (!start.includes(newSt)) return `لا ينقل الموظف طلبه من «${oldSt}» إلى «${newSt}»`;
      const kb = vsKindBad(newO, newSt); if (kb) return kb;
      /* إعادة الإرسال كانت تقبل أي حقل: مدةٌ تُكتب مع الطلب وختمُ إرسالٍ
         يُحذف، فتُحتسب الزيارة بمدتها لحظةَ الموافقة عليها، قبل أن تقع وبلا
         تقريرٍ ولا شاهد. بيانات التنفيذ لا تتغيّر هنا، وتُرفع مع التقرير. */
      if (newSt !== 'draft' && !newO.reqAt) return 'طلب الزيارة يُرسل بتاريخ إرساله';
      if (['durMin','attach','closedAt','okAt','repAt'].some(k => diff.includes(k))) return 'بيانات التنفيذ تُرفع بعد التصريح بالزيارة';
      if (diff.includes('decisions') && (newO.decisions || []).slice((oldO.decisions || []).length).some(d => d && d.action !== 'submit')) return 'لا يعتمد الموظف طلبه بنفسه';
      return true;
    }
    if (oldSt === 'approved' && newSt === 'reported') {
      if (!only(...VS_REPORT)) return 'لا يُعدَّل في التقرير غير بيانات التنفيذ';
      if (!(newO.attach || []).length) return 'الشاهد مطلوب لإغلاق الزيارة';
      if ((newO.decisions || []).slice((oldO.decisions || []).length).some(d => d && d.action !== 'report')) return 'لا يعتمد الموظف تقريره بنفسه';
      return true;
    }
    return `لا يملك صاحب الطلب نقله من «${oldSt}» إلى «${newSt}»`;
  }

  // القرارات: كلٌّ في محطته، ولا يمسّ غير حقول القرار
  const step = VS_FROM[oldSt];
  if (!step) return `الزيارة في حالة «${oldSt}» ولا تقبل قرارًا`;
  if (!step.to.includes(newSt)) return `نقل غير مسموح من «${oldSt}» إلى «${newSt}»`;
  if (!only(...VS_DECIDE)) return 'قرار الزيارة لا يعدّل بياناتها';
  if (step.who === 'comm') {
    if (!isComm) return 'الموافقة المبدئية لمعتمد الاتصال المؤسسي وحده';
  } else {
    if (role !== 'linemgr' || !ctx.team().includes(owner)) return 'اعتماد الزيارة للرئيس المباشر للموظف وحده';
  }
  const od = oldO.decisions || [], nd = newO.decisions || [];
  if (nd.length < od.length || JSON.stringify(nd.slice(0, od.length)) !== JSON.stringify(od)) return 'لا يُعاد كتابة سجل القرارات';
  if (nd.slice(od.length).some(d => !d || d.by !== me)) return 'القرار يُنسب إلى من اتخذه';
  return true;
}

export function authorize(ses, col, oldO, newO, del, ctx) {
  if (col === 'watch') return 'احتساب المشاهدة من الخادم وحده';
  const team = ctx.team;
  const me = ses.user.id, role = ses.role, row = newO || oldO;
  const diff = changed(oldO, newO);
  /* سجلاتٌ معرّفها مشتقٌّ من صاحبها وهدفها: يُشترط ذلك عند الإنشاء. كان
     أيُّ موظفٍ يُنشئ لنفسه صفًّا بمعرّف زميله، فيسبقه إليه ويبقى له، فلا
     يقدر الزميل على تقييمه الذاتي ولا قراءته ولا تقدّمه في درسٍ أو مسار. */
  if (!oldO && newO && ID_OF[col] && newO.id !== ID_OF[col](newO)) return 'معرّف السجل لا يطابق صاحبه';
  const ownerF = OWNER[col], isOwn = ownerF && row && row[ownerF] === me && (!oldO || oldO[ownerF] === me);
  /* المعرّف مفتاحُ الصفّ، لا يتغيّر ولا يُغيَّر: شرطُ الكتابة في
     WHERE هو المعرّف نفسه. وكان يُحسب «تغييرًا» حين يرسله العميل في
     جسم الصفّ والخادم لا يخزّنه فيه — وهذا حال «settings» وحدها من
     بين كل المجموعات. فكان الفرق ['id','showDemo'] لا ['showDemo']،
     فتسقط only وتُرفض كلُّ كتابةٍ لغير مسؤول النظام برسالةٍ تقول إن
     الإعدادات له وحده — وهي رسالةٌ تَصدُق في غير موضعها. */
  const only = (...ks) => diff.every(k => k === 'id' || ks.includes(k));
  // سجل التدقيق والإشعارات: إضافة فقط
  if (col === 'audit') { if (oldO) return del ? 'skip' : 'لا يُعدَّل سجل التدقيق'; return newO.by === me ? true : 'لا يُكتب التدقيق باسم مستخدم آخر' }
  if (col === 'mails') {
    /* صفةُ الاطّلاع لا تُرسل لغيرها: التذكير عملٌ تشغيليٌّ لإدارة التدريب. */
    if (!oldO && role === 'gm' && newO.to !== me) return 'مدير الجمعية صفةُ اطّلاع: لا يُرسل إشعارات لغيره';
    if (!oldO) return true;
    if (oldO.to === me && (del || only('unread'))) return true;
    // إشعارٌ تجريبيٌّ موجَّه إلى مستخدمٍ حُذف لا يصل أحدًا ولا يُحذف:
    // يبقى معلّقًا فيُبقي معه شريط «بيانات تجريبية» فوق بيانات حقيقية
    if (del && role === 'sysadmin' && oldO.demo === true) return true;
    return 'لا يمكن تعديل إشعارات مستخدم آخر';
  }
  // حالة تضمين فيديو يوتيوب يسجّلها مشغّل أي مستخدم؛ لا يُسمح بغيرها
  if (col === 'libs' && oldO && diff.length && only('embed')) return true;
  if (col === 'settings') {
    if (role === 'sysadmin') return true;
    if (role === 'trainmgr' && only('showDemo')) return true;
    return 'الإعدادات العامة لمسؤول النظام فقط';
  }
  if (col === 'visits' && role !== 'trainmgr' && role !== 'sysadmin')
    return visitRule(ses, oldO, newO, del, ctx, diff, only);
  if (role === 'trainmgr') {
    if (TM_COLS.includes(col)) return true;
    if (col === 'users' && isOwn && only('phone','bio','title','photo','prefs','lastSeen')) return true;
    return `مدير التدريب لا يملك صلاحية الكتابة في «${col}»`;
  }
  if (role === 'sysadmin') {
    if (col === 'users' && oldO && oldO.id === me && diff.some(k => ['roles','active'].includes(k))) return 'لا يغيّر مسؤول النظام أدوار حسابه أو حالته بنفسه';
    if (ADM_COLS.includes(col)) return true;
    // استثناءٌ واحد: حذف صفٍّ موسومٍ «تجريبي». زرّ «حذف البيانات
    // التجريبية» في شاشة مسؤول النظام كان يُفرِغ الشاشة ولا يبلغ الخادم،
    // فيُعلَن النجاح ثم تعود البذرة مع أول إعادة تحميل. والفصل بين
    // الصلاحيات باقٍ: لا إنشاء ولا تعديل، وحذفُ الحقيقي ممنوع كما كان.
    if (del && oldO && oldO.demo === true) return true;
    // ومسؤولُ النظام موظفٌ أيضًا. والفصل المقصود أن لا يدير محتوى
    // التدريب ولا يمسّ سجلّات غيره — لا أن يُمنع من أن يتدرّب. وكان
    // الفرعُ ينتهي بـ return فيُغلق عليه كلَّ شيء: لا تسجيل في دورة،
    // ولا مشاهدة، ولا تقييمٌ ذاتي، ولا استبانة. يسقط الآن إلى السجلات
    // الشخصية كما يسقط الرئيسُ المباشر والمدرّب.
    if (!isOwn || !(ses.user.roles || []).includes('employee'))
      return `مسؤول النظام لا يكتب في سجلات التدريب «${col}»`;
    // يقع للأسفل: تصرفاته على سجلاته الشخصية كموظف
  }
  /* صفةُ الاطّلاع: مدير الجمعية يرى كلَّ شيء ولا يكتب في شيء. وهذا هو
     الفرقُ بينه وبين مدير التدريب — لا سعةُ النظر بل ملكيةُ القرار.
     ويسقط بعدها إلى سجلاته الشخصية كما يسقط مسؤول النظام. */
  if (role === 'gm') {
    // ملفُّه الشخصي له دائمًا، وسجلاتُه التدريبية له إن كان موظفًا كذلك
    const personal = isOwn && (col === 'users' ||
      (OWNER[col] && (ses.user.roles || []).includes('employee')));
    if (!personal && (TM_COLS.includes(col) || ADM_COLS.includes(col)))
      return 'مدير الجمعية صفةُ اطّلاع: لا كتابةَ في سجلات التدريب';
  }
  if (role === 'linemgr') {
    const T = team(me), target = row && (row.userId || row.empId);
    if (col === 'assess' && T.includes(target) && only('mgr','mgrAt','causes','note','history')) return true;
    if (col === 'mgrEvals' && row.by === me && T.includes(row.userId)) return true;
    /* الترشيح يحمل صاحبه في empId لا userId، وكان الشرط يبدأ بـ«!row.userId»
       فيصدق دائمًا: فمرّ ترشيحُ موظفٍ من قسمٍ آخر، ومرّ محوُ ترشيحٍ كتبته
       إدارة التدريب. العضويةُ تُسأل عن المالك الفعلي، قديمًا وجديدًا. */
    if (col === 'nominations') {
      const oldT = oldO && (oldO.userId || oldO.empId);
      if (!target || !T.includes(target)) return 'الترشيح لمن في فريقك وحدهم';
      if (oldT && !T.includes(oldT)) return 'الترشيح لمن في فريقك وحدهم';
      return true;
    }
    /* تسجيلُ موظفٍ في فريقه: كان يُقبل بأي حالةٍ وحضور، فيصير «حضر»
       شهادةً بلا حضور. للرئيس أن يرشّح (بانتظار إدارة التدريب) وأن يبتّ
       في طلبٍ ينتظره، ولا غير. */
    if (col === 'enrolls' && T.includes(target)) {
      if (del) return 'لا يحذف الرئيس المباشر تسجيلًا';
      if (!oldO) return newO.status === 'pending_tm' && newO.by === me && ENR_FRESH(newO) ? true : 'الترشيح يبدأ بانتظار اعتماد إدارة التدريب، وبلا حضور';
      if (oldO.userId === newO.userId && oldO.status === 'pending_lm' && ['registered', 'waitlist', 'rejected'].includes(newO.status) &&
          only('status', 'note', 'lmBy', 'lmAt', 'decidedAt', 'decisions', 'statusLog')) return true;
      return 'قرار الرئيس المباشر على طلبات التسجيل التي تنتظره وحدها';
    }
    if (['visits','extreq'].includes(col) && T.includes(target) && only('status','decisions','decidedAt','mgrNote','statusLog')) return true;
    if (col === 'trackprog' && oldO && T.includes(oldO.userId) && only('acks')) return true;
    if (col === 'comments' && only('replies','status','statusLog')) return 'الرئيس المباشر لا يدير التعليقات';
    // يقع للأسفل: تصرفاته على سجلاته الشخصية كموظف
  }
  if (role === 'trainer') {
    // التعليق على برنامجٍ من برامجه وحده؛ والهدف لا يتغيّر لأن only يحصر الفرق
    if (col === 'comments' && oldO && only('replies','status','statusLog'))
      return trainerOwns(ctx, oldO.targetType, oldO.targetId) ? true : 'التعليق على برنامج مدرب آخر';
    if (col === 'trainers' && oldO && ses.user.trainerId === oldO.id && only('bio','quals','phone','email','cats')) return true;
  }
  // السجلات الشخصية (أي دور، على سجلاته فقط)
  if (!isOwn) return `لا يملك دور «${role}» تعديل سجل يخص مستخدمًا آخر في «${col}»`;
  if (del && !['progress','readprog','files','comments','mails'].includes(col)) return 'الحذف غير مسموح لهذا السجل';
  switch (col) {
    case 'users': {
      if (diff.includes('commDeleg')) {
        if (ses.user.commApprover !== true) return 'التفويض لمعتمد الاتصال المؤسسي الأصيل وحده';
        if (!only('commDeleg')) return 'التفويض يُحفظ وحده';
        const d = newO.commDeleg;
        if (d === null || d === undefined) return true;            // سحب التفويض
        if (typeof d !== 'object' || Array.isArray(d)) return 'تفويض غير صالح';
        if (Object.keys(d).some(k => !['to','until','by','at'].includes(k))) return 'حقول تفويض غير معروفة';
        if (typeof d.to !== 'string' || !/^[A-Za-z0-9_|.\-]{1,100}$/.test(d.to) || d.to === me) return 'اختر موظفًا غير نفسك';
        if (!/^\d{4}-\d{2}-\d{2}$/.test(d.until || '')) return 'تاريخ انتهاء التفويض غير صالح';
        const days = Math.floor(Date.parse(d.until + 'T00:00:00Z') / 864e5) - Math.floor(Date.now() / 864e5);
        if (days < 0) return 'تاريخ انتهاء التفويض في الماضي';
        if (days > 180) return 'أقصى مدة للتفويض 180 يومًا';
        if (d.by !== me) return 'التفويض يُنسب إلى من فوّض';
        if (ctx.sameUnit && !ctx.sameUnit(d.to)) return 'التفويض لزملاء إدارتك أو مرؤوسيك وحدهم';
        return true;
      }
      return only('phone','bio','photo','prefs','lastSeen') ? true : 'لا يعدّل الموظف دوره أو إدارته أو حالته';
    }
    case 'assess': {
      // الصفّ الجديد تُحسب كل حقوله «تغييرًا»، ومنها حقول الرئيس، فكان
      // إنشاؤه يُرفض دائمًا: لا يقيّم الموظف إلا كفايةً لها صفٌّ سابق.
      // وفي بيانات التجربة كانت الصفوف مولَّدةً سلفًا فاختفى العيب،
      // وفي جمعيةٍ تبدأ من الصفر يُرفض كل تقييمٍ ذاتيّ أوّل.
      if (!oldO) {
        if (newO.empId !== me) return 'التقييم الذاتي لصاحبه وحده';
        if (newO.mgr != null || newO.mgrAt || (newO.causes || []).length || newO.note)
          return 'تقييم الرئيس لا يكتبه الموظف';
        return true;
      }
      return only('self', 'selfAt', 'history', 'selfNote') ? true : 'تقييم الرئيس لا يكتبه الموظف';
    }
    case 'enrolls': {
      if (!oldO) {
        if (!ENR_FRESH(newO)) return 'الحضور والدرجات يسجّلها مدير التدريب';
        // حين يُشترط اعتماد الرئيس يبدأ الطلب عنده، فلا يتخطّاه الموظف إلى «مسجّل»
        const start = ctx.lmApproval && ctx.lmApproval() && ses.user.managerId ? ['pending_lm'] : ['registered', 'waitlist', 'pending'];
        return start.includes(newO.status) ? true : 'لا يسجّل الموظف نفسه بحالة «' + newO.status + '»';
      }
      /* بعد التسجيل لا يملك الموظف منه إلا أمرين: أن يلغيه، أو أن يكتب
         تقييمه الذاتي قبل الدورة وبعدها. كان يقدر يغيّر الدورة نفسها بعد
         الحضور، فتنتقل الساعات إلى دورةٍ لم يحضرها. */
      if (only('selfPre', 'selfPost')) return true;
      if (only('status') && ['cancelled', 'withdrawn', 'canceled'].includes(newO.status)) return true;
      if (diff.some(k => ['att','pre','post'].includes(k))) return 'الحضور والدرجات يسجّلها مدير التدريب';
      return 'لا يعدّل الموظف تسجيله إلا بالإلغاء أو بتقييمه الذاتي';
    }
    case 'extreq': case 'visits': case 'retakes':
      if (!oldO) { // طلب جديد: يُقبل ما دام غير محسوم (الحقول الفارغة مسموحة)
        const empty = v => v == null || v === '' || (Array.isArray(v) && !v.length) || (typeof v === 'object' && !Array.isArray(v) && !Object.keys(v).length);
        if (['approved', 'rejected', 'returned'].includes(newO.status) || !empty(newO.decidedAt) || !empty(newO.decidedBy) || (Array.isArray(newO.decisions) && newO.decisions.some(d => d && ['approve','reject','return','approved','rejected','returned'].includes(d.action || d.decision)))) return 'لا يعتمد الموظف طلبه بنفسه';
        return true;
      }
      // الدورة الخارجية وإعادة المحاولة: إذا بُتّ فيها لا يعدّلها صاحبها (الساعات والعنوان والتاريخ)
      if (col !== 'visits' && !['pending', 'returned', 'draft'].includes(oldO.status)) return 'لا يُعدَّل الطلب بعد البتّ فيه';
      { // تعديل طلب قائم: يسمح بإعادة الإرسال أو السحب، ويمنع أي قرار
        const od = oldO.decisions || [], nd = newO.decisions || [];
        const decOk = !diff.includes('decisions') || (nd.length >= od.length && JSON.stringify(nd.slice(0, od.length)) === JSON.stringify(od) && nd.slice(od.length).every(d => d && d.by === me && !['approve','reject','return','approved','rejected','returned'].includes(d.action)));
        if (!decOk || diff.some(k => ['decidedAt','decidedBy'].includes(k)) || (diff.includes('status') && ['approved','rejected','returned'].includes(newO.status))) return 'لا يعتمد الموظف طلبه بنفسه';
      }
      return true;
    // الدرجات والشهادات يصدرها الخادم بعد تصحيحه هو؛ لا يكتبها المتدرّب
    case 'completions': return 'الإنجاز والشهادة يصدرهما الخادم بعد اجتياز الاختبار';
    case 'attempts': case 'tests': return 'نتيجة الاختبار يسجّلها الخادم بعد تصحيحه';
    case 'mgrEvals': return 'تقييم الأثر للرئيس المباشر فقط';
    case 'trackprog': return diff.includes('acks') ? 'اطلاع الرئيس يكتبه الرئيس المباشر' : true;
    default: return true;
  }
}


/* ============ ترشيح القراءة ============
   الكتابة كانت محميّة، أما القراءة فكانت مفتوحة: كل من يسجّل دخوله
   يتسلّم كل الصفوف. هنا نقرّر لكل صف: يُرسل كاملًا، أم مختصرًا، أم لا يُرسل.

   المبدأ: الموظف يرى سجلاته، والرئيس المباشر يرى فريقه، ومدير التدريب
   يرى سجلات التدريب لأنه مسؤول عنها، ومسؤول النظام يرى الكل لأن النسخ
   الاحتياطي والاستعادة من مهامه. */

// سجلات شخصية لا يراها غير صاحبها ورؤسائه
const PRIVATE = ['assess','mgrEvals','surveys','attempts','tests','progress','readprog',
                 'libenr','extreq','visits','retakes','trackprog','files','nominations'];

// سجلات يحتاج الجميع مجاميعها: تُختصر لغير أصحابها بدل أن تُحجب
// (عدّاد المقاعد يَعُدّ تسجيلات الجميع، وترقيم الشهادات يعتمد على عدد الإنجازات)
const VS_SHARED = ['approved', 'reported', 'closed'];
const VS_PEER = ['id', 'userId', 'org', 'kind', 'date', 'demo'];

const PROJECT = { enrolls: ['id','courseId','status'], completions: ['id','kind','refId'] };

// حقول في ملف المستخدم لا تخصّ زملاءه
const USER_HIDE = ['phone','prefs'];

// حقول ملف المدرب التي لا تعرضها الشاشة إلا لإدارة التدريب (trainerModal، شرط mgr)
const TRAINER_HIDE = ['exp','quals','email','phone','docs','mgrRatings'];

// جسم الإشعار يُعرض كـHTML، فلا يُقبل إلا بوسوم عرض بسيطة بلا خصائص عدا class
const MAIL_TAGS = /<\/?(?:p|br|b|strong|em|i|u|ul|ol|li|span|small|h4|h5)(?:\s+class="[A-Za-z0-9 _-]{0,40}")?\s*\/?>/gi;
const bodyOk = v => !/[<>]/.test(String(v == null ? '' : v).replace(MAIL_TAGS, ''));

// المعرّفات الحقيقية تحمل هوية صاحبها (en_u_fahad_c1)، فتُستبدل في الصفوف المختصرة
const fnv = (t, seed) => { let h = seed; for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619) } return (h >>> 0).toString(36) };
// بسرّ الخادم كمِلح، و64 بتًا بدل 32: لا جدول عكسي ولا تصادم عملي
const opaque = (id, salt) => 'x' + fnv(salt + '|' + id, 2166136261) + fnv(id + '|' + salt, 1099511627);

const strip = qs => Array.isArray(qs) ? qs.map(q => { const { ans, ...rest } = q; return rest }) : qs;
const pick = (o, ks) => { const r = {}; for (const k of ks) if (k in o) r[k] = o[k]; return r };
const omit = (o, ks) => { const r = { ...o }; for (const k of ks) delete r[k]; return r };

/* ===== المدرب: سجلات متدربي برامجه =====
   كانت هذه المجموعات تُحجب عنه أو تُختصر كما تُحجب عن أي زميل، فيرى
   تبويب «المتدربون» صفوفًا بلا أسماء، و«قبلي/بعدي/الرضا» «—» أبدًا.
   تُفتح له على برامجه وحدها (ctx.tprog من readCtx)، بالحقول التي تحتاجها
   لوحته: لا إجابات اختبارات، ولا هوية صاحب الاستبيان. والتعليقات تُحصر
   في برامجه، وما سواها لا يصله أصلًا. */
const trainerOwns = (ctx, kind, id) => !!(ctx && ctx.tprog && ctx.tprog[kind] && ctx.tprog[kind].has(id));
const TR_KIND = { l: 'lib', c: 'course', r: 'reading' };
// يرجع الصفّ المرشَّح، أو null للحجب، أو undefined ليمضي الفحص العام
function trainerRow(col, row, me, ctx) {
  const own = (k, id) => trainerOwns(ctx, k, id);
  switch (col) {
    case 'comments':
      if (row.userId === me) return undefined;
      return own(row.targetType, row.targetId) ? undefined : null;   // المجهول يُنزع في فرع comments
    case 'enrolls':     return own('course', row.courseId) ? pick(row, ['id','userId','courseId','status','att']) : undefined;
    case 'libenr':      return own('lib', row.libId) ? pick(row, ['id','userId','libId','at','status']) : undefined;
    case 'progress':    return own('lesson', row.lessonId) ? pick(row, ['id','userId','lessonId','watched','dur','updated']) : undefined;
    case 'readprog':    return own('reading', row.readingId) ? pick(row, ['id','userId','readingId','pages','quiz','done','doneAt']) : undefined;
    case 'attempts':    return own('lib', row.libId) ? pick(row, ['id','userId','libId','kind','n','score','passed','at']) : undefined;
    case 'tests':       return own(TR_KIND[row.ref] || 'course', row.refId) ? pick(row, ['id','userId','ref','refId','kind','score','at']) : undefined;
    case 'completions': return own(TR_KIND[row.kind] || 'course', row.refId) ? pick(row, ['id','userId','kind','refId']) : undefined;
    case 'surveys': {
      if (!own(TR_KIND[row.ref] || 'course', row.refId)) return undefined;
      // معرّف الاستبيان يحمل معرّف صاحبه في البذرة (sv_<المستخدم>_<الدورة>)، فيُبهَم مثله
      const o = omit(row, ['userId','note']); o.id = opaque(row.id, ctx.salt || ''); return o;
    }
  }
  return undefined;
}

export function readFilter(ses, col, row, ctx) {
  const me = ses.user.id, role = ses.role;
  if (role === 'sysadmin') return row;              // الاستعادة والنسخ الاحتياطي تحتاج الكل
  if (col === 'audit') return null;                 // سجل التدقيق لمسؤول النظام وحده
  // معتمد الاتصال المؤسسي كان يُصرَّح له بالقرار على صفٍّ لا يصل إليه أصلًا:
  // authorize تستشير ctx.isComm وreadFilter لا تستشيرها، وvisits في PRIVATE.
  // يرى ما غادر المسوّدة فقط — والمسوّدة تبقى لصاحبها.
  if (col === 'visits' && ctx.isComm && ctx.isComm() && row.status !== 'draft') return row;
  if (col === 'mails') return row.to === me ? row : null;
  // تفويض اعتماد الزيارات يكشف غياب المعتمد ومدّته ومن ينوب عنه، ولا
  // يحتاجه إلا طرفاه وإدارة التدريب. وصفةُ «معتمد اتصال مؤسسي» نفسها
  // تبقى ظاهرة: الموظف يبني عليها مسار طلبه.
  if (col === 'users') {
    if (row.id === me) return row;
    const o = omit(row, USER_HIDE);
    const d = o.commDeleg;
    if (d && role !== 'trainmgr' && d.to !== me) return omit(o, ['commDeleg']);
    return o;
  }
  /* ملف المدرب: دليل المدربين يعرض للكل الاسم واللقب والنبذة والمجالات،
     وما سواها خلف «trainer.write» في شاشة الملف — الخبرة والمؤهلات
     والبريد والجوال والوثائق وتقييم إدارة التدريب. وكانت تخرج كاملةً لكل
     من يدخل، فيقرأ الموظف ملاحظات الإدارة على مدرّبه. تبقى لإدارة التدريب
     ومدير الجمعية والمدرب نفسه. */
  if (col === 'trainers') {
    if (role === 'trainmgr' || role === 'gm' || (ses.user.trainerId && ses.user.trainerId === row.id)) return row;
    return omit(row, TRAINER_HIDE);
  }
  if (role === 'trainer') { const t = trainerRow(col, row, me, ctx); if (t !== undefined) return t }
  // التعليق المجهول يحمل هوية كاتبه في بياناته؛ تُزال عن الآخرين
  if (col === 'comments') {
    if (!row.anon || row.userId === me) return row;
    // إخفاء الاسم كان يحذف userId وحده، ومعرّف الكاتب باقٍ في statusLog —
    // فمن يفحص الحمولة يعرف صاحب التعليق «المجهول». يُنزع من الاثنين.
    const o = omit(row, ['userId']);
    if (Array.isArray(o.statusLog))
      o.statusLog = o.statusLog.map(e => (e && e.by === row.userId) ? omit(e, ['by']) : e);
    if (Array.isArray(o.replies))
      o.replies = o.replies.map(r => (r && r.by === row.userId) ? omit(r, ['by']) : r);
    return o;
  }

  // إجابات الاختبارات لا تغادر الخادم إلا لمن يحرّرها
  if (col === 'libs') {
    const editor = role === 'trainmgr' || (role === 'trainer' && ses.user.trainerId && ses.user.trainerId === row.trainerId);
    return editor ? row : { ...row, quiz: strip(row.quiz), preQuiz: strip(row.preQuiz) };
  }
  if (col === 'readings') {
    if (role === 'trainmgr') return row;
    return { ...row, sections: (row.sections || []).map(x => ({ ...x, quiz: strip(x.quiz) })) };
  }

  const ownerF = OWNER[col];
  /* القائمتان منفصلتان: مجموعةٌ في PRIVATE بلا مفتاحٍ في OWNER كانت
     تخرج من هنا قبل أن يُسأل عنها فحصُ الخصوصية — فمرّت «الترشيحات»
     بكاملها إلى كل من يسجّل الدخول. الفهارس تُشارَك بإعلان، لا بسهو. */
  if (!ownerF && !PRIVATE.includes(col) && !PROJECT[col]) return row;
  const subject = (ownerF && row[ownerF]) || row.userId || row.empId;
  const mine = subject === me || row.by === me;
  if (mine) return row;
  if (role === 'trainmgr' && TM_COLS.includes(col)) return row;
  /* مدير الجمعية يطّلع على ما تطّلع عليه إدارة التدريب — لا قسمَه وحده
     كالرئيس المباشر. وإجاباتُ الاختبارات تبقى خارجَه: فرعا «libs»
     و«readings» أعلاه يشترطان «trainmgr» صراحةً، فلا يبلغانه. */
  if (role === 'gm' && TM_COLS.includes(col)) return row;
  if (role === 'linemgr' && ctx.team().includes(subject)) return row;
  /* «جهات زارها الزملاء»: من يخطّط لزيارةٍ يعرف من سبقه إليها فيسأله.
     يُكشف ما اعتُمد فقط، وبأربعة حقول: الجهة والنوع والزائر والتاريخ.
     والهدف والتقرير والملاحظات والمرفقات وسجل القرارات لا تغادر. */
  if (col === 'visits') return VS_SHARED.includes(row.status) ? pick(row, VS_PEER) : null;
  if (PRIVATE.includes(col)) return null;
  if (PROJECT[col]) { const o = pick(row, PROJECT[col]); o.id = opaque(row.id, ctx.salt || ''); return o }
  return row;
}

/* ============ فحص القيم ============
   القواعد أعلاه تفحص «من يملك تعديل ماذا»، لا «هل القيمة معقولة». وكان
   كل تحقق من القيم في المتصفح، فيكفي تجاوزه بنداء مباشر: ساعات سالبة
   تُنقص رصيد الموظف، وتواريخ سنة 2030، ونصوص بعشرين ألف حرف. */

// حدود الحقول المعروفة: القيمة بين صفر والحد
// مستويات الكفاية كانت بلا سقف في قائمةٍ فيها سقفٌ لكل شيء سواها:
// فقبل الخادم «99» فعُرض اسم المستوى «undefined»، وقبل «3.7» و«-5».
// والفجوة = المطلوب − الحالي، فمستوًى خارج المدى يلغي الفجوة بلا أن
// يشعر أحد، ويُخرج صاحبها من تحليل الاحتياج.
const CAP = { hours: 500, score: 100, passScore: 100, requiredPct: 100, pct: 100, maxAttempts: 20,
              seats: 5000, creditHours: 200, estMin: 20000, exp: 70, dur: 86400, n: 1000,
              round: 100, days: 400, pages: 5000, maxRate: 4, best: 100,
              self: 5, mgr: 5, req: 5, imp: 5 };
// حقولٌ لا تقبل إلا عددًا صحيحًا: نصٌّ أو كسرٌ فيها يُخرج الفجوة NaN،
// وNaN في ترتيب تحليل الاحتياج ترتيبٌ لا يُعرف ما يخرج منه.
const INT_ONLY = { assess: ['self', 'mgr'], jobs: ['req', 'imp'] };
// حقول اسمها عددي في مجموعات أخرى، لكنها في هذه المجموعة نصّ بشري:
// «dur» في تعريف المسار هو «ساعة و52 دقيقة» لا عدد ثوانٍ. والاستثناء
// بالمجموعة لا بالاسم، حتى تبقى القاعدة قائمة في كل ما عداها.
const TXT_OK = { tracks: ['dur'] };
/* و«pages» اسمٌ عدديٌّ في مواضعَ أخرى، لكنه هنا بنيةٌ لا رقم: في المادة
   المقروءة قائمةُ صفحاتٍ بمصادرها، وفي تقدّم القراءة خريطةُ ثوانٍ لكل
   صفحة. فكان كلُّ حفظٍ لتقدّم القراءة يُردّ بـ«يجب أن تكون رقمًا»،
   في هذي المادة وفي التي سبقتها: ما قرأه أحدٌ كان يُعرض ولا يُحفظ.
   والاستثناء بالمجموعة لا بالاسم، فيبقى الشرط قائمًا في كل ما عداها. */
const LIST_OK = { readings: ['pages'], readprog: ['pages'] };
const MAX_STR = 8000;        // أطول نص مقبول في حقل واحد
const MAX_DOC = 200000;      // أكبر حجم لسجل واحد
const FILE_DATA_MAX = 180000;// محتوى المرفق بعد base64 ≈ 130 ك.ب من الملف
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const MAIL_TXT = ['to', 'from', 'subj', 'title', 'body', 'cta', 'go', 'date', 'at'];
// مجموعاتٌ حالتها رمزٌ لاتيني (registered وpending_lm وما شابه). البرامج
// خارجها عمدًا: حالتها نصٌّ عربي («منفذ»، «مخطط»).
const STATUS_COLS = ['comments', 'extreq', 'retakes', 'enrolls', 'visits'];
const STATUS_RE = /^[a-z_]{0,32}$/;
// مجالات المدرب مفاتيح معروفة. كانت تُقبل أي قيمة، فتُطبع في دليل المدربين كودًا يُنفَّذ
const CAT_KEYS = ['quran', 'lead', 'digital', 'gov', 'comm', 'service'];
// الدورات والخطط تُجدول مستقبلًا؛ وما عداها لا يُسجَّل بتاريخ آتٍ
const AHEAD_DAYS = { courses: 1095, plans: 1095, programs: 1095, kpis: 1095, kpiMeas: 1095, tracks: 1095, visits: 400 }; // الزيارة تُطلب قبل تنفيذها، فتاريخها في المستقبل

const dayNum = d => Math.floor(Date.parse(d + 'T00:00:00Z') / 864e5);

// الملفات تُخزَّن كـdata URL؛ النوع والبصمة يُفحصان في الخادم لا في المتصفح وحده
// مطابقة كاملة لا بادئة: كانت البادئة تسمح بإلحاق محارف انفلات بعدها
const FILE_OK = [
  [/^data:application\/pdf;base64,JVBER[A-Za-z0-9+/]*={0,2}$/, 'application/pdf'],
  [/^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/]*={0,2}$/, 'image/jpeg'],
  [/^data:image\/png;base64,iVBOR[A-Za-z0-9+/]*={0,2}$/, 'image/png']
];

export function validate(col, obj) {
  if (obj == null) return true;
  // المعرّف يُطبع داخل خصائص HTML في الواجهة؛ حصره بمحارف آمنة يقطع الحقن من منبعه
  if (obj.id != null && !/^[A-Za-z0-9_|.\-]{1,100}$/.test(String(obj.id))) return 'معرّف السجل يحتوي محارف غير مسموحة';
  if (col === 'mails' && !bodyOk(obj.body)) return 'نص الإشعار يحتوي وسومًا غير مسموحة';
  // حقول الإشعار نصوص. كان رقمٌ في «at» يُخزَّن، فيرمي ترتيبُ الإشعارات خطأً
  // قبل رسم الواجهة، فلا تفتح المنصة لمستلمه أبدًا، ولا يقدر غيره يحذفه.
  if (col === 'mails') for (const k of MAIL_TXT)
    if (obj[k] != null && typeof obj[k] !== 'string') return `قيمة «${k}» في الإشعار يجب أن تكون نصًّا`;
  if (col === 'trainers' && obj.cats != null && (!Array.isArray(obj.cats) || obj.cats.some(k => !CAT_KEYS.includes(k))))
    return 'مجال تدريبي غير معروف';
  // الحالة رمزٌ لا نص: تُطبع في صفحات غير كاتبها (إدارة التدريب والمدرب
  // والرئيس)، وكانت قيمةٌ فيها وسومٌ تُنفَّذ هناك كودًا.
  if (STATUS_COLS.includes(col) && obj.status != null && !(typeof obj.status === 'string' && STATUS_RE.test(obj.status)))
    return 'قيمة الحالة غير صالحة';
  // رئيسُ نفسه يُسقط الفصل كلَّه: يعتمد طلبه ويقيّم نفسه. يُمنع عند
  // الحفظ أيضًا لا عند القراءة وحدها، فلا يبقى في البيانات أصلًا.
  if (col === 'users' && obj.managerId && obj.managerId === obj.id)
    return 'لا يكون المستخدم رئيسَ نفسه';
  if (col === 'files') {
    const d = String(obj.data || '');
    const hit = FILE_OK.find(([re]) => re.test(d));
    if (!hit) return 'نوع الملف غير مسموح أو لا يطابق محتواه';
    if (obj.type && obj.type !== hit[1]) return 'نوع الملف المعلن لا يطابق محتواه';
    if (d.length > FILE_DATA_MAX) return 'الملف أكبر من الحد المسموح';
  }
  if (JSON.stringify(obj).length > MAX_DOC) return 'السجل أكبر من الحد المسموح';
  const today = dayNum(new Date().toISOString().slice(0, 10));
  const ahead = AHEAD_DAYS[col] ?? 2;        // يومان هامشًا لفروق المناطق الزمنية
  let bad = null;
  const txtOk = TXT_OK[col] || [];
  const listOk = LIST_OK[col] || [];
  const intOnly = INT_ONLY[col] || [];
  const walk = (v, key, depth) => {
    if (bad || depth > 8) return;
    if (typeof v === 'number') {
      if (!Number.isFinite(v)) return void (bad = `قيمة غير رقمية في «${key}»`);
      if (Math.abs(v) > 1e7) return void (bad = `قيمة خارج المدى في «${key}»`);
      const cap = (txtOk.includes(key) || listOk.includes(key)) ? undefined : CAP[key];
      if (cap !== undefined && (v < 0 || v > cap)) return void (bad = `قيمة «${key}» يجب أن تكون بين 0 و${cap}`);
      if (intOnly.includes(key) && !Number.isInteger(v)) bad = `قيمة «${key}» يجب أن تكون عددًا صحيحًا`;
      return;
    }
    if (typeof v === 'string' && intOnly.includes(key) && v !== '')
      return void (bad = `قيمة «${key}» يجب أن تكون رقمًا`);
    if (Array.isArray(v) && intOnly.includes(key))
      return void (bad = `قيمة «${key}» يجب أن تكون رقمًا`);
    if (typeof v === 'string') {
      // محتوى الملف نصٌّ طويل بطبعه، وحدُّه قاعدةُ files أعلاه لا حدُّ
      // الحقول. وبدون هذا الاستثناء كان MAX_STR يرفض كل مرفقٍ حقيقي
      // ويُبطل قاعدةَ files نفسها قبل أن تُفحص.
      const lim = (col === 'files' && key === 'data') ? FILE_DATA_MAX : MAX_STR;
      if (v.length > lim) return void (bad = `نص «${key}» أطول من ${lim} حرفًا`);
      if ((key === 'date' || key.endsWith('Date')) && v) {
        if (!DATE_RE.test(v)) return void (bad = `تاريخ «${key}» غير صالح`);
        const d = dayNum(v);
        if (!Number.isFinite(d)) return void (bad = `تاريخ «${key}» غير صالح`);
        if (d > today + ahead) bad = `تاريخ «${key}» في المستقبل`;
        else if (d < today - 36500) bad = `تاريخ «${key}» قديم بصورة غير معقولة`;
      }
      return;
    }
    if (Array.isArray(v)) { if (v.length > 5000) return void (bad = `قائمة «${key}» أطول من الحد`); v.forEach(x => walk(x, key, depth + 1)); return }
    if (v && typeof v === 'object') for (const k of Object.keys(v)) {
      const x = v[k];
      // حقل عددي وصلته قيمة ليست رقمًا (نص أو كائن) — يُرفض بدل أن يُخزَّن ويُفسد الحسابات
      if (CAP[k] !== undefined && !txtOk.includes(k) && !listOk.includes(k) && x !== null && x !== undefined && typeof x !== 'number') { bad = `قيمة «${k}» يجب أن تكون رقمًا`; return }
      walk(x, k, depth + 1);
    }
  };
  walk(obj, col, 0);
  return bad || true;
}
