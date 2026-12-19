/* ================= بطاقة إنجازي (فكرة «تمثّل» #9) =================
   صورةٌ جاهزة للنشر لكل إنجاز: دورةٌ حضورية أو مسجّلة لها شهادة، أو مسارٌ أتمّه
   صاحبه وأرسل بطاقة إتمامه. تُبنى على posterModal وdpPoster في share.js ولا تكرّرهما.
   - الأرقام من حسابات «سجلي» نفسها: ساعات الإنجاز كما في سطره، وhoursOf للعام.
   - رابط التحقق يُطلب من الخادم (‎/api/cert/link) قبل فتح النافذة، كما في certQr.
   - العنوان والاسم الطويلان يُصغَّر خطهما درجةً درجة حتى يتّسعا، بلا قصٍّ بنقاط. */

const BD_OK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 12.5l4 4 8-9"/></svg>';

/* إنجازات الموظف التي لها بطاقة: الشهادات المعتمدة، والمسارات المُتمّة */
const bdCerts = uid => DB.completions.filter(c => c.userId === uid && inc(c) && !c.pending && c.cert);
const bdTracks = uid => (DB.trackprog || []).filter(p => p.userId === uid && p.final && p.final.at && inc(p) && typeof trackById === 'function' && trackById(p.track));

function bdBtn(id, kind) {
  return `<button class="btn ghost sm bd-btn" data-act="bd-open" data-id="${esc(id)}"${kind ? ` data-k="${kind}"` : ''}>${ico('image')}بطاقة إنجازي</button>`;
}

/* صفوف المسارات المُتمّة في «الإنجازات والشهادات»، بأسلوب صفوف الشهادات نفسه */
function bdTrackRows(uid) {
  return bdTracks(uid).sort((a, b) => b.final.at.localeCompare(a.final.at)).map(p => {
    const t = trackById(p.track), d = p.final.at.slice(0, 10);
    return `<div class="tl-i"><div><b style="color:var(--navy);font-weight:600;font-size:16px">${esc(t.title)}</b>
     <div class="small muted">${fmt(d)} · ${p.final.hours ? arCount(p.final.hours, ['ساعة واحدة معتمدة', 'ساعتان معتمدتان', 'ساعات معتمدة', 'ساعة معتمدة'], num) : axN((t.axes || []).length)} · مسار تدريبي</div></div>
     <div class="cert" style="margin-top:10px"><span class="seal">${ico('flag')}</span><div style="flex:1"><b style="color:var(--navy);font-weight:600">إتمام المسار</b><div class="small muted">أرسلت بطاقة إتمامه لرئيسك وإدارة التدريب</div></div>
     <div class="bd-acts">${bdBtn(p.id, 't')}</div></div></div>`;
  }).join('');
}

/* ما يُرسم في البطاقة لإنجازٍ واحد */
function bdData(id, kind) {
  const u = ME(); if (!u) return null;
  const year = TODAY().slice(0, 4), yh = hoursOf(u.id, year + '-01-01');
  if (kind === 't') {
    const p = bdTracks(u.id).find(x => x.id === id); if (!p) return null;
    const t = trackById(p.track);
    return { title: t.title, what: 'مسار', date: p.final.at.slice(0, 10), hours: +p.final.hours || 0, axes: (t.axes || []).length, yh, year, cert: '', audit: ['trackprog', p.id, t.title] };
  }
  const x = bdCerts(u.id).find(c => c.id === id); if (!x) return null;
  const title = titleOf(x.kind, x.refId);
  return { title, what: 'دورة', date: x.date, hours: +x.hours || 0, yh, year, cert: x.cert, audit: ['completion', x.id, title] };
}

function bdRender(d, st) {
  const u = ME(), tall = st.shape === 'tall';
  const nums = `<div class="bd-nums"><div>${d.what === 'مسار' && !d.hours ? `<b class="dp-big num">${d.axes}</b><span>محاور المسار</span>` : `<b class="dp-big num">${num(d.hours)}</b><span>${d.what === 'مسار' ? 'ساعات المسار' : 'ساعات الدورة'}</span>`}</div><i></i><div><b class="dp-big num">${num(d.yh)}</b><span>ساعاتي في ${esc(d.year)}</span></div></div>`;
  return dpPoster({
    paper: st.tone !== 'dark', tall,
    kick: `<span class="bd-ok">${BD_OK}</span>إنجاز جديد`,
    title: esc(d.title),
    who: `<span class="bd-who">${d.what === 'مسار' ? 'أتمّه' : 'أتمّها'} <b>${esc(shortName(u.name))}</b></span><span class="bd-dot">·</span><span class="bd-d">${esc(fmt(d.date))}</span>`,
    mid: nums,
    foot: d.cert ? `شهادة موثّقة في منصة دال · <bdi class="num">${esc(d.cert)}</bdi>` : 'إنجاز مسجّل في منصة دال'
  }).replace('class="dp-poster', 'class="dp-poster bd-poster');
}

/* يُصغَّر العنوان ثم سطر الاسم حتى يتّسع الوسط، ولا يُقصّ شيء */
function bdFit() {
  const p = document.querySelector('#dp_stage .bd-poster'); if (!p) return;
  const mid = p.querySelector('.dp-mid'), h = p.querySelector('h4'), who = p.querySelector('.dp-who');
  if (!mid || !h) return;
  const tall = p.classList.contains('tall');
  let hs = tall ? 34 : 28, ws = 14;
  const lines = () => Math.round(h.scrollHeight / (hs * 1.35));
  h.style.fontSize = hs + 'px'; if (who) who.style.fontSize = ws + 'px';
  // العنوان لا يتجاوز ثلاثة أسطر (أربعة في الطولي)، والوسط كله داخل حدوده
  for (let i = 0; i < 30 && hs > 15 && (lines() > (tall ? 4 : 3) || mid.scrollHeight > mid.clientHeight + 1); i++) { hs--; h.style.fontSize = hs + 'px' }
  for (let i = 0; i < 6 && who && ws > 11 && (who.scrollWidth > who.clientWidth + 1 || mid.scrollHeight > mid.clientHeight + 1); i++) { ws--; who.style.fontSize = ws + 'px' }
}
{
  const _bdAfter = dpAfter;
  dpAfter = async function () {
    bdFit();
    const r = _bdAfter.apply(this, arguments);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { bdFit(); dpFit() });
    return r;
  };
}

async function bdOpen(id, kind) {
  const d = bdData(id, kind); if (!d) { toast('ما لقينا هذا الإنجاز'); return }
  let url = '';
  if (d.cert) {
    try { const r = await fetch('/api/cert/link?id=' + encodeURIComponent(id)); const j = await r.json(); if (j && j.url) url = j.url } catch (e) { }
  }
  posterModal({
    title: 'بطاقة إنجازي', sub: d.title,
    chips: [{ k: 'tone', items: [['light', 'فاتح'], ['dark', 'داكن']] }, { k: 'shape', items: [['sq', 'مربّع'], ['tall', 'طولي للحالة']] }],
    st: { tone: 'light', shape: 'sq' },
    render: st => bdRender(d, st),
    text: () => `أتممت ${d.what === 'مسار' ? '' : 'دورة '}«${d.title}» في منصة دال${url ? '\n' + url : ''}`,
    file: 'dal-badge-' + (d.cert || id),
    audit: d.audit
  });
}

Object.assign(ACT, {
  'bd-open'(t) { closeLayer(); bdOpen(t.dataset.id, t.dataset.k || '') }
});

(() => {
  const st = document.createElement('style'); st.textContent = `
.bd-acts{display:flex;gap:8px;flex-wrap:wrap;justify-content:flex-end}
.bd-btn .i{width:16px;height:16px}
.bd-poster .dp-kick{display:flex;align-items:center;gap:8px}
.bd-ok{width:22px;height:22px;border-radius:50%;background:#DEA470;display:inline-flex;align-items:center;justify-content:center;flex:none}
.bd-ok svg{width:14px;height:14px;fill:none;stroke:#072C49;stroke-width:3;stroke-linecap:round;stroke-linejoin:round}
.bd-poster .dp-who{display:flex;flex-wrap:nowrap;align-items:baseline;gap:6px;white-space:nowrap;overflow:hidden;margin-top:12px}
.bd-poster .dp-who b{font-weight:800;color:inherit}
.bd-poster .bd-d{direction:rtl}
.bd-nums{display:flex;align-items:stretch;gap:20px;margin-top:22px}
.bd-nums>div{display:flex;flex-direction:column;gap:6px;min-width:0}
.bd-nums>i{width:1px;background:rgba(255,255,255,.22);flex:none}
.bd-poster.paper .bd-nums>i{background:#E3DCCF}
.bd-nums .dp-big{font-size:46px}
.bd-poster.paper .bd-nums .dp-big{color:#B9773F}
.bd-nums span{font-size:13px;font-weight:700;color:#9DDAE5;white-space:nowrap}
.bd-poster.paper .bd-nums span{color:#47596A}
.bd-poster.tall .bd-nums{margin-top:34px}
.bd-poster.tall .bd-nums .dp-big{font-size:60px}
.bd-poster.tall .bd-nums span{font-size:15px}
.bd-poster .dp-foot>span{white-space:nowrap}
/* بطاقة الشهادة متدرّجةٌ إلى لون الأزرار الورقي، فتضيع حوافّها: أبيض بحدٍّ رفيع */
.app .tl-i .cert .btn.ghost{background:#fff;border:1px solid #E3DCCF}
.app .tl-i .cert .btn.ghost:hover{background:var(--sand)}
@media (max-width:600px){
 .app .tl-i .cert .btn.sm,.app .tl-i .row .btn.sm{min-height:44px}
 .tl-i .cert{flex-wrap:wrap}
 .tl-i .cert .bd-acts{width:100%;justify-content:stretch}
 .tl-i .cert .bd-acts .btn{flex:1 1 0;justify-content:center}
 /* نافذة النجاح: أربعة أزرار لا تتّسع سطرًا واحدًا، فتلتفّ على سطرين */
 .mask .m-f:has(>.bd-btn){flex-wrap:wrap;gap:8px}
 .mask .m-f:has(>.bd-btn)>.btn{flex:1 1 calc(50% - 8px);justify-content:center;margin:0}
}`;
  document.head.appendChild(st);
})();
