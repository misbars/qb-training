/* ================= شاشة الدخول (أُعيد تشكيلها من الصفر 2026-12-10) =================
   ورقةٌ هادئة بعمودٍ واحد: الشعار وهالةُ زخرفة الهوية خلفه، ثم بطاقة الدخول،
   ثم التذييل. لا صورة ولا حركةٌ دائمة: صورة الدرج للواجهة التعريفية وحدها.
   المنطق كما هو في patch.py (login-email وpw-eye وlg-help وto-home)، فالمعرّفات
   lg_form وlg_email وlg_pw وlg_err وlg_btn ثابتة. */
function loginView(){
  if(S.booting)return `<div class="dl-boot" role="status"><img src="/dal.svg?v=2" alt=""><span class="d" aria-hidden="true"><i></i><i></i><i></i></span><span>جارٍ الاتصال بالخادم…</span></div>`;
  const trainer=S.portal==='trainer';
  const eyeOff='<svg class="i eye-off" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 3l18 18"/><path d="M10.6 5.2A9.6 9.6 0 0 1 12 5c5 0 9 4.5 10 7-.4 1-1.5 2.6-3.1 4M6.1 6.3C4 7.8 2.4 9.9 2 12c1 2.5 5 7 10 7 1.7 0 3.2-.5 4.5-1.2"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/></svg>';
  return `<div class="dl-login">
 <span class="dl-lg-band" aria-hidden="true"></span>
 <button class="dl-lg-back" data-act="to-home"><svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14"/><path d="m13 6 6 6-6 6"/></svg>الرئيسية</button>
 <main class="dl-lg-col">
  <header class="dl-lg-brand">
   <span class="dl-lg-mark"><img src="/dal.svg?v=2" alt="شعار منصة دال"></span>
   <h1>منصة دال</h1>
   <p>تحفيظ بريدة</p>
  </header>

  <form class="dl-lg-card" id="lg_form" novalidate>
   <h2>${trainer?'دخول المدربين':'تسجيل الدخول'}</h2>
   <div class="dl-lg-f"><label for="lg_email">البريد الرسمي</label>
    <input id="lg_email" type="email" dir="ltr" inputmode="email" autocapitalize="none" autocorrect="off" spellcheck="false" enterkeyhint="next" placeholder="name@qb.org.sa" autocomplete="username"></div>
   <div class="dl-lg-f"><label for="lg_pw">كلمة المرور</label>
    <div class="pw-wrap"><input id="lg_pw" type="password" dir="ltr" enterkeyhint="go" autocomplete="current-password"><button type="button" class="pw-eye" data-act="pw-eye" aria-label="إظهار كلمة المرور" aria-pressed="false">${ico('eye')}${eyeOff}</button></div></div>
   <p class="lg-err" id="lg_err" role="alert"></p>
   <button class="dl-lg-go" type="submit" id="lg_btn"><span class="t">تسجيل الدخول</span><svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12H5"/><path d="m11 18-6-6 6-6"/></svg></button>
   <button type="button" class="dl-lg-help" data-act="lg-help">نسيت كلمة المرور؟</button>
   <p class="dl-lg-hint">الموظفون والمدربون يدخلون من هنا بالبريد الرسمي نفسه.</p>
  </form>

  <footer class="dl-lg-foot">
   <b>الجمعية الخيرية لتحفيظ القرآن الكريم ببريدة</b>
   <span>إدارة التطوير والتدريب · جميع الحقوق محفوظة <bdi>${new Date().getFullYear()}</bdi></span>
   <span class="dl-lg-sig">Powered by Abdulrahman Alomar</span>
  </footer>
 </main>
</div>`;
}

/* رابط ‎#trainers أو ‎#login يُفتح في تبويبٍ قائم (يتغيّر الوسم بلا إعادة تحميل):
   الإقلاع وحده كان يقرؤه، فتبقى البوابة على حالها. لا أثر له بعد الدخول. */
window.addEventListener('hashchange',()=>{
  if(S.me||S.booting)return;
  const h=location.hash;
  if(h==='#trainers'){S.portal='trainer';S.gate='login'}
  else if(h==='#login'){S.portal='staff';S.gate='login'}
  else return;
  draw();window.scrollTo({top:0});
});
