/* ================= محادثة التصميم: الشريط السفلي واللوح الجانبي ================= */
// الشكل وحده: لا يغيّر صلاحيةً ولا مسارًا. الأزرار نفسها (data-act="nav")
// والقائمة الكاملة نفسها (navopen)، وإنما يتغيّر موضعها وهيئتها.

// الشريط السفلي في الجوال، يحلّ محلّ زر القائمة: خمس خاناتٍ على الأكثر.
// من له شاشاتٌ كثيرة يأخذ أهمّ أربع، وتفتح «المزيد» بقية القائمة.
const DL_SHORT = {
  'adm-users': 'المستخدمون', 'adm-org': 'الهيكل', 'adm-set': 'الإعدادات', 'adm-audit': 'التدقيق',
  'adm-data': 'البيانات', requests: 'الطلبات', lmvisits: 'الزيارات', commvisits: 'الاعتماد',
  tmreports: 'التقارير', tmpeople: 'المتدربون', tmcontent: 'المحتوى', ideas: 'المنجم',
  needs: 'الاحتياج', trainees: 'الإنجاز', impact: 'الأثر'
};
function dlTabItems(u) {
  const secs = navSections(u), all = [];
  secs.forEach(s => s.items.forEach(([k, l, i]) => all.push({ r: s.role, k, l, i })));
  if (all.length <= 5) return { items: all, more: false };
  const R = u.roles || [], emp = secs.find(s => s.role === 'employee');
  const big = secs.find(s => ['trainmgr', 'gm', 'sysadmin'].includes(s.role));
  let pick = [];
  if (big) {
    if (emp) pick.push(all.find(x => x.r === 'employee' && x.k === 'home'));
    big.items.forEach(([k, l, i]) => { if (pick.length < 4) pick.push({ r: big.role, k, l, i }) });
  } else {
    const base = all.filter(x => x.r === 'employee').slice(0, 3);
    const extra = all.find(x => x.r !== 'employee');
    pick = base.concat(extra ? [extra] : []);
  }
  return { items: pick.filter(Boolean).slice(0, 4), more: true };
}
empTabsHtml = function () {
  const u = ME(); if (!u) return '';
  const { items, more } = dlTabItems(u);
  const n = items.length + (more ? 1 : 0);
  return `<nav class="emp-tabs dl-tabbar" aria-label="الأقسام" style="grid-template-columns:repeat(${n},minmax(0,1fr))">${items.map(({ r, k, l, i }) => {
    const on = S.role === r && navOn(k), b = navBadge(r, k);
    return `<button data-act="nav" data-r="${r}" data-v="${k}" class="${on ? 'on' : ''}" ${on ? 'aria-current="page"' : ''}>${ico(i)}<span>${DL_SHORT[k] || l}</span>${b ? `<span class="badge num">${b}</span>` : ''}</button>`;
  }).join('')}${more ? `<button data-act="navopen" aria-label="بقية القائمة">${ico('menu')}<span>المزيد</span></button>` : ''}</nav>`;
};

// النماذج الطويلة تُفتح لوحًا جانبيًّا (ومن الأسفل في الجوال)، والقصيرة تبقى نافذة.
(function () {
  const LONG = 6; // عدد الحقول الذي يصير به النموذج «طويلًا»
  function mark() {
    const m = document.querySelector('#layer .mask'); if (!m) return;
    const md = m.querySelector('.modal'); if (!md || md.dataset.dlSeen) return;
    md.dataset.dlSeen = '1';
    if (md.querySelectorAll('.field').length >= LONG) { m.classList.add('dl-drawer'); md.classList.add('dl-drawer') }
  }
  const start = () => { const L = document.getElementById('layer'); if (L) new MutationObserver(mark).observe(L, { childList: true, subtree: true }) };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();

// تقدّم المسار درجاتٌ تصعد: عدد الدرجات من «س من ع محاور» المعروض في البطاقة نفسها.
(function () {
  function stepsMask(n) {
    const g = 1.2, w = (100 - g * (n - 1)) / n;
    let r = '';
    for (let i = 0; i < n; i++) { const h = 22 + 78 * (i / Math.max(1, n - 1)); r += `<rect x='${(i * (w + g)).toFixed(2)}' y='${(100 - h).toFixed(2)}' width='${w.toFixed(2)}' height='${h.toFixed(2)}' rx='2.4'/>` }
    return `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100' preserveAspectRatio='none'>${r}</svg>`)}")`;
  }
  let q = 0;
  function run() {
    q = 0;
    document.querySelectorAll('.tr-feat-bar:not(.dl-steps)').forEach(bar => {
      const m = (bar.parentElement.querySelector('.tr-feat-m') || {}).textContent || '';
      const nums = (m.match(/\d+/g) || []).map(Number), n = nums[1];
      if (!n || n < 2 || n > 14) return;
      bar.style.setProperty('--dl-steps', stepsMask(n)); bar.classList.add('dl-steps');
    });
  }
  const start = () => new MutationObserver(() => { if (!q) q = requestAnimationFrame(run) }).observe(document.body, { childList: true, subtree: true });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();

// الجداول في الجوال تصير بطاقات: كل خلية تحمل اسم عمودها (data-th) من رأس الجدول.
// وعلى الكمبيوتر لا أثر لذلك؛ الصنف dl-stack لا يعمل إلا تحت 600px في design.css.
(function () {
  let q = 0;
  function run() {
    q = 0;
    document.querySelectorAll('.app table:not(.dl-stack)').forEach(t => {
      const head = t.tHead && t.tHead.rows[0]; if (!head) return;
      const names = [...head.cells].map(c => c.textContent.replace(/\s+/g, ' ').trim());
      [...t.tBodies].forEach(tb => [...tb.rows].forEach(r => {
        let i = 0;
        [...r.cells].forEach(c => { if (!c.hasAttribute('data-th')) c.setAttribute('data-th', c.colSpan > 1 ? '' : (names[i] || '')); i += c.colSpan || 1 });
        // الخلية في الجوال شبكةٌ تجعل كل ابنٍ فيها سطرًا وحده: «16» ثم «/» ثم «16»، والاسم ثم «تجريبي».
        // فتُجمع كل سلسلةٍ متجاورة من الأبناء السطريين في حاويةٍ يجري فيها النص كما يجري في الخلية،
        // ويبقى الابن الكتلي (div) سطرًا وحده كما صُمّم. وعلى الكمبيوتر لا أثر لها (display:contents).
        const BLK = /^(DIV|P|UL|OL|DL|TABLE|BR|FORM|SECTION|H[1-6])$/;
        [...r.cells].forEach((c, ci) => {
          if (!ci || !c.dataset.th) return;
          let run = [];
          const flush = () => {
            const real = run.filter(n => n.nodeType === 1 || n.textContent.trim());
            if (real.length >= 2 && !real.some(n => n.nodeType === 1 && n.matches('button,input,select,textarea,.btn'))) {
              const cv = document.createElement('div'); cv.className = 'dl-cv';
              run[0].before(cv); run.forEach(n => cv.appendChild(n));
            }
            run = [];
          };
          [...c.childNodes].forEach(n => { if (n.nodeType === 1 && BLK.test(n.tagName)) flush(); else if (n.nodeType === 1 || n.nodeType === 3) run.push(n); });
          flush();
        });
      }));
      t.classList.add('dl-stack');
    });
    // عنصرٌ رقميّ (.num) فيه كلمةٌ عربية يُقرأ من اليمين، وإلا انقلب «2.5 ساعة» إلى «ساعة 2.5»
    document.querySelectorAll('#view .num, .mask .num').forEach(e => {
      if (e.dataset.dlDir || e.querySelector('.num')) return;
      e.dataset.dlDir = '1';
      if (/[\u0621-\u064A]{2,}/.test(e.textContent)) e.style.direction = 'rtl';
      else if (/[A-Za-z]/.test(e.textContent)) e.classList.add('dl-latin');
    });
    // حقل التاريخ يعرضه المتصفح بترتيبه (12/23/2026)؛ فيُكتب تحته بالعربية
    document.querySelectorAll('.app input[type=date], .mask input[type=date]').forEach(inp => {
      if (inp.dataset.dlDate) return; inp.dataset.dlDate = '1';
      // الحقل يُلفّ في حاويةٍ بحجمه، والسطر العربي تحتها خارج التدفق، فلا ينكسر صفّ الفلاتر
      const wrap = document.createElement('span'); wrap.className = 'dl-dwrap';
      if (inp.style.width) wrap.style.width = inp.style.width;
      if (inp.style.flex) wrap.style.flex = inp.style.flex;
      if (inp.style.maxWidth) wrap.style.maxWidth = inp.style.maxWidth;
      inp.parentNode.insertBefore(wrap, inp); wrap.appendChild(inp);
      const tip = document.createElement('span'); tip.className = 'dl-date';
      const put = () => { tip.textContent = inp.value && typeof fmt === 'function' ? fmt(inp.value) : '' };
      put(); inp.addEventListener('input', put); inp.addEventListener('change', put);
      wrap.appendChild(tip);
    });
    // تلاشي حافة التبويبات عند الفيضان فقط، والبريد بخطٍّ لاتيني (هُويّة ترسم «1» كأنها «l»)
    document.querySelectorAll('.app .tabs, .app .emp-sub').forEach(t => t.classList.toggle('dl-ovf', t.scrollWidth > t.clientWidth + 2));
    document.querySelectorAll('#view td, #view .dl-cv, #view .small, #view small, #view dd, #view .kv b, .uc-t small').forEach(e => {
      if (e.dataset.dlLat) return; e.dataset.dlLat = '1';
      [...e.childNodes].forEach(n => { if (n.nodeType === 3 && /[A-Za-z0-9._-]+@[A-Za-z0-9.-]+|\b[A-Z]{2,}-[A-Z0-9-]*\d/.test(n.textContent)) { const sp = document.createElement('span'); sp.className = 'dl-latin'; sp.dir = 'ltr'; mailBreaks(sp, n.textContent); n.replaceWith(sp) } });
    });
    // التاريخ «26 سبتمبر 2026» لا يُكسر على سطرين
    document.querySelectorAll('#view td, #view .small, #view span').forEach(e => {
      if (e.dataset.dlNw || e.children.length) return; e.dataset.dlNw = '1';
      if (/^\s*\d{1,2} [\u0621-\u064A]+ \d{4}\s*$/.test(e.textContent)) e.classList.add('dl-nw');
    });
    // «المزيد» يُضاء حين تكون الشاشة المفتوحة من خارج الشريط
    const bar = document.querySelector('.dl-tabbar');
    if (bar) { const more = bar.querySelector('[data-act="navopen"]'); if (more) more.classList.toggle('on', !bar.querySelector('button.on[data-act="nav"]')) }
  }
  const start = () => new MutationObserver(() => { if (!q) q = requestAnimationFrame(run) }).observe(document.body, { childList: true, subtree: true });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();

// البريد يُكسر عند «@» أو النقطة قبلها فقط، ولا يُكسر النطاق: «fahad.alotaibi» ثم «@qb.org.sa».
function mailBreaks(sp, s) {
  const re = /([A-Za-z0-9._%+-]+)@([A-Za-z0-9.-]+)/g; let i = 0, m;
  const wbr = () => sp.appendChild(document.createElement('wbr'));
  while ((m = re.exec(s))) {
    if (m.index > i) sp.append(s.slice(i, m.index));
    m[1].split('.').forEach((p, k) => { if (k) { sp.append('.'); wbr() } sp.append(p) });
    wbr(); sp.append('@' + m[2]); i = re.lastIndex;
  }
  if (i < s.length) sp.append(s.slice(i));
}

/* ================= كسر الأسطر: ما لا يُفصل في آخر سطر =================
   القواعد في مهارة dal-visual-qa: لا «·» في آخر سطر، ولا وسم «تجريبي» وحده،
   والعدد مع وحدته، والعبارة القصيرة برقمها، ولا كلمة وحدها في آخر سطر من عنوان رقم.
   تعمل بعد كل رسم وقبل أن يُرى، ولا تغيّر نصًّا ولا ترتيبًا: تضع مسافاتٍ لا تنكسر حيث لا يصحّ
   الكسر، وتجمع ما لا يُفصل في حاويةٍ لا تُكسر، وتُخرج الفاصل «·» من السطر حين يقع آخره. */
(function () {
  const NB = ' ';
  const MON = 'يناير|فبراير|مارس|أبريل|مايو|يونيو|يوليو|أغسطس|سبتمبر|أكتوبر|نوفمبر|ديسمبر';
  // عباراتٌ قصيرة برقمها لا تُكسر
  const PHRASES = [
    [new RegExp(`(\\d{1,2}) (${MON}) (\\d{4})`, 'g'), `$1${NB}$2${NB}$3`],          // 14 ديسمبر 2026
    [/من (\d[\d.,]*) إلى (\d[\d.,]*)/g, `من${NB}$1${NB}إلى${NB}$2`],                 // من 1 إلى 3
    [/الحد الأدنى (\d[\d.,]*)/g, `الحد${NB}الأدنى${NB}$1`],                          // الحد الأدنى 3
    [/([\u0621-\u064A])\/(?=[\u0621-\u064A])/g, '$1/\u2060'],                          // قبلي/بعدي
  ];
  const SKIP = 'button,select,option,textarea,svg,th,.tabs,.pills,.emp-sub,.dl-tabbar,.tag,[contenteditable]';
  const blockOf = e => { for (let d; e && (d = getComputedStyle(e).display) && (d === 'contents' || (/^inline/.test(d) && !/^inline-(block|flex|grid)$/.test(d))); e = e.parentElement); return e };
  const innerW = e => { const s = getComputedStyle(e); return e.clientWidth - parseFloat(s.paddingLeft) - parseFloat(s.paddingRight) };

  // ١) العبارات القصيرة، ثم الفاصل «·»: يلتصق بما قبله فلا يبدأ به سطر، وما بين فاصلين إن قصُر
  //    («حضوري 0»، «مكتبة 2»، «الحد الأدنى 3») لا يُكسر.
  function texts(root) {
    const tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), list = []; let n;
    while ((n = tw.nextNode())) if (n.textContent.trim() && n.parentElement && !n.parentElement.closest(SKIP)) list.push(n);
    for (const n of list) {
      // الشرطة المائلة في خلية جدول تُترك: لصقها يوسّع العمود في الكمبيوتر فيتغيّر عرض الجدول
      let s = n.data; for (const [re, to] of n.parentElement.closest('td') ? PHRASES.slice(0, -1) : PHRASES) s = s.replace(re, to);
      // العدد في عنصره ثم وحدته: «<span class=num>0.5</span> ساعات» لا يُفصلان. والعدد صندوقٌ (inline-block)
      // يُكسر بعده ولو تلته مسافةٌ لا تنكسر، فيُجمعان في حاويةٍ لا تُكسر
      const pv = n.previousSibling, u = /^ ([\u0621-\u064A][^\s·]*)/.exec(s);
      if (u && pv && pv.nodeType === 1 && pv.classList.contains('num') && /^[\d.,٫%\/ -]+$/.test(pv.textContent.trim())) {
        const w = document.createElement('span'); w.className = 'dl-unit';
        pv.before(w); w.append(pv, NB + u[1]); s = s.slice(u[0].length);
      }
      if (s !== n.data) n.data = s;
      if (!s.includes(' · ') || /nowrap|pre/.test(getComputedStyle(n.parentElement).whiteSpace)) continue;
      const parts = s.split(' · '), last = parts.length - 1, f = document.createDocumentFragment();
      const has = (x, k) => { for (; x; x = x[k]) if (x.nodeType === 1 || x.textContent.trim()) return true; return false };
      const head = has(n.previousSibling, 'previousSibling'), tail = has(n.nextSibling, 'nextSibling');
      parts.forEach((p, i) => {
        const whole = (i > 0 || !head) && (i < last || !tail), w = p.trim();
        if (whole && w && w.length <= 18 && w.split(/\s+/).length <= 3) p = p.replace(/(\S) +(?=\S)/g, '$1' + NB);
        // المسافة التي لا تنكسر داخل الفاصل نفسه: تلصقه بما قبله، وتخرج معه إن خرج آخر السطر
        f.append((i ? ' ' : '') + p);
        if (i < last) { const d = document.createElement('span'); d.className = 'dl-dot'; d.textContent = NB + '·'; f.append(d) }
      });
      n.replaceWith(f);
    }
  }

  // ٢) وسم «تجريبي» لا يسقط وحده في سطر، ولا تبقى معه في آخر السطر كلمةٌ وحدها («الجمعيات / الأهلية [تجريبي]»).
  //    حيث يقع ذلك وحده يُلصق بآخر كلمتين قبله (أو كلمةٍ إن لم تتّسعا)، أو بالوسم الذي قبله؛ وحيث لا يقع
  //    لا يُمسّ شيء، فلا يتغيّر عرض عمودٍ في جدولٍ لم يكن فيه العيب. والوسم بعد «·» قطعةٌ مستقلة
  //    كبقية القطع («يتضمن بيانات تجريبية»): لا يُلصق، ويخرج الفاصل قبله إن وقع آخر السطر.
  const blank = x => x && x.nodeType === 3 && !/\S/.test(x.data);
  const mid = r => (r.top + r.bottom) / 2;
  const sameLine = (a, b) => Math.abs(mid(a) - mid(b)) < Math.min(a.height, b.height) / 2;
  const wordBox = (n, m) => { const r = document.createRange(); r.setStart(n, m.index); r.setEnd(n, m.index + m[0].length); const rs = [...r.getClientRects()].filter(x => x.width); return rs[rs.length - 1] };
  function glueTags(root, made) {
    // القراءة كلها قبل أي تعديل: تخطيطٌ واحد لا تخطيطٌ لكل وسم
    const todo = [];
    for (const t of root.querySelectorAll('.tag.demo')) {
      if (t.closest('.dl-glue')) continue;
      const blk = blockOf(t.parentElement); if (!blk) continue;
      let p = t.previousSibling; while (blank(p)) p = p.previousSibling;
      if (!p || (p.nodeType === 1 && p.classList.contains('dl-dot'))) continue;
      const tr = t.getBoundingClientRect(); if (!tr.height) continue;
      const d = p.nodeType === 1 ? getComputedStyle(p).display : '';
      const tn = p.nodeType === 3 ? p : d === 'inline' && p.childNodes.length === 1 && p.firstChild.nodeType === 3 ? p.firstChild : null;
      let need = false;
      if (tn) {
        const ms = [...tn.data.matchAll(/[^ \t\n]+/g)]; if (!ms.length) continue;
        const last = wordBox(tn, ms[ms.length - 1]); if (!last) continue;
        if (!sameLine(last, tr)) need = true;
        else if (ms.length > 1) { const prev = wordBox(tn, ms[ms.length - 2]); need = !!prev && !sameLine(prev, last) }
      } else if (/^inline-/.test(d)) { const rs = p.getClientRects(); need = !!rs.length && !sameLine(rs[rs.length - 1], tr) }
      if (need) todo.push([t, blk, innerW(blk)]);
    }
    for (const [t, blk, W] of todo) {
      let p = t.previousSibling, ws = false;
      while (blank(p)) { ws = true; const q = p.previousSibling; p.remove(); p = q }
      const g = document.createElement('span'); g.className = 'dl-glue';
      let src = null, moved = null;
      if (p.nodeType === 3) src = p;
      else if (getComputedStyle(p).display === 'inline') src = p.firstChild;
      else moved = p;
      // «الاسم ‹مسافة›» ثم الوسم: المسافة في آخر النص نفسه، فتُردّ بين الكلمات والوسم
      if (src && /[ \t\n]$/.test(src.data)) ws = true;
      p.after(g);
      if (src) {
        // آخر كلمتين، والمسافة التي لا تنكسر (في التاريخ مثلًا) جزءٌ من الكلمة
        const s = src.data.replace(/[ \t\n]+$/, ''), m = /(?:[^ \t\n]+[ \t\n]+)?[^ \t\n]+$/.exec(s);
        if (!m) { g.remove(); continue }
        // ولا تُترك قبلهما كلمةٌ وحدها: «قسم / الاختبارات والإجازات» أسوأ من «قسم الاختبارات / والإجازات»
        let take = m[0], rest = s.slice(0, m.index);
        if (rest.trim() && !/[ \t\n]/.test(rest.trim()) && /[ \t\n]/.test(take)) { const k = take.search(/[ \t\n]+[^ \t\n]+$/); rest += take.slice(0, k) + ' '; take = take.slice(k).trimStart() }
        const box = src === p ? document.createTextNode(take) : Object.assign(p.cloneNode(false), { textContent: take });
        if (rest.trim()) src.data = rest; else p.remove();
        g.append(box);
        made.push({ g, box, src: rest.trim() ? src : null, W });
      } else g.append(moved);
      if (ws) g.append(' ');
      g.append(t);
    }
  }
  // كلمتان لا تتّسعان في السطر: تبقى كلمةٌ واحدة مع الوسم
  function fitGlue(made) {
    const wide = made.filter(x => x.g.isConnected && x.g.getBoundingClientRect().width > x.W + .5);
    for (const x of wide) {
      const s = x.box.textContent, m = /^[^ \t\n]+[ \t\n]+/.exec(s); if (!m) continue;
      const first = m[0]; x.box.textContent = s.slice(first.length);
      if (x.src) x.src.data = x.src.data.replace(/\s*$/, ' ') + first;
      else x.g.before(x.box.nodeType === 3 ? document.createTextNode(first) : Object.assign(x.box.cloneNode(false), { textContent: first }));
    }
  }

  // ٣) عنوان الرقم (لوحات الأرقام): ما بين القوسين لا يُكسر، والشرطة المائلة كذلك،
  //    وآخر كلمتين معًا إن اتّسعتا: «طلبات / بانتظار اعتمادك» لا «طلبات بانتظار / اعتمادك».
  function kpiLabels(root) {
    const todo = [], els = [...root.querySelectorAll('.kpi .l, .kpi-c .t')].filter(e => !e.dataset.dlOrph && !e.children.length), Ws = els.map(e => innerW(blockOf(e)));
    els.forEach((e, k) => {
      e.dataset.dlOrph = '1';
      let s = e.textContent.trim().replace(/\(([^()]{1,24})\)/g, m => m.replace(/ /g, NB)).replace(/\/(?=[^\s⁠])/g, '/⁠');
      const w = s.split(' ');
      const pair = w.length >= 3 ? w.slice(-2).join(NB) : null;
      todo.push({ e, W: Ws[k], pair, plain: s });
      if (pair) s = w.slice(0, -2).join(' ') + ' ' + pair;
      e.textContent = s;
    });
    // الكلمتان أعرض من العنوان: يُترك الكسر بينهما
    for (const x of todo) {
      if (!x.pair) continue;
      const n = x.e.firstChild, i = n.data.lastIndexOf(x.pair), r = document.createRange();
      r.setStart(n, i); r.setEnd(n, i + x.pair.length);
      if (r.getBoundingClientRect().width > x.W + .5) x.e.textContent = x.plain;
    }
  }

  // ٤) الفاصل «·» في آخر السطر يخرج من السطر، فيتوسّط السطرُ الموسَّط بنصّه لا بفاصلٍ لا يُرى.
  //    فإن عاد ما بعده إلى السطر نفسه بخروجه، بقي مكانه مخفيًّا: لا يختفي فاصلٌ في وسط سطر.
  const nextBox = d => {
    for (let n = d.nextSibling; n; n = n.nextSibling) {
      if (n.nodeType === 3) { const k = n.data.search(/\S/); if (k < 0) continue; const r = document.createRange(); r.setStart(n, k); r.setEnd(n, k + 1); return r.getClientRects()[0] || null }
      if (n.nodeType === 1) { const r = n.getClientRects()[0]; if (r) return r }
    }
    return null;
  };
  const prevBox = d => {
    for (let n = d.previousSibling; n; n = n.previousSibling) {
      if (n.nodeType === 3) { const m = /\S\s*$/.exec(n.data); if (!m) continue; const r = document.createRange(); r.setStart(n, m.index); r.setEnd(n, m.index + 1); return r.getClientRects()[0] || null }
      if (n.nodeType === 1) { const rs = n.getClientRects(); if (rs.length) return rs[rs.length - 1] }
    }
    return null;
  };
  function eol(root) {
    const ds = [...root.querySelectorAll('.dl-dot')]; if (!ds.length) return;
    ds.forEach(d => d.classList.remove('dl-eol', 'dl-keep'));
    const out = ds.filter(d => { const a = d.getBoundingClientRect(); if (!a.height) return false; const b = nextBox(d); return !b || b.top > a.top + a.height / 2 });
    out.forEach(d => d.classList.add('dl-eol'));
    const back = out.filter(d => { const a = prevBox(d), b = nextBox(d); return a && b && Math.abs(a.top + a.bottom - b.top - b.bottom) / 2 < Math.min(a.height, b.height) / 2 });
    back.forEach(d => d.classList.add('dl-keep'));
  }

  let q = 0;
  function run() {
    q = 0;
    const v = document.getElementById('view'); if (!v) return;
    const made = [];
    texts(v); glueTags(v, made); kpiLabels(v);
    if (made.length) fitGlue(made);
    eol(v);
  }
  const kick = () => { if (!q) q = requestAnimationFrame(run) };
  const start = () => { new MutationObserver(kick).observe(document.body, { childList: true, subtree: true }); addEventListener('resize', kick) };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
