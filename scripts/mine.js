/* ================= منجم الأفكار ================= */
// فكرة مسؤول الجمعية: مكانٌ يدخله الموظف فيجد نفسه في منجمٍ حقيقي،
// وأفكار الزملاء عروقُ ذهبٍ محفورة في الصخر. وكلّما كثرت امتدّ المنجم
// أعمق. والبوّابة فحصٌ آليّ للعبث فقط — لا حكمَ على فكرةٍ كتبها صاحبها.

const MINE_MIN = 15;
/* عبثٌ لا رأي: حروفٌ مكرّرة، أو كلمةٌ واحدة، أو لوحةُ مفاتيح مضروبة */
function mineJunk(t) {
  const s = String(t || '').trim();
  if (s.length < MINE_MIN) return `اكتب فكرتك بجملة — ${MINE_MIN} حرفًا على الأقل.`;
  if (!/\s/.test(s)) return 'اكتبها بجملة لا بكلمة واحدة.';
  if (/(.)\1{4,}/.test(s)) return 'يبدو أن فيها حرفًا مكرّرًا. أعد كتابتها.';
  if (new Set(s.replace(/\s/g, '')).size < 5) return 'النص غير مفهوم. اكتب فكرتك بكلماتك.';
  if (s.split(/\s+/).filter(w => w.length > 1).length < 3) return 'اكتبها بثلاث كلمات فأكثر.';
  return null;
}

const mineIdeas = () => (typeof threadFor === 'function' ? threadFor('general', 'box') : [])
  .filter(c => !c.kind || c.kind === 'idea' || c.kind === 'comment')
  .sort((a, b) => String(b.at).localeCompare(String(a.at)));

/* عرقٌ في الصخر: الحجم والميل من معرّف الفكرة، فيثبت شكلُها ولا يرقص */
function mineVein(c, i) {
  const seed = [...String(c.id)].reduce((a, ch) => a + ch.charCodeAt(0), 0);
  const side = i % 2 ? 'r' : 'l';
  const tilt = ((seed % 7) - 3) * 0.6;
  const lit = (c.replies || []).length || c.status === 'answered';
  const who = typeof authorLabel === 'function' ? authorLabel(c, S.role) : '';
  const txt = String(c.text || '');
  return `<article class="mn-v mn-${side}${lit ? ' mn-lit' : ''}" style="--tilt:${tilt}deg;--d:${Math.min(i, 12) * 70}ms">
   <span class="mn-ore" aria-hidden="true"><i></i><i></i><i></i></span>
   <div class="mn-card">
    <p>${esc(txt)}</p>
    <div class="mn-by"><b>${esc(who)}</b><span>${esc(fmt(String(c.at).slice(0, 10)))}</span>
     ${lit ? '<span class="mn-tag">أبرزتها إدارة التدريب</span>' : ''}</div>
   </div></article>`;
}

VIEWS.ideas = function () {
  const L = mineIdeas(), n = L.length, lit = L.filter(c => (c.replies || []).length).length;
  const depth = Math.min(100, 18 + n * 6);
  return `<section class="mn" style="--depth:${depth}">
  <div class="mn-sky" aria-hidden="true"><span class="mn-lamp"></span></div>
  <header class="mn-head">
   <h1>منجم الأفكار</h1>
   <p>دوّن أفكارك وملاحظاتك ومقترحاتك المهنية والعلمية التي استفدتها في مسيرتك، حتى يتسنّى للزملاء توثيق هذه المعرفة. وإن أردت فامهرها باسمك، أو اكتبها باسم مستعار.</p>
   <div class="mn-stats"><span><b class="num">${num(n)}</b> ${n === 1 ? 'عِرق' : n === 2 ? 'عِرقان' : 'عروق'} في المنجم</span>${lit ? `<span><b class="num">${num(lit)}</b> مضيئة</span>` : ''}</div>
  </header>

  <div class="mn-dig">
   <label for="mn_t" class="mn-dig-l">${ico('spark')} احفر فكرتك</label>
   <textarea class="inp" id="mn_t" rows="3" maxlength="1500" placeholder="ما الذي تعلّمته في عملك ويستحقّ أن يعرفه زملاؤك؟"></textarea>
   <div class="row between wrap" style="gap:10px;margin-top:10px">
    <label class="chk mn-chk"><input type="checkbox" id="mn_anon">امهرها باسم مستعار</label>
    <button class="btn" data-act="mine-send">أودِعها المنجم</button></div>
  </div>

  <div class="mn-shaft">
   <span class="mn-rope" aria-hidden="true"></span>
   ${n ? L.map(mineVein).join('') : `<div class="mn-empty">
     <b>المنجم ما زال صخرًا</b>
     <span>أول فكرة تُكتب هنا تصير أول عِرقٍ فيه، ويراها من يأتي بعدك.</span></div>`}
   <div class="mn-floor" aria-hidden="true"><span>${n ? 'قاع المنجم — إلى الآن' : ''}</span></div>
  </div>
 </section>`;
};

Object.assign(ACT, {
  'mine-send'() {
    const t = fieldVal('mn_t');
    const bad = mineJunk(t);
    if (bad) { toast('ما انحفرت بعد', bad); const el = $('#mn_t'); if (el) el.focus(); return }
    const anon = $('#mn_anon') && $('#mn_anon').checked;
    const r = addComment(S.me, 'general', 'box', t, anon, 'idea');
    if (!r.ok) { toast('تعذّر الإيداع', r.msg); return }
    S._mineNew = r.comment && r.comment.id;
    toast('انحفرت فكرتك', anon ? 'باسم مستعار' : 'باسمك');
    draw();
    setTimeout(() => {
      const el = document.querySelector('.mn-v'); if (!el) return;
      el.classList.add('mn-born'); el.scrollIntoView({ block: 'center', behavior: 'smooth' });
    }, 60);
  }
});

(() => {
  const st = document.createElement('style'); st.textContent = `
.mn{position:relative;margin:-18px -16px 0;padding:0 16px 40px;background:
 radial-gradient(120% 60% at 50% 0%, #0E4367 0%, #072C49 42%, #041D32 78%, #02101D 100%);
 color:#E7EFF4;border-radius:0 0 22px 22px;overflow:hidden}
.mn-sky{position:absolute;inset:0 0 auto;height:230px;pointer-events:none;
 background:radial-gradient(60% 100% at 50% -10%, rgba(222,164,112,.26), transparent 70%)}
.mn-lamp{position:absolute;top:14px;inset-inline-start:50%;width:12px;height:12px;margin-inline-start:-6px;border-radius:50%;
 background:#FFD9A8;box-shadow:0 0 18px 7px rgba(255,200,130,.55);animation:mnFlick 4.5s ease-in-out infinite}
@keyframes mnFlick{0%,100%{opacity:.85}45%{opacity:1}70%{opacity:.78}}
.mn-head{position:relative;padding:40px 4px 0;text-align:center;max-width:640px;margin-inline:auto}
.mn-head h1{font-family:var(--display);font-size:30px;color:#fff;margin-bottom:8px}
.mn-head p{font-size:13.5px;line-height:1.95;color:#A8C2D4}
.mn-stats{display:flex;gap:10px;justify-content:center;flex-wrap:wrap;margin-top:14px}
.mn-stats span{background:rgba(157,218,229,.1);border:1px solid rgba(157,218,229,.2);border-radius:999px;padding:5px 14px;font-size:12.5px;color:#CFE8EF}
.mn-stats b{color:#DEA470}

.mn-dig{position:relative;max-width:640px;margin:22px auto 6px;background:rgba(255,255,255,.055);
 border:1px solid rgba(157,218,229,.18);border-radius:18px;padding:16px}
.mn-dig-l{display:flex;align-items:center;gap:7px;font-size:13.5px;font-weight:700;color:#9DDAE5;margin-bottom:9px}
.mn-dig-l svg{width:16px;height:16px}
.mn-dig .inp{background:rgba(2,16,29,.55);border-color:rgba(157,218,229,.22);color:#EAF3F7}
.mn-dig .inp::placeholder{color:#6E8799}
.mn-chk{color:#A8C2D4;font-size:13px}

.mn-shaft{position:relative;max-width:760px;margin:26px auto 0;padding-bottom:30px;min-height:calc(var(--depth,40) * 1px)}
.mn-rope{position:absolute;inset-block:0;inset-inline-start:50%;width:2px;margin-inline-start:-1px;
 background:linear-gradient(#DEA470,rgba(222,164,112,.22) 60%,transparent)}
.mn-v{position:relative;width:calc(50% - 26px);margin-bottom:16px;opacity:0;transform:translateY(12px);
 animation:mnRise .55s var(--d,0ms) both}
.mn-l{margin-inline-end:auto}
.mn-r{margin-inline-start:auto}
@keyframes mnRise{to{opacity:1;transform:none}}
.mn-card{background:linear-gradient(160deg,rgba(255,255,255,.085),rgba(255,255,255,.035));
 border:1px solid rgba(157,218,229,.16);border-radius:16px;padding:13px 15px;transform:rotate(var(--tilt,0deg))}
.mn-card p{font-size:13.5px;line-height:1.95;color:#E7EFF4;margin:0}
.mn-by{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin-top:9px;font-size:11.5px;color:#89A5B8}
.mn-by b{color:#CFE8EF;font-weight:700}
.mn-tag{background:rgba(222,164,112,.16);color:#F0C79B;border-radius:999px;padding:2px 9px}
.mn-ore{position:absolute;top:18px;display:flex;gap:3px;align-items:center}
.mn-l .mn-ore{inset-inline-end:-30px}
.mn-r .mn-ore{inset-inline-start:-30px}
.mn-ore i{width:7px;height:7px;border-radius:50%;background:#C88A55;box-shadow:0 0 7px rgba(222,164,112,.5)}
.mn-ore i:nth-child(2){width:10px;height:10px;background:#DEA470}
.mn-ore i:nth-child(3){width:5px;height:5px;opacity:.7}
.mn-lit .mn-ore i{background:#FFD9A8;box-shadow:0 0 13px 3px rgba(255,210,150,.6)}
.mn-lit .mn-card{border-color:rgba(222,164,112,.45);background:linear-gradient(160deg,rgba(222,164,112,.14),rgba(255,255,255,.04))}
.mn-born .mn-card{animation:mnStrike 1.1s ease-out}
@keyframes mnStrike{0%{box-shadow:0 0 0 0 rgba(255,214,160,.65)}100%{box-shadow:0 0 0 26px rgba(255,214,160,0)}}
.mn-empty{text-align:center;padding:34px 16px;max-width:420px;margin-inline:auto}
.mn-empty b{display:block;color:#CFE8EF;font-size:16px;margin-bottom:6px}
.mn-empty span{font-size:13px;color:#89A5B8;line-height:1.9}
.mn-floor{text-align:center;margin-top:10px;font-size:11px;color:#5E7788}
.mn-floor{color:#5E7788}
@media(max-width:700px){
 .mn-shaft{max-width:none}
 .mn-rope{inset-inline-start:14px;margin:0}
 .mn-v{width:auto;margin-inline-start:40px!important;margin-inline-end:0!important}
 .mn-l .mn-ore,.mn-r .mn-ore{inset-inline-start:-33px;inset-inline-end:auto}
 .mn-head h1{font-size:25px}
}
@media(prefers-reduced-motion:reduce){.mn-v,.mn-lamp,.mn-born .mn-card{animation:none;opacity:1;transform:none}}
`; document.head.appendChild(st)
})();
