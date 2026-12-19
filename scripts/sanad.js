/* ================= سَنَد: مساعدك في دال =================
   زرٌّ ثابت في الزاوية يفتح المحادثة: عمودًا جنب الصفحة على الكمبيوتر،
   ومن تحت في الجوال. التصغير يُبقيها كما هي،
   وهي محفوظةٌ في الخادم فتلقاها من أي جهاز. و«إنهاء» يحذفها بعد التأكيد.

   ما يعرفه سند يُبنى هنا من دوال الشاشات نفسها (الرئيسية، فريقي، لوحة
   المدرب، الطلبات، لوحة التحكم، المستخدمون)، فيرى ما تراه شاشة صاحبه
   لا أكثر. وأزراره تمرّ بمعالجات الأزرار نفسها، فلا يكتب شيئًا بنفسه. */
const SAN = { st: 'idle', on: false, open: false, msgs: [], left: null, cap: null, busy: false, draft: '', usage: null, uLoading: false };
const SAN_I = {
  spark: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.5l2 5.6 5.6 2-5.6 2L12 17.7l-2-5.6-5.6-2 5.6-2z"/><path d="M19 15.5l.8 2.2 2.2.8-2.2.8L19 21.5l-.8-2.2-2.2-.8 2.2-.8z"/></svg>',
  min: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>',
  x: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12"/><path d="M18 6L6 18"/></svg>',
  end: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16"/><path d="M9 7V4.5h6V7"/><path d="M6.5 7l1 13h9l1-13"/></svg>',
  send: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 12H5"/><path d="M11 6l-6 6 6 6"/></svg>',
  go: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12H5"/><path d="M11 6l-6 6 6 6"/></svg>',
};
// الأفعال التي يحق لزرّ سند أن يستدعيها — هي نفسها قائمة الخادم
const SAN_ACTS = ['go', 'navgo', 'navteam', 'openlib', 'rate', 'emp-visit', 'visit-report', 'tr-axis', 'tr-ask', 'tr-open', 'ext-new', 'visit-new', 'team-assess'];
const SAN_SUG = {
  employee: ['كم باقي لي على مستهدف السنة؟', 'اختبرني في المحور اللي وصلته', 'أبي أسجّل دورة خارجية أو أطلب زيارة، وش أسوي؟'],
  linemgr: ['وش ينتظرني من فريقي؟', 'ساعدني أكتب ملاحظة على زيارة', 'مين في فريقي يحتاج تدريب؟'],
  trainer: ['وش التعليقات اللي تنتظر ردّي؟', 'كيف تغيّرت نتائج دورتي بين القبلي والبعدي؟', 'مين تعثّر من متدربيني؟'],
  trainmgr: ['وش ينتظر قراري اليوم؟', 'وش الطلبات المتأخرة عندي؟', 'وش أكثر احتياج تدريبي ما غطّيناه؟'],
  gm: ['وش يحتاج متابعتي هالأسبوع؟', 'وش أبرز رقم في التدريب هالشهر؟', 'أي إدارة أضعف في التدريب؟'],
  sysadmin: ['ليش فلان ما يقدر يدخل؟', 'ليش انرفض الحفظ؟'],
};

/* حالات طلبات الموظف وتسجيلاته، جملةً جاهزة لكل حالة من بياناته نفسها: سند
   ينقلها ولا يستنتجها. كان لا يرى قائمة الانتظار ولا التسجيل بعد أسبوع ولا
   أسماء الشهادات، فإذا سُئل «ضمنت المقعد؟» أو «وين شهادتي؟» خمّن. */
function sanReqLines(u, clip) {
  const L = [], T = TODAY(), first = x => String((x && x.name) || '').split(' ')[0];
  const mg = U(u.managerId), mgN = mg ? 'رئيسه ' + first(mg) : 'رئيسه المباشر';
  const recent = d => !!d && String(d).slice(0, 10) >= addDays(T, -45);
  const noteOf = x => { const d = (x.decisions || []).slice(-1)[0]; return d && d.note ? `، والملاحظة: «${clip(d.note, 110)}»` : '' };
  const when = c => c.fmt === 'ذاتي' ? 'متاحة حتى ' + fmt(c.date) : `${dow(c.date)} ${fmt(c.date)}${c.time ? ' الساعة ' + c.time : ''}`;
  DB.enrolls.filter(e => e.userId === u.id && inc(e)).forEach(e => {
    const c = courseById(e.courseId); if (!c) return;
    const n = `«${clip(c.title, 60)}»`, past = String(c.date || '').slice(0, 10) < T;
    const s = {
      registered: past ? `مسجّل في ${n} وموعدها مضى (${fmt(c.date)})، ولم يُعتمد إتمامها بعد: الحضور والإتمام تسجّلهما إدارة التدريب.` : `مسجّل في ${n} ومقعده مؤكّد، موعدها ${when(c)}.`,
      attended: `حضوره مسجّل في ${n}، والإتمام والشهادة عند إدارة التدريب.`,
      waitlist: past ? `في قائمة الانتظار لـ${n} وموعدها مضى (${fmt(c.date)})، فلن ينتقل منها إلى مقعد.` : `في قائمة الانتظار لـ${n}، ومقعده غير مؤكّد. موعدها ${when(c)}، وإن فرغ مقعد قبله انتقل إليه تلقائيًا بالأسبق ووصله إشعار.`,
      pending_lm: `طلب تسجيله في ${n} عند ${mgN} لاعتماده، ومقعده غير مؤكّد بعد.`,
      pending_tm: e.by && e.by !== u.id ? `رشّحه ${first(U(e.by)) || 'رئيسه'} لـ${n}، والترشيح عند إدارة التدريب لاعتماده، ومقعده غير مؤكّد بعد.` : `طلب تسجيله في ${n} عند إدارة التدريب لاعتماده.`,
      rejected: recent(e.at) ? `رُفض طلب تسجيله في ${n}، وسبب الرفض وصله في إشعاراته. ولا يظهر في شاشاته من رفضه: رئيسه أو إدارة التدريب.` : null,
    }[e.status];
    if (s) L.push(s);
  });
  DB.visits.filter(v => v.userId === u.id && inc(v)).forEach(v => {
    const n = `زيارة «${clip(v.org || 'جهة', 50)}»`, D = v.decisions || [], last = D[D.length - 1] || {};
    const comm = D.some(d => d.stage === 'comm' && d.action === 'approve');
    const lm = `${comm ? 'وافق الاتصال المؤسسي عليها موافقةً مبدئية، و' : ''}بقي تصريح ${mgN}، فلا يذهب قبل أن يصرّح له.`;
    const s = {
      draft: `${n}: مسودة لم تُرسل.`,
      pending_comm: `${n}: عند معتمد الاتصال المؤسسي للموافقة المبدئية، ثم تنتقل إلى ${mgN} للتصريح.`,
      pending_lm: `${n}: ${lm}`, submitted: `${n}: ${lm}`,
      approved: `${n}: صرّح بها ${mgN}، موعدها ${fmt(v.date)}. ${String(v.date) <= T ? 'بقي أن يرفع التقرير والشاهد.' : 'بعد تنفيذها يرفع التقرير والشاهد.'}`,
      reported: `${n}: تقريرها وشاهدها عند ${mgN} لاعتمادهما، وباعتمادهما تُغلق.`,
      returned: `${n}: أعادها ${last.stage === 'comm' ? 'الاتصال المؤسسي' : mgN} إليه للتعديل، وهذا ليس رفضًا${noteOf(v)}.`,
      rejected: recent(v.decidedAt || v.at) ? `${n}: رُفضت${noteOf(v)}.` : null,
      closed: recent(v.closedAt) ? `${n}: مغلقة، اعتمد رئيسه تقريرها.` : null,
    }[v.status];
    if (s) L.push(s);
  });
  DB.extreq.filter(x => x.userId === u.id && inc(x)).forEach(x => {
    const n = `الدورة الخارجية «${clip(x.title, 50)}»`;
    const s = {
      pending: `${n}: عند إدارة التدريب لاعتمادها.`, submitted: `${n}: عند إدارة التدريب لاعتمادها.`,
      returned: `${n}: أعادتها إدارة التدريب للتعديل${noteOf(x)}.`,
      approved: recent(x.decidedAt || x.at) ? `${n}: اعتُمدت وأُضيفت ساعاتها إلى سجله.` : null,
      rejected: recent(x.decidedAt || x.at) ? `${n}: رُفضت${noteOf(x)}.` : null,
    }[x.status];
    if (s) L.push(s);
  });
  DB.retakes.filter(r => r.userId === u.id && inc(r)).forEach(r => {
    const n = `طلب إعادة «${clip(titleOf('l', r.libId) || 'دورة', 50)}»`;
    const s = {
      pending: `${n}: عند إدارة التدريب لقرارها، ومحاولاته السابقة محفوظة.`, pending_tm: `${n}: عند إدارة التدريب لقرارها، ومحاولاته السابقة محفوظة.`,
      approved: recent(r.decidedAt || r.at) ? `${n}: وافقت عليه إدارة التدريب، فانفتحت له الدورة والاختبار من جديد.` : null,
      rejected: recent(r.decidedAt || r.at) ? `${n}: لم توافق عليه إدارة التدريب.` : null,
    }[r.status];
    if (s) L.push(s);
  });
  DB.completions.filter(c => c.userId === u.id && inc(c) && c.pending).forEach(c => L.push(`إتمام «${clip(titleOf(c.kind, c.refId) || 'دورة', 50)}»: مسجّل وبانتظار اعتماد إدارة التدريب، وبعده تصدر الشهادة وتُحتسب الساعات.`));
  return L;
}

/* ---------- السياق: ما تعرضه شاشات المستخدم ---------- */
function sanCtx() {
  const u = ME(); if (!u) return { ctx: '', acts: [] };
  const L = [], A = [], Y = TODAY().slice(0, 4), R = u.roles || [];
  const txt = s => String(s == null ? '' : s).replace(/<[^>]*>/g, ' ').replace(/&[a-z]+;/g, ' ').replace(/\s+/g, ' ').trim();
  const clip = (s, n) => { s = txt(s); return s.length > n ? s.slice(0, n - 1) + '…' : s };
  const act = (k, l, a, o) => {
    if (A.length >= 20 || A.some(x => x.k === k) || !SAN_ACTS.includes(a)) return;
    const x = { k, l: clip(l, 58), a };
    for (const f of ['v', 'id', 'kind', 't']) if (o && o[f] != null && o[f] !== '') x[f] = String(o[f]);
    A.push(x);
  };
  // العدد مع معدوده بالعربية الصحيحة، فينقله النموذج كما هو: «موظفان»، «4 موظفين»، «12 موظفًا»
  const cnt = (n, one, two, few, many) => n === 1 ? one : n === 2 ? two : n >= 3 && n <= 10 ? `${n} ${few}` : `${n} ${many}`;
  const emps = n => cnt(n, 'موظف واحد', 'موظفان', 'موظفين', 'موظفًا');
  const ago = d => d <= 0 ? ' من اليوم' : ' منذ ' + (d === 1 ? 'يوم' : d === 2 ? 'يومين' : d <= 10 ? d + ' أيام' : d + ' يومًا');
  const safe = (label, f) => { try { f() } catch (e) { console.warn('sanad ctx', label, e) } };
  /* الخطوات المطلوبة منه الآن، لكل صفة: نصّها بخطابه، وما ينقصه إن ادّعى أنه سوّاها، وأسماؤها
     التي تُعرف بها في الكلام، وزرّها. يحكم بها الخادم في «تم» و«تمام» بدل أن يخمّن النموذج.
     nc: خطوة تقدّم (كمّل دورة، اختبار): تبقى عليه حتى تكتمل، فـ«تم» قبلها يُجاب بأنها ما ظهرت مكتملة */
  const NX = [], qq = a => a.map(x => '«' + x + '»').join('، '), fn = x => String((U(x) || x || {}).name || '').split(' ')[0];
  const names = a => a.length > 1 ? a.slice(0, -1).join('، ') + ' و' + a[a.length - 1] : a.join('');
  const step = (r, kd, t, n, k, b, d, nc) => NX.push({ r, kd, t, n, k: k.filter(Boolean).map(x => clip(x, 60)).slice(0, 12), b, d, nc: nc ? 1 : 0 });
  safe('head', () => {
    const here = (navOf(S.role).find(x => x[0] === S.view) || [])[1] || NAV_LABEL(S.view);
    L.push(`- اليوم ${fmt(TODAY())}. الاسم: ${u.name.split(' ')[0]}. الصفات: ${R.map(r => ROLES[r]).join('، ')}. الإدارة: ${deptName(u.deptId)}. الصفحة المفتوحة: ${here}.`);
  });

  if (R.includes('employee')) safe('employee', () => {
    const h = hoursOf(u.id, Y + '-01-01');
    // إن تجاوز المستهدف قيل صريحًا، وإلا كتب النموذج «أنجزت 50 من أصل 40»
    const over = h - TARGET_H, overT = Number.isInteger(over) ? cnt(over, 'ساعة واحدة', 'ساعتين', 'ساعات', 'ساعة') : num(over) + ' ساعة';
    L.push(h >= TARGET_H
      ? `- ساعاته هذه السنة: أنجز ${num(h)} ساعة، فحقّق مستهدفه السنوي (${TARGET_H} ساعة)${over > 0 ? ' وتجاوزه بـ' + overT : ''}. لا متبقّي عليه.`
      : `- مستهدف السنة: ${TARGET_H} ساعة. المنجز: ${num(h)} ساعة. المتبقي: ${num(TARGET_H - h)} ساعة.`);
    const cs = DB.completions.filter(c => c.userId === u.id && inc(c) && !c.pending).sort((a, b) => String(b.date).localeCompare(String(a.date)));
    L.push(cs.length ? `- شهاداته ${cnt(cs.length, 'شهادة واحدة', 'شهادتان', 'شهادات', 'شهادة')}${cs.length > 6 ? '، أحدثها' : ''}: ${cs.slice(0, 6).map(c => `«${clip(titleOf(c.kind, c.refId) || 'دورة', 48)}» (${fmt(c.date)})`).join('، ')}. تُفتح وتُطبع من «سجلي» ← «ساعاتي وشهاداتي».` : '- شهاداته: لا شهادة مسجّلة له بعد.');
    const mt = myTracks(u.id);
    if (!myJobTracks(u.id).length) {
      L.push('- المسار الوظيفي: لم يُسنَد له مسارٌ على مسمّاه بعد (له «مسار التمثّل بالقرآن» العام فقط)، وإسناده عند إدارة التدريب.');
      if (!trAskedToday()) act('ask_track', 'أبلغ إدارة التدريب', 'tr-ask'); else L.push('- أبلغ إدارة التدريب اليوم أنه بلا مسار وظيفي، وطلبه وصلهم.');
    }
    // تفاصيل المحور للمسار الذي أمامه في «مساري»، وإلا مساره الوظيفي. كانت لأول مسار دائمًا،
    // وهو «مسار التمثّل» المثبّت، فيُرسل محتوى محوره الثالث وهو في المحور الثالث من مساره الوظيفي.
    const cur = (S.view === 'track' && mt.find(t => t.id === TRACK.id)) || mt.find(t => !t.pin) || mt[0];
    mt.slice(0, 3).forEach((t, i) => {
      const s = trOf(u.id, t);
      L.push(`- المسار «${t.title}»: أكمل ${s.done} من ${axN(s.total)}.${s.next ? ` المحور التالي: ${s.next.n} «${s.next.t}».` : ' أتمّ المسار.'}`);
      act(i ? 'track' + (i + 1) : 'track', 'افتح «' + clip(t.title, 30) + '»', 'tr-open', { t: t.id });
      // في «بطاقات فريقي» لا يُرسل محتوى بطاقته هو: كان يجرّ النموذج إلى شرح بطاقته بدل بطاقات فريقه
      if (t === cur && !(S.role === 'linemgr' && S.view === 'track')) {
        const ax = (S.view === 'track' && S.trackAxis && (t.axes || []).find(a => a.n === +S.trackAxis)) || s.next;
        if (ax) {
          const c = ax.c, k = ax.k;
          L.push(clip(`- محتوى المحور ${ax.n} «${ax.t}» ${ax.s || ''}: سؤال المحور: ${ax.q || ''} ${c ? `الدورة: «${c.name}» من ${c.pf || ''}${c.tip ? '. ' + c.tip : ''}.` : ''} ${ax.p && ax.p.t ? `الحلقة الصوتية: «${ax.p.t}»${ax.p.why ? '، ' + ax.p.why : ''}.` : ''} ${k ? `بطاقة التطبيق «${k.t}»: ${k.intro || ''} الخطوات: ${(k.steps || []).join(' ')} مثال: ${k.ex || ''}` : ''}`, 1300));
        }
      }
    });
    const T = empTasks(u).filter(t => t.kind !== 'wait').slice(0, 8);
    if (T.length) L.push('- المطلوب منه في الرئيسية:');
    const inQ = x => [...String(x || '').matchAll(/«([^»]+)»/g)].map(m => m[1].trim());
    T.forEach((t, i) => {
      L.push(`  • ${clip(t.title, 90)}${t.sub ? ' — ' + clip(t.sub, 90) : ''}`);
      if (!(t.btn && t.act)) return;
      const k = 'task' + (i + 1), x = inQ(t.title)[0] || '';
      act(k, `${t.btn}: ${clip(t.title, 34)}`, t.act, { v: t.v, id: t.id, kind: t.dkind });
      const v = t.id && DB.visits.find(y => y.id === t.id), xr = t.kind === 'returned' && !v && t.sub ? clip(t.sub, 50) : '';
      if (t.kind === 'survey' && x) step('employee', 'survey', `شارك رأيك في «${x}»`, `رأيك في «${x}»`, [x], k, 'شاركت رأيك');
      else if (t.act === 'visit-report' && v) step('employee', 'vreport', `ارفع تقرير زيارتك لـ«${clip(v.org, 50)}» وشاهدها`, `تقرير زيارتك لـ«${clip(v.org, 50)}»`, [v.org], k, 'رفعته');
      else if (t.kind === 'returned' && v) step('employee', 'fix', `عدّل زيارتك لـ«${clip(v.org, 50)}» وأرسلها من جديد`, `تعديل زيارتك لـ«${clip(v.org, 50)}»`, [v.org], k, 'أرسلتها');
      else if (xr) step('employee', 'fix', `عدّل دورتك الخارجية «${xr}» وأرسلها من جديد`, `تعديل دورتك الخارجية «${xr}»`, [xr], k, 'أرسلتها');
      else if (x && ['continue', 'exam', 'retake'].includes(t.kind)) step('employee', 'learn', { continue: `كمّل «${x}»`, exam: `اختبر في «${x}»`, retake: `اطلب إعادة «${x}»` }[t.kind], { continue: `إنك خلصت «${x}»`, exam: `اختبارك في «${x}»`, retake: `طلبك إعادة «${x}»` }[t.kind], [x], k, { continue: 'خلصتها', exam: 'اختبرت', retake: 'طلبتها' }[t.kind], 1);
    });
    const RQ = sanReqLines(u, clip);
    L.push(RQ.length ? '- حالات طلباته وتسجيلاته الآن:' : '- حالات طلباته وتسجيلاته: لا طلب ولا تسجيل قائم عنده الآن.');
    RQ.slice(0, 12).forEach(x => L.push('  • ' + x));
    // قياس مهاراته وفجواته والمقترح له، من بياناته: كان إذا قال «قستها وخلصت» صدّقه
    // والتقييم لم يُحفظ، ثم بنى له «خطة» بأسئلةٍ وأقسامٍ من عنده
    safe('skills', () => {
      const G = gapsOfEmp(u), cn = g => (compById(g.jc.compId) || {}).name || '', ls = a => a.join('، ');
      const rec = recommendedFor(u);
      const crs = c => `«${clip(c.title, 50)}» (موعدها ${fmt(c.date)})`;
      act('skills', 'مهاراتي', 'go', { v: 'selfassess' });
      if (!G.length) {
        L.push('- خطته التدريبية: لا وصف وظيفي بكفاياتٍ مربوطٌ بحسابه، فلا يقدر يقيس مهاراته ولا تُبنى له خطة على نقصه. ربط الوصف الوظيفي عند مسؤول النظام.');
        L.push(rec.length ? `- دورات مفتوحة لإدارته (لم يسجّل فيها): ${ls(rec.slice(0, 4).map(x => crs(x.c)))}.` : '- لا دورات مفتوحة لإدارته الآن.');
        return;
      }
      // كل كفاية: قاسها هو؟ قيّمها رئيسه؟ وما نوع فجوتها؟ ومسودةٌ معبّأة لم تُحفظ
      const draft = Object.entries(S.selfDraft || {}).filter(([cid, v]) => { const x = assessOf(u.id, cid); return G.some(g => g.jc.compId === cid) && (!x || x.self !== v) }).map(([cid]) => (compById(cid) || {}).name || '');
      const unSelf = G.filter(g => !g.a || g.a.self == null).map(cn), unMgr = G.filter(g => !g.a || g.a.mgr == null).map(cn);
      L.push('- خطته التدريبية الآن (من «مهاراتي» وتقييم رئيسه):');
      const kN = n => cnt(n, 'كفاية واحدة', 'كفايتين', 'كفايات', 'كفاية');
      L.push(`  • قياسه لنفسه: ${!unSelf.length ? `قاس كفاياته كلها (${kN(G.length)}) وحفظ تقييمه.` : unSelf.length === G.length ? `لم يقس ولم يحفظ أي كفاية بعد من ${kN(G.length)}.` : `قاس ${G.length - unSelf.length} من ${kN(G.length)} وحفظها، وبقي لم يقسها ولم يحفظها: ${ls(unSelf)}.`}`);
      if (draft.length) L.push(`  • عبّأ تقييم ${ls(draft)} في «مهاراتي» ولم يضغط «حفظ تقييمي»، فهو غير محفوظ ولا يُحتسب.`);
      L.push(`  • تقييم رئيسه: ${unMgr.length === G.length ? 'لم يقيّمه رئيسه بعد في أي كفاية.' : unMgr.length ? `قيّمه في ${G.length - unMgr.length} من ${kN(G.length)}، وبقي: ${ls(unMgr)}.` : 'قيّمه في كفاياته كلها.'}`);
      // كل كفايةٍ في سطرٍ واحد بحالها كاملة: إن سأل عن مهارةٍ بعينها وجدها في مكانٍ واحد
      const ST = { registered: 'مسجّل ومقعده مؤكّد في', waitlist: 'في قائمة الانتظار لـ', pending_lm: 'طلب تسجيله عند رئيسه في', pending_tm: 'طلب تسجيله عند إدارة التدريب في' };
      const mine = DB.enrolls.filter(e => e.userId === u.id && ST[e.status]).map(e => ({ e, c: courseById(e.courseId) })).filter(x => x.c && x.c.date >= TODAY());
      const open = [], more = [];
      L.push(`  • كفايات وصفه الوظيفي (${kN(G.length)})، كلٌّ بحالها:`);
      G.forEach(g => {
        const n = cn(g), sv = !g.a || g.a.self == null ? (draft.includes(n) ? 'عبّأها ولم يحفظها' : 'لم يقسها') : 'قاسها', mg = g.a && g.a.mgr != null ? 'قيّمها رئيسه' : 'لم يقيّمها رئيسه';
        let st;
        if (isTrainNeed(g)) {
          const cat = mapCompToCat(g.jc.compId), o = rec.filter(x => x.why === 'gap' && x.c.cat === cat).map(x => x.c), r = mine.filter(x => x.c.cat === cat);
          // مسجّلٌ (أو طلبه قائم) في دورةٍ لهذا الاحتياج: لا تُطلب منه أخرى له في الخطوة التالية
          if (!r.length) o.forEach((c, k) => { if (!open.includes(c) && !more.includes(c)) (k ? more : open).push(c) });
          st = 'فهي احتياج تدريبي معتمد' + (r.length ? '، وهو ' + ls(r.map(x => `${ST[x.e.status]}${x.e.status === 'waitlist' ? '' : ' '}${crs(x.c)}`)) : '') + (o.length ? `، ودورات ${r.length ? 'أخرى ' : ''}مفتوحة لها لم يسجّل فيها: ${ls(o.slice(0, 3).map(crs))}` : '') + (!r.length && !o.length ? '، ولا دورة مفتوحة لها الآن (تظهر لإدارة التدريب في «تحليل الاحتياج»، وله أن يسجّل دورة خارجية)' : '');
        } else if (g.state !== 'rated') st = 'فلا يُعرف نقصه فيها بعد';
        else if (g.gap === 0) st = 'ولا نقص فيها';
        else if (g.src === 'self') st = 'وفيها نقصٌ من تقييمه لنفسه ينتظر تقييم رئيسه، ولا تُقترح لها دورة قبله';
        else if (g.type === 'non-training') st = 'وفيها نقصٌ سببه غير تدريبي بحسب رئيسه، فعلاجه معه لا بدورة';
        else st = 'وفيها نقصٌ لم يحدّد رئيسه سببه بعد، فلا يُقترح لها شيء حتى يحدّده';
        L.push(`    – «${n}»: ${sv}، و${mg}، ${st}.`);
      });
      open.sort((a, b) => a.date.localeCompare(b.date)); open.push(...more);
      const self = G.filter(g => g.state === 'rated' && g.gap > 0 && g.src === 'self');
      if (G.every(g => g.state === 'rated' && g.gap === 0)) L.push('  • لا نقص في كفاياته بعد تقييمه، فلا احتياج تدريبي عليه.');
      const aud = rec.filter(x => x.why === 'aud').map(x => x.c);
      if (aud.length) L.push(`  • دورات مفتوحة لإدارته (لم يسجّل فيها): ${ls(aud.slice(0, 3).map(crs))}.`);
      // الخطوة التالية محسوبة هنا لا يستنتجها النموذج: الأقرب تنفيذًا أولًا
      const next = [], ps = (t, kd, ...x) => { next.push(t); step('employee', kd, t, ...x) };
      if (draft.length) ps('اضغط «حفظ تقييمي» في «مهاراتي»', 'save', `إن تقييمك لـ${qq(draft)} انحفظ، عبّأته بس ما ضغطت «حفظ تقييمي»`, draft, 'skills', 'ضغطته');
      const o3 = open.slice(0, 3).map(c => clip(c.title, 50));
      if (open.length) ps(`سجّل في ${qq(o3)} من «الفرص التدريبية»`, 'reg', `تسجيلك في ${qq(o3)}`, o3, 'opps', 'سجّلت');
      const left = unSelf.filter(n => !draft.includes(n));
      if (left.length) ps(`قس ${qq(left)} في «مهاراتي» واضغط «حفظ تقييمي»`, 'measure', `إن قياسك لـ${qq(left)} انحفظ`, left, 'skills', 'حفظت تقييمك');
      if (!next.length && self.length) next.push('ما عليك شيء في القياس: باقي تقييم رئيسك لكفاياتك، وبعده تُقترح لك دورات نقصك');
      else if (!next.length && unMgr.length) next.push('ما عليك شيء في القياس: باقي تقييم رئيسك');
      const also = !open.length && aud.length ? ` وتقدر تسجّل الآن في «${clip(aud[0].title, 50)}» المفتوحة لإدارتك.` : '';
      L.push(`  • الخطوة التالية، بخطابه كما هي: ${next.length ? next.join('، ثم ') : 'ما عليك خطوة في خطتك الآن'}.${also}`);
      if (open.length || aud.length) act('opps', 'الفرص التدريبية', 'go', { v: 'opportunities' });
    });
    act('ext_new', 'سجّل دورة خارجية', 'ext-new'); act('visit_new', 'اطلب زيارة ميدانية', 'visit-new');
    act('opps', 'الفرص التدريبية', 'go', { v: 'opportunities' }); act('library', 'المكتبة الإلكترونية', 'go', { v: 'library' });
    act('record', 'سجلي التدريبي', 'go', { v: 'record' });
  });

  // معتمد الاتصال المؤسسي علمٌ على الحساب لا صفة، فلا تراه القائمة أعلاه
  if (typeof isCommApprover === 'function' && isCommApprover(u.id)) safe('comm', () => {
    const pend = DB.visits.filter(v => inc(v) && v.status === 'pending_comm' && v.userId !== u.id);
    L.push(`- أنت معتمد الاتصال المؤسسي: موافقتك المبدئية على طلبات الزيارات الميدانية تسبق اعتماد الرئيس المباشر، من «الاعتماد المبدئي للزيارات» (توافق أو تعيد الطلب أو ترفضه). بانتظار موافقتك المبدئية: ${pend.length ? cnt(pend.length, 'زيارة واحدة', 'زيارتان', 'زيارات', 'زيارة') : 'لا شيء'}.`);
    pend.slice(0, 8).forEach(v => L.push(`  • «${clip(v.org, 40)}» من ${(U(v.userId) || {}).name || ''}${v.date ? '، التاريخ المقترح ' + fmt(v.date) : ''}.`));
    act('commvisits', 'الاعتماد المبدئي للزيارات', 'go', { v: 'commvisits' });
    pend.slice(0, 4).forEach(v => step('comm', 'visit', `وافق مبدئيًا على زيارة ${(U(v.userId) || {}).name || ''} لـ«${clip(v.org, 40)}» أو أعدها له، من «الاعتماد المبدئي للزيارات»`, `موافقتك المبدئية على زيارة ${fn(v.userId)} لـ«${clip(v.org, 40)}»`, [v.org, fn(v.userId)], 'commvisits', 'قرّرت فيها'));
  });

  if (R.includes('linemgr')) safe('linemgr', () => {
    const team = directs(u.id).filter(inc);
    if (S.role === 'linemgr' && S.view === 'track') L.splice(1, 0, '- هو الآن في «بطاقات فريقي» رئيسًا: يقرأ فيها بطاقات التطبيق التي أرسلها فريقه، ويكتب للموظف ملاحظة إن شاء، ثم يضغط «اطّلعت» فيصله إشعار. وبطاقته هو في مساره، لا في هذه الصفحة.');
    L.push(`- فريقك المباشر: ${emps(team.length)}.`);
    // ملخّصٌ صريح بالفريقين أولًا: النموذج الصغير يخلط إن استنتجهما من السطور وحده
    const needs = team.slice(0, 25).filter(m => gapsOfEmp(m).some(isTrainNeed)), rest = team.slice(0, 25).filter(m => !needs.includes(m));
    if (needs.length) L.push(`- منهم ${needs.length === 1 ? 'موظف واحد' : emps(needs.length)} بحاجة تدريبية (فجوات مسجّلة): ${needs.map(m => m.name).join('، ')}.`);
    if (rest.length) L.push(`- ${needs.length ? 'وبلا' : 'كلهم بلا'} فجوات تدريبية مسجّلة: ${rest.map(m => m.name).join('، ')}.`);
    // التقييم الذاتي صريحًا بالاسم: استنتاجه من «كفايات غير مقيّمة» كان يُدخل من قيّم نفسه فيمن لم يقيّم
    const selfDone = m => DB.assess.some(a => a.empId === m.id && a.self != null);
    const sd = team.slice(0, 25).filter(selfDone), sn = team.slice(0, 25).filter(m => !selfDone(m));
    L.push(`- التقييم الذاتي للكفايات: ${sd.length ? 'قيّم نفسه ' + sd.map(m => m.name).join('، ') : 'لم يقيّم أحدٌ نفسه بعد'}.${sd.length && sn.length ? ` ولم يقيّم نفسه بعد: ${sn.map(m => m.name).join('، ')}.` : sd.length ? ' وكلهم قيّموا أنفسهم.' : ''}`);
    const wait = team.slice(0, 25).filter(m => gapsOfEmp(m).some(g => g.a && g.a.self != null && g.a.mgr == null));
    L.push(wait.length ? `- ينتظرون تقييمك لكفاياتهم، وعليه تُبنى خططهم: ${wait.map(m => m.name).join('، ')}.` : '- لا أحد من فريقك ينتظر تقييمك لكفاياته الآن.');
    team.slice(0, 25).forEach(m => {
      const gs = gapsOfEmp(m), tn = gs.filter(isTrainNeed).map(g => (compById(g.jc.compId) || {}).name).filter(Boolean);
      const un = gs.filter(g => g.state === 'unrated').length, w = gs.some(g => g.a && g.a.self != null && g.a.mgr == null);
      L.push(`  • ${m.name}: ${selfDone(m) ? 'قيّم نفسه' : 'لم يقيّم نفسه بعد'}${w ? ' وينتظر تقييمك' : ''}، ${tn.length ? 'فجوات تدريبية في ' + tn.slice(0, 4).join('، ') : 'لا فجوات تدريبية مسجّلة'}${un ? `، ${cnt(un, 'كفاية واحدة', 'كفايتان', 'كفايات', 'كفاية')} لم يكتمل تقييمها` : ''}.`);
    });
    const ids = new Set(team.map(m => m.id));
    DB.visits.filter(v => inc(v) && ids.has(v.userId) && ['submitted', 'reported', 'pending_lm'].includes(v.status)).slice(0, 8).forEach(v => {
      const since = v.status === 'reported' ? v.repAt : v.lmAt || v.at;
      const w = since ? ago(dBetween(String(since).slice(0, 10), TODAY())) : '', who = (U(v.userId) || {}).name || '';
      L.push(v.status === 'reported' ? `  • تقرير زيارة «${clip(v.org, 40)}» من ${who} ينتظر اعتمادك${w}، وباعتماده تُغلق الزيارة.` : `  • زيارة «${clip(v.org, 40)}» من ${who} تنتظر تصريحك${w}، ولا يذهب قبله.`);
    });
    const nm = x => (U(x) || {}).name || '';
    DB.enrolls.filter(e => inc(e) && ids.has(e.userId) && e.status === 'pending_lm').slice(0, 6).forEach(e =>
      L.push(`  • طلب تسجيل ${nm(e.userId)} في «${clip((courseById(e.courseId) || {}).title, 40)}» ينتظر اعتمادك (من «فريقي» ← «الطلبات»).`));
    if (typeof trTeamCards === 'function') {
      const cards = trTeamCards().filter(x => !x.ack);
      L.push(cards.length ? `- بطاقات تطبيق من فريقك تنتظر اطّلاعك (من «بطاقات فريقي»): ${cards.slice(0, 6).map(x => `${x.u.name} في المحور ${x.n} من «${clip((trackById(x.track) || {}).title || '', 40)}»`).join('، ')}.` : '- لا بطاقات تطبيق تنتظر اطّلاعك.');
    }
    const ev = evalsDue().filter(x => x.state === 'due' && ids.has(x.u.id));
    L.push(ev.length ? `- تقييمات أثر مستحقة عليك (من «فريقي» ← «تقييم الأثر»): ${ev.slice(0, 6).map(x => `${x.u.name} في «${clip(titleOf(x.cp.kind, x.cp.refId), 34)}» بعد ${x.days} يومًا`).join('، ')}.` : '- لا تقييمات أثر مستحقة عليك الآن.');
    const noms = DB.enrolls.filter(e => inc(e) && e.by === u.id && e.userId !== u.id);
    const NS = { pending_tm: 'عند إدارة التدريب', registered: 'اعتُمد ومقعده مؤكّد', waitlist: 'اعتُمد وهو في قائمة الانتظار', rejected: 'رُفض', completed: 'أتمّ الدورة', attended: 'حضر' };
    if (noms.length) L.push(`- ترشيحاتك: ${noms.slice(0, 6).map(e => `${nm(e.userId)} لـ«${clip((courseById(e.courseId) || {}).title, 34)}»: ${NS[e.status] || 'أُلغي'}`).join('، ')}.`);
    act('team', 'فريقي', 'navgo', { v: 'linemgr:team' }); act('lmvisits', 'اعتماد الزيارات', 'navgo', { v: 'linemgr:lmvisits' });
    act('team_cards', 'بطاقات فريقي', 'navgo', { v: 'linemgr:track' });
    // المطلوب منه رئيسًا، الأعجل أولًا: ما يوقف الموظف (التصريح، المقعد) ثم ما يبني خطته ثم المتابعة
    const n0 = NX.length, cr = e => clip((courseById(e.courseId) || {}).title, 40);
    DB.visits.filter(v => inc(v) && ids.has(v.userId) && ['submitted', 'pending_lm'].includes(v.status)).slice(0, 4).forEach(v => step('linemgr', 'visit', `صرّح لـ${nm(v.userId)} بزيارة «${clip(v.org, 40)}» أو أعدها له بملاحظة، من «اعتماد الزيارات»`, `قرارك في زيارة ${fn(v.userId)} لـ«${clip(v.org, 40)}»`, [v.org, fn(v.userId)], 'lmvisits', 'قرّرت فيها'));
    DB.enrolls.filter(e => inc(e) && ids.has(e.userId) && e.status === 'pending_lm').slice(0, 4).forEach(e => step('linemgr', 'enroll', `اعتمد طلب ${nm(e.userId)} للتسجيل في «${cr(e)}» أو ارفضه، من «فريقي» ← «الطلبات»`, `قرارك في طلب ${fn(e.userId)} للتسجيل في «${cr(e)}»`, [cr(e), fn(e.userId)], 'team_req', 'قرّرت فيه'));
    DB.visits.filter(v => inc(v) && ids.has(v.userId) && v.status === 'reported').slice(0, 4).forEach(v => step('linemgr', 'report', `اعتمد تقرير زيارة ${nm(v.userId)} لـ«${clip(v.org, 40)}» من «اعتماد الزيارات»`, `اعتمادك لتقرير زيارة ${fn(v.userId)} لـ«${clip(v.org, 40)}»`, [v.org, fn(v.userId)], 'lmvisits', 'اعتمدته'));
    if (wait.length) step('linemgr', 'assess', `قيّم كفايات ${names(wait.slice(0, 6).map(m => m.name))} من «تقييم كفايات الفريق»`, `تقييمك لكفايات ${names(wait.slice(0, 6).map(m => m.name))}`, wait.slice(0, 6).map(m => fn(m)), 'team_assess', wait.length > 1 ? 'قيّمتهم' : 'قيّمته');
    ev.slice(0, 3).forEach(x => { const c = clip(titleOf(x.cp.kind, x.cp.refId), 40); step('linemgr', 'impact', `قيّم أثر «${c}» على ${x.u.name} من «فريقي» ← «تقييم الأثر»`, `تقييمك لأثر «${c}» على ${fn(x.u)}`, [c, fn(x.u)], 'team_eval', 'قيّمته') });
    if (typeof trTeamCards === 'function') { const cd = trTeamCards().filter(x => !x.ack).slice(0, 6); if (cd.length) step('linemgr', 'ack', `اطّلع على ${cd.length > 1 ? 'بطاقات' : 'بطاقة'} ${names([...new Set(cd.map(x => x.u.name))])} من «بطاقات فريقي»`, `اطّلاعك على بطاقة ${names([...new Set(cd.map(x => fn(x.u)))])}`, cd.map(x => fn(x.u)), 'team_cards', 'اطّلعت عليها') }
    L.push(NX.length > n0 ? `- المطلوب منك رئيسًا الآن، بخطابه كما هي: ${NX.slice(n0).map(x => x.t).join('، ثم ')}.` : '- لا شيء مطلوب منك رئيسًا الآن.');
    act('team_req', 'طلبات الفريق', 'navteam', { v: 'req' }); act('team_eval', 'تقييم الأثر', 'navteam', { v: 'eval' });
    act('team_assess', 'تقييم كفايات الفريق', 'navteam', { v: 'assess' }); act('team_nom', 'ترشيح موظف لدورة', 'navteam', { v: 'nom' });
  });

  if (R.includes('trainer')) safe('trainer', () => {
    const sc = trainerScope(); if (!sc.tid) return;
    const cms = DB.comments.filter(c => { if (!inc(c)) return false; const x = cmTarget(c); return x && x.trainerId === sc.tid }), open = cms.filter(c => c.status !== 'answered');
    L.push(`- برامجك: ${sc.libs.length} دورة مسجّلة بالفيديو، ${sc.reads.length} مادة مقروءة، ${sc.courses.length} دورة حضورية. تعليقات تنتظر ردّك: ${open.length}.`);
    // المتدربون بأرقام «لوحة المدرب» نفسها: الحضوري من التسجيلات النشطة، والمسجّل والمقروء من تقدّم أصحابها
    const cEn = sc.courses.map(c => [c, DB.enrolls.filter(e => e.courseId === c.id && ACTIVE_ENR.includes(e.status)).length, DB.completions.filter(x => x.refId === c.id).length]);
    const lEn = sc.libs.map(l => { const T = libTrainees(l); return [l, T.length, T.filter(x => x.done).length] });
    const rEn = sc.reads.map(r => { const ps = DB.readprog.filter(p => p.readingId === r.id && inc(p)); return [r, ps.length, ps.filter(p => p.done).length] });
    const tot = a => [sum(a.map(x => x[1])), sum(a.map(x => x[2]))], [c1, c2] = tot(cEn), [l1, l2] = tot(lEn), [r1, r2] = tot(rEn);
    L.push(`- المسجّلون في برامجك كلها: ${c1 + l1 + r1}، أتمّ منهم ${c2 + l2 + r2}. تفصيلها: الدورات الحضورية ${c1} مسجّلًا أتمّ ${c2}، والدورات المسجّلة بالفيديو ${l1} أتمّ ${l2}، والمواد المقروءة ${r1} قارئًا أكمل ${r2}.`);
    cEn.forEach(([c, n, d]) => L.push(`  • الدورة الحضورية «${clip(c.title, 50)}»: ${n} مسجّل، أتمّ ${d}.`));
    rEn.forEach(([r, n, d]) => L.push(`  • المادة المقروءة «${clip(r.title, 50)}»: ${n} قارئ، أكمل ${d}.`));
    open.slice(0, 5).forEach(c => L.push(`  • تعليق على «${clip((cmTarget(c) || {}).title, 40)}»: «${clip(c.text, 110)}»`));
    sc.courses.forEach(c => {
      const ts = k => DB.tests.filter(x => x.refId === c.id && x.kind === k && inc(x)).map(x => x.score);
      const pre = ts('pre'), post = ts('post');
      if (pre.length || post.length) L.push(`  • «${clip(c.title, 50)}»: متوسط القبلي ${pre.length ? Math.round(avg(pre)) + '%' : '—'} (من ${cnt(pre.length, 'نتيجة واحدة', 'نتيجتين', 'نتائج', 'نتيجة')})، والبعدي ${post.length ? Math.round(avg(post)) + '%' : '—'} (من ${cnt(post.length, 'نتيجة واحدة', 'نتيجتين', 'نتائج', 'نتيجة')}).`);
    });
    sc.libs.forEach(l => {
      const T = libTrainees(l), st = T.filter(x => !x.done), max = (l.settings || {}).maxAttempts || DB.settings.maxAttempts || 3;
      L.push(`  • الدورة المسجّلة بالفيديو «${clip(l.title, 50)}»: ${T.length} مسجّل، أتمّ ${T.filter(x => x.done).length}.`);
      st.filter(x => x.attempts >= max || (x.attempts && x.best != null) || dBetween(String(x.last || '').slice(0, 10) || TODAY(), TODAY()) > 14).slice(0, 6)
        .forEach(x => L.push(`    – ${x.u.name}: تقدّم ${x.pct}%، محاولات ${x.attempts}${x.best != null ? '، أفضل نتيجة ' + x.best + '%' : ''}.`));
    });
    act('tdash', 'لوحة المدرب', 'navgo', { v: 'trainer:tdash' });
    const byT = {}; open.forEach(c => { const t = clip((cmTarget(c) || {}).title, 40); if (t) byT[t] = (byT[t] || 0) + 1 });
    Object.entries(byT).slice(0, 4).forEach(([t, n]) => step('trainer', 'reply', `ردّ على ${cnt(n, 'التعليق', 'التعليقين', 'تعليقات', 'تعليقًا')} على «${t}» من «لوحة المدرب»`, `ردّك على ${n > 1 ? 'التعليقات' : 'التعليق'} على «${t}»`, [t], 'tdash', 'رديت'));
    L.push(Object.keys(byT).length ? `- المطلوب منك مدربًا الآن، بخطابه كما هي: ${NX.filter(x => x.r === 'trainer').map(x => x.t).join('، ثم ')}.` : '- لا شيء مطلوب منك مدربًا الآن: لا تعليق ينتظر ردّك.');
  });

  if (R.includes('trainmgr')) safe('trainmgr', () => {
    const pe = DB.extreq.filter(x => inc(x) && x.status === 'pending'), pr = DB.retakes.filter(x => inc(x) && x.status === 'pending');
    const pcp = pendingComps(), pv = DB.visits.filter(x => inc(x) && x.status === 'submitted'), pc = DB.comments.filter(x => inc(x) && x.status !== 'answered');
    L.push(`- ينتظر قرارك: ${pe.length} دورة خارجية، ${pr.length} طلب إعادة، ${pcp.length} إتمام بانتظار الاعتماد. تعليقات غير مجابة: ${pc.length}. زيارات عند الرؤساء: ${pv.length}.`);
    const age = x => Math.max(0, dBetween(String(x.at || TODAY()).slice(0, 10), TODAY()));
    const late = [...pe.map(x => ['دورة خارجية', x]), ...pr.map(x => ['طلب إعادة', x])].filter(([, x]) => age(x) > 3).sort((a, b) => age(b[1]) - age(a[1]));
    L.push(late.length ? '- المتأخر أكثر من 3 أيام:' : '- لا طلبات متأخرة أكثر من 3 أيام.');
    late.slice(0, 8).forEach(([k, x]) => L.push(`  • ${k} من ${(U(x.userId) || {}).name || ''}${x.title ? ' «' + clip(x.title, 40) + '»' : ''}: ${age(x)} يوم.`));
    // كما في «التقرير التحليلي للاحتياج»: الأولويات بالكفاية، وما يقابلها من دورات مفتوحة في الكتالوج
    const nd = needsByComp({ type: 'org' }).filter(r => r.train > 0).sort((a, b) => b.score - a.score).slice(0, 6);
    if (nd.length) L.push('- أعلى الاحتياجات التدريبية (تحليل الاحتياج):');
    nd.forEach(r => {
      const rec = DB.courses.filter(c => c.cat === mapCompToCat(r.comp.id) && courseOpen(c) && inc(c)).map(c => c.title);
      L.push(`  • «${r.comp.name}»: ${emps(r.train)} بحاجة تدريبية، ${rec.length ? 'تقابلها دورة مفتوحة: «' + clip(rec[0], 40) + '»' : 'لا تقابلها دورة مفتوحة في الكتالوج'}.`);
    });
    if (typeof trNoTrack === 'function') { const nt = trNoTrack(); L.push(`- موظفون بلا مسار وظيفي (لهم «مسار التمثّل» وحده): ${nt.length}${nt.length ? ' (' + nt.slice(0, 10).map(x => x.name).join('، ') + (nt.length > 10 ? '…' : '') + ')' : ''}.`) }
    const nm2 = x => (U(x) || {}).name || '', n1 = NX.length;
    pcp.slice(0, 3).forEach(c => { const t = clip(titleOf(c.kind, c.refId) || 'دورة', 40); step('trainmgr', 'decide', `اعتمد إتمام ${nm2(c.userId)} في «${t}» من «الطلبات والمتابعة»`, `اعتمادك لإتمام ${fn(c.userId)} في «${t}»`, [t, fn(c.userId)], 'tm_requests', 'اعتمدته') });
    pe.slice(0, 3).forEach(x => step('trainmgr', 'decide', `قرّر في دورة ${nm2(x.userId)} الخارجية «${clip(x.title, 40)}» (اعتماد أو إعادة أو رفض) من «الطلبات والمتابعة»`, `قرارك في دورة ${fn(x.userId)} الخارجية «${clip(x.title, 40)}»`, [x.title, fn(x.userId)], 'tm_requests', 'قرّرت فيها'));
    pr.slice(0, 3).forEach(x => { const t = clip(titleOf('l', x.libId) || 'دورة', 40); step('trainmgr', 'decide', `قرّر في طلب ${nm2(x.userId)} إعادة «${t}» من «الطلبات والمتابعة»`, `قرارك في طلب ${fn(x.userId)} إعادة «${t}»`, [t, fn(x.userId)], 'tm_requests', 'قرّرت فيه') });
    if (pc.length) step('trainmgr', 'reply', `ردّ على ${cnt(pc.length, 'التعليق غير المجاب', 'التعليقين غير المجابين', 'تعليقات غير مجابة', 'تعليقًا غير مجاب')} من «الطلبات والمتابعة»`, `ردّك على التعليقات غير المجابة`, ['التعليقات', 'تعليق'], 'tm_requests', 'رديت');
    if (typeof trNoTrack === 'function') { const nt = trNoTrack().slice(0, 5); if (nt.length) step('trainmgr', 'track', `أسند ${names(nt.map(x => x.name))} لمسار تدريبي من «المسارات التدريبية»`, `إسنادك ${names(nt.map(x => x.name))} لمسار`, nt.map(x => fn(x)), 'tm_tracks', nt.length > 1 ? 'أسندتهم' : 'أسندته') }
    L.push(NX.length > n1 ? `- المطلوب منك في إدارة التدريب الآن، بخطابه كما هي: ${NX.slice(n1).map(x => x.t).join('، ثم ')}.` : '- لا شيء ينتظر قرارك في إدارة التدريب الآن.');
    act('tm_tracks', 'المسارات التدريبية', 'navgo', { v: 'trainmgr:trackadm' });
    act('tm_requests', 'الطلبات والمتابعة', 'navgo', { v: 'trainmgr:requests' }); act('tm_needs', 'تحليل الاحتياج', 'navgo', { v: 'trainmgr:needs' });
    act('tm_reports', 'التقارير والمؤشرات', 'navgo', { v: 'trainmgr:reports' }); act('tm_plans', 'الخطط والبرامج', 'navgo', { v: 'trainmgr:plans' });
  });

  if (R.includes('gm')) safe('gm', () => {
    const k = computeKPIs(null, Y).filter(x => x.ok);
    if (k.length) L.push('- مؤشرات السنة: ' + k.map(x => `${x.name} ${txt(kpiFmt(x))}`).join('، ') + '.');
    // أرقام «لوحة التحكم» نفسها: إنجازات السنة وساعاتها ومن تدرّب
    const ye = allEmployees(), yc = hourRows(new Set(ye.map(x => x.id)), Y + '-01-01', Y + '-12-31'), yh = sum(yc.map(c => c.hours));
    L.push(`- إجمالي الساعات التدريبية في الجمعية هذه السنة: ${num(yh)} ساعة من ${yc.length} إتمام ودورة خارجية معتمدة، بمتوسط ${num(ye.length ? yh / ye.length : 0, 1)} ساعة للموظف (${Math.round(yh / Math.max(1, ye.length * TARGET_H) * 100)}% من مستهدف الساعات). المتدربون النشطون: ${new Set(yc.map(c => c.userId)).size} من ${emps(ye.length)}.`);
    const M = TODAY().slice(0, 7), cs = DB.completions.filter(c => inc(c) && String(c.date).slice(0, 7) === M);
    L.push(`- هذا الشهر: ${cs.length} إتمام بـ${num(sum(cs.map(c => c.hours || 0)))} ساعة، و${DB.extreq.filter(x => inc(x) && x.status === 'approved' && String(x.date).slice(0, 7) === M).length} دورة خارجية معتمدة، و${DB.visits.filter(v => inc(v) && v.status === 'closed' && String(v.date).slice(0, 7) === M).length} زيارة مغلقة.`);
    const tops = DB.depts.filter(d => !d.parent && inc(d));
    const rows = tops.map(d => { const e = scopeEmps(d.id); const h = sum(e.map(x => hoursOf(x.id, Y + '-01-01'))); return { d, n: e.length, p: e.length ? Math.round(h / (e.length * TARGET_H) * 100) : null } }).filter(r => r.n);
    if (rows.length) L.push('- إنجاز ساعات السنة من المستهدف حسب الإدارة: ' + rows.map(r => `${r.d.name} ${r.p}% (${emps(r.n)})`).join('، ') + '.');
    act('gm_dash', 'لوحة التحكم', 'navgo', { v: 'gm:dash' }); act('gm_reports', 'التقارير والمؤشرات', 'navgo', { v: 'gm:reports' }); act('gm_impact', 'قياس الأثر', 'navgo', { v: 'gm:impact' });
  });

  if (R.includes('sysadmin')) safe('sysadmin', () => {
    const us = DB.users.filter(inc), off = us.filter(x => x.active === false), np = S.noPw ? us.filter(x => x.active !== false && S.noPw.has(x.id)) : [];
    L.push(`- الحسابات: ${us.length}، الموقوفة: ${off.length}${off.length ? ' (' + off.slice(0, 10).map(x => x.name).join('، ') + ')' : ''}.`);
    if (S.noPw) L.push(`- لم يعيّنوا كلمة المرور بعد: ${np.length}${np.length ? ' (' + np.slice(0, 10).map(x => x.name).join('، ') + ')' : ''}.`);
    const den = DB.audit.filter(a => a.action === 'denied').slice(-6).reverse();
    L.push(den.length ? '- آخر عمليات الحفظ المرفوضة في سجل التدقيق:' : '- لا عمليات حفظ مرفوضة في سجل التدقيق.');
    den.forEach(a => L.push(`  • ${tLocal(a.at)} ${a.byName || ''} (${ROLES[a.role] || ''}): ${clip(a.type, 30)} — ${clip(a.detail, 120)}`));
    act('adm_users', 'المستخدمون والصلاحيات', 'navgo', { v: 'sysadmin:adm-users' }); act('adm_audit', 'سجل التدقيق', 'navgo', { v: 'sysadmin:adm-audit' });
    const np5 = np.slice(0, 5);
    if (np5.length) { step('sysadmin', 'pw', `أصدر كلمة مرور مؤقتة لـ${names(np5.map(x => x.name))} من «المستخدمون والصلاحيات» ← «⋯»`, `كلمة مرور مؤقتة لـ${names(np5.map(x => x.name))}`, np5.map(x => fn(x)), 'adm_users', np5.length > 1 ? 'أصدرتها لهم' : 'أصدرتها له'); L.push(`- المطلوب منك مسؤولًا للنظام الآن، بخطابه كما هي: ${NX[NX.length - 1].t}.`) }
  });

  let ctx = L.join('\n');
  if (ctx.length > 6800) ctx = ctx.slice(0, 6799) + '…';
  // الأعجل أولًا في كل الصفات: مسوّدةٌ تضيع، ثم ما ينتظره غيره (تصريح، طلب، قرار)، ثم ما أُعيد إليه،
  // ثم ما يفوت (مقعد، تقرير)، ثم البقية. والصفحة المفتوحة (pr) تحدّد صفة «وش ينتظرني؟»
  const PRI = ['save', 'visit', 'enroll', 'decide', 'fix', 'reg', 'vreport', 'report', 'reply', 'pw', 'measure', 'learn', 'survey', 'assess', 'impact', 'ack', 'track'];
  const next = NX.map((x, i) => [x, i]).sort((a, b) => PRI.indexOf(a[0].kd) - PRI.indexOf(b[0].kd) || a[1] - b[1])
    .map(([x]) => A.some(a => a.k === x.b) ? x : { ...x, b: '' });
  return { ctx, acts: A, next, pr: S.view === 'commvisits' ? 'comm' : S.role };
}

/* ---------- الرسم ----------
   على الكمبيوتر بطاقةٌ عائمة تطلع من الزر وترجع له، والزر نفسه يصير زرّ
   إغلاق ما دامت مفتوحة. وفي الجوال تُفتح من تحت. */
const sanEsc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const sanDay = at => { const d = new Date(at), k = d.toISOString().slice(0, 10), t = TODAY(); return k === t ? 'اليوم' : k === addDays(t, -1) ? 'أمس' : fmt(k) };
const SAN_LI = /^\s*([٠-٩0-9]{1,2}|[أبجده])\s*[).\-–:](?![0-9٠-٩])\s*(.+)$/;   // سطرٌ مرقّم
const SAN_UL = /^\s*[-•*]\s+(.+)$/;                                  // سطرٌ بنقطة
/* العدد لا ينفصل عن الكلمة بعده في آخر السطر: «4 خطوات»، «47 يوم» */
const sanNb = s => sanEsc(s).replace(/([0-9٠-٩]) (?=[\u0621-\u064A])/g, '$1\u00A0');
/* الفقرات بسطرٍ فارغ، والسطور المرقّمة أو المنقوطة قائمةٌ تُقرأ لا أزرار */
function sanText(t) {
  return String(t || '').trim().split(/\n{2,}/).map(par => {
    let h = '', list = null; const txt = [];
    const endList = () => { if (list) { h += `<${list.t} class="ai-${list.t}">${list.i.join('')}</${list.t}>`; list = null } };
    const endTxt = () => { if (txt.length) { h += `<p>${txt.map(sanNb).join('<br>')}</p>`; txt.length = 0 } };
    for (const l of par.split('\n')) {
      const o = SAN_LI.exec(l), u = !o && SAN_UL.exec(l);
      if (o || u) {
        endTxt(); const k = o ? 'ol' : 'ul';
        if (!list || list.t !== k) { endList(); list = { t: k, i: [] } }
        list.i.push(o ? `<li><span class="n">${sanEsc(o[1])}</span><span>${sanNb(o[2])}</span></li>` : `<li><span>${sanNb(u[1])}</span></li>`);
      } else if (l.trim()) { endList(); txt.push(l) }
    }
    endList(); endTxt(); return h;
  }).join('');
}
/* خيارات «اختبرني» وحدها تصير أزرارًا: سطران إلى أربعة مرقّمة تلي سؤالًا
   (سطرًا ينتهي بعلامة استفهام) في آخر جواب. والخطوات المرقّمة تبقى قائمة،
   فلا يضغط أحدٌ «١) موافقة مبدئية» ظانًّا أنه رابط فيُرسَل الرقم سؤالًا */
function sanBot(m, i, last) {
  const lines = String(m.t || '').split('\n');
  let html = '';
  const f = last ? lines.findIndex(l => SAN_LI.test(l)) : -1;
  let k = f - 1; while (k >= 0 && !lines[k].trim()) k--;
  if (f > 0 && k >= 0 && /[؟?][\s*_:]*$/.test(lines[k])) {
    let e = f; while (e < lines.length && e - f < 4 && SAN_LI.test(lines[e])) e++;
    const ops = lines.slice(f, e).map(l => SAN_LI.exec(l));
    if (ops.length >= 2 && ops.every(o => o[2].trim().length <= 140))
      html = sanText(lines.slice(0, f).join('\n')) + `<div class="ai-ops">${ops.map(o => `<button class="ai-op" data-act="sanad-send" data-q="${sanEsc(o[1] + ') ' + o[2].trim())}"><span class="n">${sanEsc(o[1])}</span><span>${sanEsc(o[2].trim())}</span></button>`).join('')}</div>` + sanText(lines.slice(e).join('\n'));
  }
  if (!html) html = sanText(m.t);
  const bt = (m.b || []).filter(b => SAN_ACTS.includes(b.a)).map((b, j) => `<button class="ai-act" data-act="sanad-do" data-i="${i}" data-j="${j}">${sanEsc(b.l)}${SAN_I.go}</button>`).join('');
  return `<div class="ai-m bot"><span class="av" aria-hidden="true"><img src="/dal-white.svg" alt=""></span><div class="bx">${html}${bt ? `<div class="ai-acts">${bt}</div>` : ''}</div></div>`;
}
function sanBody() {
  const sug = SAN_SUG[S.role] || SAN_SUG.employee;
  const chips = `<div class="ai-sug">${sug.map(q => `<button data-act="sanad-send" data-q="${sanEsc(q)}">${SAN_I.spark}<span>${sanEsc(q)}</span></button>`).join('')}</div>`;
  // أول فتحة: ترحيبٌ في وسط اللوحة يقول ما يعرفه سند، وتحته الاقتراحات
  if (!SAN.msgs.length && !SAN.busy) return `<div class="ai-empty"><span class="orb" aria-hidden="true"><img src="/dal-white.svg" alt="">${SAN_I.spark}</span><h3>هلا والله، معك <b>سَنَد</b></h3><p>يجاوبك من سجلّك في المنصة وأدلة الجمعية، ويودّيك للصفحة اللي تحتاجها.</p>${chips}</div>`;
  let h = `<div class="ai-m bot ai-hello"><span class="av" aria-hidden="true"><img src="/dal-white.svg" alt=""></span><div class="bx"><p class="one">هلا والله، معك <b class="nm">سَنَد</b>. تفضّل، اسأل ما بدا لك</p></div></div>`;
  let day = '';
  const lastBot = SAN.msgs.map(m => m.r).lastIndexOf('a');
  SAN.msgs.forEach((m, i) => {
    const d = sanDay(m.at || Date.now()); if (d !== day) { day = d; h += `<span class="ai-day">${d}</span>` }
    h += m.r === 'u' ? `<div class="ai-m me">${sanEsc(m.t).replace(/\n/g, '<br>')}</div>` : sanBot(m, i, i === lastBot && !SAN.busy);
  });
  if (SAN.busy) h += `<div class="ai-m bot" aria-label="سند يكتب"><span class="av" aria-hidden="true"><img src="/dal-white.svg" alt=""></span><div class="bx ai-typing"><i></i><i></i><i></i></div></div>`;
  return h;
}
function sanFab() {
  if (SAN.open) return `<button class="ai-fab on" data-act="sanad-min" aria-label="أغلق سَنَد، تبقى المحادثة" title="إغلاق" aria-expanded="true">${SAN_I.x}</button>`;
  return `<button class="ai-fab" data-act="sanad-open" aria-label="افتح سَنَد، مساعدك في دال" aria-expanded="false"><span class="orb"><img src="/dal-white.svg" alt="">${SAN_I.spark}${SAN.msgs.length ? '<i class="dot"></i>' : ''}</span><span class="lbl">سَنَد<small>${SAN.msgs.length ? '<i></i>محادثتك محفوظة' : 'مساعدك في دال'}</small></span></button>`;
}
function sanPanel() {
  const left = SAN.out ? '<p class="ai-left">سند خلّص رصيده اليوم، ارجع له بكرة</p>' : SAN.left != null && SAN.left <= 5 ? `<p class="ai-left">${SAN.left ? `باقي لك اليوم ${SAN.left === 1 ? 'سؤال واحد' : SAN.left === 2 ? 'سؤالان' : SAN.left + ' أسئلة'}` : 'خلصت أسئلتك اليوم، ارجع لسند بكرة'}</p>` : '';
  return `<div class="ai-scrim" data-act="sanad-min"></div>
  <section class="ai-panel" role="dialog" aria-modal="false" aria-label="سَنَد، مساعدك في دال">
   <header class="ai-hd"><span class="orb" aria-hidden="true"><img src="/dal-white.svg" alt="">${SAN_I.spark}</span><div class="t"><b>سَنَد</b><span>مساعدك في دال</span></div>
    ${SAN.msgs.length ? `<button class="bt" data-act="sanad-end" aria-label="إنهاء المحادثة وحذفها" title="إنهاء المحادثة">${SAN_I.end}</button>` : ''}<button class="bt mb" data-act="sanad-min" aria-label="تصغير، تبقى المحادثة" title="تصغير">${SAN_I.min}</button></header>
   <div class="ai-body" aria-live="polite">${sanBody()}</div>
   <div class="ai-ft">${left}<div class="ai-in"><textarea id="ai_q" rows="1" maxlength="600" placeholder="اكتب سؤالك…" aria-label="سؤالك لسند">${sanEsc(SAN.draft)}</textarea><button data-act="sanad-send" aria-label="إرسال"${SAN.busy ? ' disabled' : ''}>${SAN_I.send}</button></div>
    <p class="ai-note">يجيب من أدلة الجمعية وسجلّك في المنصة، وقد يخطئ.</p></div>
  </section>`;
}
function sanEl() {
  let el = document.getElementById('sanad');
  if (!el) { el = document.createElement('div'); el.id = 'sanad'; document.body.appendChild(el) }
  return el;
}
const sanMobile = () => matchMedia('(max-width:900px)').matches;
/* soft: من رسم المنصة. لا يُعاد رسم اللوحة إلا إن تغيّرت حالتها، وإلا
   قطع كلُّ تحديثٍ حيٍّ للصفحة ما يكتبه المستخدم في مربع السؤال. */
function sanRender(focus, soft) {
  const el = sanEl(), show = !!(S.me && SAN.on && !S.mustChange && U(S.me));
  const key = show ? (SAN.open ? 'open' : 'fab') : 'none';
  if (soft && el.dataset.k === key) return;
  const was = el.dataset.k; el.dataset.k = key;
  document.body.classList.toggle('has-sanad', show);
  document.body.classList.toggle('sanad-open', show && SAN.open);
  if (!show) { el.innerHTML = ''; return }
  const q = document.getElementById('ai_q'); if (q) SAN.draft = q.value;
  el.innerHTML = SAN.open ? sanPanel() + sanFab() : sanFab();
  // حركة الظهور عند الفتح وحده، لا مع كل رسالة
  if (SAN.open && was === 'open') el.querySelectorAll('.ai-panel,.ai-fab.on').forEach(e => e.classList.add('stay'));
  if (SAN.open) {
    const b = el.querySelector('.ai-body'); if (b) b.scrollTop = b.scrollHeight;
    const t = document.getElementById('ai_q'); if (t) { sanGrow(t); if (focus && !sanMobile()) t.focus() }
  } else if (focus) { const f = el.querySelector('.ai-fab'); if (f) f.focus() }
}
/* الإغلاق على الكمبيوتر: ترجع البطاقة إلى الزر ثم يُرسم الزر */
function sanClose() {
  const p = document.querySelector('#sanad .ai-panel');
  SAN.open = false;
  if (!p || sanMobile() || matchMedia('(prefers-reduced-motion:reduce)').matches) { sanRender(true); return }
  const q = document.getElementById('ai_q'); if (q) SAN.draft = q.value;
  p.classList.add('out'); setTimeout(() => { if (!SAN.open) sanRender(true) }, 140);
}
function sanGrow(t) { t.style.height = 'auto'; t.style.height = Math.min(t.scrollHeight, 120) + 'px' }

/* ---------- الخادم ---------- */
async function sanLoad() {
  if (SAN.st !== 'idle' || !S.me) return;
  SAN.st = 'loading';
  try { const r = await api('/api/sanad'); SAN.on = !!r.on; SAN.msgs = r.msgs || []; SAN.left = r.left; SAN.cap = r.cap; SAN.st = 'ready' }
  catch (e) { SAN.st = 'idle'; SAN.on = false }
  sanRender();
}
async function sanSend(q) {
  q = String(q || '').trim(); if (!q || SAN.busy) return;
  if (q.length > 600) return toast('السؤال طويل', 'اختصره في 600 حرف');
  const { ctx, acts, next, pr } = sanCtx();
  SAN.busy = true; SAN.draft = '';
  SAN.msgs.push({ r: 'u', t: q, at: Date.now(), tmp: 1 });
  const t = document.getElementById('ai_q'); if (t) t.value = '';
  sanRender();
  try {
    const r = await api('/api/sanad', { method: 'POST', body: JSON.stringify({ q, ctx, acts, next, pr }) });
    SAN.msgs = SAN.msgs.filter(m => !m.tmp).concat([{ r: 'u', t: q, at: r.at }, { r: 'a', t: r.a, b: r.b || [], at: r.at }]).slice(-40);
    SAN.left = r.left; SAN.out = 0;
  } catch (e) {
    // يرجع السؤال للمربع ليعيد إرساله، إلا إن كتب غيره وهو ينتظر
    SAN.msgs = SAN.msgs.filter(m => !m.tmp);
    const box = document.getElementById('ai_q');
    if (box) { if (!box.value.trim()) box.value = q } else if (!SAN.draft.trim()) SAN.draft = q;
    if (e.body && e.body.left === 0) { SAN.left = 0; SAN.out = !!e.body.out }
    toast('سند ما ردّ', e.message || 'جرّب بعد شوي');
  }
  SAN.busy = false; sanRender(true);
}

Object.assign(ACT, {
  'sanad-open'() { SAN.open = true; sanRender(true); if (SAN.st === 'idle') sanLoad() },
  'sanad-min'() { sanClose() },
  'sanad-send'(t) { sanSend(t && t.dataset.q ? t.dataset.q : (document.getElementById('ai_q') || {}).value) },
  'sanad-end'() { if (SAN.msgs.length) confirmBox('إنهاء المحادثة', 'تنحذف المحادثة نهائيًّا من حسابك، وتبدأ محادثة جديدة. متأكد؟', 'sanad-end-ok') },
  async 'sanad-end-ok'() {
    closeLayer();
    try { await api('/api/sanad', { method: 'DELETE' }); SAN.msgs = []; SAN.draft = ''; toast('انتهت المحادثة', 'وانحذفت من حسابك') }
    catch (e) { toast('تعذّر الحذف', e.message) }
    sanRender(true);
  },
  'sanad-do'(t) {
    const m = SAN.msgs[+t.dataset.i], b = m && (m.b || [])[+t.dataset.j];
    if (!b || !SAN_ACTS.includes(b.a) || !ACT[b.a]) return;
    // تُصغَّر اللوحة ليُرى ما فتحه الزر، والمحادثة باقية
    SAN.open = false; sanRender();
    const el = document.createElement('button'); el.dataset.act = b.a;
    for (const f of ['v', 'id', 'kind', 't']) if (b[f] != null) el.dataset[f] = b[f];
    run(el);
  },
});
document.addEventListener('keydown', e => {
  if (!SAN.open) return;
  if (e.key === 'Escape' && !$('#layer').innerHTML) { e.stopPropagation(); ACT['sanad-min'](); return }
  if (e.target && e.target.id === 'ai_q' && e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); sanSend(e.target.value) }
}, true);
document.addEventListener('input', e => { if (e.target && e.target.id === 'ai_q') { SAN.draft = e.target.value; sanGrow(e.target) } });

// يُرسم مع كل رسمٍ للمنصة، ويُحمَّل بعد الدخول، ويُصفَّر عند الخروج
{
  const _drawSanad = draw;
  draw = function () {
    _drawSanad.apply(this, arguments);
    if (!S.me) { if (SAN.st !== 'idle' || SAN.msgs.length) Object.assign(SAN, { st: 'idle', on: false, open: false, msgs: [], left: null, draft: '', usage: null }); sanRender(false, true); return }
    if (SAN.st === 'idle') sanLoad(); else sanRender(false, true);
  };
}

/* ---------- إعدادات مسؤول النظام: التشغيل والحدود والاستهلاك ---------- */
async function sanUsageLoad() {
  if (SAN.uLoading) return; SAN.uLoading = true;
  try { SAN.usage = await api('/api/sanad/usage') } catch (e) { SAN.usage = { err: e.message } }
  SAN.uLoading = false; if (S.view === 'adm-set') draw();
}
function sanAdmCard() {
  // حالة التشغيل من الخادم: فيها ما تبدأ به البيئة إن لم يحفظ المسؤول شيئًا
  const c = Object.assign({ userDay: 15, dayCap: 9000 }, DB.settings.sanad || {}), u = SAN.usage;
  c.on = u && u.conf ? u.conf.on : typeof c.on === 'boolean' ? c.on : SAN.on;
  if (!u && !SAN.uLoading) setTimeout(sanUsageLoad, 0);
  const t = u && u.today, cap = (u && u.conf && u.conf.dayCap) || c.dayCap, used = t ? t.neurons : 0, pc = Math.min(100, Math.round(used / Math.max(1, cap) * 100));
  const days = u && u.days ? u.days.slice(0, 7) : [];
  return `<div class="grid g2" style="margin-top:36px">
  <section class="card pad"><h3>سَنَد، مساعد المنصة</h3><div class="h-sub">نماذج Workers AI داخل Cloudflare، بلا مفتاح ولا اشتراك. الحصة المجانية <span style="white-space:nowrap">10,000 وحدة</span> يوميًّا، والسؤال الواحد بين 40 <span style="white-space:nowrap">و100 وحدة</span>، ونحو 70 في المتوسط.</div><div style="margin-top:12px">
   <label class="chk"><input type="checkbox" id="sn_on" ${c.on ? 'checked' : ''}>تشغيل سند لكل المستخدمين</label>
   <div class="fgrid" style="margin-top:10px"><div class="field"><label for="sn_ud">أسئلة لكل مستخدم في اليوم</label><input class="inp" id="sn_ud" type="number" min="1" max="100" value="${+c.userDay || 15}"></div>
   <div class="field"><label for="sn_dc">حدّ الجمعية اليومي (وحدة)</label><input class="inp" id="sn_dc" type="number" min="500" max="10000" step="100" value="${+c.dayCap || 9000}"></div></div>
   <div class="ins">إذا بلغ الاستهلاك <span class="num">70%</span> من حدّ اليوم ينتقل سند إلى نموذجٍ أخفّ، وإذا بلغ الحدّ توقّف إلى الغد. والمحادثات لا يقرؤها أحد من داخل المنصة، ولا تدخل في النسخ الاحتياطي.</div>
   <div style="margin-top:12px"><button class="btn" data-act="sanad-set-save">حفظ إعدادات سند</button></div></div></section>
  <section class="card pad"><h3>استهلاك اليوم</h3><div class="h-sub">أرقامٌ فقط: لا نص محادثة ولا أسماء.</div>
   ${u && u.err ? `<p class="small muted" style="margin-top:12px">${esc(u.err)}</p>` : !u ? '<p class="small muted" style="margin-top:12px">يُحمَّل…</p>' : `
   <div class="ai-use"><div><b class="num">${N(t.n)}</b><span>سؤال</span></div><div><b class="num">${N(t.users)}</b><span>مستخدم</span></div><div><b class="num">${N(used)}</b><span>وحدة من ${N(cap)}</span></div></div>
   <div class="bar ${pc >= 90 ? 'clay' : pc >= 70 ? 'gold' : ''}" style="margin-top:12px"><i style="width:${pc}%"></i></div>
   <p class="small muted" style="margin-top:8px">${t.lite ? `${N(t.lite)} جواب بالنموذج الأخف اليوم.` : 'كل أجوبة اليوم بالنموذج الأدق.'} التكلفة: صفر ما دام الاستهلاك داخل الحصة المجانية.</p>
   ${days.length > 1 ? `<table class="sm-t" style="margin-top:10px"><thead><tr><th>اليوم</th><th>أسئلة</th><th>مستخدمون</th><th>وحدات</th></tr></thead><tbody>${days.map(d => `<tr><td class="num">${esc(d.day)}</td><td class="num">${N(d.n)}</td><td class="num">${N(d.users)}</td><td class="num">${N(d.neurons)}</td></tr>`).join('')}</tbody></table>` : ''}
   <button class="btn ghost sm" style="margin-top:10px" data-act="sanad-usage">تحديث</button>`}</section></div>`;
}
{
  const _admSet = VIEWS['adm-set'];
  VIEWS['adm-set'] = function () {
    const h = _admSet.apply(this, arguments);
    return S.role === 'sysadmin' ? h + sanAdmCard() : h;
  };
}
Object.assign(ACT, {
  'sanad-usage'() { SAN.usage = null; sanUsageLoad(); draw() },
  'sanad-set-save'() {
    if (!guard('settings.write')) return;
    const ud = +fieldVal('sn_ud'), dc = +fieldVal('sn_dc');
    if (!(Number.isInteger(ud) && ud >= 1 && ud <= 100)) return toast('قيمة غير صالحة', 'أسئلة المستخدم من 1 إلى 100');
    if (!(Number.isInteger(dc) && dc >= 500 && dc <= 10000)) return toast('قيمة غير صالحة', 'حدّ الجمعية من 500 إلى 10,000 وحدة');
    DB.settings.sanad = { on: $('#sn_on').checked, userDay: ud, dayCap: dc };
    commit('settings'); audit('settings.update', 'settings', '', JSON.stringify({ sanad: DB.settings.sanad }));
    toast('حُفظت إعدادات سند'); SAN.usage = null; SAN.st = 'idle'; draw();
  },
});

/* ---------- التنسيق ---------- */
(() => { const st = document.createElement('style'); st.textContent = `
.ai-fab{position:fixed;z-index:60;left:24px;bottom:24px;display:flex;align-items:center;gap:10px;height:60px;padding:0 8px 0 20px;border-radius:999px;border:0;cursor:pointer;background:linear-gradient(150deg,#0F4470,#072C49 70%);color:#fff;font:700 15.5px/1 var(--font);word-spacing:.12em;box-shadow:0 18px 40px -14px rgba(7,44,73,.55),0 0 0 1px rgba(157,218,229,.18) inset;transition:transform .15s}
.ai-fab:hover{transform:translateY(-2px)}.ai-fab:focus-visible{outline:3px solid #9DDAE5;outline-offset:3px}
.ai-fab .orb{position:relative;width:44px;height:44px;border-radius:50%;display:grid;place-items:center;background:radial-gradient(circle at 35% 30%,rgba(157,218,229,.35),rgba(157,218,229,0) 60%),rgba(255,255,255,.08)}
.ai-fab .orb img{width:22px;height:auto}
.ai-fab .orb svg{position:absolute;top:-2px;left:-3px;width:17px;height:17px;fill:#DEA470;stroke:none;filter:drop-shadow(0 0 6px rgba(222,164,112,.7))}
.ai-fab .lbl{display:flex;flex-direction:column;align-items:flex-start;gap:4px}
.ai-fab .lbl small{font:500 13px/1 var(--font);color:#9DDAE5;display:flex;align-items:center;gap:6px}
.ai-fab .lbl small i{width:7px;height:7px;border-radius:50%;background:#DEA470;box-shadow:0 0 0 3px rgba(222,164,112,.22)}
.ai-fab .dot{display:none}
/* وهي مفتوحة يصير الزر دائرة إغلاق تحت البطاقة: منه تطلع وإليه ترجع */
.ai-fab.on{width:56px;height:56px;padding:0;justify-content:center;bottom:26px;animation:aiPop .2s ease-out}
.ai-fab.on svg{width:24px;height:24px;fill:none;stroke:currentColor;stroke-width:2.2;stroke-linecap:round}
@keyframes aiPop{from{opacity:.4;transform:rotate(-90deg) scale(.7)}to{opacity:1;transform:none}}
.ai-panel{position:fixed;z-index:61;left:24px;bottom:96px;width:400px;max-width:calc(100vw - 48px);height:min(640px,calc(100vh - 120px));display:flex;flex-direction:column;overflow:hidden;background:#F7F3ED;border:1px solid #E3DCD1;border-radius:24px;box-shadow:0 36px 80px -30px rgba(7,44,73,.5),0 10px 24px -18px rgba(7,44,73,.25);font-family:var(--font);word-spacing:.12em;color:#0E2233;transform-origin:left bottom;animation:aiGrow .2s cubic-bezier(.2,.8,.3,1)}
.ai-panel.stay,.ai-fab.on.stay{animation:none}
.ai-panel.out{animation:aiShrink .14s ease-in forwards}
@keyframes aiGrow{from{opacity:0;transform:translateY(14px) scale(.94)}to{opacity:1;transform:none}}
@keyframes aiShrink{to{opacity:0;transform:translateY(14px) scale(.94)}}
@keyframes aiIn{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:none}}
@media(min-width:901px){body.sanad-open .toasts{left:448px}}
/* رأسٌ فاتح: دائرة الشعار والاسم، وأزرارٌ خفيفة بلا صناديق */
.ai-hd{position:relative;display:flex;align-items:center;gap:12px;min-height:70px;padding:12px 18px 12px 12px;background:#fff;border-bottom:1px solid #EFE9E0}
.ai-hd .orb{position:relative;flex:none;width:42px;height:42px;border-radius:50%;display:grid;place-items:center;background:radial-gradient(120% 120% at 100% 0%,rgba(157,218,229,.3),rgba(157,218,229,0) 60%),linear-gradient(160deg,#0F4470,#072C49)}
.ai-hd .orb img{width:20px}
.ai-hd .orb svg{position:absolute;top:-3px;left:-3px;width:15px;height:15px;fill:#DEA470;filter:drop-shadow(0 0 4px rgba(222,164,112,.6))}
.ai-hd .t{flex:1;min-width:0}
.ai-hd b{display:block;font:900 22px/1.2 var(--font);color:#072C49}
.ai-hd .t span{display:block;font-size:13px;line-height:1.35;color:#5B6B7B}
.ai-hd .bt{flex:none;width:40px;height:40px;border-radius:50%;display:grid;place-items:center;border:0;background:transparent;color:#5B6B7B;cursor:pointer;transition:background .15s,color .15s}
.ai-hd .bt:hover{background:#F1ECE4;color:#072C49}
.ai-hd .bt:focus-visible{outline:2px solid #007497;outline-offset:1px}
.ai-hd .bt svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round}
.ai-hd .bt.mb{display:none}
.ai-body{flex:1;overflow:auto;padding:22px 20px 10px;display:flex;flex-direction:column;gap:14px;overscroll-behavior:contain}
.ai-day{align-self:center;font-size:13px;color:#5B6B7B;background:#EFE9E0;border-radius:999px;padding:4px 12px}
.ai-m{max-width:86%;font-size:15px;line-height:1.85;overflow-wrap:anywhere}
.ai-m.me{align-self:flex-end;background:#007497;color:#fff;border-radius:18px 18px 18px 6px;padding:10px 15px}
.ai-m.bot{align-self:flex-start;display:flex;gap:9px;max-width:94%}
.ai-m.bot .av{flex:none;width:30px;height:30px;border-radius:10px;display:grid;place-items:center;background:#072C49;margin-top:2px}
.ai-m.bot .av img{width:15px}
.ai-m.bot .bx{min-width:0;background:#fff;border:1px solid #E3DCD1;border-radius:6px 18px 18px 18px;padding:12px 15px;box-shadow:0 10px 24px -20px rgba(7,44,73,.5)}
.ai-m.bot .bx p{margin:0}.ai-m.bot .bx>p+p,.ai-m.bot .bx>ol+p,.ai-m.bot .bx>ul+p,.ai-m.bot .bx>.ai-ops+p{margin-top:8px}
.ai-ol,.ai-ul{list-style:none;margin:8px 0 0;padding:0;display:grid;gap:8px}
.ai-m.bot .bx>.ai-ol:first-child,.ai-m.bot .bx>.ai-ul:first-child{margin-top:0}
.ai-ol li,.ai-ul li{display:flex;align-items:flex-start;gap:10px}
.ai-ol .n{flex:none;min-width:26px;height:26px;padding:0 6px;border-radius:9px;display:grid;place-items:center;background:#EAF6F9;color:#005F7D;font:700 13.5px/1 var(--font);margin-top:2px}
.ai-ul li::before{content:"";flex:none;width:7px;height:7px;border-radius:50%;background:#9DDAE5;margin-top:11px}
.ai-m.bot .bx b.nm{color:#072C49;font-weight:800}
.ai-hello .one{white-space:nowrap}
@media(max-width:380px){.ai-hello .one{white-space:normal}}
.ai-acts{display:flex;flex-wrap:wrap;gap:8px;margin-top:10px}
.ai-act{display:inline-flex;align-items:center;gap:8px;min-height:44px;padding:9px 14px;border-radius:12px;border:1.5px solid #007497;color:#005F7D;background:#fff;font:700 14px/1.3 var(--font);word-spacing:.12em;cursor:pointer;text-align:start}
.ai-act:hover{background:#EAF6F9}
.ai-act:first-child{background:#007497;color:#fff}.ai-act:first-child:hover{background:#00627F;border-color:#00627F}
.ai-act svg{flex:none;width:16px;height:16px;fill:none;stroke:currentColor;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round}
.ai-ops{display:grid;gap:8px;margin-top:10px}
.ai-op{display:flex;align-items:center;gap:10px;width:100%;min-height:44px;text-align:start;padding:8px 10px;border-radius:12px;border:1.5px solid #E3DCD1;background:#F7F3ED;font:500 14.5px/1.5 var(--font);color:#0E2233;word-spacing:.12em;cursor:pointer}
.ai-op .n{flex:none;width:28px;height:28px;border-radius:9px;display:grid;place-items:center;background:#fff;border:1px solid #E3DCD1;color:#072C49;font:700 14px/1 var(--font)}
.ai-op:hover{border-color:#007497;background:#fff}
.ai-empty{margin:auto 0;display:flex;flex-direction:column;align-items:center;text-align:center;padding:8px 4px 20px}
.ai-empty .orb{position:relative;width:64px;height:64px;border-radius:50%;display:grid;place-items:center;background:radial-gradient(120% 120% at 100% 0%,rgba(157,218,229,.25),rgba(157,218,229,0) 60%),linear-gradient(160deg,#0F4470,#072C49);box-shadow:0 18px 36px -18px rgba(7,44,73,.6)}
.ai-empty .orb img{width:30px}
.ai-empty .orb svg{position:absolute;top:-6px;left:-6px;width:20px;height:20px;fill:#DEA470;filter:drop-shadow(0 0 6px rgba(222,164,112,.7))}
.ai-empty h3{margin:18px 0 0;font:800 23px/1.35 "Zunburk","Huwiya",var(--font);color:#072C49}
.ai-empty h3 b{color:#007497;font-weight:inherit}
.ai-empty p{margin:8px 0 0;max-width:32ch;font-size:15px;line-height:1.8;color:#4A5B6B}
.ai-sug{display:flex;flex-wrap:wrap;justify-content:center;gap:8px;margin-top:22px}
.ai-sug button{display:inline-flex;align-items:center;gap:8px;min-height:44px;text-align:start;padding:9px 16px;border-radius:999px;border:1px solid #E3DCD1;background:#fff;font:600 14px/1.45 var(--font);color:#072C49;word-spacing:.12em;box-shadow:0 8px 20px -18px rgba(7,44,73,.5);cursor:pointer}
.ai-sug button:hover{border-color:#9DDAE5}
.ai-sug button svg{flex:none;width:16px;height:16px;fill:#DEA470}
.ai-typing{display:flex;gap:5px;align-items:center;min-height:24px}
.ai-typing i{width:7px;height:7px;border-radius:50%;background:#9DB4C2;animation:aiDot 1s infinite ease-in-out}
.ai-typing i:nth-child(2){animation-delay:.15s}.ai-typing i:nth-child(3){animation-delay:.3s}
@keyframes aiDot{0%,80%,100%{opacity:.3;transform:translateY(0)}40%{opacity:1;transform:translateY(-3px)}}
.ai-ft{padding:10px 14px 12px;background:#fff;border-top:1px solid #E3DCD1}
.ai-in{display:flex;align-items:flex-end;gap:8px;background:#F7F3ED;border:1.5px solid #E3DCD1;border-radius:18px;padding:6px}
.ai-in:focus-within{border-color:#007497}
.ai-in textarea{flex:1;min-width:0;border:0;background:transparent;resize:none;padding:9px 10px;font:500 15px/1.6 var(--font);color:#0E2233;word-spacing:.12em;max-height:120px;outline:none}
.ai-in textarea::placeholder{color:#7A8896}
.ai-in button{flex:none;width:42px;height:42px;border-radius:14px;border:0;display:grid;place-items:center;background:#072C49;color:#fff;cursor:pointer}
.ai-in button:disabled{opacity:.45;cursor:default}
.ai-in button svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round}
.ai-note{margin:8px 4px 0;font-size:13px;line-height:1.5;color:#5B6B7B;text-align:center}
.ai-left{margin:0 4px 8px;font-size:13px;color:#8A5C12;text-align:center}
.ai-scrim{display:none}
.ai-use{display:grid;grid-template-columns:repeat(3,1fr);margin-top:14px}
.ai-use>div{display:flex;flex-direction:column;align-items:center;gap:2px;padding:4px 6px}
.ai-use>div+div{border-inline-start:1px solid #E3DCD1}
.ai-use b{font-family:var(--font);font-weight:900;font-size:clamp(28px,2.6vw,36px);line-height:1.15;color:var(--teal)}.ai-use>div>span{font-size:13px;color:var(--ink-2);text-align:center}
body.has-sanad .toasts{bottom:96px}
/* آخر الصفحة يُترك له مكانٌ فوق الزر العائم فلا يغطّي زرًّا أو حاشية */
body.has-sanad .content{padding-bottom:108px}
@media(max-width:900px){
 .ai-fab{left:16px;bottom:calc(98px + env(safe-area-inset-bottom,0px));height:58px;padding:0;width:58px;justify-content:center}
 .ai-fab .lbl{display:none}
 .ai-fab .orb{width:58px;height:58px}
 .ai-fab .dot{display:block;position:absolute;top:3px;right:3px;width:12px;height:12px;border-radius:50%;background:#DEA470;box-shadow:0 0 0 3px #fff}
 .ai-scrim{display:block;position:fixed;inset:0;z-index:60;background:rgba(7,20,32,.45)}
 .ai-fab.on{display:none}
 .ai-panel{left:0;right:0;bottom:0;top:calc(env(safe-area-inset-top,0px) + 34px);width:auto;max-width:none;height:auto;border:0;border-radius:26px 26px 0 0;box-shadow:0 -20px 60px -30px rgba(7,44,73,.5);animation:aiIn .18s ease-out}
 .ai-hd .bt.mb{display:grid}
 .ai-hd{padding-top:24px}
 .ai-hd::before{content:"";position:absolute;top:8px;left:50%;width:42px;height:5px;margin-left:-21px;border-radius:5px;background:#DDD5C9}
 .ai-ft{padding-bottom:calc(12px + env(safe-area-inset-bottom,0px))}
 /* آيفون يكبّر الصفحة عند لمس حقلٍ خطّه دون 16px، فيخرج الحقل عن حافة الشاشة */
 .ai-in textarea{font-size:16px}
 body.sanad-open{overflow:hidden}
 body.has-sanad .toasts{bottom:calc(168px + env(safe-area-inset-bottom,0px))}
 body.has-sanad .content{padding-bottom:calc(176px + env(safe-area-inset-bottom,0px))!important}
}
@media(prefers-reduced-motion:reduce){.ai-panel,.ai-fab.on{animation:none}.ai-typing i{animation:none;opacity:.6}.ai-fab{transition:none}}
@media print{#sanad{display:none}}
`; document.head.appendChild(st) })();
