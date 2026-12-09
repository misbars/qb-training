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
