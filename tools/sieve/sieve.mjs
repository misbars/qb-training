/* المِنخل — مسجِّلٌ لا فاحص.
   لا يعرف ما العيب، ولا تُعطى له قائمةٌ بما يبحث عنه. يمشي على كل
   شاشةٍ يصل إليها الدور، ويلتقط ما شذّ: نصًّا لاتينيًّا يراه المستخدم،
   وردًّا رافضًا من الخادم، وخطأً في الـ console، و«undefined» مرسومة،
   وشاشةً ليس فيها ما يُضغط. ثم يكتب ما رأى ويترك الحكم لقارئه.

   node tools/sieve/sieve.mjs [--base URL] [--roles a,b] [--out DIR] */
import pwl from '/opt/npm-tools/node_modules/playwright/index.js';
import fs from 'fs'; import path from 'path';
const { chromium } = pwl;

const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d };
const BASE = arg('base', 'http://127.0.0.1:8787');
const OUT  = arg('out', '.shots/sieve');
const MOB  = process.argv.includes('--mobile');
const VP   = MOB ? { width: 390, height: 844 } : { width: 1280, height: 950 };
const WHO  = JSON.parse(fs.readFileSync(arg('accounts', 'tools/sieve/accounts.json'), 'utf8'));
const ROLES = (arg('roles', Object.keys(WHO).join(',')) || '').split(',').filter(Boolean);

// لاتينيٌّ مشروعٌ يراه المستخدم عن قصد. تُزاد بوعي، فكل زيادةٍ إخفاء.
const LATIN_OK = [
  /[\w.+-]+@[\w.-]+\.\w+/g,            // بريد
  /https?:\/\/\S+/g,                    // رابط
  /\bQB-\d{4}-[A-Z]?\d+\b/g,            // رقم شهادة
  /\bPower BI\b|\bExcel\b|\bWord\b|\bPowerPoint\b|\bPDF\b|\bAI\b|\bKPI\b|\bSWOT\b|\bOKR\b/g,
];
const strip = t => LATIN_OK.reduce((s, re) => s.replace(re, ' '), t);
const latinRuns = t => [...new Set((strip(t).match(/[A-Za-z][A-Za-z'’.\- ]{3,}/g) || []).map(x => x.trim()).filter(x => x.length > 3))];
const GHOSTS = /undefined|NaN|\[object Object\]|\bnull\b|،\s*،|«»/g;

const sleep = ms => new Promise(r => setTimeout(r, ms));

async function login(ctx, email, pw) {
  const p = await ctx.newPage();
  await p.goto(BASE, { waitUntil: 'networkidle' });
  const g = p.locator('[data-act="to-login"]').first();
  if (await g.count()) { await g.click(); await sleep(300) }
  await p.fill('#lg_email', email); await p.fill('#lg_pw', pw); await p.click('#lg_btn');
  await p.waitForFunction(() => !document.querySelector('#lg_email'), { timeout: 25000 });
  await sleep(1600);
  return p;
}

// الشاشات تُقرأ من التطبيق نفسه، فلا تفوت شاشةٌ أُضيفت ولم تُسجَّل هنا
const screensOf = p => p.evaluate(() => {
  const out = [], seen = new Set();
  const add = (v, label) => { if (v && !seen.has(v)) { seen.add(v); out.push({ v, label }) } };
  (navOf() || []).forEach(([v, l]) => {
    add(v, l);
    if (typeof EMP_GROUPS !== 'undefined' && EMP_GROUPS[v])
      (EMP_GROUPS[v].subs || []).forEach(([sv, sl]) => add(sv, `${l} ← ${sl}`));
  });
  return out;
});

async function walk(role, acc, dir) {
  const br = global.__br;
  const ctx = await br.newContext({ viewport: VP, locale: 'ar-SA', isMobile: MOB, hasTouch: MOB, deviceScaleFactor: MOB ? 3 : 1 });
  const bag = { console: [], pageerr: [], denied: [] };
  ctx.on('page', pg => {
    pg.on('console', m => { if (m.type() === 'error') bag.console.push(m.text().slice(0, 200)) });
    pg.on('pageerror', e => bag.pageerr.push(String(e).slice(0, 200)));
    pg.on('response', async r => {
      if (!r.url().includes('/api/')) return;
      try { const j = await r.json();
        (j.results || []).forEach(x => { if (x && x.ok === false) bag.denied.push(`${x.col}/${x.id}: ${x.reason || ''}`) });
      } catch (e) {}
    });
  });
  const p = await login(ctx, acc.email, acc.pw);
  await p.evaluate(r => { try { setRole(r) } catch (e) {} }, role);
  await sleep(700);
  const screens = await screensOf(p);
  const found = [];
  for (const s of screens) {
    const before = { c: bag.console.length, e: bag.pageerr.length, d: bag.denied.length };
    await p.evaluate(v => go(v), s.v).catch(() => {});
    await sleep(1100);
    const seen = await p.evaluate(() => {
      const v = document.querySelector('#view');
      if (!v) return null;
      const acts = v.querySelectorAll('button,a[href],input,select,textarea,[data-act]');
      /* الخروج الأفقي: الصفحة العربية تُقرأ من اليمين، فعمودٌ أعرض من
         الشاشة يدفع أولَ السطر خارجها — لا آخره. ويُستثنى ما وُضع
         عمدًا في صندوقٍ يُمرَّر وحده (جدول · مخطّط · شيفرة). */
      const docW = document.documentElement.scrollWidth, winW = window.innerWidth;
      const wide = [];
      if (docW > winW + 1) {
        document.querySelectorAll('#view *').forEach(e => {
          const r = e.getBoundingClientRect(); if (r.width <= winW + 1) return;
          let q = e, inScroll = false;
          while (q && q !== document.body) { const st = getComputedStyle(q);
            if (/auto|scroll/.test(st.overflowX)) { inScroll = true; break } q = q.parentElement }
          if (!inScroll) wide.push((e.tagName + '.' + String(e.className || '').split(' ')[0]).slice(0, 40) + ' ' + Math.round(r.width) + 'px');
        });
      }
      /* هدفُ اللمس: ما دون 32px يصعب إصابته بالإبهام */
      const tiny = [...v.querySelectorAll('button,[data-act],a[href]')].filter(e => {
        const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && (r.height < 32 || r.width < 32) })
        .map(e => ((e.innerText||'').trim().slice(0,18) || e.dataset.act || e.tagName));
      return { text: (v.innerText || '').replace(/\s+/g, ' ').trim(), acts: acts.length, empty: !(v.innerText || '').trim(),
               overflow: docW > winW + 1 ? (docW - winW) : 0, wide: [...new Set(wide)].slice(0, 6), tiny: [...new Set(tiny)].slice(0, 8) };
    });
    if (!seen) { found.push({ role, ...s, kind: 'لا عرض', detail: '#view غير موجود' }); continue }
    const shot = `${role}__${s.v}.png`;
    await p.screenshot({ path: path.join(dir, shot) }).catch(() => {});
    const lat = latinRuns(seen.text);
    const gh = [...new Set(seen.text.match(GHOSTS) || [])];
    const rec = { role, ...s, acts: seen.acts, shot, chars: seen.text.length };
    if (seen.empty)        found.push({ ...rec, kind: 'شاشة فارغة', detail: 'لا نصّ' });
    if (!seen.acts)        found.push({ ...rec, kind: 'بلا ما يُضغط', detail: 'صفر عنصر تفاعلي' });
    if (lat.length)        found.push({ ...rec, kind: 'نصّ لاتيني', detail: lat.join(' · ') });
    if (gh.length)         found.push({ ...rec, kind: 'قيمة شاردة', detail: gh.join(' · ') });
    if (seen.overflow)     found.push({ ...rec, kind: 'خروج أفقي', detail: `الصفحة أعرض من الشاشة بـ ${seen.overflow}px` + (seen.wide.length ? ' — ' + seen.wide.join(' · ') : '') });
    if (MOB && seen.tiny && seen.tiny.length) found.push({ ...rec, kind: 'هدف لمسٍ صغير', detail: seen.tiny.join(' · ') });
    const dc = bag.pageerr.slice(before.e), dd = bag.denied.slice(before.d), cc = bag.console.slice(before.c);
    if (dc.length)         found.push({ ...rec, kind: 'خطأ JS', detail: [...new Set(dc)].join(' | ') });
    if (dd.length)         found.push({ ...rec, kind: 'رفضٌ من الخادم', detail: [...new Set(dd)].join(' | ') });
    if (cc.length)         found.push({ ...rec, kind: 'خطأ console', detail: [...new Set(cc)].join(' | ') });
  }
  await ctx.close();
  return { screens, found };
}

const stamp = new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-');
const dir = path.join(OUT, stamp); fs.mkdirSync(dir, { recursive: true });
global.__br = await chromium.launch();
let all = [], nScreens = 0;
for (const role of ROLES) {
  const acc = WHO[role]; if (!acc) { console.log(`— ${role}: لا حساب`); continue }
  process.stdout.write(`— ${role} … `);
  try { const r = await walk(role, acc, dir); all = all.concat(r.found); nScreens += r.screens.length;
        console.log(`${r.screens.length} شاشة · ${r.found.length} ملحوظة`) }
  catch (e) { console.log('تعذّر: ' + String(e).slice(0, 120)) }
}
await global.__br.close();

const by = {};
all.forEach(f => (by[f.kind] = by[f.kind] || []).push(f));
let md = `# المنخل — ${stamp}\n\n${nScreens} شاشة · ${all.length} ملحوظة\n\n`;
md += `| النوع | العدد |\n|---|---|\n` + Object.entries(by).sort((a,b)=>b[1].length-a[1].length)
        .map(([k, v]) => `| ${k} | ${v.length} |`).join('\n') + '\n';
for (const [k, v] of Object.entries(by)) {
  md += `\n## ${k} — ${v.length}\n\n`;
  v.forEach(f => { md += `**${f.role} · ${f.label || f.v}** (\`${f.v}\`)\n\n> ${f.detail}\n\n` });
}
fs.writeFileSync(path.join(dir, 'report.md'), md);
fs.writeFileSync(path.join(dir, 'findings.json'), JSON.stringify(all, null, 1));
console.log(`\n${nScreens} شاشة · ${all.length} ملحوظة`);
Object.entries(by).sort((a,b)=>b[1].length-a[1].length).forEach(([k, v]) => console.log(`   ${String(v.length).padStart(3)}  ${k}`));
console.log(`\n${path.join(dir, 'report.md')}`);
