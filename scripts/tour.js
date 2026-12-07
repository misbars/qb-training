/* ================= المرشد: يطلب فعلًا وينتظره ================= */
// الجولة الأولى كانت شرائح: التالي، التالي، ثم «تمّت» — يمرّ عليها المستخدم
// ولا يتعلّم شيئًا. وهذي تطلب منه أن يضغط بنفسه، وتبقى حتى يضغط، ثم تنتقل.
// ولا تُظلم الشاشة ولا تحجب النقر، لأن المقصود أن ينقر هو.
// والموضع محفوظ في متصفّحه لا في القاعدة، فالموظف لا يكتب في حسابه.

const COACH_KEY = 'dal.coach.v1.';
const coachAt = () => { try { const v = localStorage.getItem(COACH_KEY + S.me); return v === null ? 0 : +v } catch (e) { return 99 } };
const coachPut = i => { try { localStorage.setItem(COACH_KEY + S.me, String(i)) } catch (e) { } };

function coachMissions() {
  // الشرط كان «له صفة موظف»، لا «يعمل بها الآن». فرئيسُ القسم يفتح
  // «فريقي» فيطارده مرشدُ الموظف: «اضغط تعلّم — فيه مسارك ودوراتك».
  // المرشد يشرح مساحة الموظف، فلا يتبعه إلى مساحةٍ أخرى.
  const u = ME(); if (!u || !u.roles.includes('employee') || S.role !== 'employee') return [];
  const grp = () => EMP_GROUP_OF[S.view];
  // لا مسار لكل موظف: الشؤون المالية والموارد البشرية بلا مسارٍ مبنيّ.
  // وكانت خطوات المسار تُعرض عليهم فيقف المرشد عند بابٍ لا يُفتح.
  const hasTrack = typeof myTracks === 'function' && (myTracks(S.me) || []).length > 0;
  const m = [
    { sel: '[data-v="learn"]', say: 'اضغط «تعلّم»', why: 'فيه مسارك ودوراتك والمكتبة.', done: () => grp() === 'learn' },
    ...(hasTrack ? [
    { sel: '[data-v="track"]', say: 'افتح «مساري التدريبي»', why: 'مسارٌ واحد يخصّك، مرتّب على مسمّاك الوظيفي.', done: () => S.view === 'track' },
    { sel: '.tr-ax', say: 'افتح أول محور', why: 'المحور هو وحدة التدريب هنا، لا الدورة.', done: () => S.view === 'track' && S.trackAxis != null },
    /* مسارٌ محاضراتُه هنا لا دوراتٍ خارجية: خطوتان، ولا `.tr-step-hero` فيه */
    (((TRACK.axes || [])[0] || {}).c
      ? { sel: '.tr-step-hero', say: 'هذي خطوات المحور الثلاث', why: '<b>دورة</b> تعرف بها · <b>حلقة</b> تقتنع بها · <b>بطاقة تطبيق</b> تكتب فيها ماذا طبّقت في عملك — وهي التي يطّلع عليها رئيسك.', hold: true }
      : { sel: '.tr-step', say: 'هذي خطوتا المحور', why: '<b>محاضرة</b> تسمعها هنا · <b>بطاقة تطبيق</b> تكتب فيها ما نقلته إلى عملك — وهي التي يطّلع عليها رئيسك.', hold: true })] : [
    { sel: '[data-v="library"]', say: 'افتح «الدورات المسجّلة والمواد»', why: 'دوراتٌ تشاهدها متى شئت، ولك فيها شهادة.', done: () => S.view === 'library' || S.view === 'player' }]),
    { sel: '[data-v="myrec"]', say: 'اضغط «سجلي»', why: 'ساعاتك وشهاداتك وزياراتك، مجموعة في مكان واحد.', done: () => grp() === 'myrec' },
    { sel: '[data-v="ideas"]', say: 'افتح «منجم الأفكار»', why: 'دوّن فكرةً أو ملاحظةً تعلّمتها في عملك — باسمك أو بدونه — فتبقى لمن بعدك.', done: () => S.view === 'ideas' },
    { sel: '[data-v="account"]', say: 'اضغط «حسابي»', why: 'ملفك ومهاراتك وإشعاراتك.', done: () => grp() === 'account' }
  ];
  if (u.roles.includes('linemgr'))
    m.push({ sel: '[data-v="team"]', say: 'اضغط «فريقي»', why: 'أين وصل كل واحد من فريقك، وما الذي ينتظر اعتمادك.', done: () => S.role === 'linemgr' && S.view === 'team' });
  return m;
}

function coachPick(sel) {
  return [...document.querySelectorAll(sel)].find(e => {
    const r = e.getBoundingClientRect();
    return r.width > 4 && r.height > 4 && r.right > 0 && r.left < innerWidth;
  }) || null;
}
function coachHide() { const e = document.getElementById('coach'); if (e) e.remove() }

function coachRender(m, i, just) {
  const st = m[i];
  let host = document.getElementById('coach');
  if (!host) { host = document.createElement('div'); host.id = 'coach'; document.body.appendChild(host) }
  const tgt = coachPick(st.sel);
  const r = tgt ? tgt.getBoundingClientRect() : null;
  const ring = r ? `<span class="coach-ring" style="top:${r.top - 5}px;left:${r.left - 5}px;width:${r.width + 10}px;height:${r.height + 10}px"></span>` : '';
  // المطلوب ليس على الشاشة أصلًا: لا يُطلب من أحدٍ ضغط ما لا يراه،
  // فيُعرض مخرجٌ لهذه الخطوة وحدها بدل أن تحبس الجولة
  host.innerHTML = `${ring}
  <div class="coach-bar${just ? ' coach-just' : ''}">
   <span class="coach-n">${num(i + 1)}<i>/</i>${num(m.length)}</span>
   <div class="coach-t"><b>${st.say}</b><span>${st.why}</span></div>
   ${st.hold ? '<button class="btn sm" data-act="coach-ok">فهمت</button>'
    : tgt ? '<span class="coach-wait" aria-hidden="true"></span>'
    : '<button class="coach-skip" data-act="coach-ok">تخطّ</button>'}
   <button class="coach-x" data-act="coach-off" aria-label="إخفاء المرشد">${ico('x')}</button>
  </div>`;
}

let _coachLast = -1, _coachBring = -1, _coachBringTill = 0;
/* جلبُ المطلوب إلى الشاشة: الطلب بلا رؤية المطلوب لا ينفع. ولا يكفي
   تمريرٌ واحد — go() يُرجع التمرير إلى الأعلى، ورسمةٌ لاحقة من المزامنة
   تُفرغ الصفحة فيُقصّ التمرير. فيُعاد حتى يستقرّ المطلوب في الشاشة.
   ويسقط فورًا إذا مرّر المستخدم بنفسه: الجولة تعين ولا تنازع. */
function coachBring(m, i) {
  if (_coachBring !== i) return;
  // الوصول لا يُقاس بلحظة: أثناء التمرير الناعم يبدو المطلوب داخل الشاشة
  // ثم تُعيده رسمةٌ لاحقة إلى أسفلها. فنُلحّ مدّةً قصيرة ثم نكفّ.
  if (Date.now() > _coachBringTill) { _coachBring = -1; return }
  const t = coachPick(m[i].sel);
  if (t) {
    const r = t.getBoundingClientRect();
    if (r.top < 8 || r.bottom > innerHeight - 110)
      try { t.scrollIntoView({ block: 'center', behavior: 'smooth' }) } catch (e) { t.scrollIntoView() }
  }
  setTimeout(() => { if (_coachBring === i) try { coachTick() } catch (e) { } }, 420);
}
['wheel', 'touchmove', 'keydown'].forEach(e => addEventListener(e, () => { _coachBring = -1 }, { passive: true }));

function coachTick() {
  // نافذةٌ منبثقة مفتوحة: المرشد يعلو عليها ويضيء زرًّا خلفها، فيُخفى
  // حتى تُغلق — ولا يتقدّم في أثنائها لأن المستخدم في شغلٍ آخر
  if (document.querySelector('#layer .mask')) return coachHide();
  const m = coachMissions();
  if (!m.length) return coachHide();
  let i = coachAt();
  if (i >= m.length) return coachHide();
  while (i < m.length && m[i].done && m[i].done()) i++;
  if (i !== coachAt()) coachPut(i);
  if (i >= m.length) { coachHide(); _coachLast = -1; toast('خلصت الجولة', 'تقدر تعيدها من «حسابي ← ملفي»'); return }
  const just = _coachLast !== -1 && _coachLast !== i;
  const fresh = _coachLast !== i;
  _coachLast = i;
  coachRender(m, i, just);
  // الحلقة قد تُرسم تحت الطيّة فيقرأ الطلب ولا يرى المطلوب. تُجلب مرّةً
  // عند دخول الخطوة لا في كل نبضة، حتى لا تنازع المستخدم في تمريره.
  if (fresh) { _coachBring = i; _coachBringTill = Date.now() + 2600 }
  coachBring(m, i);
}

Object.assign(ACT, {
  'coach-ok'() { coachPut(coachAt() + 1); coachTick() },
  'coach-off'() { coachPut(99); coachHide() },
  'coach-again'() { coachPut(0); _coachLast = -1; _coachBring = -1; S.role = 'employee'; S.view = 'home'; draw() }
});

const _drawCoach = draw;
draw = function () { _drawCoach.apply(this, arguments); try { coachTick() } catch (e) { } };
addEventListener('resize', () => { if (document.getElementById('coach')) coachTick() });
// فتح نافذةٍ منبثقة لا يستدعي draw، فلا يَعلم المرشد أنها فُتحت فوقه
(() => {
  const go = () => {
    const lay = document.getElementById('layer'); if (!lay) return setTimeout(go, 300);
    new MutationObserver(() => { try { coachTick() } catch (e) { } }).observe(lay, { childList: true, subtree: true });
  };
  go();
})();
addEventListener('scroll', () => { if (document.getElementById('coach')) coachTick() }, { passive: true });

/* زرّ الإعادة في «ملفي» */
const _vProfileCoach = VIEWS.profile;
VIEWS.profile = function () {
  return `${_vProfileCoach.apply(this, arguments)}
  <div class="card pad" style="margin-top:16px"><h3>المرشد</h3>
   <p class="small muted" style="margin:6px 0 10px">يمشي معك في أقسام المنصة، وينتظر عند كل خطوة حتى تجرّبها بنفسك.</p>
   <button class="btn sec" data-act="coach-again">${ico('spark')} شغّل المرشد من جديد</button></div>`;
};

(() => {
  const st = document.createElement('style'); st.textContent = `
#coach{position:fixed;inset:0;z-index:118;pointer-events:none}
.coach-ring{position:fixed;border-radius:12px;outline:3px solid var(--teal);box-shadow:0 0 0 5px rgba(0,116,151,.16);
 pointer-events:none;transition:top .25s,left .25s,width .25s,height .25s;animation:coachPulse 1.9s ease-in-out infinite}
@keyframes coachPulse{0%,100%{box-shadow:0 0 0 5px rgba(0,116,151,.16)}50%{box-shadow:0 0 0 11px rgba(0,116,151,.05)}}
.coach-bar{position:fixed;inset-inline:12px;bottom:calc(12px + env(safe-area-inset-bottom,0px));margin-inline:auto;max-width:520px;
 display:flex;align-items:center;gap:12px;background:var(--navy);color:#fff;border-radius:16px;padding:12px 14px;
 box-shadow:0 10px 34px rgba(7,44,73,.34);pointer-events:auto}
.coach-n{flex:0 0 auto;background:rgba(157,218,229,.16);color:var(--sky);border-radius:10px;padding:6px 9px;font-size:13px;font-weight:700}
.coach-n i{opacity:.5;font-style:normal;margin:0 1px}
.coach-t{flex:1;min-width:0}
.coach-t b{display:block;font-size:14.5px;font-weight:700;line-height:1.5}
.coach-t span{display:block;font-size:12px;color:#BFD7E3;line-height:1.7;margin-top:2px}
.coach-t span b{display:inline;font-size:inherit;color:var(--sky)}
.coach-wait{flex:0 0 auto;width:9px;height:9px;border-radius:50%;background:var(--sky);animation:coachBlink 1.2s infinite}
@keyframes coachBlink{0%,100%{opacity:1}50%{opacity:.25}}
.coach-skip{flex:0 0 auto;color:var(--sky);font-size:13px;font-weight:700;padding:6px 10px;border-radius:9px;background:rgba(157,218,229,.14)}
.coach-x{flex:0 0 auto;color:#8FB0C4;padding:4px}
.coach-x svg{width:16px;height:16px}
.coach-just{animation:coachPop .45s}
@keyframes coachPop{from{transform:translateY(8px);opacity:.4}to{transform:none;opacity:1}}
@media(prefers-reduced-motion:reduce){.coach-ring,.coach-wait,.coach-just{animation:none}}
`; document.head.appendChild(st)
})();
