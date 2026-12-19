// فحص التصميم: يلتقط الواجهة وشاشة الدخول وكل شاشات القائمة لكل حساب
// على عرضَي المكتب والجوال، ويفحص كل شاشة آليًّا بالعيوب التي تكرّرت في
// مراجعات المنصة، ويقطّع الصفحات الطويلة شرائح تُفتح واحدةً واحدة.
//
//   node .claude/skills/dal-visual-qa/capture.cjs
//   node .claude/skills/dal-visual-qa/capture.cjs --accounts test1,test4 --widths 390 --out .shots/qa
//   --shallow  لأول تبويبٍ في كل قسم وحده (الأصل: كل تبويبات القسم)
//
// يفترض خادمًا محليًّا على 8787 وحسابات dev-accounts.mjs (كلمة المرور dal-local).
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');

const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d };
const BASE = arg('base', 'http://localhost:8787');
const OUT = path.resolve(arg('out', '.shots/qa'));
const ACCOUNTS = arg('accounts', 'test1,test2,test3,test4,test5,test6,test7').split(',');
const WIDTHS = arg('widths', '1440,390').split(',').map(Number);
const PASS = arg('password', 'dal-local');
const NOSLICE = process.argv.includes('--no-slices');
// تبويبات القسم الداخلية (صفّ .emp-sub) تُلتقط كلها، لا الأول وحده. --shallow للأول وحده
const SHALLOW = process.argv.includes('--shallow');
fs.mkdirSync(path.join(OUT, 'sl'), { recursive: true });

// يعمل داخل الصفحة. كل بند: [النوع، العنصر، التفصيل]
const CHECK = () => {
  const HEADGAP = .3;  // نصّ الجسم ≈ .30em، والعنوان فوقه تتضاعف فجواته
  const out = [], AR = /[؀-ۿ]/, vw = innerWidth, phone = vw <= 600;
  const vis = e => { const s = getComputedStyle(e); if (s.display === 'none' || s.visibility === 'hidden' || +s.opacity === 0) return false; const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 };
  const inScroller = e => { for (let p = e.parentElement; p && p !== document.body; p = p.parentElement) { if (/(auto|scroll)/.test(getComputedStyle(p).overflowX)) return true } return false };
  const label = e => (e.tagName.toLowerCase() + (typeof e.className === 'string' && e.className.trim() ? '.' + e.className.trim().split(/\s+/).slice(0, 2).join('.') : '') + ' «' + (e.innerText || e.value || '').trim().replace(/\s+/g, ' ').slice(0, 40) + '»');
  const ownText = e => [...e.childNodes].filter(n => n.nodeType === 3).map(n => n.textContent).join('').trim();
  const rgb = c => (c.match(/[\d.]+/g) || []).map(Number);
  const pseudoBg = x => ['::before', '::after'].some(k => { const q = getComputedStyle(x, k); if (q.content === 'none' || q.content === 'normal') return false; const c = rgb(q.backgroundColor); return q.backgroundImage !== 'none' || (c.length > 2 && (c[3] === undefined || c[3] > .1)) });
  const bgOf = e => { for (let x = e; x; x = x.parentElement) { const s = getComputedStyle(x); if (s.backgroundImage !== 'none' || pseudoBg(x)) return null; const c = rgb(s.backgroundColor); if (c.length && (c[3] === undefined || c[3] > .5)) return c } return [255, 255, 255] };
  const lum = c => { const f = v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4 }; return .2126 * f(c[0]) + .7152 * f(c[1]) + .0722 * f(c[2]) };
  const contrast = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05) };
  const side = document.querySelector('.side'), sr = side && side.getBoundingClientRect();
  const sideOff = sr && (sr.left >= vw - 1 || sr.right <= 1);
  const root = document.querySelector('.app') ? '.app *, .mask *' : 'body *';
  const all = [...document.querySelectorAll(root)].filter(e => vis(e) && !(sideOff && side.contains(e)));

  for (const e of all) {
    const r = e.getBoundingClientRect(), s = getComputedStyle(e), txt = ownText(e), ar = txt && AR.test(txt);
    if ((r.right > vw + 1 || r.left < -1) && !inScroller(e) && s.position !== 'fixed') out.push(['overflow-x', label(e), Math.round(r.left) + '..' + Math.round(r.right)]);
    if (ar && s.letterSpacing !== 'normal' && parseFloat(s.letterSpacing) !== 0) out.push(['letter-spacing', label(e), s.letterSpacing]);
    if (ar && e.closest('.dl-tabbar')) { }
    else if (ar && parseFloat(s.fontSize) < 12) out.push(['tiny-text', label(e), s.fontSize]);
    else if (ar && parseFloat(s.fontSize) < 13 && !e.closest('.side,.nav')) out.push(['small-text', label(e), s.fontSize]);
    if (txt && /(hidden|clip)/.test(s.overflowX + s.overflow) && e.scrollWidth > e.clientWidth + 2 && s.textOverflow !== 'ellipsis') out.push(['clipped', label(e), e.scrollWidth + '>' + e.clientWidth]);
    if (txt && s.whiteSpace !== 'nowrap' && e.scrollHeight > e.clientHeight + 3 && /(hidden|clip)/.test(s.overflowY + s.overflow) && !/-webkit-box/.test(s.display)) out.push(['clipped-y', label(e), e.scrollHeight + '>' + e.clientHeight]);
    // نصٌّ لا يكاد يُرى على خلفيته
    if (ar && +s.opacity > .5 && !(rgb(s.color)[3] < .5)) { const bg = bgOf(e); if (bg) { const k = contrast(rgb(s.color), bg); if (k < 2.2) out.push(['low-contrast', label(e), 'تباين ' + k.toFixed(2)]) } }
    // عنوانٌ بمسافات كلماتٍ عريضة: «اعتماد  الزيارات»
    if (/^H[12]$/.test(e.tagName) && ar && e.closest('.app')) { const tn = [...e.childNodes].find(x => x.nodeType === 3 && /[\u0621-\u064A] [\u0621-\u064A]/.test(x.textContent)); if (tn) { const i = tn.textContent.search(/[\u0621-\u064A] [\u0621-\u064A]/) + 1; const rg = document.createRange(); rg.setStart(tn, i); rg.setEnd(tn, i + 1); const w = rg.getBoundingClientRect().width, fs = parseFloat(s.fontSize); if (w > fs * HEADGAP) out.push(['heading-word-gap', label(e), 'مسافة ' + w.toFixed(1) + 'px = ' + (w / fs).toFixed(2) + 'em']) } }
  }

  // بطاقات الجداول في الجوال: خليةٌ باتجاه ltr تقلب عنوانها لليسار
  if (phone) for (const td of document.querySelectorAll('.app td')) {
    if (!vis(td)) continue; const s = getComputedStyle(td);
    if (s.display !== 'table-cell' && s.direction === 'ltr') out.push(['ltr-cell-in-card', label(td), 'العنوان ينقلب لليسار']);
  }
  // شريط تقدّمٍ بلا عرض
  for (const b of document.querySelectorAll('.app .bar')) { if (!b.offsetParent || !b.parentElement || !vis(b.parentElement)) continue; const w = b.getBoundingClientRect().width; if (w < 24) out.push(['empty-bar', label(b.parentElement), 'عرض ' + Math.round(w) + 'px']) }
  // صورةٌ رمزية منكمشة أو غير مربّعة
  for (const a of document.querySelectorAll('.app .av, .mask .av')) { if (!vis(a)) continue; const r = a.getBoundingClientRect(); if (r.width < 24 || Math.abs(r.width - r.height) > 2) out.push(['bad-avatar', label(a), Math.round(r.width) + '×' + Math.round(r.height)]) }
  // زرٌّ بلون ما تحته وبلا حدّ: لا يُرى
  for (const b of document.querySelectorAll('.app button.btn, .app a.btn, .mask button.btn')) {
    if (!vis(b) || (sideOff && side.contains(b))) continue; const s = getComputedStyle(b);
    if (parseFloat(s.borderTopWidth) > 0 || s.boxShadow !== 'none' || s.backgroundImage !== 'none') continue;
    const own = rgb(s.backgroundColor); if (own.length && own[3] !== undefined && own[3] < .5) continue;
    const under = b.parentElement && bgOf(b.parentElement); if (!under) continue;
    if (own.slice(0, 3).every((v, i) => Math.abs(v - under[i]) < 6)) out.push(['invisible-button', label(b), 'لونه ' + s.backgroundColor + ' كخلفيته']);
  }
  // حقولٌ وأزرار متجاورة في صفٍّ واحد لا تتفق حوافّها ولا أوساطها
  const ctl = [...document.querySelectorAll('.app input:not([type=checkbox]):not([type=radio]):not([type=hidden]), .app select, .app .btn, .mask input:not([type=checkbox]):not([type=radio]):not([type=hidden]), .mask select, .mask .btn')].filter(e => vis(e) && !(sideOff && side.contains(e)));
  const seenPair = new Set();
  for (let i = 0; i < ctl.length; i++) for (let j = i + 1; j < ctl.length; j++) {
    const a = ctl[i].getBoundingClientRect(), b = ctl[j].getBoundingClientRect();
    const vo = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top), hg = Math.max(a.left, b.left) - Math.min(a.right, b.right);
    if (vo <= 0 || hg > 48 || hg < -4) continue;
    const dt = Math.abs(a.top - b.top), db = Math.abs(a.bottom - b.bottom), dc = Math.abs((a.top + a.bottom) - (b.top + b.bottom)) / 2;
    if (dt > 4 && db > 4 && dc > 4) { const k = label(ctl[i]) + '|' + label(ctl[j]); if (!seenPair.has(k)) { seenPair.add(k); out.push(['row-misaligned', label(ctl[i]) + ' ↔ ' + label(ctl[j]), 'أعلى ' + Math.round(a.top) + '/' + Math.round(b.top) + ' أسفل ' + Math.round(a.bottom) + '/' + Math.round(b.bottom)]) } }
  }
  // بطاقاتٌ متلاصقة
  const cards = [...document.querySelectorAll('.app .card')].filter(vis);
  for (let i = 0; i < cards.length; i++) for (let j = i + 1; j < cards.length; j++) {
    const A = cards[i], B = cards[j]; if (A.contains(B) || B.contains(A)) continue;
    const a = A.getBoundingClientRect(), b = B.getBoundingClientRect();
    const ho = Math.min(a.right, b.right) - Math.max(a.left, b.left), vo = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
    const vg = Math.max(a.top, b.top) - Math.min(a.bottom, b.bottom), hg = Math.max(a.left, b.left) - Math.min(a.right, b.right);
    if (A.parentElement === B.parentElement && Math.max(vg, hg) <= 1) continue;
    if ((ho > Math.min(a.width, b.width) * .5 && vg >= -1 && vg < 8) || (vo > Math.min(a.height, b.height) * .5 && hg >= -1 && hg < 8)) out.push(['cards-touching', label(A) + ' ↔ ' + label(B), 'فجوة ' + Math.round(Math.max(vg, hg)) + 'px']);
  }
  // كلماتٌ ملتصقة بعد الراء وأخواتها في الخط العريض: «ناصرالغامدي»
  const tw = document.createTreeWalker(document.querySelector('.app') || document.body, NodeFilter.SHOW_TEXT); let n, glue = 0;
  while ((n = tw.nextNode()) && glue < 6) {
    const p = n.parentElement; if (!p || !vis(p)) continue; const s = getComputedStyle(p);
    if (+s.fontWeight < 600) continue; const re = /[رزو] (?=[\u0621-\u064A])/g; let m;
    while ((m = re.exec(n.textContent)) && glue < 6) {
      const rg = document.createRange(); rg.setStart(n, m.index + 1); rg.setEnd(n, m.index + 2); const w = rg.getBoundingClientRect().width;
      if (w && w < parseFloat(s.fontSize) * (/Zunburk/.test(s.fontFamily) && /^H[1-3]$/.test(p.tagName) ? .14 : .18)) { glue++; out.push(['glued-words', label(p), '«' + n.textContent.substr(Math.max(0, m.index - 6), 14).trim() + '» مسافة ' + w.toFixed(1) + 'px على ' + s.fontSize]) }
    }
  }
  // ما يغطّي الشريط السفلي في الجوال
  const bar = document.querySelector('.dl-tabbar');
  if (bar && vis(bar)) { const br = bar.getBoundingClientRect(); for (const e of all) { const s = getComputedStyle(e); if (s.position !== 'fixed' || bar.contains(e) || e.contains(bar)) continue; const r = e.getBoundingClientRect(); if (r.bottom > br.top + 2 && r.top < br.bottom && r.width > 40 && r.height < 600) out.push(['covers-tabbar', label(e), Math.round(r.top) + '..' + Math.round(r.bottom)]) } }
  // الأيقونة والنص داخل الأزرار والشارات
  for (const b of document.querySelectorAll('.app button, .app a, .app .tag, .app .badge, .mask button')) {
    if (!vis(b) || (sideOff && side.contains(b))) continue; const ic = b.querySelector(':scope > svg, :scope > .i'); if (!ic || !vis(ic)) continue;
    const tn = [...b.childNodes].find(x => x.nodeType === 3 && x.textContent.trim()) || [...b.children].find(c => c !== ic && c.tagName !== 'svg' && (c.innerText || '').trim() && !c.classList.contains('badge') && getComputedStyle(c).position !== 'absolute'); if (!tn) continue;
    const rg = document.createRange(); rg.selectNodeContents(tn); const tr = rg.getBoundingClientRect(), ir = ic.getBoundingClientRect(); if (!tr.height || ir.bottom <= tr.top + 2 || ir.top >= tr.bottom - 2) continue;
    // نصٌّ في أكثر من سطر: الأيقونة في أعلاه بقرار، فتُقاس على السطر الأول لا على وسط الكتلة
    const ln = [...rg.getClientRects()].filter(x => x.width > 2), t1 = ln.length && new Set(ln.map(x => Math.round(x.top))).size > 1 ? ln[0] : tr;
    const d = (ir.top + ir.height / 2) - (t1.top + t1.height / 2); if (Math.abs(d) > 3) out.push(['icon-misaligned', label(b), 'Δ' + d.toFixed(1) + 'px']);
  }
  // صورٌ مشوّهة
  for (const im of document.querySelectorAll('img')) { if (!vis(im) || !im.naturalWidth) continue; const r = im.getBoundingClientRect(), s = getComputedStyle(im); if (s.objectFit !== 'fill') continue; const a = im.naturalWidth / im.naturalHeight, b = r.width / r.height; if (Math.abs(a - b) / a > .06) out.push(['img-distorted', label(im) + ' ' + im.src.split('/').pop(), a.toFixed(2) + ' مقابل ' + b.toFixed(2)]) }

  // «%57»: الرقم بعد حرفٍ عربي يُعامَل رقمًا عربيًّا فتسبقه علامة النسبة (يُصلَح بـpctT أو .num)
  { const tw = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let n, flips = 0;
    while ((n = tw.nextNode()) && flips < 6) { const re = /\d%/g; let m; if (!n.parentElement || !vis(n.parentElement)) continue;
      while ((m = re.exec(n.textContent))) { const r1 = document.createRange(), r2 = document.createRange();
        r1.setStart(n, m.index); r1.setEnd(n, m.index + 1); r2.setStart(n, m.index + 1); r2.setEnd(n, m.index + 2);
        const d = r1.getBoundingClientRect(), q = r2.getBoundingClientRect();
        if (d.width && q.width && Math.abs(d.top - q.top) < 4 && q.right <= d.left + 1) { flips++; out.push(['percent-flip', label(n.parentElement), '«' + n.textContent.trim().slice(0, 40) + '»']); break } } } }
  // صفٌّ خلاياه أقلّ أو أكثر من أعمدة رأسه: عنصرٌ كُتب في <tr> بلا <td> فأخرجه المتصفح من الجدول
  // (نقاط تقدّم المسار ظهرت صفوفًا رمادية فوق الرأس، وانزاحت الأرقام تحت المحاور الأولى)
  for (const t of document.querySelectorAll('table')) {
    if (!vis(t)) continue; const hr = t.tHead && t.tHead.rows[t.tHead.rows.length - 1]; if (!hr) continue;
    const span = r => [...r.cells].reduce((n, c) => n + (c.colSpan || 1), 0), H = span(hr);
    for (const r of t.tBodies[0] ? t.tBodies[0].rows : []) { const n = span(r); if (n && n !== H) { out.push(['table-cols', label(r.cells[0] || r), n + ' خلية تحت ' + H + ' عمودًا']); break } }
  }

  const seen = new Set();
  return out.filter(x => { const k = x.join('|'); if (seen.has(k)) return false; seen.add(k); return true }).slice(0, 80);
};

const settle = async p => { await p.waitForTimeout(700); await p.evaluate(() => { document.getAnimations().forEach(a => { try { a.finish() } catch (e) { } }); scrollTo(0, 0) }); await p.waitForTimeout(150) };

async function shoot(p, name, vw, report, label, errs) {
  await settle(p);
  const issues = await p.evaluate(CHECK);
  report[name] = { label, issues, errors: errs.splice(0) };
  const file = path.join(OUT, name + '.png');
  await p.screenshot({ path: file, fullPage: true });
  if (NOSLICE) return;
  const H = vw > 600 ? 900 : 844, total = await p.evaluate(() => document.documentElement.scrollHeight);
  for (let y = 0, k = 1; y < total; y += H, k++) {
    await p.screenshot({ path: path.join(OUT, 'sl', `${name}-p${k}.png`), fullPage: true, clip: { x: 0, y, width: vw, height: Math.min(H, total - y) } });
  }
}

(async () => {
  const b = await chromium.launch(); const report = {};
  for (const vw of WIDTHS) {
    const ctx = () => b.newContext(vw > 600 ? { viewport: { width: vw, height: 900 }, deviceScaleFactor: 1 } : { viewport: { width: vw, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
    // قبل الدخول: الواجهة وشاشة الدخول
    { const c = await ctx(), p = await c.newPage(), errs = []; p.on('pageerror', x => errs.push(x.message));
      await p.goto(BASE + '/'); await shoot(p, `public-${vw}-01-landing`, vw, report, 'الواجهة', errs);
      const l = p.locator('a,button', { hasText: /تسجيل الدخول/ }).first();
      if (await l.count()) { await l.click(); await shoot(p, `public-${vw}-02-login`, vw, report, 'شاشة الدخول', errs) }
      await c.close() }
    for (const u of ACCOUNTS) {
      const c = await ctx(), p = await c.newPage(), errs = []; p.on('pageerror', x => errs.push(x.message));
      const res = await p.request.post(BASE + '/api/login', { data: { email: u + '@qb.org.sa', password: PASS } });
      if (!res.ok()) { console.log(u, 'تعذّر الدخول', res.status()); await c.close(); continue }
      await p.goto(BASE + '/'); await p.waitForTimeout(1200);
      // الترحيب (scripts/tour.js) يُطوى لكل صفة، ونصائح أول زيارة كذلك، وإلا غطّت اللقطات
      await p.evaluate(() => { try { ['employee', 'linemgr', 'comm', 'trainer', 'trainmgr', 'gm', 'sysadmin', 'tip.library', 'tip.ideas', 'tip.account'].forEach(r => localStorage.setItem('dal.guide.v2.' + ME().id + '.' + r, '1')) } catch (e) { } }); await p.reload(); await p.waitForTimeout(1200);
      const items = await p.evaluate(() => { const o = []; navSections(ME()).forEach(s => s.items.forEach(([k, l]) => o.push([s.role, k, l]))); return o });
      let i = 0;
      for (const [r, k, l] of items) {
        i++;
        await p.evaluate(([r, k]) => { const e = document.querySelector(`[data-act="nav"][data-r="${r}"][data-v="${k}"]`) || [...document.querySelectorAll('[data-act="nav"]')].find(x => x.dataset.v === k); e && e.click() }, [r, k]);
        await shoot(p, `${u}-${vw}-${String(i).padStart(2, '0')}-${k}`, vw, report, l, errs);
        if (SHALLOW) continue;
        const seenV = p._seenV || (p._seenV = new Set());
        seenV.add(await p.evaluate(() => S.role + ':' + S.view));
        const subs = await p.evaluate(() => [...document.querySelectorAll('#view .emp-sub[role=tablist] button[data-v]')].map(b => [b.dataset.v, b.innerText.trim().split('\n')[0]]));
        for (const [sv, sl] of subs) {
          const key = await p.evaluate(v => S.role + ':' + v, sv); if (seenV.has(key)) continue; seenV.add(key);
          await p.evaluate(v => { const e = document.querySelector(`#view .emp-sub[role=tablist] button[data-v="${v}"]`); e && e.click() }, sv);
          await shoot(p, `${u}-${vw}-${String(i).padStart(2, '0')}-${k}--${sv}`, vw, report, l + ' ← ' + sl, errs);
        }
      }
      await c.close(); console.log(u, vw, items.length, 'شاشة');
    }
  }
  fs.writeFileSync(path.join(OUT, 'report.json'), JSON.stringify(report, null, 1));
  // ملخّص: عدد كل نوع، ثم البنود شاشةً شاشة
  const by = {}; let md = '# تقرير فحص التصميم\n\n';
  for (const [n, v] of Object.entries(report)) { for (const [t] of v.issues) by[t] = (by[t] || 0) + 1; if (v.errors.length) by['page-error'] = (by['page-error'] || 0) + v.errors.length }
  md += Object.entries(by).sort((a, b) => b[1] - a[1]).map(([t, c]) => `- ${t}: ${c}`).join('\n') + '\n\n';
  for (const [n, v] of Object.entries(report)) { if (!v.issues.length && !v.errors.length) continue; md += `## ${n} — ${v.label}\n` + v.errors.map(e => `- page-error · ${e}`).join('\n') + (v.errors.length ? '\n' : '') + v.issues.map(([t, e, d]) => `- ${t} · ${e} · ${d}`).join('\n') + '\n\n' }
  fs.writeFileSync(path.join(OUT, 'report.md'), md);
  console.log('\n' + (Object.keys(by).length ? Object.entries(by).map(([t, c]) => `${t}: ${c}`).join('\n') : 'لا بنود آلية') + `\n\n${Object.keys(report).length} شاشة · التقرير: ${path.join(OUT, 'report.md')}`);
  await b.close();
})();
