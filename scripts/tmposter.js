/* ================= تصاميم إدارة التدريب للنشر =================
   الدفعة الأولى من أفكار «تمثّل» (اعتمدها صاحب المشروع 2026-12-17)، نصيب إدارة التدريب:
   - #5 فكرة من المنجم تصير تصميمًا للنشر: زرّ «صمّمها للنشر» على الفكرة المضيئة
     (التي ردّت عليها إدارة التدريب)، لإدارة التدريب وحدها.
   - #6 إعلان دورة بتصميمٍ جاهز ورمزٍ يفتحها: زرّ «تصميم إعلان» في صفّ كل دورة متاحة.
   القالب والنافذة من share.js (posterModal وdpPoster وdpQr وdalLink)، ولا كتابة في الخادم:
   ما يُكتب سطرٌ في سجل التدقيق عند التنزيل والإرسال، يكتبه posterModal نفسه.

   الخصوصية: الفكرة المرسلة «بدون اسم» لا يظهر فيها اسمٌ ولا مسمّى أبدًا، ولا يُعرض
   خيار «باسمه». والحكم بـ c.anon لا بغياب userId: صاحب الفكرة المجهولة يرى معرّفه
   في صفّه، فلو كان هو من في إدارة التدريب لظهر اسمه لو حُكم بالمعرّف. */
(function () {
  const isTM = () => ((ME() || {}).roles || []).includes('trainmgr');

  /* ---------- ملاءمة النص: يصغر درجةً درجة حتى يتّسع، ولا يُقصّ بنقاط ----------
     تعمل على ما يُرسم في النافذة قبل أن يُصغَّر كله للجوال، فما يُرى هو ما يُنزَّل
     (dpCanvas ينسخ العنصر بمقاساته). وتخصّ تصاميم هذا الملف وحدها (o.fit). */
  const FIT = { q: [21, 20, 19, 18, 17, 16, 15, 14, 13], qt: [21, 20, 19, 18, 17, 16, 15, 14, 13, 12], h: [30, 28, 26, 24, 22, 20] };
  const over = p => { const m = p.querySelector('.dp-mid'); return m && m.scrollHeight > m.clientHeight + 1 };
  function fitPoster(p, kind) {
    const el = p.querySelector(kind === 'h' ? 'h4' : '.dp-q'); if (!el) return true;
    const steps = kind === 'q' && p.classList.contains('tall') ? FIT.qt : FIT[kind];
    for (const s of steps) { el.style.fontSize = s + 'px'; if (!over(p)) return true }
    return false;
  }
  // هل يتّسع النص في المربّع بأصغر درجة؟ يُقاس على نسخةٍ خارج الشاشة بمقاسها الحقيقي
  function fitsSquare(html, kind) {
    const w = document.createElement('div'); w.className = 'dp-shot'; w.innerHTML = html; document.body.appendChild(w);
    try { return fitPoster(w.querySelector('.dp-poster'), kind) } finally { w.remove() }
  }
  if (typeof dpAfter === 'function') {
    const _after = dpAfter;
    dpAfter = function () {
      const o = DP.o, p = o && o.fit && document.querySelector('#dp_stage .dp-poster');
      if (p) {
        const ok = fitPoster(p, o.fit), n = $('#tm_fitnote');
        if (n) { n.textContent = ok ? (o.fitOk || '') : 'النص أطول من أن يتّسع في التصميم كاملًا، فبعضه لن يظهر. انشره نصًّا بزر «انسخ النص».'; n.className = ok ? 'small muted tm-dp-note' : 'note warn tm-dp-note'; n.hidden = !n.textContent }
      }
      return _after.apply(this, arguments);
    };
  }
  // سطرٌ تحت التصميم: يُضاف بعد فتح النافذة، ولا يمسّه إعادة الرسم (dp-opt يرسم المسرح وحده)
  function noteBelow(html) {
    const s = $('#dp_stage'); if (!s) return;
    s.insertAdjacentHTML('afterend', html);
    dpAfter();
  }

  /* ---------- #5 فكرة من المنجم ---------- */
  const shortName = n => { const w = String(n || '').trim().split(/\s+/).filter(Boolean); return w.length > 1 ? w[0] + ' ' + w[w.length - 1] : (w[0] || '') };
  function ideaAuthor(c) {
    if (!c || c.anon) return null;
    const u = c.userId && U(c.userId); if (!u || !u.name) return null;
    return { name: shortName(u.name), title: String(u.title || '').trim() };
  }
  function ideaPoster(id) {
    if (!isTM()) return;
    const c = (DB.comments || []).find(x => x.id === id); if (!c) return;
    const a = ideaAuthor(c), text = String(c.text || '').trim();
    const who = st => a && st.sign === 'name' ? esc(a.name) + (a.title ? ' · ' + esc(a.title) : '') : 'من أحد منسوبي الجمعية';
    const html = st => dpPoster({ paper: st.theme === 'paper', tall: st.size === 'tall', kick: '<span class="tmp-ws">من منجم الأفكار</span>', quote: '<span class="tmp-ws">«' + esc(text) + '»</span>', who: '<span class="tmp-ws">' + who(st) + '</span>' });
    const chips = [{ k: 'theme', items: [['dark', 'داكن'], ['paper', 'فاتح']] }];
    const st = { theme: 'dark', sign: a ? 'name' : 'anon', size: 'sq' };
    if (a) chips.push({ k: 'sign', items: [['name', 'باسمه'], ['anon', 'بدون اسم']] });
    /* النص الذي لا يتّسع في المربّع حتى بأصغر درجة يصير طوليًّا للحالة. ولا يُعرض المربّع
       حينها: لو اختير لغطّى النصُّ الشعار والتذييل، فصورةٌ مكسورة لا تُنشر */
    const long = !fitsSquare(html(st), 'q');
    if (long) st.size = 'tall';
    posterModal({
      title: 'تصميم للنشر', sub: 'فكرة من منجم الأفكار', chips, st, fit: 'q',
      fitOk: long ? 'النص طويل على المربّع، فصار التصميم طوليًّا للحالة.' : '',
      render: html,
      text: s => `من منجم الأفكار في منصة دال${a && s.sign === 'name' ? ' — ' + a.name : ''}: «${text}»\n${location.origin}`,
      // اسمٌ لاتيني: الاسم العربي ينزل «download» في متصفح لينكس بلا UTF-8 (جُرّب)
      file: 'dal-idea', audit: ['comment', c.id, 'تصميم فكرة من المنجم']
    });
    noteBelow('<p id="tm_fitnote" class="small muted tm-dp-note" hidden></p>');
  }
  ACT['tm-idea-poster'] = t => ideaPoster(t.dataset.id);
  if (typeof mineVein === 'function') {
    const _vein = mineVein;
    mineVein = function (c, i) {
      const h = _vein.apply(this, arguments);
      if (!isTM() || !(c.replies || []).length) return h;
      const b = `<button type="button" class="mn-dp" data-act="tm-idea-poster" data-id="${esc(c.id)}">${ico('image')}صمّمها للنشر</button>`;
      return h.replace(/<\/div><\/div><\/article>\s*$/, b + '</div></div></article>');
    };
  }

  /* ---------- #6 إعلان دورة ---------- */
  // «Power BI» ونحوها لا تنكسر بين سطرين
  // يأخذ النص خامًا ويهرّب كل قطعة: كان يعمل على النص المهرَّب فيقطع «&quot;» ويظهر في الإعلان
  const latinKeep = s => String(s || '').split(/([A-Za-z][A-Za-z0-9.+#&]*(?:\s+[A-Za-z0-9][A-Za-z0-9.+#&]*)*)/).map((p, i) => i % 2 ? `<span class="tmp-nw">${esc(p)}</span>` : esc(p)).join('');
  function courseWhen(c) {
    if (!c.date) return '';
    return c.fmt === 'ذاتي' ? 'متاحة حتى ' + fmt(c.date) : dow(c.date) + ' ' + fmt(c.date);
  }
  function coursePoster(id) {
    if (!isTM()) return;
    const c = courseById(id); if (!c) return;
    const url = dalLink('c', c.id), tr = (trainerById(c.trainerId) || {}).name || '';
    const loc = c.loc || (c.fmt === 'عن بُعد' ? 'عن بُعد' : '');
    const rows = [['cal', courseWhen(c)], ['clock', c.time], ['pin', loc], ['user', tr]].filter(r => r[1]);
    const mid = `<div class="tmp-info"><ul class="tmp-li">${rows.map(([i, t]) => `<li>${ico(i)}<span>${esc(t)}</span></li>`).join('')}</ul>
      <div class="tmp-qr">${dpQr(url, 84)}<span>امسح وسجّل</span></div></div>`;
    const html = st => dpPoster({ paper: st.theme === 'paper', tall: st.size === 'tall', kick: `<span class="tmp-ws">دورة تدريبية · ${esc(c.fmt || 'حضوري')} · ${hrsTxt(c.hours)}</span>`, title: `<span class="tmp-ws">${latinKeep(c.title)}</span>`, mid });
    const past = c.date && c.date < TODAY(), closed = c.status !== 'open';
    posterModal({
      title: 'تصميم إعلان', sub: 'من بيانات الدورة', fit: 'h',
      chips: [{ k: 'size', items: [['sq', 'مربّع للحسابات'], ['tall', 'طولي للحالة']] }, { k: 'theme', items: [['dark', 'داكن'], ['paper', 'فاتح']] }],
      st: { size: 'sq', theme: 'dark' }, render: html,
      text: () => `دورة «${c.title}»${courseWhen(c) ? ' — ' + courseWhen(c) : ''}${c.time ? '، ' + c.time : ''}\nسجّل من هنا: ${url}`,
      file: 'dal-course-' + c.id, audit: ['course', c.id, 'تصميم إعلان دورة']
    });
    const warn = closed ? 'التسجيل في هذه الدورة مغلق. من يمسح الرمز يجد الدورة، لكنه لا يستطيع التسجيل فيها.'
      : past ? `مضى موعد هذه الدورة (${fmt(c.date)}). من يمسح الرمز يجد الدورة، لكن التسجيل فيها لم يعد مفيدًا.` : '';
    if (warn) { const b = document.querySelector('#layer .dp-b'); if (b) b.insertAdjacentHTML('afterbegin', `<div class="note warn tm-dp-warn">${warn}</div>`) }
    noteBelow('<p class="small muted tm-dp-note">الرمز يفتح صفحة الدورة في دال مباشرة، فيسجّل الموظف من جواله.</p><p id="tm_fitnote" class="small muted tm-dp-note" hidden></p>');
  }
  ACT['tm-course-poster'] = t => coursePoster(t.dataset.id);
  if (typeof coursesOpen === 'function') {
    const _open = coursesOpen;
    coursesOpen = function () {
      return _open.apply(this, arguments).replace(/(<button class="btn ghost sm" data-act="editcourse" data-id="([^"]+)">[^<]*<\/button>)/g,
        (m, b, id) => `${b} <button class="btn ghost sm" data-act="tm-course-poster" data-id="${id}">${ico('image')}تصميم إعلان</button>`);
    };
  }

  const css = document.createElement('style'); css.textContent = `
.mn-dp{display:inline-flex;align-items:center;gap:6px;margin-inline-start:auto;min-height:34px;padding:5px 12px;border-radius:999px;border:1px solid rgba(222,164,112,.55);background:transparent;color:#F0C79B;font:inherit;font-size:13px;font-weight:700;cursor:pointer;word-spacing:.12em}
.mn-dp:hover{background:rgba(222,164,112,.14)}
.mn-dp .i{width:16px;height:16px}
.tm-dp-note{text-align:center;margin:12px 0 0;line-height:1.8}
.tm-dp-note.note{text-align:start}
.tm-dp-warn{margin-bottom:14px;line-height:1.8}
/* الراء وأخواتها في الخط العريض تأكل المسافة بعدها («يناير2027»، «فصارالطلاب»)، وفي الصورة المنزّلة أوضح */
.dp-poster .tmp-ws,.dp-poster .tmp-li li{word-spacing:.2em}
.dp-poster h4 .tmp-ws{word-spacing:.14em}
.dp-poster .tmp-nw{white-space:nowrap}
.dp-poster .tmp-info{display:flex;align-items:flex-end;justify-content:space-between;gap:14px;margin-top:16px}
.dp-poster .tmp-li{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:8px;min-width:0;flex:1}
.dp-poster .tmp-li li{display:flex;align-items:flex-start;gap:8px;font-size:14.5px;font-weight:700;line-height:1.5;color:#E9EFF3}
.dp-poster.paper .tmp-li li{color:#072C49}
.dp-poster .tmp-li .i{flex:none;width:17px;height:17px;margin-top:2px;color:#9DDAE5}
.dp-poster.paper .tmp-li .i{color:#007497}
.dp-poster .tmp-qr{display:flex;flex-direction:column;align-items:center;gap:6px;flex:none}
.dp-poster .tmp-qr>span:last-child{font-size:13.5px;font-weight:800;color:#DEA470;white-space:nowrap}
.dp-poster.paper .tmp-qr>span:last-child{color:#B9773F}
.dp-poster.tall .tmp-info{flex-direction:column;align-items:stretch;gap:26px;margin-top:26px}
.dp-poster.tall .tmp-li{gap:12px}
.dp-poster.tall .tmp-li li{font-size:16px}
.dp-poster.tall .tmp-qr{align-self:center}
td:has(>[data-act=tm-course-poster]) .btn{vertical-align:middle}
@media (max-width:600px){.mn-dp{min-height:44px;padding:8px 14px}.app td:has(>[data-act=tm-course-poster]) .btn.sm{min-height:44px}}`;
  document.head.appendChild(css);
})();
