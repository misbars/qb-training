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
    document.querySelectorAll('#view td, #view .small, #view small, #view dd, #view .kv b, .uc-t small').forEach(e => {
      if (e.dataset.dlLat) return; e.dataset.dlLat = '1';
      [...e.childNodes].forEach(n => { if (n.nodeType === 3 && /[A-Za-z0-9._-]+@[A-Za-z0-9.-]+|\b[A-Z]{2,}-[A-Z0-9-]*\d/.test(n.textContent)) { const sp = document.createElement('span'); sp.className = 'dl-latin'; sp.dir = 'ltr'; sp.textContent = n.textContent; n.replaceWith(sp) } });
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

/* صفّ التبويبات في الجوال يمرّر أفقيًّا، ويُرسم من جديد مع كل تبويب فيعود لأوله:
   فإذا كان التبويب المفتوح بعد الثاني لم يُرَ أيّها المفتوح («الفرص التدريبية» مثلًا).
   فبعد كل رسمٍ يُمرَّر الصف حتى يظهر التبويب المفتوح كاملًا، ولا يتحرك إن كان ظاهرًا. */
{
  const _drawTabs = draw;
  draw = function () {
    const r = _drawTabs.apply(this, arguments);
    try {
      document.querySelectorAll('#view .emp-sub[role=tablist]').forEach(row => {
        if (row.scrollWidth <= row.clientWidth + 1) return;
        const on = row.querySelector('.on,[aria-selected="true"]'); if (!on) return;
        const a = row.getBoundingClientRect(), b = on.getBoundingClientRect();
        if (b.left >= a.left - 1 && b.right <= a.right + 1) return;
        row.scrollBy({ left: (b.left + b.width / 2) - (a.left + a.width / 2), behavior: 'instant' });
      });
    } catch (e) { }
    return r;
  };
}
