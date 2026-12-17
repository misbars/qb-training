/* عامل خدمة منصة دال: شرطٌ لتثبيت المنصة تطبيقًا على أندرويد (فكرة #1 من الدفعة الأولى).
   لا يخزّن شيئًا ولا يغيّر طريقة التحميل: كل طلبٍ يمرّ إلى الشبكة كما هو. ووحدها
   فتحُ الصفحة إذا انقطعت الشبكة تُجاب برسالةٍ بالعربي بدل صفحة خطأ المتصفح. */
const OFFLINE = `<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="theme-color" content="#F6F3EE"><title>منصة دال</title><style>
body{margin:0;min-height:100vh;display:grid;place-items:center;background:#F6F3EE;color:#072C49;font-family:Huwiya,system-ui,sans-serif;text-align:center;padding:24px;box-sizing:border-box}
svg{display:block;margin:0 auto 18px}h1{font-size:24px;margin:0 0 10px}p{color:#47596A;line-height:1.9;margin:0 0 22px;font-size:16px}
button{font:inherit;font-weight:700;font-size:16px;border:0;border-radius:14px;background:#007497;color:#fff;padding:13px 28px;min-height:48px;cursor:pointer}
</style></head><body><main><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 184 186" width="64" height="65" aria-hidden="true"><path fill="#072C49" d="M39.5,1.0 H87 V44.0 H39.5 A21.5,21.5 0 0 1 39.5,1.0 Z"/><path fill="#072C49" d="M22.5,141.0 H87 V184.0 H22.5 A21.5,21.5 0 0 1 22.5,141.0 Z"/><path fill="none" stroke="#072C49" stroke-width="43.0" d="M95.0,22.5 A65.5,65.5 0 0 1 160.5,88.0"/><path fill="none" stroke="#072C49" stroke-width="43.0" d="M160.5,97.0 A65.5,65.5 0 0 1 95.0,162.5"/></svg><h1>ما فيه اتصال بالإنترنت</h1><p>دال تحتاج اتصالًا لتعرض بياناتك. تأكّد من الشبكة ثم جرّب مرة ثانية.</p>
<button onclick="location.reload()">أعد المحاولة</button></main></body></html>`;
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  if (e.request.mode !== 'navigate') return;
  e.respondWith(fetch(e.request).catch(() => new Response(OFFLINE, { headers: { 'Content-Type': 'text/html; charset=utf-8' } })));
});
