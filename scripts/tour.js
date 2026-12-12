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

/* ---------- الجولة ----------
   جولةٌ واحدة قصيرة بترتيبٍ يبني الفهم، لا سؤال «وين تبي تروح؟»: الداخل لا
   يعرف المكان بعد فكيف يختار منه. أربع بطاقات للموظف، وثلاث للرئيس.
   وما سوى ذلك نصيحةٌ عند أول زيارةٍ للشاشة نفسها (أسفل الملف).
   كل محطة: to() تنقل إلى شاشتها، وel() تجد عنصرها (أو عناصرها فتُضاء معًا). */
const gNav = (r, v) => ACT.nav({ dataset: { r, v } });
const gGo = v => { const [r, x] = v.includes(':') ? v.split(':') : [null, v]; if (S.view !== x || (r && S.role !== r)) go(v) };
const gVis = e => { if (!e) return false; const r = e.getBoundingClientRect(); return r.width > 4 && r.height > 4 && r.right > 0 && r.left < innerWidth };
const gPick = (...sels) => { for (const s of sels) { const e = [...document.querySelectorAll(s)].find(gVis); if (e) return e } return null };
const gCard = h => [...document.querySelectorAll('main .card h3')].filter(gVis).find(x => x.textContent.trim().startsWith(h));
const gNavEl = v => gPick(`.dl-tabbar [data-act="nav"][data-v="${v}"]`, `.side [data-act="nav"][data-v="${v}"]`, `[data-act="nav"][data-v="${v}"]`);
const gHead = () => gPick('main .page-h', 'main h1');
const gNext = () => gPick('.eh-next', '.tr-feat');

const GUIDE_TOURS = {
  employee: () => [
    // في الجوال لا تتّسع المساحة فوق اللوح للوحة الأرقام ودرس اليوم معًا،
    // فتُضاء اللوحة وحدها، ودرسك التالي له البطاقة الأخيرة
    { to: () => gNav('employee', 'home'), el: () => (gSheet() ? [gPick('.eh-num'), gPick('.eh-stats')] : [gPick('.eh-num'), gPick('.eh-stats'), gNext()]).filter(Boolean),
      t: 'هنا تبدأ', d: gSheet() ? 'ساعاتك هالسنة من المستهدف، وشهاداتك. ودرسك التالي تحتها.' : 'ساعاتك هالسنة من المستهدف، ودرسك التالي.' },
    guideHasTrack()
      ? { to: () => { S.trackAxis = null; gNav('employee', 'learn'); gGo('track') }, el: () => gPick('.tr-hero'),
        t: 'مسارك', d: ((TRACK.axes || [])[0] || {}).c ? 'مسارك محاور، ولكل محور دورة ثم حلقة ثم بطاقة تطبيق.' : 'مسارك محاور، ولكل محور محاضرة ثم بطاقة تطبيق.' }
      : { to: () => { gNav('employee', 'learn'); gGo('library') }, el: () => gNavEl('learn') || gHead(),
        t: 'تعلّم', d: 'دوراتٌ مسجّلة تشاهدها متى شئت، ولك في كل دورةٍ شهادة.' },
    { to: () => { gNav('employee', 'myrec'); gGo('record') }, el: () => gNavEl('myrec') || (gCard('الرصيد السنوي') || {}).parentElement || gHead(),
      t: 'سجلي', d: 'كل اللي تنجزه ينحفظ هنا: ساعاتك وشهاداتك، وتقدر تسجّل إنجازًا خارجيًا.' },
    { to: () => gNav('employee', 'home'), el: () => gNext(), t: 'جاهز', d: 'ابدأ من درسك التالي.', end: 'ابدأ درسي', go: 'lesson' }
  ],
  linemgr: () => [
    { to: () => { S.tab.team = 'assess'; gGo('linemgr:team'); draw() }, el: () => gPick('main .grid > .card') || gHead(),
      t: 'فريقك', d: 'موظفوك المباشرون، ولكل واحدٍ بطاقة بكفاياته وما يحتاج منها تدريبًا.' },
    { to: () => gGo('linemgr:team'), el: () => gPick('main .tabs'),
      t: 'ما تتابعه لهم', d: 'طلبات التسجيل، وتقييم الكفايات، والترشيح، وتقييم الأثر. والرقم بجانب التبويب ما ينتظرك فيه.' },
    { to: () => gGo('linemgr:lmvisits'), el: () => gPick('main .grid.g3') || gHead(),
      t: 'ما ينتظر اعتمادك', d: 'طلبات الزيارات وتقاريرها. وكل ما ينتظرك يظهر أيضًا في «المطلوب منك» على رئيسيتك.' }
  ]
};
const guideTour = r => (GUIDE_TOURS[r] ? GUIDE_TOURS[r]() : []).filter(Boolean);

/* ---------- الحالة ---------- */
const G = { w: null, tour: null, i: 0, role: null, back: null, raf: 0, enter: false, tip: null, tipOk: null };

function gDim(on) { document.documentElement.classList.toggle('dg-on', !!on) }
function gClose() { const e = document.getElementById('dg'); if (e) e.remove(); G.w = null; gDim(!!G.tour) }

/* ---------- الترحيب ---------- */
function guideOpen(r) {
  r = r || guideRole();
  const f = GUIDE_WELCOME[r]; if (!f) return;
  const u = ME(); if (!u) return;
  const tour = guideTour(r).length > 0, c = f();
  G.w = { r }; G.back = document.activeElement;
  // قائمةٌ مفتوحة (الحساب أو الجرس) تُغلق قبل الترحيب، لا تبقى تحت الغشاء
  if (S.um || S.dd || S.umenu) { S.um = false; S.dd = false; S.umenu = null; draw() }
  let el = document.getElementById('dg');
  if (!el) { el = document.createElement('div'); el.id = 'dg'; document.body.appendChild(el) }
  // من له جولة: سطرٌ واحد ثم الجولة تُعرّفه بالترتيب. ومن لا جولة له: النقاط الثلاث تعريفه
  el.innerHTML = `<div class="dg-scrim" data-act="dg-off"></div>
   <section class="dg-card dg-welcome${tour ? ' dg-short' : ''}" role="dialog" aria-modal="true" aria-labelledby="dg-t" aria-describedby="dg-l">
    <button class="dg-x" data-act="dg-off" aria-label="لاحقًا">${ico('x')}</button>
    <div class="dg-mark" aria-hidden="true"><img src="/dal-navy.svg" alt=""></div>
    <h2 id="dg-t">أهلًا بك يا ${esc(guideFirst(u))}</h2>
    <p class="dg-line" id="dg-l">${c.line}</p>
    ${tour ? '' : `<ul class="dg-pts">${c.pts.map(([i, b, s]) => `<li><span class="dg-ic">${ico(i)}</span><div><b>${b}</b><span>${s}</span></div></li>`).join('')}</ul>`}
    <div class="dg-f">${tour
      ? `<button class="btn" data-act="dg-tour">ابدأ الجولة</button><button class="dg-link" data-act="dg-off">لاحقًا</button>`
      : `<button class="btn" data-act="dg-off">ابدأ</button>`}</div></section>`;
  gDim(true); gPlaceSheet();
  const fb = el.querySelector('.btn'); if (fb) try { fb.focus({ preventScroll: true }) } catch (e) { }
}
// في الجوال: اللوح فوق الشريط السفلي لا تحته
function gPlaceSheet() {
  const tb = document.querySelector('.dl-tabbar'), r = tb && gVis(tb) ? tb.getBoundingClientRect() : null;
  document.documentElement.style.setProperty('--dg-bot', r ? Math.max(8, innerHeight - r.top + 10) + 'px' : '12px');
}

/* ---------- تشغيل الجولة ---------- */
function tourStart(r) {
  const steps = guideTour(r); if (!steps.length) return;
  guideMark(G.w ? G.w.r : r); gClose(); document.querySelectorAll('.dg-tip').forEach(e => e.remove());
  // إشعار «خلصت الجولة» من جولةٍ سابقة لا يبقى تحت اللوح
  document.querySelectorAll('#toasts .toast').forEach(e => e.remove());
  if (S.um || S.dd || S.umenu) { S.um = false; S.dd = false; S.umenu = null; draw() }
  G.tour = steps; G.role = r; G.i = 0; G.enter = true; gDim(true);
  tourStep(0);
}
function tourEnd(how) {
  const e = document.getElementById('dgt'); if (e) e.remove();
  const st = G.tour && G.tour[G.i];
  G.tour = null; gDim(false);
  if (how === 'go' && st && st.go === 'lesson') {
    const b = gNext(); const t = b && (b.matches('[data-act]') ? b : b.querySelector('[data-act]'));
    if (t) t.click(); else gNav('employee', 'learn');
    return;
  }
  toast(how === 'skip' ? 'أوقفت الجولة' : 'خلصت الجولة', 'تقدر تعيدها من قائمة حسابك ← «جولة تعريفية»');
}
function tourStep(i) {
  const t = G.tour; if (!t) return;
  G.i = Math.max(0, Math.min(i, t.length - 1));
  try { t[G.i].to() } catch (e) { }
  // الشاشة تُرسم ثم يُطلب عنصرها، ثم يُجلب إلى الشاشة مرّةً واحدة
  setTimeout(() => { if (!G.tour) return; tourRender(); G.enter = false }, 90);
}
// العنصر أو العناصر: مستطيلٌ واحد يحيط بها
function gRect(x) {
  const L = (Array.isArray(x) ? x : [x]).filter(gVis); if (!L.length) return null;
  const R = L.map(e => e.getBoundingClientRect());
  const top = Math.min(...R.map(r => r.top)), bottom = Math.max(...R.map(r => r.bottom)), left = Math.min(...R.map(r => r.left)), right = Math.max(...R.map(r => r.right));
  return { top, bottom, left, right, width: right - left, height: bottom - top, el: L[0] };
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
function gBring(x, card) {
  const r = gRect(x); if (!r || gFixed(r.el)) return;
  const A = gArea(card);
  if (!gSheet() && r.left > innerWidth * .6) return; // بجانبه متّسع للبطاقة
  if (r.top >= A.top && r.bottom <= A.bot) return;
  const want = r.height > A.bot - A.top ? r.top - A.top : r.top - (A.top + (A.bot - A.top - r.height) / 2);
  scrollBy({ top: want, behavior: 'instant' });
}
function tourRender() {
  const t = G.tour; if (!t) return;
  const n = t.length, st = t[G.i], last = G.i === n - 1;
  let host = document.getElementById('dgt');
  if (!host) { host = document.createElement('div'); host.id = 'dgt'; document.body.appendChild(host) }
  host.innerHTML = `<div class="dgt-catch"></div><span class="dgt-spot"></span>
   <section class="dgt-card${G.enter ? ' dgt-in' : ''}${gSheet() ? ' dgt-sheet' : ''}" role="dialog" aria-modal="true" aria-labelledby="dgt-t" aria-describedby="dgt-d">
    <span class="dgt-arw" aria-hidden="true"></span>
    <div class="dgt-top"><span class="dgt-dots" aria-hidden="true">${t.map((_, k) => `<i class="${k === G.i ? 'on' : k < G.i ? 'done' : ''}"></i>`).join('')}</span><span class="dgt-n"><bdi>${G.i + 1}</bdi> من <bdi>${n}</bdi></span></div>
    <h3 id="dgt-t">${st.t}</h3>
    <p id="dgt-d">${st.d}${last ? `<span class="dgt-again">وتقدر تعيد الجولة متى شئت من قائمة حسابك ← «جولة تعريفية».</span>` : ''}</p>
    <div class="dgt-f">
     <button class="btn" data-act="dgt-next">${last ? (st.end || 'تمّ') : 'التالي'}</button>
     ${G.i ? '<button class="btn sec" data-act="dgt-prev">السابق</button>' : ''}
     <button class="dg-link" data-act="dgt-skip">${last ? 'إنهاء' : 'تخطّ'}</button>
    </div></section>`;
  gPlaceSheet();
  gBring(st.el(), host.querySelector('.dgt-card'));
  tourPlace();
  const b = host.querySelector('[data-act="dgt-next"]'); if (b) try { b.focus({ preventScroll: true }) } catch (e) { }
}
function tourPlace() {
  const host = document.getElementById('dgt'); if (!host || !G.tour) return;
  const st = G.tour[G.i], R0 = gRect(st.el()), tg = R0 && R0.el;
  const spot = host.querySelector('.dgt-spot'), card = host.querySelector('.dgt-card'), arw = host.querySelector('.dgt-arw');
  const sheet = gSheet();
  gPlaceSheet();
  card.classList.toggle('dgt-sheet', sheet);
  // المقاسات من التخطيط لا من الشاشة: حركة الدخول تُزيح البطاقة لحظةً فتكذب
  const W = card.offsetWidth, H = card.offsetHeight, gap = 18, m = 12;
  const raw = R0;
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
  'dg-off'() { if (G.w) guideMark(G.w.r); const b = G.back; gClose(); if (b && b.focus) try { b.focus({ preventScroll: true }) } catch (e) { } },
  'dg-tour'() { tourStart(G.w ? G.w.r : guideRole()) },
  'dgt-next'() { if (!G.tour) return; if (G.i >= G.tour.length - 1) tourEnd(G.tour[G.i].go ? 'go' : 'done'); else tourStep(G.i + 1) },
  'dgt-prev'() { if (G.tour && G.i > 0) tourStep(G.i - 1) },
  'dgt-skip'() { tourEnd(G.tour && G.i >= G.tour.length - 1 ? 'done' : 'skip') },
  // من قائمة الحساب ومن «ملفي»: جولة الصفة الحالية مباشرة، أو ترحيبها إن لم تكن لها جولة
  'guide-menu'() {
    S.um = false; S.dd = false; draw();
    const r = guideRole() === 'comm' ? 'employee' : guideRole();
    if (guideTour(r).length) tourStart(r); else guideOpen(guideRole());
  },
  'coach-again'() { ACT['guide-menu']() },
  'dg-tip-ok'() { G.tipOk = G.tip; document.querySelectorAll('.dg-tip').forEach(e => e.remove()) }
});

// المفاتيح: Esc = «ليس الآن» أو إيقاف الجولة، والسهمان للتنقّل (اليسار هو التالي في العربية)
addEventListener('keydown', e => {
  // Tab لا يخرج من البطاقة إلى الصفحة خلف الغشاء
  if (e.key === 'Tab' && (G.tour || G.w)) {
    const box = document.querySelector(G.tour ? '#dgt .dgt-card' : '#dg .dg-card');
    const f = box ? [...box.querySelectorAll('button')] : [];
    if (f.length) {
      const k = f.indexOf(document.activeElement);
      e.preventDefault(); f[(k + (e.shiftKey ? -1 : 1) + f.length) % f.length].focus();
    }
    return;
  }
  if (G.tour) {
    if (e.key === 'Escape') { e.stopImmediatePropagation(); e.preventDefault(); tourEnd('skip') }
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
  gTip();
  if (G.w || _gT) return;
  if (!S.me || !ME() || !GUIDE_WELCOME[guideRole()] || guideSeen(guideRole())) return;
  _gT = setTimeout(() => {
    _gT = 0;
    if (G.w || G.tour || !S.me || !ME() || document.querySelector('#layer .mask')) return;
    const r = guideRole(); if (GUIDE_WELCOME[r] && !guideSeen(r)) guideOpen(r);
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
   <p class="small muted" style="margin:6px 0 10px">أربع محطاتٍ تعرّفك بالمنصة، وتجدها أيضًا في قائمة حسابك أعلى الصفحة.</p>
   <button class="btn sec" data-act="guide-menu">${ico('spark')} ابدأ الجولة</button></div>`;
};

/* ---------- نصيحة أول زيارة ----------
   ما لم تمرّ عليه الجولة يُشرح في مكانه حين يحتاجه الموظف: بطاقةٌ صغيرة
   تحت عنوان الشاشة، بسطرٍ واحد و«فهمت». تُحفظ «مرئية» أول ما تظهر، وتبقى
   ما دام في الشاشة نفسها (الرسم يُعاد مع كل مزامنة)، ثم لا تعود. */
const GUIDE_TIPS = {
  library: ['video', 'دوراتٌ تشاهدها متى شئت: تسجّل في الدورة ثم تبدأ، ولك في كل دورةٍ شهادة.'],
  ideas: ['spark', 'هنا تدوّن فكرةً أو ملاحظةً تعلّمتها في عملك، باسمك أو بدونه، فتبقى لمن بعدك.'],
  account: ['user', 'ملفك ومهاراتك وإشعاراتك. ومن قائمة حسابك أعلى الصفحة تعيد الجولة التعريفية.']
};
const gTipKey = n => GUIDE_KEY + S.me + '.tip.' + n;
const gTipSeen = n => { try { return localStorage.getItem(gTipKey(n)) === '1' } catch (e) { return true } };
const gTipMark = n => { try { localStorage.setItem(gTipKey(n), '1') } catch (e) { } };
function gTipFor() {
  if (S.role !== 'employee') return null;
  if (S.view === 'library' || S.view === 'ideas') return S.view;
  return EMP_GROUP_OF[S.view] === 'account' ? 'account' : null;
}
function gTip() {
  const n = gTipFor();
  if (G.tip !== n) G.tip = null;          // غادر الشاشة: انتهت زيارتها
  if (!n || G.w || G.tour || document.querySelector('#layer .mask')) return;
  if (!G.tip) {
    // الترحيب أولًا، ثم النصيحة مرّةً واحدة
    if (gTipSeen(n) || !guideSeen('employee')) return;
    gTipMark(n); G.tip = n;
  }
  if (G.tipOk === n || document.querySelector('main .dg-tip')) return;
  const [i, txt] = GUIDE_TIPS[n], html = `<aside class="dg-tip" role="note"><span class="dg-ic">${ico(i)}</span><p>${txt}</p><button class="dg-link" data-act="dg-tip-ok">فهمت</button></aside>`;
  const h = gPick('main .page-h');
  if (h) h.insertAdjacentHTML('afterend', html);
  else { const m = gPick('main section.mn', 'main > *'); if (m) m.insertAdjacentHTML('beforebegin', html) }
}
