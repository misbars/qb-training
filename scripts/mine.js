/* ================= منجم الأفكار ================= */
// فكرة مسؤول الجمعية: مكانٌ يدخله الموظف فيجد نفسه في منجمٍ حقيقي —
// صخرٌ وطبقات، وعوارض خشب، ومصباحٌ معلّق، وأفكار الزملاء عروقُ ذهبٍ
// محفورة في الجدار. وكلّما كثرت الأفكار امتدّ المنجم أعمق.
// والبوّابة فحصُ عبثٍ لا حكمَ فكرة: لا يُردّ نصٌّ كتبه صاحبه بصدق.

const MINE_MIN = 15;
function mineJunk(t) {
  const s = String(t || '').trim();
  if (s.length < MINE_MIN) return `اكتب فكرتك بجملة — ${MINE_MIN} حرفًا على الأقل.`;
  if (!/\s/.test(s)) return 'اكتبها بجملة لا بكلمة واحدة.';
  if (/(.)\1{4,}/.test(s)) return 'يبدو أن فيها حرفًا مكرّرًا. أعد كتابتها.';
  if (new Set(s.replace(/\s/g, '')).size < 5) return 'النص غير مفهوم. اكتب فكرتك بكلماتك.';
  if (s.split(/\s+/).filter(w => w.length > 1).length < 3) return 'اكتبها بثلاث كلمات فأكثر.';
  return null;
}

/* ثلاثة أقسام. وما كُتب قبلها كان «أفكارًا استفدتها في مسيرتك» —
   أي تجارب — فيُحسب فيها. والرد على الأسئلة يبقى لإدارة التدريب. */
const MINE_SECS = [
  ['q', 'الأسئلة', 'ما الذي تسأل عنه في عملك ويعرفه زميلٌ سبقك؟'],
  ['sug', 'المقترحات', 'ما الذي تقترح تحسينه في عمل الجمعية أو التدريب؟'],
  ['exp', 'التجارب', 'ما الذي تعلّمته في عملك ويستحقّ أن يعرفه زملاؤك؟']
];
const mineSecOf = c => MINE_SECS.some(x => x[0] === c.sec) ? c.sec : 'exp';
const mineSec = () => MINE_SECS.some(x => x[0] === S._mnSec) ? S._mnSec : 'exp';

const mineIdeas = () => (typeof threadFor === 'function' ? threadFor('general', 'box') : [])
  .filter(c => !c.kind || c.kind === 'idea' || c.kind === 'comment')
  .sort((a, b) => String(b.at).localeCompare(String(a.at)));

/* ثلاث عناقيد خام مرسومة، يُختار واحدها بمعرّف الفكرة فيثبت شكلها */
const MINE_ORE = [
  '<polygon points="22,2 34,9 31,24 17,29 6,19 9,6"/><polygon points="34,18 44,24 40,36 29,33" opacity=".85"/><polygon points="10,28 20,31 17,41 7,38" opacity=".7"/>',
  '<polygon points="26,3 40,12 36,27 22,32 10,22 14,8"/><polygon points="6,12 15,8 17,19 7,22" opacity=".8"/><polygon points="30,30 41,33 37,43 27,40" opacity=".65"/>',
  '<polygon points="18,4 32,6 38,18 30,30 16,28 8,16"/><polygon points="36,8 45,14 41,23 34,20" opacity=".75"/><polygon points="12,30 23,33 20,42 11,39" opacity=".7"/>'
];

function mineSeed(id) { return [...String(id)].reduce((a, c) => a + c.charCodeAt(0), 0) }

function mineVein(c, i) {
  const seed = mineSeed(c.id), side = i % 2 ? 'r' : 'l';
  const lit = (c.replies || []).length > 0;
  const who = typeof authorLabel === 'function' ? authorLabel(c, S.role) : '';
  return `<article class="mn-v mn-${side}${lit ? ' mn-lit' : ''}" style="--tilt:${((seed % 7) - 3) * .5}deg;--d:${Math.min(i, 10) * 80}ms">
   <span class="mn-ore" aria-hidden="true"><svg viewBox="0 0 50 46">${MINE_ORE[seed % 3]}</svg></span>
   <span class="mn-seam" aria-hidden="true"></span>
   <div class="mn-card"><p>${esc(String(c.text || ''))}</p>
    <div class="mn-by"><b>${esc(who)}</b><span>${esc(fmt(String(c.at).slice(0, 10)))}</span>
     ${lit ? '<span class="mn-tag">أبرزتها إدارة التدريب</span>' : ''}</div></div></article>`;
}

VIEWS.ideas = function () {
  const sec = mineSec(), ALL = mineIdeas(), L = ALL.filter(c => mineSecOf(c) === sec), n = L.length, lit = L.filter(c => (c.replies || []).length).length;
  const secN = k => ALL.filter(c => mineSecOf(c) === k).length, cur = MINE_SECS.find(x => x[0] === sec);
  return `<section class="mn">
  <div class="mn-rock" aria-hidden="true"></div>
  <div class="mn-walls" aria-hidden="true"><span class="mn-w mn-wl"></span><span class="mn-w mn-wr"></span></div>
  <div class="mn-beams" aria-hidden="true"></div>
  <span class="mn-post mn-pl" aria-hidden="true"></span><span class="mn-post mn-pr" aria-hidden="true"></span>
  <div class="mn-dust" aria-hidden="true">${Array.from({ length: 14 }, (_, k) =>
    `<i style="--x:${(k * 37) % 96}%;--t:${9 + (k % 6) * 2.5}s;--dl:${k * 1.3}s;--s:${1 + (k % 3)}px"></i>`).join('')}</div>

  <header class="mn-head">
   <span class="mn-lamp" aria-hidden="true"><i></i></span>
   <h1>منجم الأفكار</h1>
   <p>دوّن أفكارك وملاحظاتك ومقترحاتك المهنية والعلمية التي استفدتها في مسيرتك، حتى يتسنّى للزملاء توثيق هذه المعرفة.</p>
   <div class="mn-stats"><span><b class="num">${num(n)}</b> ${n === 1 ? 'عِرق' : n === 2 ? 'عِرقان' : 'عروق'}</span>${lit ? `<span class="mn-s-lit"><b class="num">${num(lit)}</b> مضيئة</span>` : ''}<span>عمق <b class="num">${num(Math.max(1, n * 3))}</b> م</span></div>
  </header>

  <div class="mn-sign mn-secs" role="tablist" aria-label="أقسام المنجم">${MINE_SECS.map(([k, l]) =>
    `<button type="button" role="tab" aria-selected="${k === sec}" class="${k === sec ? 'on' : ''}" data-act="mn-sec" data-v="${k}">${l} <span class="num">${num(secN(k))}</span></button>`).join('')}</div>

  <div class="mn-dig">
   <div class="mn-dig-h"><span class="mn-pick" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M3 21 12 12"/><path d="M4 9c4-5 12-5 16 0-5-2-11-2-16 0z"/><path d="M11 11l2 2"/></svg></span>احفر في «${cur[1]}»</div>
   <textarea class="inp" id="mn_t" rows="3" maxlength="1500" aria-label="${esc('احفر في ' + cur[1])}" placeholder="${esc(cur[2])}"></textarea>
   <div class="row between wrap" style="gap:10px;margin-top:12px">
    <div class="mn-sign" role="radiogroup" aria-label="التوقيع">
     <button type="button" class="${S._mnAnon ? '' : 'on'}" data-act="mn-sign" data-v="1">باسمي</button>
     <button type="button" class="${S._mnAnon ? 'on' : ''}" data-act="mn-sign" data-v="0">بدون اسم</button></div>
    <button class="btn mn-go" data-act="mine-send">أودِعها المنجم</button></div>
  </div>

  <div class="mn-shaft">
   ${n ? L.map(mineVein).join('') : `<div class="mn-empty">
     <b>${ALL.length ? `«${cur[1]}» ما زالت صخرًا` : 'المنجم ما زال صخرًا'}</b>
     <span>أول ما يُكتب هنا يصير أول عِرقٍ فيه، ويراه من يأتي بعدك.</span></div>`}
  </div>
  <div class="mn-bottom" aria-hidden="true"></div>
  <div class="mn-floor">${n ? 'القاع — إلى الآن' : ''}</div>
 </section>`;
};

Object.assign(ACT, {
  'mn-sec'(t) {
    const keep = fieldVal('mn_t');
    S._mnSec = t.dataset.v; draw();
    const el = $('#mn_t'); if (el && keep) el.value = keep;
  },
  'mn-sign'(t) {
    S._mnAnon = t.dataset.v === '0';
    document.querySelectorAll('.mn-dig .mn-sign button').forEach(b => b.classList.toggle('on', b.dataset.v === t.dataset.v));
  },
  'mine-send'() {
    const t = fieldVal('mn_t'), bad = mineJunk(t);
    if (bad) { toast('ما انحفرت بعد', bad); const el = $('#mn_t'); if (el) el.focus(); return }
    const r = addComment(S.me, 'general', 'box', t, !!S._mnAnon, 'idea', { sec: mineSec() });
    if (!r.ok) { toast('تعذّر الإيداع', r.msg); return }
    toast('انحفرت فكرتك', S._mnAnon ? 'بدون اسم' : 'باسمك');
    S._mnAnon = false; draw();
    setTimeout(() => { const el = document.querySelector('.mn-v'); if (!el) return;
      el.classList.add('mn-born'); el.scrollIntoView({ block: 'center', behavior: 'smooth' }) }, 60);
  }
});

(() => {
  const st = document.createElement('style'); st.textContent = `
.mn{position:relative;margin:-18px -16px 0;padding:0 16px 0;color:#E9EFF3;overflow:hidden;isolation:isolate;
 background:#06121C}
/* الصخر: طبقاتٌ داكنة وحبيبات، ثم عتمةٌ تزداد بالعمق */
.mn-rock{position:absolute;inset:0;z-index:-3;
 background:
  radial-gradient(90% 38% at 50% 0%, rgba(222,164,112,.20), transparent 62%),
  repeating-linear-gradient(176deg, rgba(255,255,255,.028) 0 2px, transparent 2px 9px),
  repeating-linear-gradient(2deg, rgba(0,0,0,.26) 0 58px, rgba(255,255,255,.012) 58px 119px, transparent 119px 214px),
  radial-gradient(44% 12% at 66% 8%, rgba(0,0,0,.4), transparent 70%),
  radial-gradient(38% 10% at 24% 44%, rgba(0,0,0,.38), transparent 70%),
  radial-gradient(42% 11% at 72% 78%, rgba(0,0,0,.36), transparent 70%),
  radial-gradient(70% 22% at 18% 16%, rgba(146,110,78,.34), transparent 70%),
  radial-gradient(60% 18% at 82% 38%, rgba(128,96,68,.30), transparent 72%),
  radial-gradient(80% 26% at 30% 66%, rgba(112,84,60,.26), transparent 74%),
  radial-gradient(50% 14% at 60% 54%, rgba(150,112,76,.18), transparent 72%),
  linear-gradient(#0B1E2C 0%, #0A1824 34%, #07121C 64%, #040C14 100%)}
.mn-rock:after{content:"";position:absolute;inset:0;opacity:.5;mix-blend-mode:overlay;
 background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='180' height='180'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='3'/%3E%3C/filter%3E%3Crect width='180' height='180' filter='url(%23n)' opacity='.5'/%3E%3C/svg%3E")}
/* جدارا النفق: حافّتان مسنّنتان يتوسّطهما الممرّ المضاء */
.mn-walls{position:absolute;inset:0;z-index:-2;pointer-events:none}
.mn-w{position:absolute;inset-block:0;width:26%;
 background:linear-gradient(90deg, rgba(0,0,0,.52), rgba(0,0,0,.05));
 box-shadow:0 0 50px 18px rgba(0,0,0,.4) inset}
.mn-wl{left:0;clip-path:polygon(0 0,86% 0,78% 5%,92% 11%,74% 17%,88% 24%,72% 31%,90% 38%,76% 45%,88% 52%,70% 59%,86% 66%,74% 73%,90% 80%,76% 87%,88% 94%,72% 100%,0 100%)}
.mn-wr{right:0;clip-path:polygon(100% 0,14% 0,22% 5%,8% 11%,26% 17%,12% 24%,28% 31%,10% 38%,24% 45%,12% 52%,30% 59%,14% 66%,26% 73%,10% 80%,24% 87%,12% 94%,28% 100%,100% 100%)}
/* تدعيم النفق: قائمان مستمرّان ينزلان مع العمق، وعوارض تصل بينهما */
.mn-beams{position:absolute;inset-block:0;left:7%;right:7%;z-index:-1;pointer-events:none;
 background:
  repeating-linear-gradient(180deg,
   transparent 0 282px,
   #B5824F 282px 286px,
   #8A5C36 286px 293px,
   #5B3A20 293px 300px,
   #33200F 300px 305px,
   transparent 305px 330px);
 filter:drop-shadow(0 4px 7px rgba(0,0,0,.55))}
.mn-post{position:absolute;inset-block:0;width:19px;z-index:-1;pointer-events:none;
 background:linear-gradient(90deg,#9B6C42,#64432770 10%,#5C3C23 45%,#35200F);
 box-shadow:0 0 26px 6px rgba(0,0,0,.55), inset 0 0 0 1px rgba(255,214,170,.1)}
.mn-post:after{content:"";position:absolute;inset:0;opacity:.5;
 background:repeating-linear-gradient(180deg, transparent 0 46px, rgba(0,0,0,.4) 46px 49px, transparent 49px 96px)}
.mn-pl{left:calc(7% - 19px)}
.mn-pr{right:calc(7% - 19px)}
/* غبار معلّق */
.mn-dust{position:absolute;inset:0;z-index:0;pointer-events:none;overflow:hidden}
.mn-dust i{position:absolute;top:-10px;inset-inline-start:var(--x);width:var(--s);height:var(--s);border-radius:50%;
 background:rgba(255,222,180,.5);animation:mnFall var(--t) linear var(--dl) infinite}
@keyframes mnFall{to{transform:translateY(110vh) translateX(18px);opacity:0}}

.mn-head:before{content:"";position:absolute;top:30px;inset-inline-start:50%;width:460px;height:420px;margin-inline-start:-230px;
 z-index:-1;pointer-events:none;background:radial-gradient(60% 52% at 50% 0%, rgba(255,198,126,.17), transparent 72%);
 clip-path:polygon(44% 0,56% 0,100% 100%,0 100%)}
.mn-head{position:relative;z-index:1;padding:66px 4px 0;text-align:center;max-width:620px;margin-inline:auto}
.mn-lamp{position:absolute;top:0;inset-inline-start:50%;margin-inline-start:-11px;width:22px;height:46px}
.mn-lamp:before{content:"";position:absolute;top:0;inset-inline-start:10px;width:2px;height:16px;background:#6E5742}
.mn-lamp i{position:absolute;top:14px;width:22px;height:26px;border-radius:5px 5px 8px 8px;
 background:linear-gradient(#C9A06E,#7A5433);box-shadow:0 0 30px 14px rgba(255,196,120,.3)}
.mn-lamp i:after{content:"";position:absolute;inset:4px 4px 6px;border-radius:3px;background:#FFD9A8;
 box-shadow:0 0 16px 6px rgba(255,205,140,.8);animation:mnFlick 4.5s ease-in-out infinite}
@keyframes mnFlick{0%,100%{opacity:.82}40%{opacity:1}72%{opacity:.75}}
.mn-head h1{font-family:var(--display);font-size:31px;color:#fff;margin-bottom:8px;text-shadow:0 2px 18px rgba(255,190,120,.25)}
.mn-head p{font-size:13.5px;line-height:1.95;color:#A6BECF}
.mn-stats{display:flex;gap:8px;justify-content:center;flex-wrap:wrap;margin-top:14px}
.mn-stats span{background:rgba(10,24,36,.7);border:1px solid rgba(222,164,112,.26);border-radius:999px;padding:5px 14px;font-size:12.5px;color:#CFE0EA}
.mn-stats b{color:#DEA470}
.mn-s-lit{border-color:rgba(255,205,140,.5)!important;box-shadow:0 0 14px rgba(255,190,120,.18)}

.mn-dig{position:relative;z-index:1;max-width:620px;margin:24px auto 10px;
 background:linear-gradient(170deg,rgba(18,38,54,.92),rgba(8,20,30,.92));
 border:1px solid rgba(222,164,112,.28);border-radius:16px;padding:16px;
 box-shadow:0 14px 40px rgba(0,0,0,.45)}
.mn-dig-h{display:flex;align-items:center;gap:8px;font-size:14px;font-weight:700;color:#F0C79B;margin-bottom:10px}
.mn-pick svg{width:19px;height:19px;fill:none;stroke:#DEA470;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round;display:block}
/* خانة الكتابة داكنة بنصٍّ فاتح في كل حالاتها (#3). .app قبلها لأن «.app .inp» و«.app .inp:focus»
   في design.css كانا يغلبانها فتصير بيجًا ثم بيضاء والنص أبيض لا يُقرأ */
.app .mn-dig .inp{background:rgba(3,12,20,.75);border-color:rgba(157,218,229,.22);color:#EAF3F7;caret-color:#F0C79B}
.app .mn-dig .inp:focus{background:rgba(3,12,20,.9);border-color:rgba(222,164,112,.75);box-shadow:0 0 0 4px rgba(222,164,112,.14)}
.app .mn-dig .inp::placeholder{color:#93A9B9;opacity:1}
.mn-sign{display:flex;background:rgba(3,12,20,.7);border:1px solid rgba(157,218,229,.18);border-radius:11px;padding:3px}
.mn-sign button{padding:7px 15px;border-radius:9px;font-size:13px;color:#9FB8C8;font-weight:700}
.mn-sign button.on{background:rgba(222,164,112,.9);color:#2A1A0C}
.mn-secs{position:relative;z-index:1;max-width:620px;margin:22px auto 0;justify-content:center}
.mn-secs button{flex:1}
.mn-secs .num{opacity:.7;font-size:12px}
.mn-go{background:#DEA470;color:#241607;font-weight:700}
.mn-go:hover{background:#E9B687}

.mn-shaft{position:relative;z-index:1;max-width:820px;margin:30px auto 0;padding-bottom:20px}
.mn-v{position:relative;width:calc(50% - 44px);margin-bottom:26px;opacity:0;transform:translateY(14px);
 animation:mnRise .6s var(--d,0ms) both}
.mn-l{margin-inline-end:auto}
.mn-r{margin-inline-start:auto}
@keyframes mnRise{to{opacity:1;transform:none}}
.mn-card{background:linear-gradient(165deg,rgba(14,32,46,.93),rgba(7,18,28,.93));
 border:1px solid rgba(157,218,229,.14);border-radius:14px;padding:13px 15px;transform:rotate(var(--tilt,0deg));
 box-shadow:0 10px 26px rgba(0,0,0,.42)}
.mn-card p{font-size:13.5px;line-height:1.95;color:#E9EFF3;margin:0}
.mn-by{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin-top:9px;font-size:13px;color:#93A9B9}
.mn-by b{color:#CFE0EA;font-weight:700}
.mn-tag{background:rgba(222,164,112,.18);color:#F0C79B;border-radius:999px;padding:2px 9px}
.mn-ore{position:absolute;top:8px;width:54px;height:49px;filter:drop-shadow(0 0 9px rgba(222,164,112,.45))}
.mn-ore svg{width:100%;height:100%;fill:#C88A55}
.mn-ore svg polygon:first-child{fill:#DEA470}
.mn-l .mn-ore{inset-inline-end:-64px}
.mn-r .mn-ore{inset-inline-start:-64px}
.mn-seam{position:absolute;top:28px;width:34px;height:2px;background:linear-gradient(90deg,rgba(222,164,112,.75),transparent)}
.mn-l .mn-seam{inset-inline-end:-22px}
.mn-r .mn-seam{inset-inline-start:-22px;background:linear-gradient(270deg,rgba(222,164,112,.75),transparent)}
.mn-lit .mn-ore{filter:drop-shadow(0 0 16px rgba(255,205,140,.8))}
.mn-lit .mn-ore svg{fill:#E9B687}
.mn-lit .mn-ore svg polygon:first-child{fill:#FFD9A8}
.mn-lit .mn-card{border-color:rgba(222,164,112,.5);background:linear-gradient(165deg,rgba(48,32,18,.92),rgba(16,26,34,.92))}
.mn-born .mn-card{animation:mnStrike 1.1s ease-out}
@keyframes mnStrike{0%{box-shadow:0 0 0 0 rgba(255,214,160,.7)}100%{box-shadow:0 0 0 30px rgba(255,214,160,0)}}
.mn-empty{position:relative;z-index:1;text-align:center;padding:40px 16px;max-width:420px;margin-inline:auto}
.mn-empty b{display:block;color:#CFE0EA;font-size:16px;margin-bottom:6px}
.mn-empty span{font-size:13px;color:#88A3B5;line-height:1.9}
/* قاعٌ لم يُحفر بعد */
.mn-bottom{position:relative;z-index:1;height:120px;margin:0 -16px -1px;
 background:linear-gradient(#040C14,#0A1A26);
 clip-path:polygon(0 38%,7% 22%,15% 40%,24% 18%,33% 36%,42% 20%,51% 38%,60% 22%,69% 40%,78% 20%,87% 36%,95% 22%,100% 38%,100% 100%,0 100%)}
.mn-floor{position:relative;z-index:1;text-align:center;font-size:13px;color:#7F98AA;background:#0A1A26;margin:0 -16px;padding:0 0 22px}
@media(max-width:760px){
 .mn-shaft{max-width:none;margin-top:26px}
 .mn-v{width:auto;margin-inline-start:62px!important;margin-inline-end:0!important}
 .mn-l .mn-ore,.mn-r .mn-ore{inset-inline-start:-62px;inset-inline-end:auto}
 .mn-l .mn-seam,.mn-r .mn-seam{inset-inline-start:-24px;inset-inline-end:auto;background:linear-gradient(270deg,rgba(222,164,112,.75),transparent)}
 .mn-head h1{font-size:26px}
 .mn-w{width:17%}
 .mn-beams{left:3%;right:3%}
 .mn-pl{left:calc(3% - 14px)}.mn-pr{right:calc(3% - 14px)}.mn-post{width:14px}
}
@media(prefers-reduced-motion:reduce){.mn-v,.mn-lamp i:after,.mn-dust i,.mn-born .mn-card{animation:none;opacity:1;transform:none}}
`; document.head.appendChild(st)
})();

/* بندٌ ظاهر في القائمة الجانبية، بلونٍ ذهبيّ يميّزه */
NAV.employee.splice(3, 0, ['ideas', 'منجم الأفكار', 'spark']);
EMP_GROUP_OF.ideas = 'ideas';
EMP_GROUPS.account.subs = EMP_GROUPS.account.subs.filter(s => s[0] !== 'ideas');
(() => {
  const st = document.createElement('style'); st.textContent = `
.nav button[data-v="ideas"],.emp-tabs button[data-v="ideas"]{color:#F0C79B}
.nav button[data-v="ideas"] svg{stroke:#DEA470}
.nav button[data-v="ideas"]:not(.on){background:linear-gradient(90deg,rgba(222,164,112,.14),transparent)}
.nav button[data-v="ideas"].on{background:rgba(222,164,112,.2);color:#FFE3C4}
.nav button[data-v="ideas"].on:before{background:#DEA470!important}
`; document.head.appendChild(st)
})();

/* شريط الجوال ضيّق، وخمسة بنود فيه بأسماء طويلة تتكسّر — فالاسم هناك «المنجم» */
const _empTabsMine = empTabsHtml;
empTabsHtml = function () {
  const save = NAV.employee;
  NAV.employee = save.map(x => x[0] === 'ideas' ? ['ideas', 'المنجم', x[2]] : x);
  try { return _empTabsMine.apply(this, arguments) } finally { NAV.employee = save }
};
