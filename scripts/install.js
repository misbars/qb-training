/* ================= دال على شاشتك =================
   من الدفعة الأولى من أفكار «تمثّل» (اعتمدها صاحب المشروع 2026-12-17):
   #1 أيقونة دال على الجوال والكمبيوتر: manifest.webmanifest وعامل الخدمة public/sw.js
      (لا يخزّن شيئًا، يمرّر كل طلب للشبكة، وإن انقطعت عند فتح صفحةٍ أظهر رسالةً بالعربي).
   #2 بطاقة «اجعل دال على شاشتك» في رئيسية الموظف: ثلاث خطوات لكل جهاز، وزرّ تثبيتٍ مباشر
      حيث يسمح المتصفح (كروم وإيدج)، وتختفي إذا فُتحت دال من أيقونتها. ونسخةٌ دائمة في «حسابي».
   #3 الاختصارات في manifest.webmanifest، وتُفتح عبر ‎/go/… في share.js. */

Object.assign(IC, {
  phone: '<rect x="7" y="2" width="10" height="20" rx="2.5"/><path d="M11 18h2"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>',
  addsq: '<rect x="3" y="3" width="18" height="18" rx="4"/><path d="M12 8v8M8 12h8"/>',
  dots: '<circle cx="12" cy="5" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="12" cy="19" r="1.3"/>',
  install: '<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M12 7v6M9.5 10.5 12 13l2.5-2.5M8 20h8"/>'
});

const INST = { evt: null };
const instStandalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const instDevice = () => {
  const u = navigator.userAgent || '';
  if (/iPhone|iPad|iPod/.test(u) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)) return 'iphone';
  return /Android/.test(u) ? 'android' : 'pc';
};
const INST_DEV = [['iphone', 'آيفون'], ['android', 'أندرويد'], ['pc', 'الكمبيوتر']];
const INST_STEPS = {
  iphone: [['افتح دال في متصفح سفاري.', 'globe'], ['اضغط زر المشاركة في شريط سفاري.', 'share'], ['اختر «إضافة إلى الشاشة الرئيسية».', 'addsq']],
  android: [['افتح دال في متصفح كروم.', 'globe'], ['اضغط النقاط الثلاث أعلى الشاشة.', 'dots'], ['اختر «تثبيت التطبيق».', 'install']],
  pc: [['افتح دال في كروم أو إيدج.', 'globe'], ['اضغط زر التثبيت في شريط العنوان.', 'install'], ['اختر «تثبيت»، وتطلع لك نافذة دال.', 'addsq']]
};

/* عامل الخدمة: شرطٌ لتثبيت أندرويد، ولا يغيّر شيئًا في طريقة تحميل المنصة */
if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost'))
  addEventListener('load', () => navigator.serviceWorker.register('/sw.js').catch(() => { }));
addEventListener('beforeinstallprompt', e => { e.preventDefault(); INST.evt = e; if (S.me && $('.dl-inst')) draw() });
addEventListener('appinstalled', () => { INST.evt = null; instSet('done'); if (S.me) { toast('أُضيفت دال لجهازك', 'تلقاها بين تطبيقاتك'); draw() } });

const instKey = () => 'dal.inst.' + (S.me || '');
function instSet(v) { try { localStorage.setItem(instKey(), v) } catch (e) { } }
/* تظهر البطاقة ما لم تُفتح دال من أيقونتها، أو يقل «أضفتها»، أو «ذكّرني لاحقًا» قبل أقل من أسبوع */
function instShow() {
  if (instStandalone()) return false;
  const v = lsGet(instKey());
  if (v === 'done') return false;
  if (v && /^\d+$/.test(v) && Date.now() - +v < 7 * 864e5) return false;
  return true;
}
function instBody(dev) {
  const canNow = INST.evt && dev === instDevice() && dev !== 'iphone';
  return `<div class="dl-inst-dev" role="group" aria-label="جهازك">${INST_DEV.map(([k, l]) => `<button class="dp-chip${k === dev ? ' on' : ''}" data-act="inst-dev" data-k="${k}" aria-pressed="${k === dev}">${l}</button>`).join('')}</div>
<ol class="dl-inst-steps">${INST_STEPS[dev].map(([t, i], n) => `<li><b>${n + 1}</b><span>${t}</span>${ico(i)}</li>`).join('')}</ol>
${canNow ? `<p class="dl-inst-now">${ico('check')}متصفحك يسمح بالإضافة مباشرة: اضغط «أضفها الآن».</p>` : ''}`;
}
function instCard() {
  const dev = S.instDev || instDevice(), canNow = INST.evt && dev === instDevice() && dev !== 'iphone';
  return `<section class="card dl-inst" aria-label="اجعل دال على شاشتك">
<div class="dl-inst-hd"><span class="dl-inst-ico">${ico('phone')}</span><div><h3>اجعل دال على شاشتك</h3><p>أضفها لشاشتك الرئيسية، فتفتح بضغطة مثل أي تطبيق، بدون متصفح ولا شريط عنوان.</p></div></div>
${instBody(dev)}
<div class="dl-inst-f">${canNow ? `<button class="btn" data-act="inst-now">${ico('download')}أضفها الآن</button>` : `<button class="btn" data-act="inst-done">أضفتها</button>`}<button class="btn sec" data-act="inst-later">ذكّرني لاحقًا</button></div>
</section>`;
}
/* في رئيسية الموظف: قبل بطاقة «أكمل من حيث وقفت»، وإلا قبل الأعمدة */
{
  const _instHome = VIEWS.home;
  VIEWS.home = function () {
    const h = _instHome.apply(this, arguments);
    if (S.role !== 'employee' || !instShow()) return h;
    const at = h.indexOf('<button class="eh-next"') >= 0 ? '<button class="eh-next"' : '<div class="emp-cols">';
    return h.includes(at) ? h.replace(at, instCard() + at) : h;
  };
}
/* في «حسابي» دائمًا (إلا داخل التطبيق نفسه): من أخفى البطاقة يجد الطريقة هنا */
{
  const _instProfile = VIEWS.profile;
  VIEWS.profile = function () {
    const h = _instProfile.apply(this, arguments);
    if (instStandalone()) return h;
    return h + `<div class="card pad" style="margin-top:16px"><h3>دال على جهازك</h3>
   <p class="small muted" style="margin:6px 0 10px">أضفها لشاشة جوالك أو كمبيوترك، فتفتح بضغطة مثل أي تطبيق.</p>
   <button class="btn sec dl-inst-p" data-act="inst-how">${ico('phone')} طريقة الإضافة</button></div>`;
  };
}
/* وفي قائمة الحساب لكل الصفات: من ليست له صفة الموظف (مسؤول النظام،
   المدير العام، المدرب) لا يرى رئيسية الموظف ولا «ملفي». يأتي مع بنود
   الحساب بعد «ملفي الشخصي»، لا تحت «الصفة الحالية» فيُظنّ صفة */
{
  const _instUm = umenuHtml;
  umenuHtml = function (u) {
    const h = _instUm.apply(this, arguments);
    if (instStandalone()) return h;
    const it = `<button class="um-i" role="menuitem" data-act="inst-how">${ico('phone')}أضف دال لشاشتك</button>`;
    const at = h.includes('<div class="um-s">') ? '<div class="um-s">' : '<button class="um-i um-out"';
    return h.replace(at, it + at);
  };
}
function instModal() {
  const dev = S.instDev || instDevice();
  mask(`${mHead('اجعل دال على شاشتك', 'ثلاث خطوات، مرة وحدة')}<div class="m-b dl-inst-m" id="inst_b">${instBody(dev)}</div>
<div class="m-f">${INST.evt && dev !== 'iphone' ? `<button class="btn" data-act="inst-now">${ico('download')}أضفها الآن</button>` : ''}<button class="btn sec" data-act="close">تمام</button></div>`, 'dl-inst-modal');
}
Object.assign(ACT, {
  'inst-dev'(t) {
    S.instDev = t.dataset.k;
    if ($('#inst_b')) { instModal(); return }
    /* تُبدَّل البطاقة وحدها، فلا تُعاد حركات الصفحة ولا يقفز التمرير */
    const c = $('.dl-inst'); if (c) c.outerHTML = instCard(); else draw();
  },
  'inst-how'() { if (S.um || S.dd) { S.um = false; S.dd = false; draw() } instModal() },
  async 'inst-now'() {
    const e = INST.evt; if (!e) { toast('اتبع الخطوات الثلاث', 'متصفحك ما يسمح بالإضافة المباشرة'); return }
    e.prompt();
    try { const r = await e.userChoice; if (r && r.outcome === 'accepted') { INST.evt = null; instSet('done'); closeLayer(); draw() } } catch (x) { }
  },
  'inst-done'() { instSet('done'); toast('تمام', 'تلقى طريقة الإضافة في «حسابي» متى ما احتجتها'); draw() },
  'inst-later'() { instSet(String(Date.now())); toast('بنذكّرك بعد أسبوع', 'وتلقى الطريقة في «حسابي» متى ما احتجتها'); draw() }
});

(() => {
  const st = document.createElement('style'); st.textContent = `
.dl-inst{background:#F6F3EE;border:1px solid #ECE6DD;border-radius:20px;padding:22px 24px;margin:0 0 22px;box-shadow:none}
.dl-inst-hd{display:flex;gap:14px;align-items:flex-start;margin-bottom:16px}
.dl-inst-ico{width:46px;height:46px;border-radius:12px;background:#EAF6F9;color:#007497;display:grid;place-items:center;flex:none}
.dl-inst-ico .i{width:22px;height:22px}
.dl-inst h3{font-family:Zunburk,Huwiya;font-weight:900;font-size:20px;color:#072C49;margin:0 0 6px;word-spacing:.05em}
.dl-inst-hd p{color:#47596A;font-size:15px;line-height:1.9;margin:0}
.dl-inst-dev{display:inline-flex;gap:6px;padding:4px;border-radius:99px;background:#fff;border:1px solid #ECE6DD}
.dl-inst-steps{list-style:none;display:grid;grid-template-columns:repeat(3,1fr);gap:12px;margin:16px 0 18px;padding:0}
.dl-inst-steps li{display:flex;gap:12px;align-items:center;background:#fff;border:1px solid #ECE6DD;border-radius:16px;padding:14px 16px;font-size:15px;color:#0E2233;font-weight:500;line-height:1.7}
/* أرقام الخط تجلس أعلى من وسط سطرها بنحو 4px: تُنزَل بحشوةٍ علوية (قيست بالبكسل) */
.dl-inst-steps li b{width:30px;height:30px;box-sizing:border-box;padding-top:7px;border-radius:50%;background:#072C49;color:#fff;display:grid;place-items:center;font-weight:800;font-size:15px;line-height:1;flex:none}
.dl-inst-steps li .i{width:22px;height:22px;color:#007497;flex:none;margin-inline-start:auto}
.dl-inst-now{display:flex;align-items:center;gap:8px;color:#0B3A5E;font-size:14.5px;font-weight:600;margin:-6px 0 14px}
.dl-inst-now .i{width:18px;height:18px;color:#007497}
.dl-inst-f{display:flex;gap:10px;flex-wrap:wrap}
.app .dl-inst-f .btn.sec{background:#fff;color:var(--navy);border:1px solid #E3DCCF}
.dl-inst-m .dl-inst-steps{grid-template-columns:1fr;gap:8px;margin-bottom:6px}
@media (max-width:600px){
 .dl-inst{padding:18px;border-radius:18px}
 .dl-inst-dev{display:flex;width:100%}
 .dl-inst-dev .dp-chip{flex:1;min-height:44px}
 .dl-inst-steps{grid-template-columns:1fr;gap:8px;margin:14px 0 16px}
 .dl-inst-steps li{padding:11px 14px}
 .dl-inst-f .btn{flex:1 1 0;min-height:46px;justify-content:center}
}`;
  document.head.appendChild(st);
})();
