/* ================= الترحيب والجولات التعريفية ================= */
// كان المرشد يفاجئ الداخل بأمرٍ قبل أي تعريف: «اضغط تعلّم»، وينتظر حتى
// يضغط. والآن: ترحيبٌ هادئ أول دخولٍ بكل صفة، ثم سؤال «وين تبي تاخذ
// جولة؟». والجولة تشرح ولا تأمر: كل محطة تقول ما هذا العنصر ولماذا يهمّ،
// والانتقال بـ«التالي» و«السابق»، والجولة هي التي تنقل بين الشاشات.
// الموضع محفوظ في متصفّحه لا في القاعدة، فالموظف لا يكتب في حسابه.
// المفتاح لكل مستخدمٍ ولكل صفة: dal.guide.v2.<id>.<الصفة> = 1

const GUIDE_KEY = 'dal.guide.v2.';
// «الاعتماد المبدئي للزيارات» علمٌ لا صفة: صاحبه موظف، فيُعرَّف بشاشته
const guideRole = () => S.view === 'commvisits' ? 'comm' : S.role;
const guideSeen = r => { try { return localStorage.getItem(GUIDE_KEY + S.me + '.' + r) === '1' } catch (e) { return true } };
const guideMark = r => { try { localStorage.setItem(GUIDE_KEY + S.me + '.' + r, '1'); localStorage.removeItem('dal.coach.v1.' + S.me) } catch (e) { } };
const guideFirst = u => (String((u && u.name) || '').trim().split(/\s+/).find(w => !/\.$/.test(w)) || '');
const guideHasTrack = () => typeof myTracks === 'function' && (myTracks(S.me) || []).length > 0;

/* ---------- الترحيب: سطرٌ لما هي المنصة لهذه الصفة، وثلاث نقاط من شاشاتها ---------- */
const GUIDE_WELCOME = {
  employee: () => ({
    line: 'هنا تدريبك في مكانٍ واحد: مسارك ودوراتك وساعاتك وشهاداتك.',
    pts: [['home', 'الرئيسية', 'ما المطلوب منك الآن، ورصيد ساعاتك هذا العام.'],
      ['book', 'تعلّم', guideHasTrack() ? 'مسارك التدريبي، والدورات المسجّلة والحضورية.' : 'الدورات المسجّلة والحضورية، ودوراتك.'],
      ['award', 'سجلي', 'ساعاتك وشهاداتك، والدورات الخارجية والزيارات.']]
  }),
  linemgr: () => ({
    line: 'هنا فريقك: أين وصل كل واحد، وما الذي ينتظر اعتمادك.',
    pts: [['users', 'فريقي', 'طلبات التسجيل، وتقييم كفايات فريقك، والترشيح وتقييم الأثر.'],
      ['pin', 'اعتماد الزيارات', 'تعتمد الزيارة قبل تنفيذها، ثم تقريرها وشاهدها بعده.'],
      ['flag', 'بطاقات فريقي', 'ما كتبه فريقك أنه طبّقه في عمله من مساره.']]
  }),
  comm: () => ({
    line: 'هنا موافقتك المبدئية على الزيارات الميدانية، قبل اعتماد الرئيس المباشر.',
    pts: [['pin', 'ما ينتظر موافقتك', 'الزيارات التي قدّمها الموظفون وتنتظر رأيك.'],
      ['user', 'تفويض الاعتماد', 'تفوّض زميلًا بالموافقة عنك حتى تاريخٍ تحدّده.'],
      ['file', 'التقارير', 'تصلك نسخةٌ من تقرير كل زيارة بعد إغلاقها.']]
  }),
  trainer: () => ({
    line: 'هنا برامجك التدريبية ومتدربوك في مكانٍ واحد.',
    pts: [['layers', 'برامجي', 'البرامج التي تقدّمها في الجمعية.'],
      ['users', 'المتدربون', 'من سجّل في برامجك.'],
      ['msg', 'التعليقات والاستفسارات', 'أسئلة المتدربين على دوراتك وموادك، تردّ عليها من هنا.']]
  }),
  trainmgr: () => ({
    line: 'هنا إدارة التدريب: الطلبات والمحتوى والمتدربون والتقارير.',
    pts: [['chart', 'لوحة التحكم', 'الساعات المعتمدة، وما يحتاج انتباهك.'],
      ['inbox', 'الطلبات والمتابعة', 'الدورات الخارجية، وشهادات المسار، وطلبات الإعادة.'],
      ['layers', 'المحتوى', 'الدورات والمكتبة والمسارات والخطط.']]
  }),
  gm: () => ({
    line: 'هنا صورة التدريب في الجمعية كلها، للاطلاع والمتابعة.',
    pts: [['chart', 'لوحة التحكم', 'الساعات المعتمدة شهريًّا، وما يحتاج انتباهك.'],
      ['users', 'إنجاز المتدربين', 'أين وصل كل موظف، ومعه تحليل الاحتياج.'],
      ['trend', 'قياس الأثر والتقارير', 'أثر التدريب ومؤشراته.']]
  }),
  sysadmin: () => ({
    line: 'هنا إدارة المنصة نفسها: من يدخل، وبأي صفة، وكيف تُضبط.',
    pts: [['users', 'المستخدمون والصلاحيات', 'الحسابات وصفاتها.'],
      ['layers', 'الهيكل والإعدادات', 'الإدارات والأقسام، وضبط المنصة.'],
      ['shield', 'سجل التدقيق والنسخ الاحتياطي', 'من غيّر ماذا ومتى، ونسخ البيانات.']]
  })
};

/* ---------- الجولات ----------
   كل محطة: to() تنقل إلى شاشتها، وel() تجد عنصرها (أول مرئيٍّ من القائمة)،
   وt عنوانها وd سطرها. والجولة لا تطلب نقرةً لتتقدّم. */
const gNav = (r, v) => ACT.nav({ dataset: { r, v } });
const gGo = v => { const [r, x] = v.includes(':') ? v.split(':') : [null, v]; if (S.view !== x || (r && S.role !== r)) go(v) };
const gVis = e => { if (!e) return false; const r = e.getBoundingClientRect(); return r.width > 4 && r.height > 4 && r.right > 0 && r.left < innerWidth };
const gPick = (...sels) => { for (const s of sels) { const e = [...document.querySelectorAll(s)].find(gVis); if (e) return e } return null };
const gCard = h => [...document.querySelectorAll('main .card h3')].filter(gVis).find(x => x.textContent.trim().startsWith(h));
const gNavEl = v => gPick(`.dl-tabbar [data-act="nav"][data-v="${v}"]`, `.side [data-act="nav"][data-v="${v}"]`, `[data-act="nav"][data-v="${v}"]`);
const gHead = () => gPick('main .page-h', 'main h1');
// المحور الذي تفتحه الجولة: «التالي» على الخريطة إن ظهر، وإلا الأول. ويُحفظ
// لأن «السابق» من داخل المحور يرجع إلى شاشةٍ ليست فيها الخريطة.
const gTrackNext = () => { const nx = document.querySelector('.tr-ax.is-next'), a = TRACK.axes || []; if (nx) G.trN = nx.dataset.n; return G.trN || (a[0] ? String(a[0].n) : null) };

const GUIDE_TOURS = {
  employee: () => [
    {
      id: 'quick', title: 'جولة سريعة على المنصة', sub: 'أقسام المنصة وما في كل قسم', ic: 'home',
      steps: [
        { to: () => gNav('employee', 'home'), el: () => gPick('.eh-num', '.eh-hero'), t: 'رصيدك هذا العام', d: 'ساعاتك المعتمدة هذا العام. وبجانبها مستهدفك وشهاداتك.' },
        { to: () => gNav('employee', 'home'), el: () => gPick('.emp-tasks .eh-sec', '.emp-tasks'), t: 'المطلوب منك', d: 'ما ينتظرك الآن: رأيٌ في دورة، أو مهارةٌ تقيسها، أو تقرير زيارة. ابدأ يومك من هنا.' },
        { to: () => gNav('employee', 'learn'), el: () => gNavEl('learn') || gPick('.emp-sub'), t: 'تعلّم', d: guideHasTrack() ? 'مسارك التدريبي، والدورات المسجّلة تشاهدها متى شئت، والدورات الحضورية تسجّل فيها.' : 'الدورات المسجّلة تشاهدها متى شئت، والدورات الحضورية تسجّل فيها.' },
        { to: () => gNav('employee', 'myrec'), el: () => gNavEl('myrec') || gPick('.emp-sub'), t: 'سجلي', d: 'ساعاتك وشهاداتك، والدورات الخارجية والزيارات الميدانية التي قدّمتها.' },
        { to: () => gNav('employee', 'ideas'), el: () => gNavEl('ideas') || gHead(), t: 'منجم الأفكار', d: 'تدوّن فكرةً أو ملاحظةً تعلّمتها في عملك، باسمك أو بدونه، فتبقى لمن بعدك.' },
        { to: () => gNav('employee', 'account'), el: () => gNavEl('account') || gPick('.emp-sub', 'main .page-h'), t: 'حسابي', d: 'ملفك ومهاراتك وإشعاراتك.' }
      ]
    },
    guideHasTrack() ? {
      id: 'track', title: 'كيف أبدأ مساري التدريبي', sub: 'المحاور وخطواتها وبطاقة التطبيق', ic: 'flag',
      steps: [
        { to: () => { S.trackAxis = null; gNav('employee', 'learn'); gGo('track') }, el: () => gPick('.tr-hero'), t: 'مسارك التدريبي', d: 'مسارٌ واحد يخصّك. وهنا ترى كم محورًا أكملت منه، وكم بطاقة تطبيقٍ أرسلت.' },
        { to: () => { S.trackAxis = null; gGo('track') }, el: () => gPick('.tr-ax.is-next', '.tr-ax'), t: 'المحاور', d: 'المحور هو وحدة التدريب هنا، لا الدورة. تفتح المحور فتجد خطواته.' },
        {
          to: () => { const n = gTrackNext(); S.trackAxis = n; S._trPlay = null; gGo('track'); draw() }, el: () => gPick('.tr-step-hero', '.tr-step'), t: 'خطوات المحور',
          d: ((TRACK.axes || [])[0] || {}).c ? 'دورةٌ تعرف بها، وحلقةٌ تقتنع بها، ثم بطاقة تطبيق.' : 'محاضرةٌ تسمعها هنا، ثم بطاقة تطبيق.'
        },
        { to: () => { }, el: () => [...document.querySelectorAll('.tr-step')].filter(gVis).slice(-1)[0] || null, t: 'بطاقة التطبيق', d: 'تكتب فيها ما نقلته إلى عملك. ويطّلع عليها رئيسك المباشر.' }
      ]
    } : {
      id: 'lib', title: 'كيف أبدأ دورة', sub: 'الدورات المسجّلة ودوراتك', ic: 'video',
      steps: [
        { to: () => { gNav('employee', 'learn'); gGo('library') }, el: () => gPick('.lib-grid .card', 'main .page-h'), t: 'الدورات المسجّلة', d: 'دوراتٌ تشاهدها متى شئت. تسجّل في الدورة ثم تبدأ، ولك فيها شهادة.' },
        { to: () => gGo('my-learning'), el: () => gHead(), t: 'دوراتي', d: 'الدورات التي سجّلت فيها، وأين وصلت في كل واحدة.' },
        { to: () => gGo('opportunities'), el: () => gHead(), t: 'الدورات الحضورية', d: 'دوراتٌ لها موعدٌ ومكان، تسجّل فيها من هنا.' }
      ]
    },
    {
      id: 'rec', title: 'وين ساعاتي وشهاداتي', sub: 'رصيدك، وسجل أنشطتك، وما تضيفه من خارج المنصة', ic: 'award',
      steps: [
        { to: () => gNav('employee', 'home'), el: () => gPick('.eh-num', '.eh-hero'), t: 'على الرئيسية', d: 'الرقم الكبير هو ساعاتك المعتمدة هذا العام.' },
        { to: () => { gNav('employee', 'myrec'); gGo('record') }, el: () => { const h = gCard('الرصيد السنوي'); return h ? h.closest('.card') : gHead() }, t: 'الرصيد السنوي', d: 'ساعاتك من مستهدف العام، وكم منها من الدورات والمكتبة، وعدد شهاداتك.' },
        { to: () => gGo('record'), el: () => { const h = gCard('سجل الأنشطة'); return h ? h.closest('.card') : null }, t: 'سجل الأنشطة الموحّد', d: 'كل نشاطٍ معتمد أو مكتمل، بساعاته وتاريخه.' },
        { to: () => gGo('devp'), el: () => gPick('main .page-h'), t: 'الدورات الخارجية والزيارات', d: 'دورةٌ حضرتها خارج الجمعية أو زيارةٌ ميدانية؟ تسجّلها هنا، وتُحتسب بعد أن يعتمدها مدير التدريب.' }
      ]
    }
  ],
  linemgr: () => [
    {
      id: 'team', title: 'جولة سريعة على فريقي', sub: 'شاشات الرئيس المباشر الأربع', ic: 'users',
      steps: [
        { to: () => gGo('linemgr:team'), el: () => gNavEl('team') || gHead(), t: 'فريقي', d: 'موظفوك المباشرون، وأين وصل كل واحد منهم.' },
        { to: () => gGo('linemgr:team'), el: () => gPick('main .tabs'), t: 'أربعة تبويبات', d: 'الطلبات، وتقييم الكفايات، والترشيح، وتقييم الأثر. والرقم بجانب التبويب هو ما ينتظرك فيه.' },
        { to: () => gGo('linemgr:lmvisits'), el: () => gNavEl('lmvisits') || gHead(), t: 'اعتماد الزيارات', d: 'تعتمد طلب الزيارة قبل تنفيذها، ثم تعتمد تقريرها وشاهدها بعد التنفيذ.' },
        { to: () => gGo('linemgr:track'), el: () => gNavEl('track') || gHead(), t: 'بطاقات فريقي', d: 'بطاقات التطبيق التي أرسلها فريقك من مسارهم، تطّلع عليها هنا.' },
        { to: () => gGo('linemgr:reports'), el: () => gNavEl('reports') || gHead(), t: 'تقارير إدارتي', d: 'تقارير الإنجاز التدريبي لقسمك، لأي فترة، وتصدّرها.' }
      ]
    },
    {
      id: 'approve', title: 'كيف أعتمد طلبات فريقي', sub: 'الطلبات والتقييم والزيارات', ic: 'check',
      steps: [
        { to: () => { S.tab.team = 'req'; gGo('linemgr:team'); draw() }, el: () => gPick('main .tabs [data-v="req"]', 'main .tabs'), t: 'الطلبات', d: 'دورةٌ طلبها أحد فريقك تنتظر موافقتك هنا قبل أن يُسجَّل فيها.' },
        { to: () => { S.tab.team = 'assess'; gGo('linemgr:team'); draw() }, el: () => gPick('main .grid > .card', 'main .tabs [data-v="assess"]'), t: 'تقييم الكفايات', d: 'لكل موظفٍ بطاقة: تقييمه لنفسه وتقييمك في كل كفاية. ومن قيّم نفسه يظهر عليه «ينتظرك».' },
        { to: () => gGo('linemgr:lmvisits'), el: () => gPick('main .grid.g3', 'main .page-h'), t: 'الزيارات', d: 'ما ينتظر اعتمادك من طلبات الزيارات وتقاريرها، وتفتح كل زيارة من الجدول تحتها.' },
        { to: () => gNav('employee', 'home'), el: () => gPick('.emp-tasks .eh-sec', '.emp-tasks'), t: 'وعلى رئيسيتك', d: 'كل ما ينتظر اعتمادك يظهر أيضًا في «المطلوب منك» على رئيسيتك.' }
      ]
    }
  ]
};
const guideTours = r => (GUIDE_TOURS[r] ? GUIDE_TOURS[r]() : []).filter(Boolean);

/* ---------- الحالة ---------- */
const G = { w: null, tour: null, i: 0, role: null, back: null, raf: 0, enter: false, trN: null };

function gDim(on) { document.documentElement.classList.toggle('dg-on', !!on) }
function gClose() { const e = document.getElementById('dg'); if (e) e.remove(); G.w = null; gDim(!!G.tour) }

/* ---------- الترحيب وقائمة الجولات ---------- */
function guideOpen(stage, r) {
  r = r || guideRole();
  const f = GUIDE_WELCOME[r]; if (!f) return;
  const u = ME(); if (!u) return;
  S.um = false; S.dd = false;
  const tours = guideTours(r), c = f();
  G.w = { stage, r }; G.back = document.activeElement;
  let el = document.getElementById('dg');
  if (!el) { el = document.createElement('div'); el.id = 'dg'; document.body.appendChild(el) }
  const head = stage === 'welcome'
    ? `<div class="dg-mark" aria-hidden="true"><img src="/dal-navy.svg" alt=""></div>
       <h2 id="dg-t">أهلًا بك يا ${esc(guideFirst(u))}</h2>
       <p class="dg-line">${c.line}</p>
       <ul class="dg-pts">${c.pts.map(([i, b, s]) => `<li><span class="dg-ic">${ico(i)}</span><div><b>${b}</b><span>${s}</span></div></li>`).join('')}</ul>
       <div class="dg-f">${tours.length
        ? `<button class="btn" data-act="dg-ask">التالي</button><button class="dg-link" data-act="dg-off">ليس الآن</button>`
        : `<button class="btn" data-act="dg-off">ابدأ</button>`}</div>`
    : `<h2 id="dg-t">وين تبي تاخذ جولة؟</h2>
       <p class="dg-line">جولاتٌ قصيرة، تتنقّل فيها بـ«التالي» و«السابق»، والجولة هي التي تفتح لك الشاشات.</p>
       <div class="dg-list">${tours.map((t, k) => `<button class="dg-tour" data-act="dg-tour" data-k="${k}"><span class="dg-ic">${ico(t.ic)}</span><span class="dg-tt"><b>${t.title}</b><small>${t.sub}</small></span><span class="dg-n">${t.steps.length} محطات</span></button>`).join('')}</div>
       <div class="dg-f"><button class="dg-link" data-act="dg-off">ليس الآن</button></div>`;
  el.innerHTML = `<div class="dg-scrim" data-act="dg-off"></div>
   <section class="dg-card dg-${stage}" role="dialog" aria-modal="true" aria-labelledby="dg-t">
    <button class="dg-x" data-act="dg-off" aria-label="ليس الآن">${ico('x')}</button>${head}</section>`;
  gDim(true); gPlaceSheet();
  const fb = el.querySelector('.dg-tour, .btn'); if (fb) try { fb.focus({ preventScroll: true }) } catch (e) { }
}
// في الجوال: اللوح فوق الشريط السفلي لا تحته
function gPlaceSheet() {
  const tb = document.querySelector('.dl-tabbar'), r = tb && gVis(tb) ? tb.getBoundingClientRect() : null;
  document.documentElement.style.setProperty('--dg-bot', r ? Math.max(8, innerHeight - r.top + 10) + 'px' : '12px');
}

/* ---------- الجولة ---------- */
function tourStart(r, k) {
  const t = guideTours(r)[k]; if (!t) return;
  guideMark(G.w ? G.w.r : r); gClose();
  G.tour = t; G.role = r; G.i = 0; G.enter = true; G.trN = null; gDim(true);
  tourStep(0);
}
function tourEnd(skipped) {
  const e = document.getElementById('dgt'); if (e) e.remove();
  G.tour = null; gDim(false);
  toast(skipped ? 'أوقفت الجولة' : 'خلصت الجولة', 'تقدر تعيدها من قائمة حسابك ← «جولة تعريفية»');
}
function tourStep(i) {
  const t = G.tour; if (!t) return;
  G.i = Math.max(0, Math.min(i, t.steps.length - 1));
  const st = t.steps[G.i];
  try { st.to() } catch (e) { }
  // الشاشة تُرسم ثم يُطلب عنصرها، ثم يُجلب إلى الشاشة مرّةً واحدة
  setTimeout(() => {
    if (!G.tour) return;
    tourRender(); G.enter = false;
  }, 90);
}
function gSheet() { return innerWidth <= 900 }
const gFixed = tg => !!(tg && (tg.closest('.dl-tabbar,.side,.topbar') || getComputedStyle(tg).position === 'fixed'));
// المساحة الظاهرة للعنصر: بين الشريط العلوي واللوح في الجوال، وبين الشريط
// العلوي ومكان البطاقة تحته على الكمبيوتر
function gArea(card) {
  const top = 76;
  if (gSheet()) return { top, bot: card.offsetTop - 14 };
  return { top, bot: innerHeight - card.offsetHeight - 40 };
}
// يُجلب العنصر إلى تلك المساحة مرّةً واحدة عند دخول المحطة، بلا تمريرٍ ناعم
function gBring(tg, card) {
  if (!tg || gFixed(tg)) return;
  const r = tg.getBoundingClientRect(), A = gArea(card);
  if (!gSheet() && r.left > innerWidth * .6) return; // بجانبه متّسع للبطاقة
  if (r.top >= A.top && r.bottom <= A.bot) return;
  const want = r.height > A.bot - A.top ? r.top - A.top : r.top - (A.top + (A.bot - A.top - r.height) / 2);
  scrollBy({ top: want, behavior: 'instant' });
}
function tourRender() {
  const t = G.tour; if (!t) return;
  const n = t.steps.length, st = t.steps[G.i], last = G.i === n - 1;
  let host = document.getElementById('dgt');
  if (!host) { host = document.createElement('div'); host.id = 'dgt'; document.body.appendChild(host) }
  host.innerHTML = `<div class="dgt-catch"></div><span class="dgt-spot"></span>
   <section class="dgt-card${G.enter ? ' dgt-in' : ''}${gSheet() ? ' dgt-sheet' : ''}" role="dialog" aria-modal="true" aria-labelledby="dgt-t" aria-describedby="dgt-d">
    <span class="dgt-arw" aria-hidden="true"></span>
    <div class="dgt-top"><span class="dgt-n"><bdi>${G.i + 1}</bdi> من <bdi>${n}</bdi></span><span class="dgt-k">${t.title}</span></div>
    <h3 id="dgt-t">${st.t}</h3>
    <p id="dgt-d">${st.d}${last ? `<span class="dgt-again">وتقدر تعيدها متى شئت من قائمة حسابك ← «جولة تعريفية».</span>` : ''}</p>
    <div class="dgt-f">
     <button class="btn" data-act="dgt-next">${last ? 'تمّ' : 'التالي'}</button>
     ${G.i ? '<button class="btn sec" data-act="dgt-prev">السابق</button>' : ''}
     ${last ? '' : '<button class="dg-link" data-act="dgt-skip">تخطّ الجولة</button>'}
    </div></section>`;
  gPlaceSheet();
  gBring(st.el(), host.querySelector('.dgt-card'));
  tourPlace();
  const b = host.querySelector('[data-act="dgt-next"]'); if (b) try { b.focus({ preventScroll: true }) } catch (e) { }
}
function tourPlace() {
  const host = document.getElementById('dgt'); if (!host || !G.tour) return;
  const st = G.tour.steps[G.i], tg = st.el();
  const spot = host.querySelector('.dgt-spot'), card = host.querySelector('.dgt-card'), arw = host.querySelector('.dgt-arw');
  const sheet = gSheet();
  gPlaceSheet();
  card.classList.toggle('dgt-sheet', sheet);
  // المقاسات من التخطيط لا من الشاشة: حركة الدخول تُزيح البطاقة لحظةً فتكذب
  const W = card.offsetWidth, H = card.offsetHeight, gap = 18, m = 12;
  const raw = tg ? tg.getBoundingClientRect() : null;
  const fits = raw ? {
    left: raw.left - gap - W >= m, right: raw.right + gap + W <= innerWidth - m,
    below: raw.bottom + gap + H <= innerHeight - m, above: raw.top - gap - H >= m
  } : {};
  // لا يُضاء ما تحت البطاقة: يُقصّ العنصر الطويل إلى جزئه الظاهر فوقها.
  // وما في الشريط السفلي يبقى كاملًا، فاللوح فوقه لا عليه.
  let lim = innerHeight - 8;
  if (raw && !gFixed(tg)) {
    if (sheet) lim = card.offsetTop - 14;
    else if (!(raw.left > innerWidth * .6 && fits.left) && !fits.below && !fits.above) lim = innerHeight - m - H - gap - 8;
  }
  let r = null;
  if (raw) {
    const top = Math.max(raw.top, 6), bot = Math.min(raw.bottom, lim);
    if (bot - top >= 12) r = { top, bottom: bot, left: raw.left, right: raw.right, width: raw.width, height: bot - top };
  }
  if (r) {
    const p = 8;
    Object.assign(spot.style, { display: 'block', top: (r.top - p) + 'px', left: (r.left - p) + 'px', width: (r.width + 2 * p) + 'px', height: (r.height + 2 * p) + 'px' });
  } else spot.style.display = 'none';
  host.classList.toggle('dgt-nospot', !r);
  if (sheet) { card.style.top = card.style.left = ''; arw.style.display = 'none'; card.dataset.side = ''; return }
  // على الكمبيوتر: البطاقة بجانب العنصر، والسهم يشير إليه
  let x, y, side;
  if (!r) { x = (innerWidth - W) / 2; y = (innerHeight - H) / 2; side = '' }
  else {
    const cy = (r.top + r.bottom) / 2, cx = (r.left + r.right) / 2;
    const below = r.bottom + gap + H <= innerHeight - m, above = r.top - gap - H >= m;
    side = r.left > innerWidth * .6 && fits.left ? 'left' : below ? 'below' : above ? 'above' : fits.left ? 'left' : fits.right ? 'right' : 'below';
    if (side === 'left' || side === 'right') {
      x = side === 'left' ? r.left - gap - W : r.right + gap;
      y = Math.max(m, Math.min(cy - H / 2, innerHeight - H - m));
      Object.assign(arw.style, { display: 'block', top: Math.max(16, Math.min(cy - y, H - 16)) + 'px', left: '' });
    } else {
      y = side === 'below' ? r.bottom + gap : r.top - gap - H;
      y = Math.max(m, Math.min(y, innerHeight - H - m));
      x = Math.max(m, Math.min(cx - W / 2, innerWidth - W - m));
      Object.assign(arw.style, { display: 'block', left: Math.max(18, Math.min(cx - x, W - 18)) + 'px', top: '' });
    }
  }
  card.dataset.side = side; if (!side) arw.style.display = 'none';
  card.style.left = Math.round(x) + 'px'; card.style.top = Math.round(y) + 'px';
}
const gReplace = () => { if (G.raf) return; G.raf = requestAnimationFrame(() => { G.raf = 0; if (G.tour) tourPlace(); else if (G.w) gPlaceSheet() }) };
addEventListener('resize', gReplace); addEventListener('scroll', gReplace, { passive: true });

Object.assign(ACT, {
  'dg-ask'() { guideOpen('ask', G.w ? G.w.r : guideRole()) },
  'dg-off'() { if (G.w) guideMark(G.w.r); const b = G.back; gClose(); if (b && b.focus) try { b.focus({ preventScroll: true }) } catch (e) { } },
  'dg-tour'(t) { tourStart(G.w ? G.w.r : guideRole(), +t.dataset.k) },
  'dgt-next'() { if (!G.tour) return; if (G.i >= G.tour.steps.length - 1) tourEnd(false); else tourStep(G.i + 1) },
  'dgt-prev'() { if (G.tour && G.i > 0) tourStep(G.i - 1) },
  'dgt-skip'() { tourEnd(true) },
  // من قائمة الحساب ومن «ملفي»: قائمة جولات الصفة الحالية، أو ترحيبها إن لم تكن لها جولات
  'guide-menu'() {
    S.um = false; S.dd = false; draw();
    const r = guideRole(), base = r === 'comm' ? 'employee' : r;
    if (guideTours(r).length) guideOpen('ask', r); else if (r === 'comm' && guideTours(base).length) guideOpen('ask', base); else guideOpen('welcome', r);
  },
  'coach-again'() { ACT['guide-menu']() }
});

// المفاتيح: Esc = «ليس الآن» أو إيقاف الجولة، والسهمان للتنقّل (اليسار هو التالي في العربية)
addEventListener('keydown', e => {
  if (G.tour) {
    if (e.key === 'Escape') { e.stopImmediatePropagation(); e.preventDefault(); tourEnd(true) }
    else if (e.key === 'ArrowLeft' && !e.target.matches('input,textarea,select')) { e.preventDefault(); ACT['dgt-next']() }
    else if (e.key === 'ArrowRight' && !e.target.matches('input,textarea,select')) { e.preventDefault(); ACT['dgt-prev']() }
  } else if (G.w && e.key === 'Escape') { e.stopImmediatePropagation(); e.preventDefault(); ACT['dg-off']() }
}, true);

/* ---------- متى يظهر الترحيب ----------
   بعد كل رسم: مستخدمٌ داخل، ولا نافذة مفتوحة، ولا جولة جارية، ولم يرَ
   ترحيب هذه الصفة من قبل. ويُمهَل قليلًا حتى تستقرّ الشاشة خلفه. */
let _gT = 0;
function guideTick() {
  if (G.tour) { gReplace(); return }
  if (G.w || _gT) return;
  if (!S.me || !ME() || !GUIDE_WELCOME[guideRole()] || guideSeen(guideRole())) return;
  _gT = setTimeout(() => {
    _gT = 0;
    if (G.w || G.tour || !S.me || !ME() || document.querySelector('#layer .mask')) return;
    const r = guideRole(); if (GUIDE_WELCOME[r] && !guideSeen(r)) guideOpen('welcome', r);
  }, 650);
}
const _drawGuide = draw;
draw = function () { _drawGuide.apply(this, arguments); try { guideTick() } catch (e) { } };
// خروجٌ والجولة أو الترحيب مفتوح: لا يبقى شيءٌ منهما فوق شاشة الدخول
const _logoutGuide = ACT.logout;
if (_logoutGuide) ACT.logout = function () { if (G.tour) { const e = document.getElementById('dgt'); if (e) e.remove(); G.tour = null } gClose(); gDim(false); return _logoutGuide.apply(this, arguments) };

/* «جولة تعريفية» في قائمة الحساب، قبل تسجيل الخروج */
const _umenuGuide = umenuHtml;
umenuHtml = function (u) {
  const h = _umenuGuide.apply(this, arguments);
  if (!GUIDE_WELCOME[guideRole()]) return h;
  return h.replace('<button class="um-i um-out"', `<button class="um-i" role="menuitem" data-act="guide-menu">${ico('spark')}جولة تعريفية</button><button class="um-i um-out"`);
};

/* وفي «ملفي» زرٌّ يفتح المكان نفسه */
const _vProfileGuide = VIEWS.profile;
VIEWS.profile = function () {
  return `${_vProfileGuide.apply(this, arguments)}
  <div class="card pad" style="margin-top:16px"><h3>جولة تعريفية</h3>
   <p class="small muted" style="margin:6px 0 10px">جولاتٌ قصيرة على أقسام المنصة، تجدها أيضًا في قائمة حسابك أعلى الصفحة.</p>
   <button class="btn sec" data-act="guide-menu">${ico('spark')} اختر جولة</button></div>`;
};
