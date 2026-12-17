/* ================= سلاسة الجوال: الانتقال والنوافذ والرجوع والضغط ================= */
// منقولةٌ من محرّك الحركة في مسبار+، وعلى الجوال وحده (حتى 900px). يُضمّ آخر الملفات لأنه
// يلفّ draw والنوافذ بعد أن يلفّها غيره.
//   1) تبديل القسم من الشريط السفلي: القديمة تختفي سريعًا والجديدة تظهر في إثرها بلا فراغٍ أبيض،
//      وبلا تمريرٍ يُرى. والتبويب داخل القسم نفسه (سجلي، تعلّم، حسابي) يتبدّل فورًا، والعنوان ثابت.
//   2) النوافذ تطلع من الأسفل وتُسحب للأسفل فتُغلق وتنزل بهدوء، والصفحة خلفها ثابتة.
//   3) زر الرجوع في الجوال يغلق النافذة أو يرجع للصفحة السابقة، بدل الخروج من دال.
//   4) إحساسٌ بالضغط على الأزرار، بدل الوميض الأزرق.
//   5) قائمة الحساب والإشعارات و«المزيد» تنفتح بحركة.
// من طلب في جهازه تقليل الحركة لا يرى الحركة، ويبقى له الرجوع وثبات الصفحة خلف النافذة.
(function () {
  const L = document.getElementById('layer');
  if (!L) return;
  const MQ = matchMedia('(max-width: 900px)');
  const mob = () => MQ.matches;
  const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const EASE = 'cubic-bezier(.2,.8,.2,1)';
  // النافذة التي تطلع من الأسفل: من mask() ومن miniModal، لا لوح الموظف الجانبي (له موضعه)
  const isSheet = m => !!m && m.classList.contains('mask') && !/place-items/.test(m.getAttribute('style') || '') && !!m.querySelector(':scope>.modal');
  // تُغلق بالسحب وبالرجوع ما كان لها زرّ إغلاق، وما عدا نافذة كلمة المرور المؤقتة
  const closer = m => (m && !S.mustChange && m.querySelector('[data-act="close"],[data-act="mm-close"]')) || null;

  const st = document.createElement('style');
  st.textContent = `
@media(max-width:900px){
  html:has(#root .app){scroll-behavior:auto}
  html.fs-lock{overflow:hidden}
  .app,.mask{-webkit-tap-highlight-color:transparent}
  :is(.app,.mask) :is(button,.btn):not(:disabled):active{scale:.975}
  .app :is(button.card,.les,.emp-rec-i,.eh-start-i,.emp-cols,.um-i):not(:disabled):active{scale:.985}
  .app .emp-tabs.dl-tabbar button:not(:disabled):active{scale:.94}
  :is(#layer,#fs-ghost) .mask:not([style*=place-items]){place-items:end stretch;padding:0}
  :is(#layer,#fs-ghost) .mask:not([style*=place-items])>.modal{width:100%;max-width:none;max-height:92vh;max-height:92dvh;
    border-radius:24px 24px 0 0;overscroll-behavior:contain;padding-bottom:env(safe-area-inset-bottom,0px);animation:fsUp .3s ${EASE} backwards}
  :is(#layer,#fs-ghost) .mask.dl-drawer>.modal.dl-drawer{animation:fsUp .3s ${EASE} backwards}
  :is(#layer,#fs-ghost) .mask:not([style*=place-items])>.modal::before{content:"";display:block;flex:none;position:relative;z-index:3;
    width:40px;height:5px;margin:8px auto -13px;border-radius:99px;background:rgba(7,44,73,.18)}
  :is(#layer,#fs-ghost) .mask.fs-fixed>.modal::before{display:none}
  .mask.fs-keep,.mask.fs-keep>.modal{animation:none!important}
  #layer .modal.fs-drag{transition:none}
  #layer .modal.fs-back{transition:transform .2s ease-out}
  #view.fs-after .in-up{animation-delay:calc(min(var(--d,0ms),315ms) + 80ms)}
  .fs-gone,.fs-gone *{animation:none!important;transition:none!important}
  #fs-ghost,#fs-ghost *{pointer-events:none!important}
}
@keyframes fsUp{from{transform:translateY(100%)}to{transform:none}}`;
  document.head.appendChild(st);

  // سفاري الآيفون لا يُظهر :active عند اللمس إلا إن كان في الصفحة من يستمع للّمس
  document.addEventListener('touchstart', () => { }, { passive: true });

  /* ---------- الصفحات: الانتقال وسجلّ الرجوع ---------- */
  const sig = () => (S.role || '') + '|' + (S.view || '');
  let lastSig = null, fromPop = false, pUm = false, pDd = false, pNav = false;

  // تبويبات القسم في رأس الصفحة (empGroupBar وtmGroupBar): إن كانت الصفحة الجديدة إحداها
  // فالتبديل تبويبٌ داخل القسم. ولا يدخل فيه فتح دورةٍ من «تعلّم»: تلك صفحةٌ لها رجوعها.
  const subTabs = () => { const v = document.getElementById('view'); return v ? [...v.querySelectorAll('.emp-sub[role=tablist] button[data-v]')].map(b => b.dataset.v) : [] };

  function pageHistory(changed, y0, sub) {
    if (fromPop) return;
    const s = { dalView: S.view, role: S.role };
    try {
      if (lastSig === null) history.replaceState(s, '');
      // التبويب داخل القسم لا يُضاف للرجوع: الرجوع يعود للقسم السابق كما في تطبيقات الجوال
      else if (changed && sub && !(history.state && history.state.fsSheet)) history.replaceState(s, '');
      else if (changed) {
        // نافذةٌ أُغلقت ثم تبدّلت الصفحة في الضغطة نفسها: سطرها يصير سطر الصفحة الجديدة
        if (history.state && history.state.fsSheet && !L.firstElementChild) history.replaceState(s, '');
        else { history.replaceState(Object.assign({}, history.state, { y: y0 }), ''); history.pushState(s, '') }
      }
    } catch (e) { }
  }

  // الصفحة القديمة تبقى في مكانها لحظةً وتختفي سريعًا، والجديدة تظهر في إثرها قبل أن يفرغ المكان
  function leave(v, r) {
    const nv = document.getElementById('view');
    if (!nv || nv === v) return;
    v.querySelectorAll('[id]').forEach(e => e.removeAttribute('id'));
    v.setAttribute('aria-hidden', 'true'); v.inert = true; v.classList.add('fs-gone');
    Object.assign(v.style, { position: 'fixed', top: r.top + 'px', left: r.left + 'px', width: r.width + 'px', margin: '0', zIndex: '19', pointerEvents: 'none' });
    nv.after(v);
    nv.classList.add('fs-after');
    // العنوان وما ليس بطاقةً لا تحرّكه navpill، فتظهر الصفحة الجديدة كلها بعد أن تخلي القديمة مكانها
    nv.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 240, delay: 80, easing: 'cubic-bezier(0,0,.2,1)', fill: 'backwards' });
    let gone = false;
    const done = () => { if (!gone) { gone = true; v.remove() } };
    const a = v.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(-6px)' }], { duration: 100, easing: 'cubic-bezier(.4,0,1,1)', fill: 'forwards' });
    a.finished.then(done, done); setTimeout(done, 450);
  }

  function pop(el) {
    el.animate([{ opacity: 0, transform: 'translateY(-6px) scale(.96)', transformOrigin: '50% 0' },
                { opacity: 1, transform: 'none', transformOrigin: '50% 0' }], { duration: 180, easing: EASE });
  }
  function openSide() {
    const sd = document.querySelector('.side.open'), sc = document.querySelector('.scrim.on');
    if (sd) sd.animate([{ transform: 'translateX(100%)' }, { transform: 'none' }], { duration: 340, easing: EASE });
    if (sc) sc.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 220, easing: 'ease' });
  }

  const _draw = draw;
  draw = function () {
    const now = S.me ? sig() : null, changed = lastSig !== null && now !== null && now !== lastSig;
    // الصفة التي رُسمت بها الصفحة السابقة (S.role تكون قد تغيّرت قبل الرسم إن بُدّلت الصفة)
    const y0 = window.scrollY, r0 = lastSig ? lastSig.split('|')[0] : '', subs0 = changed ? subTabs() : [];
    let old = null;
    if (changed && mob() && !calm()) {
      const v = document.getElementById('view');
      // لا تُعاد صفحةٌ فيها مشغّل فيديو أو إطار: إعادة إدراجه تعيد تحميله
      if (v && !v.querySelector('iframe,video,audio,object,embed')) {
        const r = v.getBoundingClientRect();
        if (r.bottom > 0 && r.top < innerHeight) old = { v, r };
      }
    }
    const um = pUm, dd = pDd, nav = pNav;
    const out = _draw.apply(this, arguments);
    pUm = !!S.um; pDd = !!S.dd; pNav = !!S.nav;
    const sub = changed && S.role === r0 && subs0.includes(S.view);
    if (S.me && mob()) pageHistory(changed, y0, sub);
    lastSig = S.me ? sig() : null;
    if (old && !sub) leave(old.v, old.r);
    if (mob() && !calm()) {
      if ((S.um && !um) || (S.dd && !dd)) document.querySelectorAll('.dd').forEach(pop);
      if (S.nav && !nav) openSide();
    }
    return out;
  };

  // إغلاق «المزيد»: تنزلق القائمة لمكانها ثم تُغلق
  if (typeof ACT !== 'undefined' && ACT.navclose) {
    const _nc = ACT.navclose;
    let busy = false;
    ACT.navclose = function () {
      const sd = document.querySelector('.side.open'), sc = document.querySelector('.scrim.on');
      if (busy) return;
      if (!mob() || calm() || !sd) return _nc.apply(this, arguments);
      busy = true;
      const self = this, args = arguments;
      let fired = false;
      const fin = () => { if (fired) return; fired = true; busy = false; _nc.apply(self, args) };
      const a = sd.animate([{ transform: 'none' }, { transform: 'translateX(100%)' }], { duration: 220, easing: 'cubic-bezier(.4,0,1,1)', fill: 'forwards' });
      if (sc) sc.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 220, fill: 'forwards' });
      a.finished.then(fin, fin); setTimeout(fin, 450);
    };
  }

  /* ---------- النوافذ: الفتح والإغلاق والثبات والرجوع ---------- */
  let wasOpen = false, ignorePop = 0, ignoreT = 0, G = null;

  function ghostBox() {
    if (!G || !G.isConnected) { G = document.createElement('div'); G.id = 'fs-ghost'; G.setAttribute('aria-hidden', 'true'); G.inert = true; document.body.appendChild(G) }
    return G;
  }
  // النافذة المغلقة تُعاد خارج #layer لحظةً لتنزل وتختفي، ويبقى #layer فارغًا كما تركه الكود
  function ghostMask(m) {
    const md = m.querySelector(':scope>.modal,:scope>.drawer');
    const tops = [...m.querySelectorAll('[data-fs-top]')].map(e => [e, +e.dataset.fsTop || 0]);
    m.classList.add('fs-keep');
    m.querySelectorAll('[id]').forEach(e => e.removeAttribute('id'));
    ghostBox().appendChild(m);
    tops.forEach(([e, t]) => { e.scrollTop = t });
    const sheet = isSheet(m), dy = md ? +(md.dataset.fsDy || 0) : 0;
    let gone = false;
    const done = () => { if (!gone) { gone = true; m.remove() } };
    const a = m.animate([{ opacity: 1 }, { opacity: 0 }], { duration: sheet ? 240 : 180, easing: 'ease', fill: 'forwards' });
    if (sheet && md) md.animate([{ transform: `translateY(${dy}px)` }, { transform: 'translateY(100%)' }], { duration: 240, easing: 'cubic-bezier(.4,0,1,1)', fill: 'forwards' });
    a.finished.then(done, done); setTimeout(done, 600);
  }

  function opened(m) {
    // بعد حركة الفتح لا تُعاد الحركة إن أعاد الكود رسم النافذة نفسها
    setTimeout(() => { if (m.isConnected) m.classList.add('fs-keep') }, 360);
    if (!mob() || !closer(m)) return;
    try {
      history.replaceState(Object.assign({}, history.state, { y: window.scrollY }), '');
      history.pushState(Object.assign({}, history.state, { fsSheet: 1 }), '');
    } catch (e) { }
  }
  function closed(m) {
    // أُغلقت بزرّها أو بالخلفية أو بالسحب: يُطوى سطرها من سجلّ الرجوع
    if (history.state && history.state.fsSheet) { ignorePop++; ignoreT = Date.now(); history.back() }
    if (m && m.classList && m.classList.contains('mask') && mob() && !calm()) ghostMask(m);
  }

  new MutationObserver(recs => {
    let removed = null;
    for (const r of recs) for (const n of r.removedNodes) if (n.nodeType === 1) removed = n;
    const now = L.firstElementChild;
    if (now && removed) now.classList.add('fs-keep');       // إعادة رسمٍ أو تبديل نافذةٍ بأخرى: بلا حركة فتح
    else if (now && !wasOpen) opened(now);
    else if (!now && wasOpen) closed(removed);
    if (now && !closer(now)) now.classList.add('fs-fixed');
    wasOpen = !!now;
    document.documentElement.classList.toggle('fs-lock', !!now);
  }).observe(L, { childList: true });

  // موضع التمرير داخل النافذة، لتنزل عند الإغلاق كما كانت لا من أعلاها
  L.addEventListener('scroll', e => { const t = e.target; if (t && t.dataset) t.dataset.fsTop = t.scrollTop }, true);

  /* ---------- السحب للأسفل ---------- */
  let dr = null;
  L.addEventListener('touchstart', e => {
    dr = null;
    if (!mob() || e.touches.length !== 1) return;
    const m = L.firstElementChild;
    if (!isSheet(m) || !closer(m)) return;
    const md = m.querySelector(':scope>.modal');
    if (!md.contains(e.target) || e.target.closest('input,textarea,select,[contenteditable],.fs-nodrag')) return;
    let sc = null;
    for (let n = e.target; n && n !== m; n = n.parentElement) {
      if (n.scrollHeight > n.clientHeight + 1 && /(auto|scroll)/.test(getComputedStyle(n).overflowY)) { sc = n; break }
    }
    const t = e.touches[0];
    dr = { m, md, sc, x0: t.clientX, y0: t.clientY, head: !!e.target.closest('.m-h') || t.clientY - md.getBoundingClientRect().top < 30, on: false, dy: 0, t0: 0 };
  }, { passive: true });

  L.addEventListener('touchmove', e => {
    if (!dr) return;
    const t = e.touches[0], dy = t.clientY - dr.y0, dx = t.clientX - dr.x0;
    if (!dr.on) {
      if (dy < -4 || (Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy))) { dr = null; return }
      const atTop = !dr.sc || dr.sc.scrollTop <= 0;
      if (!((dr.head && dy > 4) || (atTop && dy > 8))) return;
      dr.on = true; dr.y0 = t.clientY; dr.t0 = performance.now();
      dr.m.classList.add('fs-keep'); dr.md.classList.add('fs-drag');
    }
    if (e.cancelable) e.preventDefault();
    dr.dy = Math.max(0, t.clientY - dr.y0);
    dr.md.style.transform = dr.dy ? `translateY(${dr.dy}px)` : '';
  }, { passive: false });

  function back(md) {
    md.classList.add('fs-back'); md.style.transform = '';
    setTimeout(() => md.classList.remove('fs-back'), 260);
  }
  function end() {
    const d = dr; dr = null;
    if (!d || !d.on) return;
    d.md.classList.remove('fs-drag');
    const h = d.md.offsetHeight, v = d.dy / Math.max(1, performance.now() - d.t0);
    if (d.dy > Math.min(140, h * .25) || (d.dy > 40 && v > .5)) {
      d.md.dataset.fsDy = d.dy;
      const b = closer(d.m);
      if (b) b.click(); else closeLayer();
      // زرٌّ لم يُغلق (تأكيدٌ مثلًا): ترجع النافذة لمكانها
      setTimeout(() => { if (d.m.isConnected && L.contains(d.m)) { delete d.md.dataset.fsDy; back(d.md) } }, 0);
    } else back(d.md);
  }
  L.addEventListener('touchend', end);
  L.addEventListener('touchcancel', end);

  /* ---------- زر الرجوع ---------- */
  addEventListener('popstate', e => {
    if (ignorePop > 0) {
      const fresh = Date.now() - ignoreT < 1500;
      ignorePop--;
      if (fresh) return;
    }
    const m = L.firstElementChild;
    if (m) { const b = closer(m); if (b) b.click(); return }
    const s = e.state || {};
    // سطر نافذةٍ أُغلقت ولم يُطوَ: يُتخطّى إلى ما قبله
    if (s.fsSheet) { history.back(); return }
    if (!S.me || !s.dalView) return;
    if (s.role === S.role && s.dalView === S.view) return;
    fromPop = true;
    try {
      if (s.role !== S.role) {
        const me = typeof ME === 'function' && ME();
        if (!me || !(me.roles || []).includes(s.role)) return;
        detachPlayer(); detachReader();
        S.role = s.role; S.view = s.dalView; S.nav = false; S.um = false; S.dd = false;
        draw(); window.scrollTo(0, 0);
      } else go(s.dalView);
      if (s.y) window.scrollTo(0, s.y);
    } finally { fromPop = false }
  });
})();
