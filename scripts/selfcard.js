/* ================= بطاقة التقييم القبلي والبعدي =================
   طلبٌ من الجمعية: من ثلاث إلى خمس عبارات للدورة الحضورية، يقيّم المتدرب
   نفسه عليها من ١ إلى ٥ قبل الدورة وبعدها، ويظهر الفرق في قياس الأثر
   بجانب درجات الاختبار. تقيس ثقته بمهارته لا معرفته، فلا تحلّ محلّ
   الاختبار ولا تدخل في learningPairs.

   التخزين على صفوفٍ قائمة، فلا مجموعة جديدة ولا هجرة ولا قاعدة:
   - العبارات: course.selfItems — تكتبها إدارة التدريب (courses في TM_COLS).
   - التقييم: enroll.selfPre / enroll.selfPost = {at, items, r} — يكتبه
     المتدرب على تسجيله، والقاعدة لا تسمح له بعد التسجيل إلا بهذين
     الحقلين وبالإلغاء. والعبارات تُنسخ مع التقييم، والبعدي يأخذ عبارات القبلي:
     فلو عُدّلت الدورة بعدها لم يختلّ الزوج.

   كل ما هنا معزول: يلفّ دوالّ قائمة ولا يعدّل شيئًا في original.html. */
(function () {
  const SC_MIN = 3, SC_MAX = 5, SC_LEN = 140;
  const scItems = c => (c && Array.isArray(c.selfItems)) ? c.selfItems.filter(Boolean) : [];
  const scMean = x => x && Array.isArray(x.r) && x.r.length ? avg(x.r) : null;
  const scDone = (uid_, cid) => DB.completions.some(x => x.userId === uid_ && x.kind === 'c' && x.refId === cid);
  const OFF = ['cancelled', 'canceled', 'withdrawn', 'rejected'];

  /* أين يقف المتدرب من البطاقة. القبلي يُغلق بالحضور لا بالتاريخ: من
     حضر فقد عرف، فتقييمه «قبل» لم يعد قبلًا. */
  function scState(c, e, done) {
    const items = scItems(c);
    if (!items.length || !e || OFF.includes(e.status)) return null;
    const preOpen = !e.selfPre && !done && !e.att && !['attended', 'completed'].includes(e.status);
    const postOpen = done && !e.selfPost;
    return { items, pre: e.selfPre || null, post: e.selfPost || null, preOpen, postOpen };
  }

  /* ---------- نافذة التقييم ---------- */
  function scRows() {
    const s = S._sc;
    return s.items.map((t, i) => `<div class="rate-row" style="align-items:center;gap:14px;flex-wrap:wrap"><span style="min-width:200px;flex:1">${esc(t)}</span>${lvlBtns(t, s.v[i], `data-act="sc-lv" data-k="${i}"`)}</div>`).join('');
  }
  function scModal(cid, kind) {
    const c = courseById(cid), e = myEnroll(S.me, cid);
    const st = scState(c, e, scDone(S.me, cid));
    if (!st) return;
    if (kind === 'pre' ? !st.preOpen : !st.postOpen) { toast(kind === 'pre' ? 'التقييم القبلي مغلق' : 'التقييم البعدي غير متاح الآن'); return }
    const items = kind === 'post' && st.pre ? st.pre.items : st.items;
    S._sc = { cid, kind, items, v: items.map(() => 0) };
    mask(`${mHead(kind === 'pre' ? 'التقييم القبلي' : 'التقييم البعدي', esc(c.title))}<div class="m-b">
     <div class="note" style="margin-bottom:12px">${kind === 'pre'
       ? 'مستواك اليوم في كل عبارة، قبل الدورة. ليس اختبارًا ولا يدخل في نتيجتك: يُقارن بتقييمك بعد الدورة ليُعرف ما أضافته.'
       : 'مستواك الآن في العبارات نفسها، بعد الدورة. الفرق بينه وبين تقييمك القبلي يُحسب في قياس أثر التدريب.'}</div>
     <div class="small muted" style="margin-bottom:6px">1 = لا أُحسنها بعد · 5 = أُتقنها</div>
     <div id="sc_rows">${scRows()}</div></div>
     <div class="m-f"><button class="btn sec" data-act="close">إلغاء</button><button class="btn" data-act="sc-save">حفظ التقييم</button></div>`);
  }
  function scSave() {
    const s = S._sc; if (!s) return;
    if (s.v.some(v => !v)) { toast('التقييم ناقص', 'كل عبارة تحتاج رقمًا من 1 إلى 5'); return }
    const e = myEnroll(S.me, s.cid);
    const st = scState(courseById(s.cid), e, scDone(S.me, s.cid));
    if (!st || (s.kind === 'pre' ? !st.preOpen : !st.postOpen)) { toast('تعذّر الحفظ', 'تغيّرت حالة التسجيل'); S._sc = null; closeLayer(); draw(); return }
    e[s.kind === 'pre' ? 'selfPre' : 'selfPost'] = { at: nowISO(), items: s.items.slice(), r: s.v.slice() };
    commit('enrolls');
    toast(s.kind === 'pre' ? 'سُجّل تقييمك القبلي' : 'سُجّل تقييمك البعدي',
      s.kind === 'pre' ? 'يُفتح البعدي بعد اعتماد إتمامك للدورة' : 'شكرًا، يدخل الفرق في قياس الأثر');
    S._sc = null; closeLayer(); draw();
  }
  ACT['sc-open'] = t => scModal(t.dataset.id, t.dataset.k);
  ACT['sc-lv'] = t => { if (!S._sc) return; S._sc.v[+t.dataset.k] = +t.dataset.i; $('#sc_rows').innerHTML = scRows() };
  ACT['sc-save'] = () => scSave();

  /* ---------- في تفاصيل الدورة عند المتدرب ---------- */
  function scBlock(c, e, done) {
    const st = scState(c, e, done); if (!st) return '';
    const n = st.items.length, f1 = v => num(v, 1);
    let body;
    if (st.preOpen) body = `<p class="small" style="line-height:1.9">قبل الدورة: مستواك في ${N(n)} عبارات من 1 إلى 5، ليُقارن بتقييمك بعدها.</p>
      <button class="btn sm" data-act="sc-open" data-id="${c.id}" data-k="pre">تعبئة التقييم القبلي</button>`;
    else if (st.postOpen) body = `<p class="small" style="line-height:1.9">${st.pre ? `تقييمك القبلي: <b class="num">${f1(scMean(st.pre))}</b> من 5. والآن مستواك في العبارات نفسها بعد الدورة.` : 'فاتك التقييم القبلي، فلن يُحسب لك فرق. وتقييمك البعدي يبقى مفيدًا للمدرب.'}</p>
      <button class="btn sm" data-act="sc-open" data-id="${c.id}" data-k="post">تعبئة التقييم البعدي</button>`;
    else if (st.pre && st.post) {
      const d = scMean(st.post) - scMean(st.pre);
      body = `<div class="small" style="line-height:2">قبل الدورة <b class="num">${f1(scMean(st.pre))}</b> · بعدها <b class="num">${f1(scMean(st.post))}</b> · الفرق <b class="num">${d >= 0 ? '+' : ''}${f1(d)}</b> من 5</div>`;
    } else if (st.pre) body = `<p class="small muted" style="line-height:1.9">سُجّل تقييمك القبلي (<span class="num">${f1(scMean(st.pre))}</span> من 5). يُفتح البعدي بعد اعتماد إتمامك للدورة.</p>`;
    else if (st.post) body = `<p class="small muted" style="line-height:1.9">سُجّل تقييمك البعدي (<span class="num">${f1(scMean(st.post))}</span> من 5).</p>`;
    else body = `<p class="small muted" style="line-height:1.9">التقييم القبلي يُعبّأ قبل حضور الدورة، وقد فات. ويُفتح البعدي بعد اعتماد إتمامك.</p>`;
    return `<div class="card pad" style="padding:14px;box-shadow:none;margin-top:18px"><h3 style="margin-bottom:6px">بطاقة التقييم القبلي والبعدي</h3>${body}</div>`;
  }
  if (typeof detailModal === 'function') {
    const _dm = detailModal;
    detailModal = function (id) {
      const r = _dm.apply(this, arguments);
      try {
        const c = courseById(id), html = scBlock(c, myEnroll(S.me, id), scDone(S.me, id));
        const mb = html && document.querySelector('#layer .modal .m-b');
        if (mb) mb.insertAdjacentHTML('beforeend', html);
      } catch (err) { }
      return r;
    };
  }
  // بعد التسجيل مباشرةً: القبلي في لحظته، قبل أن يُنسى أو يُحضَر
  if (typeof doEnroll === 'function') {
    const _de = doEnroll;
    doEnroll = function (id) {
      const had = myEnroll(S.me, id);
      const r = _de.apply(this, arguments);
      const e = myEnroll(S.me, id), st = !had && scState(courseById(id), e, false);
      if (st && st.preOpen) setTimeout(() => scModal(id, 'pre'), 0);
      return r;
    };
  }
  // اعتماد الإتمام يفتح البعدي، والإشعار يقود إليه
  if (typeof completeEnroll === 'function') {
    const _ce = completeEnroll;
    completeEnroll = function (eid) {
      const ok = _ce.apply(this, arguments);
      try {
        const e = ok && DB.enrolls.find(x => x.id === eid), c = e && courseById(e.courseId);
        if (c && scItems(c).length && !e.selfPost)
          notify(e.userId, `تقييمك بعد الدورة: ${c.title}`, 'بطاقة التقييم البعدي',
            `<p>أتممت <b>${esc(c.title)}</b>. بقي تقييمك لمستواك في عباراتها بعد الدورة، ليُقارن بتقييمك قبلها.</p>`,
            'تعبئة التقييم البعدي', 'opportunities', { openC: c.id });
      } catch (err) { }
      return ok;
    };
  }

  /* ---------- في تحرير الدورة عند إدارة التدريب ---------- */
  if (typeof courseModal === 'function') {
    const _cm = courseModal;
    courseModal = function (id) {
      const r = _cm.apply(this, arguments);
      const out = document.getElementById('cs_out'), c = S.ce;
      if (out && c && !document.getElementById('cs_self')) {
        const rated = c.id && DB.enrolls.some(e => e.courseId === c.id && (e.selfPre || e.selfPost));
        out.closest('.field').insertAdjacentHTML('afterend', `<div class="field full"><label for="cs_self">بطاقة التقييم القبلي والبعدي (اختياري — من ${N(SC_MIN)} إلى ${N(SC_MAX)} عبارات، سطر لكل عبارة)</label>
          <textarea class="inp" id="cs_self" rows="3" placeholder="أستطيع أن أكتب مقصد سورةٍ بلغةٍ يفهمها الطالب">${esc(scItems(c).join('\n'))}</textarea>
          <div class="small muted" style="margin-top:4px;line-height:1.8">يقيّم المتدرب نفسه على كل عبارة من 1 إلى 5 عند التسجيل وبعد اعتماد إتمامه، ويظهر الفرق في قياس الأثر ← التعلّم. اكتبها بصوت المتدرب، مثل: «أكتب بصيغةٍ احترافية».${rated ? ' <b>قيّم عليها متدربون</b>: تعديلها لا يمسّ تقييماتهم السابقة، والبعدي يُسأل عن عبارات القبلي.' : ''}</div></div>`);
      }
      return r;
    };
  }
  if (typeof saveCourse === 'function') {
    const _sv = saveCourse;
    saveCourse = function () {
      const box = document.getElementById('cs_self');
      if (box && S.ce) {
        const L = box.value.split('\n').map(x => x.trim()).filter(Boolean);
        if (L.length && (L.length < SC_MIN || L.length > SC_MAX)) { toast('بطاقة التقييم', `من ${num(SC_MIN)} إلى ${num(SC_MAX)} عبارات، أو اتركها فارغة`); return }
        if (L.some(x => x.length > SC_LEN)) { toast('بطاقة التقييم', `العبارة لا تزيد على ${num(SC_LEN)} حرفًا`); return }
        if (new Set(L).size !== L.length) { toast('بطاقة التقييم', 'في العبارات تكرار'); return }
        if (L.length) S.ce.selfItems = L; else delete S.ce.selfItems;
      }
      return _sv.apply(this, arguments);
    };
  }

  /* ---------- قياس الأثر ← التعلّم ---------- */
  function scStats() {
    return DB.courses.filter(c => inc(c) && scItems(c).length).map(c => {
      // البعدي لا يُحتسب إلا لمن أتمّ الدورة: هكذا يُسأل في الواجهة، وهكذا يقبله الخادم
      const ps = DB.enrolls.filter(e => e.courseId === c.id && inc(e) && e.selfPre && e.selfPost && !OFF.includes(e.status) && scDone(e.userId, c.id));
      const pre = ps.map(e => scMean(e.selfPre)), post = ps.map(e => scMean(e.selfPost));
      // لكل عبارة: البعدي يُسأل عن عبارات القبلي، فالمطابقة بالنص لا بالموضع
      const byItem = {};
      ps.forEach(e => e.selfPre.items.forEach((t, i) => {
        const j = e.selfPost.items.indexOf(t); if (j < 0) return;
        (byItem[t] = byItem[t] || { pre: [], post: [] }).pre.push(e.selfPre.r[i]); byItem[t].post.push(e.selfPost.r[j]);
      }));
      const waiting = DB.enrolls.filter(e => e.courseId === c.id && inc(e) && e.selfPre && !e.selfPost && scDone(e.userId, c.id)).length;
      return { c, n: ps.length, pre: avg(pre), post: avg(post), gain: ps.length ? avg(post) - avg(pre) : null, byItem, waiting };
    }).sort((a, b) => b.n - a.n);
  }
  function scImpactHtml() {
    const L = scStats(), f1 = v => num(v, 1), sg = v => (v >= 0 ? '+' : '') + f1(v);
    const rows = L.length ? L.map(r => {
      const enough = r.n >= MIN_N.l2;
      const items = enough ? Object.entries(r.byItem).map(([t, v]) => `<div class="small muted" style="line-height:1.9">${esc(t)}: <span class="num">${f1(avg(v.pre))} ← ${f1(avg(v.post))}</span></div>`).join('') : '';
      return `<tr><td><b>${esc(r.c.title)}</b>${items}${r.waiting ? `<div class="small muted">${N(r.waiting)} أتمّوا ولم يعبّئوا البعدي</div>` : ''}</td>
        <td class="num">${r.n}${r.n && !enough ? ' <span class="tag warn mini">عينة صغيرة</span>' : ''}</td>
        ${enough ? `<td class="num">${f1(r.pre)}</td><td class="num">${f1(r.post)}</td><td><b class="num">${sg(r.gain)}</b> من 5</td>`
          : `<td colspan="3" class="small muted">${r.n ? insufficient('') : 'لا أزواج بعد'}</td>`}</tr>`;
    }).join('') : `<tr><td colspan="5" class="muted" style="text-align:center;padding:20px">لم تُضف بطاقة تقييم لأي دورة بعد. تُضاف من تحرير الدورة.</td></tr>`;
    return `<h3 style="margin:22px 0 10px">بطاقة التقييم الذاتي (قبلي وبعدي)</h3>
    <div class="card tbl-wrap"><table class="sm-t"><thead><tr><th>الدورة</th><th>أزواج (قبلي+بعدي)</th><th>متوسط القبلي</th><th>متوسط البعدي</th><th>الفرق</th></tr></thead><tbody>${rows}</tbody></table></div>
    <p class="ins" style="margin-top:8px">تقيس ثقة المتدرب بمهارته لا معرفته، فتُقرأ بجانب الاختبار لا بدلًا منه. لا يُحسب الفرق إلا لمن له تقييم قبلي وبعدي معًا، ولا يُعرض قبل ${N(MIN_N.l2)} أزواج.</p>`;
  }
  if (typeof impL2 === 'function') {
    const _l2 = impL2;
    impL2 = function () { return _l2.apply(this, arguments) + scImpactHtml() };
  }
})();
