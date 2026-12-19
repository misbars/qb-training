/* ================= المشاركة والتصاميم الجاهزة للنشر =================
   الدفعة الأولى من أفكار «تمثّل» (اعتمدها صاحب المشروع 2026-12-17):
   - الروابط المباشرة (#19): ‎/c/<دورة> و‎/l/<دورة مسجّلة> و‎/go/<اختصار>.
     يُقرأ الرابط قبل الإقلاع ويُحفظ حتى يدخل صاحبه، ثم يفتح هدفه نفسه لا الرئيسية.
     والخادم هو الحَكَم: ما لا يصل المستخدمَ بعد readFilter لا يجده الرابط، فيُقال له ذلك.
   - شريط المشاركة (shareRow) ونافذتها (shareModal): شارك، انسخ الرابط، واتساب.
   - نافذة «تصميم للنشر» (posterModal) بقالبٍ واحد (dpPoster) تستعمله الصفات:
     فكرة المنجم (#5)، إعلان الدورة برمز (#6)، بطاقة الإنجاز (#9).
   الاستعمال من الصفات: انظر posterModal وdpPoster وdpQr أدناه، ولا تكرّر القالب. */

Object.assign(IC, {
  link: '<path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7"/><path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7"/>',
  share: '<path d="M4 12v7a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-7"/><path d="m16 6-4-4-4 4"/><path d="M12 2v13"/>',
  copy: '<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
  image: '<rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="9" cy="9" r="2"/><path d="m21 15-5-5L5 21"/>'
});

/* ---------- الروابط المباشرة ---------- */
const DL_RE = /^\/(c|l|go)\/([A-Za-z0-9_-]{1,80})\/?$/;
const DL_WHAT = { c: 'الدورة', l: 'الدورة المسجّلة' };
function dalLink(k, id) { return location.origin + '/' + k + '/' + encodeURIComponent(id) }
function dlStored() { try { return JSON.parse(sessionStorage.getItem('dal.deep') || 'null') } catch (e) { return null } }
function dlClear() { S.deep = null; try { sessionStorage.removeItem('dal.deep') } catch (e) { } }

/* يُقرأ مرةً عند التحميل، قبل الإقلاع: يُحفظ الهدف ويُعاد العنوان إلى «/» حتى لا يُفتح
   ثانيةً بالتحديث، ويُذهب بالزائر إلى الدخول مباشرةً بدل الواجهة التعريفية. */
(function dlRead() {
  const m = location.pathname.match(DL_RE); if (!m) return;
  const d = { k: m[1], id: m[2] };
  S.deep = d;
  try { sessionStorage.setItem('dal.deep', JSON.stringify(d)) } catch (e) { }
  try { history.replaceState(null, '', '/' + location.search + location.hash) } catch (e) { }
  S.gate = 'login';
})();

/* بعد الدخول (ومنه الإقلاع بجلسةٍ قائمة) يُفتح الهدف */
{
  const _dlLogin = doLogin;
  doLogin = function (id) { _dlLogin(id); if (S.me && (S.deep || dlStored())) setTimeout(dlOpen, 30) };
}
/* سطرٌ في بطاقة الدخول يطمئن صاحب الرابط أن ما أُرسل له سيفتح */
{
  const _dlLogView = loginView;
  loginView = function () {
    const h = _dlLogView(), d = S.deep;
    if (!d || S.booting || !DL_WHAT[d.k]) return h;
    return h.replace('<p class="lg-err"', `<p class="dl-lg-deep">${ico('link')}<span>سجّل دخولك، وتنفتح لك ${DL_WHAT[d.k]} اللي وصلك رابطها.</span></p><p class="lg-err"`);
  };
}

function dlOpen() {
  const d = S.deep || dlStored(); dlClear();
  if (!d || !S.me) return;
  const miss = t => toast(t, 'قد تكون انتهت أو حُذفت، أو ما هي ضمن ما يظهر لحسابك');
  if (d.k === 'c') {
    const c = courseById(d.id);
    if (!c || !inc(c)) return miss('ما لقينا الدورة اللي في الرابط');
    if (canView('opportunities')) go('opportunities');
    detailModal(c.id);
  } else if (d.k === 'l') {
    const l = libById(d.id);
    if (!l || !libVisible(l)) return miss('ما لقينا الدورة المسجّلة اللي في الرابط');
    const u = ME();
    // الموظف لا يدخل المشغّل قبل التسجيل: نوصله لبطاقتها في المكتبة ونبرزها
    if (u.roles.includes('employee') && !libEnrOf(u.id, l.id) && !libPassed(u.id, l.id)) {
      go('library');
      setTimeout(() => {
        const b = document.querySelector(`.lib-grid [data-id="${CSS.escape(l.id)}"]`), a = b && b.closest('article');
        if (a) { a.scrollIntoView({ block: 'center', behavior: 'smooth' }); a.classList.add('dl-hit') }
        toast('هذي الدورة اللي وصلك رابطها', 'سجّل فيها، ثم ابدأ المشاهدة');
      }, 80);
    } else if (u.roles.includes('employee')) openLib(l.id);
    // المشغّل للموظف وحده: غيره كان يصل الرابطُ به إلى الرئيسية بلا كلمة
    else if (canView('libadmin')) go('libadmin');
    else toast('الدورات المسجّلة تُشاهد من حساب الموظف', 'افتح الرابط من حسابٍ فيه صفة الموظف.');
  } else if (d.k === 'go') dlShortcut(d.id);
}

/* اختصارات الضغط المطوّل على أيقونة التطبيق (#3): ‎/go/<اسم> في manifest.webmanifest */
function dlShortcut(v) {
  if (v === 'inbox' && canView('inbox')) return go('inbox');
  if (v === 'record' && canView('record')) return go('record');
  if (v === 'add' && canView('devp') && ACT['emp-add-go']) return ACT['emp-add-go']({ dataset: { k: 'ext' } });
  if (v === 'sanad') {
    // الاختصار يفتح الصفحة من جديد، وزرّ سَنَد لا يظهر إلا بعد أن يجيب الخادم: ننتظره قليلًا
    let n = 0;
    const tryOpen = () => {
      if (ACT['sanad-open'] && document.querySelector('.ai-fab')) return ACT['sanad-open']();
      if (typeof SAN !== 'undefined' && SAN.st !== 'ready' && n++ < 40) return setTimeout(tryOpen, 150);
      toast('سَنَد غير متاح لحسابك الآن');
    };
    return tryOpen();
  }
}

/* ---------- المشاركة ---------- */
const DLS = {};
function dlKey(o) { const k = 's' + Math.random().toString(36).slice(2, 9); DLS[k] = o; return k }
function dlText(o) { return (o.text || o.title || '') + '\n' + o.url }
/* شريطٌ يوضع في آخر نافذةٍ أو بطاقة: o = { url, title, text, label } */
function shareRow(o) {
  const k = dlKey(o);
  return `<div class="dl-share"><b>${ico('link')}${esc(o.label || 'شاركها')}</b><div class="dl-share-b">${navigator.share ? `<button class="btn sm" data-act="dl-native" data-s="${k}">${ico('share')}شارك</button>` : ''}<button class="btn sm sec" data-act="dl-copy" data-s="${k}">${ico('copy')}انسخ الرابط</button><button class="btn sm sec" data-act="dl-wa" data-s="${k}">${ico('msg')}واتساب</button></div></div>`;
}
/* نافذةٌ للمشاركة حين لا تكون نافذةٌ مفتوحة (بطاقات المكتبة) */
function shareModal(o) {
  mask(`${mHead(esc(o.label || 'شاركها'), esc(o.title || ''))}<div class="m-b"><p class="dl-share-p">أرسل الرابط لزملائك، ولما يضغطونه تنفتح لهم ${esc(o.what || 'الصفحة')} نفسها في دال بعد الدخول.</p><div class="dl-url"><bdi>${esc(o.url)}</bdi></div>${shareRow(o).replace('<div class="dl-share">', '<div class="dl-share flat">')}</div>`, 'dl-share-m');
}
async function dlCopy(text, done) {
  try { await navigator.clipboard.writeText(text); toast(done || 'نُسخ الرابط') }
  catch (e) {
    const t = document.createElement('textarea'); t.value = text; t.setAttribute('readonly', ''); t.style.cssText = 'position:fixed;opacity:0';
    document.body.appendChild(t); t.select(); let ok = false; try { ok = document.execCommand('copy') } catch (e2) { } t.remove();
    toast(ok ? (done || 'نُسخ الرابط') : 'تعذّر النسخ', ok ? '' : text);
  }
}
function dlWa(text) { window.open('https://wa.me/?text=' + encodeURIComponent(text), '_blank', 'noopener') }
Object.assign(ACT, {
  'dl-native'(t) { const o = DLS[t.dataset.s]; if (!o) return; navigator.share({ title: o.title, text: o.text || o.title, url: o.url }).catch(() => { }) },
  'dl-copy'(t) { const o = DLS[t.dataset.s]; if (o) dlCopy(o.url) },
  'dl-wa'(t) { const o = DLS[t.dataset.s]; if (o) dlWa(dlText(o)) },
  'dl-share-lib'(t) {
    const l = libById(t.dataset.id); if (!l) return;
    shareModal({ url: dalLink('l', l.id), title: l.title, text: `دورة «${l.title}» المسجّلة في منصة دال`, label: 'شارك الدورة', what: 'الدورة' });
  }
});

/* نافذة الدورة: شريط «شارك الدورة» في آخرها */
{
  const _dlDetail = detailModal;
  detailModal = function (id) {
    _dlDetail(id);
    const c = courseById(id), b = document.querySelector('#layer .modal .m-b');
    if (c && b && !b.querySelector('.dl-share')) b.insertAdjacentHTML('beforeend', shareRow({ url: dalLink('c', c.id), title: c.title, text: `دورة «${c.title}» في منصة دال`, label: 'شارك الدورة' }));
  };
}

/* ---------- التصميم الجاهز للنشر ----------
   dpPoster(o): مربّعٌ بهوية الجمعية (يُصدَّر 1080×1080). كل النصوص تُمرَّر مهرَّبة بـ esc:
     paper   فاتح بدل الكحلي
     tall    طوليٌّ لحالة الواتساب (1080×1920) بدل المربّع
     kick    كلمةٌ صغيرة ذهبية فوق العنوان (مثل «من منجم الأفكار»)
     title   عنوانٌ بخط زنبرك
     quote   نصٌّ أطول (فكرة، اقتباس)
     who     سطرٌ تحت النص (الاسم والصفة)
     mid     HTML إضافي داخل الوسط (أرقام، dpQr، صفوف)
     foot    يمين التذييل، والعنوان يسارُه (أو url بدل النطاق)
   dpQr(url, size): رمزٌ يُرسم بعد فتح النافذة (يُحمَّل qrcodejs عند الحاجة).
   posterModal(o): النافذة كلها:
     title, sub         رأس النافذة
     chips              [{ k, items: [[قيمة, نص], …] }] خيارات تعيد رسم التصميم
     st                 القيم الأولى للخيارات { k: قيمة }
     render(st)         يعيد dpPoster(...) حسب الخيارات
     text(st)           نص المشاركة (يُنسخ ويُرسل مع الصورة)
     file               اسم ملف الصورة بلا امتداد
     audit              [kind, id, label] اختياري: يُسجَّل عند التنزيل والإرسال */
function dpPoster({ paper = false, tall = false, kick = '', title = '', quote = '', who = '', mid = '', foot = 'منصة دال · تحفيظ بريدة', url = '' } = {}) {
  return `<div class="dp-poster${paper ? ' paper' : ''}${tall ? ' tall' : ''}" dir="rtl"><div class="dp-pt"></div>
<div class="dp-top"><img src="${paper ? '/dal-navy.svg' : '/dal-white.svg'}" alt=""><span>جمعية تحفيظ القرآن الكريم ببريدة</span></div>
<div class="dp-mid">${kick ? `<div class="dp-kick">${kick}</div>` : ''}${title ? `<h4>${title}</h4>` : ''}${quote ? `<div class="dp-q">${quote}</div>` : ''}${who ? `<div class="dp-who">${who}</div>` : ''}${mid}</div>
<div class="dp-foot"><span>${foot}</span><bdi class="num">${esc(url || location.host)}</bdi></div><div class="dp-band"></div></div>`;
}
function dpQr(url, size = 92) { return `<span class="dp-qr" data-url="${esc(url)}" data-s="${+size || 92}" style="width:${+size || 92}px;height:${+size || 92}px"></span>` }
const DP = { o: null, st: {} };
function posterModal(o) {
  DP.o = o; DP.st = Object.assign({}, o.st || {});
  const chips = (o.chips || []).map(g => `<div class="dp-chips" role="group">${g.items.map(([v, l]) => `<button class="dp-chip${DP.st[g.k] === v ? ' on' : ''}" data-act="dp-opt" data-k="${esc(g.k)}" data-v="${esc(v)}" aria-pressed="${DP.st[g.k] === v}">${esc(l)}</button>`).join('')}</div>`).join('');
  mask(`${mHead(esc(o.title || 'تصميم للنشر'), o.sub ? esc(o.sub) : '')}<div class="m-b dp-b">${chips ? `<div class="dp-opts">${chips}</div>` : ''}<div class="dp-stage" id="dp_stage">${o.render(DP.st)}</div></div>
<div class="m-f"><button class="btn" data-act="dp-save">${ico('download')}نزّل الصورة</button><button class="btn sec" data-act="dp-send">${ico('msg')}<span class="dp-l">أرسلها بالواتساب</span><span class="dp-s">واتساب</span></button><button class="btn sec" data-act="dp-copy">${ico('copy')}انسخ النص</button></div>`, 'dp-modal');
  dpAfter();
}
/* التصميم مرسومٌ بمقاسه الحقيقي (420) ويُصغَّر كله في الشاشة الضيقة، فما يُرى هو ما يُنزَّل */
function dpFit() {
  const s = $('#dp_stage'), p = s && s.querySelector('.dp-poster'); if (!p) return;
  const h = p.offsetHeight, set = k => { p.style.transformOrigin = 'top center'; p.style.transform = k < 1 ? `scale(${k})` : ''; s.style.height = Math.round(h * k) + 'px' };
  let k = Math.min(1, s.clientWidth / 420); set(k);
  // الطولي يُصغَّر أيضًا حتى تتّسع النافذة كلها في الشاشة بلا تمرير
  const m = s.closest('.modal');
  if (m && h > 420) {
    const q = c => { const e = m.querySelector(c); return e ? e : null }, mb = q('.m-b');
    const extra = (q('.m-h') || {}).offsetHeight + (q('.m-f') || {}).offsetHeight + (mb ? mb.scrollHeight - s.offsetHeight : 0);
    const avail = innerHeight * .9 - extra; if (h * k > avail) set(Math.max(.4, avail / h));
  }
}
addEventListener('resize', () => { if (DP.o && $('#dp_stage')) dpFit() });
async function dpAfter() {
  dpFit();
  const q = [...document.querySelectorAll('#dp_stage .dp-qr[data-url]')]; if (!q.length) return;
  try {
    await loadScript(CDN.qr);
    q.forEach(el => { if (!el.isConnected) return; el.innerHTML = ''; const s = +el.dataset.s || 92; new QRCode(el, { text: el.dataset.url, width: s * 3, height: s * 3, colorDark: '#072C49', colorLight: '#FFFFFF', correctLevel: QRCode.CorrectLevel.M }) });
  } catch (e) { q.forEach(el => { el.classList.add('off') }) }
}
/* يُصوَّر نسخةً بمقاسٍ ثابت (420) خارج الشاشة، فتخرج الصورة واحدةً من الجوال والكمبيوتر */
async function dpCanvas() {
  const src = document.querySelector('#dp_stage .dp-poster'); if (!src) throw new Error('no poster');
  await loadScript(CDN.h2c); if (document.fonts && document.fonts.ready) await document.fonts.ready;
  const wrap = document.createElement('div'); wrap.className = 'dp-shot';
  const cl = src.cloneNode(true); wrap.appendChild(cl); document.body.appendChild(wrap);
  const sc = src.querySelectorAll('canvas'), dc = cl.querySelectorAll('canvas');
  sc.forEach((c, i) => { if (dc[i]) { dc[i].width = c.width; dc[i].height = c.height; dc[i].getContext('2d').drawImage(c, 0, 0) } });
  // شعارٌ SVG بلا عرضٍ وارتفاع يرسمه html2canvas بمقاسٍ افتراضي فينقصّ: نعطيه مقاسه من viewBox
  for (const im of cl.querySelectorAll('img[src$=".svg"]')) {
    try {
      let t = await (await fetch(im.getAttribute('src'))).text();
      const vb = t.match(/viewBox="[\d.]+ [\d.]+ ([\d.]+) ([\d.]+)"/);
      if (vb && !/<svg[^>]*\swidth=/.test(t)) t = t.replace('<svg', `<svg width="${vb[1]}" height="${vb[2]}"`);
      im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(t);
      await im.decode().catch(() => { });
    } catch (e) { }
  }
  try { return await html2canvas(cl, { scale: 1080 / cl.offsetWidth, backgroundColor: null, useCORS: true, logging: false }) }
  finally { wrap.remove() }
}
async function dpFile() {
  const cv = await dpCanvas();
  const blob = await new Promise(r => cv.toBlob(r, 'image/png'));
  return new File([blob], (DP.o.file || 'dal') + '.png', { type: 'image/png' });
}
const dpTouch = () => matchMedia('(pointer:coarse)').matches;
function dpAudit(how) { const a = DP.o && DP.o.audit; if (a) audit('poster.' + how, a[0], a[1], a[2] || '') }
function dpBusy(t, on) { if (!t) return; t.disabled = on; t.classList.toggle('busy', on) }
Object.assign(ACT, {
  'dp-opt'(t) {
    if (!DP.o) return; DP.st[t.dataset.k] = t.dataset.v;
    t.parentElement.querySelectorAll('.dp-chip').forEach(b => { const on = b === t; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on) });
    const s = $('#dp_stage'); if (s) { s.innerHTML = DP.o.render(DP.st); dpAfter() }
  },
  async 'dp-save'(t) {
    dpBusy(t, true);
    try {
      const f = await dpFile();
      // في الجوال تُفتح لوحة المشاركة («احفظ الصورة» أو أي تطبيق)، وفي الكمبيوتر تنزل الصورة
      if (dpTouch() && navigator.canShare && navigator.canShare({ files: [f] })) await navigator.share({ files: [f] }).catch(() => { });
      else await saveFile(f.name, f);
      dpAudit('save');
    } catch (e) { toast('تعذّر تجهيز الصورة', 'تحقّق من اتصالك ثم أعد المحاولة') }
    dpBusy(t, false);
  },
  async 'dp-send'(t) {
    if (!DP.o) return; const text = DP.o.text ? DP.o.text(DP.st) : '';
    dpBusy(t, true);
    try {
      const f = await dpFile();
      if (dpTouch() && navigator.canShare && navigator.canShare({ files: [f] })) await navigator.share({ files: [f], text }).catch(() => { });
      else { await saveFile(f.name, f); dlWa(text); toast('نزلت الصورة', 'أرفقها في محادثة الواتساب اللي انفتحت') }
      dpAudit('send');
    } catch (e) { if (text) dlWa(text); toast('تعذّر تجهيز الصورة', 'أرسلنا النص وحده') }
    dpBusy(t, false);
  },
  'dp-copy'() { if (DP.o && DP.o.text) dlCopy(DP.o.text(DP.st), 'نُسخ النص') }
});

(() => {
  const st = document.createElement('style'); st.textContent = `
/* الروابط المباشرة والمشاركة */
.dl-lg-deep{display:flex;align-items:flex-start;gap:8px;margin:2px 0 12px;padding:11px 14px;border-radius:12px;background:#EAF6F9;color:#0B3A5E;font-size:14.5px;line-height:1.7;font-weight:600}
.dl-lg-deep .i{width:18px;height:18px;color:#007497;margin-top:3px}
.dl-share{display:flex;align-items:center;justify-content:space-between;gap:10px 14px;flex-wrap:wrap;margin-top:18px;padding:14px 16px;border-radius:16px;background:#F6F3EE;border:1px solid #ECE6DD}
.dl-share.flat{margin-top:14px;justify-content:center}
.dl-share.flat>b{display:none}
.dl-share>b{display:inline-flex;align-items:center;gap:8px;color:#072C49;font-weight:700;font-size:15px;word-spacing:.12em}
.dl-share>b .i{width:18px;height:18px;color:#007497}
.dl-share-b{display:flex;gap:8px;flex-wrap:wrap}
.dl-share-b .btn .i{width:17px;height:17px}
.dl-share .btn.sec{background:#fff;border:1px solid #E3DCCF;color:#072C49}
.dl-share .btn.sec:hover{border-color:#007497;color:#007497}
.dl-share-p{color:#47596A;line-height:1.9;margin:0 0 12px}
.dl-url{direction:ltr;text-align:left;font-size:14px;color:#0B3A5E;background:#fff;border:1px solid #E3DCCF;border-radius:12px;padding:10px 14px;overflow-wrap:anywhere}
.lib-grid article.dl-hit{box-shadow:0 0 0 3px #DEA470,0 14px 34px rgba(7,44,73,.12);transition:box-shadow .3s}
.opp .foot:has(.dl-sh){justify-content:flex-start}
.opp .foot:has(.dl-sh)>.tag{margin-inline-end:auto}
.opp .foot .dl-sh{padding-inline:10px}
.opp .foot .dl-sh .i{width:18px;height:18px;margin:0}

/* التصميم الجاهز للنشر */
.dp-opts{display:flex;flex-wrap:wrap;gap:10px 16px;justify-content:center;margin-bottom:16px}
.dp-chips{display:inline-flex;gap:6px;padding:4px;border-radius:99px;background:#F6F3EE}
.dp-chip{border:0;background:transparent;color:#072C49;font:inherit;font-weight:600;font-size:14.5px;padding:8px 16px;border-radius:99px;cursor:pointer;white-space:nowrap;min-height:38px}
.dp-chip.on{background:#072C49;color:#fff}
.dp-stage{display:flex;justify-content:center;overflow:visible}
.dp-poster{position:relative;width:420px;height:420px;flex:none;border-radius:18px;overflow:hidden;color:#fff;box-sizing:border-box;
 background:radial-gradient(120% 70% at 85% 0%,rgba(157,218,229,.22),rgba(157,218,229,0) 60%),linear-gradient(170deg,#0C3A5E,#072C49);
 display:flex;flex-direction:column;padding:30px 30px 22px;box-shadow:0 18px 40px rgba(7,44,73,.28);word-spacing:.08em;text-align:right}
.dp-poster.tall{height:747px;padding:58px 34px 34px}
.dp-poster.tall .dp-mid{justify-content:center;gap:4px}
.dp-poster.paper{background:radial-gradient(110% 60% at 15% 0%,rgba(222,164,112,.20),rgba(222,164,112,0) 60%),#F6F3EE;color:#072C49}
.dp-poster .dp-pt{position:absolute;inset:0;background:url(/brand-pattern.svg) center/120px;opacity:.06;pointer-events:none}
.dp-poster.paper .dp-pt{background-image:url(/brand-mesh-l.svg);opacity:.05}
.dp-top{display:flex;align-items:center;justify-content:space-between;gap:12px;position:relative}
.dp-top img{height:34px;width:auto}
.dp-top span{font-size:12.5px;font-weight:700;color:#9DDAE5}
.dp-poster.paper .dp-top span{color:#007497}
.dp-mid{flex:1;display:flex;flex-direction:column;justify-content:center;position:relative;min-height:0}
.dp-kick{color:#DEA470;font-weight:800;font-size:14px;margin-bottom:10px}
.dp-poster.paper .dp-kick{color:#B9773F}
.dp-poster h4{font-family:Zunburk,Huwiya;font-weight:900;font-size:30px;line-height:1.35;margin:0;color:#fff;word-spacing:.05em}
.dp-poster.paper h4{color:#072C49}
.dp-q{font-size:21px;line-height:1.75;font-weight:700;color:#fff}
.dp-poster.paper .dp-q{color:#072C49}
.dp-who{margin-top:14px;font-size:14px;color:#9DDAE5;font-weight:600}
.dp-poster.paper .dp-who{color:#47596A}
.dp-foot{position:relative;display:flex;justify-content:space-between;align-items:center;gap:10px;font-size:12px;color:rgba(255,255,255,.65);border-top:1px solid rgba(255,255,255,.14);padding-top:12px}
.dp-poster.paper .dp-foot{color:#78889A;border-color:#E3DCCF}
.dp-band{position:absolute;inset-inline:0;bottom:0;height:6px;background:linear-gradient(90deg,#DEA470,#9DDAE5,#007497)}
.dp-big{font-family:Zunburk,Huwiya;font-weight:900;color:#DEA470;line-height:1}
.dp-qr{display:inline-block;background:#fff;border-radius:10px;padding:6px;box-sizing:content-box;flex:none}
.dp-qr canvas,.dp-qr img{width:100%!important;height:100%!important;display:block}
.dp-qr canvas{display:none!important}
.dp-qr.off{display:none}
.dp-shot{position:fixed;left:-10000px;top:0;width:420px;direction:rtl}
.dp-shot .dp-poster{transform:none!important;box-shadow:none;border-radius:0}
.dp-modal .m-f{flex-wrap:wrap}
.dp-modal .dp-s{display:none}
.dp-modal .m-f .btn.busy{opacity:.6;pointer-events:none}
@media (max-width:600px){
 .dp-modal .dp-chip{min-height:44px}
 .dp-modal .m-f .btn{flex:1 1 calc(50% - 10px)!important;width:auto;min-height:46px;justify-content:center}
 .dp-modal .m-f .btn:first-child{flex-basis:100%!important}
 .dp-modal .dp-l{display:none}
 .dp-modal .dp-s{display:inline}
 .dl-share{padding:14px}
 .dl-share-b{width:100%}
 .dl-share-b .btn{flex:1 1 0;min-height:44px;justify-content:center}
}`;
  document.head.appendChild(st);
})();
