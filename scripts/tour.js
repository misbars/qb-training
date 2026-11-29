/* ================= جولة تعريفية عند أول دخول ================= */
// طلبها الزملاء في اجتماع الجمعية: «شرح لما تدخل الموقع لأول مرة».
// خطواتٌ تُضيء جزءًا من الشاشة وتشرحه، تُعرض مرة واحدة وتُعاد من «ملفي».
// والموضع محفوظ في متصفّح الموظف لا في القاعدة، فالموظف لا يكتب في حسابه.

const TOUR_KEY = 'dal.tour.v2.';
const tourSeen = () => { try { return !!localStorage.getItem(TOUR_KEY + S.me) } catch (e) { return true } };
const tourMark = () => { try { localStorage.setItem(TOUR_KEY + S.me, '1') } catch (e) { } };

function tourSteps() {
  const u = ME(); if (!u) return [];
  const mgr = u.roles.includes('linemgr');
  const q = v => `.emp-tabs [data-v="${v}"], .nav [data-v="${v}"]`;
  const st = [
    { t: 'أهلًا بك في منصة دال', b: 'جولة قصيرة تعرّفك بالمكان — أقل من دقيقة. وتقدر تتخطّاها وترجع لها متى شئت.' },
    { s: q('home'), t: 'الرئيسية', b: 'ما ينتظرك اليوم، بعبارة واحدة وزرّ واحد. ابدأ من هنا كل مرة.' },
    { s: q('learn'), t: 'تعلّم', b: 'الدورات والمكتبة، ومعها <b>مسارك التدريبي</b> باسم مسمّاك الوظيفي.' },
    { s: q('myrec'), t: 'سجلي', b: 'ساعاتك وشهاداتك ودوراتك الخارجية وزياراتك — مجموعة في مكان واحد، جاهزة متى طُلبت.' },
    { s: q('account'), t: 'حسابي', b: 'ملفك ومهاراتك وإشعاراتك، وبابٌ تكتب فيه <b>أفكارك</b> لإدارة التدريب.' }
  ];
  if (mgr) st.push({ s: q('team'), t: 'فريقي', b: 'أين وصل كل واحد من فريقك، وما الذي ينتظر اعتمادك.' });
  st.push({
    t: 'والمسار هو الأهم', b: 'مسارك محاور، وكل محور ثلاث خطوات: <b>دورة</b> تعرف بها، و<b>حلقة</b> تقتنع بها، '
      + 'و<b>بطاقة تطبيق</b> تكتب فيها ماذا طبّقت في عملك الفعلي — وهذي التي يطّلع عليها رئيسك.'
  });
  st.push({ t: 'تمّت الجولة', b: 'تلقى زرّ «أعد الجولة» في <b>حسابي ← ملفي</b> متى احتجتها.' });
  return st;
}

function tourClose(done) {
  const el = document.getElementById('tour'); if (el) el.remove();
  document.removeEventListener('keydown', tourKey);
  S._tour = null; if (done) tourMark();
}
function tourKey(e) {
  if (e.key === 'Escape') { tourClose(true); return }
  if (e.key === 'ArrowLeft' || e.key === 'Enter') { e.preventDefault(); tourGo(1) }
  if (e.key === 'ArrowRight') { e.preventDefault(); tourGo(-1) }
}
function tourGo(d) {
  const steps = S._tour && S._tour.steps; if (!steps) return;
  const i = S._tour.i + d;
  if (i < 0) return;
  if (i >= steps.length) { tourClose(true); return }
  S._tour.i = i; tourDraw();
}

function tourPick(sel) {
  const all = [...document.querySelectorAll(sel)];
  return all.find(e => {
    const r = e.getBoundingClientRect();
    return r.width > 4 && r.height > 4 && r.right > 0 && r.left < innerWidth && r.bottom > 0 && r.top < innerHeight * 3;
  }) || null;
}
function tourDraw() {
  const T = S._tour; if (!T) return;
  const st = T.steps[T.i], last = T.i === T.steps.length - 1;
  let host = document.getElementById('tour');
  if (!host) { host = document.createElement('div'); host.id = 'tour'; document.body.appendChild(host) }
  // القائمة الجانبية وشريط الجوال يحملان الزرّ نفسه، والمخفيّ منهما أسبق
  // في الصفحة، فنختار ما يراه المستخدم فعلًا لا أول ما يُطابق
  const tgt = st.s ? tourPick(st.s) : null;
  if (tgt && tgt.scrollIntoView) tgt.scrollIntoView({ block: 'center', behavior: 'smooth' });
  const r = tgt ? tgt.getBoundingClientRect() : null;
  const hole = r && r.width
    ? `<span class="tour-hole" style="top:${r.top - 6}px;left:${r.left - 6}px;width:${r.width + 12}px;height:${r.height + 12}px"></span>`
    : '<span class="tour-dim"></span>';
  const dots = T.steps.map((_, i) => `<i class="${i === T.i ? 'on' : ''}"></i>`).join('');
  host.innerHTML = `${hole}
  <div class="tour-card" role="dialog" aria-modal="true" aria-label="${esc(st.t)}">
   <div class="tour-dots">${dots}</div>
   <h3>${esc(st.t)}</h3><p>${st.b}</p>
   <div class="tour-f">
    <button class="linkbtn" data-act="tour-skip">${last ? '' : 'تخطّي'}</button>
    <div class="row" style="gap:8px">
     ${T.i ? '<button class="btn sec sm" data-act="tour-prev">السابق</button>' : ''}
     <button class="btn sm" data-act="tour-next">${last ? 'ابدأ' : 'التالي'}</button></div>
   </div></div>`;
}

function tourStart() {
  const steps = tourSteps(); if (!steps.length) return;
  S._tour = { steps, i: 0 };
  document.addEventListener('keydown', tourKey);
  tourDraw();
}
function tourMaybe() {
  const u = ME();
  if (!u || !u.roles.includes('employee') || S.view !== 'home' || S._tour || tourSeen()) return;
  setTimeout(() => { if (!S._tour && !tourSeen() && S.view === 'home') tourStart() }, 900);
}

Object.assign(ACT, {
  'tour-next'() { tourGo(1) },
  'tour-prev'() { tourGo(-1) },
  'tour-skip'() { tourClose(true) },
  'tour-again'() { try { localStorage.removeItem(TOUR_KEY + S.me) } catch (e) { } tourStart() }
});

addEventListener('resize', () => { if (S._tour) tourDraw() });

const _doLoginTour = doLogin;
doLogin = function (id) { _doLoginTour(id); tourMaybe() };

/* زرّ إعادة الجولة في «ملفي» */
const _vProfileTour = VIEWS.profile;
VIEWS.profile = function () {
  return `${_vProfileTour.apply(this, arguments)}
  <div class="card pad" style="margin-top:16px"><h3>الجولة التعريفية</h3>
   <p class="small muted" style="margin:6px 0 10px">تعرض لك أقسام المنصة واحدًا واحدًا في أقل من دقيقة.</p>
   <button class="btn sec" data-act="tour-again">${ico('spark')} أعد الجولة</button></div>`;
};

(() => { const st = document.createElement('style'); st.textContent = `
#tour{position:fixed;inset:0;z-index:120;pointer-events:none}
#tour .tour-dim,#tour .tour-hole{position:fixed;pointer-events:auto}
#tour .tour-dim{inset:0;background:rgba(7,44,73,.66)}
#tour .tour-hole{border-radius:12px;box-shadow:0 0 0 9999px rgba(7,44,73,.66);outline:2px solid var(--sky);transition:.25s}
#tour .tour-card{position:fixed;inset-inline:16px;bottom:calc(16px + env(safe-area-inset-bottom,0px));margin-inline:auto;max-width:420px;
 background:#fff;border:1px solid #E3DCD1;border-radius:18px;padding:16px 18px;box-shadow:0 12px 40px rgba(7,44,73,.28);pointer-events:auto}
#tour h3{font-size:17px;font-weight:700;color:var(--navy);margin:0 0 6px}
#tour p{font-size:13.5px;line-height:1.9;color:#50606C;margin:0}
#tour .tour-dots{display:flex;gap:5px;margin-bottom:10px}
#tour .tour-dots i{width:6px;height:6px;border-radius:50%;background:#DCD5CA}
#tour .tour-dots i.on{background:var(--teal);width:18px;border-radius:3px}
#tour .tour-f{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-top:14px}
@media(min-width:900px){#tour .tour-card{inset-inline:auto;inset-inline-end:28px;bottom:28px;margin:0}}
@media(prefers-reduced-motion:reduce){#tour .tour-hole{transition:none}}
`; document.head.appendChild(st) })();
